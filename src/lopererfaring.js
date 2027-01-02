import { LOPERERFARING } from '../data/lopererfaring.js';

// Liten del på skosiden med det løpere har svart. Tom tekst når vi ikke har svar om modellen.
export function lopererfaring(merke, modell) {
  const e = LOPERERFARING.find((x) => x.merke === merke && x.modell === modell);
  if (!e) return '';
  const tall = { 2: 'to', 3: 'tre', 4: 'fire', 5: 'fem' }[e.antall] || e.antall;
  const hvem = e.antall === 1 ? 'Én løper vi har spurt,' : `${String(tall)[0].toUpperCase()}${String(tall).slice(1)} løpere vi har spurt,`;
  return `<h2>Hva sier løperne?</h2>
<p><b>${hvem} ${e.somMerket ? `sier det samme som ${merke}: ` : ''}${e.svar}.</b>${e.eksempel ? ` ${e.eksempel}` : ''}</p>
<p class="kildelinje">Spurt i ${e.spurt}. Dette er ${e.antall === 1 ? 'én erfaring' : `bare ${tall} erfaringer`}, ikke en måling.</p>
`;
}
