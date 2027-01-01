import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dinStr, paaLager } from '../src/prisvelger.js';
import { storrelseIMerke } from '../src/passform.js';
import { VIS_PRISER } from '../src/brytere.js';

test('størrelsen regnes fra skoen løperen har, og gjettes ikke uten sko eller tabell', () => {
  const minSko = { merke: 'Nike', str: 44.5, passform: 'passe' };
  assert.equal(dinStr({ kjonn: 'herre', minSko }, 'hoka', 'Clifton 10').eu, storrelseIMerke(minSko, 'hoka', { modell: 'Clifton 10', kjonn: 'herre' }).eu);
  assert.ok(dinStr({ kjonn: 'dame', fotCm: 24.5 }, 'altra', 'Experience Flow 3').eu);
  assert.equal(dinStr({}, 'hoka', 'Clifton 10'), null);
  assert.equal(dinStr({ minSko }, '', 'Mythos'), null);
});
test('bare riktig kjønn og riktig størrelse teller som på lager', () => {
  const r = [{ k: 'dame', s: [44] }, { k: 'herre', s: [43.33, 45] }, { k: 'unisex', s: [44] }];
  assert.deepEqual(paaLager(r, 44, 'herre').map((x) => x.k), ['unisex']);
  assert.equal(paaLager(r, 43, 'herre').length, 0);
  assert.equal(paaLager(r, 43.33, 'herre').length, 1);
});
test('lenkene til butikken kommer etter spørsmålet om passform', { skip: !VIS_PRISER }, async () => {
  const h = await readFile('guide/priser/index.html', 'utf8');
  for (const [a] of h.matchAll(/<article class="prissko"[\s\S]*?<\/article>/g)) {
    assert.ok(!a.slice(0, a.indexOf('<details>')).includes('trackmytarget'));
    if (!/data-merke=""/.test(a)) assert.match(a, /Passer denne meg\?/);
  }
  const m = await readFile('guide/storrelse/hoka/clifton-10/index.html', 'utf8');
  assert.ok(m.indexOf('id="kalk"') < m.indexOf('class="kjop"'));
});
