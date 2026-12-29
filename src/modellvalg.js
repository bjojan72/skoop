// Kjører i nettleseren. Felles for alle steder der man velger skoen man har: merke, så modell, så størrelse.
import { MODELLNAVN } from '../data/modellnavn.js';
import { storrelserFor, visEu } from './passform.js';

const valg = (v, t, valgt) => { const o = document.createElement('option'); o.value = v; o.textContent = t; o.selected = valgt; return o; };

/** Modellene vi kjenner fra merket. En lagret modell vi ikke kjenner, beholdes i listen. */
export function fyllModell(felt, merke, valgt = '', tom = 'Husker ikke modellen') {
  const l = MODELLNAVN[String(merke || '').toLowerCase()] ?? [];
  const finnes = l.find((n) => n.toLowerCase() === String(valgt || '').toLowerCase());
  felt.replaceChildren(valg('', tom, !valgt), ...(valgt && !finnes ? [valg(valgt, valgt, true)] : []), ...l.map((n) => valg(n, n, n === finnes)));
}

/** Bare størrelser merket faktisk lager, med den nærmeste valgt. */
export function fyllStr(felt, merke, kjonn, onsket) {
  const l = storrelserFor(merke, kjonn).filter((n) => n >= 35 && n <= 50); if (!l.length) return;
  const n = Number(onsket) || (kjonn === 'dame' ? 39 : 44), v = l.reduce((a, x) => (Math.abs(x - n) < Math.abs(a - n) ? x : a));
  felt.replaceChildren(...l.map((x) => valg(x, visEu(x), x === v)));
}
