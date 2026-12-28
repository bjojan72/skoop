// Kjører i nettleseren. Regner ut størrelsen fra skoen løperen har, før vi viser veien til butikken.
import { storrelseIMerke, storrelseForFot, storrelserFor, anbefaling, MERKER_MED_TABELL, MERKENAVN, visEu, LENGDE } from './passform.js';

const LAGRING = 'skoop:valg';
export const lesValg = () => { try { return JSON.parse(localStorage.getItem(LAGRING)) || {}; } catch { return {}; } };

/** Størrelsen i en modell ut fra lagret sko eller fotmål. Null når merket mangler tabell. */
export function dinStr(valg, merke, modell) {
  if (!merke) return null;
  const kjonn = valg.kjonn || 'herre';
  if (valg.fotCm) return storrelseForFot(valg.fotCm * 10, merke, { modell, kjonn });
  return valg.minSko?.merke ? storrelseIMerke(valg.minSko, merke, { modell, kjonn }) : null;
}

/** Er størrelsen på lager for dette kjønnet? Unisex og ukjent kjønn teller for begge. */
export function paaLager(rader, eu, kjonn) {
  return rader.filter((r) => [kjonn, 'unisex', 'ukjent'].includes(r.k) && r.s.some((x) => Math.abs(x - eu) < 0.1));
}
const raderI = (sko) => [...sko.querySelectorAll('.kjrad')].map((el) => ({ el, k: el.dataset.k, pris: Number(el.dataset.pris), s: el.dataset.s.split(' ').filter(Boolean).map(Number) }));
const ca = (r) => `${r.anslag ? 'ca. ' : ''}${visEu(r.eu)}`;

/** Skriver svaret for én sko, og markerer størrelsen. Gir 'ja', 'nei', 'annet' eller 'ukjent'. */
export function vurder(sko, r, kjonn) {
  const rader = raderI(sko), ut = sko.querySelector('.passer');
  sko.querySelectorAll('.strl a').forEach((a) => a.classList.toggle('valgt', Boolean(r) && Math.abs(Number(a.dataset.eu) - r.eu) < 0.1 && [kjonn, 'unisex', 'ukjent'].includes(a.closest('.kjrad').dataset.k)));
  let svar = 'ukjent', tekst = '';
  if (r) {
    const treff = paaLager(rader, r.eu, kjonn), mine = rader.filter((x) => [kjonn, 'unisex', 'ukjent'].includes(x.k));
    if (treff.length) { svar = 'ja'; tekst = `Din størrelse: <b>${ca(r)}</b>. På lager, ${Math.min(...treff.map((x) => x.pris))}&nbsp;kr.`; }
    else if (!mine.length) { svar = 'annet'; tekst = `Ikke på lager for ${kjonn}.`; }
    else if (mine.every((x) => !x.s.length)) { svar = 'nei'; tekst = `Din størrelse: <b>${ca(r)}</b>. Butikken oppgir ikke EU-størrelser, så vi vet ikke om den er på lager.`; }
    else { svar = 'nei'; tekst = `Din størrelse: <b>${ca(r)}</b>. Den er ikke på lager nå.`; }
  }
  // Uten svar på størrelsen er butikklenken bare en vanlig tekstlenke, ikke den store knappen.
  sko.classList.toggle('usjekket', !r);
  if (ut) { ut.innerHTML = tekst; ut.hidden = !tekst; ut.dataset.svar = svar; }
  return svar;
}

const naermest = (l, v) => l.reduce((a, x) => (Math.abs(x - v) < Math.abs(a - v) ? x : a));
const alt = (l, valgt) => l.map(([v, t]) => `<option value="${v}"${String(v) === String(valgt) ? ' selected' : ''}>${t}</option>`).join('');

/** Prissiden: skoen din øverst, og skoene i din størrelse først. */
export function startListe() {
  const $ = (id) => document.getElementById(id), valg = lesValg();
  const s = { merke: '', str: valg.kjonn === 'dame' ? 39 : 44, passform: 'passe', ...(valg.minSko || {}), kjonn: valg.kjonn || 'herre' };
  s.merke = String(s.merke || '').toLowerCase(); if (!MERKER_MED_TABELL.includes(s.merke)) s.merke = '';
  if (!LENGDE.some(([v]) => v === s.passform)) s.passform = 'passe';
  let fraFot = Boolean(valg.fotCm), vis = false, spurt = null;
  const liste = $('prisliste'), sko = [...liste.children];
  function tegn() {
    $('v-merke').innerHTML = alt([...(s.merke ? [] : [['', 'Velg merke']]), ...MERKER_MED_TABELL.map((m) => [m, MERKENAVN[m]])], s.merke);
    $('v-kjonn').innerHTML = alt([['herre', 'Herre'], ['dame', 'Dame']], s.kjonn);
    const l = storrelserFor(s.merke, s.kjonn).filter((x) => x >= 35 && x <= 50); s.str = naermest(l, s.str);
    $('v-str').innerHTML = alt(l.map((n) => [n, visEu(n)]), s.str);
    $('v-pass').innerHTML = alt([['passe', 'Akkurat'], ['liten', 'Litt for liten'], ['stor', 'Litt for stor']], s.passform);
    const na = fraFot ? { ...valg, kjonn: s.kjonn } : { kjonn: s.kjonn, minSko: s.merke ? { ...s } : null };
    const klar = fraFot || Boolean(s.merke), tall = { ja: 0, nei: 0, annet: 0, ukjent: 0 };
    for (const el of sko) {
      const svar = vurder(el, klar ? dinStr(na, el.dataset.merke, el.dataset.modell) : null, s.kjonn); tall[svar]++;
      const iKjonn = raderI(el).some((x) => [s.kjonn, 'unisex', 'ukjent'].includes(x.k));
      el.hidden = klar && !vis && el !== spurt && (svar === 'nei' || svar === 'annet' || (svar === 'ukjent' && !iKjonn));
      el.querySelectorAll('.kjrad').forEach((r) => { r.hidden = klar && !vis && ![s.kjonn, 'unisex', 'ukjent'].includes(r.dataset.k); });
      el.style.order = el === spurt ? -1 : klar ? (svar === 'ja' ? (el.dataset.side ? 0 : 1) : svar === 'ukjent' ? 2 : 3) : (el.dataset.side ? 0 : 1);
      if (el.querySelector('.passknapp')) { el.querySelector('.passknapp').hidden = klar; el.querySelector('.etter').hidden = !klar || svar === 'ukjent'; }
      el.querySelector('.ikkestr').hidden = el.dataset.merke ? !(klar && svar === 'ukjent') : false;
      const forst = el.querySelector('.sjekkforst'); if (forst) forst.hidden = klar;
    }
    $('v-svar').innerHTML = klar ? `<b>${tall.ja} løpesko</b> er på lager i din størrelse${fraFot ? `, regnet fra foten din på ${String(valg.fotCm).replace('.', ',')} cm` : ''}. De med passformråd står først.`
      : 'Fortell hvilken løpesko du har i dag, så regner vi om og viser bare skoene som finnes i din størrelse.';
    $('v-alle').hidden = !klar; $('v-alle').textContent = vis ? 'Vis bare skoene i min størrelse' : 'Vis også skoene som ikke er i min størrelse';
  }
  const endre = (id, f) => { $(id).onchange = (e) => {
    f(e.target.value); fraFot = false; tegn(); $(id).focus({ preventScroll: true });
    if (!s.merke) return;
    // Samme lagring som på forsiden. Vi legger til, og rører ikke andre valg.
    const gml = lesValg(), samme = gml.minSko?.merke?.toLowerCase() === s.merke;
    const minSko = { plager: [], flere: [], ...(gml.minSko || {}), merke: MERKENAVN[s.merke] === 'adidas' ? 'Adidas' : MERKENAVN[s.merke], modell: samme ? gml.minSko.modell || '' : '', str: s.str, passform: s.passform };
    s.modell = minSko.modell; const a = anbefaling(minSko);
    try { localStorage.setItem(LAGRING, JSON.stringify({ ...gml, kjonn: s.kjonn, minSko, str: [a.str], bredde: a.bredde, fotCm: null })); } catch {}
  }; };
  endre('v-merke', (v) => { s.merke = v; s.modell = ''; }); endre('v-kjonn', (v) => { s.kjonn = v; }); endre('v-str', (v) => { s.str = Number(v); }); endre('v-pass', (v) => { s.passform = v; });
  // Vi trenger skoen løperen har før vi kan svare. Skoen det ble spurt om, legges øverst med svaret.
  sko.forEach((el) => { for (const k of el.querySelectorAll('.passknapp, .sjekkforst')) k.onclick = () => { spurt = el; tegn(); $('v-svar').innerHTML = `Velg skoen du har i dag, så svarer vi for <b>${el.querySelector('.skonavn').innerHTML}</b>.`; $('dinsko').scrollIntoView({ block: 'start' }); $('v-merke').focus({ preventScroll: true }); }; });
  $('v-alle').onclick = () => { vis = !vis; tegn(); };
  tegn();
}

/** Modellsiden: svaret følger omregneren, og starter med skoen løperen har lagret. */
export function startModell() {
  const f = document.getElementById('kalk'), blokk = document.querySelector('.kjop'); if (!f || !blokk) return;
  const $ = (id) => document.getElementById(id), valg = lesValg(), m = f.dataset.merke, modell = f.dataset.modell;
  const merke = String(valg.minSko?.merke || '').toLowerCase();
  if (valg.kjonn && [...$('k-kjonn').options].some((o) => o.value === valg.kjonn)) $('k-kjonn').value = valg.kjonn;
  const passer = valg.minSko && (valg.minSko.passform || 'passe') === 'passe' && !valg.minSko.flere?.length;
  if (passer && [...$('k-merke').options].some((o) => o.value === merke)) {
    $('k-merke').value = merke;
    if (![...$('k-str').options].some((o) => Number(o.value) === valg.minSko.str)) $('k-str').insertAdjacentHTML('beforeend', `<option value="${Number(valg.minSko.str)}">${visEu(Number(valg.minSko.str))}</option>`);
    $('k-str').value = String(valg.minSko.str); f.dispatchEvent(new Event('change'));
  }
  const fraSkjema = () => vurder(blokk, storrelseIMerke({ merke: $('k-merke').value, str: Number($('k-str').value), passform: 'passe' }, m, { modell, kjonn: $('k-kjonn').value }), $('k-kjonn').value);
  f.addEventListener('change', fraSkjema);
  const lagret = dinStr(valg, m, modell);
  if (lagret && !passer) vurder(blokk, lagret, valg.kjonn || 'herre'); else if (lagret) fraSkjema();
  else { blokk.classList.add('usjekket'); blokk.querySelector('.passer').innerHTML = '<b>Sjekk størrelsen din først.</b> <a href="#kalk">Velg skoen du har i dag</a>, så ser du hvilken størrelse du skal ha, og om den er på lager.'; blokk.querySelector('.passer').hidden = false; }
}
