import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { runAgent } from '../../../supabase/functions/agent/agent.ts';
import { gemini, QuotaError, withBackup, type Model, type ModelStep } from '../../../supabase/functions/agent/gemini.ts';
import { countPhoto } from '../../../supabase/functions/agent/count.ts';
import { createHandler } from '../../../supabase/functions/agent/handler.ts';
import { Evening } from '../evening/evening.ts';
import { testCounter } from '../evening/test-agent.ts';
import { askTwice } from './ask-twice.ts';
import { readEvents } from './events.ts';
import { AgentError, type AgentClient, type AgentEvent, type ShopSnapshot } from './protocol.ts';

const shop = (): ShopSnapshot => ({
  time: '19.00', minutesLeft: 120, counted: 23,
  stock: [{ id: 'donat', name: 'Donat', price: 9000, qty: 7 }, { id: 'croissant', name: 'Croissant', price: 22000, qty: 8 }],
  usualSales: [{ name: 'Donat', qty: 2 }],
  rules: { maxDiscount: 40, floor: 5000, types: { pack: true, closed: true, donate: true, open: false } },
  offer: null, rejections: [],
});

let nextId = 0;
const call = (name: string, args: object = {}): ModelStep => ({ type: 'function_call', id: `c${nextId++}`, name, arguments: args });
const reads = () => [{ type: 'thought', signature: 'abc' }, call('get_leftovers'), call('get_brand_rules')];
const propose = (type: string, discount: number, units = 15) => call('propose_plan', { type, discount, units, reason: 'Masih ada waktu.' });

/** A model that answers with these turns, in order. An error is thrown instead. */
function script(...turns: (ModelStep[] | Error)[]) {
  const inputs: ModelStep[][] = [];
  const model: Model = async ({ input }) => {
    inputs.push(structuredClone(input));
    const turn = turns.shift();
    if (!turn) throw new Error('The script has no more turns');
    if (turn instanceof Error) throw turn;
    return turn;
  };
  return { model, inputs };
}

async function run(model: Model, snapshot = shop()) {
  const events: AgentEvent[] = [];
  for await (const e of runAgent({ shop: snapshot, model, signal: new AbortController().signal, quotaWait: 0, busyWait: 0 })) events.push(e);
  return events;
}
const steps = (events: AgentEvent[]) => events.filter((e) => e.type === 'step');

describe('agent loop', { concurrency: true }, () => {
  test('a plan that breaks the rules goes back to the model, which corrects itself', async () => {
    const { model, inputs } = script(reads(), [propose('pack', 60)], [propose('open', 30)], [propose('pack', 30)]);
    const events = await run(model);
    assert.deepEqual(steps(events).map((s) => s.ok), [true, true, false, false, true]);
    assert.match(steps(events)[2].result, /melewati batas 40%/);
    assert.deepEqual(events.at(-1), { type: 'plan', choice: { type: 'pack', discount: 30, units: 15 }, why: 'Masih ada waktu.' });
    assert.ok(inputs[1].some((s) => s.type === 'thought' && s.signature === 'abc'), 'thoughts go back unchanged');
    const calls = inputs[3].filter((s) => s.type === 'function_call').map((s) => s.id);
    assert.deepEqual(inputs[3].filter((s) => s.type === 'function_result').map((s) => s.call_id), calls);
  });

  test('it cannot propose before it has seen the shelf and the rules', async () => {
    const { model } = script([...reads(), propose('pack', 30)], [propose('pack', 30)]);
    const events = await run(model);
    assert.equal(steps(events)[2].ok, false);
    assert.equal(events.at(-1)?.type, 'plan');
  });

  test('bad input is refused: too many breads, odd discount, unknown type or tool', async () => {
    const { model } = script(reads(), [
      propose('pack', 30, 99), propose('pack', 33), propose('pack', -5), propose('gratis', 30), call('delete_shop'), call('propose_plan'),
    ], [propose('donate', 30)]);
    const events = await run(model);
    assert.equal(steps(events).filter((s) => !s.ok).length, 6);
    assert.deepEqual(events.at(-1), { type: 'plan', choice: { type: 'donate', discount: 0, units: 15 }, why: 'Masih ada waktu.' });
  });

  test('the last rejection binds the next plan', async () => {
    const snapshot = shop();
    snapshot.rejections = [{ type: 'pack', discount: 30, units: 15, reason: 'disc' }];
    const { model } = script(reads(), [propose('closed', 30)], [propose('closed', 20)]);
    const events = await run(model, snapshot);
    assert.match(steps(events)[2].result, /menolak diskon 30%/);
    assert.equal(events.at(-1)?.type, 'plan');
  });

  test('it may only give up when the rules allow nothing', async () => {
    const giveUp = () => call('report_no_plan', { reason: 'Semua dimatikan.' });
    const early = await run(script(reads(), [giveUp()], [propose('pack', 30)]).model);
    assert.equal(early.at(-1)?.type, 'plan');
    const snapshot = shop();
    snapshot.rules.types = { pack: false, closed: false, donate: false, open: false };
    assert.deepEqual((await run(script(reads(), [giveUp()]).model, snapshot)).at(-1), { type: 'none', why: 'Semua dimatikan.' });
  });

  test('a full quota is retried, then reported', async () => {
    const events = await run(script(new QuotaError(), reads(), new AgentError('busy'), [propose('pack', 30)]).model);
    assert.equal(events.filter((e) => e.type === 'wait').length, 2);
    assert.equal(events.at(-1)?.type, 'plan');
    await assert.rejects(run(script(new QuotaError(), new QuotaError(), new QuotaError()).model), { code: 'quota' });
    await assert.rejects(run(script(new QuotaError(3600)).model), { code: 'quota' }, 'an hour is too long to wait');
  });

  test('a model that never finishes is stopped', async () => {
    let turns = 0;
    await assert.rejects(run(async () => (turns++, [{ type: 'model_output', content: [] }])), { code: 'invalid' });
    assert.equal(turns, 8);
  });
});

describe('gemini', { concurrency: true }, () => {
  const ask = (response: () => Promise<Response>) =>
    gemini({ apiKey: 'secret', model: 'm', fetch: response as typeof fetch })({ system: '', tools: [], input: [], signal: new AbortController().signal });

  test('failures become clear codes', async (t) => {
    t.mock.method(console, 'error', () => {});
    for (const [status, code] of [[400, 'setup'], [403, 'setup'], [429, 'quota'], [500, 'busy'], [503, 'busy']] as const) {
      await assert.rejects(ask(async () => Response.json({ error: { message: 'x' } }, { status })), { code });
    }
    await assert.rejects(ask(async () => new Response('<html>')), { code: 'invalid' });
    await assert.rejects(ask(async () => { throw new TypeError('no network'); }), { code: 'busy' });
    await assert.rejects(ask(async () => { throw new DOMException('late', 'TimeoutError'); }), { code: 'timeout' });
  });
});

describe('backup models', { concurrency: true }, () => {
  test('the next model takes over, stays, and never sees foreign thoughts', async () => {
    const first = script(reads(), new AgentError('busy'));
    const second = script([propose('pack', 60)], [propose('pack', 30)]);
    const events = await run(withBackup([first.model, second.model]));
    assert.equal(events.at(-1)?.type, 'plan');
    assert.ok(!events.some((e) => e.type === 'wait'));
    assert.equal(first.inputs.length, 2);
    // Gemini refuses the signed steps of another model, so the results arrive as text.
    assert.ok(second.inputs[0].every((s) => s.type === 'user_input'));
    assert.match(JSON.stringify(second.inputs[0]), /get_leftovers.+units_available_for_plan.+get_brand_rules.+max_discount/);
  });
});

describe('photo count', { concurrency: true }, () => {
  const breads = [{ id: 'donat', name: 'Donat' }, { id: 'sobek', name: 'Roti sobek' }];
  const report = (args: object) => [call('report_count', { problem: 'none', others: 0, breads: [], ...args })];
  const count = (...turns: ModelStep[][]) => countPhoto({ photo: '/9j/AAAA', breads }, script(...turns).model, new AbortController().signal);

  test('unknown breads are ignored, forgotten ones are marked for staff', async () => {
    const answer = await count(report({ others: 2, breads: [{ id: 'donat', count: 500, sure: true }, { id: 'pizza', count: 3, sure: true }] }));
    assert.deepEqual(answer, { type: 'counted', others: 2, breads: [{ id: 'donat', count: 99, sure: false }, { id: 'sobek', count: 0, sure: false }] });
  });

  test('a bad photo or a photo without bread gives no numbers', async () => {
    assert.deepEqual(await count(report({ problem: 'dark', breads: [{ id: 'donat', count: 4, sure: true }] })), { type: 'unreadable', problem: 'dark' });
    assert.deepEqual(await count(report({})), { type: 'unreadable', problem: 'no_bread' });
  });

  test('nonsense gets one more chance, then an error', async () => {
    const good = report({ breads: [{ id: 'donat', count: 1, sure: true }, { id: 'sobek', count: 0, sure: true }] });
    assert.equal((await count([], good)).type, 'counted');
    assert.deepEqual(await count(report({ others: -1 }), []), { type: 'error', code: 'invalid' });
  });

  test('the server only takes JPEG photos', async () => {
    const handle = createHandler({ models: [script(report({ others: 1 })).model], origins: [] });
    const send = (photo: string) => handle(new Request('http://local/agent/count', { method: 'POST', body: JSON.stringify({ photo, breads }) }), 'a');
    assert.equal((await send('iVBORw0KGgo=')).status, 400);
    assert.equal((await send('/9j/<script>')).status, 400);
    assert.equal((await (await send('/9j/AAAA')).json()).type, 'counted');
  });
});

describe('agent server', { concurrency: true }, () => {
  const post = (body: unknown, headers = {}) =>
    new Request('http://local/agent/plan', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers });

  test('streams events that the app can read', async () => {
    const handle = createHandler({ models: [script(reads(), [propose('pack', 30)]).model], origins: [] });
    const response = await handle(post(shop()), 'a');
    const events = [];
    for await (const e of readEvents(response.body!)) events.push(e);
    assert.deepEqual(events.map((e) => e.type), ['step', 'step', 'step', 'plan']);
  });

  test('turns away strangers, bad bodies, floods and a missing key', async () => {
    const status = async (r: Request, h = createHandler({ models: [script().model], origins: [], perMinute: 99 })) => (await h(r, 'a')).status;
    assert.equal(await status(post(shop(), { origin: 'https://evil.example' })), 403);
    assert.equal(await status(new Request('http://local/agent/plan')), 405);
    assert.equal(await status(post('{')), 400);
    assert.equal(await status(post({ ...shop(), extra: 1 })), 400);
    assert.equal(await status(post({ ...shop(), minutesLeft: -1 })), 400);
    assert.equal(await status(post('x'.repeat(30_000))), 400);
    assert.equal(await status(post(shop()), createHandler({ models: [], origins: [] })), 503);
    const limited = createHandler({ models: [script().model], origins: [], perMinute: 2 });
    // A made-up address in a header does not help.
    const flood = (ip: string) => status(post('{', { 'x-forwarded-for': String(Math.random()) }), (r) => limited(r, ip));
    assert.deepEqual([await flood('a'), await flood('a'), await flood('a')], [400, 400, 429]);
    assert.equal(await flood('b'), 400);
  });
});

describe('lost answers', { concurrency: true }, () => {
  const never = (signal: AbortSignal) => new Promise<string>((_, fail) => { signal.addEventListener('abort', () => fail(new AgentError('offline'))); });
  const after = (ms: number, answer: string) => new Promise<string>((done) => { setTimeout(() => done(answer), ms); });

  test('a lost answer is asked for once more, and the lost request ends', async () => {
    const signals: AbortSignal[] = [];
    const answer = await askTwice((s, again) => { signals.push(s); return again ? after(5, 'second') : never(s); }, new AbortController().signal, 20);
    assert.equal(answer, 'second');
    assert.deepEqual(signals.map((s) => s.aborted), [true, false]);
  });

  test('a quick answer or a quick failure is asked for only once', async () => {
    let asked = 0;
    assert.equal(await askTwice(() => { asked++; return after(1, 'first'); }, new AbortController().signal, 40), 'first');
    await assert.rejects(askTwice(() => { asked++; return Promise.reject(new AgentError('quota')); }, new AbortController().signal, 40), { code: 'quota' });
    await after(60, '');
    assert.equal(asked, 2);
  });

  test('a slow first answer still counts when the second try fails', async () => {
    let asked = 0;
    assert.equal(await askTwice(() => ++asked === 1 ? after(60, 'first') : Promise.reject(new AgentError('quota')), new AbortController().signal, 20), 'first');
    assert.equal(asked, 2);
  });

  test('stopping ends both requests', async () => {
    const stop = new AbortController();
    const signals: AbortSignal[] = [];
    const waiting = askTwice((s) => { signals.push(s); return never(s); }, stop.signal, 10);
    setTimeout(() => stop.abort(), 40);
    await assert.rejects(waiting, { code: 'offline' });
    assert.deepEqual(signals.map((s) => s.aborted), [true, true]);
  });
});

describe('the app and its agent', { concurrency: true }, () => {
  const settle = () => new Promise((done) => setTimeout(done, 50));
  async function atRisk(agent: AgentClient) {
    const e = new Evening(0, agent, testCounter);
    e.countByHand();
    e.changeCount('donat', 5);
    e.confirmCount();
    await settle();
    return e;
  }

  test('when the AI fails, the owner can use a backup plan that says it is not AI', async () => {
    const e = await atRisk(async function* () { throw new AgentError('offline'); });
    assert.equal(e.phase, 'failed');
    assert.equal(e.s.run?.error, 'offline');
    e.useBackupPlan();
    assert.equal(e.phase, 'proposal');
    assert.equal(e.s.run?.by, 'aturan');
    assert.equal(e.s.proposal?.why, undefined);
    assert.equal(e.s.offer, null, 'it still waits for approval');
  });

  test('a plan that breaks the rules is stopped in the app too', async () => {
    const e = await atRisk(async function* () { yield { type: 'plan', choice: { type: 'pack', discount: 90, units: 3 }, why: '' }; });
    assert.equal(e.s.run?.error, 'invalid');
    assert.equal(e.s.proposal, null);
  });

  test('a late answer after a restart changes nothing', async () => {
    let answer = () => {};
    let aborted = false;
    const e = await atRisk(async function* (_, signal) {
      signal.addEventListener('abort', () => { aborted = true; });
      await new Promise<void>((done) => { answer = done; });
      yield { type: 'plan', choice: { type: 'pack', discount: 30, units: 3 }, why: '' };
    });
    assert.equal(e.phase, 'think');
    e.reset();
    answer();
    await settle();
    assert.ok(aborted);
    assert.equal(e.s.proposal, null);
    assert.equal(e.s.run, null);
  });
});
