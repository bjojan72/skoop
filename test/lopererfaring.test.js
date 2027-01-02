import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LOPERERFARING } from '../data/lopererfaring.js';
import { passformFor } from '../src/data/modeller.js';
import { lopererfaring } from '../src/lopererfaring.js';

const side = (sti) => readFileSync(new URL(`../guide/storrelse/${sti}/index.html`, import.meta.url), 'utf8');

test('løpernes erfaring står etter merkets eget råd, med antall', () => {
  for (const sti of ['northug/up-30', 'northug/up-30-elite']) {
    const s = side(sti);
    assert.ok(s.indexOf('Hva sier løperne?') > s.indexOf('Northug skriver:'), sti);
  }
  assert.match(side('northug/up-30'), /To løpere vi har spurt/);
  assert.match(side('northug/up-30-elite'), /Én løper vi har spurt/);
});

test('har ikke merket et råd, sier siden ikke at løperne er enige med merket', () => {
  assert.match(side('ezinne/up-30-4-0'), /To løpere vi har spurt, har gått ned i størrelse\./);
  assert.match(side('ezinne/up-30-elite-4-0'), /Én løper vi har spurt, har gått ned i størrelse\./);
  for (const e of LOPERERFARING) assert.equal(Boolean(passformFor(`${e.merke} ${e.modell}`)), Boolean(e.somMerket), e.modell);
});

test('erfaringen smitter ikke over på modeller vi ikke har svar om', () => {
  for (const sti of ['northug/up-30-4-0', 'northug/up-30-elite-4-0', 'ezinne/up-30', 'ezinne/up-30-elite']) assert.ok(!side(sti).includes('Hva sier løperne?'), sti);
  assert.equal(lopererfaring('Hoka', 'Bondi 10'), '');
});

test('bare antall og størrelser lagres', () => {
  const lov = ['merke', 'modell', 'antall', 'somMerket', 'spurt', 'svar', 'eksempel'];
  for (const e of LOPERERFARING) assert.deepEqual(Object.keys(e).filter((k) => !lov.includes(k)), []);
});
