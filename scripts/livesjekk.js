// Sammenligner nettsiden med filene vi publiserte, byte for byte. Bruk: npm run livesjekk -- <commit før endringen>
// GitHub kan holde på gamle sider i opptil ti minutter. Da venter vi til de er utløpt, og henter bare dem på nytt.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const NETTSTED = 'https://skooper.no/', MAKS_MS = 12 * 60_000;
/** Filer som vises på nettsiden. Tester, dokumentasjon og skript er ikke med. */
export const erSynlig = (f) => Boolean(f) && !/^(test|docs|scripts|\.github)\/|^(CLAUDE\.md|README\.md|package\.json|\.gitignore)$/.test(f);
export const adresse = (f) => NETTSTED + f.replace(/(^|\/)index\.html$/, '$1');

function hent(filer, mappe) {
  const oppsett = filer.map((f, i) => `url = "${adresse(f)}"\noutput = "${join(mappe, String(i))}"`).join('\n');
  writeFileSync(join(mappe, 'oppsett'), oppsett);
  filer.forEach((_, i) => rmSync(join(mappe, String(i)), { force: true }));
  const svar = spawnSync('curl', ['-s', '--parallel', '--parallel-max', '8', '--retry', '2', '--max-time', '60', '-w', '%{http_code} %header{age} %{url}\n', '-K', join(mappe, 'oppsett')], { encoding: 'utf8', maxBuffer: 1e8 });
  const alder = new Map(svar.stdout.split('\n').filter(Boolean).map((l) => { const d = l.split(' '); return [d.at(-1), { kode: d[0], alder: Number(d[1]) || 0 }]; }));
  return filer.map((f, i) => { const p = join(mappe, String(i)); return { f, lik: existsSync(p) && readFileSync(p).equals(readFileSync(f)), ...(alder.get(adresse(f)) ?? { kode: '000', alder: 0 }) }; }).filter((x) => !x.lik);
}

async function kjor(fra) {
  const alle = execFileSync('git', ['diff', '--name-only', '--diff-filter=d', fra, 'HEAD'], { encoding: 'utf8' }).split('\n').filter(erSynlig);
  if (!alle.length) return console.log('Ferdig. Ingen synlige filer er endret.');
  const mappe = mkdtempSync(join(tmpdir(), 'livesjekk-')), start = Date.now();
  try {
    let igjen = hent(alle, mappe);
    while (igjen.length && Date.now() - start < MAKS_MS) {
      const vent = Math.min(120, Math.max(10, Math.min(...igjen.map((x) => 605 - x.alder))));
      console.log(`${alle.length - igjen.length} av ${alle.length} er oppdatert. Venter ${vent} sekunder på resten.`);
      await new Promise((r) => setTimeout(r, vent * 1000));
      igjen = hent(igjen.map((x) => x.f), mappe);
    }
    if (!igjen.length) return console.log(`Ferdig. Alle ${alle.length} filene på nettsiden er like våre.`);
    console.log(`IKKE FERDIG: ${igjen.length} av ${alle.length} er fortsatt ulike:\n${igjen.slice(0, 20).map((x) => `${x.kode} ${x.f}`).join('\n')}`);
    process.exitCode = 1;
  } finally { rmSync(mappe, { recursive: true, force: true }); }
}
if (process.argv[1]?.endsWith('livesjekk.js')) await kjor(process.argv[2] || 'HEAD~1');
