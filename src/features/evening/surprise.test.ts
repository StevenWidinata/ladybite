import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { boxNames, Evening } from './evening.ts';
import { clues, letter } from './surprise.ts';
import { samplePhoto, testAgent, testCounter } from './test-agent.ts';

const settle = () => new Promise((done) => setTimeout(done, 400));

/** The sample evening: 15 breads at risk, offered as 5 surprise boxes of 3. */
async function packs() {
  const e = new Evening(0, testAgent, testCounter);
  void e.usePhoto(samplePhoto);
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

describe('what Bu Kum writes in a surprise box', () => {
  test('clues only say what is true for the bread inside', () => {
    assert.deepEqual(clues(['sobek', 'croissant', 'donat']), [
      'Ada yang bertabur di atasnya.',
      'Salah satunya paling enak dihangatkan sebentar.',
      'Semuanya manis, cocok untuk teman minum teh.',
    ]);
    assert.ok(clues(['sosis', 'donat', 'sobek']).includes('Ada yang manis, ada yang gurih. Pas untuk sarapan besok.'));
    assert.ok(!clues(['sobek', 'polos', 'tawar']).some((c) => c.includes('isian')), 'no filling, no filling clue');
    assert.deepEqual(clues([]), ['Isinya roti pilihan hari ini.']);
  });

  test('a clue never names the bread', () => {
    const all = clues(['sobek', 'cokelat', 'keju', 'sosis', 'croissant', 'donat', 'klepon']).join(' ').toLowerCase();
    for (const name of ['sobek', 'cokelat', 'keju', 'sosis', 'croissant', 'donat', 'klepon']) assert.ok(!all.includes(name), name);
  });

  test('each order keeps its own letter, with its real box numbers', () => {
    const shop = 'Toko Roti Kenanga';
    assert.equal(letter({ orderId: 4, boxes: [3], boxCount: 5, shop }).say, 'Kotak nomor 3 milikmu!');
    assert.deepEqual(letter({ orderId: 4, boxes: [3], boxCount: 5, shop }), letter({ orderId: 4, boxes: [3], boxCount: 5, shop }));
    assert.match(letter({ orderId: 2, boxes: [3], boxCount: 5, shop }).body, /^Dari 5 kotak, kamu memilih nomor 3,/);
    assert.match(letter({ orderId: 2, boxes: [1], boxCount: 1, shop }).body, /^Kamu memilih kotak nomor 1,/);
    assert.equal(letter({ orderId: 3, boxes: [2, 5], boxCount: 5, shop }).say, 'Kotak nomor 2 dan 5 menunggumu!');
    assert.equal(letter({ orderId: 3, boxes: [2], boxCount: 5, shop }).hi, 'Terima kasih, sahabat Kenanga!');
  });

  test('no letter makes the bread sound unsold', () => {
    for (let id = 0; id < 4; id++) {
      const text = Object.values(letter({ orderId: id, boxes: [1], boxCount: 3, shop: 'Toko Roti Kenanga' })).join(' ').toLowerCase();
      assert.doesNotMatch(text, /buang|selamatkan|penyelamat|sisa|tidak laku|kurang laku/);
    }
  });

  test('a paid box remembers how many boxes there were', async () => {
    const e = await packs();
    e.pickBox(2);
    assert.equal(e.placeOrder()?.boxCount, 5);
  });
});
