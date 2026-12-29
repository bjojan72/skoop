// Sier fra til Bing og de andre søkemotorene i IndexNow om sider som er nye eller endret. Google er ikke med i ordningen.
// Bruk: node scripts/indexnow.js [commit før endringen] [--send]. Uten commit tas hele nettkartet. Uten --send vises bare hva som ville gått ut.
// Nøkkelen er offentlig: den beviser bare at vi styrer nettstedet. Regler: https://www.indexnow.org/documentation
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { adresse } from './livesjekk.js';

export const NOKKEL = '93ef8e8e6387425eae60a7a556042d3b';
const VERT = 'skooper.no';

/** Adressene i nettkartet. Med en filliste beholdes bare sidene som er endret. */
export function adresser(nettkart, filer) {
  const alle = [...nettkart.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  if (!filer) return alle;
  const endret = new Set(filer.map(adresse));
  return alle.filter((a) => endret.has(a));
}
export const melding = (urlList) => ({ host: VERT, key: NOKKEL, keyLocation: `https://${VERT}/${NOKKEL}.txt`, urlList });

async function kjor(argumenter) {
  const send = argumenter.includes('--send'), fra = argumenter.find((a) => a && !a.startsWith('--'));
  const filer = fra && execFileSync('git', ['diff', '--name-only', '--diff-filter=d', fra, 'HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const liste = adresser(readFileSync('sitemap.xml', 'utf8'), filer);
  if (!liste.length) return console.log('Ingen sider å si fra om.');
  console.log(`${liste.length} sider, for eksempel ${liste.slice(0, 3).join(', ')}`);
  if (!send) return console.log('Prøvekjøring. Ingenting er sendt.');
  const svar = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(melding(liste)) });
  console.log(`Svar: ${svar.status}`);
  if (![200, 202].includes(svar.status)) process.exitCode = 1;
}
if (process.argv[1]?.endsWith('indexnow.js')) await kjor(process.argv.slice(2));
