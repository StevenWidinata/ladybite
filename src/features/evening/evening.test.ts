import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { Evening, rupiah } from './evening.ts';
import { testAgent } from './test-agent.ts';

const settle = () => new Promise((done) => setTimeout(done, 400));

async function counted() {
  const e = new Evening(0, testAgent);
  e.takePhoto();
  await settle();
  e.changeCount('croissant', -1);
  e.confirmCount();
  await settle();
  return e;
}

// Each test owns its evening, so they can wait at the same time.
describe('evening', { concurrency: true }, () => {
  test('README story: 24 counted, 23 confirmed, 9 sold, 6 donated, nothing wasted', async () => {
    const e = new Evening(0, testAgent);
    e.takePhoto();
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
    const e = new Evening(0, testAgent);
    (['pack', 'closed', 'donate'] as const).forEach((t) => e.toggleOfferType(t));
    e.takePhoto();
    await settle();
    e.confirmCount();
    await settle();
    assert.equal(e.phase, 'stuck');
    assert.equal(e.s.proposal, null);
  });

  test('a failed photo falls back to counting by hand, and unfit bread is never offered', async () => {
    const e = new Evening(0, testAgent);
    e.setPhotoFails(true);
    e.takePhoto();
    await settle();
    assert.equal(e.s.count, 'failed');
    e.countByHand();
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
    const e = new Evening(0, testAgent);
    assert.equal(e.addProduct(' ', '15000'), false);
    assert.equal(e.addProduct('Roti keju', '10'), false);
    assert.equal(e.addProduct('Roti keju', '15.000'), true);
    assert.equal(e.s.products.at(-1)?.price, 15000);
    assert.equal(rupiah(1234567), 'Rp1.234.567');
  });

  test('a real photo is never counted by the simulated AI', () => {
    const e = new Evening(0, testAgent);
    e.openCamera('shelf');
    e.usePhoto({ uri: 'data:,', width: 4, height: 3 });
    assert.equal(e.s.count, 'review');
    assert.equal(e.totalCount, 0);
    assert.equal(e.s.camera, null);
    assert.ok(e.s.photo);
    e.changeCount('donat', 1);
    e.confirmCount();
    e.usePhoto({ uri: 'data:,late', width: 4, height: 3 });
    assert.equal(e.s.count, 'done', 'a late photo cannot undo a confirmed count');
    e.recount();
    assert.equal(e.s.photo, null);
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
