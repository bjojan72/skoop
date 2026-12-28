// Viser pris og lager fra data/butikkpriser.json på modellsidene og på guide/priser/.
// Alle lenker til butikken er annonselenker, og merkes både synlig og med rel="sponsored".
import { visEu } from './passform.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stor = (s) => s[0].toUpperCase() + s.slice(1);
const KJONN = { dame: 'Dame', herre: 'Herre', unisex: 'Unisex', ukjent: 'Kjønn ikke oppgitt' };
const rel = 'rel="sponsored nofollow noopener"';
export const norskDato = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const PRISSTIL = `
.kjop { border-top: 3px solid var(--ink); border-bottom: 3px solid var(--ink); margin: 34px 0 30px; padding: 18px 0 16px; } .kjop[hidden] { display: none; }
.kjop h2 { margin: 0 0 4px; } .kjrad { display: grid; gap: 12px; padding: 16px 0; border-bottom: 1px solid var(--linje); } .kjrad[hidden] { display: none; }
.kjrad h3, .kjrad h4 { margin: 0; font-size: 18px; } .kjrad .pris { font-size: 30px; font-weight: 850; font-stretch: 120%; margin: 2px 0 0; line-height: 1.1; }
.lager { margin: 0 0 6px; font-size: 15px; color: var(--soft); } .strl { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; margin: 0; padding: 0; } .strl li { margin: 0; padding: 0; }
.strl a { display: grid; place-items: center; min-width: 48px; min-height: 44px; padding: 0 10px; border: 1.5px solid var(--ink); color: var(--ink); font-weight: 700; font-size: 16px; text-decoration: none; } .strl a.valgt, .strl a:hover { background: var(--ink); color: var(--bg, #fff); }
.kjknapp { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 54px; padding: 4px 18px; background: #1B4634; color: #fff !important; font-weight: 750; text-decoration: none; } .kjknapp small { font-weight: 500; font-size: 14px; white-space: nowrap; }
.utsolgt { margin: 14px 0 0; color: var(--soft); }
@media (min-width: 700px) { .kjrad { grid-template-columns: 170px 1fr; } .kjknapp { grid-column: 1 / -1; } }`;

// Gamle priser er feil priser. Har den nattlige hentingen stått i mer enn fire dager, skjules de.
export const UTLOPT = `<script>for (const e of document.querySelectorAll('[data-hentet]')) if (Date.now() - Date.parse(e.dataset.hentet) > 4 * 864e5) { e.hidden = true; const g = document.getElementById('gamle-priser'); if (g) g.hidden = false; }</script>`;

const hvem = (v, flere) => `${KJONN[v.kjonn]}${flere && v.farge ? `, ${v.farge}` : ''}`;

export function varianterader(m, butikk, tag = 'h3') {
  const inne = m.varianter.filter((v) => v.lager);
  const rader = inne.map((v) => {
    const flere = inne.filter((x) => x.kjonn === v.kjonn).length > 1;
    return `<div class="kjrad" data-k="${v.kjonn}" data-s="${v.str.map((s) => s.eu).join(' ')}"><div><${tag}>${esc(hvem(v, flere))}</${tag}><p class="pris">${v.fra ? 'fra ' : ''}${v.pris}&nbsp;kr</p></div>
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
<p>Vi har pris fra én butikk så langt, så sjekk gjerne flere steder.</p>
${varianterader(m, priser.butikk)}
<p class="kildelinje">${PRISNOTE(priser.hentet)} <a href="/guide/priser/">Alle løpesko med pris</a></p></section>
${UTLOPT}
`;
}

export function prisliste(priser, lenkeTil) {
  const inne = priser.modeller.filter((m) => m.varianter.some((v) => v.lager)), ute = priser.modeller.filter((m) => !inne.includes(m));
  const navn = (m) => (lenkeTil(m) ? `<a href="${lenkeTil(m)}">${esc(m.navn)}</a>` : esc(m.navn));
  const str = [...new Set(inne.flatMap((m) => m.varianter.flatMap((v) => v.str.map((s) => s.eu))))].sort((a, b) => a - b);
  const html = `<section data-hentet="${priser.hentet}">
<form class="kalk" id="prisfilter" onsubmit="return false"><div class="felt">
<label>Sko for<select id="p-kjonn"><option value="">Alle</option><option value="dame">Dame</option><option value="herre">Herre</option></select></label>
<label>Størrelse på lager<select id="p-str"><option value="">Alle</option>${str.map((s) => `<option value="${s}">${visEu(s)}</option>`).join('')}</select></label>
</div><output id="p-svar" aria-live="polite">${inne.length} løpesko på lager</output></form>
${inne.map((m) => `<article class="kjop prissko"><h3 class="skonavn">${navn(m)}</h3>
${varianterader(m, priser.butikk, 'h4')}</article>`).join('\n')}
<h2 id="utsolgte">Utsolgt nå</h2>
<p>Disse fører butikken også, men alle størrelser var utsolgt da vi sjekket.</p>
<ul>${ute.map((m) => `<li><b>${navn(m)}</b>: ${m.varianter.map((v) => `${stor(KJONN[v.kjonn]).toLowerCase()}, ${v.pris}&nbsp;kr`).filter((x, i, a) => a.indexOf(x) === i).join(' · ')}</li>`).join('\n')}</ul>
<p class="kildelinje">${PRISNOTE(priser.hentet)}</p>
</section>
<p id="gamle-priser" hidden>Prisene er ikke oppdatert de siste dagene, så vi viser dem ikke. Prøv igjen senere.</p>
<script>
const pk = document.getElementById('p-kjonn'), ps = document.getElementById('p-str');
function filtrer() {
  const k = pk.value, s = ps.value; let n = 0;
  for (const sko of document.querySelectorAll('.prissko')) {
    let treff = false;
    for (const r of sko.querySelectorAll('.kjrad')) {
      const ok = (!k || r.dataset.k === k || r.dataset.k === 'unisex' || r.dataset.k === 'ukjent') && (!s || r.dataset.s.split(' ').includes(s));
      r.hidden = !ok; if (ok) treff = true;
    }
    for (const a of sko.querySelectorAll('.strl a')) a.classList.toggle('valgt', a.dataset.eu === s);
    for (const u of sko.querySelectorAll('.utsolgt')) u.hidden = Boolean(k || s);
    sko.hidden = !treff; if (treff) n++;
  }
  document.getElementById('p-svar').textContent = n ? n + ' løpesko på lager' + (s ? ' i ' + ps.selectedOptions[0].text : '') : 'Ingen løpesko på lager i den størrelsen akkurat nå.';
}
pk.addEventListener('change', filtrer); ps.addEventListener('change', filtrer); filtrer();
</script>
${UTLOPT}`;
  return { html, inne: inne.length, ute: ute.length };
}
