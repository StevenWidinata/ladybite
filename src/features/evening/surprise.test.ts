import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { boxNames, Evening } from './evening.ts';

const settle = () => new Promise((done) => setTimeout(done, 400));

/** The sample evening: 15 breads at risk, offered as 5 surprise boxes of 3. */
async function packs() {
  const e = new Evening(0);
  e.takePhoto();
  await settle();
  e.changeCount('croissant', -1);
  e.confirmCount();
  await settle();
  e.approve();
  return e;
}

const statuses = (e: Evening) => e.boxes.map((b) => `${b.no}:${b.status}`).join(' ');

describe('numbered surprise boxes', { concurrency: true }, () => {
  test('the buyer picks box numbers and the order keeps them', async () => {
    const e = await packs();
    assert.equal(statuses(e), '1:free 2:free 3:free 4:free 5:free');
    e.pickBox(3);
    e.pickBox(5);
    assert.equal(e.s.cart.pack, 2);
    assert.equal(e.cartUnits, 6);
    e.pickBox(5);
    assert.equal(e.s.cart.pack, 1, 'tapping a picked box puts it back');
    const order = e.placeOrder();
    assert.deepEqual(order?.boxes, [3]);
    assert.equal(order?.units, 3);
    assert.equal(statuses(e), '1:free 2:free 3:taken 4:free 5:free');
    assert.deepEqual(e.s.cartBoxes, []);
  });

  test('a sold box cannot be picked again', async () => {
    const e = await packs();
    e.pickBox(2);
    e.placeOrder();
    e.pickBox(2);
    assert.equal(e.s.cart.pack ?? 0, 0);
    e.pickBox(9);
    assert.equal(e.s.cart.pack ?? 0, 0, 'there is no box 9');
  });

  test('a cancelled or refunded box is free again', async () => {
    const e = await packs();
    e.pickBox(1);
    const cancelled = e.placeOrder();
    assert.ok(cancelled);
    e.cancelOrder(cancelled.id);
    assert.equal(e.boxes[0].status, 'free');

    e.pickBox(4);
    const refunded = e.placeOrder();
    assert.ok(refunded);
    e.pay(refunded.id);
    await settle();
    e.askRefund(refunded.id);
    e.decideRefund(refunded.id, true);
    assert.equal(statuses(e), '1:free 2:free 3:free 4:free 5:free');
  });

  test('sold boxes keep their number while the rest stays countable', async () => {
    const e = await packs();
    e.pickBox(4);
    e.pickBox(5);
    e.placeOrder();
    assert.equal(statuses(e), '1:free 2:free 3:free 4:taken 5:taken');
    assert.equal(e.boxes.filter((b) => b.status === 'free').length, e.offerLeft / 3);
  });

  test('choosing only how many boxes still gives them numbers', async () => {
    const e = await packs();
    e.pickBox(2);
    e.changeCart('pack', 1);
    assert.deepEqual(e.placeOrder()?.boxes, [1, 2]);
  });

  test('box numbers read like a sentence', () => {
    assert.equal(boxNames([3]), 'kotak nomor 3');
    assert.equal(boxNames([2, 5]), 'kotak nomor 2 dan 5');
    assert.equal(boxNames([1, 2, 4]), 'kotak nomor 1, 2 dan 4');
  });
});
