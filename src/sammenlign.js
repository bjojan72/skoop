// Sammenligner to eller tre sko fra guide/sammenlign/data.json. Brukes av siden i nettleseren og av testene.
// Bare det merkene selv oppgir. Mangler et tall, sier vi det, vi gjetter ikke.
import { storrelseIMerke, storrelserFor, MERKER_MED_TABELL } from './passform.js';
import { FOTLENGDE } from '../data/fotlengde.js';

const BREDDE = { smal: 'smal', normal: 'vanlig', bred: 'bred', ekstra: 'ekstra bred' };
export const MANGLER = 'Ikke funnet';
export const tall = (n) => n.toLocaleString('nb-NO', { maximumFractionDigits: 1 });
const stor = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const liste = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} og ${l.at(-1)}` : l[0] ?? '');

/** Korte navn til tekst. Merket tas med når to merker har samme modellnavn. */
export const navnFor = (sko) => sko.map((x) => (sko.filter((y) => y.modell === x.modell).length > 1 ? `${x.navn} ${x.modell}` : x.modell));
export const navnPar = (a, b) => navnFor([a, b]);

export function breddetekst(b) {
  if (!b?.length) return null;
  return b.includes('normal') ? stor(liste(b.map((x) => BREDDE[x]))) : `Finnes også i ${liste(b.map((x) => BREDDE[x]))}`;
}
const harBred = (x) => Boolean(x.bredder?.some((b) => b === 'bred' || b === 'ekstra'));

/** Vekt kan bare måles mot hverandre når begge er oppgitt for samme størrelse. Samme merke er ikke nok. */
export const vektLik = (a, b, x, y) => Boolean(x.vekt && y.vekt && x.str && x.str === y.str);

/** Radene i sammenligningen: [navn, verdi for sko 1, sko 2 og så videre]. Rader der ingen har svar, faller bort. */
export function raderFor(sko, kjonn) {
  const felt = [
    ['Størrelse', (s, x) => x.raad || 'Ikke noe eget råd fra merket'],
    ['Passform', (s) => s.form],
    ['Bredder', (s, x) => breddetekst(x.bredder)],
    ['Vekt per sko', (s, x) => (x.vekt ? `${tall(x.vekt)} g${x.str ? ` (${x.str})` : ''}` : null)],
    ['Dropp', (s, x) => (x.dropp == null ? null : `${tall(x.dropp)} mm`)],
    ['Såle under hælen', (s, x) => (x.hael == null ? null : `${tall(x.hael)} mm`)],
    ['Såle under forfoten', (s, x) => (x.forfot == null ? null : `${tall(x.forfot)} mm`)],
    ['Plate i sålen', (s, x) => x.plate || (x.ingenPlate && sko.some((y) => y[kjonn].plate) ? 'Ingen oppgitt' : null)],
    ['Støtte', (s) => s.stotte && stor(s.stotte === 'noytral' ? 'nøytral' : s.stotte)],
    ['Underlag', (s) => s.underlag.join(', ')],
    ['Laget for', (s) => s.bruk.join(', ')],
  ];
  return felt.map(([n, f]) => [n, ...sko.map((s) => f(s, s[kjonn]) || null)])
    .filter(([, ...v]) => v.some(Boolean)).map(([n, ...v]) => [n, ...v.map((x) => x ?? MANGLER)]);
}
export const rader = (a, b, kjonn) => raderFor([a, b], kjonn);

/** Forskjellene i klartekst. Bare det begge skoene har tall for. */
export function kortFortalt(a, b, kjonn) {
  const x = a[kjonn], y = b[kjonn], [na, nb] = navnPar(a, b), ut = [];
  if (a.stotte && b.stotte && a.stotte !== b.stotte) ut.push(`${a.stotte === 'stabil' ? na : nb} er stabil, med støtte mot overpronasjon. ${a.stotte === 'stabil' ? nb : na} er nøytral.`);
  if (vektLik(a, b, x, y)) ut.push(x.vekt === y.vekt ? `De veier det samme, ${tall(x.vekt)} g per sko.` : `${x.vekt < y.vekt ? na : nb} er ${tall(Math.abs(x.vekt - y.vekt))} g lettere per sko.`);
  if (x.dropp != null && y.dropp != null) ut.push(x.dropp === y.dropp ? `Begge har ${tall(x.dropp)} mm dropp.` : `${x.dropp > y.dropp ? na : nb} har ${tall(Math.abs(x.dropp - y.dropp))} mm mer dropp.`);
  if (x.hael != null && y.hael != null && Math.abs(x.hael - y.hael) >= 2) ut.push(`${x.hael > y.hael ? na : nb} har ${tall(Math.abs(x.hael - y.hael))} mm mer såle under hælen.`);
  if (harBred(x) && harBred(y)) ut.push('Begge finnes i bred utgave.');
  else if (harBred(x) || harBred(y)) ut.push(`${harBred(x) ? na : nb} finnes i bred utgave. Det har vi ikke funnet for ${harBred(x) ? nb : na}.`);
  return ut;
}

/** Det samme for tre sko. Et tall nevnes bare når alle tre har det, og vekt bare på samme grunnlag. */
export function kortFortaltTre(sko, kjonn) {
  const navn = navnFor(sko), x = sko.map((s) => s[kjonn]), ut = [];
  const de = (test) => navn.filter((_, i) => test(sko[i], x[i]));
  const er = (l) => `${liste(l)} er`;
  const ytter = (felt, enhet, lik, minst, mest, slakk = 0) => {
    const v = x.map((y) => y[felt]);
    if (v.some((n) => n == null)) return;
    const lav = Math.min(...v), hoy = Math.max(...v);
    if (lav === hoy) { ut.push(lik(`${tall(lav)} ${enhet}`)); return; }
    if (hoy - lav < slakk) return;
    ut.push(`${liste(de((_, y) => y[felt] === lav))} ${minst}, ${tall(lav)} ${enhet}. ${liste(de((_, y) => y[felt] === hoy))} ${mest}, ${tall(hoy)} ${enhet}.`);
  };
  if (sko.every((s) => s.stotte) && new Set(sko.map((s) => s.stotte)).size > 1) ut.push(`${er(de((s) => s.stotte === 'stabil'))} stabil, med støtte mot overpronasjon.`);
  if (vektLik(sko[0], sko[1], x[0], x[1]) && vektLik(sko[0], sko[2], x[0], x[2]) && vektLik(sko[1], sko[2], x[1], x[2])) ytter('vekt', 'g', (t) => `Alle tre veier ${t} per sko.`, 'er lettest', 'er tyngst');
  ytter('dropp', 'mm', (t) => `Alle tre har ${t} dropp.`, 'har minst dropp', 'har mest');
  ytter('hael', 'mm', (t) => `Alle tre har ${t} såle under hælen.`, 'har minst såle under hælen', 'har mest', 2);
  const bred = de((_, y) => harBred(y));
  if (bred.length === 3) ut.push('Alle tre finnes i bred utgave.');
  else if (bred.length) ut.push(`${liste(bred)} finnes i bred utgave. Det har vi ikke funnet for ${liste(navn.filter((n) => !bred.includes(n)))}.`);
  return ut;
}

export const kanRegnes = (a, b, kjonn) => [a, b].every((x) => MERKER_MED_TABELL.includes(x.merke) && !(kjonn === 'dame' && FOTLENGDE[x.merke].bareHerre));
export const storrelser = (a, kjonn) => storrelserFor(a.merke, kjonn);
/** Størrelsen i sko b for en som bruker størrelsen str i sko a, og er fornøyd med den. */
export const storrelseI = (a, b, str, kjonn) => (kanRegnes(a, b, kjonn) ? storrelseIMerke({ merke: a.merke, modell: a.modell, str, passform: 'passe' }, b.merke, { modell: b.modell, kjonn }) : null);
