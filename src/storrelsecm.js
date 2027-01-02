// Tabellene i guiden «Løpesko størrelse 35 til 48: hvor mange cm er det?» (guide/storrelse-i-cm/).
// Alle tall kommer fra data/fotlengde.js. src/merkeguider.js setter dem inn i guiden.

import { FOTLENGDE } from '../data/fotlengde.js';
import { MERKENAVN, visEu } from './passform.js';

export const STORRELSER = Array.from({ length: 14 }, (_, i) => 35 + i);
const MERKER = Object.keys(FOTLENGDE).sort((a, b) => MERKENAVN[a].localeCompare(MERKENAVN[b], 'nb'));
const cm = (mm) => (mm / 10).toLocaleString('nb-NO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const lik = (a, b) => Math.abs(a - b) < 0.02;

/** Merkets egen tabell for dame eller herre, som [størrelse, millimeter]. Noen merker har én felles tabell. */
function tabellFor(merke, kjonn) {
  const t = FOTLENGDE[merke];
  const mm = kjonn === 'herre' ? t.mm : t.dame ?? (t.bareHerre ? {} : t.mm);
  return Object.entries(mm).map(([eu, lengde]) => [Number(eu), lengde]);
}

/** Fotlengden hos merket, eller i den nærmeste størrelsen merket lager. Aldri mer enn en halv størrelse unna. */
export function narmeste(merke, kjonn, storrelse) {
  const [treff] = tabellFor(merke, kjonn)
    .filter(([eu]) => Math.abs(eu - storrelse) < 0.51)
    .sort((a, b) => Math.abs(a[0] - storrelse) - Math.abs(b[0] - storrelse));
  return treff && { eu: treff[0], mm: treff[1], eksakt: lik(treff[0], storrelse), anslag: Boolean(FOTLENGDE[merke].anslag) };
}

/** Korteste og lengste fot for en størrelse. Merkenes egne tall går foran. Anslag brukes bare når ingen av dem har størrelsen. */
export function spenn(storrelse) {
  const alle = MERKER.flatMap((m) => ['dame', 'herre'].map((k) => narmeste(m, k, storrelse))).filter((x) => x?.eksakt);
  const egne = alle.filter((x) => !x.anslag);
  const brukt = (egne.length ? egne : alle).map((x) => x.mm);
  return { fra: Math.min(...brukt), til: Math.max(...brukt), anslag: !egne.length };
}

const spenntekst = ({ fra, til, anslag }) => `${anslag ? 'ca. ' : ''}${cm(fra) === cm(til) ? cm(fra) : `${cm(fra)} til ${cm(til)}`} cm`;

const celle = (x) => (x ? `${x.eksakt ? '' : `<small>${visEu(x.eu)}:</small> `}${x.anslag ? 'ca. ' : ''}${cm(x.mm)}` : '–');

/** Én rad per størrelse med fotlengden. Trykk på raden, så vises alle merkene. Små størrelser vises for dame, store for herre, resten for begge. */
export function merkeTabeller() {
  return STORRELSER.map((s) => {
    const kjonn = s < 39 ? ['dame'] : s > 45 ? ['herre'] : ['dame', 'herre'];
    const rader = MERKER.map((m) => [m, kjonn.map((k) => narmeste(m, k, s))]).filter(([, r]) => r.some(Boolean));
    return `<details id="str-${s}"><summary><b>${s}</b><span>${spenntekst(spenn(s))}</span></summary>
<table class="tabell"><tr><th>Merke</th>${kjonn.map((k) => `<th>${k === 'dame' ? 'Dame' : 'Herre'}, cm</th>`).join('')}</tr>
${rader.map(([m, r]) => `<tr><td><a href="/guide/storrelse/${m.replace(/ /g, '-')}/">${MERKENAVN[m]}</a></td>${r.map((x) => `<td>${celle(x)}</td>`).join('')}</tr>`).join('\n')}</table></details>`;
  }).join('\n');
}
