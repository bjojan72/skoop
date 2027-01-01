// Tegner Skoop-skoen med sålehøyde og dropp fra tallene til modellen. Brukes av sammenligningssiden.
// Skoen er vår egen tegning. Den brukes bare til forklaring, aldri i et butikktilbud.
import { BAKKE, FARGER, FORFOT, HAEL, PER_MM, TYPER } from '../data/skoopsko.js';
import { MANGLER, navnFor, tall } from './sammenlign.js';
import { voks } from './skoopsko-vekst.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mm = (v) => (v == null ? MANGLER : `${tall(v)} mm`);
const y = (hoyde) => BAKKE - hoyde * PER_MM;
/** Verdien ved x på den rette linjen gjennom hælpunktet og forfotpunktet. */
const linje = (x, hael, forfot) => hael + ((forfot - hael) * (x - HAEL.x)) / (FORFOT.x - HAEL.x);

/** Hvilken sko modellen får. Mangler vi underlaget, eller er det en banesko, får den ingen. */
export function typeFor(underlag = [], bruk = []) {
  if (underlag.includes('vei')) return bruk.includes('konk') && bruk.every((b) => b === 'konk' || b === 'tempo') ? 'konkurranse' : 'trening';
  return underlag.some((u) => ['sti', 'fjell', 'myr'].includes(u)) && !underlag.includes('bane') ? 'terreng' : null;
}
export const typeTilVisning = (type, lokalt = false) => {
  const t = TYPER[type];
  return t && (t.status === 'godkjent' || (lokalt && t.status === 'prove')) ? t : null;
};

/** Høydene skoen tegnes med. Det som mangler, tegnes som standard, og da får det ingen pil. */
export function hoyder({ hael, dropp }) {
  const h = hael ?? HAEL.mm;
  return { hael: h, forfot: h - (dropp ?? HAEL.mm - FORFOT.mm) };
}

/**
 * Hvor langt et punkt i tegningen flyttes. Over sålekanten følger alt kanten, så overdelen beholder formen.
 * Under kanten strekkes skummet jevnt ned til bunn, som ligger fast. Alle lag følger samme regel, så det kan ikke bli glipe.
 */
export function flytt(x, hoyde, bunn = BAKKE) {
  const kant = linje(x, y(HAEL.mm), y(FORFOT.mm)), ny = linje(x, y(hoyde.hael), y(hoyde.forfot));
  return { kant, opp: ny - kant, strekk: Math.max(0.02, (bunn - ny) / (bunn - kant)) };
}

/** Øverste punkt som trengs for å få plass til alle skoene, så de står på samme bakke og i samme målestokk. */
export const toppFor = (sko) => Math.min(...sko.map(({ type, hoyde }) => TYPER[type].topp + Math.min(flytt(HAEL.x, hoyde).opp, flytt(FORFOT.x, hoyde).opp))) - 12;

const pil = (x, fra, til) => `<path d="M${x} ${fra}V${til}M${x - 13} ${fra + 15}L${x} ${fra}l13 15M${x - 13} ${til - 15}L${x} ${til}l13 -15"/>`;
// Dropp er bare noen få millimeter, så pilene peker utenfra og inn mot de to nivåene.
const droppil = (x, fra, til) => `<path d="M${x} ${fra - 58}V${fra - 5}M${x - 13} ${fra - 20}L${x} ${fra - 5}l13 -15M${x} ${til + 42}V${til + 5}M${x - 13} ${til + 20}L${x} ${til + 5}l13 15"/>`;

/** Pilene over tegningen. Mangler tallet fra merket, tegnes ingen pil. */
export function piler(mal) {
  const h = hoyder(mal), hael = y(h.hael), forfot = y(h.forfot);
  const hoyde = mal.hael == null ? '' : `<g class="hoyde">${pil(HAEL.x, hael + 8, BAKKE - 12)}<text x="${HAEL.x + 34}" y="${(hael + BAKKE) / 2 + 24}">${mm(mal.hael)}</text></g>`;
  const dropp = !mal.dropp ? '' : `<g class="dropp"><path class="sikte" d="M${HAEL.x} ${hael}H${FORFOT.x + 60}"/>${droppil(FORFOT.x, hael, forfot)}<text x="${FORFOT.x + 26}" y="${hael - 18}">${mm(mal.dropp)}</text></g>`;
  return hoyde + dropp;
}

/**
 * Hele delen med overskrift. Tom når en av skoene ikke har noen tegning, så ingen sko blir stående uten.
 * Tom også når ingen av dem har hælhøyde, for da ville vi bare vist like, høye såler.
 */
export function skoopsko(sko, kjonn, lokalt = false) {
  if (sko.some((s) => !typeTilVisning(s.type, lokalt)) || sko.every((s) => s[kjonn].hael == null)) return '';
  const navn = navnFor(sko), topp = Math.round(toppFor(sko.map((s) => ({ type: s.type, hoyde: hoyder(s[kjonn]) })))), h = BAKKE + 12 - topp;
  const figurer = sko.map((s, i) => `<figure><figcaption><small>${esc(s.navn)}</small>${esc(navn[i])}</figcaption>`
    + `<div class="tegning" aria-hidden="true" style="aspect-ratio:1340/${h}"><canvas data-type="${s.type}" data-hael="${hoyder(s[kjonn]).hael}" data-forfot="${hoyder(s[kjonn]).forfot}" data-topp="${topp}" data-farge="${i}"></canvas>`
    + `<svg viewBox="130 ${topp} 1340 ${h}">${piler(s[kjonn])}</svg></div>`
    + `<dl><div><dt>Hæl</dt><dd>${mm(s[kjonn].hael)}</dd></div><div><dt>Dropp</dt><dd>${mm(s[kjonn].dropp)}</dd></div></dl>${s[kjonn].hael == null ? '<p>Hælhøyden mangler, så sålen er tegnet i standard høyde.</p>' : ''}</figure>`);
  return `<h2>Hælhøyde og dropp</h2><div class="skoopsko">${figurer.join('')}</div><p class="kildelinje">Dropp er hvor mye høyere hælen ligger enn forfoten. Skoen er vår egen tegning, ikke modellen. Bare sålehøyden og droppet følger tallene.</p>`;
}

const lastet = {};
const last = (fil) => (lastet[fil] ??= new Promise((ok, feil) => { const b = new Image(); b.onload = () => ok(b); b.onerror = feil; b.src = `/grafikk/modeller/${fil}.webp`; }));

/** Bytter korall mot en annen farge. Lisser og kant er blå og blir som de er. Gjelder bare overdelen. */
export function fargelegg(piksler, farge) {
  for (let i = 0; i < piksler.length; i += 4) {
    const [r, g, b] = [piksler[i], piksler[i + 1], piksler[i + 2]], del = Math.min(1, Math.max(0, (r - b - 5) / 35));
    if (!del) continue;
    const lys = (0.3 * r + 0.59 * g + 0.11 * b) / 142;
    for (let j = 0; j < 3; j++) piksler[i + j] += (Math.min(255, farge[j] * lys) - piksler[i + j]) * del;
  }
}

/**
 * Yttersålen i hver kolonne: topp er oversiden, jevnet ut, dypest er det laveste oversiden når rett
 * ved siden av, og bunn er laveste knast i nærheten.
 * Utenfor sålen gjelder nærmeste kolonne.
 */
export function yttersaaleform(piksler, bredde, hoyde, naer = 40) {
  const rad = [];
  for (let x = 0; x < bredde; x++) {
    let topp = null, bunn = null;
    for (let r = 0; r < hoyde; r++) if (piksler[(r * bredde + x) * 4 + 3] > 127) { topp ??= r; bunn = r; }
    rad.push(topp == null ? null : { topp, bunn });
  }
  const forst = rad.findIndex(Boolean), sist = rad.findLastIndex(Boolean), hel = rad.map((r, x) => r ?? rad[x < forst ? forst : sist]);
  const rundt = (l, x, n) => l.slice(Math.max(0, x - n), x + n + 1), snitt = (l) => l.reduce((a, v) => a + v, 0) / l.length;
  const lavest = hel.map((_, x) => Math.max(...rundt(hel, x, naer).map((r) => r.bunn)));
  return hel.map((_, x) => ({ topp: snitt(rundt(hel, x, 3).map((r) => r.topp)), dypest: Math.max(...rundt(hel, x, 3).map((r) => r.topp)), bunn: snitt(rundt(lavest, x, naer / 2)) }));
}

const pause = () => new Promise((f) => setTimeout(f));

/** Tegner alle skoene som nettopp er lagt inn på siden. Én om gangen, med pust imellom, så siden svarer mens vi tegner. Så vises alle samtidig. */
export async function tegnSkoopsko(rot) {
  const alle = [...rot.querySelectorAll('.skoopsko canvas')];
  const tegnAlle = async () => {
    const lagene = await Promise.all(alle.map((c) => Promise.all(TYPER[c.dataset.type].lag.map((l) => last(`skoop-${c.dataset.type}-${l}`)))));
    for (const [i, c] of alle.entries()) {
      const { type, topp, farge } = c.dataset, hoyde = { hael: Number(c.dataset.hael), forfot: Number(c.dataset.forfot) };
      await pause();
      if (!c.isConnected) return; // Leseren har valgt en annen sko i mellomtiden.
      tegn(c, { lag: lagene[i], bunn: TYPER[type].bunn, hoyde, topp: Number(topp), farge: FARGER[farge] });
    }
    for (const c of alle) { voks(c.parentElement); c.parentElement.classList.add('klar'); }
  };
  await tegnAlle().catch(() => { for (const d of rot.querySelectorAll('.skoopsko .tegning')) d.remove(); });
}

/** lag er bildene bakfra og fram: overdel, skum og eventuelt yttersåle med knaster. */
export function tegn(c, { lag: [overdel, skum, yttersaale], bunn, hoyde, topp, farge }) {
  const s = skum.naturalWidth / 1600, hel = skum.naturalHeight, venstre = Math.round(130 * s), t = c.getContext('2d');
  const h0 = flytt(0, hoyde, bunn), h1 = flytt(1600, hoyde, bunn);
  c.width = Math.round(1340 * s); c.height = Math.round((BAKKE + 12 - topp) * s);
  const kolonner = [...Array(c.width).keys()].map((i) => ({ x: i + venstre, ...flytt((i + venstre) / s, hoyde, bunn) }));
  let side = null;
  if (yttersaale) {
    const m = Object.assign(document.createElement('canvas'), { width: yttersaale.naturalWidth, height: hel }).getContext('2d');
    m.drawImage(yttersaale, 0, 0);
    side = yttersaaleform(m.getImageData(0, 0, yttersaale.naturalWidth, hel).data, yttersaale.naturalWidth, hel);
  }
  // Ny høyde i bildet for et punkt under sålekanten.
  const ned = (k, r) => (bunn - topp) * s - (bunn * s - r) * k.strekk;
  // Knastene beholder formen. Hver kolonne følger undersiden av skummet, eller overdelen der tåkanten går opp.
  // På lave sko ville tåknastene havnet under bakken. De stopper der, og tåkanten dekker da litt mer av skoen.
  const flyttSaale = (k) => {
    const { topp: r, bunn: lavest } = side[k.x], ny = r > k.kant * s ? ned(k, r) : r + (k.opp - topp) * s;
    return Math.min(ny - r, Math.max(0, BAKKE * s - lavest) - topp * s);
  };
  const tegnLag = (bilde) => {
    for (const k of kolonner) {
      const fra = Math.floor(k.kant * s), til = side ? Math.min(hel, side[k.x].dypest + 2) : hel;
      if (til <= fra) continue;
      // Bak yttersålen går skummet litt lenger ned, så avrunding aldri gir en glipe.
      const y0 = ned(k, fra), y1 = side ? Math.min(ned(k, til) + 5, side[k.x].dypest + flyttSaale(k) + 5) : ned(k, til);
      if (y1 > y0) t.drawImage(bilde, k.x, fra, 1, til - fra, k.x - venstre, y0, 1, y1 - y0);
    }
    // Over kanten flyttes alt samlet, med samme skråstilling som kanten.
    t.save();
    t.setTransform(1, (h1.opp - h0.opp) / 1600, 0, 1, -venstre, (h0.opp - topp) * s);
    t.beginPath(); t.moveTo(0, 0); t.lineTo(1600 * s, 0); t.lineTo(1600 * s, (h1.kant + 1) * s); t.lineTo(0, (h0.kant + 1) * s); t.clip();
    t.drawImage(bilde, 0, 0);
    t.restore();
  };
  tegnLag(overdel);
  if (farge) { const p = t.getImageData(0, 0, c.width, c.height); fargelegg(p.data, farge); t.putImageData(p, 0, 0); }
  tegnLag(skum);
  if (yttersaale) for (const k of kolonner) t.drawImage(yttersaale, k.x, 0, 1, hel, k.x - venstre, flyttSaale(k), 1, hel);
}
