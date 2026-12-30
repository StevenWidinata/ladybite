import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { AgentError } from '../agent/protocol.ts';
import { accountErrors } from '../auth/auth.ts';
import { Evening } from './evening.ts';
import { co2Text, dateText, SAMPLE_NIGHTS, suggestMade, totals } from './history.ts';
import { samplePhoto, testAgent, testCounter } from './test-agent.ts';

const settle = () => new Promise((done) => setTimeout(done, 400));
const fresh = () => new Evening(0, testAgent, testCounter);
const again = (e: Evening) => {
  const next = fresh();
  assert.equal(next.load(e.save()), true);
  return next;
};

async function live() {
  const e = fresh();
  void e.usePhoto(samplePhoto);
  await settle();
  e.confirmCount();
  await settle();
  e.approve();
  return e;
}

describe('history', { concurrency: true }, () => {
  test('the agent starts again when leaving the page cut it off, but not after another problem', async () => {
    const saved = async (code: 'offline' | 'quota') => {
      const e = new Evening(0, async function* () { throw new AgentError(code); }, testCounter);
      void e.usePhoto(samplePhoto);
      await settle();
      e.confirmCount();
      await settle();
      assert.deepEqual([e.phase, e.s.run?.error], ['failed', code]);
      return e.save();
    };
    const back = fresh();
    back.load(await saved('offline'));
    await settle();
    assert.equal(back.phase, 'proposal');
    const full = fresh();
    full.load(await saved('quota'));
    await settle();
    assert.equal(full.phase, 'failed', 'a full quota must not be asked again and again');
    const server = fresh();
    server.load(await saved('offline'), false);
    assert.equal(server.phase, 'failed');
  });

  test('a closed evening is recorded once, and a refund after closing still changes it', async () => {
    const e = await live();
    e.pickBox(1);
    const order = e.placeOrder()!;
    e.pay(order.id);
    await settle();
    e.askRefund(order.id);
    e.advanceClock();
    await settle();
    e.advanceClock();
    assert.equal(e.history.length, 1);
    const before = { ...e.history[0] };
    assert.equal(before.sold + before.donated + before.wasted, before.atRisk);
    assert.equal(before.simulated, before.sold - order.units);
    assert.equal(e.startNextNight(), false, 'the refund comes first');
    e.decideRefund(order.id, true);
    assert.equal(e.history[0].sold, before.sold - order.units);
    assert.equal(e.history[0].wasted, before.wasted + order.units);
    assert.equal(e.history[0].revenue, before.revenue - order.total);
  });

  test('the next night keeps breads, approved production and history, not the count', async () => {
    const e = await live();
    e.advanceClock();
    await settle();
    e.advanceClock();
    e.approveAdvice();
    const made = e.product('croissant').made;
    assert.ok(made < 24);
    assert.equal(e.startNextNight(), true);
    assert.equal(e.product('croissant').made, made);
    assert.deepEqual([e.s.count, e.totalCount, e.s.orders.length, e.history.length, e.now], ['none', 0, 0, 1, '19.00']);
    e.reset();
    assert.equal(e.history.length, 1, 'starting over keeps the history');
    e.advanceClock();
    e.advanceClock();
    assert.equal(e.history.length, 1, 'an evening without a count is not recorded');
  });

  test('advice looks at the last week, and the samples add up', () => {
    const night = (made: number, over: number) => ({ ...SAMPLE_NIGHTS[0], breads: [{ id: 'a', name: 'A', icon: 'donat' as const, made, over }] });
    assert.equal(suggestMade([night(20, 5)], 'a'), 17);
    assert.equal(suggestMade([night(999, 0), ...Array(7).fill(night(20, 0))], 'a'), 20);
    assert.equal(suggestMade([], 'a'), null);
    for (const n of SAMPLE_NIGHTS) assert.equal(n.breads.reduce((t, b) => t + b.over, 0), n.sold + n.donated + n.wasted);
    assert.deepEqual([totals([]).saved, co2Text(0), co2Text(10), co2Text(100)], [0, '0 g', '733 g', '7,3 kg']);
    assert.equal(dateText('2026-12-30'), 'Rabu, 30 Des');
  });
});

describe('saving', { concurrency: true }, () => {
  test('an evening continues where it stopped, with orders tied to the live offer', async () => {
    const e = await live();
    e.pickBox(2);
    const order = e.placeOrder()!;
    e.pay(order.id);
    const next = again(e);
    assert.equal(next.order(order.id)?.status, 'bayar', 'an unfinished payment can be tried again');
    assert.equal(next.order(order.id)?.offer, next.s.offer);
    assert.deepEqual(next.boxes, e.boxes);
    const left = next.offerLeft;
    next.cancelOrder(order.id);
    assert.equal(next.offerLeft, left + order.units);
    next.pickBox(1);
    assert.notEqual(next.placeOrder()?.code, order.code);
  });

  test('a closed evening is not recorded twice', async () => {
    const e = await live();
    e.advanceClock();
    await settle();
    e.advanceClock();
    const next = again(e);
    next.advanceClock();
    next.seeOffer();
    assert.deepEqual(next.history, e.history);
  });

  test('an interrupted agent starts again, and photos are never saved', async () => {
    const e = fresh();
    void e.usePhoto({ uri: 'data:rahasia', width: 4, height: 3 });
    assert.ok(!e.save().includes('rahasia'));
    assert.equal(again(e).s.count, 'none');
    void e.usePhoto(samplePhoto);
    e.countByHand();
    e.changeCount('donat', 9);
    e.confirmCount();
    assert.equal(e.s.run?.status, 'jalan');
    const next = again(e);
    await settle();
    assert.ok(next.s.proposal);
  });

  test('broken or old data is ignored', () => {
    const e = fresh();
    const good = JSON.parse(e.save());
    const bad = ['', 'null', '{}', '[]', '{"v":1}', JSON.stringify({ ...good, v: 0 }),
      JSON.stringify({ ...good, s: { ...good.s, products: [] } }), JSON.stringify({ ...good, s: { ...good.s, log: 'x' } }),
      JSON.stringify({ ...good, s: { ...good.s, orders: [{ offer: 3 }] } })];
    for (const text of bad) assert.equal(e.load(text), false, text.slice(0, 40));
    assert.equal(e.s.products.length, 4);
  });
});

describe('alerts', { concurrency: true }, () => {
  test('only when wanted, only for offers the buyer may see, and without naming the breads', async () => {
    const run = async (wanted: boolean, member: boolean) => {
      const e = fresh();
      const sent: string[] = [];
      e.onOffer = (a) => sent.push(`${a.title} ${a.body}`);
      e.setAlerts(wanted);
      e.setMember(member);
      void e.usePhoto(samplePhoto);
      await settle();
      e.confirmCount();
      await settle();
      assert.equal(sent.length, 0, 'nothing before the owner approves');
      e.approve();
      return { e, sent };
    };
    const [yes, off, stranger] = await Promise.all([run(true, true), run(false, true), run(true, false)]);
    assert.equal(yes.sent.length, 1);
    assert.doesNotMatch(yes.sent[0], /croissant|donat|sobek|cokelat/i);
    assert.equal(yes.e.newOffer, true);
    yes.e.seeOffer();
    assert.equal(yes.e.newOffer, false);
    assert.deepEqual([off.sent.length, off.e.newOffer], [0, true]);
    assert.deepEqual([stranger.sent.length, stranger.e.newOffer], [0, false]);
  });
});

test('account forms', () => {
  assert.deepEqual(accountErrors({ email: ' a@b.co ', password: 'x' }), {});
  assert.deepEqual(Object.keys(accountErrors({ name: ' ', email: 'a@b', password: 'pendek' })), ['name', 'email', 'password']);
  assert.deepEqual(accountErrors({ name: 'Ayu', email: 'a@b.co', password: 'panjang-1' }), {});
});
