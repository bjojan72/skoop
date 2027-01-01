import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { svarFor } from '../src/verktoy.js';
import { innbygging } from '../src/kopiside.js';
import { storrelseIMerke } from '../src/passform.js';

const evo = { fraMerke: 'adidas', fraModell: 'Adizero Evo SL', str: 44, kjonn: 'herre' };

test('verktøyet gir samme svar som resten av Skoop', () => {
  const her = svarFor({ ...evo, tilMerke: 'hoka', tilModell: 'Mach 7' });
  assert.ok(Math.abs(her.eu - 44.67) < 0.1);
  assert.deepEqual(her, storrelseIMerke({ merke: 'adidas', modell: 'Adizero Evo SL', str: 44, passform: 'passe' }, 'hoka', { modell: 'Mach 7', kjonn: 'herre' }));
});

test('verktøyet spør når noe mangler, og gjetter ikke', () => {
  assert.match(svarFor({}).tekst, /skoen du har/);
  assert.match(svarFor(evo).tekst, /vurderer/);
});

test('verktøyet hos andre har ingen sporing, lagring eller annonselenker, og logolenken er nofollow', async () => {
  const html = await readFile(new URL('../verktoy/storrelse/index.html', import.meta.url), 'utf8');
  const kode = await readFile(new URL('../src/verktoy.js', import.meta.url), 'utf8');
  assert.doesNotMatch(html + kode, /goatcounter|googleapis|localStorage|trackmytarget|cookie/i);
  assert.match(html, /href="https:\/\/skooper\.no\/"[^>]*rel="nofollow noopener"/);
  assert.match(html, /noindex/);
});

test('koden andre kopierer peker på verktøyet, og har ingen skjult lenke eller søketekst', () => {
  for (const [tema, adresse] of [['', 'storrelse/"'], ['mork', 'storrelse/?tema=mork"']]) {
    const kode = innbygging(tema);
    assert.ok(kode.includes(`src="https://skooper.no/verktoy/${adresse}`));
    assert.match(kode, /^<iframe [^>]*><\/iframe>$/);
  }
});
