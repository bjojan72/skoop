import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { narmeste, spenn, STORRELSER, merkeTabeller } from '../src/storrelsecm.js';

test('fotlengden per størrelse kommer fra merkenes egne tall, og anslag merkes', () => {
  assert.deepEqual(spenn(38), { fra: 230, til: 237, anslag: false });
  assert.deepEqual(spenn(42), { fra: 258, til: 262, anslag: false });
  assert.equal(spenn(35).anslag, true);
  assert.equal(narmeste('salomon', 'dame', 38).mm, 230);
  assert.equal(narmeste('hoka', 'dame', 42).mm, 258);
  assert.equal(narmeste('hoka', 'herre', 42).mm, 260);
  assert.equal(narmeste('asics', 'dame', 42), undefined, 'Asics har bare herretabell hos oss');
  for (const s of STORRELSER) assert.ok(spenn(s).til >= spenn(s).fra && spenn(s).fra > 200);
});

test('guiden viser tallene den lover i teksten', async () => {
  const html = await readFile(new URL('../guide/storrelse-i-cm/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes(merkeTabeller()), 'kjør npm run merkeguider');
  assert.match(html, /<b>38<\/b><span>23,0 til 23,7 cm/);
  assert.match(html, /<b>42<\/b><span>25,8 til 26,2 cm/);
});
