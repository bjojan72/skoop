import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { skoinfo, ferske, iStorrelsen } from '../src/forsideliste.js';
import { storrelseIMerke } from '../src/passform.js';
const priser = JSON.parse(await readFile('data/butikkpriser.json', 'utf8'));
test('hver sko i listen på forsiden lenker til en side som finnes, aldri rett til butikken', async () => {
  for (const m of priser.modeller) { const i = skoinfo(m); if (i) await access(`${i.lenke}index.html`); }
  assert.ok(!(await readFile('index.html', 'utf8')).includes('trackmytarget'));
});
test('listen viser bare sko på lager i riktig størrelse og kjønn, billigst først', () => {
  const v = (kjonn, pris, eu, lager = true) => ({ kjonn, pris, lager, str: [{ eu }] });
  const p = { modeller: [{ navn: 'Nike A', varianter: [v('herre', 2000, 44)] }, { navn: 'Nike B', varianter: [v('dame', 900, 44), v('unisex', 1500, 44)] }, { navn: 'Nike C', varianter: [v('herre', 100, 45), v('herre', 100, 44, false)] }, { navn: 'Ukjent D', varianter: [v('herre', 1, 44)] }] };
  assert.deepEqual(iStorrelsen(p, () => ({ eu: 44 }), 'herre').map((x) => [x.navn, x.pris]), [['Nike B', 1500], ['Nike A', 2000]]);
  assert.ok(iStorrelsen(priser, (merke, modell) => storrelseIMerke({ merke: 'Nike', str: 44.5, passform: 'passe' }, merke, { modell, kjonn: 'herre' }), 'herre').length > 0);
});
test('priser eldre enn fire dager vises ikke', () => {
  assert.equal(ferske({ hentet: '2026-12-28' }, Date.parse('2026-12-30')), true);
  assert.equal(ferske({ hentet: '2026-12-28' }, Date.parse('2027-01-03')), false);
});
test('merkene i svaret på forsiden står én gang hver, og hele lagerlisten vises ikke der', async () => {
  const side = await readFile('index.html', 'utf8');
  const { MERKER_MED_TABELL } = await import('../src/passform.js');
  const forst = JSON.parse(side.match(/const FORST = (\[.*?\]);/)[1].replaceAll("'", '"'));
  for (const m of forst) assert.ok(MERKER_MED_TABELL.includes(m), m);
  assert.ok(!side.includes('id="p-liste"'));
});

test('alle modeller løperen kan vurdere på forsiden, har en egen side og et råd uten «null»', async () => {
  const { MODELLKATALOG } = await import('../data/modellkatalog.js');
  const { passformFor } = await import('../src/data/modeller.js');
  const { slug } = await import('../src/forsideliste.js');
  for (const { merke, modell } of MODELLKATALOG) {
    await access(`guide/storrelse/${slug(merke)}/${slug(modell)}/index.html`);
    for (const k of ['herre', 'dame']) { const r = passformFor(`${merke} ${modell} ${k}`); if (r) assert.ok(r.tekst && /^https:/.test(r.kilde), `${merke} ${modell} ${k}`); }
  }
});
