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

test('alle kjøpeguidene anbefaler løpebutikken først, med samme ord', async () => {
  const les = (sti) => readFile(new URL(`../${sti}/index.html`, import.meta.url), 'utf8');
  const rad = (await les('guide/bred-fot')).match(/<p class="butikkrad">.*<\/p>/)[0];
  for (const g of ['velg-lopesko', 'forste-lopesko', 'bred-fot', 'smal-fot', 'pronasjon', 'underlag', 'piggsko', 'vinterlop', 'vinterstorrelse', 'finn-lopesko', 'priser', 'sammenlign', 'stabile-lopesko', 'sma-i-storrelsen', 'storrelse', 'storrelse/hoka', 'storrelse/hoka/arahi-8']) {
    assert.equal((await les(`guide/${g}`)).split(rad).length, 2, g);
  }
});

test('alle håndskrevne guider har kilder nederst, og hver henvisning peker på en kilde', async () => {
  const les = (sti) => readFile(new URL(`../${sti}`, import.meta.url), 'utf8');
  const kart = await les('sitemap.xml');
  for (const g of ['velg-lopesko', 'forste-lopesko', 'bred-fot', 'smal-fot', 'pronasjon', 'bytte-lopesko', 'haellas', 'mal-foten', 'passform', 'gnagsar', 'piggsko', 'vinterlop', 'vinterstorrelse', 'lopeteknikk', 'underlag']) {
    const h = await les(`guide/${g}/index.html`), liste = h.match(/<h2 id="kilder">Kilder<\/h2>\s*<ol class="kilder">([\s\S]*?)<\/ol>/)?.[1];
    assert.ok(liste, `${g} mangler kilder`);
    const antall = (liste.match(/<li id="kilde\d+"><a href="https:/g) || []).length;
    const brukt = new Set([...h.matchAll(/<a href="#kilde(\d+)">\[(\d+)\]<\/a>/g)].map((m) => { assert.equal(m[1], m[2], g); return m[1]; }));
    assert.deepEqual([...brukt].map(Number).sort((a, b) => a - b), Array.from({ length: antall }, (_, i) => i + 1), g);
    const dato = h.match(/Oppdatert <time datetime="([\d-]+)"/)[1];
    assert.ok(kart.includes(`/guide/${g}/</loc><lastmod>${dato}</lastmod>`), `${g} i nettkartet`);
  }
});

test('menyen øverst i guidene peker på hver kategori, med samme navn', async () => {
  const h = await readFile(new URL('../guide/index.html', import.meta.url), 'utf8');
  const meny = [...h.match(/<nav class="gmeny"[\s\S]*?<\/nav>/)[0].matchAll(/href="#([\w-]+)">(.*?)<\/a>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(meny, [...h.matchAll(/<section class="gkat" id="([\w-]+)"><h2>(.*?)<\/h2>/g)].map((m) => [m[1], m[2]]));
  assert.ok(meny.length >= 4);
});
