// Skoene fra butikken som er på lager i løperens størrelse, til listen på forsiden. Kjører i nettleseren.
import { MERKER_MED_TABELL } from './passform.js';

export const slug = (t) => t.toLowerCase().replace(/[æåä]/g, 'a').replace(/ø/g, 'o').replace(/é/g, 'e').replace(/í/g, 'i').replace(/(\d)\+/g, '$1-pluss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const LENGST_FORST = [...MERKER_MED_TABELL].sort((a, b) => b.length - a.length);

/** Merke, modell og lenke til vår egen side for skoen. Null når vi mangler størrelsestabell for merket. */
export function skoinfo(m) {
  const merke = LENGST_FORST.find((x) => m.navn.toLowerCase().startsWith(`${x} `));
  if (!merke) return null;
  const modell = m.navn.slice(merke.length + 1);
  return { merke, modell, lenke: m.egen ? `guide/storrelse/${merke.replace(/ /g, '-')}/${slug(modell)}/` : 'guide/priser/' };
}

/** Gamle priser er feil priser: etter fire dager viser vi ingenting. */
export const ferske = (priser, na = Date.now()) => na - Date.parse(priser.hentet) <= 4 * 864e5;

/** `beregn(merke, modell)` gir { eu, anslag } eller null. Billigst først. */
export function iStorrelsen(priser, beregn, kjonn) {
  return priser.modeller.map((m) => {
    const i = skoinfo(m), r = i && beregn(i.merke, i.modell);
    if (!r) return null;
    const treff = m.varianter.filter((v) => v.lager && [kjonn, 'unisex', 'ukjent'].includes(v.kjonn) && v.str.some((s) => Math.abs(s.eu - r.eu) < 0.1));
    return treff.length ? { navn: m.navn, egen: Boolean(m.egen), lenke: i.lenke, eu: r.eu, anslag: r.anslag, pris: Math.min(...treff.map((v) => v.pris)) } : null;
  }).filter(Boolean).sort((a, b) => a.pris - b.pris || a.navn.localeCompare(b.navn, 'nb'));
}
