import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { breads, guessBread, searchBreads, similarBreads } from './breads.ts';
import { DESCRIPTION_MAX, Evening } from './evening.ts';
import { testAgent, testCounter } from './test-agent.ts';

describe('bread drawings', () => {
  test('every drawing appears once', () => {
    assert.equal(breads.length, 45);
    assert.equal(new Set(breads.map((b) => b.id)).size, 45);
  });

  test('the shape of the bread decides the guess, not its filling', () => {
    assert.equal(guessBread('Roti sobek isi keju')?.icon, 'sobek');
    assert.equal(guessBread('Croissant cokelat')?.icon, 'croissant');
    assert.equal(guessBread('Donat keju')?.icon, 'donat');
    assert.equal(guessBread('Bolu pandan')?.icon, 'bolu');
    assert.equal(guessBread('Cheese cake')?.icon, 'cheesecake');
  });

  test('the description helps when the name is unusual', () => {
    assert.equal(guessBread('Roti awan'), null);
    const guess = guessBread('Roti awan', 'Gulungan lembut isi kayu manis dan gula aren');
    assert.equal(guess?.icon, 'gulung');
    assert.deepEqual(guess?.words, ['gulungan', 'kayu manis']);
  });

  test('a filling alone still points somewhere sensible', () => {
    assert.equal(guessBread('Kue pandan')?.icon, 'klepon');
    assert.equal(guessBread('Roti Keju Spesial!')?.icon, 'keju');
    assert.equal(guessBread('Onde-onde')?.icon, 'onde');
  });

  test('search understands other words for the same thing', () => {
    assert.deepEqual(searchBreads('pandan'), ['klepon', 'dadar']);
    assert.deepEqual(searchBreads('cinnamon'), ['gulung', 'churros']);
    assert.deepEqual(searchBreads('nanas'), ['nastar']);
    assert.ok(searchBreads('keju').includes('kastengel'));
    assert.equal(searchBreads('kej')[0], 'keju');
    assert.deepEqual(searchBreads('  '), []);
    assert.deepEqual(searchBreads('xyz'), []);
  });

  test('a whole phrase beats its separate words', () => {
    assert.deepEqual(searchBreads('kayu manis'), ['gulung', 'churros']);
  });

  test('similar drawings come from the same group', () => {
    assert.deepEqual(similarBreads('klepon'), ['onde', 'lapis', 'bika']);
  });
});

describe('new breads', () => {
  test('get a drawing guessed from their name and description', () => {
    const e = new Evening(0, testAgent, testCounter);
    e.addProduct('Roti awan', '18000', 'Gulungan lembut isi kayu manis');
    assert.equal(e.s.products.at(-1)?.icon, 'gulung');
    assert.equal(e.s.products.at(-1)?.description, 'Gulungan lembut isi kayu manis');
  });

  test('keep the drawing the owner picked', () => {
    const e = new Evening(0, testAgent, testCounter);
    e.addProduct('Roti awan', '18000', 'Gulungan lembut', 'polos');
    assert.equal(e.s.products.at(-1)?.icon, 'polos');
  });

  test('keep a short, tidy description and no empty one', () => {
    const e = new Evening(0, testAgent, testCounter);
    e.addProduct('Roti awan', '18000', `  lembut   ${'a'.repeat(80)}`);
    assert.equal(e.s.products.at(-1)?.description?.length, DESCRIPTION_MAX);
    assert.ok(e.s.products.at(-1)?.description?.startsWith('lembut a'));
    e.addProduct('Roti polos', '8000', '   ');
    assert.equal(e.s.products.at(-1)?.description, undefined);
  });
});
