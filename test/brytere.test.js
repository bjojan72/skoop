import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { VIS_PRISER } from '../src/brytere.js';

const les = (f) => readFile(f, 'utf8');
const sider = (await readdir('.', { recursive: true })).filter((f) => f.endsWith('.html') && !f.startsWith('node_modules'));

test('priser og tekster følges ad: er prisene av, finnes verken butikklenker eller påstand om dem', { skip: VIS_PRISER }, async () => {
  for (const f of sider) {
    const h = await les(f);
    assert.doesNotMatch(h, /trackmytarget|provisjon|affiliatelenke|For butikker|href="[^"]*guide\/priser|href="priser\//, f);
  }
  assert.ok(!(await les('sitemap.xml')).includes('guide/priser'));
  assert.match(await les('guide/priser/index.html'), /noindex[\s\S]*url=\/guide\/finn-lopesko\//);
});
test('er prisene på, sier Om og personvern fra om annonselenkene', { skip: !VIS_PRISER }, async () => {
  for (const f of ['om/index.html', 'personvern/index.html']) assert.doesNotMatch(await les(f), /ingen annonselenker/, f);
});
