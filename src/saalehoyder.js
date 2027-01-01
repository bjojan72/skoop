// Valgfri sammenligning av sålehøydene på sammenligningssiden: hæl for seg, forfot for seg, på samme grunnlinje.
// Stolpene viser bare tallene fra merkene. De små skoene er de samme tegningene som i hovedvisningen over.
import { navnFor, tall } from './sammenlign.js';
import { hoyder } from './skoopsko.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const avrund = (v) => Math.round(v * 10) / 10, avrundet = (v) => tall(avrund(v)), mm = (v) => `${avrundet(v)}\u00a0mm`;
// 3 piksler per millimeter for alle sko, så høydene kan sammenlignes også når leseren bytter modell.
const PX_PER_MM = 3;
let apen = false;

/** Hvordan en sko skiller seg fra den første leseren valgte. Begge har navn, hael og forfot. */
export function forskjell(sko, forste) {
  const hael = avrund(sko.hael - forste.hael), forfot = avrund(sko.forfot - forste.forfot), begge = `${sko.navn} og ${forste.navn}`;
  const ord = (v) => `${mm(Math.abs(v))} ${v > 0 ? 'høyere' : 'lavere'}`;
  if (!hael && !forfot) return `${begge} er like høye under både hælen og forfoten.`;
  if (!hael) return `${begge} er like høye under hælen. ${sko.navn} er ${ord(forfot)} under forfoten.`;
  if (!forfot) return `${begge} er like høye under forfoten. ${sko.navn} er ${ord(hael)} under hælen.`;
  return `${sko.navn} er ${ord(hael)} under hælen og ${ord(forfot)} under forfoten enn ${forste.navn}.`;
}

/** Tom når en av skoene mangler hælhøyde eller dropp, for da ville vi ha gjettet. */
export function saalehoyder(sko, kjonn) {
  if (sko.some((s) => s[kjonn].hael == null || s[kjonn].dropp == null)) return '';
  const navn = navnFor(sko), mal = sko.map((s, i) => ({ navn: navn[i], ...hoyder(s[kjonn]) }));
  const gruppe = (del, tittel) => `<div class="gruppe"><div class="stolper">${mal.map((m, i) => `<div class="stolpe"><b><span class="sr">${esc(navn[i])}: </span>${avrundet(m[del])}<span class="sr"> mm</span></b><i aria-hidden="true" style="height:${m[del] * PX_PER_MM}px">${i + 1}</i></div>`).join('')}</div><p>${tittel}</p></div>`;
  return `<details class="saalehoyder"${apen ? ' open' : ''}><summary>Sammenlign sålehøydene</summary>`
    + `<ul>${navn.map((n, i) => `<li><canvas aria-hidden="true" width="480" height="0"></canvas><i aria-hidden="true">${i + 1}</i><span>${esc(n)}<small>Dropp ${mm(sko[i][kjonn].dropp)}</small></span></li>`).join('')}</ul>${mal.slice(1).map((m) => `<p>${esc(forskjell(m, mal[0]))}</p>`).join('')}`
    + `<div class="grupper">${gruppe('hael', 'Hæl')}${gruppe('forfot', 'Forfot')}</div><p class="forklaring">Høyde i millimeter. Forfoten er regnet ut som hælen minus droppet. Sålehøyden alene sier ikke noe om passform, demping eller løpsfølelse.</p></details>`;
}

/** Legger små kopier av skoene i hovedvisningen over navnene. Kalles når de er ferdig tegnet. Finnes de ikke, står navnene alene. */
export function tegnSmaa(rot) {
  const store = [...rot.querySelectorAll('.skoopsko figure .tegning > canvas:last-of-type')], smaa = [...rot.querySelectorAll('.saalehoyder li canvas')];
  if (store.length !== smaa.length) return;
  smaa.forEach((c, i) => {
    c.height = Math.round((c.width * store[i].height) / store[i].width);
    const t = c.getContext('2d');
    t.imageSmoothingQuality = 'high';
    t.drawImage(store[i], 0, 0, c.width, c.height);
  });
}

/** Husker om leseren har åpnet den, så den ikke lukkes når en sko byttes. */
export const huskApen = (rot) => rot.querySelector('.saalehoyder')?.addEventListener('toggle', (e) => { apen = e.target.open; });
