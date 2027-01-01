import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { Evening, rupiah, type OfferType } from './evening.ts';
import { darkPhoto, samplePhoto, testAgent, testCounter } from './test-agent.ts';

const settle = () => new Promise((done) => setTimeout(done, 400));

async function counted() {
  const e = new Evening(0, testAgent, testCounter);
  void e.usePhoto(samplePhoto);
  await settle();
  e.changeCount('croissant', -1);
  e.confirmCount();
  await settle();
  return e;
}

// Each test owns its evening, so they can wait at the same time.
describe('evening', { concurrency: true }, () => {
  test('README story: 24 counted, 23 confirmed, 9 sold, 6 donated, nothing wasted', async () => {
    const e = new Evening(0, testAgent, testCounter);
    void e.usePhoto(samplePhoto);
    await settle();
    assert.equal(e.totalCount, 24);
    e.changeCount('croissant', -1);
    e.confirmCount();
    await settle();
    assert.equal(e.atRisk, 15);
    assert.equal(e.s.proposal?.type, 'pack');
    assert.equal(e.s.proposal?.discount, 35);
    assert.ok(e.s.run?.steps.length);
    assert.equal(e.s.offer, null, 'nothing goes live before approval');
    e.approve();
    assert.ok(e.offerIsLive);
    e.advanceClock();
    await settle();
    assert.equal(e.s.offerSold, 9);
    assert.equal(e.s.proposal?.type, 'donate');
    assert.equal(e.s.proposal?.units, 6);
    assert.equal(e.donated, 0);
    e.approve();
    assert.equal(e.donated, 6);
    assert.equal(e.offerLeft, 0);
    e.advanceClock();
    assert.equal(e.wasted, 0);
    assert.equal(e.s.donation?.status, 'diserahkan');
    e.approveAdvice();
    assert.equal(e.product('croissant').made, 21);
    e.activeProducts.forEach((p) => assert.equal(e.unitsOf(p).length, p.count));
  });

  test('money in when a plan sells out: only whole boxes count, and a donation brings none', async () => {
    const e = await counted();
    const plan = e.s.proposal;
    assert.ok(plan);
    const money = (type: OfferType, units: number) => {
      e.editProposal(type, 30, units);
      return e.moneyIn(e.s.proposal!);
    };
    assert.equal(money('pack', 15), 5 * e.s.proposal!.price);
    assert.equal(money('pack', 14), 4 * e.s.proposal!.price, 'two loose breads do not make a box');
    assert.equal(money('closed', 15), e.s.proposal!.items.reduce((t, i) => t + i.qty * e.discounted(e.product(i.id), 30), 0));
    assert.equal(money('donate', 15), 0);
  });

  test('a surprise box names every bread it may hold, also when some are gone', async () => {
    const e = await counted();
    assert.deepEqual(e.mayContain, []);
    e.approve();
    const all = ['Roti sobek', 'Croissant', 'Donat', 'Roti cokelat'];
    assert.deepEqual(e.mayContain, all);
    e.changeCart('pack', 4);
    assert.ok(e.placeOrder());
    assert.deepEqual(e.mayContain, all, 'the last box is not given away');
  });

  test('buyer orders, pays, gets a refund, cancels, and a code works only once', async () => {
    const e = await counted();
    e.approve();
    e.changeCart('pack', 1);
    const first = e.placeOrder();
    assert.ok(first);
    assert.equal(first.units, 3);
    assert.equal(e.offerLeft, 12);
    e.pay(first.id);
    await settle();
    assert.equal(first.status, 'dibayar');
    e.askRefund(first.id);
    assert.equal(e.waitingForOwner, 1);
    e.decideRefund(first.id, true);
    assert.equal(e.offerLeft, 15);
    assert.equal(e.s.revenue, 0);

    e.changeCart('pack', 5);
    const all = e.placeOrder();
    assert.ok(all);
    assert.equal(e.s.offer?.status, 'habis');
    assert.equal(e.placeOrder(), null);
    e.cancelOrder(all.id);
    assert.equal(e.offerLeft, 15);

    e.changeCart('pack', 1);
    const last = e.placeOrder();
    assert.ok(last);
    e.pay(last.id);
    await settle();
    assert.equal(e.handOver('LB-0000'), false);
    assert.equal(e.handOver(last.code.toLowerCase()), true);
    assert.equal(e.handOver(last.code), false);
  });

  test('rules are checked again on approval and on edits', async () => {
    const e = await counted();
    e.changeMaxDiscount(-30);
    e.approve();
    assert.equal(e.s.offer, null);
    assert.equal(e.editProposal('pack', 35, 15), false);
    assert.equal(e.editProposal('open', 5, 15), false);
    assert.equal(e.editProposal('pack', 10, 9), true);
    e.approve();
    assert.equal(e.offerLeft, 9);
  });

  test('a smaller donation cannot take bread that a buyer bought before ACC', async () => {
    const e = await counted();
    e.approve();
    e.advanceClock();
    await settle();
    assert.equal(e.s.proposal?.type, 'donate');
    assert.ok(e.editProposal('donate', 0, 3));
    e.changeCart('pack', 1);
    assert.ok(e.placeOrder(), 'a buyer takes a box while the owner is deciding');
    e.approve();
    assert.equal(e.s.donation, null, 'the owner has to change the plan first');
    assert.ok(e.s.proposal);
    e.s.offer?.items.forEach((i) => assert.ok(i.left >= 0, `${i.id} left ${i.left}`));
    assert.ok(e.editProposal('donate', 0, 3));
    e.approve();
    assert.equal(e.donated, 3);
    e.s.offer?.items.forEach((i) => assert.ok(i.left >= 0, `${i.id} left ${i.left}`));
  });

  test('a rejection leads to a different proposal', async () => {
    const e = await counted();
    e.reject('disc');
    await settle();
    assert.equal(e.s.proposal?.discount, 25);
    e.reject('type');
    await settle();
    assert.equal(e.s.proposal?.type, 'closed');
    e.reject('donate');
    await settle();
    assert.equal(e.s.proposal?.type, 'donate');
    e.approve();
    assert.equal(e.donated, 15);
  });

  test('the agent stops when every offer type is switched off', async () => {
    const e = new Evening(0, testAgent, testCounter);
    (['pack', 'closed', 'donate'] as const).forEach((t) => e.toggleOfferType(t));
    void e.usePhoto(samplePhoto);
    await settle();
    e.confirmCount();
    await settle();
    assert.equal(e.phase, 'stuck');
    assert.equal(e.s.proposal, null);
  });

  test('a failed photo falls back to counting by hand, and unfit bread is never offered', async () => {
    const e = new Evening(0, testAgent, testCounter);
    void e.usePhoto(darkPhoto);
    await settle();
    assert.equal(e.s.count, 'failed');
    assert.equal(e.s.countError, 'dark');
    e.countByHand();
    assert.equal(e.s.photo, darkPhoto, 'staff can still count from the photo');
    e.confirmCount();
    assert.equal(e.s.count, 'review');
    e.changeCount('donat', 5);
    e.toggleFit('donat');
    e.confirmCount();
    assert.equal(e.atRisk, 0);
    assert.equal(e.phase, 'calm');
  });

  test('without approval nothing is sold and the leftovers are reported', async () => {
    const e = await counted();
    e.advanceClock();
    await settle();
    e.advanceClock();
    assert.equal(e.s.offer, null);
    assert.equal(e.wasted, 15);
  });

  test('an approved offer keeps its prices when a normal price changes later', async () => {
    const e = await counted();
    assert.ok(e.editProposal('closed', 35, 15));
    e.approve();
    e.join();
    e.changeCart('donat', 1);
    assert.equal(e.cartTotal, 6000);
    e.changePrice('donat', -6000);
    assert.equal(e.product('donat').price, 3000);
    assert.equal(e.cartTotal, 6000, 'still the price the owner approved, above the floor');
    const order = e.placeOrder();
    assert.equal(order?.total, 6000);
  });

  test('a closed offer is hidden from buyers who are not registered', async () => {
    const e = await counted();
    assert.ok(e.editProposal('closed', 30, 15));
    e.approve();
    e.setMember(false);
    assert.equal(e.offerIsVisible, false);
    assert.equal(e.placeOrder(), null);
    e.join();
    e.changeCart('donat', 2);
    assert.equal(e.placeOrder()?.total, 13000);
  });

  test('the last loose bread does not keep a sold-out pack offer open', async () => {
    const e = new Evening(0, testAgent, testCounter);
    void e.usePhoto(samplePhoto);
    await settle();
    e.confirmCount();
    await settle();
    e.approve();
    const offer = e.s.offer!;
    assert.deepEqual([offer.units, offer.perPack, e.boxes.length], [16, 3, 5]);
    for (const box of e.boxes) {
      e.pickBox(box.no);
      assert.ok(e.placeOrder());
    }
    assert.equal(e.offerLeft, 1);
    assert.equal(offer.status, 'habis', 'no box is left to buy');
    assert.equal(e.offerIsLive, false);
    e.cancelOrder(e.s.orders[0].id, true);
    assert.equal(offer.status, 'live', 'a cancelled box can be bought again');
    e.pickBox(e.boxes.find((b) => b.status === 'free')!.no);
    assert.ok(e.placeOrder());
    assert.equal(offer.status, 'habis');
    for (const o of e.s.orders) if (o.status === 'bayar') e.markPaid(o.id);
    e.advanceClock();
    await settle();
    assert.equal(e.s.proposal?.followUp, true, 'Pak Kum still plans for the loose bread');
    assert.equal(e.s.proposal?.units, 1);
  });

  test('a payment still finishes when the owner asks for a new plan', async () => {
    const e = await counted();
    e.approve();
    e.changeCart('pack', 1);
    const order = e.placeOrder();
    assert.ok(order);
    e.pay(order.id);
    void e.think();
    await settle();
    assert.equal(order.status, 'dibayar');
  });

  test('new products need a name and a sensible price', () => {
    const e = new Evening(0, testAgent, testCounter);
    assert.equal(e.addProduct(' ', '15000'), false);
    assert.equal(e.addProduct('Roti keju', '10'), false);
    assert.equal(e.addProduct('Roti keju', '15.000'), true);
    assert.equal(e.s.products.at(-1)?.price, 15000);
    assert.equal(rupiah(1234567), 'Rp1.234.567');
  });

  test('an AI count is only a suggestion until staff confirm it', async () => {
    const e = new Evening(0, testAgent, testCounter);
    e.openCamera('shelf');
    void e.usePhoto(samplePhoto);
    assert.equal(e.s.count, 'loading');
    assert.equal(e.s.camera, null);
    await settle();
    assert.equal(e.s.count, 'review');
    assert.equal(e.s.countedBy, 'ai');
    assert.deepEqual(e.s.unsure, ['donat']);
    assert.equal(e.s.run, null, 'the agent waits for staff');
    e.changeCount('donat', 1);
    assert.deepEqual(e.s.unsure, []);
    e.confirmCount();
    void e.usePhoto(darkPhoto);
    assert.equal(e.s.count, 'done', 'a late photo cannot undo a confirmed count');
    e.recount();
    assert.equal(e.s.photo, null);
  });

  test('counting by hand while the AI is still busy keeps the numbers of staff', async () => {
    const e = new Evening(0, testAgent, testCounter);
    void e.usePhoto(samplePhoto);
    e.countByHand();
    e.changeCount('donat', 2);
    await settle();
    assert.equal(e.totalCount, 2);
    assert.equal(e.s.countedBy, 'tangan');
  });

  test('without a connection the photo stays, so staff can retry or count from it', async () => {
    const e = new Evening(0, testAgent, testCounter);
    const own = { uri: 'sendiri', width: 4, height: 3 };
    void e.usePhoto(own);
    await settle();
    assert.equal(e.s.countError, 'offline');
    assert.equal(e.s.photo, own);
    void e.usePhoto(own);
    assert.equal(e.s.count, 'loading');
    e.retakePhoto();
    await settle();
    assert.equal(e.s.count, 'none');
  });

  test('only our own paid codes can be scanned, and only once', async () => {
    const e = await counted();
    e.approve();
    e.changeCart('pack', 1);
    const order = e.placeOrder();
    assert.ok(order);
    assert.equal(e.scanned(order.code), false, 'not paid yet');
    e.pay(order.id);
    await settle();
    for (const wrong of ['', ' ', 'https://example.com', 'LB-1']) {
      assert.equal(e.scanned(wrong), false);
      assert.equal(e.handOver(wrong), false);
    }
    assert.equal(order.status, 'dibayar');
    assert.equal(e.scanned(order.code), true);
    assert.equal(e.scanned(order.code), false);
  });
});
