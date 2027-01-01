import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const les = (sti) => readFile(new URL(`../${sti}`, import.meta.url), 'utf8');

test('dame og herre sendes alltid med fra katalogen til sammenligningen, og lenken går foran det lagrede', async () => {
  for (const sti of ['guide/finn-lopesko/index.html', 'guide/sammenlign/index.html']) {
    const html = await les(sti);
    assert.ok(html.includes("'&k=' + kjonn"), sti);
    assert.doesNotMatch(html, /kjonn === 'dame' \? '&k=dame'/);
    assert.match(html, /q\.get\('k'\) === 'dame' \|\| \(!q\.has\('k'\)/);
  }
});

test('bred fot på forsiden blir breddefilteret på søkesiden, men høy vrist gjør det ikke', async () => {
  assert.match(await les('index.html'), /bredde: p\.fotform\.includes\('bred'\) \? 'bred'/);
  assert.doesNotMatch(await les('index.html'), /bredde: p\.fotform\.includes\('vrist'\)/);
});
