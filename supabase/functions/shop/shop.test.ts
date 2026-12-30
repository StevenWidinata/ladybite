import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, test } from 'node:test';

import type { AgentEvent, CountAnswer } from '../../../src/features/agent/protocol.ts';
import { testAgent } from '../../../src/features/evening/test-agent.ts';
import { OnlineError, OnlineEvening, type OnlineAnswer } from '../../../src/features/shop/online.ts';
import { createPaymentHandler } from '../payment/handler.ts';
import { SharedEvening, type Who } from './actions.ts';
import { createShop, shopRequest, type Payment, type Store } from './shop.ts';

const boss: Who = { user: 'boss', role: 'pemilik' };
const staff: Who = { user: 'staff', role: 'staf' };
const ayu: Who = { user: 'ayu', role: 'pembeli' };
const budi: Who = { user: 'budi', role: 'pembeli' };
const KEY = 'server-key';

/** Shuffles nothing but, like the real database, loses object identity and key order. */
const reorder = (v: unknown): unknown => Array.isArray(v) ? v.map(reorder)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, reorder(x)])) : v;

function setup({ agent = (shop: Parameters<typeof testAgent>[0], signal: AbortSignal) => testAgent(shop, signal) as AsyncIterable<AgentEvent>, allowed = true, signatureKey = undefined as string | undefined } = {}) {
  let row = { version: 0, state: null as unknown };
  const payments = new Map<string, Payment & { status: string }>();
  const jobs: Promise<unknown>[] = [];
  const store: Store = {
    load: async () => ({ version: row.version, state: structuredClone(row.state) }),
    save: async (_, version, state) => {
      await new Promise((r) => setTimeout(r, 1));
      if (row.version !== version) return false;
      row = { version: version + 1, state: reorder(state) };
      return true;
    },
    addPayment: async ({ id, shop, order, amount }) => void payments.set(id, { id, shop, order, amount, status: 'pending' }),
    payment: async (id) => payments.get(id) ?? null,
    settle: async (id, status) => { const p = payments.get(id)!; if (p.status === 'pending') p.status = status; },
  };
  const shop = createShop({
    store, agent, createPayment: async ({ id }) => `https://pay/${id}`,
    count: async (): Promise<CountAnswer> => ({ type: 'counted', others: 0, breads: [] }),
    aiAllowed: async () => allowed, background: (work) => void jobs.push(work),
  });
  const signal = new AbortController().signal;
  const send = async (who: Who, request: unknown) => {
    const parsed = shopRequest.safeParse(request);
    if (!parsed.success) return { status: 400, body: undefined as never };
    return await shop.handle('s', who, parsed.data, signal) as { status: number; body: { version: number; message: string; order?: number; view: ReturnType<typeof JSON.parse> } };
  };
  const act = (who: Who, name: string, input: unknown = {}) => send(who, { do: 'act', name, input });
  const settled = async () => { while (jobs.length) await jobs.shift(); };
  const webhook = createPaymentHandler({ serverKey: KEY, signatureKey, settle: shop.settle });
  const notify = (id: string, amount: number | string, status = 'settlement', key = KEY) => {
    const gross = `${amount}.00`;
    const sign = createHash('sha512').update(`${id}200${gross}${key}`).digest('hex');
    return webhook(new Request('http://x', { method: 'POST', body: JSON.stringify({ order_id: id, status_code: '200', gross_amount: gross, signature_key: sign, transaction_status: status, extra: 1 }) }));
  };
  const count = () => act(staff, 'confirmCount', { by: 'ai', breads: [{ id: 'sobek', count: 6, fit: true }, { id: 'croissant', count: 7, fit: true }, { id: 'donat', count: 5, fit: true }, { id: 'cokelat', count: 5, fit: true }] });
  const live = async () => {
    await count();
    await settled();
    const { body } = await act(boss, 'think');
    await act(boss, 'approve', { id: body.view.s.proposal.id });
    return (await send(ayu, { do: 'view' })).body.view.offers[0];
  };
  const order = (who: Who, offer: { no: number }, boxes: number[]) => act(who, 'placeOrder', { offer: offer.no, cart: {}, boxes });
  const row_ = () => row;
  /** A phone that talks to this server. */
  const phone = (who: Who) => {
    const net = { down: false };
    const e = new OnlineEvening({ name: who.user, role: who.role, shop: 's' }, async (request) => {
      if (net.down) throw new OnlineError('offline');
      const { status, body } = await send(who, request);
      if (status !== 200) throw new OnlineError(status === 403 ? 'forbidden' : 'server');
      return JSON.parse(JSON.stringify(body)) as OnlineAnswer;
    }, async () => ({ type: 'counted', others: 0, breads: [{ id: 'sobek', count: 9, sure: true }] }));
    return Object.assign(e, { net });
  };
  return { send, act, settled, notify, count, live, order, payments, row: row_, phone };
}

/** Waits for something that happens in the background. */
const until = async (check: () => boolean) => {
  for (let i = 0; !check(); i++) {
    assert.ok(i < 200, 'This never happened');
    await new Promise((r) => setTimeout(r, 10));
  }
};

describe('shared shop', { concurrency: true }, () => {
  test('a whole evening over four phones, and the agent works in the background', async () => {
    const t = setup();
    assert.equal((await t.count()).body.view.s.run.status, 'jalan');
    await t.settled();
    const seen = (await t.send(boss, { do: 'view' })).body.view;
    assert.ok(seen.s.run.steps.length > 0);
    assert.equal(seen.s.proposal.units, 15);
    const offer = await t.live();
    assert.equal(offer.type, 'pack');
    const placed = await t.order(ayu, offer, [2]);
    const id = placed.body.order!;
    const paying = await t.send(ayu, { do: 'pay', order: id });
    assert.match(paying.body.view.s.orders[0].payUrl, /^https:\/\/pay\//);
    const [payment] = t.payments.values();
    assert.equal(payment.amount, paying.body.view.s.orders[0].total);
    assert.equal((await t.notify(payment.id, payment.amount)).status, 200);
    assert.equal((await t.notify(payment.id, payment.amount)).status, 200);
    const mine = (await t.send(ayu, { do: 'view' })).body.view.s.orders[0];
    assert.equal(mine.status, 'dibayar');
    assert.equal((await t.send(boss, { do: 'view' })).body.view.s.revenue, payment.amount, 'a repeated message counts once');
    const codes = await Promise.all([1, 2, 3].map(() => t.act(staff, 'handOver', { code: mine.code })));
    assert.equal(codes.filter((c) => /selesai$/.test(c.body.message)).length, 1, 'one code, one handover');
    await t.act(boss, 'advanceClock');
    await t.settled();
    assert.equal((await t.send(boss, { do: 'view' })).body.view.s.simulatedSold, 0, 'no made-up buyers here');
    await t.act(boss, 'advanceClock');
    assert.equal((await t.send(boss, { do: 'view' })).body.view.history.length, 1);
  });

  test('looking changes nothing', async () => {
    const t = setup();
    await t.live();
    const { version } = t.row();
    for (const who of [boss, staff, ayu]) await t.send(who, { do: 'view' });
    assert.equal(t.row().version, version);
  });

  test('ten buyers want the same box: one gets it, and stock never goes below zero', async () => {
    const t = setup();
    const offer = await t.live();
    const buyers = Array.from({ length: 7 }, (_, i): Who => ({ user: `b${i}`, role: 'pembeli' }));
    const same = await Promise.all(buyers.map((b) => t.order(b, offer, [1])));
    assert.equal(same.filter((r) => r.body.order).length, 1);
    await Promise.all(buyers.map((b, i) => t.order(b, offer, [i + 1])));
    const { s, offers } = (await t.send(boss, { do: 'view' })).body.view;
    const left = offers[0].items.reduce((n: number, i: { left: number }) => n + i.left, 0);
    assert.ok(offers[0].items.every((i: { left: number }) => i.left >= 0));
    assert.equal(left + s.orders.reduce((n: number, o: { units: number }) => n + o.units, 0), 15);
  });

  test('nobody can do the job of another role', async () => {
    const t = setup();
    await t.count();
    await t.settled();
    for (const [who, name] of [[ayu, 'approve'], [staff, 'approve'], [staff, 'changePrice'], [ayu, 'confirmCount'], [ayu, 'handOver'], [staff, 'decideRefund'], [boss, 'placeOrder'], [ayu, 'advanceClock']] as const) {
      assert.equal((await t.act(who, name, { id: 1 })).status, 403, `${who.role} ${name}`);
    }
    for (const name of ['reset', 'wipe', 'markPaid', 'constructor', '__proto__', 'toString', 'pay']) assert.equal((await t.act(boss, name)).status, 404, name);
    assert.equal((await t.send(ayu, { do: 'count', photo: '/9j/AAAA', breads: [{ id: 'a', name: 'a' }] })).status, 403);
  });

  test('strange values are refused before they reach the shop', async () => {
    const t = setup();
    const offer = await t.live();
    const { version } = t.row();
    for (const input of [{ offer: offer.no, cart: { pack: -1 }, boxes: [] }, { offer: offer.no, cart: {}, boxes: [1.5] }, { offer: offer.no, cart: {}, boxes: [1], total: 1 }]) {
      assert.equal((await t.act(ayu, 'placeOrder', input)).status, 400);
    }
    assert.equal((await t.act(ayu, 'placeOrder', { offer: offer.no, cart: { pack: 3 }, boxes: [] })).body.order, undefined);
    assert.equal((await t.order(ayu, offer, [99])).body.order, undefined);
    assert.equal((await t.act(boss, 'changePrice', { id: 'x', by: 1000 })).status, 200);
    assert.equal((await t.act(boss, 'editProposal', { id: 1, type: 'pack', discount: 900, units: 1 })).status, 400);
    assert.equal(t.row().version, version);
  });

  test('buyers see only themselves, and staff see no money', async () => {
    const t = setup();
    const offer = await t.live();
    const id = (await t.order(ayu, offer, [1])).body.order!;
    const view = (await t.send(budi, { do: 'view' })).body.view;
    assert.deepEqual([view.s.orders, view.s.run, view.s.log, view.history, view.s.revenue], [[], null, [], [], 0]);
    assert.deepEqual(view.offers[0].taken, [1]);
    assert.ok(!JSON.stringify(view).includes('ayu'));
    assert.ok(view.s.products.every((p: { count: number; made: number }) => !p.count && !p.made));
    const paying = await t.send(budi, { do: 'pay', order: id });
    assert.equal(t.payments.size, 0);
    assert.equal(paying.body.view.s.orders.length, 0);
    for (const name of ['cancelOrder', 'askRefund']) await t.act(budi, name, { id });
    assert.equal((await t.send(ayu, { do: 'view' })).body.view.s.orders[0].status, 'bayar');
    const crew = (await t.send(staff, { do: 'view' })).body.view;
    assert.deepEqual([crew.s.revenue, crew.history, crew.s.orders[0].buyer], [0, [], undefined]);
  });

  test('forged, changed and late payments', async () => {
    const t = setup();
    const offer = await t.live();
    const id = (await t.order(ayu, offer, [1])).body.order!;
    await t.send(ayu, { do: 'pay', order: id });
    await t.send(ayu, { do: 'pay', order: id });
    assert.equal(t.payments.size, 1, 'one open payment per order');
    const [p] = t.payments.values();
    assert.equal((await t.notify(p.id, p.amount, 'settlement', 'guess')).status, 403);
    assert.equal((await t.notify(p.id, 1)).status, 400);
    assert.equal((await t.notify('ladybite-other', p.amount)).status, 404);
    for (const open of ['pending', 'deny']) assert.equal((await t.notify(p.id, p.amount, open)).status, 200);
    await t.send(ayu, { do: 'pay', order: id });
    assert.equal(t.payments.size, 1, 'a refused card does not start a second payment');
    assert.equal((await t.send(ayu, { do: 'view' })).body.view.s.orders[0].status, 'bayar');
    await t.act(ayu, 'cancelOrder', { id });
    assert.equal((await t.notify(p.id, p.amount)).status, 200);
    assert.equal((await t.send(ayu, { do: 'view' })).body.view.s.orders[0].status, 'kembali');
    assert.equal((await t.send(boss, { do: 'view' })).body.view.s.revenue, 0);
    assert.equal(p.status, 'late');
  });

  test('a payment is checked with the signature key once Midtrans has its own', async () => {
    const t = setup({ signatureKey: 'signature-key' });
    const offer = await t.live();
    const id = (await t.order(ayu, offer, [1])).body.order!;
    await t.send(ayu, { do: 'pay', order: id });
    const [p] = t.payments.values();
    assert.equal((await t.notify(p.id, p.amount, 'settlement', KEY)).status, 403, 'the server key no longer signs');
    assert.equal((await t.notify(p.id, p.amount, 'settlement', 'signature-key')).status, 200);
    assert.equal((await t.send(ayu, { do: 'view' })).body.view.s.orders[0].status, 'dibayar');
  });

  test('only one unpaid order each, and it is let go after 15 minutes', async () => {
    const t = setup();
    const offer = await t.live();
    await t.order(ayu, offer, [1]);
    assert.equal((await t.order(ayu, offer, [2])).body.order, undefined);
    const e = new SharedEvening();
    assert.equal(e.load(JSON.stringify(t.row().state), false), true);
    const left = e.offerLeft;
    assert.equal(e.tidy(), false);
    assert.equal(e.tidy(Date.now() + 16 * 60_000), true);
    assert.equal(e.offerLeft, left + 3);
  });

  test('an old button cannot approve a newer plan, and a full quota leaves the backup plan', async () => {
    const t = setup();
    await t.count();
    await t.settled();
    const first = (await t.send(boss, { do: 'view' })).body.view.s.proposal.id;
    await t.act(boss, 'reject', { id: first, reason: 'disc' });
    await t.settled();
    const late = await t.act(boss, 'approve', { id: first });
    assert.match(late.body.message, /sudah berganti/);
    assert.equal(late.body.view.s.offer, null);
    const full = setup({ allowed: false });
    await full.count();
    await full.settled();
    assert.equal((await full.send(boss, { do: 'view' })).body.view.s.run.error, 'quota');
    assert.ok((await full.act(boss, 'useBackupPlan')).body.view.s.proposal);
  });

  test('pickup codes cannot be guessed from an earlier one', async () => {
    const t = setup();
    const offer = await t.live();
    const codes = await Promise.all(['a', 'b', 'c'].map(async (user, i) => {
      await t.order({ user, role: 'pembeli' }, offer, [i + 1]);
      return (await t.send({ user, role: 'pembeli' }, { do: 'view' })).body.view.s.orders[0].code as string;
    }));
    assert.ok(codes.every((c) => /^LB-\d{6}$/.test(c)));
    const [a, b, c] = codes.map((x) => Number(x.slice(3)));
    assert.ok(!(b - a === 37 && c - b === 37));
  });

  test('phones: a count in progress survives news, and a finished count reaches the owner', async () => {
    const t = setup();
    const [mas, pak] = [t.phone(staff), t.phone(boss)];
    await Promise.all([mas.refresh(), pak.refresh()]);
    await mas.usePhoto({ uri: 'x', width: 1, height: 1 });
    assert.deepEqual([mas.s.count, mas.totalCount], ['review', 9]);
    pak.changePrice('sobek', 500);
    pak.changePrice('sobek', 500);
    pak.changePrice('sobek', 500);
    assert.equal(pak.product('sobek').price, 19_500);
    const priceOnServer = () => (t.row().state as { s: { products: { id: string; price: number }[] } }).s.products.find((x) => x.id === 'sobek')!.price;
    await until(() => priceOnServer() === 19_500);
    await pak.refresh();
    assert.equal(pak.product('sobek').price, 19_500);
    await mas.refresh();
    assert.deepEqual([mas.s.count, mas.totalCount, mas.product('sobek').price], ['review', 9, 19_500]);
    mas.confirmCount();
    await until(() => mas.s.count === 'done');
    await t.settled();
    await pak.refresh();
    assert.equal(pak.phase, 'proposal');
  });

  test('phones: news about an offer, a box that is gone, and paying', async () => {
    const t = setup();
    const [a, b] = [t.phone(ayu), t.phone(budi)];
    let alerts = 0;
    a.onOffer = () => alerts++;
    a.setAlerts(true);
    await a.refresh();
    await t.live();
    await Promise.all([a.refresh(), b.refresh()]);
    await a.refresh();
    assert.deepEqual([alerts, a.newOffer, a.alerts], [1, true, true]);
    a.pickBox(1);
    b.pickBox(1);
    b.pickBox(2);
    const [order, twice] = await Promise.all([a.submitOrder(), a.submitOrder()]);
    assert.equal(order?.boxes?.[0], 1);
    assert.equal(twice, null);
    await b.refresh();
    assert.deepEqual([b.s.cartBoxes, b.s.cart.pack], [[2], 1]);
    assert.match(await a.paymentPage(order!.id) ?? '', /^https/);
    a.net.down = true;
    a.cancelOrder(order!.id);
    await until(() => a.offline);
    assert.deepEqual([a.offline, a.order(order!.id)?.status], [true, 'bayar']);
    a.net.down = false;
    await a.refresh();
    assert.equal(a.offline, false);
  });

  test('phones: a change the server never got goes back', async () => {
    const t = setup();
    const pak = t.phone(boss);
    await pak.refresh();
    pak.net.down = true;
    pak.changeMaxDiscount(10);
    assert.equal(pak.s.rules.maxDiscount, 50);
    await until(() => pak.offline);
    pak.net.down = false;
    await pak.refresh();
    assert.equal(pak.s.rules.maxDiscount, 40);
  });
});
