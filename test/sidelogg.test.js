import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { avtrykk, sisteEndring } from '../src/sidelogg.js';
import { LENGDE, PLAGER, PLAGETIPS, storrelseIMerke, visEu, MERKENAVN } from '../src/passform.js';

const les = (sti) => readFile(new URL(`../${sti}`, import.meta.url), 'utf8');
const side = (tekst, bunn = '© 2026') => `<title>T</title><meta name="description" content="B"><main><p>${tekst}</p><footer>${bunn}</footer></main>`;

test('lastmod flyttes bare når innholdet endres, ikke av bunntekst eller mal', () => {
  const a = sisteEndring(undefined, side('en'), '2027-01-02');
  assert.equal(a[1], '');
  assert.deepEqual(sisteEndring(a, side('en', '© 2027'), '2027-01-03'), a);
  assert.equal(sisteEndring(a, side('to'), '2027-01-03')[1], '2027-01-03');
  assert.equal(sisteEndring(a, side('to'), '2027-01-03', { bareMal: true })[1], '');
  assert.notEqual(avtrykk(side('<a href="/a/">x</a>')), avtrykk(side('<a href="/b/">x</a>')));
});

test('datoen i de strukturerte dataene er den samme som leseren ser', async () => {
  const kart = [...(await les('sitemap.xml')).matchAll(/<loc>https:\/\/skooper\.no\/(.*?)<\/loc>/g)].map((m) => m[1]);
  let antall = 0;
  for (const sti of kart) {
    const h = await les(`${sti}index.html`), synlig = h.match(/Oppdatert <time datetime="([\d-]+)"/)?.[1];
    assert.doesNotMatch(h, /FAQPage/, sti);
    assert.equal(h.match(/"dateModified": ?"([\d-]+)"/)?.[1], synlig, sti);
    for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(m[1]);
    antall += Boolean(synlig);
  }
  assert.ok(antall >= 20);
});

test('startvisningen i HTML-en er den samme som koden tegner', async () => {
  const sok = await les('sok/index.html'), fane = (l) => l.map(([, t], i) => `<button type="button" class="fane" data-i="${i}" aria-pressed="false">${t}</button>`).join('');
  assert.ok(sok.includes(`id="ms-passform">${fane(LENGDE)}</div>`));
  assert.ok(sok.includes(`id="ms-plager">${fane(PLAGER)}</div>`));
  assert.ok(sok.includes(PLAGETIPS));
  const forside = await les('index.html'), hoka = { merke: 'Hoka', modell: '', str: 44.67, passform: 'passe', plager: [], flere: [] };
  for (const m of ['nike', 'adidas', 'salomon', 'asics', 'brooks', 'saucony', 'new balance']) {
    const r = storrelseIMerke(hoka, m, { kjonn: 'herre' });
    assert.ok(forside.includes(`<li><b class="du">${visEu(r.eu).replace(/ (\d\/\d)/, ' <small>$1</small>')}</b>${MERKENAVN[m]}${r.anslag ? ', ca.' : ''}</li>`), m);
  }
});
