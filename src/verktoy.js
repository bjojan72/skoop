// Størrelsesverktøyet andre kan legge inn på sine egne sider. Kjører i en ramme hos dem.
// Det lagrer ingenting, teller ingenting og henter ingenting fra andre enn skooper.no.
import { fyllModell, fyllStr } from './modellvalg.js';
import { ingenSvar, ingenSvarTekst, storrelseIMerke, MERKER_MED_TABELL, MERKENAVN, visEu } from './passform.js';

/** Svaret for valgene i skjemaet: { tekst } når noe mangler, ellers { eu, anslag }. */
export function svarFor({ fraMerke, fraModell, str, kjonn, tilMerke, tilModell }) {
  if (!fraMerke) return { tekst: 'Velg skoen du har, så regner vi ut størrelsen.' };
  if (!tilMerke) return { tekst: 'Velg skoen du vurderer.' };
  const min = { merke: fraMerke, modell: fraModell, str, passform: 'passe' }, til = { modell: tilModell, kjonn };
  return storrelseIMerke(min, tilMerke, til) ?? { tekst: ingenSvarTekst(ingenSvar(min, tilMerke, til), tilMerke, kjonn) };
}

export function startVerktoy() {
  const $ = (id) => document.getElementById(id), v = (id) => $(id).value;
  // Den som legger inn verktøyet, velger lys eller mørk, så det passer til siden deres og ikke til telefonen.
  if (new URLSearchParams(location.search).get('tema') === 'mork') document.documentElement.dataset.tema = 'mork';
  const merker = [...MERKER_MED_TABELL].sort((a, b) => MERKENAVN[a].localeCompare(MERKENAVN[b], 'nb'));
  for (const id of ['fra-merke', 'til-merke']) $(id).replaceChildren(new Option('Velg merke', ''), ...merker.map((m) => new Option(MERKENAVN[m], m)));
  const str = () => (v('fra-merke') ? fyllStr($('fra-str'), v('fra-merke'), v('kjonn'), v('fra-str')) : $('fra-str').replaceChildren(new Option('Velg', '')));
  function regn() {
    $('fra-modell').disabled = $('fra-str').disabled = !v('fra-merke'); $('til-modell').disabled = !v('til-merke');
    const r = svarFor({ fraMerke: v('fra-merke'), fraModell: v('fra-modell'), str: Number(v('fra-str')), kjonn: v('kjonn'), tilMerke: v('til-merke'), tilModell: v('til-modell') });
    const ut = $('svar'); ut.textContent = r.tekst ?? `Prøv denne først i ${v('til-modell') || MERKENAVN[v('til-merke')]}:`;
    if (!r.tekst) { const b = document.createElement('b'); b.textContent = `${r.anslag ? 'ca. ' : ''}${visEu(r.eu)}`; ut.append(b); }
  }
  $('verktoy').addEventListener('change', ({ target: { id } }) => {
    if (id === 'fra-merke') fyllModell($('fra-modell'), v('fra-merke'));
    if (id === 'til-merke') fyllModell($('til-modell'), v('til-merke'), '', 'Alle modeller');
    if (id === 'fra-merke' || id === 'kjonn') str();
    regn();
  });
  fyllModell($('fra-modell'), ''); fyllModell($('til-modell'), '', '', 'Alle modeller'); str(); regn();
}
