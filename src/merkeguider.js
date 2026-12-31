// Bygger en størrelsesguide per merke i guide/storrelse/<merke>/ fra de samme tabellene som omregneren bruker.
// Kjør: npm run merkeguider. Sidene skal aldri redigeres for hånd.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { FOTLENGDE, EGNE_TABELLER, UTEN_TABELL } from '../data/fotlengde.js';
import { STORRELSESTABELLER } from '../data/storrelsestabeller.js';
import { MODELLPASSFORM, MERKEPASSFORM, ALTRA_FORM } from '../data/modellpassform.js';
import { MODELLKATALOG } from '../data/modellkatalog.js';
import { SPESIFIKASJONER } from '../data/spesifikasjoner.js';
import { BREDDER } from '../data/bredder.js';
import { passformFor, egenskaperFor, UNDERLAG, BRUK } from './data/modeller.js';
import { VEKT, DROPP, PLATE, SAALE, BREDDE, SORTER } from './filter.js';
import { raderFor, kortFortalt, vektLik, storrelser, storrelseI, navnFor, MANGLER } from './sammenlign.js';
import { prisblokk, prisliste, PRISSTIL, norskDato } from './prisblokk.js';
import { DUELLER } from '../data/dueller.js';
import { MERKER_MED_TABELL, MERKENAVN, storrelseIMerke, storrelserFor, visEu, modellAvvik, avvikFor, fraForhandler as avForhandler } from './passform.js';

// Alle merker med egen guide. VJ og andre i EGNE_TABELLER får side, men aldri omregning.
const GUIDER = [...MERKER_MED_TABELL, ...Object.keys(EGNE_TABELLER), ...Object.keys(UTEN_TABELL)].sort();
const ROT = new URL('../', import.meta.url);
const ADRESSE = 'https://skooper.no';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cm = (mm) => (mm / 10).toLocaleString('nb-NO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
// Pris og lager hentes om natten av src/butikkpriser.js.
const PRISER = JSON.parse(await readFile(new URL('data/butikkpriser.json', ROT), 'utf8'));
const slug = (m) => m.replace(/ /g, '-');
const rader = (tabell) => Object.entries(tabell).map(([eu, mm]) => [Number(eu), mm]).sort((a, b) => a[0] - b[0]);
const genitiv = (navn) => (/s$/i.test(navn) ? `${navn}'` : `${navn}s`);

// Topplinjen og bunnteksten hentes fra en eksisterende guide, så alle guidene ser like ut.
const mal = await readFile(new URL('guide/bred-fot/index.html', ROT), 'utf8');
const topp = mal.slice(mal.indexOf('<div class="toppbar'), mal.indexOf('<main class="inn">'));
const bunn = mal.slice(mal.indexOf('<footer>'), mal.indexOf('</footer>') + '</footer>'.length).replaceAll('href="../../', 'href="/');

const STABILSTIL = `
.valg { background: var(--kort); border: 1.5px solid var(--linje); border-radius: 0; margin: 0 0 8px; padding: 0 14px; }
.valg summary { min-height: 48px; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-weight: 600; cursor: pointer; }
.valg summary small { font: 700 14px/1 var(--tall); color: var(--soft); }
.valg summary::-webkit-details-marker { display: none; }
.valg summary small { margin-left: auto; }
.valg summary::after { content: ''; width: 9px; height: 9px; border: solid var(--soft); border-width: 0 2.5px 2.5px 0; transform: rotate(45deg) translate(-2px, -2px); }
.valg[open] summary::after { transform: rotate(-135deg) translate(-2px, -2px); }
.valg ul { margin: 0 0 12px; padding: 0; list-style: none; } .valg li { padding: 7px 0; border-top: 1px solid var(--linje); }
.stabil h3 { margin: 22px 0 4px; } .stabil ul { margin: 0; padding: 0; list-style: none; }
.stabil li { padding: 11px 0; border-bottom: 1px solid var(--linje); } .stabil li span { display: block; color: var(--soft); font-size: 15px; margin-top: 2px; }
.stabil li .str { color: light-dark(#1C44A8, #A9C1FF); }`;
function hode({ tittel, beskrivelse, sti, brod, faq, mappe = 'guide/storrelse/' }) {
  const url = `${ADRESSE}/${mappe}${sti}`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: tittel, description: beskrivelse, inLanguage: 'nb', mainEntityOfPage: url,
      image: `${ADRESSE}/delebilde.png`, author: { '@type': 'Organization', name: 'Skoop' },
      publisher: { '@type': 'Organization', name: 'Skoop', logo: { '@type': 'ImageObject', url: `${ADRESSE}/ikon-180.png` } } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: brod.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
  ];
  if (faq?.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  return `<!DOCTYPE html>
<html lang="nb">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="canonical" href="${url}">
<title>${esc(tittel)} · Skoop</title>
<meta name="description" content="${esc(beskrivelse)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400..800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/guide/guide.css">
<style>${mappe === 'guide/' ? STABILSTIL : ''}
.rull { overflow-x: auto; margin: 8px 0 20px; }
.tabell { border-collapse: collapse; width: 100%; max-width: 520px; font-variant-numeric: tabular-nums; }
.tabell th, .tabell td { text-align: left; padding: 9px 12px; border-bottom: 1px solid var(--linje); white-space: nowrap; }
.tabell th { font-weight: 600; color: var(--soft); font-size: 15px; }
.tabell td:first-child { font: 700 15.6px/1 var(--tall); }
.merkevalg { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 24px; padding: 0; list-style: none; }
.merkevalg a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border-radius: 0; background: var(--kort); border: 1.5px solid var(--linje); color: var(--ink); font-weight: 600; text-decoration: none; }
.merkevalg a[aria-current] { background: light-dark(#E7ECF8, #1E2A44); border: 2px solid light-dark(#1C44A8, #7FA2FF); color: light-dark(#1C44A8, #A9C1FF); }
.kildelinje { color: var(--soft); font-size: 15px; }
.tabell.tett th, .tabell.tett td { padding: 9px 8px; }
.tabell.tett td:first-child { white-space: normal; }
.tabell.tett td { font-size: 16px; }
.spes { width: auto; min-width: min(100%, 340px); } .spes th[scope=row] { font-size: 16px; } .tabell.spes td, .tabell.spes td:first-child { font: 600 17px Sora, sans-serif; white-space: normal; vertical-align: top; } .spes small { display: block; font-weight: 500; font-size: 14px; color: var(--soft); white-space: nowrap; }
.merkelapper { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 18px; padding: 0; list-style: none; }
.merkelapper li { padding: 7px 12px; border-radius: 0; background: var(--kort); border: 1.5px solid var(--linje); font-weight: 600; font-size: 15px; }
.raad { border-left: 4px solid light-dark(#1C44A8, #7FA2FF); background: light-dark(#E7ECF8, #1E2A44); padding: 14px 16px; border-radius: 0; margin: 12px 0; }
.raad p { margin: 0 0 6px; } .raad p:last-child { margin: 0; }
.modelliste { columns: 2; column-gap: 18px; padding: 0; list-style: none; margin: 10px 0 22px; }
.modelliste li { margin: 0 0 8px; break-inside: avoid; }
.kalk { background: var(--kort); border: 1.5px solid var(--linje); border-radius: 0; padding: 16px; margin: 12px 0 22px; }
.kalk .felt { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.kalk label { display: block; font-weight: 600; font-size: 14px; color: var(--soft); }
.kalk select { width: 100%; min-height: 48px; margin-top: 4px; border: 1.5px solid var(--linje); border-radius: 0; background: var(--bg, #fff); color: var(--ink); font: 600 17px Sora, sans-serif; padding: 0 10px; }
.kalk .hel { grid-column: 1 / -1; } .kalk .gruppe { margin: 0; font: 700 18px/1.3 Sora, sans-serif; } .kalk label + .gruppe { margin-top: 10px; }
.kalk output { display: block; margin-top: 14px; font-size: 17px; } .kalk output b { font: 700 23.4px/1 var(--tall); }
</style>
<script src="/popup.js"></script>
<link rel="stylesheet" href="/topp.css">
<link rel="icon" href="/ikon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/ikon-180.png">
<meta name="theme-color" content="#132A6B" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#1C44A8">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Skoop">
<meta property="og:locale" content="nb_NO">
<meta property="og:title" content="${esc(tittel)} · Skoop">
<meta property="og:description" content="${esc(beskrivelse)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ADRESSE}/delebilde.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
${topp}`;
}

const merkevalg = (aktiv) => `<ul class="merkevalg" aria-label="Velg merke">${GUIDER.map((m) => `<li><a href="/guide/storrelse/${slug(m)}/"${m === aktiv ? ' aria-current="page"' : ''}>${esc(MERKENAVN[m])}</a></li>`).join('')}</ul>`;
// Samme råd i alle kjøpeguidene. Teksten hentes fra guiden om bred fot, så den bare står ett sted.
const butikkrad = mal.match(/<p class="butikkrad">.*<\/p>/)[0];
const teaser = (h, t, lenke = '/guide/finn-lopesko/', navn = 'Se alle løpesko') => `${butikkrad}
<aside class="teaser stor skjul-innebygd"><div><h2>${h}</h2><p>${t}</p></div><div class="tk"><a class="tknapp" href="/">Finn størrelsen min</a><a class="tlenke" href="${lenke}">${navn}</a></div></aside>`;

// Rådene merket selv gir: først det som gjelder alle skoene, så modellene med eget råd.
function merkerad(navn) {
  const lik = (x) => x.merke.toLowerCase() === navn.toLowerCase();
  const kj = (x) => (x.kjonn ? `, ${x.kjonn}` : '');
  const generelt = MERKEPASSFORM.filter(lik);
  const modeller = MODELLPASSFORM.filter((x) => lik(x) && !x.ingen);
  if (!generelt.length && !modeller.length) return '';
  const gen = generelt.map((g) => `<p><b>Gjelder alle ${esc(navn)}${g.kjonn === 'dame' ? ' damesko' : g.kjonn === 'herre' ? ' herresko' : '-sko'}:</b> ${esc(g.merknad)}. <span class="kildelinje">${esc(navn)} skriver: «${esc(g.sitat)}» <a href="${esc(g.kilde)}" rel="nofollow noopener">Kilde</a></span></p>`).join('\n');
  const liste = modeller.map((x) => `<li><b>${esc(x.modell)}${kj(x)}:</b> ${esc(passformFor(`${x.merke} ${x.modell} ${x.kjonn || ''}`)?.tekst ?? x.merknad ?? '')}. <a href="${esc(x.kilde)}" rel="nofollow noopener">Kilde</a></li>`).join('\n');
  return `<h2>Rådene ${esc(navn)} selv gir</h2>
${gen}
${modeller.length ? `<p>${generelt.length ? 'Disse modellene har i tillegg et eget råd' : `Disse modellene har et eget størrelsesråd fra ${esc(navn)}`}. Modeller som ikke står her, har vi ikke funnet noe eget råd for.</p>\n<ul>\n${liste}\n</ul>` : ''}
<p class="kildelinje">Rådene er hentet fra ${esc(genitiv(navn))} egne sider og vises også på siden til hver modell.</p>
`;
}

// Altra deler skoene i tre former. Merkesiden forklarer dem, og modellsiden sier hvilken skoen har.
const formkilde = `<p class="kildelinje"><a href="${ALTRA_FORM.kilde}" rel="nofollow noopener">Kilde: ${new URL(ALTRA_FORM.kilde).host}</a></p>`;
function altraformer() {
  const med = (f) => MODELLER.filter((r) => r.merke === 'Altra' && ALTRA_FORM.modeller[r.modell]?.form === f).sort((a, b) => a.modell.localeCompare(b.modell, 'nb', { numeric: true }));
  return `<h2>Tre former på Altra-sko</h2>
<p>Alle Altra-sko har god plass til tærne. Forskjellen ligger mest i hvor tett de sitter rundt mellomfoten.</p>
<ul>
${Object.entries(ALTRA_FORM.tekst).map(([f, t]) => `<li><b>${f}:</b> ${t}. ${med(f).map((r) => `<a href="/guide/storrelse/${modellsti(r)}">${esc(r.modell)}</a>`).join(', ')}.</li>`).join('\n')}
</ul>
${formkilde}
`;
}
function altraform(r) {
  const x = r.merke === 'Altra' && ALTRA_FORM.modeller[r.modell];
  if (!x) return '';
  const bred = !x.bred ? '' : ` Altra selger den også i bred utgave (Wide)${x.bred.length === 1 ? ` til ${x.bred[0]}` : ''}.`;
  return `<h2>Hvor god plass får tærne i ${esc(r.modell)}?</h2>\n<p>Skoen har formen <b>${x.form}</b>: ${ALTRA_FORM.tekst[x.form]}.${bred}</p>\n${formkilde}\n\n`;
}

// Merkets egen tabell, for merker vi ikke regner om til eller fra.
function egenTabell(m) {
  const t = EGNE_TABELLER[m], navn = MERKENAVN[m], us = STORRELSESTABELLER[m];
  const omvendt = (x) => Object.fromEntries(Object.entries(x).map(([k, eu]) => [eu, k]));
  const herre = omvendt(us.tilEu), dame = omvendt(us.tilEuDame), v = (x) => (x ? x.replace('.', ',') : '–');
  return `<div class="rull"><table class="tabell tett"><tr><th>EU</th><th>Fotlengde</th><th>US herre</th><th>US dame</th></tr>${rader(t.mm).map(([eu, mm]) => `<tr><td>${esc(visEu(eu))}</td><td>${cm(mm)} cm</td><td>${v(herre[eu])}</td><td>${v(dame[eu])}</td></tr>`).join('')}</table></div>
<p class="kildelinje">Fotlengden er målet på foten din, ikke på skoen. Er du mellom to størrelser, anbefaler ${esc(navn)} den største. <a href="${esc(t.kildeUrl)}" rel="nofollow noopener">Kilde: ${esc(t.kilde)}</a>${t.kildeUs ? `, og ${esc(t.kildeUs)} for de amerikanske størrelsene` : ''}. <a href="/guide/mal-foten/">Slik måler du foten</a>.</p>`;
}
const SKALAORD = { 1: 'smaleste', 5: 'bredeste' };
const skalatekst = (m, modell) => {
  const n = EGNE_TABELLER[m]?.skala?.[modell], navn = MERKENAVN[m];
  return n ? `${n} av 5 på ${genitiv(navn)} egen skala${SKALAORD[n] ? `, den ${SKALAORD[n]} passformen` : ''}` : null;
};
const ikkeOmregning = (navn) => `Vi regner ikke om fra andre merker til ${navn}. Størrelsene er laget for konkurranse og sitter tettere, så et regnestykke gir ofte en mindre størrelse enn ${navn} selv anbefaler.`;

function egenMerkeside(m) {
  const t = EGNE_TABELLER[m], navn = MERKENAVN[m];
  const tittel = `${navn} størrelsesguide for løpesko`;
  const beskrivelse = `Hvilken størrelse skal du ha i ${navn}? Se rådene ${navn} selv gir for hver modell, hvor smal eller bred skoen er, og ${genitiv(navn)} egen størrelsestabell.`;
  const skala = Object.entries(t.skala).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0], 'nb', { numeric: true }));
  const finn = (modell) => modellerFor(m).find((x) => x.modell === modell);
  return `${hode({ tittel, beskrivelse, sti: `${slug(m)}/`, brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Størrelsesguider', `${ADRESSE}/guide/storrelse/`], [navn, `${ADRESSE}/guide/storrelse/${slug(m)}/`]] })}
<main class="inn">
<h1>${esc(navn)} størrelsesguide</h1>
<p class="ingress">Rådet varierer fra modell til modell hos ${esc(navn)}. Finn modellen din først, og bruk tabellen etterpå.</p>

${merkerad(navn)}
<h2>Smal eller bred?</h2>
<p>${esc(navn)} gir skoene et tall fra 1 til 5. 1 er smalest, 5 er bredest.</p>
<div class="rull"><table class="tabell tett"><tr><th>Modell</th><th>Passform</th></tr>${skala.map(([modell, n]) => `<tr><td style="font:600 16px Sora,sans-serif">${finn(modell) ? `<a href="/guide/storrelse/${modellsti(finn(modell))}">${esc(modell)}</a>` : esc(modell)}</td><td>${n} av 5</td></tr>`).join('')}</table></div>

<h2>${esc(genitiv(navn))} egen størrelsestabell</h2>
${egenTabell(m)}
<p>${esc(ikkeOmregning(navn))}</p>

<h2>Tre råd før du bestiller</h2>
<ul>
  <li>Følg rådet for modellen når det finnes. Det går foran tabellen.</li>
  <li>Har du bred fot, se etter 4 eller 5 på skalaen. Se også <a href="/guide/bred-fot/">Løpesko for bred fot</a>.</li>
  <li>Prøv skoene inne først, så kan de returneres. Se <a href="/guide/passform/">Slik skal en løpesko sitte</a>.</li>
</ul>

<h2>Størrelse og passform per modell</h2>
<ul class="modelliste">${modellerFor(m).map((x) => `<li><a href="/guide/storrelse/${modellsti(x)}">${esc(x.modell)}</a></li>`).join('')}</ul>
<h2>Andre merker</h2>
${merkevalg(m)}
${teaser('Finn størrelsen din i andre merker', 'Si hvilken sko du har i dag og hvordan den passer. Skoop regner om og viser størrelsen din i hvert merke.')}
${bunn}
</main>
</body>
</html>
`;
}

// Merker uten størrelsestabell: rådene merket selv gir, og størrelsene hver modell lages i.
const harModell = (m, modell) => modellerFor(m).find((x) => x.modell === modell);
function bareMerkeside(m) {
  const t = UTEN_TABELL[m], navn = MERKENAVN[m], makker = MERKENAVN[t.makker];
  const tittel = `${navn} størrelsesguide for løpesko`;
  const beskrivelse = `Er løpeskoene fra ${navn} store eller små? Se rådene ${navn} selv gir for hver modell, og hvilke størrelser skoene lages i.`;
  return `${hode({ tittel, beskrivelse, sti: `${slug(m)}/`, brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Størrelsesguider', `${ADRESSE}/guide/storrelse/`], [navn, `${ADRESSE}/guide/storrelse/${slug(m)}/`]] })}
<main class="inn">
<h1>${esc(navn)} størrelsesguide</h1>
<p class="ingress">Rådet varierer fra modell til modell hos ${esc(navn)}. Finn modellen din, og se hva merket selv anbefaler.</p>

${merkerad(navn)}
<h2>Størrelsene hver modell lages i</h2>
<div class="rull"><table class="tabell tett"><tr><th>Modell</th><th>EU-størrelser</th></tr>${modellerFor(m).map((x) => `<tr><td style="font:600 16px Sora,sans-serif"><a href="/guide/storrelse/${modellsti(x)}">${esc(x.modell)}</a></td><td>${esc(t.storrelser[x.modell])}</td></tr>`).join('')}</table></div>
<p>Flere av modellene finnes også hos søstermerket <a href="/guide/storrelse/${slug(t.makker)}/">${esc(makker)}</a>, i andre størrelser og med egne råd.</p>
<p class="kildelinje">${esc(navn)} har ikke noen størrelsestabell på nettsiden sin. Derfor regner vi ikke om fra andre merker. <a href="${esc(t.kildeUrl)}" rel="nofollow noopener">Kilde: ${esc(vert(t.kildeUrl))}</a></p>

<h2>Tre råd før du bestiller</h2>
<ul>
  <li>Følg rådet for akkurat din modell. Det gjelder ikke automatisk for neste utgave.</li>
  <li>Klemmer skoen på sidene, trenger du bredere passform, ikke større størrelse. Se <a href="/guide/bred-fot/">Løpesko for bred fot</a>.</li>
  <li>Prøv skoene inne først, så kan de returneres. Se <a href="/guide/passform/">Slik skal en løpesko sitte</a>.</li>
</ul>

<h2>Andre merker</h2>
${merkevalg(m)}
${teaser('Finn størrelsen din i andre merker', 'Si hvilken sko du har i dag og hvordan den passer. Skoop regner om og viser størrelsen din i hvert merke.')}
${bunn}
</main>
</body>
</html>
`;
}
// Størrelsesdelen på modellsiden for de samme merkene.
function bareStorrelser(r, m) {
  const t = UTEN_TABELL[m], navn = MERKENAVN[m], makker = MERKENAVN[t.makker], soster = harModell(t.makker, r.modell);
  return `<h2>Hvilke størrelser lages ${esc(r.modell)} i?</h2>
<p>${esc(navn)} lager ${esc(r.modell)} i EU-størrelse <b>${esc(t.storrelser[r.modell])}</b>.${soster ? ` Trenger du en annen størrelse, finnes <a href="/guide/storrelse/${modellsti(soster)}">${esc(makker)} ${esc(r.modell)}</a> i ${esc(UTEN_TABELL[t.makker].storrelser[r.modell])}.` : ''}</p>
<p class="kildelinje">${esc(navn)} har ikke noen størrelsestabell på nettsiden sin. Derfor regner vi ikke om fra andre merker. <a href="${esc(r.kilde)}" rel="nofollow noopener">Kilde: ${esc(vert(r.kilde))}</a></p>`;
}

function merkeside(m) {
  if (UTEN_TABELL[m]) return bareMerkeside(m);
  if (EGNE_TABELLER[m]) return egenMerkeside(m);
  const t = FOTLENGDE[m], navn = MERKENAVN[m], herre = rader(t.mm);
  const dame = t.dame ? rader(t.dame) : null;
  const likDame = !t.bareHerre && !dame;
  // Tre størrelser merket faktisk lager, nærmest 40, 42 og 44.
  const prover = [...new Set([40, 42, 44].map((mal) => herre.reduce((b, x) => (Math.abs(x[0] - mal) < Math.abs(b[0] - mal) ? x : b))[0]))];
  const andre = MERKER_MED_TABELL.filter((x) => x !== m);
  const sammenlign = andre.map((x) => [x, prover.map((eu) => storrelseIMerke({ merke: m, str: eu, passform: 'passe' }, x, { kjonn: 'herre' }))]);
  const ca = (r) => (r ? `${r.anslag ? 'ca. ' : ''}${visEu(r.eu)}` : 'mangler');
  const tabell = (liste) => `<div class="rull"><table class="tabell"><tr><th>EU-størrelse</th><th>${t.anslag ? 'Laget for fot, ca.' : 'Laget for fot'}</th></tr>${liste.map(([eu, mm]) => `<tr><td>${esc(visEu(eu))}</td><td>${cm(mm)} cm</td></tr>`).join('')}</table></div>`;
  const tittel = `${navn} størrelsesguide for løpesko`;
  const beskrivelse = `Hvilken størrelse skal du ha i ${navn}? Se hvilken fotlengde hver ${navn}-størrelse er laget for, og hva størrelsen din tilsvarer i ${andre.length} andre merker.`;
  return `${hode({ tittel, beskrivelse, sti: `${slug(m)}/`, brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Størrelsesguider', `${ADRESSE}/guide/storrelse/`], [navn, `${ADRESSE}/guide/storrelse/${slug(m)}/`]] })}
<main class="inn">
<h1>${esc(navn)} størrelsesguide</h1>
<p class="ingress">Her ser du hvilken fot hver ${esc(navn)}-størrelse er laget for, og hva størrelsen din tilsvarer i andre merker.</p>
<a class="teaser skjul-innebygd" href="/"><span><b>Har du en sko som passer?</b> Si hvilken, så regner vi ut størrelsen din i ${esc(navn)}.</span><i>→</i></a>

<h2>${esc(genitiv(navn))} størrelser og fotlengde${t.bareHerre ? ', herre' : ''}</h2>
${t.anslag
    ? t.anslagTekst ? `<p>${esc(t.anslagTekst)}</p>` : `<p>${esc(navn)} oppgir ikke selv hvilken fotlengde hver størrelse er laget for. Tallene under er <b>vårt anslag</b>, regnet fra ${esc(genitiv(navn))} egne amerikanske størrelser. De kan avvike med en halv størrelse.</p>`
    : `<p>${esc(navn)} oppgir selv hvilken fotlengde hver størrelse er laget for. Mål foten din, og velg størrelsen som ligger nærmest.</p>`}
${t.raad ? `<p><b>${esc(t.raad.tekst)}</b> Har du allerede en løpesko som passer, bruker du heller tabellen lenger ned. <a href="${esc(t.raad.kilde)}" rel="nofollow noopener">Kilde: ${esc(vert(t.raad.kilde))}</a></p>\n` : ''}${tabell(herre)}
<p class="kildelinje">Kilde: ${esc(t.kilde)}. <a href="/guide/mal-foten/">Slik måler du foten</a>.</p>
${dame ? `<h2>Dame</h2>\n<p>Damemodellene har egen tabell hos ${esc(navn)}:</p>\n${tabell(dame)}` : ''}
${likDame ? `<p>Tabellen gjelder både herre og dame. ${esc(navn)} bruker samme EU-størrelser og fotlengder for begge.</p>` : ''}
${t.bareHerre ? `<p>Vi har foreløpig bare herretabellen til ${esc(navn)}. Damestørrelsene legger vi inn når vi har dem fra merket selv.</p>` : ''}

${merkerad(navn)}${m === 'altra' ? altraformer() : ''}
<h2>${esc(navn)} mot andre merker</h2>
<p>Passer ${esc(navn)} i størrelsen øverst, er dette størrelsen som ligger nærmest i de andre merkene.${sammenlign.some(([, r]) => r.some((x) => x?.anslag)) ? ' «ca.» betyr at tallet er et anslag.' : ''}</p>
<div class="rull"><table class="tabell"><tr><th>${esc(navn)}</th>${prover.map((eu) => `<th>${esc(visEu(eu))}</th>`).join('')}</tr>
${sammenlign.map(([x, r]) => `<tr><td style="font:600 16px Sora,sans-serif">${parFor(m, x) ? `<a href="/guide/omregning/${parsti(parFor(m, x))}">${esc(MERKENAVN[x])}</a>` : esc(MERKENAVN[x])}</td>${r.map((y) => `<td>${esc(ca(y))}</td>`).join('')}</tr>`).join('\n')}</table></div>
<p>Tabellen forutsetter at skoen din passer akkurat. Er den litt for liten eller litt for stor, regner <a href="/">størrelsesverktøyet</a> med det.</p>

<h2>Tre råd før du bestiller</h2>
<ul>
  <li>Gå ut fra en løpesko du allerede har og vet passer. Det treffer bedre enn å måle foten alene.</li>
  <li>Klemmer skoen på sidene, trenger du bredere passform, ikke større størrelse. Se <a href="/guide/bred-fot/">Løpesko for bred fot</a>.</li>
  <li>To modeller i samme merke og størrelse kan sitte ulikt. Prøv skoene inne først, så kan de returneres.</li>
</ul>

${modellerFor(m).length ? `<h2>Størrelse og passform per modell</h2>\n<p>Velg modellen din og se hva ${esc(navn)} selv sier om størrelsen.</p>\n<ul class="modelliste">${modellerFor(m).map((x) => `<li><a href="/guide/storrelse/${modellsti(x)}">${esc(x.modell)}</a></li>`).join('')}</ul>` : ''}
<h2>Andre merker</h2>
${merkevalg(m)}
${teaser(`Finn størrelsen din i ${esc(navn)}`, 'Si hvilken sko du har i dag og hvordan den passer. Skoop regner om og viser størrelsen din i hvert merke.')}
${bunn}
</main>
</body>
</html>
`;
}

// ---- Én side per modell: merkets eget størrelsesråd, hva skoen er laget for, og størrelsen din i akkurat denne modellen. ----
const mslug = (t) => t.toLowerCase().replace(/[æåä]/g, 'a').replace(/ø/g, 'o').replace(/é/g, 'e').replace(/í/g, 'i').replace(/(\d)\+/g, '$1-pluss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const nokkel = (merke) => merke.toLowerCase();
const MODELLER = MODELLKATALOG.filter((r) => GUIDER.includes(nokkel(r.merke)));
const modellerFor = (m) => MODELLER.filter((r) => nokkel(r.merke) === m).sort((a, b) => a.modell.localeCompare(b.modell, 'nb', { numeric: true }));
const modellsti = (r) => `${slug(nokkel(r.merke))}/${mslug(r.modell)}/`;
const STOTTE = { noytral: 'Nøytral (uten pronasjonsstøtte)', stabil: 'Stabil (støtte mot overpronasjon)' };
const etikett = (liste, v) => liste.find(([k]) => k === v)?.[1] ?? v;
const vert = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'merkets side'; } };

// Vekt, dropp, sålehøyde og plate. Vises bare når merket selv oppgir tallene for nøyaktig denne modellen.
const FELT = ['vekt', 'str', 'dropp', 'hael', 'forfot', 'plate'];
function spesifikasjoner(r) {
  const alle = SPESIFIKASJONER.filter((x) => x.merke === r.merke && x.modell === r.modell);
  const felles = alle.find((x) => !x.kjonn);
  // Kjønnede tall går foran. Mangler et felt der, brukes tallet fra siden som gjelder begge.
  const kolonner = ['herre', 'dame'].map((k) => {
    const x = alle.find((y) => y.kjonn === k);
    if (!x || !felles) return x;
    const y = { ...x };
    if (y.vekt === null) { y.vekt = felles.vekt; y.str = felles.str; }
    for (const f of ['dropp', 'hael', 'forfot']) y[f] ??= felles[f];
    return y;
  }).filter(Boolean);
  if (!kolonner.length) return felles ? [felles] : [];
  const like = kolonner.length === 2 && FELT.every((f) => kolonner[0][f] === kolonner[1][f]);
  return like ? [{ ...kolonner[0], kjonn: null }] : kolonner;
}
const tallNo = (n) => n.toLocaleString('nb-NO', { maximumFractionDigits: 1 });
const storForbokstav = (s) => `${s[0].toUpperCase()}${s.slice(1)}`;
const vekttekst = (x) => `${tallNo(x.vekt)} g${x.str ? ` (${x.str})` : ''}`;

// Over 40 mm under hælen er for tykt for gateløp etter forbundets regler. Knappen åpnes med trykk, og med mus når man holder over.
const tykkSaale = (r) => spesifikasjoner(r).some((x) => x.hael > 40);
const SAALEVARSEL = `<span class="info"><button type="button" popovertarget="saaleinfo" aria-label="Såle over 40 mm: hva betyr det?">!</button></span>`;
const SAALEINFO = `<style>
.info button { width: 26px; height: 26px; min-height: 0; padding: 0; margin: 0 0 0 4px; border: 0; border-radius: 0; background: var(--bane); color: #fff; font: 700 17px/26px Sora, sans-serif; text-align: center; cursor: pointer; position: relative; vertical-align: 1px; }
.info button::after { content: ""; position: absolute; inset: -10px; }
.infoboks { position: fixed; inset: auto; margin: 0; width: min(320px, calc(100vw - 24px)); box-sizing: border-box; padding: 14px 16px; border: 1px solid var(--linje); border-radius: 0; background: var(--kort); color: var(--ink); font-size: 16px; line-height: 1.45; }
.infoboks p { margin: 6px 0; font-size: 16px; }
</style>
<div id="saaleinfo" class="infoboks" popover><b>Sålen er over 40 mm</b><p>Grensen i gateløp er 40 mm. På bane, ute og inne, er den 20 mm.</p><p>I fjelløp, motbakkeløp og terrengultra er det ingen grense. Skal du konkurrere, sjekk reglene for løpet og klassen din.</p><a href="/guide/finn-lopesko/#saalegrense">Les mer om reglene</a></div>
<script>
(() => { const b = document.querySelector('.info button'), i = document.getElementById('saaleinfo'); let t, mus = false;
if (!i.showPopover) { i.hidden = true; b.onclick = () => { i.hidden = !i.hidden; }; return; }
const plasser = () => { const r = b.getBoundingClientRect(); i.style.left = Math.max(12, Math.min(r.left - 20, innerWidth - i.offsetWidth - 12)) + 'px'; const ned = r.bottom + 8; i.style.top = (ned + i.offsetHeight > innerHeight ? Math.max(12, r.top - i.offsetHeight - 8) : ned) + 'px'; };
i.addEventListener('toggle', (e) => { if (e.newState === 'open') plasser(); else mus = false; });
const over = () => { clearTimeout(t); if (!i.matches(':popover-open')) { mus = true; i.showPopover(); plasser(); } };
const ut = () => { t = setTimeout(() => { if (mus) i.hidePopover(); }, 250); };
for (const x of [b, i]) { x.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && (x === b ? over() : clearTimeout(t))); x.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && ut()); }
b.addEventListener('click', (e) => { if (mus) { e.preventDefault(); mus = false; } });
addEventListener('scroll', () => i.matches(':popover-open') && i.hidePopover(), { passive: true }); })();
</script>`;

function spesseksjon(r, navn) {
  const k = spesifikasjoner(r);
  if (!k.length) return '';
  const linjer = [
    ['Vekt per sko', (x) => (x.vekt === null ? null : vekttekst(x))],
    ['Dropp', (x) => (x.dropp === null ? null : `${tallNo(x.dropp)} mm${x.utregnet ? '*' : ''}`)],
    ['Såle under hælen', (x) => (x.hael === null ? null : `${tallNo(x.hael)} mm`)],
    ['Såle under forfoten', (x) => (x.forfot === null ? null : `${tallNo(x.forfot)} mm`)],
    ['Plate i sålen', (x) => x.plate || null],
    ...(k[0].ekstra || []).map(([l, v]) => [l, () => v]),
  ].map(([l, f]) => [l, k.map(f)]).filter(([, v]) => v.some(Boolean));
  const noter = [
    linjer.some(([l]) => l === 'Dropp') ? 'Dropp er hvor mye høyere hælen ligger enn forfoten.' : '',
    k.some((x) => x.utregnet) ? `* Regnet ut som hæl minus forfot, fordi ${navn} ikke oppgir droppen selv.` : '',
    k.some((x) => x.vekt !== null && !x.str && !/uten størrelse/.test(x.merknad)) ? (['Hoka', 'New Balance', 'Asics', 'Adidas'].includes(r.merke) ? 'Der størrelsen mangler, har vi ikke lest hvilken størrelse vekten gjelder.' : `${navn} oppgir ikke hvilken størrelse vekten gjelder.`) : '',
    k.find((x) => x.merknad)?.merknad || '',
    linjer.some(([, v]) => v.some((y) => !y)) ? `Strek betyr at vi ikke har et sikkert tall fra ${navn}.` : '',
  ].filter(Boolean);
  const kilder = [...new Map(k.map((x) => [x.kilde, x])).values()];
  const har = (l) => linjer.some(([x]) => x === l), n = r.modell;
  const sporsmal = har('Vekt per sko') ? (har('Dropp') ? `Hva veier ${n}, og hvor mye dropp har den?` : `Hva veier ${n}?`) : har('Dropp') ? `Hvor mye dropp har ${n}?` : `Fakta om ${n}`;
  return `<h2>${esc(sporsmal)}</h2>
<div class="rull"><table class="tabell tett spes">${k.length > 1 || k[0].kjonn ? `<tr><th></th>${k.map((x) => `<th>${storForbokstav(x.kjonn)}</th>`).join('')}</tr>` : ''}
${linjer.map(([l, v]) => `<tr><th scope="row">${l}${l === 'Såle under hælen' && tykkSaale(r) ? ` ${SAALEVARSEL}` : ''}</th>${(l === 'Plate i sålen' && v.length === 2 && v[0] === v[1] ? [v[0]] : v).map((y, _, w) => `<td${w.length < v.length ? ' colspan="2"' : ''}>${esc(y || '–').replace(/ \((.+)\)$/, '<small>$1</small>')}</td>`).join('')}</tr>`).join('\n')}</table></div>
<p class="kildelinje">${esc(noter.join(' '))} ${kilder.map((x) => `<a href="${esc(x.kilde)}" rel="nofollow noopener">Kilde${kilder.length > 1 ? ` ${x.kjonn}` : ''}: ${esc(vert(x.kilde))}</a>`).join('. ')}</p>${tykkSaale(r) ? `\n${SAALEINFO}` : ''}`;
}

// Hvilke bredder modellen finnes i. Mangler modellen her, sier vi ingenting, for da vet vi det ikke.
const BREDDENAVN = { smal: 'Smal', normal: 'Vanlig', bred: 'Bred', ekstra: 'Ekstra bred' };
const breddeinfo = (r) => BREDDER.filter((x) => x.merke === r.merke && x.modell === r.modell).sort((a, b) => (b.kjonn || '').localeCompare(a.kjonn || ''));
function breddeseksjon(r, navn) {
  const k = breddeinfo(r);
  if (!k.length) return '';
  const bred = k.some((x) => 'bred' in x.bredder || 'ekstra' in x.bredder);
  const linjer = Object.keys(BREDDENAVN).filter((b) => k.some((x) => b in x.bredder));
  const strek = linjer.some((b) => k.some((x) => !(b in x.bredder)));
  const kilder = [...new Map(k.map((x) => [x.kilde, x])).values()];
  return `<h2>Finnes ${esc(r.modell)} i ${bred ? 'bred' : 'smal'} utgave?</h2>
<p><b>Ja${k.length === 1 && k[0].kjonn ? `, til ${k[0].kjonn}` : ''}.</b> ${esc(navn)} lager den i disse breddene:</p>
<div class="rull"><table class="tabell tett spes">${k[0].kjonn ? `<tr><th></th>${k.map((x) => `<th>${storForbokstav(x.kjonn)}</th>`).join('')}</tr>` : ''}
${linjer.map((b) => `<tr><th scope="row">${BREDDENAVN[b]}</th>${k.map((x) => `<td>${b in x.bredder ? `Ja${x.bredder[b] ? `<small>${esc(x.bredder[b])}</small>` : ''}` : '–'}</td>`).join('')}</tr>`).join('\n')}</table></div>
<p class="kildelinje">${strek ? 'Strek betyr at vi ikke fant bredden på siden. ' : ''}Norske butikker kan ha færre bredder enn merket selv. <a href="/guide/bred-fot/">Hva betyr breddene?</a> ${kilder.map((x) => `<a href="${esc(x.kilde)}" rel="nofollow noopener">Kilde${kilder.length > 1 ? ` ${x.kjonn}` : ''}: ${esc(vert(x.kilde))}</a>`).join('. ')}</p>

`;
}

// Listen over modeller i bred eller smal utgave, satt inn mellom merkelappene i de to håndskrevne guidene.
function breddeliste(typer) {
  const altra = typer.includes('bred') ? Object.entries(ALTRA_FORM.modeller).filter(([, x]) => x.bred).flatMap(([modell, x]) => x.bred.map((kjonn) => ({ merke: 'Altra', modell, kjonn, bredder: { bred: '' } }))) : [];
  const treff = [...BREDDER, ...altra].filter((x) => typer.some((t) => t in x.bredder) && MODELLER.some((r) => r.merke === x.merke && r.modell === x.modell));
  const merker = [...new Set(treff.map((x) => x.merke))].sort((a, b) => a.localeCompare(b, 'nb'));
  return merker.map((m) => {
    const modeller = [...new Set(treff.filter((x) => x.merke === m).map((x) => x.modell))].sort((a, b) => a.localeCompare(b, 'nb', { numeric: true }));
    return `<details class="valg"><summary>${esc(MERKENAVN[nokkel(m)])}<small>${modeller.length}</small></summary><ul>${modeller.map((modell) => {
      const k = treff.filter((x) => x.merke === m && x.modell === modell);
      const om = [k.length === 1 && k[0].kjonn ? `bare funnet til ${k[0].kjonn}` : '', typer.includes('bred') && k.some((x) => 'ekstra' in x.bredder) ? (k.some((x) => 'bred' in x.bredder) ? 'også ekstra bred' : 'ekstra bred') : ''].filter(Boolean).join(', ');
      return `<li><a href="/guide/storrelse/${modellsti({ merke: m, modell })}">${esc(modell)}</a>${om ? ` (${om})` : ''}</li>`;
    }).join('')}</ul></details>`;
  }).join('\n');
}
async function settInnBreddeliste(sti, typer) {
  const fil = new URL(sti, ROT), html = await readFile(fil, 'utf8');
  const ny = html.replace(/(<!-- breddeliste -->)[\s\S]*?(<!-- \/breddeliste -->)/, (_, a, b) => `${a}\n${breddeliste(typer)}\n${b}`);
  if (!ny.includes('<!-- breddeliste -->')) throw new Error(`Mangler merkelapp for breddeliste i ${sti}`);
  await writeFile(fil, ny);
}

// Ny mal for modellsidene: svaret og omregneren øverst, fakta ved siden av, tabellene kan åpnes. Vises på én sko først.
const NY_MAL = new Set(['adidas/adizero-evo-sl/']);
const NY_STIL = `<style>
main.modell > :not(h1:first-child, .ingress) { max-width: 1160px; }
.mgrid > div:first-child > h2:first-child { margin-top: 0; }
.msvar { font-size: 20px; line-height: 1.4; margin: 0 0 6px; }
main.modell .kalk { margin: 28px 0 12px; padding: 22px 20px; }
.kalk h2:first-child { margin: 0 0 6px; }
main.modell .kalk output { margin-top: 18px; } main.modell .kalk output b { display: block; font-size: 38px; letter-spacing: -.04em; line-height: 1.2; }
.mfakta .merkelapper { margin: 0 0 12px; } .mfakta .merkelapper li { margin: 0; } .mnyere { margin: 28px 0 16px; } main.modell .spes { width: 100%; max-width: none; } main.modell .tabell { max-width: none; }
.mapne { border-top: 1px solid var(--linje); } .mapne:last-of-type { border-bottom: 1px solid var(--linje); }
.mapne summary { display: flex; justify-content: space-between; align-items: center; min-height: 58px; font-weight: 600; cursor: pointer; list-style: none; } .mapne summary::-webkit-details-marker { display: none; }
.mapne summary::after { content: "+"; font: 500 26px/1 Sora, sans-serif; } .mapne[open] summary::after { content: "\\2212"; }
.mtekst { max-width: 760px; }
@media (min-width: 900px) { .mgrid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 0 64px; align-items: start; } .mfakta h2:first-child { margin-top: 0; } .mapne .modelliste { columns: 4; } }
</style>`;

function modellside(r) {
  const m = nokkel(r.merke), navn = MERKENAVN[m], full = `${navn} ${r.modell}`;
  const t = FOTLENGDE[m];
  const e = egenskaperFor(`${r.merke} ${r.modell}`) || {};
  const bar = UTEN_TABELL[m], egen = Boolean(EGNE_TABELLER[m] || bar), skala = skalatekst(m, r.modell);
  const kjonnene = t?.bareHerre ? ['herre'] : ['herre', 'dame'];
  const raad = kjonnene.map((k) => [k, passformFor(`${r.merke} ${r.modell} ${k}`)]);
  const egne = raad.filter(([, p]) => p && !p.generelt);
  const generelle = raad.filter(([, p]) => p?.generelt);
  const like = egne.length === kjonnene.length && egne.every(([, p]) => p.tekst === egne[0][1].tekst);
  const raadblokk = (liste, sammen) => (sammen ? [[null, liste[0][1]]] : liste).map(([k, p]) => `<div class="raad"><p><b>${k ? `${k[0].toUpperCase()}${k.slice(1)}: ` : ''}${esc(p.tekst)}.</b></p><p class="kildelinje">${esc(navn)} skriver: «${esc(p.sitat)}» <a href="${esc(p.kilde)}" rel="nofollow noopener">Kilde: ${esc(vert(p.kilde))}</a></p></div>`).join('\n');
  const andre = MERKER_MED_TABELL.filter((x) => x !== m);
  const prov = { herre: [42, 43, 44], dame: [38, 39, 40] };
  const ca = (x) => (x ? `${x.anslag ? 'ca. ' : ''}${visEu(x.eu)}` : '–');
  const celler = (k, x) => prov[k].map((n) => storrelseIMerke({ merke: x, str: n, passform: 'passe' }, m, { modell: r.modell, kjonn: k }));
  const tabell = (k) => `<div class="rull"><table class="tabell tett"><tr><th>Du bruker</th>${prov[k].map((n) => `<th>${n}</th>`).join('')}</tr>
${andre.filter((x) => celler(k, x).some(Boolean)).map((x) => `<tr><td style="font:600 16px Sora,sans-serif">${esc(MERKENAVN[x])}</td>${celler(k, x).map((y) => `<td>${esc(ca(y))}</td>`).join('')}</tr>`).join('\n')}</table></div>`;
  const justert = kjonnene.filter((k) => avvikFor(null, m, r.modell, k));
  // Noen justeringer i MODELLJUSTERING kommer fra en forhandler, ikke fra merket. Da skal ikke siden si at merket anbefaler det.
  // Damemodellene Hoka har endret, står på Hokas egen størrelsesside selv når produktsiden mangler rådet.
  const fraForhandler = justert.some((k) => avForhandler(m, r.modell, k));
  const hokaDame = m === 'hoka' && !egne.length && modellAvvik(m, r.modell, 'dame') < 0;
  const lapper = [...(e.underlag || []).map((v) => etikett(UNDERLAG, v)), ...(e.bruk || []).map((v) => etikett(BRUK, v)), ...(r.stotte ? [STOTTE[r.stotte]] : [])];
  const tittel = `${full}: størrelse og passform`;
  const svar = egne.length ? `${like ? '' : `${egne[0][0][0].toUpperCase()}${egne[0][0].slice(1)}: `}${egne[0][1].tekst}.` : null;
  const beskrivelse = `${svar ? `${svar} ` : ''}${egen ? `Se hva ${navn} selv sier om størrelse og passform på ${full}, og hva modellen er laget for.` : `Se hvilken størrelse du skal ha i ${full} ut fra skoen du bruker i dag, og hva modellen er laget for.`}`.slice(0, 300);
  const faq = [
    ...(svar ? [[`Er ${full} liten eller stor i størrelsen?`, `${svar} Rådet kommer fra ${genitiv(navn)} egen produktside.`]] : []),
    ...(skala ? [[`Er ${full} smal eller bred?`, `Passformen er ${skala}. 1 er smalest og 5 er bredest.`]] : []),
    ...(lapper.length ? [[`Hva er ${full} laget for?`, `${lapper.join(', ')}.`]] : []),
  ];
  const spes = spesifikasjoner(r);
  const svarPer = (f) => spes.map((x) => [x, f(x)]).filter(([, v]) => v).map(([x, v]) => `${x.kjonn ? `${storForbokstav(x.kjonn)}: ` : ''}${v}`).join('. ');
  const vekter = svarPer((x) => (x.vekt === null ? null : vekttekst(x)));
  const dropper = [...new Set(spes.filter((x) => x.dropp !== null).map((x) => x.dropp))];
  if (vekter) faq.push([`Hva veier ${full}?`, `${vekter}. Vekten er per sko, slik ${navn} oppgir den.`]);
  if (dropper.length === 1) faq.push([`Hvor mye dropp har ${full}?`, `${tallNo(dropper[0])} mm. Dropp er hvor mye høyere hælen ligger enn forfoten.`]);
  const naboer = modellerFor(m).filter((x) => x !== r);
  if (NY_MAL.has(modellsti(r)) && !egen) {
    const fakta = spesseksjon(r, navn).replace(/^<h2>.*<\/h2>\n/, '');
    const nyere = naboer.find((x) => x.modell === `${r.modell} 2`);
    return `${hode({ tittel, beskrivelse, sti: modellsti(r), faq, brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Størrelsesguider', `${ADRESSE}/guide/storrelse/`], [navn, `${ADRESSE}/guide/storrelse/${slug(m)}/`], [r.modell, `${ADRESSE}/guide/storrelse/${modellsti(r)}`]] })}
${NY_STIL}
<main class="inn modell">
<h1>${esc(full)}: størrelse og passform</h1>
<p class="ingress">Velg skoen du har i dag, så regner vi ut hvilken størrelse du bør prøve.</p>

<div class="mgrid">
<div>
<h2>Er ${esc(r.modell)} liten eller stor i størrelsen?</h2>
${raadblokk(egne, like).replaceAll('<div class="raad"><p>', '<p class="msvar">').replaceAll('</p></div>', '</p>')}
${egne.length < kjonnene.length ? `<p class="kildelinje">Rådet gjelder ${esc(egne[0][0])}modellen. For ${esc(kjonnene.find((k) => !egne.some(([x]) => x === k)))} har vi ikke funnet noe eget råd.</p>` : ''}
<form class="kalk" id="kalk" data-merke="${esc(m)}" data-modell="${esc(r.modell)}" onsubmit="return false">
  <h2>Din størrelse i ${esc(r.modell)}</h2>
  <p>Velg en løpesko som passer deg i dag.</p>
  <div class="felt">
    <label>Merke<select id="k-merke"><option value="">Velg merke</option>${andre.map((x) => `<option value="${esc(x)}">${esc(MERKENAVN[x])}</option>`).join('')}<option value="${esc(m)}">${esc(navn)}</option></select></label>
    <label>Dame eller herre<select id="k-kjonn">${kjonnene.map((k) => `<option value="${k}">${k[0].toUpperCase()}${k.slice(1)}</option>`).join('')}</select></label>
    <label class="hel">Modell<select id="k-modell"></select></label>
    <label class="hel">Størrelsen på lappen<select id="k-str"></select></label>
  </div>
  <output id="k-svar" aria-live="polite"></output>
</form>
<script type="module">import { startKalk } from '/src/prisvelger.js'; startKalk();</script>
<p class="kildelinje">Regnet fra merkenes egne størrelsestabeller${justert.length ? `, og justert en halv størrelse fordi ${fraForhandler ? 'en norsk forhandler' : esc(navn)} anbefaler det for denne modellen${justert.length < kjonnene.length ? ` (${esc(justert[0])})` : ''}` : ''}. Forutsetter at skoen du har, passer akkurat. <a href="/">Størrelsesverktøyet</a> regner også med sko som er litt for små eller store.</p>
</div>
<div class="mfakta">
<h2>Kort fortalt</h2>
${lapper.length ? `<ul class="merkelapper" aria-label="Laget for">${lapper.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>\n<p class="kildelinje">Hentet fra ${esc(genitiv(navn))} egen omtale av modellen. <a href="${esc(r.kilde)}" rel="nofollow noopener">Kilde: ${esc(vert(r.kilde))}</a>${r.stotte ? '. <a href="/guide/pronasjon/">Hva betyr nøytral og stabil?</a>' : ''}${r.stotte === 'stabil' ? ' <a href="/guide/stabile-lopesko/">Se alle stabile løpesko</a>' : ''}</p>` : ''}
${fakta}
<p><a href="/guide/sammenlign/?a=${modellsti(r).slice(0, -1)}">Sammenlign ${esc(r.modell)} med en annen sko</a></p>
</div>
</div>

${prisblokk(PRISER, `${r.merke} ${r.modell}`)}${breddeseksjon(r, navn)}<h2>Fra andre merker til ${esc(r.modell)}</h2>
${kjonnene.map((k) => `<details class="mapne"><summary>${k === 'herre' ? 'Herre' : 'Dame'}, størrelse ${prov[k][0]} til ${prov[k].at(-1)}</summary>\n${tabell(k)}</details>`).join('\n')}
<p class="kildelinje">«ca.» betyr at tallet er et anslag, fordi merket ikke oppgir fotlengde selv${fraForhandler ? ', eller fordi justeringen kommer fra en forhandler' : ''}. Strek betyr at vi ikke har en omregning for den størrelsen.</p>

<div class="mtekst">
<h2>Tre råd før du bestiller</h2>
<ul>
  <li>Gå ut fra en løpesko du allerede har og vet passer. Det treffer bedre enn å måle foten alene.</li>
  <li>Klemmer skoen på sidene, trenger du bredere passform, ikke større størrelse. Se <a href="/guide/bred-fot/">Løpesko for bred fot</a>.</li>
  <li>Prøv skoene inne først, så kan de returneres. Se <a href="/guide/passform/">Slik skal en løpesko sitte</a>.</li>
</ul>

${duellerFor(r)}</div>
${nyere ? `<p class="mnyere">Er det <a href="/guide/storrelse/${modellsti(nyere)}">${esc(nyere.modell)}</a> du leter etter?</p>` : ''}
${naboer.length ? `<details class="mapne"><summary>Andre modeller fra ${esc(navn)} (${naboer.length})</summary>\n<ul class="modelliste">${naboer.map((x) => `<li><a href="/guide/storrelse/${modellsti(x)}">${esc(x.modell)}</a></li>`).join('')}</ul></details>` : ''}
${teaser('Finn sko som passer foten din', 'Si hvilken sko du har i dag og hvordan den passer. Skoop regner om og viser størrelsen din i hvert merke.')}
${bunn}
</main>
</body>
</html>
`;
  }
  return `${hode({ tittel, beskrivelse, sti: modellsti(r), faq, brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Størrelsesguider', `${ADRESSE}/guide/storrelse/`], [navn, `${ADRESSE}/guide/storrelse/${slug(m)}/`], [r.modell, `${ADRESSE}/guide/storrelse/${modellsti(r)}`]] })}
<main class="inn">
<h1>${esc(full)}: størrelse og passform</h1>
<p class="ingress">Hvilken størrelse skal du ha i ${esc(full)}? Her er det ${esc(navn)} selv sier om modellen, og ${bar ? 'hvilke størrelser den lages i' : egen ? `${esc(genitiv(navn))} egen størrelsestabell` : 'størrelsen regnet ut fra skoen du bruker i dag'}.</p>

<h2>Er ${esc(r.modell)} liten eller stor i størrelsen?</h2>
${egne.length ? raadblokk(egne, like) : hokaDame ? `<div class="raad"><p><b>Dame: Hoka har endret EU-størrelsene på denne modellen. Bruker du Hoka fra før, anbefaler Hoka en halv størrelse ned. Er du ny hos Hoka, velger du vanlig størrelse.</b></p><p class="kildelinje"><a href="https://www.hoka.com/en/al/sizing-information.html" rel="nofollow noopener">Kilde: Hokas størrelsesside</a></p></div>\n<p class="kildelinje">For herre har vi ikke funnet noe eget råd.</p>` : `<p>${r.treff ? `Vi har ikke funnet noe eget størrelsesråd fra ${esc(navn)} for ${esc(r.modell)}.` : `${esc(navn)} gir ikke noe eget størrelsesråd for ${esc(r.modell)} på produktsiden sin.`}${bar ? ` ${esc(bar.merknad[r.modell] || '')}</p>` : ` Da gjelder ${esc(genitiv(navn))} vanlige størrelsestabell, som ${egen ? 'står lenger ned på siden.' : `du finner i <a href="/guide/storrelse/${slug(m)}/">${esc(navn)} størrelsesguide</a>.`}</p>`}`}
${generelle.length ? raadblokk(generelle, generelle.length === kjonnene.length) : ''}
${egne.length && egne.length < kjonnene.length ? `<p class="kildelinje">Rådet gjelder ${esc(egne[0][0])}modellen. For ${esc(kjonnene.find((k) => !egne.some(([x]) => x === k)))} har vi ikke funnet noe eget råd.</p>` : ''}

${altraform(r)}${skala ? `<h2>Er ${esc(r.modell)} smal eller bred?</h2>\n<p><b>${esc(skala)}.</b> 1 er smalest og 5 er bredest.</p>\n<p class="kildelinje"><a href="${esc(r.kilde)}" rel="nofollow noopener">Kilde: ${esc(vert(r.kilde))}</a></p>\n\n` : ''}${bar ? bareStorrelser(r, m) : egen ? `<h2>${esc(genitiv(navn))} egen størrelsestabell</h2>\n${egne.length ? `<p>Rådet over går foran tabellen.</p>\n` : ''}${egenTabell(m)}\n<p>${esc(ikkeOmregning(navn))}</p>` : `<h2>Din størrelse i ${esc(r.modell)}</h2>
<p>Velg merke, modell og størrelse på en løpesko som passer deg i dag.</p>
<form class="kalk" id="kalk" data-merke="${esc(m)}" data-modell="${esc(r.modell)}" onsubmit="return false">
  <div class="felt">
    <p class="hel gruppe">Skoen du har</p>
    <label>Merke<select id="k-merke"><option value="">Velg merke</option>${andre.map((x) => `<option value="${esc(x)}">${esc(MERKENAVN[x])}</option>`).join('')}<option value="${esc(m)}">${esc(navn)}</option></select></label>
    <label>Dame eller herre<select id="k-kjonn">${kjonnene.map((k) => `<option value="${k}">${k[0].toUpperCase()}${k.slice(1)}</option>`).join('')}</select></label>
    <label class="hel">Modell<select id="k-modell"></select></label>
    <label class="hel">Størrelsen på lappen<select id="k-str"></select></label>
  </div>
  <output id="k-svar" aria-live="polite"></output>
</form>
<script type="module">import { startKalk } from '/src/prisvelger.js'; startKalk();</script>
<p class="kildelinje">Regnet fra merkenes egne størrelsestabeller${justert.length ? `, og justert en halv størrelse fordi ${fraForhandler ? 'en norsk forhandler' : esc(navn)} anbefaler det for denne modellen${justert.length < kjonnene.length ? ` (${esc(justert[0])})` : ''}` : ''}. Forutsetter at skoen du har, passer akkurat. <a href="/">Størrelsesverktøyet</a> regner også med sko som er litt for små eller store.</p>

${kjonnene.map((k) => `<h3>${k === 'herre' ? 'Herre' : 'Dame'}: fra andre merker til ${esc(r.modell)}</h3>\n${tabell(k)}`).join('\n')}
<p class="kildelinje">«ca.» betyr at tallet er et anslag, fordi merket ikke oppgir fotlengde selv${fraForhandler ? ', eller fordi justeringen kommer fra en forhandler' : ''}. Strek betyr at vi ikke har en omregning for den størrelsen.</p>`}

${prisblokk(PRISER, `${r.merke} ${r.modell}`)}${lapper.length ? `<h2>Hva er ${esc(r.modell)} laget for?</h2>
<ul class="merkelapper">${lapper.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
<p class="kildelinje">Hentet fra ${esc(genitiv(navn))} egen omtale av modellen. <a href="${esc(r.kilde)}" rel="nofollow noopener">Kilde: ${esc(vert(r.kilde))}</a>${r.stotte ? '. <a href="/guide/pronasjon/">Hva betyr nøytral og stabil?</a>' : ''}${r.stotte === 'stabil' ? ' <a href="/guide/stabile-lopesko/">Se alle stabile løpesko</a>' : ''}</p>` : ''}

${breddeseksjon(r, navn)}${spesseksjon(r, navn)}
<a class="teaser" href="/guide/sammenlign/?a=${modellsti(r).slice(0, -1)}"><span><b>Usikker på valget?</b> Sammenlign ${esc(r.modell)} med en annen sko.</span><i>→</i></a>

<h2>Tre råd før du bestiller</h2>
<ul>
  <li>Gå ut fra en løpesko du allerede har og vet passer. Det treffer bedre enn å måle foten alene.</li>
  <li>Klemmer skoen på sidene, trenger du bredere passform, ikke større størrelse. Se <a href="/guide/bred-fot/">Løpesko for bred fot</a>.</li>
  <li>Prøv skoene inne først, så kan de returneres. Se <a href="/guide/passform/">Slik skal en løpesko sitte</a>.</li>
</ul>

${duellerFor(r)}${naboer.length ? `<h2>Andre modeller fra ${esc(navn)}</h2>\n<ul class="modelliste">${naboer.map((x) => `<li><a href="/guide/storrelse/${modellsti(x)}">${esc(x.modell)}</a></li>`).join('')}</ul>` : ''}
${teaser('Finn sko som passer foten din', 'Si hvilken sko du har i dag og hvordan den passer. Skoop regner om og viser størrelsen din i hvert merke.')}
${bunn}
</main>
</body>
</html>
`;
}

function oversikt() {
  const tittel = 'Størrelsesguider for løpesko, merke for merke';
  const beskrivelse = `Størrelsesguider for ${GUIDER.length} løpeskomerker. Se hvilken fotlengde hver størrelse er laget for, og hva størrelsen din tilsvarer i andre merker.`;
  return `${hode({ tittel, beskrivelse, sti: '', brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Størrelsesguider', `${ADRESSE}/guide/storrelse/`]] })}
<main class="inn">
<h1>Størrelsesguider</h1>
<p class="ingress">Løpesko fra ulike merker er ikke like store, selv med samme nummer. Velg merket ditt og se hva størrelsen betyr.</p>
<a class="teaser skjul-innebygd" href="/"><span><b>Raskeste vei:</b> si hvilken sko du har, så regner vi ut resten.</span><i>→</i></a>
<div class="kort">
${GUIDER.map((m) => `  <a href="${slug(m)}/"><b>${esc(MERKENAVN[m])} størrelsesguide</b><span>${UTEN_TABELL[m] ? `Rådene ${esc(MERKENAVN[m])} selv gir, og størrelsene hver modell lages i.` : EGNE_TABELLER[m] ? `Rådene ${esc(MERKENAVN[m])} selv gir per modell, og merkets egen tabell.` : `${FOTLENGDE[m].anslag ? 'Anslått fotlengde per størrelse' : 'Offisiell fotlengde per størrelse'}, og størrelsen din i andre merker.`}</span></a>`).join('\n')}
</div>
${teaser('Finn størrelsen din', 'Si hvilken sko du har i dag og hvordan den passer. Skoop regner om og viser størrelsen din i hvert merke.')}
${bunn}
</main>
</body>
</html>
`;
}

// ---- Liste over stabile løpesko: bare modeller der merket selv sier at skoen er stabil. ----
const STABILE = MODELLKATALOG.filter((r) => r.stotte === 'stabil');
const merkenavn = (r) => MERKENAVN[nokkel(r.merke)] ?? r.merke;
const harSide = (r) => GUIDER.includes(nokkel(r.merke));
const modellnavn = (r) => (harSide(r) ? `<a href="/guide/storrelse/${modellsti(r)}">${esc(r.modell)}</a>` : `<a href="${esc(r.kilde)}" rel="nofollow noopener">${esc(r.modell)}</a> <small>hos ${esc(merkenavn(r))}</small>`);
function storrelsesraad(r) {
  const rad = ['herre', 'dame'].map((k) => [k, passformFor(`${r.merke} ${r.modell} ${k}`)]).filter(([, x]) => x && !x.generelt && x.halv !== 0);
  if (!rad.length) return '';
  const kort = (x) => (x.halv > 0 ? 'en halv størrelse opp' : x.halv < 0 ? 'en halv størrelse ned' : null);
  const begge = rad.length === 2 && rad[0][1].tekst === rad[1][1].tekst;
  return (begge ? [rad[0]] : rad).map(([k, x]) => `${begge ? '' : `${k === 'dame' ? 'Dame' : 'Herre'}: `}${kort(x) ? `${merkenavn(r)} anbefaler ${kort(x)}` : x.tekst}.`).join(' ');
}
// Clifton 10 og Arahi 8 for dame: rådet står på Hokas størrelsesside, ikke på produktsiden.
const HOKADAME = 'Hoka har endret EU-størrelsene på denne damemodellen. Bruker du Hoka fra før, anbefaler Hoka en halv størrelse ned fra den du pleier å ha. Er du ny hos Hoka, velger du vanlig størrelse';
const hokaDameraad = (r, k) => (nokkel(r.merke) === 'hoka' && k === 'dame' && modellAvvik('hoka', r.modell, 'dame') < 0 ? HOKADAME : undefined);

// ---- Løpesko som er små eller store i størrelsen: bare det merket selv skriver om modellen. ----
const eneRaad = (r) => ['herre', 'dame'].filter((k) => !r.kjonn || r.kjonn === k).map((k) => [k, passformFor(`${r.merke} ${r.modell} ${k}`)]).filter(([, x]) => x && !x.generelt);
const erLiten = (x) => x.halv > 0 || /liten i størrelsen|litt liten|opp på noen utgaver/.test(x.tekst);
const erStor = (x) => x.halv < 0 || /er (noe|litt) stor/.test(x.tekst);
const unike = [...new Map(MODELLKATALOG.map((r) => [`${nokkel(r.merke)} ${r.modell}`, r])).values()];
const avvikere = (test) => unike.map((r) => [r, eneRaad(r).filter(([, x]) => test(x))]).filter(([, l]) => l.length)
  .sort(([a], [c]) => merkenavn(a).localeCompare(merkenavn(c), 'nb') || a.modell.localeCompare(c.modell, 'nb', { numeric: true }));
const SMA = avvikere(erLiten), STORE = avvikere(erStor);
function avvikliste(liste) {
  return [...new Set(liste.map(([r]) => merkenavn(r)))].map((m) => `<section class="stabil"><h3>${esc(m)}</h3><ul>${liste.filter(([r]) => merkenavn(r) === m).map(([r, l]) => {
    const like = l.length === 2 && l[0][1].tekst === l[1][1].tekst;
    const tekst = (like ? [l[0]] : l).map(([k, x]) => `${like ? 'Herre og dame' : k === 'dame' ? 'Dame' : 'Herre'}: ${x.tekst.replace(/ på denne modellen$/, '')}.`).join(' ');
    return `<li><b>${modellnavn(r)}</b><span>${esc(tekst)}</span></li>`;
  }).join('')}</ul></section>`).join('\n');
}
// ---- Én side per merkepar: «44 i Adidas, hva blir det i Hoka?». Begge veier på samme side, fra samme utregning som forsiden. ----
const PARMERKER = ['nike', 'hoka', 'adidas', 'salomon', 'asics', 'brooks', 'saucony', 'new balance'];
const PAR = PARMERKER.flatMap((a, i) => PARMERKER.slice(i + 1).map((b) => [a, b]));
const parsti = ([a, b]) => `${slug(a)}-og-${slug(b)}/`;
const parFor = (a, b) => PAR.find((x) => x.includes(a) && x.includes(b));
const parnavn = ([a, b]) => `${MERKENAVN[a]} og ${MERKENAVN[b]}`;
const parrader = (a, b, k) => {
  const [fra, til] = k === 'dame' ? [36, 42.1] : [40, 48.1];
  return storrelserFor(a, k).filter((n) => n >= fra && n <= til).map((n) => [n, storrelseIMerke({ merke: a, str: n, passform: 'passe' }, b, { kjonn: k })]);
};
const caEu = (x) => `${x.anslag ? 'ca. ' : ''}${visEu(x.eu)}`;
/** «44 i Adidas blir 43 1/3 i Salomon.» Bruker en vanlig størrelse merket faktisk lager. */
function parsvar(a, b, k) {
  const rader = parrader(a, b, k).filter(([, x]) => x); if (!rader.length) return '';
  const [n, x] = rader.reduce((best, y) => (Math.abs(y[0] - (k === 'dame' ? 39 : 44)) < Math.abs(best[0] - (k === 'dame' ? 39 : 44)) ? y : best));
  return `${visEu(n)} i ${MERKENAVN[a]} blir ${caEu(x)} i ${MERKENAVN[b]}`;
}
const parmodeller = (m) => unike.filter((r) => nokkel(r.merke) === m && harSide(r)).map((r) => [r.modell, `/guide/storrelse/${modellsti(r)}`]).sort((x, y) => x[0].localeCompare(y[0], 'nb', { numeric: true }));
function parside(par) {
  const [a, b] = par, na = MERKENAVN[a], nb = MERKENAVN[b], navn = parnavn(par), KJ = ['herre', 'dame'];
  const svar = KJ.map((k) => [k, parsvar(a, b, k)]).filter(([, t]) => t);
  const tabell = (fra, til, k) => {
    const l = parrader(fra, til, k); if (!l.some(([, x]) => x)) return '';
    return `<details${k === 'herre' && fra === a ? ' open' : ''}><summary>${storForbokstav(k)}: fra ${esc(MERKENAVN[fra])} til ${esc(MERKENAVN[til])}</summary>
<table class="tabell"><tr><th>${esc(MERKENAVN[fra])}</th><th>${esc(MERKENAVN[til])}</th></tr>${l.filter(([, x]) => x).map(([n, x]) => `<tr><td>${visEu(n)}</td><td>${caEu(x)}</td></tr>`).join('')}</table></details>`;
  };
  const utenDame = [a, b].filter((m) => FOTLENGDE[m].bareHerre).map((m) => MERKENAVN[m]);
  const anslag = [a, b].filter((m) => FOTLENGDE[m].anslag).map((m) => MERKENAVN[m]);
  const mine = (l) => l.filter(([x]) => par.includes(nokkel(x.merke)));
  const liten = mine(SMA), stor = mine(STORE);
  const tittel = `${na} og ${nb}: størrelsen din i begge merker`;
  const svartekst = svar.map(([k, t]) => `${storForbokstav(k)}: ${t}.`).join(' ');
  const beskrivelse = `${svartekst} Se tabellen for alle størrelser, begge veier.`;
  const sporsmal = (fra, til) => { const k = parsvar(fra, til, 'herre'); return [`Hvilken størrelse skal jeg ha i ${MERKENAVN[til]} hvis jeg bruker ${MERKENAVN[fra]}?`, `For herre: ${k}, regnet fra merkenes egne størrelsestabeller. Det forutsetter at skoen du har, passer akkurat.`]; };
  const sti = `omregning/${parsti(par)}`;
  const andre = PAR.filter((x) => x !== par && (x.includes(a) || x.includes(b)));
  return `${hode({ tittel, beskrivelse, mappe: 'guide/', sti, faq: [sporsmal(a, b), sporsmal(b, a)], brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Fra merke til merke', `${ADRESSE}/guide/omregning/`], [navn, `${ADRESSE}/guide/${sti}`]] })}
<main class="inn">
<h1>Fra ${esc(na)} til ${esc(nb)}: hvilken størrelse?</h1>
<p class="ingress">${esc(svartekst)}</p>

<h2>Regn ut din størrelse</h2>
<form class="kalk" id="kalk" onsubmit="return false">
  <div class="felt">
    <p class="hel gruppe">Skoen du har</p>
    <label>Merke<select id="k-fra"><option value="${a}">${esc(na)}</option><option value="${b}">${esc(nb)}</option></select></label>
    <label>Dame eller herre<select id="k-kjonn"><option value="herre">Herre</option><option value="dame">Dame</option></select></label>
    <label class="hel">Modell<select id="k-modell"></select></label>
    <label>Størrelsen på lappen<select id="k-str"></select></label>
    <label>Hvordan passer den?<select id="k-pass"><option value="passe">Akkurat</option><option value="liten">Litt liten</option><option value="stor">Litt stor</option></select></label>
    <p class="hel gruppe">Skoen du vil ha</p>
    <label class="hel">Modell fra <span id="k-til">${esc(nb)}</span><select id="k-ny"></select></label>
  </div>
  <output id="k-svar" aria-live="polite"></output>
</form>
<script type="module">
import { storrelseIMerke, ingenSvar, ingenSvarTekst, fraForhandler, modellAvvik, avvikFor, visEu, MERKENAVN } from '/src/passform.js';
import { lesValg } from '/src/prisvelger.js';
import { fyllModell, fyllStr } from '/src/modellvalg.js';
const PAR = ${JSON.stringify(par)}, $ = (id) => document.getElementById(id);
const SIDER = ${JSON.stringify(Object.fromEntries(par.map((m) => [m, Object.fromEntries(parmodeller(m))])))};
const til = () => PAR.find((m) => m !== $('k-fra').value);
function modeller() {
  fyllModell($('k-modell'), $('k-fra').value);
  fyllModell($('k-ny'), til(), '', 'Alle modeller');
  $('k-til').textContent = MERKENAVN[til()];
}
const str = (onsket) => fyllStr($('k-str'), $('k-fra').value, $('k-kjonn').value, onsket);
function regn() {
  const fra = $('k-fra').value, m = til(), modell = $('k-ny').value, kjonn = $('k-kjonn').value;
  const avvik = modell ? avvikFor({ merke: fra }, m, modell, kjonn) : 0;
  const hoka = modell && modellAvvik(m, modell, kjonn) !== avvik;
  const skoen = { merke: fra, modell: $('k-modell').value, str: Number($('k-str').value), passform: $('k-pass').value }, r = storrelseIMerke(skoen, m, { modell, kjonn });
  const ut = $('k-svar'); ut.textContent = '';
  if (!r) { ut.textContent = ingenSvarTekst(ingenSvar(skoen, m, { modell, kjonn }), m, kjonn); return; }
  const b = document.createElement('b'); b.textContent = (r.anslag ? 'ca. ' : '') + visEu(r.eu);
  ut.append('Din størrelse i ' + (MERKENAVN[m] + ' ' + modell).trim() + ': ', b);
  const p = document.createElement('span'); p.style.cssText = 'display:block;margin-top:6px;font-size:16px';
  if (hoka) p.textContent = ${JSON.stringify(HOKADAME)} + '.';
  else if (avvik && fraForhandler(m, modell, kjonn)) p.textContent = 'En norsk forhandler anbefaler en halv størrelse opp på denne modellen. Det er regnet inn.';
  else if (avvik) p.textContent = 'Modellen er ' + (avvik > 0 ? 'liten' : 'stor') + ' i størrelsen. Det er regnet inn.';
  const sti = modell && SIDER[m][modell];
  if (sti) { const a = document.createElement('a'); a.href = sti; a.textContent = 'Se ' + modell; if (p.textContent) p.append(' '); p.append(a); }
  if (p.childNodes.length) ut.append(p);
}
$('k-fra').onchange = () => { modeller(); str($('k-str').value); regn(); };
$('k-kjonn').onchange = () => { str(); regn(); };
$('k-str').onchange = $('k-pass').onchange = $('k-modell').onchange = $('k-ny').onchange = regn;
modeller(); str();
// Har løperen lagt inn en sko fra ett av de to merkene, starter vi med den.
const lagret = lesValg(), min = lagret.minSko, eget = String(min?.merke || '').toLowerCase();
if (lagret.kjonn) { $('k-kjonn').value = lagret.kjonn; str(); }
if (PAR.includes(eget)) { $('k-fra').value = eget; modeller(); fyllModell($('k-modell'), eget, min.modell); str(min.str); if (min.passform) $('k-pass').value = min.passform; }
regn();
</script>

<h2>Alle størrelsene</h2>
<p>Tabellene gjelder merkene generelt. Velg modell i feltet over for et mer presist svar.</p>
${utenDame.length ? `<p>Vi har ikke dametabellen til ${esc(utenDame.join(' og '))}, så her viser vi bare herre.</p>\n` : ''}${KJ.flatMap((k) => [tabell(a, b, k), tabell(b, a, k)]).filter(Boolean).join('\n')}
<p class="kildelinje">Regnet fra merkenes egne størrelsestabeller, og forutsetter at skoen du har, passer akkurat.${anslag.length ? ` «Ca.» betyr at tallet er et anslag, fordi ${esc(anslag.join(' og '))} ikke oppgir tydelig hvilken fotlengde størrelsene er laget for.` : ''} Se tabellene: <a href="/guide/storrelse/${slug(a)}/">${esc(na)}</a> og <a href="/guide/storrelse/${slug(b)}/">${esc(nb)}</a>.</p>

${liten.length || stor.length ? `<h2>Modeller som avviker</h2>
<p>Tabellen gjelder merket generelt. For disse modellene er rådet et annet.</p>
${liten.length ? `<details><summary>Små i størrelsen (${liten.length})</summary>${avvikliste(liten)}</details>` : ''}
${stor.length ? `<details><summary>Store i størrelsen (${stor.length})</summary>${avvikliste(stor)}</details>` : ''}
` : ''}
<h2>Samme lengde, ulik passform</h2>
<p>Omregningen gjelder lengden. Klemmer skoen på sidene, trenger du bredere passform, ikke større størrelse. Se <a href="/guide/bred-fot/">Løpesko for bred fot</a>.</p>

<h2>Andre omregninger</h2>
<ul class="modelliste">${andre.map((x) => `<li><a href="/guide/omregning/${parsti(x)}">${esc(parnavn(x))}</a></li>`).join('')}</ul>
${teaser('Har du flere sko?', 'Legg inn to eller tre sko du kjenner, så blir svaret sikrere.', '/', 'Finn størrelsen din')}
${bunn}
</main>
</body>
</html>
`;
}
function paroversikt() {
  const tittel = 'Løpesko: størrelsen din fra merke til merke';
  const beskrivelse = `Fra Adidas til Hoka, fra Nike til Salomon. Se hvilken størrelse du skal ha når du bytter merke, med ${PAR.length} ferdige omregninger.`;
  return `${hode({ tittel, beskrivelse, mappe: 'guide/', sti: 'omregning/', brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Fra merke til merke', `${ADRESSE}/guide/omregning/`]] })}
<main class="inn">
<h1>Fra merke til merke</h1>
<p class="ingress">Samme nummer er ikke alltid samme lengde. Finn merket du har og merket du vil kjøpe.</p>
<a class="teaser skjul-innebygd" href="/"><span><b>Finner du ikke merket?</b> På forsiden regner vi mellom ${MERKER_MED_TABELL.length} merker.</span><i>→</i></a>
${PARMERKER.map((m) => `<h2>${esc(MERKENAVN[m])}</h2>
<ul class="merkevalg">${PARMERKER.filter((x) => x !== m).map((x) => `<li><a href="/guide/omregning/${parsti(parFor(m, x))}" aria-label="${esc(MERKENAVN[m])} og ${esc(MERKENAVN[x])}">${esc(MERKENAVN[x])}</a></li>`).join('')}</ul>`).join('\n')}
${teaser('Finn størrelsen din', 'Si hvilken sko du har i dag og hvordan den passer. Skoop regner om og viser størrelsen din i hvert merke.', '/', 'Finn størrelsen din')}
${bunn}
</main>
</body>
</html>
`;
}

// Alle løpeskoene butikken fører, også de vi ikke har egen modellside for.
function prisside() {
  const info = (m) => {
    const r = m.egen && MODELLER.find((x) => `${x.merke} ${x.modell}` === m.navn), merke = MERKER_MED_TABELL.find((x) => m.navn.toLowerCase().startsWith(`${x} `)) || '';
    const e = r ? egenskaperFor(m.navn) || {} : {};
    const fakta = r ? [...(e.underlag || []).map((v) => etikett(UNDERLAG, v)), ...(e.bruk || []).map((v) => etikett(BRUK, v)), ...(r.stotte ? [STOTTE[r.stotte]] : [])].join(' · ') : '';
    return { lenke: r ? `/guide/storrelse/${modellsti(r)}` : null, merke, modell: m.navn.slice(merke.length).trim(), fakta };
  };
  const { html, inne } = prisliste(PRISER, info);
  const beskrivelse = `Se pris og størrelser på lager for ${PRISER.modeller.length} løpesko hos ${PRISER.butikk}. Velg din størrelse, og se bare skoene som finnes i den.`;
  return `${hode({ tittel: 'Løpesko på lager i din størrelse, med pris', beskrivelse, mappe: 'guide/', sti: 'priser/', brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Løpesko med pris', `${ADRESSE}/guide/priser/`]] })}
<main class="inn">
<h1>Løpesko på lager i din størrelse</h1>
<p class="ingress">Alle løpesko for voksne vi har funnet hos ${esc(PRISER.butikk)}: ${PRISER.modeller.length} modeller, ${inne} på lager ${norskDato(PRISER.hentet)}.</p>
<p>Start med skoen du har, så ser du hvilke som finnes i din størrelse. Dette er én butikk, så vi vet ikke om prisen er den laveste. Vi legger til flere når avtalene er klare.</p>
<style>${PRISSTIL}
.dinsko { background: light-dark(#1B1E24, #262B35); color: #fff; padding: 22px 20px 24px; margin: 0 0 18px; } .dinsko h2 { margin: 0 0 6px; color: #fff; }
.fire { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 12px; max-width: 560px; margin-top: 14px; } .fire label { display: flex; flex-direction: column; justify-content: flex-end; margin: 0; font-weight: 600; font-size: 16px; line-height: 1.3; color: #fff; } .fire select { display: block; width: 100%; height: 54px; margin-top: 5px; font: 700 18px Sora, sans-serif; color: #17181A !important; background-color: #fff !important; border-color: #fff !important; border-radius: 0; } .fire option { color: #17181A; background: #fff; }
#prisliste { display: flex; flex-direction: column; } #v-svar { font-size: 18px; }
.prissko { border-top: 3px solid var(--ink); padding: 18px 0 20px; } .prissko[hidden] { display: none; } .skonavn { margin: 0; font-size: 23px; } .fakta, .ikkestr { margin: 4px 0 8px; color: var(--soft); font-size: 15.5px; } .ikkestr[hidden] { display: none; }
.etter { margin: 4px 0 8px; font-size: 16px; } .etter[hidden], .passknapp[hidden] { display: none; } .passknapp { font: inherit; border: 0; cursor: pointer; display: inline-flex; align-items: center; min-height: 50px; padding: 0 20px; margin: 6px 0 10px; background: #1C44A8; color: #fff !important; font-weight: 750; text-decoration: none; }
.prissko summary { min-height: 48px; display: flex; align-items: center; justify-content: space-between; gap: 12px; cursor: pointer; font-weight: 650; border-bottom: 1px solid var(--linje); } .sjekkforst { font: inherit; font-weight: 750; text-align: left; border: 0; cursor: pointer; width: 100%; min-height: 54px; padding: 8px 18px; margin: 14px 0 0; background: #1C44A8; color: #fff; } .sjekkforst[hidden] { display: none; } .prissko summary::-webkit-details-marker { display: none; } .prissko summary span { margin-left: auto; } .prissko summary::after { content: ''; width: 9px; height: 9px; border: solid var(--ink); border-width: 0 2.5px 2.5px 0; transform: rotate(45deg) translate(-2px, -2px); } .prissko details[open] summary::after { transform: rotate(-135deg) translate(-2px, -2px); } .prissko .kjrad:last-child { border-bottom: 0; }
.tekstknapp { font: inherit; font-weight: 650; background: none; border: 0; padding: 0; min-height: 44px; color: var(--ink); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }</style>
${html}
${butikkrad}
${bunn}
</main>
</body>
</html>
`;
}
function smaside() {
  const merker = [...new Set(SMA.map(([r]) => merkenavn(r)))], teller = (m) => SMA.filter(([r]) => merkenavn(r) === m).length;
  const topp = [...merker].sort((a, c) => teller(c) - teller(a)).slice(0, 3);
  const beskrivelse = `${SMA.length} løpesko fra ${merker.length} merker som er små i størrelsen, ifølge merkene selv. Se hvor du bør gå opp en halv, og hvilke sko som er store.`;
  const faq = [
    ['Hvilke løpesko er små i størrelsen?', `${merker.map((m) => `${m}: ${SMA.filter(([r]) => merkenavn(r) === m).map(([r]) => r.modell).join(', ')}`).join('. ')}.`],
    ['Hvilke løpesko er store i størrelsen?', `${STORE.map(([r]) => `${merkenavn(r)} ${r.modell}`).join(', ')}.`],
  ];
  return `${hode({ tittel: 'Løpesko som er små i størrelsen: her bør du gå opp', beskrivelse, mappe: 'guide/', sti: 'sma-i-storrelsen/', faq, brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Løpesko som er små i størrelsen', `${ADRESSE}/guide/sma-i-storrelsen/`]] })}
<main class="inn">
<h1>Løpesko som er små i størrelsen</h1>
<p class="ingress">${SMA.length} modeller der merket selv sier at skoen er liten, eller at du bør gå opp en halv. Og ${STORE.length} der du bør gå motsatt vei.</p>

<h2>Flest hos ${esc(topp[0])}, ${esc(topp[1])} og ${esc(topp[2])}</h2>
<p>${topp.map((m) => `${esc(m)} har ${teller(m)}`).join(', ').replace(/, ([^,]*)$/, ' og $1')} av modellene på listen. Det betyr ikke at alt fra merket er lite. Rådet kan være ulikt fra modell til modell, og fra herre til dame.</p>
<p>Bruker du <a href="/">størrelseshjelpen vår</a>, og velger modellen du har, er en anbefalt halv størrelse allerede regnet med. Da skal du ikke legge den til selv.</p>

<h2>Små i størrelsen</h2>
${avvikliste(SMA)}

<h2>Store i størrelsen</h2>
${avvikliste(STORE)}
<p class="kildelinje">Alt er hentet fra merkenes egne produktsider. Trykk på modellen for å se hva merket skriver, med lenke til kilden. Står det bare herre eller dame, har vi ikke funnet samme råd for den andre. Mangler en modell, betyr det ikke at den er normal i størrelsen, bare at vi ikke har funnet noe råd.</p>

<h2>Trang er ikke det samme som liten</h2>
<p>Stopper tærne mot fronten, er skoen for kort. Da hjelper det å gå opp. Klemmer den på sidene, trenger du mer bredde, og en større størrelse gir deg nesten bare lengde. Se <a href="/guide/bred-fot/">Løpesko for bred fot</a>.</p>
${teaser('Hva er din størrelse?', 'Si hvilken sko du har i dag, så regner vi ut størrelsen din i de andre merkene.', '/guide/finn-lopesko/', 'Se alle løpesko')}
${bunn}
</main>
</body>
</html>
`;
}
function stabilside() {
  const merker = [...new Set(STABILE.map(merkenavn))].sort((a, b) => a.localeCompare(b, 'nb'));
  const av = (navn) => STABILE.filter((r) => merkenavn(r) === navn).sort((a, b) => a.modell.localeCompare(b.modell, 'nb', { numeric: true }));
  const antall = STABILE.length;
  const valg = [
    ['Til daglig trening', (r) => r.bruk.includes('daglig')], ['Til rolige turer', (r) => r.bruk.includes('rolig')],
    ['Til lange turer og maraton', (r) => r.bruk.includes('lang')], ['Til konkurranse', (r) => r.bruk.includes('konk')], ['Til sti', (r) => r.underlag.includes('sti')],
  ].map(([t, f]) => [t, STABILE.filter(f).sort((a, b) => merkenavn(a).localeCompare(merkenavn(b), 'nb') || a.modell.localeCompare(b.modell, 'nb', { numeric: true }))]).filter(([, l]) => l.length);
  const tittel = 'Stabile løpesko: modellene, merke for merke';
  const beskrivelse = `${antall} stabile løpesko fra ${merker.length} merker, samlet på ett sted. For deg som overpronerer og vil ha støtte, med bruk og størrelsesråd for modellene.`;
  const faq = [
    ['Hva er en stabil løpesko?', 'En stabil løpesko har støtte som hjelper foten når den ruller for mye innover, det som kalles overpronasjon. En nøytral sko har ikke slik støtte.'],
    ['Hvilke stabile løpesko finnes?', `${merker.map((m) => `${m}: ${av(m).map((r) => r.modell).join(', ')}`).join('. ')}.`],
  ];
  return `${hode({ tittel, beskrivelse, mappe: 'guide/', sti: 'stabile-lopesko/', faq, brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Stabile løpesko', `${ADRESSE}/guide/stabile-lopesko/`]] })}
<main class="inn">
<h1>Stabile løpesko</h1>
<p class="ingress">${antall} modeller fra ${merker.length} merker, samlet på ett sted. For deg som overpronerer og vil ha støtte.</p>

<h2>Er stabil sko noe for deg?</h2>
<p>Ruller foten mye innover når du løper, kalles det overpronasjon. Stabile sko er laget for det steget. Har du nøytralt steg eller supinerer, er en nøytral sko vanligvis riktig. Er du usikker, se <a href="/guide/pronasjon/">hvordan du finner steget ditt</a>.</p>

<h2>Finn etter bruk</h2>
${valg.map(([t, l]) => `<details class="valg"><summary>${t} <small>${l.length}</small></summary><ul>${l.map((r) => `<li>${esc(merkenavn(r))} ${modellnavn(r)}</li>`).join('')}</ul></details>`).join('\n')}
<p class="kildelinje">Bruken er satt ut fra merkenes omtaler og vår egen vurdering. Noen merker sier lite om bruk, så en sko som mangler her, kan likevel passe. Hele listen står under.</p>

<h2>Alle modellene</h2>
${merker.map((m) => `<section class="stabil"><h3>${esc(m)}</h3><ul>${av(m).map((r) => {
    const lapper = [...r.underlag.map((v) => etikett(UNDERLAG, v)), ...r.bruk.map((v) => etikett(BRUK, v))].join(' · '), raad = storrelsesraad(r);
    return `<li><b>${modellnavn(r)}</b>${lapper ? `<span>${esc(lapper)}</span>` : ''}${raad ? `<span class="str">${esc(raad)}</span>` : ''}</li>`;
  }).join('')}</ul></section>`).join('\n')}
<p class="kildelinje">Listen viser modellene der merket selv oppgir at skoen er stabil, eller laget for overpronasjon. Mangler en modell, betyr det bare at vi ikke har funnet det hos merket.</p>

<h2>Tre råd før du bestiller</h2>
<ul>
  <li>Bytter du fra nøytral til stabil sko, ta de første turene korte og rolige.</li>
  <li>Skoen skal kjennes behagelig fra første skritt. Trykker den under fotbuen, prøv en annen modell. Se <a href="/guide/gnagsar/">Hvor gnager det?</a></li>
  <li>Størrelsen varierer mellom merkene. Klikk på modellen for å se størrelsen din.</li>
</ul>
${teaser('Stabile sko i din størrelse', 'Si hvilken sko du har i dag. Velg så «Overpronerer» i filteret, og se størrelsen din i hver modell.', '/sok/', 'Åpne filteret')}
${bunn}
</main>
</body>
</html>
`;
}
const SKJEMASTIL = `.sml label { display: block; font-weight: 600; font-size: 14px; color: var(--soft); margin-top: 6px; }
.sml select { width: 100%; min-height: 48px; margin-top: 3px; border: 1.5px solid var(--linje); border-radius: 0; background: var(--bg); color: var(--ink); font: 600 16px Sora, sans-serif; padding: 0 8px; text-overflow: ellipsis; }
.sml .kj { display: flex; gap: 8px; margin: 0 0 12px; }
.sml button { min-height: 46px; padding: 0 18px; border-radius: 0; border: 1.5px solid var(--linje); background: var(--kort); color: var(--ink); font: 600 16px Sora, sans-serif; cursor: pointer; }
.sml button[aria-pressed=true] { background: light-dark(#E7ECF8, #1E2A44); border: 2px solid light-dark(#1C44A8, #7FA2FF); color: light-dark(#1C44A8, #A9C1FF); }
`;
const SMTSTIL = `.smt { width: 100%; table-layout: fixed; border-collapse: collapse; background: var(--kort); border-radius: 0; margin: 14px 0; font-variant-numeric: tabular-nums; }
.smt th, .smt td { text-align: left; vertical-align: top; padding: 2px 12px 11px; overflow-wrap: break-word; } .smt td { font-weight: 600; font-size: 16px; line-height: 1.4; }
.smt thead th { font: 700 16.4px/1.15 var(--tall); padding: 14px 12px; } .smt thead small { display: block; font: 600 14px Sora, sans-serif; color: var(--soft); }
.smt tbody th { padding: 9px 12px 0; font-weight: 600; font-size: 14px; color: var(--soft); border-top: 1px solid var(--linje); }
.smt .tom { color: var(--soft); font-weight: 500; }
.str { font-size: 17px; } .str b { font: 700 23.4px/1 var(--tall); }
`;
// ---- Sammenligning av to sko. Siden er tom ramme, src/sammenlign.js fyller den fra data.json. ----
const sammenligndata = () => GUIDER.flatMap(modellerFor).map((r) => {
  const m = nokkel(r.merke), e = egenskaperFor(`${r.merke} ${r.modell}`) || {}, spes = spesifikasjoner(r), altra = r.merke === 'Altra' && ALTRA_FORM.modeller[r.modell];
  const per = (k) => {
    const s = spes.find((x) => !x.kjonn || x.kjonn === k) || {}, b = breddeinfo(r).find((x) => !x.kjonn || x.kjonn === k);
    const ut = { raad: passformFor(`${r.merke} ${r.modell} ${k}`)?.tekst ?? hokaDameraad(r, k), bredder: b ? Object.keys(b.bredder) : altra && altra.bred?.includes(k) ? ['normal', 'bred'] : undefined, ...Object.fromEntries(FELT.map((x) => [x, s[x]])), ingenPlate: s.plate === '' || undefined };
    return Object.fromEntries(Object.entries(ut).filter(([, v]) => v !== undefined && v !== null && v !== ''));
  };
  return { id: modellsti(r).slice(0, -1), merke: m, navn: MERKENAVN[m], modell: r.modell, stotte: r.stotte || null, form: skalatekst(m, r.modell) || (altra ? `${altra.form}: ${ALTRA_FORM.tekst[altra.form]}` : null),
    underlag: (e.underlag || []).map((v) => etikett(UNDERLAG, v)), bruk: (e.bruk || []).map((v) => etikett(BRUK, v)), herre: per('herre'), dame: per('dame') };
});
// Faste sider for noen få kjente par, fra data/dueller.js. Google og lesere får svaret uten JavaScript.
const duellsko = (data, id) => { const x = data.find((y) => y.id === id); if (!x) throw new Error(`Ukjent sko i DUELLER: ${id}`); return x; };
const fulltNavn = (s) => `${s.navn} ${s.modell}`;
const duellsti = (d) => `${d.a.replace('/', '-')}-mot-${d.b.replace('/', '-')}/`;
const duelliste = (data, uten) => `<ul>${DUELLER.filter((d) => d !== uten).map((d) => `<li><a href="/guide/sammenlign/${duellsti(d)}">${esc(fulltNavn(duellsko(data, d.a)))} mot ${esc(fulltNavn(duellsko(data, d.b)))}</a></li>`).join('')}</ul>`;
const duellerFor = (r) => {
  const id = modellsti(r).slice(0, -1), l = DUELLER.filter((d) => d.a === id || d.b === id);
  return l.length ? `<h2>${esc(r.modell)} mot andre sko</h2>\n<ul>${l.map((d) => `<li><a href="/guide/sammenlign/${duellsti(d)}">${esc(fulltNavn(duellsko(smldata, d.a)))} mot ${esc(fulltNavn(duellsko(smldata, d.b)))}</a></li>`).join('')}</ul>\n\n` : '';
};
function duellside(data, d) {
  const a = duellsko(data, d.a), b = duellsko(data, d.b), na = fulltNavn(a), nb = fulltNavn(b), KJ = ['herre', 'dame'];
  const [ka, kb] = navnFor([a, b]);
  // Det som er likt for herre og dame sies én gang.
  const kort = KJ.map((k) => kortFortalt(a, b, k)), felles = kort[0].filter((x) => kort[1].includes(x));
  const punkter = [...felles, ...KJ.flatMap((k, i) => kort[i].filter((x) => !felles.includes(x)).map((x) => `${storForbokstav(k)}: ${x}`))];
  const rad = KJ.map((k) => raderFor([a, b], k)), bareEn = ['Støtte', 'Underlag', 'Laget for'];
  const celle = (v) => `<td${v === MANGLER ? ' class="tom"' : ''}>${esc(v)}</td>`;
  const tabell = (r) => `<table class="smt"><thead><tr>${[a, b].map((s) => `<th scope="col"><small>${esc(s.navn)}</small><a href="/guide/storrelse/${s.id}/">${esc(s.modell)}</a></th>`).join('')}</tr></thead><tbody>${r.map(([n, ...v]) => `<tr><th colspan="2" scope="rowgroup">${n}</th></tr><tr>${v.map(celle).join('')}</tr>`).join('')}</tbody></table>`;
  const ulik = KJ.some((k) => a[k].vekt && b[k].vekt && !vektLik(a, b, a[k], b[k]));
  // Hoka har endret EU-størrelsene på noen damemodeller, og rådet er ulikt for nye og gamle kunder. Da viser vi rådet, ikke et tall.
  const endret = [a, b].filter((s) => s.dame.raad === HOKADAME);
  const omregning = KJ.map((k) => {
    if (k === 'dame' && endret.length) return `<h3>Dame</h3>\n<p>${esc(HOKADAME)}. Det gjelder ${esc(endret.map((s) => s.modell).join(' og '))}.</p>`;
    const [fra, til] = k === 'dame' ? [38, 40.7] : [42, 45.4];
    const l = storrelser(a, k).filter((n) => n >= fra && n <= til).map((n) => [n, storrelseI(a, b, n, k)]).filter(([, r]) => r);
    if (!l.length) return `<h3>${storForbokstav(k)}</h3>\n<p>Vi har ikke ${k === 'dame' ? 'dametabell' : 'tabell'} for begge merkene, så her regner vi ikke om.</p>`;
    return `<h3>${storForbokstav(k)}</h3>\n<table class="tabell"><tr><th>${esc(ka)}</th><th>${esc(kb)}</th></tr>${l.map(([n, r]) => `<tr><td>${visEu(n)}</td><td>${r.anslag ? 'ca. ' : ''}${visEu(r.eu)}</td></tr>`).join('')}</table>`;
  });
  const anslag = omregning.some((x) => x.includes('ca. '));
  const tittel = `${na} eller ${nb}?`;
  const beskrivelse = `${d.ingress} Se størrelse, bredde, vekt og dropp side om side.`;
  const faq = [[`Hva er forskjellen på ${na} og ${nb}?`, punkter.join(' ')], [`Når bør du velge ${na}?`, d.velgA], [`Når bør du velge ${nb}?`, d.velgB]];
  const sti = `sammenlign/${duellsti(d)}`;
  return `${hode({ tittel, beskrivelse, mappe: 'guide/', sti, faq, brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Sammenlign løpesko', `${ADRESSE}/guide/sammenlign/`], [`${ka} mot ${kb}`, `${ADRESSE}/guide/${sti}`]] })}
<style>
${SMTSTIL}</style>
<main class="inn">
<h1>${[na, nb].map((x) => esc(x).replace(/ (\d+)$/, '&nbsp;$1')).join(' eller ')}?</h1>
<p class="ingress">${esc(d.ingress)}</p>

<h2>Hvilken skal du velge?</h2>
<p><b>Velg ${esc(ka)} hvis:</b> ${esc(d.velgA)}</p>
<p><b>Velg ${esc(kb)} hvis:</b> ${esc(d.velgB)}</p>

<h2>Forskjellene</h2>
<ul>${punkter.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>

<h2>Hvilken størrelse skal du ha?</h2>
<p>Finn størrelsen du bruker i ${esc(ka)}, og les av hva du er nærmest i ${esc(kb)}.</p>
${omregning.join('\n')}
<p class="kildelinje">Regnet fra merkenes egne størrelsestabeller.${anslag ? ' «Ca.» betyr at minst ett av merkene ikke oppgir fotlengden direkte, så tallet er et anslag.' : ''} Forutsetter at skoen du har, passer akkurat.</p>

<h2>Side om side</h2>
<h3>Herre</h3>
${tabell(rad[0])}
<h3>Dame</h3>
${tabell(rad[1].filter(([n]) => !bareEn.includes(n)))}
<p class="kildelinje">Tallene er merkenes egne. Vi har ikke testet skoene mot hverandre. «Ikke funnet» betyr at merket ikke oppgir det, eller at vi ikke har lest det ennå.${ulik && !d.vektForklart ? ' Vektene kan gjelde ulike størrelser, så vi kårer ingen som lettest.' : ''} Bruken er satt ut fra merkenes omtaler og vår egen vurdering. Trykk på modellnavnet for kilder.</p>
<p><a href="/guide/sammenlign/?a=${d.a}&amp;b=${d.b}">Legg til en tredje sko i sammenligningen</a></p>

<h2>Andre dueller</h2>
${duelliste(data, d)}
${teaser('Hva er din størrelse?', 'Si hvilken sko du har i dag, så regner vi ut størrelsen din i de andre merkene.', '/guide/sammenlign/', 'Sammenlign andre sko')}
${bunn}
</main>
</body>
</html>
`;
}
function sammenlignside(data) {
  const tittel = 'Sammenlign løpesko side om side';
  const beskrivelse = `Velg to eller tre av ${data.length} løpesko og se størrelse, bredde, vekt, dropp og bruk side om side. Tallene er hentet fra merkenes egne sider.`;
  const velger = (x, n) => `<fieldset id="${x}-felt"${x === 'c' ? ' class="lukket"' : ''}><legend>${n}</legend>${x === 'c' ? '<button type="button" id="leggtil">+ Legg til en tredje sko</button>' : ''}<label>Merke<select id="${x}-merke"></select></label><label>Modell<select id="${x}-modell"></select></label><p class="helt" id="${x}-helt" hidden></p>${x === 'c' ? '<button type="button" id="fjern">Fjern sko 3</button>' : ''}</fieldset>`;
  return `${hode({ tittel, beskrivelse, mappe: 'guide/', sti: 'sammenlign/', brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Sammenlign løpesko', `${ADRESSE}/guide/sammenlign/`]] })}
<style>
.sml fieldset { border: 1.5px solid var(--linje); border-radius: 0; background: var(--kort); padding: 6px 12px 12px; margin: 0; }
.sml legend { font: 700 15.6px/1 var(--tall); padding: 0 6px; }
.sml .par { display: grid; gap: 10px; } .sml .helt { margin: 8px 0 0; font-weight: 600; font-size: 15px; line-height: 1.35; }
#c-felt { grid-column: 1 / -1; } #c-felt.lukket { border: 0; background: none; padding: 0; } #c-felt.lukket > :not(#leggtil), #c-felt:not(.lukket) > #leggtil { display: none; } #leggtil { width: 100%; } #fjern { margin-top: 10px; }
@media (min-width: 640px) { .sml .par { grid-template-columns: 1fr 1fr; } .sml .par.tre { grid-template-columns: 1fr 1fr 1fr; } .par.tre #c-felt { grid-column: auto; } }
.smt.tre th, .smt.tre td { padding-left: 8px; padding-right: 8px; } .smt.tre td { font-size: 15px; } .smt.tre thead th { font-size: 18px; }
/* Tre sko får plass til hele ordene. På mobil ruller tabellen for seg selv, ikke hele siden. */
.smrull { overflow-x: auto; border-radius: 20px; margin: 0 0 14px; } .smrull .smt { margin: 0; } .sveip { margin: 0 0 8px; font-size: 15px; color: var(--soft); } @media (max-width: 639px) { .smrull .smt { min-width: 480px; } } @media (min-width: 640px) { .sveip { display: none; } }
${SKJEMASTIL}${SMTSTIL}</style>
<main class="inn">
<h1>Sammenlign løpesko</h1>
<p class="ingress">Velg to eller tre sko og se størrelse, bredde, vekt og dropp side om side.</p>
<form class="sml" id="sml" onsubmit="return false">
<div class="kj" role="group" aria-label="Sko for"><button type="button" data-k="herre" aria-pressed="true">Herre</button><button type="button" data-k="dame" aria-pressed="false">Dame</button></div>
<div class="par">${velger('a', 'Sko 1')}${velger('b', 'Sko 2')}${velger('c', 'Sko 3')}</div>
</form>
<div id="ut" aria-live="polite"></div>
<noscript><p>Sammenligningen trenger JavaScript. Du finner de samme tallene på siden til hver modell under <a href="/guide/storrelse/">Størrelsesguider</a>.</p></noscript>
<h2>Kjente dueller</h2>
${duelliste(data)}
<script type="module">
import { raderFor, kortFortalt, kortFortaltTre, vektLik, kanRegnes, storrelser, storrelseI, navnFor, MANGLER } from '/src/sammenlign.js';
import { ingenSvar, ingenSvarTekst, visEu } from '/src/passform.js';
import { lesValg, dinStr } from '/src/prisvelger.js';
const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const lagret = lesValg(), husk = 'skoop:sml-str';
// Størrelsen valgt her gjelder bare den samme skoen, det samme kjønnet og den samme lagrede profilen.
let fraId = '';
const nokkel = () => JSON.stringify([fraId, kjonn, lagret.fotCm ?? null, lagret.minSko ?? null, lagret.str ?? null]);
let kjonn = q.get('k') === 'dame' || (!q.has('k') && lagret.kjonn === 'dame') ? 'dame' : 'herre';
const valgtStr = () => { try { const v = JSON.parse(sessionStorage.getItem(husk)); return v?.k === nokkel() ? v.str : null; } catch { return null; } };
const svar = await fetch('/guide/sammenlign/data.json').catch(() => null);
const data = svar?.ok ? await svar.json() : [];
if (!data.length) $('ut').textContent = 'Vi fikk ikke hentet skoene. Last siden på nytt.';
const finn = (id) => data.find((x) => x.id === id), merker = [...new Map(data.map((x) => [x.merke, x.navn])).entries()];
const modeller = (s, valgt) => { $(s + '-modell').innerHTML = '<option value="">Velg modell</option>' + data.filter((x) => x.merke === $(s + '-merke').value).map((x) => '<option value="' + x.id + '"' + (x.id === valgt ? ' selected' : '') + '>' + esc(x.modell) + '</option>').join(''); };
const start = { a: finn(q.get('a')) ?? (q.has('a') || q.has('b') ? null : finn('${DUELLER[0].a}')), b: finn(q.get('b')) ?? (q.has('a') || q.has('b') ? null : finn('${DUELLER[0].b}')), c: finn(q.get('c')) };
for (const s of ['a', 'b', 'c']) {
  $(s + '-merke').innerHTML = '<option value="">Velg merke</option>' + merker.map(([m, n]) => '<option value="' + m + '"' + (m === start[s]?.merke ? ' selected' : '') + '>' + esc(n) + '</option>').join('');
  modeller(s, start[s]?.id);
  $(s + '-merke').addEventListener('change', () => { modeller(s); vis(); });
  $(s + '-modell').addEventListener('change', vis);
}
for (const b of document.querySelectorAll('.kj button')) b.addEventListener('click', () => { kjonn = b.dataset.k; vis(); });
const tredje = (pa) => { $('c-felt').classList.toggle('lukket', !pa); $('c-felt').parentElement.classList.toggle('tre', pa); };
tredje(Boolean(start.c));
$('leggtil').addEventListener('click', () => { tredje(true); $('c-merke').focus(); });
$('fjern').addEventListener('click', () => { $('c-merke').value = ''; modeller('c'); tredje(false); vis(); $('leggtil').focus(); });
function vis() {
  for (const b of document.querySelectorAll('.kj button')) b.setAttribute('aria-pressed', b.dataset.k === kjonn);
  helt();
  const a = finn($('a-modell').value), b = finn($('b-modell').value), c = finn($('c-modell').value), sko = [a, b, c].filter(Boolean), ut = $('ut');
  if (!data.length) return;
  if (!a || !b) { ut.innerHTML = '<p class="boks">Velg merke og modell for sko 1 og sko 2, så kommer sammenligningen her.</p>'; return; }
  if (new Set(sko).size < sko.length) { ut.innerHTML = '<p class="boks">Du har valgt samme sko to ganger. Bytt den ene.</p>'; return; }
  history.replaceState(null, '', '?a=' + a.id + '&b=' + b.id + (c ? '&c=' + c.id : '') + (kjonn === 'dame' ? '&k=dame' : ''));
  // Mangler vi tabellen til sko 1, regner vi fra den første skoen vi har tabell til.
  const fra = sko.find((s) => kanRegnes(s, s, kjonn)) ?? a, andre = sko.filter((s) => s !== fra); fraId = fra.id;
  const navn = navnFor(sko), na = navn[sko.indexOf(fra)], kort = c ? kortFortaltTre(sko, kjonn) : kortFortalt(a, b, kjonn), rad = raderFor(sko, kjonn);
  const regnes = andre.some((s) => kanRegnes(fra, s, kjonn)), ulik = sko.some((s, i) => sko.some((t, j) => j > i && s[kjonn].vekt && t[kjonn].vekt && !vektLik(s, t, s[kjonn], t[kjonn])));
  const celle = (v) => '<td' + (v === MANGLER ? ' class="tom"' : '') + '>' + esc(v) + '</td>';
  const note = [rad.some((r) => r.includes(MANGLER)) ? '«Ikke funnet» betyr at merket ikke oppgir det, eller at vi ikke har lest det ennå.' : '', ulik ? 'Vektene kan gjelde ulike størrelser, så vi kårer ingen som lettest.' : ''].filter(Boolean).join(' ');
  ut.innerHTML = (kort.length ? '<h2>Kort fortalt</h2><ul>' + kort.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '')
    + '<h2>Størrelsen din</h2>' + (regnes ? '<div class="sml"><label><span id="strlbl"></span><select id="str"></select></label></div><p class="str" id="strsvar" aria-live="polite"></p>' : '<p>Vi regner ikke om størrelsen mellom disse, fordi ' + 'vi mangler ' + (kjonn === 'dame' ? 'dametabellen' : 'tabellen') + ' fra ' + esc(sko.filter((s) => !kanRegnes(s, s, kjonn)).map((s) => s.navn).filter((n, i, l) => l.indexOf(n) === i).join(' og ')) + '. Se rådet fra merket under. <a href="/">Finn størrelsen din fra en annen sko eller fotmål</a></p>')
    + '<h2>Side om side</h2>' + (c ? '<p class="sveip">Dra tabellen sidelengs for å se alle tre.</p><div class="smrull" tabindex="0" role="region" aria-label="Tabell med tre sko">' : '') + '<table class="smt' + (c ? ' tre' : '') + '"><thead><tr>' + sko.map((s) => '<th scope="col"><small>' + esc(s.navn) + '</small><a href="/guide/storrelse/' + s.id + '/">' + esc(s.modell) + '</a></th>').join('') + '</tr></thead><tbody>'
    + rad.map(([n, ...v]) => '<tr><th colspan="' + sko.length + '" scope="rowgroup">' + n + '</th></tr><tr>' + v.map(celle).join('') + '</tr>').join('') + '</tbody></table>'
    + '<p class="kildelinje">' + note + ' Trykk på modellnavnet for kilder og detaljer.</p><div class="sml"><button type="button" id="del">Del sammenligningen</button></div>';
  $('del').addEventListener('click', async () => {
    try { if (navigator.share) await navigator.share({ title: navn.join(' mot '), url: location.href }); else { await navigator.clipboard.writeText(location.href); $('del').textContent = 'Lenken er kopiert'; } } catch { /* avbrutt */ }
  });
  if (!regnes) return;
  // Rekkefølgen: størrelsen valgt her, så den vi regner ut fra lagret sko eller fot. Ellers spør vi, og gjetter ikke.
  const alle = storrelser(fra, kjonn), valgtHer = valgtStr(), min = lagret.minSko, regnet = kjonn === (lagret.kjonn || 'herre') ? dinStr(lagret, fra.merke, fra.modell) : null, mal = valgtHer ?? regnet?.eu;
  const egen = !lagret.fotCm && min && String(min.merke).toLowerCase() === fra.merke && min.modell === fra.modell && (min.passform || 'passe') === 'passe' && !min.flere?.length;
  const valgt = mal == null ? null : alle.reduce((p, n) => (Math.abs(n - mal) < Math.abs(p - mal) ? n : p));
  const merkelapp = (her) => { $('strlbl').textContent = (!her && regnet && !egen ? (lagret.fotCm ? 'Regnet fra foten din: størrelsen i ' : 'Regnet fra skoen din: størrelsen i ') : 'Størrelsen du bruker i ') + na; };
  merkelapp(valgtHer);
  $('str').innerHTML = (valgt == null ? '<option value="">Velg størrelse</option>' : '') + alle.map((n) => '<option value="' + n + '"' + (n === valgt ? ' selected' : '') + '>' + visEu(n) + '</option>').join('');
  const regn = () => { $('strsvar').innerHTML = !$('str').value ? 'Velg størrelsen, så regner vi om.' : andre.map((s, i) => { const r = storrelseI(fra, s, Number($('str').value), kjonn); return r ? 'Da er du nærmest <b>' + (r.anslag ? 'ca. ' : '') + visEu(r.eu) + '</b> i ' + esc(navn[sko.indexOf(s)]) + '.' : ingenSvarTekst(ingenSvar({ merke: fra.merke, modell: fra.modell, str: Number($('str').value), passform: 'passe' }, s.merke, { modell: s.modell, kjonn }), s.merke, kjonn); }).join('<br>'); };
  $('str').addEventListener('change', () => { if (!$('str').value) return; try { sessionStorage.setItem(husk, JSON.stringify({ k: nokkel(), str: Number($('str').value) })); } catch {} merkelapp(true); regn(); }); regn();
}
// Får ikke navnet plass i feltet, står det helt ut under.
function helt() {
  const maal = document.createElement('canvas').getContext('2d');
  for (const s of ['a', 'b', 'c']) {
    const felt = $(s + '-modell'), stil = getComputedStyle(felt), navn = felt.value ? felt.selectedOptions[0].textContent : '';
    maal.font = stil.fontWeight + ' ' + stil.fontSize + ' ' + stil.fontFamily;
    $(s + '-helt').textContent = navn; $(s + '-helt').hidden = !navn || maal.measureText(navn).width + 4 < felt.clientWidth - parseFloat(stil.paddingLeft) - parseFloat(stil.paddingRight);
  }
}
addEventListener('resize', helt); document.fonts?.ready.then(helt);
vis();
</script>
${teaser('Funnet favoritten?', 'Si hvilken sko du har i dag og hvordan den passer. Skoop regner om og viser størrelsen din i hvert merke.')}
${bunn}
</main>
</body>
</html>
`;
}
// ---- Finn løpesko etter tall. Siden er tom ramme, src/filter.js velger skoene fra guide/sammenlign/data.json. ----
function finnside(data) {
  const tittel = 'Finn løpesko etter vekt, dropp og plate';
  const beskrivelse = `Filtrer ${data.length} løpesko på vekt, dropp, plate, underlag, bruk og bredde. Tallene er hentet fra merkenes egne sider.`;
  const valg = (id, navn, alle, liste) => `<label>${navn}<select id="${id}">${alle ? `<option value="">${alle}</option>` : ''}${liste.map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join('')}</select></label>`;
  const bruk = BRUK.filter(([k, v]) => k && data.some((x) => x.bruk.includes(v))).map(([, v]) => [v, v]);
  const under = UNDERLAG.filter(([k, v]) => k && data.some((x) => x.underlag.includes(v))).map(([, v]) => [v, v]);
  const side = `${hode({ tittel, beskrivelse, mappe: 'guide/', sti: 'finn-lopesko/', brod: [['Skoop', `${ADRESSE}/`], ['Løpeguider', `${ADRESSE}/guide/`], ['Finn løpesko', `${ADRESSE}/guide/finn-lopesko/`]] })}
<style>
${SKJEMASTIL}.finn .valgene { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; }
@media (min-width: 640px) { .finn .valgene { grid-template-columns: 1fr 1fr 1fr; } }
.topplinje { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 18px 0 4px; min-height: 46px; }
.topplinje p { margin: 0; font: 700 18.7px/1.1 var(--tall); }
.skoliste { list-style: none; margin: 8px 0 0; padding: 0; background: var(--kort); border-radius: 0; }
.skoliste li { margin: 0; display: flex; align-items: center; } .skoliste a { flex: 1; min-width: 0; }
.vs { flex: none; min-height: 44px; margin-right: 10px; padding: 0 12px; border: 1.5px solid var(--linje); border-radius: 0; background: none; color: var(--ink); font: 600 14px Sora, sans-serif; cursor: pointer; }
.vs[aria-pressed=true] { background: light-dark(#1C44A8, #7FA2FF); border-color: transparent; color: light-dark(#fff, #0E1730); }
#vslinje { position: sticky; bottom: 10px; z-index: 5; margin-top: 12px; padding: 12px; border-radius: 0; background: var(--kort); border: 1.5px solid light-dark(#1C44A8, #7FA2FF); }
#vslinje[hidden], #vslinje [hidden] { display: none !important; }
#vsvalg { display: flex; gap: 6px; } #vsvalg button { flex: 1 1 0; min-width: 0; min-height: 44px; padding: 0 8px; display: flex; align-items: center; justify-content: space-between; gap: 4px; border: 0; border-radius: 0; background: var(--bg); color: var(--ink); font: 600 13px/1.25 Sora, sans-serif; text-align: left; cursor: pointer; } #vsvalg button { padding: 6px 8px; } #vsvalg span { overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
#vsga { display: block; margin-top: 8px; padding: 13px; border-radius: 0; background: light-dark(#1C44A8, #7FA2FF); color: light-dark(#fff, #0E1730); font-weight: 700; text-align: center; text-decoration: none; }
#vshint { margin: 8px 0 0; font-size: 15px; color: var(--soft); text-align: center; }
.skoliste li + li { border-top: 1px solid var(--linje); }
.skoliste a { display: block; padding: 12px 14px; color: var(--ink); text-decoration: none; }
.skoliste a:hover b { text-decoration: underline; }
.skoliste b { display: block; font-size: 17px; font-weight: 600; }
.skoliste span { display: block; color: var(--soft); font-size: 15px; line-height: 1.45; font-variant-numeric: tabular-nums; }
.skoliste strong { color: var(--ink); font-weight: 600; }
#flere { width: 100%; margin-top: 10px; }
#mangler { margin-top: 12px; }
.finn [hidden], .topplinje [hidden] { display: none; }
</style>
<main class="inn">
<h1>Finn løpesko etter vekt, dropp og plate</h1>
<p class="ingress">Velg det som er viktig for deg. Vi viser bare tall merkene selv oppgir. Trykk «Sammenlign» på to eller tre sko for å se dem side om side.</p>
<form class="sml finn" onsubmit="return false">
<div class="kj" role="group" aria-label="Sko for"><button type="button" data-k="herre" aria-pressed="true">Herre</button><button type="button" data-k="dame" aria-pressed="false">Dame</button></div>
<div class="valgene">
${valg('underlag', 'Underlag', 'Alle', under)}
${valg('bruk', 'Bruk', 'Alle', bruk)}
${valg('vekt', 'Vekt per sko', 'Alle', VEKT)}
${valg('dropp', 'Dropp', 'Alle', DROPP)}
${valg('saale', 'Såletykkelse', 'Alle', SAALE)}
${valg('plate', 'Plate', 'Alle', PLATE)}
${valg('bredde', 'Finnes i bredde', 'Alle', BREDDE)}
${valg('merke', 'Merke', 'Alle', [...new Map(data.map((x) => [x.merke, x.navn])).entries()].sort((a, b) => a[1].localeCompare(b[1], 'nb')))}
${valg('sorter', 'Sorter', '', SORTER)}
</div>
</form>
<div class="sml topplinje"><p id="antall" aria-live="polite"></p><button type="button" id="nullstill" hidden>Nullstill</button></div>
<ul class="skoliste" id="liste"></ul>
<div class="sml finn"><button type="button" id="flere" hidden></button></div>
<div id="vslinje" role="region" aria-label="Sko du sammenligner" hidden><div id="vsvalg"></div><a id="vsga" hidden></a><p id="vshint" aria-live="polite"></p></div>
<details class="valg" id="mangler" hidden><summary></summary><p>Disse kan passe, men vi har ikke alle tallene du filtrerer på.</p><ul></ul></details>
<noscript><p>Filteret trenger JavaScript. Du finner de samme tallene på siden til hver modell under <a href="/guide/storrelse/">Størrelsesguider</a>.</p></noscript>
<h2>Slik leser du tallene</h2>
<ul>
<li><b>Vekt</b> gjelder én sko i størrelsen merket oppgir. Merkene bruker ulike størrelser, så noen få gram forskjell sier lite.</li>
<li><b>Dropp</b> er hvor mye høyere hælen ligger enn forfoten.</li>
<li><b>Såletykkelse</b> er målt under hælen, der sålen er tykkest. Mange merker oppgir den ikke.</li>
<li><b>Ingen plate oppgitt</b> betyr at vi har lest merkets side, og at den ikke nevner noen plate.</li>
<li><b>Bredde</b> viser modeller der vi har funnet bred eller smal utgave hos merket. Andre kan også finnes.</li>
</ul>
<h2 id="saalegrense">Hvor tykk såle er lov i løp?</h2>
<p>I gateløp er grensen <b>40 mm</b>. På bane, ute og inne, er den <b>20 mm</b>. I fjelløp, motbakkeløp og terrengultra er det ingen grense. <a href="https://www.friidrett.no/nyheter/2024/endringer-i-skoreglementet-fra-1.-november-2024" rel="nofollow noopener">Kilde: friidrett.no</a></p>
<p>Skal du konkurrere, sjekk skomodellen og reglene for løpet og klassen din. Tallene her er merkenes egne mål og ingen godkjenning.</p>
<p>Merkets eget tall er en god pekepinn, men det er World Athletics som godkjenner sko. Jakter du på tid eller plassering, kan du <a href="https://certcheck.worldathletics.org" rel="nofollow noopener">sjekke skoen i listen deres</a>.</p>
<script type="module">
import { filtrer, FELT } from '/src/filter.js';
const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), STEG = 25;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let kjonn = q.get('k') === 'dame' ? 'dame' : 'herre', antall = STEG;
for (const f of [...FELT, 'sorter']) if ([...$(f).options].some((o) => o.value === q.get(f))) $(f).value = q.get(f);
const svar = await fetch('/guide/sammenlign/data.json').catch(() => null);
const data = svar?.ok ? await svar.json() : [];
const lenke = (s) => '/guide/storrelse/' + s.id + '/';
const linje = (s) => {
  const x = s[kjonn], bred = (x.bredder || []).filter((b) => b !== 'normal').map((b) => ({ smal: 'smal', bred: 'bred', ekstra: 'ekstra bred' })[b]);
  return '<li><a href="' + lenke(s) + '"><b>' + esc(s.navn + ' ' + s.modell) + '</b><span>' + [
    x.vekt == null ? 'Vekt mangler' : '<strong>' + String(x.vekt).replace('.', ',') + ' g</strong>' + (x.str ? ' (' + esc(x.str) + ')' : ''),
    x.dropp == null ? 'Dropp mangler' : '<strong>' + x.dropp.toLocaleString('nb-NO') + ' mm</strong> dropp',
    $('saale').value && x.hael != null ? '<strong>' + x.hael.toLocaleString('nb-NO') + ' mm</strong> såle' : '', x.plate ? esc(x.plate) : '', bred.length ? 'Finnes også ' + bred.join(', ') : ''].filter(Boolean).join(' · ') + '</span></a><button type="button" class="vs" data-id="' + s.id + '" aria-label="Sammenlign ' + esc(s.navn + ' ' + s.modell) + '" aria-pressed="' + valgte.includes(s.id) + '">' + (valgte.includes(s.id) ? 'Valgt' : 'Sammenlign') + '</button></li>';
};
// Skoene som er valgt til sammenligning. De blir stående når filteret endres.
let valgte = [];
function visValgte(hint = '') {
  for (const b of document.querySelectorAll('.vs')) { const pa = valgte.includes(b.dataset.id); b.setAttribute('aria-pressed', pa); b.textContent = pa ? 'Valgt' : 'Sammenlign'; }
  $('vslinje').hidden = !valgte.length;
  $('vsvalg').innerHTML = valgte.map((id) => { const s = data.find((x) => x.id === id); return '<button type="button" data-id="' + id + '" aria-label="Fjern ' + esc(s.navn + ' ' + s.modell) + '"><span>' + esc(s.modell) + '</span>×</button>'; }).join('');
  $('vsga').hidden = valgte.length < 2;
  $('vsga').textContent = 'Sammenlign ' + valgte.length + ' sko';
  if (valgte.length > 1) $('vsga').href = '/guide/sammenlign/?' + valgte.map((id, i) => 'abc'[i] + '=' + id).join('&') + (kjonn === 'dame' ? '&k=dame' : '');
  $('vshint').textContent = hint || (valgte.length === 1 ? 'Velg en sko til.' : valgte.length === 2 ? 'Du kan velge én til.' : '');
  $('vshint').hidden = !$('vshint').textContent;
}
const bytt = (id) => {
  if (valgte.includes(id)) valgte = valgte.filter((x) => x !== id);
  else if (valgte.length === 3) return visValgte('Du kan sammenligne tre om gangen. Fjern én først.');
  else valgte.push(id);
  visValgte();
};
$('liste').addEventListener('click', (e) => { const b = e.target.closest('.vs'); if (b) bytt(b.dataset.id); });
$('vsvalg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) bytt(b.dataset.id); });
function vis() {
  if (!data.length) { $('antall').textContent = 'Vi fikk ikke hentet skoene. Last siden på nytt.'; return; }
  for (const b of document.querySelectorAll('.kj button')) b.setAttribute('aria-pressed', b.dataset.k === kjonn);
  const valg = Object.fromEntries(FELT.map((f) => [f, $(f).value])), { treff, mangler } = filtrer(data, kjonn, valg, $('sorter').value);
  const p = new URLSearchParams(Object.entries(valg).filter(([, v]) => v));
  if ($('sorter').value !== 'vekt') p.set('sorter', $('sorter').value);
  if (kjonn === 'dame') p.set('k', 'dame');
  history.replaceState(null, '', p.size ? '?' + p : location.pathname);
  $('antall').textContent = treff.length ? treff.length + (treff.length === 1 ? ' sko passer' : ' sko') : 'Ingen sko passer. Prøv å ta bort ett valg.';
  $('nullstill').hidden = !FELT.some((f) => valg[f]);
  $('liste').innerHTML = treff.slice(0, antall).map(linje).join('');
  $('flere').hidden = treff.length <= antall;
  $('flere').textContent = 'Vis ' + Math.min(STEG, treff.length - antall) + ' til';
  $('mangler').hidden = !mangler.length;
  $('mangler').querySelector('summary').innerHTML = 'Mangler tall<small>' + mangler.length + '</small>';
  $('mangler').querySelector('ul').innerHTML = mangler.map((s) => '<li><a href="' + lenke(s) + '">' + esc(s.navn + ' ' + s.modell) + '</a></li>').join('');
}
const nytt = () => { antall = STEG; vis(); };
for (const f of [...FELT, 'sorter']) $(f).addEventListener('change', nytt);
for (const b of document.querySelectorAll('.kj button')) b.addEventListener('click', () => { kjonn = b.dataset.k; nytt(); visValgte(); });
$('nullstill').addEventListener('click', () => { for (const f of FELT) $(f).value = ''; nytt(); $('underlag').focus(); });
$('flere').addEventListener('click', () => { const forrige = antall; antall += STEG; vis(); $('liste').children[forrige]?.querySelector('a').focus({ preventScroll: true }); });
vis();
</script>
${teaser('Funnet favoritten?', 'Si hvilken sko du har i dag og hvordan den passer. Skoop regner om og viser størrelsen din i hvert merke.', '/guide/sammenlign/', 'Sammenlign løpesko')}
${bunn}
</main>
</body>
</html>
`;
  return side.replace('<a href="/guide/" aria-current="page">', '<a href="/guide/">').replace('<a href="/guide/finn-lopesko/"><svg', '<a href="/guide/finn-lopesko/" aria-current="page"><svg');
}
await mkdir(new URL('guide/sammenlign/', ROT), { recursive: true });
const smldata = sammenligndata();
await writeFile(new URL('guide/sammenlign/data.json', ROT), JSON.stringify(smldata));
await writeFile(new URL('guide/sammenlign/index.html', ROT), sammenlignside(smldata));
for (const d of DUELLER) {
  await mkdir(new URL(`guide/sammenlign/${duellsti(d)}`, ROT), { recursive: true });
  await writeFile(new URL(`guide/sammenlign/${duellsti(d)}index.html`, ROT), duellside(smldata, d));
}

for (const [sti, side] of [['', paroversikt()], ...PAR.map((x) => [parsti(x), parside(x)])]) {
  await mkdir(new URL(`guide/omregning/${sti}`, ROT), { recursive: true });
  await writeFile(new URL(`guide/omregning/${sti}index.html`, ROT), side);
}
await mkdir(new URL('guide/finn-lopesko/', ROT), { recursive: true });
await writeFile(new URL('guide/finn-lopesko/index.html', ROT), finnside(smldata));

await mkdir(new URL('guide/stabile-lopesko/', ROT), { recursive: true });
await writeFile(new URL('guide/stabile-lopesko/index.html', ROT), stabilside());
await mkdir(new URL('guide/priser/', ROT), { recursive: true });
await writeFile(new URL('guide/priser/index.html', ROT), prisside());
await mkdir(new URL('guide/sma-i-storrelsen/', ROT), { recursive: true });
await writeFile(new URL('guide/sma-i-storrelsen/index.html', ROT), smaside());
await settInnBreddeliste('guide/bred-fot/index.html', ['bred', 'ekstra']);
await settInnBreddeliste('guide/smal-fot/index.html', ['smal']);

await mkdir(new URL('guide/storrelse/', ROT), { recursive: true });
await writeFile(new URL('guide/storrelse/index.html', ROT), oversikt());
for (const m of GUIDER) {
  await mkdir(new URL(`guide/storrelse/${slug(m)}/`, ROT), { recursive: true });
  await writeFile(new URL(`guide/storrelse/${slug(m)}/index.html`, ROT), merkeside(m));
}
const sett = new Set();
for (const r of MODELLER) {
  const sti = modellsti(r);
  if (sett.has(sti)) throw new Error(`To modeller får samme adresse: ${sti}`);
  sett.add(sti);
  await mkdir(new URL(`guide/storrelse/${sti}`, ROT), { recursive: true });
  await writeFile(new URL(`guide/storrelse/${sti}index.html`, ROT), modellside(r));
}
// Søkeindeks for guideoversikten: én linje per merke og modell.
const indeks = [...PAR.map((x) => ({ t: `Fra ${MERKENAVN[x[0]]} til ${MERKENAVN[x[1]]}: størrelse`, u: `/guide/omregning/${parsti(x)}` })), ...DUELLER.map((d) => ({ t: `${fulltNavn(duellsko(smldata, d.a))} mot ${fulltNavn(duellsko(smldata, d.b))}`, u: `/guide/sammenlign/${duellsti(d)}` })), ...GUIDER.map((m) => ({ t: `${MERKENAVN[m]} størrelsesguide`, u: `/guide/storrelse/${slug(m)}/` })), ...MODELLER.map((r) => ({ t: `${MERKENAVN[nokkel(r.merke)]} ${r.modell}: størrelse og passform`, u: `/guide/storrelse/${modellsti(r)}` }))];
await writeFile(new URL('guide/sokeindeks.json', ROT), JSON.stringify(indeks));
// Teksten i de håndskrevne guidene, avsnitt for avsnitt, så søket på guidesiden finner ord inne i guidene. Kildelistene er ikke med.
const guidetekst = {};
for (const [, g] of (await readFile(new URL('guide/index.html', ROT), 'utf8')).matchAll(/<a href="([\w-]+\/)" data-sok=/g)) {
  const h = await readFile(new URL(`guide/${g}index.html`, ROT), 'utf8');
  if (!h.includes('id="kilder"')) continue;
  const ren = (s) => s.replace(/<a href="#kilde\d+">.*?<\/a>/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').replace(/ ([.,:;?!])/g, '$1').trim();
  guidetekst[g] = [...h.slice(h.indexOf('</h1>'), h.indexOf('id="kilder"')).replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '').matchAll(/<(p|li|h2|h3|tr|summary|figcaption)\b([^>]*)>([\s\S]*?)<\/\1>/g)].filter((m) => !/forfatter/.test(m[2])).map((m) => ren(m[3])).filter(Boolean);
}
await writeFile(new URL('guide/guidetekst.json', ROT), JSON.stringify(guidetekst));
// Modellnavnene per merke, til feltene der man velger skoen man har.
const navnliste = Object.fromEntries([...new Set(unike.map((r) => nokkel(r.merke)))].sort().map((m) => [m, unike.filter((r) => nokkel(r.merke) === m).map((r) => r.modell).sort((x, y) => x.localeCompare(y, 'nb', { numeric: true }))]));
await writeFile(new URL('data/modellnavn.js', ROT), `// Lages av src/merkeguider.js fra data/modellkatalog.js. Rediger ikke for hånd.\nexport const MODELLNAVN = ${JSON.stringify(navnliste)};\n`);
// Sidekartet: alle sider under guide/storrelse skrives på nytt, resten står urørt.
const kart = await readFile(new URL('sitemap.xml', ROT), 'utf8');
const linjer = kart.split('\n').filter((l) => !l.includes('/guide/storrelse/') && !l.includes('-mot-') && !l.includes('/guide/omregning/'));
const inn = linjer.findIndex((l) => l.includes('</urlset>'));
const nye = ['', ...GUIDER.map((m) => `${slug(m)}/`), ...[...sett].sort()].map((s) => `  <url><loc>${ADRESSE}/guide/storrelse/${s}</loc></url>`);
linjer.splice(inn, 0, ...['', ...PAR.map(parsti)].map((s) => `  <url><loc>${ADRESSE}/guide/omregning/${s}</loc></url>`), ...DUELLER.map((d) => `  <url><loc>${ADRESSE}/guide/sammenlign/${duellsti(d)}</loc></url>`), ...nye);
// lastmod er datoen som står synlig på siden («Oppdatert»). Sider uten dato får ingen lastmod, så nattjobben aldri later som noe er nytt.
const medDato = await Promise.all(linjer.map(async (l) => {
  const sti = l.match(/<loc>https:\/\/skooper\.no\/(.*?)<\/loc>/)?.[1];
  if (sti === undefined) return l;
  const dato = (await readFile(new URL(`${sti}index.html`, ROT), 'utf8')).match(/Oppdatert <time datetime="(\d{4}-\d\d-\d\d)"/)?.[1];
  return l.replace(/<lastmod>.*?<\/lastmod>/, '').replace('</loc>', `</loc>${dato ? `<lastmod>${dato}</lastmod>` : ''}`);
}));
await writeFile(new URL('sitemap.xml', ROT), medDato.join('\n'));
console.log(`Modellsider: ${sett.size} modeller til guide/storrelse/<merke>/<modell>/`);
console.log(`Størrelsesguider: ${GUIDER.length} merker til guide/storrelse/`);
