// Sammenligner to sko fra guide/sammenlign/data.json. Brukes av siden i nettleseren og av testene.
// Bare det merkene selv oppgir. Mangler et tall, sier vi det, vi gjetter ikke.
import { storrelseIMerke, storrelserFor, MERKER_MED_TABELL } from './passform.js';

const BREDDE = { smal: 'smal', normal: 'vanlig', bred: 'bred', ekstra: 'ekstra bred' };
export const MANGLER = 'Ikke funnet';
export const tall = (n) => n.toLocaleString('nb-NO', { maximumFractionDigits: 1 });
const stor = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const liste = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} og ${l.at(-1)}` : l[0] ?? '');

/** Korte navn til tekst. Merket tas med når to merker har samme modellnavn. */
export const navnPar = (a, b) => (a.modell === b.modell ? [a, b].map((x) => `${x.navn} ${x.modell}`) : [a.modell, b.modell]);

export function breddetekst(b) {
  if (!b?.length) return null;
  return b.includes('normal') ? stor(liste(b.map((x) => BREDDE[x]))) : `Finnes også i ${liste(b.map((x) => BREDDE[x]))}`;
}
const harBred = (x) => Boolean(x.bredder?.some((b) => b === 'bred' || b === 'ekstra'));

/** Vekt kan bare måles mot hverandre når den gjelder samme størrelse, eller samme merke uten oppgitt størrelse. */
export const vektLik = (a, b, x, y) => Boolean(x.vekt && y.vekt && (x.str === y.str) && (x.str || a.merke === b.merke));

/** Radene i sammenligningen: [navn, verdi for a, verdi for b]. Rader der ingen har svar, faller bort. */
export function rader(a, b, kjonn) {
  const felt = [
    ['Størrelse', (s, x) => x.raad || 'Ikke noe eget råd fra merket'],
    ['Passform', (s) => s.form],
    ['Bredder', (s, x) => breddetekst(x.bredder)],
    ['Vekt per sko', (s, x) => (x.vekt ? `${x.vekt} g${x.str ? ` (${x.str})` : ''}` : null)],
    ['Dropp', (s, x) => (x.dropp == null ? null : `${tall(x.dropp)} mm`)],
    ['Såle under hælen', (s, x) => (x.hael == null ? null : `${tall(x.hael)} mm`)],
    ['Såle under forfoten', (s, x) => (x.forfot == null ? null : `${tall(x.forfot)} mm`)],
    ['Plate i sålen', (s, x) => x.plate || null],
    ['Støtte', (s) => s.stotte && stor(s.stotte === 'noytral' ? 'nøytral' : s.stotte)],
    ['Underlag', (s) => s.underlag.join(', ')],
    ['Laget for', (s) => s.bruk.join(', ')],
  ];
  return felt.map(([n, f]) => [n, f(a, a[kjonn]) || null, f(b, b[kjonn]) || null])
    .filter(([, x, y]) => x || y).map(([n, x, y]) => [n, x ?? MANGLER, y ?? MANGLER]);
}

/** Forskjellene i klartekst. Bare det begge skoene har tall for. */
export function kortFortalt(a, b, kjonn) {
  const x = a[kjonn], y = b[kjonn], [na, nb] = navnPar(a, b), ut = [];
  if (a.stotte && b.stotte && a.stotte !== b.stotte) ut.push(`${a.stotte === 'stabil' ? na : nb} er stabil, med støtte mot overpronasjon. ${a.stotte === 'stabil' ? nb : na} er nøytral.`);
  if (vektLik(a, b, x, y)) ut.push(x.vekt === y.vekt ? `De veier det samme, ${x.vekt} g per sko.` : `${x.vekt < y.vekt ? na : nb} er ${Math.abs(x.vekt - y.vekt)} g lettere per sko.`);
  if (x.dropp != null && y.dropp != null) ut.push(x.dropp === y.dropp ? `Begge har ${tall(x.dropp)} mm dropp.` : `${x.dropp > y.dropp ? na : nb} har ${tall(Math.abs(x.dropp - y.dropp))} mm mer dropp.`);
  if (x.hael != null && y.hael != null && Math.abs(x.hael - y.hael) >= 2) ut.push(`${x.hael > y.hael ? na : nb} har ${tall(Math.abs(x.hael - y.hael))} mm mer såle under hælen.`);
  if (harBred(x) && harBred(y)) ut.push('Begge finnes i bred utgave.');
  else if (harBred(x) || harBred(y)) ut.push(`${harBred(x) ? na : nb} finnes i bred utgave. Det har vi ikke funnet for ${harBred(x) ? nb : na}.`);
  return ut;
}

export const kanRegnes = (a, b) => [a, b].every((x) => MERKER_MED_TABELL.includes(x.merke));
export const storrelser = (a, kjonn) => storrelserFor(a.merke, kjonn);
/** Størrelsen i sko b for en som bruker størrelsen str i sko a, og er fornøyd med den. */
export const storrelseI = (a, b, str, kjonn) => (kanRegnes(a, b) ? storrelseIMerke({ merke: a.merke, modell: a.modell, str, passform: 'passe' }, b.merke, { modell: b.modell, kjonn }) : null);
