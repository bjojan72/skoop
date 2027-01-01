import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { BAKKE, FORFOT, HAEL, PER_MM, TYPER } from '../data/skoopsko.js';
import { SPESIFIKASJONER } from '../data/spesifikasjoner.js';
import { fargelegg, flytt, hoyder, piler, skoopsko, typeFor, typeTilVisning, yttersaaleform } from '../src/skoopsko.js';
import { START_MM, vekst } from '../src/skoopsko-vekst.js';

const typer = Object.fromEntries(JSON.parse(readFileSync(new URL('../guide/sammenlign/data.json', import.meta.url))).map((s) => [`${s.navn} ${s.modell}`, s.type]));
const evo = { type: 'trening', navn: 'Adidas', modell: 'Adizero Evo SL', herre: { hael: 38, dropp: 6 }, dame: { hael: 36, dropp: 6 } };
const mach = { type: 'trening', navn: 'Hoka', modell: 'Mach 7', herre: { hael: 37, dropp: 5 }, dame: { hael: null, dropp: 5 } };

test('sålen får riktig høyde for alle modeller med tall', () => {
  for (const m of SPESIFIKASJONER.filter((x) => x.hael != null && x.dropp != null)) {
    const h = hoyder(m);
    for (const [p, v] of [[HAEL, m.hael], [FORFOT, m.hael - m.dropp]]) {
      const f = flytt(p.x, h);
      assert.ok(Math.abs(BAKKE - (f.kant + f.opp) - v * PER_MM) < 1e-6, `${m.merke} ${m.modell}`);
    }
    // Skummet kan ikke bli flatt eller snudd noe sted på skoen, og kanten møtes ovenfra og nedenfra.
    const type = typer[`${m.merke} ${m.modell}`], bunn = TYPER[type]?.bunn ?? BAKKE;
    for (let x = 150; x <= 1450; x += 10) {
      const f = flytt(x, h, bunn);
      assert.ok(f.strekk >= 0.02, `${m.merke} ${m.modell} ved ${x}: ${f.strekk}`);
      if (f.strekk > 0.02) assert.ok(Math.abs(f.kant + f.opp - (bunn - (bunn - f.kant) * f.strekk)) < 1e-6);
    }
  }
});

test('typen følger underlag og bruk fra merket', () => {
  assert.equal(typeFor(['vei'], ['konk', 'tempo']), 'konkurranse');
  assert.equal(typeFor(['vei'], ['konk', 'daglig']), 'trening');
  assert.equal(typeFor(['vei', 'sti'], []), 'trening');
  assert.equal(typeFor(['sti', 'fjell'], ['konk']), 'terreng');
  for (const u of [[], ['bane'], ['vinter']]) assert.equal(typeFor(u, ['konk']), null);
  assert.equal(JSON.parse(readFileSync(new URL('../guide/sammenlign/data.json', import.meta.url))).find((s) => s.id === 'hoka/mach-7').type, 'trening');
});

test('en sko på prøve vises aldri på nettsiden', () => {
  for (const [type, t] of Object.entries(TYPER)) {
    if (t.status === 'prove') assert.equal(typeTilVisning(type), null);
    else for (const del of t.lag) assert.ok(existsSync(new URL(`../grafikk/modeller/skoop-${type}-${del}.webp`, import.meta.url)), type);
  }
  assert.equal(skoopsko([evo, { ...mach, type: null }], 'herre', true), '');
  assert.equal(skoopsko([mach, mach], 'dame', true), '');
});

test('pilene følger dame og herre, og mangler når merket ikke oppgir tallet', () => {
  assert.match(skoopsko([evo, mach], 'herre', true), />38 mm<\/text>/);
  assert.match(skoopsko([evo, mach], 'dame', true), />36 mm<\/text>/);
  assert.doesNotMatch(piler(mach.dame), /class="hoyde"/);
  assert.match(skoopsko([evo, mach], 'dame', true), /Hælhøyden mangler/);
  assert.doesNotMatch(piler({ hael: 24, dropp: 0 }), /class="dropp"/);
});

test('bare korall får ny farge', () => {
  const p = [236, 106, 78, 255, 28, 48, 84, 255];
  fargelegg(p, [104, 172, 146]);
  assert.ok(p[1] > p[0]);
  assert.deepEqual(p.slice(4), [28, 48, 84, 255]);
});

test('yttersålens form finnes i hver kolonne', () => {
  // 9 x 4: sålen starter i kolonne 1 og ligger på rad 2.
  const p = new Uint8ClampedArray(9 * 4 * 4);
  for (let x = 1; x < 8; x++) for (let r = 2; r < 4; r++) p[(r * 9 + x) * 4 + 3] = 255;
  assert.deepEqual(yttersaaleform(p, 9, 4, 2), Array(9).fill({ topp: 2, dypest: 2, bunn: 3 }));
});

test('sålen vokser fra samme lave høyde, og de høyeste vokser lengst', () => {
  const lav = vekst(32, 28, 100), hoy = vekst(42, 34, 100);
  assert.equal(lav.del * 32, START_MM); assert.equal(hoy.del * 42, START_MM);
  assert.ok(hoy.tid > lav.tid && hoy.tid <= 850);
  // Overdelen og sålen møtes ved kanten i begge ender av bildet, også ved start.
  for (const v of [lav, hoy]) {
    const h = BAKKE + 12 - 100, hoyre = v.ned + (Math.tan((v.vinkel * Math.PI) / 180) * 1340 / h) * 100;
    for (const [kant, ned] of [[v.kant[0], v.ned], [v.kant[1], hoyre]]) assert.ok(Math.abs(kant + ned - (v.bakke - (v.bakke - kant) * v.del)) < 1e-9);
  }
  assert.equal(vekst(15, 15, 100).ned, 0);
});
