import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NOKKEL, adresser, melding } from '../scripts/indexnow.js';

test('nøkkelfilen til IndexNow inneholder nøkkelen', () => {
  assert.equal(readFileSync(`${NOKKEL}.txt`, 'utf8'), NOKKEL);
  assert.match(NOKKEL, /^[0-9a-f]{32}$/);
});
test('hele nettkartet meldes, og bare egne sider', () => {
  const alle = adresser(readFileSync('sitemap.xml', 'utf8'));
  assert.ok(alle.length > 700 && alle.length <= 10000);
  assert.ok(melding(alle).urlList.every((a) => a.startsWith('https://skooper.no/')));
});
test('med filliste meldes bare endrede sider i nettkartet', () => {
  const kart = '<loc>https://skooper.no/</loc><loc>https://skooper.no/guide/a/</loc>';
  assert.deepEqual(adresser(kart, ['guide/a/index.html', 'src/x.js', 'sok/index.html']), ['https://skooper.no/guide/a/']);
});
