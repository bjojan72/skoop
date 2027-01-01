import test from 'node:test';
import assert from 'node:assert/strict';
import { passerLopingen, lopingTekst } from '../src/loping.js';
import { passformFor } from '../src/data/modeller.js';

test('underlag og bruk: ukjent er aldri det samme som nei', () => {
  const valg = { underlag: 'vei', bruk: 'daglig' };
  assert.equal(passerLopingen({ underlag: ['vei'], bruk: ['daglig'] }, valg), true);
  assert.equal(passerLopingen({ underlag: ['vei'], bruk: null }, valg), null);
  assert.equal(passerLopingen(null, valg), null);
  assert.equal(passerLopingen({ underlag: ['sti'], bruk: null }, valg), false);
  assert.equal(passerLopingen(null, {}), true);
});

test('valgene som tekst', () => {
  assert.equal(lopingTekst({ underlag: 'vei', bruk: 'daglig' }), 'asfalt, grus og mølle + daglig trening');
  assert.equal(lopingTekst({ underlag: '', bruk: '' }), '');
});

test('Pegasus 42 dame bruker damesiden hos Nike som kilde', () => {
  assert.match(passformFor('Nike Pegasus 42 dame').kilde, /til-dame/);
  assert.match(passformFor('Nike Pegasus 42 herre').kilde, /til-herre/);
});
