import { VIS_PRISER } from '../src/brytere.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { erSynlig, adresse } from '../scripts/livesjekk.js';
test('sikringspunktet sender aldri noe til GitHub', async () => {
  assert.doesNotMatch(await readFile('scripts/sikring.sh', 'utf8'), /^\s*git push/m);
});
test('publisering tester først og sjekker nettsiden sist', async () => {
  const s = await readFile('scripts/publiser.sh', 'utf8');
  const i = ['npm test', 'git push', 'gh run list', 'exec node scripts/livesjekk.js'].map((x) => s.indexOf(x));
  assert.ok(i.every((x, n) => x > 0 && (n === 0 || x > i[n - 1])));
});
test('livesjekken bruker riktige adresser og hopper over det som ikke vises', () => {
  assert.equal(adresse('index.html'), 'https://skooper.no/');
  assert.equal(adresse('guide/priser/index.html'), 'https://skooper.no/guide/priser/');
  assert.equal(adresse('topp.css'), 'https://skooper.no/topp.css');
  assert.deepEqual(['test/a.js', 'docs/PLAN.md', 'CLAUDE.md', 'scripts/x.js', 'index.html', 'src/passform.js'].filter(erSynlig), ['index.html', 'src/passform.js']);
});
test('telleren sender aldri valgene til leseren, og personvernsiden forteller om den', async () => {
  const s = await readFile('teller.js', 'utf8');
  assert.doesNotMatch(s, /location\.(search|href|hash)|document\.cookie|screen\./);
  assert.match(await readFile('popup.js', 'utf8'), /\/teller\.js/);
  assert.match(await readFile('index.html', 'utf8'), /src="\/teller\.js"/);
  const p = await readFile('personvern/index.html', 'utf8');
  assert.match(p, /GoatCounter/);
  assert.match(p, /id="telleknapp"/);
  assert.doesNotMatch(p, /ingen analyseverktøy/);
});

test('deleknappen er på alle sider, uten fremmede skript, og deler aldri størrelsen til leseren', async () => {
  const s = await readFile('del.js', 'utf8');
  assert.match(await readFile('popup.js', 'utf8'), /'\/del\.js'/);
  assert.match(await readFile('index.html', 'utf8'), /src="\/del\.js"/);
  assert.doesNotMatch(s, /localStorage|document\.cookie|connect\.facebook|location\.href/);
});

test('alle kjøpeguidene anbefaler løpebutikken først, med samme ord', async () => {
  const les = (sti) => readFile(new URL(`../${sti}/index.html`, import.meta.url), 'utf8');
  const rad = (await les('guide/bred-fot')).match(/<p class="butikkrad">.*<\/p>/)[0];
  for (const g of ['velg-lopesko', 'kom-i-gang', 'forste-lopesko', 'bred-fot', 'smal-fot', 'pronasjon', 'underlag', 'herre-dame', 'hoy-vrist', 'karbonsko', 'to-par', 'vask', 'sko-ved-plager', 'piggsko', 'vinterlop', 'vinterstorrelse', 'storre-lopesko', 'storrelse-i-cm', 'lopsokonomi', 'skjev-storta', 'finn-lopesko', ...(VIS_PRISER ? ['priser'] : []), 'sammenlign', 'stabile-lopesko', 'sma-i-storrelsen', 'storrelse', 'storrelse/hoka', 'storrelse/hoka/arahi-8']) {
    assert.equal((await les(`guide/${g}`)).split(rad).length, 2, g);
  }
});

test('alle håndskrevne guider har kilder nederst, og hver henvisning peker på en kilde', async () => {
  const les = (sti) => readFile(new URL(`../${sti}`, import.meta.url), 'utf8');
  const kart = await les('sitemap.xml');
  for (const g of ['velg-lopesko', 'kom-i-gang', 'forste-lopesko', 'bred-fot', 'smal-fot', 'pronasjon', 'bytte-lopesko', 'haellas', 'mal-foten', 'passform', 'gnagsar', 'piggsko', 'vinterlop', 'vinterstorrelse', 'storre-lopesko', 'storrelse-i-cm', 'lopsokonomi', 'skjev-storta', 'lopeteknikk', 'underlag', 'herre-dame', 'hoy-vrist', 'karbonsko', 'to-par', 'vask', 'sko-ved-plager']) {
    const h = await les(`guide/${g}/index.html`), liste = h.match(/<h2 id="kilder">Kilder<\/h2>\s*<ol class="kilder">([\s\S]*?)<\/ol>/)?.[1];
    assert.ok(liste, `${g} mangler kilder`);
    const antall = (liste.match(/<li id="kilde\d+"><a href="(?:https:|\/)/g) || []).length;
    const brukt = new Set([...h.matchAll(/<a href="#kilde(\d+)">\[(\d+)\]<\/a>/g)].map((m) => { assert.equal(m[1], m[2], g); return m[1]; }));
    assert.deepEqual([...brukt].map(Number).sort((a, b) => a - b), Array.from({ length: antall }, (_, i) => i + 1), g);
    const dato = h.match(/Oppdatert <time datetime="([\d-]+)"/)[1];
    assert.ok(kart.includes(`/guide/${g}/</loc><lastmod>${dato}</lastmod>`), `${g} i nettkartet`);
  }
});

test('menyen øverst i guidene peker på hver kategori, med samme navn', async () => {
  const h = await readFile(new URL('../guide/index.html', import.meta.url), 'utf8');
  const meny = [...h.match(/<nav class="gmeny"[\s\S]*?<\/nav>/)[0].matchAll(/href="#([\w-]+)">(.*?)<small>(\d+) guider<\/small><\/a>/g)].map((m) => [m[1], m[2], Number(m[3])]);
  assert.deepEqual(meny, [...h.matchAll(/<section class="gkat" id="([\w-]+)"><h2>(.*?)<\/h2>([\s\S]*?)<\/section>/g)].map((m) => [m[1], m[2], m[3].split('data-sok=').length - 1]));
  assert.ok(meny.length >= 4);
});

test('herre-dame: droppet og Hoka-tallene i guiden stemmer med dataene', async () => {
  const { SPESIFIKASJONER } = await import('../data/spesifikasjoner.js'), { FOTLENGDE: { hoka } } = await import('../data/fotlengde.js');
  const h = await readFile(new URL('../guide/herre-dame/index.html', import.meta.url), 'utf8'), par = {};
  for (const r of SPESIFIKASJONER) if (r.dropp !== '' && r.dropp != null) (par[`${r.merke}|${r.modell}`] ??= {})[r.kjonn] = Number(r.dropp);
  const begge = Object.values(par).filter((p) => 'dame' in p && 'herre' in p);
  assert.ok(h.includes(`sammenlignet ${begge.length} modeller`) && h.includes(`Hos ${begge.filter((p) => p.dame === p.herre).length} av dem`));
  const cm = (mm) => `${(mm / 10).toFixed(1).replace('.', ',')} cm`;
  for (const [navn, mm, lengde] of [['Dame, vanlig bredde', hoka.breddeDame[40][0], hoka.dame[40]], ['Dame, Wide', hoka.breddeDame[40][1], hoka.dame[40]]]) assert.ok(h.includes(`<td>${navn}</td><td>${mm} mm</td><td>${cm(lengde)}</td>`), navn);
  assert.ok(h.includes(`<b>${hoka.bredde[40][0]} mm</b></td><td><b>${cm(hoka.mm[40])}</b>`));
  assert.ok(h.includes(cm(Math.min(...Object.values(hoka.mm)))) && h.includes(cm(Math.max(...Object.values(hoka.dame)))));
});

test('søket i guidene ligger øverst og dekker teksten i alle håndskrevne guider', async () => {
  const h = await readFile(new URL('../guide/index.html', import.meta.url), 'utf8'), tekst = JSON.parse(await readFile(new URL('../guide/guidetekst.json', import.meta.url), 'utf8'));
  assert.ok(h.indexOf('id="gsok"') < h.indexOf('id="gmeny"') && h.indexOf('id="gsok"') < h.indexOf('<figure'));
  assert.ok(h.includes('id="gsokknapp"') && h.includes('src="sokknapp.js"') && h.includes('<noscript><style>#gsokfelt'));
  let antall = 0;
  for (const [, g] of h.matchAll(/<a href="([\w-]+\/)" data-sok=/g)) {
    if (!(await readFile(new URL(`../guide/${g}index.html`, import.meta.url), 'utf8')).includes('id="kilder"')) continue;
    antall++; assert.ok(tekst[g]?.length > 5, g); assert.ok(!tekst[g].some((a) => /[<>]|&\w+;/.test(a)), g);
  }
  assert.ok(antall >= 16);
  assert.ok(tekst['bytte-lopesko/'].some((a) => a.includes('varmekabler')));
});
