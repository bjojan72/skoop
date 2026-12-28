import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { lagPriser, finnKjonn, finnStorrelse } from '../src/butikkpriser.js';

const rad = (o) => { const p = { brand: 'Hoka', name: 'Hoka Hoka M CLIFTON 10 Blå 45', size: '45', color: 'Blå', price: '2099.00 NOK', availability: 'in_stock', categories: 'Sportsmagasinet &gt; Sko', product_url: 'https://c.trackmytarget.com/?a=x&amp;i=y&amp;r=z', ...o }; return `<product>${Object.entries(p).map(([k, v]) => `<${k}>${v}</${k}>`).join('')}</product>`; };
const lag = (...r) => lagPriser(`<products>${r.map(rad).join('')}</products>`, '2026-12-28').data.modeller;

test('samler størrelser per modell og viser bare dem som er på lager', () => {
  const [m] = lag({}, { size: '44\\,5', price: '1999.00 NOK' }, { size: '46', availability: 'out_of_stock', price: '100.00 NOK' });
  assert.equal(m.navn, 'Hoka Clifton 10'); assert.ok(m.egen);
  const [v] = m.varianter;
  assert.deepEqual([v.kjonn, v.pris, v.fra, v.str.map((s) => s.eu)], ['herre', 1999, true, [44.5, 45]]);
  assert.equal(v.str[0].lenke, 'https://c.trackmytarget.com/?a=x&i=y&r=z');
});
test('utsolgte sko er med, men merket som utsolgt', () => {
  const [m] = lag({ availability: 'out_of_stock' });
  assert.deepEqual([m.varianter[0].lager, m.varianter[0].str], [false, []]);
});
test('en annen utgave havner aldri på siden til modellen vår', () => {
  const b = { brand: 'Brooks', name: 'Brooks Brooks Cascadia 19 Gtx Dame Svart 6,5', size: '6\\,5' };
  const [m] = lag(b);
  assert.deepEqual([m.navn, m.egen, m.varianter[0].ukjentStr, m.varianter[0].str], ['Brooks Cascadia 19 GTX', false, true, []]);
  assert.equal(lag({ name: 'Hoka Hoka M Clifton 10 Wide 45' }).length, 0);
});
test('barnesko, andre varer og fremmede lenker slippes ikke inn', () => {
  assert.equal(lag({ name: 'Endurance Endurance Masako Junior Sko', brand: 'Endurance' }, { name: 'Hoka Lue' }, { product_url: 'https://ondt.example/' }, { product_url: 'javascript:alert(1)' }).length, 0);
});
test('kjønn og størrelse tolkes uten gjetting', () => {
  const k = (name, categories = '') => finnKjonn({ navn: name, merke: 'Altra', kategori: categories });
  assert.deepEqual([k('Altra M Experience Flow 3 Dame'), k('Altra RIVERA-W'), k('Altra adistar 4', 'S > Herre'), k('Altra sko', 'S > Sko')], ['dame', 'dame', 'herre', 'ukjent']);
  assert.deepEqual([finnStorrelse('39,33333333'), finnStorrelse('36,66666667'), finnStorrelse('10,5')], [39.33, 36.67, null]);
});
test('alle lenker til butikken er merket, og bred fot har ingen', async () => {
  for (const f of ['guide/priser/index.html', 'guide/storrelse/altra/experience-flow-3/index.html']) {
    const h = await readFile(f, 'utf8');
    for (const [a] of h.matchAll(/<a [^>]*trackmytarget[^>]*>/g)) assert.match(a, /rel="sponsored/);
    if (h.includes('trackmytarget')) { assert.match(h, /Annonselenke/); assert.match(h, /får Skoop provisjon/); }
  }
  assert.ok(!(await readFile('guide/bred-fot/index.html', 'utf8')).includes('trackmytarget'));
});
test('ingen feedadresse i filene som publiseres', async () => {
  for (const f of ['data/butikkpriser.json', 'src/butikkpriser.js', '.github/workflows/hent.yml', 'guide/priser/index.html']) assert.ok(!(await readFile(f, 'utf8')).includes('feeds.trackmytarget'), f);
});
