import test from 'node:test';
import assert from 'node:assert/strict';
import { forskjell, saalehoyder } from '../src/saalehoyder.js';

const evo = { navn: 'Adidas', modell: 'Adizero Evo SL', herre: { hael: 38, dropp: 6 }, dame: { hael: 36, dropp: 6 } };
const mach = { navn: 'Hoka', modell: 'Mach 7', herre: { hael: 37, dropp: 5 }, dame: { hael: null, dropp: 5 } };

test('stolpene følger hæl og forfot i samme målestokk, og den starter lukket', () => {
  const ut = saalehoyder([evo, mach], 'herre');
  assert.deepEqual([...ut.matchAll(/height:([\d.]+)px/g)].map((m) => Number(m[1]) / 3), [38, 37, 32, 32]);
  assert.match(ut, /Mach 7: <\/span>37<span class="sr"> mm/);
  assert.match(ut, /Dropp 6\u00a0mm/);
  assert.doesNotMatch(ut, /<details[^>]* open/);
});

test('den vises ikke når et mål mangler', () => {
  assert.equal(saalehoyder([evo, mach], 'dame'), '');
  assert.equal(saalehoyder([evo, { ...mach, herre: { hael: 37, dropp: null } }], 'herre'), '');
});

test('forskjellen måles alltid mot den første skoen', () => {
  const sko = (navn, hael, forfot) => ({ navn, hael, forfot }), t = (a, b) => forskjell(a, b).replaceAll('\u00a0', ' ');
  assert.equal(t(sko('B', 41, 33), sko('A', 38, 32)), 'B er 3 mm høyere under hælen og 1 mm høyere under forfoten enn A.');
  assert.equal(t(sko('B', 35.5, 34), sko('A', 38, 32)), 'B er 2,5 mm lavere under hælen og 2 mm høyere under forfoten enn A.');
  assert.equal(t(sko('B', 38, 30), sko('A', 38, 32)), 'B og A er like høye under hælen. B er 2 mm lavere under forfoten.');
  assert.equal(t(sko('B', 37, 32), sko('A', 38, 32)), 'B og A er like høye under forfoten. B er 1 mm lavere under hælen.');
  assert.equal(t(sko('B', 38, 32), sko('A', 38, 32)), 'B og A er like høye under både hælen og forfoten.');
});
