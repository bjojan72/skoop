// Viser pris og lager fra data/butikkpriser.json på modellsidene og på guide/priser/.
// Alle lenker til butikken er annonselenker, og merkes både synlig og med rel="sponsored".
import { visEu } from './passform.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KJONN = { dame: 'Dame', herre: 'Herre', unisex: 'Unisex', ukjent: 'Kjønn ikke oppgitt' };
const rel = 'rel="sponsored nofollow noopener"';
export const norskDato = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const PRISSTIL = `
.kjop { border-top: 3px solid var(--ink); border-bottom: 3px solid var(--ink); margin: 34px 0 30px; padding: 18px 0 16px; } .kjop[hidden] { display: none; }
.kjop h2 { margin: 0 0 4px; } .kjrad { display: grid; gap: 12px; padding: 16px 0; border-bottom: 1px solid var(--linje); } .kjrad[hidden] { display: none; }
.kjrad h3, .kjrad h4 { margin: 0; font-size: 18px; } .kjrad .pris { font-size: 30px; font-weight: 850; font-stretch: 120%; margin: 2px 0 0; line-height: 1.1; }
.lager { margin: 0 0 6px; font-size: 15px; color: var(--soft); } .strl { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; margin: 0; padding: 0; } .strl li { margin: 0; padding: 0; }
.strl a { display: grid; place-items: center; min-width: 48px; min-height: 44px; padding: 0 10px; border: 1.5px solid var(--ink); color: var(--ink); font-weight: 700; font-size: 16px; text-decoration: none; } .strl a.valgt, .strl a:hover { background: var(--ink); color: var(--bg, #fff); }
.kjknapp { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 54px; padding: 4px 18px; background: #1C44A8; color: #fff !important; font-weight: 750; text-decoration: none; } .kjknapp small { font-weight: 500; font-size: 14px; white-space: nowrap; }
.usjekket .kjknapp { background: none; color: var(--ink) !important; border: 1.5px solid var(--linje); font-weight: 600; }
.utsolgt { margin: 14px 0 0; color: var(--soft); }
.passer { margin: 10px 0 12px; padding: 12px 14px; border-left: 5px solid var(--ink); background: light-dark(#F3F1EC, #26282A); font-size: 17px; } .passer[hidden] { display: none; } .passer[data-svar="ja"] { border-color: #1C44A8; background: light-dark(#E7ECF8, #1E2A44); }
@media (min-width: 700px) { .kjrad { grid-template-columns: 170px 1fr; } .kjknapp { grid-column: 1 / -1; } }`;

// Gamle priser er feil priser. Har den nattlige hentingen stått i mer enn fire dager, skjules de.
export const UTLOPT = `<script>for (const e of document.querySelectorAll('[data-hentet]')) if (Date.now() - Date.parse(e.dataset.hentet) > 4 * 864e5) { e.hidden = true; const g = document.getElementById('gamle-priser'); if (g) g.hidden = false; }</script>`;

const hvem = (v, flere) => `${KJONN[v.kjonn]}${flere && v.farge ? `, ${v.farge}` : ''}`;

export function varianterader(m, butikk, tag = 'h3') {
  const inne = m.varianter.filter((v) => v.lager);
  const rader = inne.map((v) => {
    const flere = inne.filter((x) => x.kjonn === v.kjonn).length > 1;
    return `<div class="kjrad" data-k="${v.kjonn}" data-pris="${v.pris}" data-s="${v.str.map((s) => s.eu).join(' ')}"><div><${tag}>${esc(hvem(v, flere))}</${tag}><p class="pris">${v.fra ? 'fra ' : ''}${v.pris}&nbsp;kr</p></div>
<div>${v.str.length ? `<p class="lager">På lager i størrelse</p><ul class="strl">${v.str.map((s) => `<li><a href="${esc(s.lenke)}" data-eu="${s.eu}" ${rel}>${visEu(s.eu)}</a></li>`).join('')}</ul>` : '<p class="lager">På lager, men butikken oppgir ikke EU-størrelser. Sjekk størrelsen hos dem.</p>'}</div>
<a class="kjknapp" href="${esc(v.lenke)}" ${rel}>Se ${v.kjonn === 'dame' || v.kjonn === 'herre' ? v.kjonn : 'skoen'} hos ${esc(butikk)}<small>Annonselenke</small></a></div>`;
  });
  // Er alle fargene for et kjønn tomme, sier vi fra. Er bare én farge tom, holder det å vise de andre.
  const tomme = [...new Set(m.varianter.map((v) => v.kjonn))].filter((k) => !inne.some((v) => v.kjonn === k));
  const tom = tomme.map((k) => {
    const v = m.varianter.filter((x) => x.kjonn === k).sort((a, b) => a.pris - b.pris)[0];
    return `<p class="utsolgt"><b>${KJONN[k]}:</b> utsolgt da vi sjekket. Prisen var ${v.pris}&nbsp;kr.</p>`;
  });
  return rader.join('\n') + tom.join('\n');
}

export const PRISNOTE = (dato) => `Pris og lager hentet ${norskDato(dato)}, og kan ha endret seg siden. Frakt er ikke regnet med. Størrelsene og knappene er annonselenker. Kjøper du etter å ha trykket på en, får Skoop provisjon.`;

export function prisblokk(priser, navn) {
  const m = priser.modeller.find((x) => x.egen && x.navn === navn);
  if (!m) return '';
  return `<style>${PRISSTIL}</style>
<section class="kjop" data-hentet="${priser.hentet}"><h2>Hvor får du tak i den?</h2>
<p class="passer" aria-live="polite" hidden></p>
<p>Vi har pris fra én butikk så langt, så sjekk gjerne flere steder.</p>
${varianterader(m, priser.butikk)}
<p class="kildelinje">${PRISNOTE(priser.hentet)} <a href="/guide/priser/">Alle løpesko med pris</a></p></section>
${UTLOPT}
<script type="module">import { startModell } from '/src/prisvelger.js'; startModell();</script>
`;
}

// Prissiden begynner med foten, ikke med butikken: størrelse og passformråd først, lenken til butikken til slutt.
// info(m) gir { lenke, merke, modell, fakta } for skoen. merke er tomt når vi mangler merkets størrelsestabell.
export function prisliste(priser, info) {
  const inne = priser.modeller.filter((m) => m.varianter.some((v) => v.lager)), ute = priser.modeller.filter((m) => !inne.includes(m));
  const fraPris = (m) => { const p = m.varianter.filter((v) => v.lager).map((v) => v.pris); return `${new Set(p).size > 1 ? 'fra ' : ''}${Math.min(...p)}&nbsp;kr`; };
  const kort = (m) => {
    const i = info(m);
    return `<article class="prissko" data-merke="${esc(i.merke)}" data-modell="${esc(i.modell)}"${i.lenke ? ' data-side="1"' : ''}${i.underlag?.length ? ` data-underlag="${i.underlag.join(' ')}"` : ''}${i.bruk?.length ? ` data-bruk="${i.bruk.join(' ')}"` : ''}><h3 class="skonavn">${esc(m.navn)}</h3>
${i.fakta ? `<p class="fakta">${esc(i.fakta)}</p>` : ''}<p class="passer" hidden></p>${i.underlag?.length && i.bruk?.length ? '' : '<p class="fakta ukjentbruk" hidden>Vi mangler opplysninger om hva slags løping den passer til.</p>'}
<p class="ikkestr"${i.merke ? ' hidden' : ''}>${i.merke ? 'Vi kan ikke regne om til denne størrelsen, så sjekk butikkens størrelsesguide før du bestiller.' : 'Vi har ikke størrelsestabellen til dette merket, så vi kan ikke regne ut størrelsen din. Sjekk butikkens størrelsesguide før du bestiller.'}</p>
${i.merke ? `<button type="button" class="passknapp">Passer denne meg?</button>
<p class="etter" hidden>${i.lenke ? `<a href="${i.lenke}">Se råd om størrelse og passform</a>` : 'Regnet fra merkets vanlige tabell. Vi har ikke lest rådene for akkurat denne modellen ennå.'}</p>` : ''}
<details><summary>Pris og størrelser på lager<span>${fraPris(m)}</span></summary>
${i.merke ? '<button type="button" class="sjekkforst">Sjekk størrelsen din før du går til butikken</button>' : ''}
${varianterader(m, priser.butikk, 'h4')}</details></article>`;
  };
  const html = `<section data-hentet="${priser.hentet}">
<form class="dinsko" id="dinsko" onsubmit="return false"><h2>Hvilken løpesko har du i dag?</h2>
<div class="fire"><label>Merke<select id="v-merke"></select></label><label>Dame eller herre<select id="v-kjonn"></select></label><label style="grid-column:1/-1">Modell<select id="v-modell"></select></label><label>Størrelsen på lappen<select id="v-str"></select></label><label>Hvordan passer den?<select id="v-pass"></select></label></div></form>
<p id="v-svar" aria-live="polite"></p>
<div id="v-loping" hidden><p></p><button type="button" class="tekstknapp"></button></div>
<p id="v-bred" hidden>Du har valgt bred passform. Butikken oppgir ikke bredden, så listen er ikke sortert på det. <a href="/guide/finn-lopesko/?bredde=bred">Se modellene som lages i bred</a></p>
<div id="prisliste">
${inne.map(kort).join('\n')}
</div>
<button type="button" class="tekstknapp" id="v-alle" hidden></button>
<h2 id="utsolgte">Utsolgt nå</h2>
<p>Disse fører butikken også, men alle størrelser var utsolgt da vi sjekket.</p>
<ul>${ute.map((m) => `<li><b>${esc(m.navn)}</b>: ${m.varianter.map((v) => `${KJONN[v.kjonn].toLowerCase()}, ${v.pris}&nbsp;kr`).filter((x, i, a) => a.indexOf(x) === i).join(' · ')}</li>`).join('\n')}</ul>
<p class="kildelinje">${PRISNOTE(priser.hentet)}</p>
</section>
<p id="gamle-priser" hidden>Prisene er ikke oppdatert de siste dagene, så vi viser dem ikke. Prøv igjen senere.</p>
<script type="module">import { startListe } from '/src/prisvelger.js'; startListe();</script>
${UTLOPT}`;
  return { html, inne: inne.length, ute: ute.length };
}
