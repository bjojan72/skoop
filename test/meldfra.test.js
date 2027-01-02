import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const kode = await readFile(new URL('../meldfra.js', import.meta.url), 'utf8');

/** Kjører skriptet på en liten etterligning av siden, og gir tilbake raden som ble satt inn. */
function kjor(pathname) {
  let rad = null;
  const lenke = {};
  const bunn = { before: (r) => { rad = r; } };
  const document = {
    title: 'Hoka Bondi 10: størrelse og passform · Skoop',
    querySelector: (v) => (v.includes('footer') ? bunn : null),
    createElement: () => ({ querySelector: () => lenke }),
  };
  vm.runInNewContext(kode, { document, location: { pathname }, encodeURIComponent });
  return rad && { html: rad.innerHTML, brev: decodeURIComponent(lenke.href) };
}

test('«Si fra» spør om riktig ting på hver sidetype, og e-posten sier hvilken side det gjelder', () => {
  const sko = kjor('/guide/storrelse/hoka/bondi-10/');
  assert.match(sko.html, /Stemte ikke størrelsen/);
  assert.ok(sko.brev.startsWith('mailto:hei@skooper.no?subject=Om siden: Hoka Bondi 10'));
  assert.ok(sko.brev.endsWith('Siden: https://skooper.no/guide/storrelse/hoka/bondi-10/'));
  assert.match(kjor('/guide/omregning/nike-og-asics/').html, /Stemte ikke størrelsen/);
  assert.match(kjor('/guide/gnagsar/').html, /Er noe feil/);
  assert.match(kjor('/guide/storrelse/hoka/').html, /Er noe feil/);
  assert.match(kjor('/guide/index.html').html, /Savner du en guide/);
  assert.equal(kjor('/om/'), null);
});
