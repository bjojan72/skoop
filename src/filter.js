// Filteret i guide/finn-lopesko/. Leser guide/sammenlign/data.json. Brukes av siden i nettleseren og av testene.
// Bare det merkene selv oppgir. Mangler et tall det filtreres på, havner skoen i en egen liste. Vi gjetter ikke.

export const VEKT = [['200', 'Under 200 g', 0, 200], ['225', 'Under 225 g', 0, 225], ['250', 'Under 250 g', 0, 250], ['275', 'Under 275 g', 0, 275], ['300', 'Under 300 g', 0, 300]];
export const DROPP = [['lav', 'Lav: 0 til 4 mm', 0, 4], ['middels', 'Middels: 5 til 8 mm', 4.1, 8.5], ['hoy', 'Høy: 9 mm og mer', 8.6, 99]];
// Sålen under hælen, der den er tykkest. 40 mm er grensen i gateløp hos World Athletics.
export const SAALE = [['30', 'Maks 30 mm', 0, 30], ['40', 'Maks 40 mm', 0, 40], ['over', 'Over 40 mm', 40.01, 99]];
export const PLATE = [['karbon', 'Karbon i sålen'], ['annen', 'Annen plate eller staver'], ['stein', 'Beskyttelse mot stein'], ['ingen', 'Ingen plate oppgitt']];
export const BREDDE = [['bred', 'Bred eller ekstra bred'], ['smal', 'Smal']];
export const SORTER = [['vekt', 'Lettest først'], ['dropp', 'Lavest dropp først'], ['navn', 'Merke A til Å']];

/** Hva slags plate merket beskriver. null betyr at vi ikke har sett etter plate på merkets side. */
export function platetype(x) {
  const p = x.plate || '';
  if (!p) return x.ingenPlate ? 'ingen' : null;
  if (/^uten /i.test(p)) return 'ingen';
  if (/karbon/i.test(p)) return 'karbon';
  return /^(stein|beskyttende)/i.test(p) ? 'stein' : 'annen';
}

// Hvert krav svarer true, false eller null. null betyr ukjent.
const KRAV = {
  merke: (s, x, v) => s.merke === v,
  underlag: (s, x, v) => (s.underlag.length ? s.underlag.includes(v) : null),
  bruk: (s, x, v) => (s.bruk?.length ? s.bruk.includes(v) : null),
  vekt: (s, x, v) => (x.vekt == null ? null : x.vekt < VEKT.find(([k]) => k === v)[3]),
  dropp: (s, x, v) => { const [, , fra, til] = DROPP.find(([k]) => k === v); return x.dropp == null ? null : x.dropp >= fra && x.dropp <= til; },
  saale: (s, x, v) => { const [, , fra, til] = SAALE.find(([k]) => k === v); return x.hael == null ? null : x.hael >= fra && x.hael <= til; },
  plate: (s, x, v) => { const p = platetype(x); return p ? p === v : null; },
  // Bredder står bare der merket viser mer enn vanlig bredde, så resten er «ikke funnet» og ikke «nei».
  bredde: (s, x, v) => Boolean(x.bredder?.some((b) => (v === 'bred' ? b === 'bred' || b === 'ekstra' : b === 'smal'))),
};
export const FELT = Object.keys(KRAV);

const navn = (a, b) => a.navn.localeCompare(b.navn, 'nb') || a.modell.localeCompare(b.modell, 'nb', { numeric: true });

/** valg: { merke, underlag, bruk, vekt, dropp, saale, plate, bredde }, tomme felt teller ikke. Gir { treff, mangler }. */
export function filtrer(data, kjonn, valg, sorter = 'vekt') {
  const aktive = FELT.filter((f) => valg[f]), treff = [], mangler = [];
  for (const s of data) {
    const svar = aktive.map((f) => KRAV[f](s, s[kjonn], valg[f]));
    if (svar.includes(false)) continue;
    (svar.includes(null) ? mangler : treff).push(s);
  }
  const tall = (s) => s[kjonn][sorter] ?? Infinity;
  treff.sort((a, b) => (sorter !== 'navn' && tall(a) !== tall(b) ? tall(a) - tall(b) : navn(a, b)));
  return { treff, mangler: mangler.sort(navn) };
}
