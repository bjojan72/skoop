// Kjører i nettleseren. Regner ut størrelsen fra skoen løperen har, før vi viser veien til butikken.
import { fyllModell, fyllStr } from './modellvalg.js';
import { ingenSvar, ingenSvarTekst, storrelseIMerke, storrelseForFot, storrelserFor, anbefaling, MERKER_MED_TABELL, MERKENAVN, visEu, LENGDE } from './passform.js';

import { passerLopingen, lopingTekst } from './loping.js';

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
export function vurder(sko, r, kjonn, bareEu = false) {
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
  if (r && bareEu) tekst = tekst.replace('Din størrelse:', 'Butikken oppgir:').replace('</b>. På lager', '</b> på lager');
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
  // Underlag og bruk fra forsiden. Skoene vi mangler opplysninger om, legges etter de som passer, i stedet for å bli borte.
  const loping = lopingTekst(valg), ord = (t) => (t ? t.split(' ') : []);
  const passer = (el) => (loping ? passerLopingen({ underlag: ord(el.dataset.underlag), bruk: ord(el.dataset.bruk) }, valg) : true);
  let brukLoping = Boolean(loping);
  // Løperen har bare oppgitt en EU-størrelse. Da viser vi butikkens egne tall, og sier at de ikke er regnet om.
  let bareEu = !fraFot && !valg.minSko && valg.str?.length === 1 ? Number(valg.str[0]) : null;
  if (bareEu) s.str = bareEu;
  const liste = $('prisliste'), sko = [...liste.children];
  const skille = document.createElement('p'); skille.className = 'ikkestr'; skille.innerHTML = '<b>Disse kan vi ikke regne ut størrelsen i.</b>'; liste.append(skille);
  function tegn() {
    $('v-merke').innerHTML = alt([...(s.merke ? [] : [['', 'Velg merke']]), ...MERKER_MED_TABELL.map((m) => [m, MERKENAVN[m]])], s.merke);
    fyllModell($('v-modell'), s.merke, s.modell); $('v-modell').disabled = !s.merke;
    $('v-kjonn').innerHTML = alt([['herre', 'Herre'], ['dame', 'Dame']], s.kjonn);
    const l = storrelserFor(s.merke, s.kjonn).filter((x) => x >= 35 && x <= 50); s.str = naermest(l, s.str);
    const utenSko = !s.merke && !bareEu;
    $('v-str').innerHTML = utenSko ? '<option>Velg</option>' : alt(l.map((n) => [n, visEu(n)]), s.str); $('v-str').disabled = $('v-pass').disabled = utenSko;
    $('v-pass').innerHTML = alt([['passe', 'Akkurat'], ['liten', 'Litt for liten'], ['stor', 'Litt for stor']], s.passform);
    const na = fraFot ? { ...valg, kjonn: s.kjonn } : { kjonn: s.kjonn, minSko: s.merke ? { ...s } : null };
    const klar = fraFot || Boolean(bareEu) || Boolean(s.merke), tall = { ja: 0, nei: 0, annet: 0, ukjent: 0 };
    const plass = new Map([[skille, 2]]), lop = { ja: 0, ukjent: 0, nei: 0 };
    for (const el of sko) {
      const svar = vurder(el, !klar ? null : bareEu ? (el.dataset.merke ? { eu: bareEu } : null) : dinStr(na, el.dataset.merke, el.dataset.modell), s.kjonn, Boolean(bareEu)); tall[svar]++;
      const iKjonn = raderI(el).some((x) => [s.kjonn, 'unisex', 'ukjent'].includes(x.k));
      el.hidden = klar && !vis && el !== spurt && (svar === 'nei' || svar === 'annet' || (svar === 'ukjent' && !iKjonn));
      const p = passer(el); if (svar === 'ja') lop[p === null ? 'ukjent' : p ? 'ja' : 'nei']++;
      if (klar && brukLoping && !vis && el !== spurt && p === false) el.hidden = true;
      const ukjent = el.querySelector('.ukjentbruk'); if (ukjent) ukjent.hidden = !(klar && brukLoping && p === null);
      el.querySelectorAll('.kjrad').forEach((r) => { r.hidden = klar && !vis && ![s.kjonn, 'unisex', 'ukjent'].includes(r.dataset.k); });
      plass.set(el, el === spurt ? -1 : klar ? (svar === 'ja' ? (brukLoping && p !== true ? 1.5 : el.dataset.side ? 0 : 1) : svar === 'ukjent' ? 3 : 4) : (el.dataset.side ? 0 : 1));
      if (el.querySelector('.passknapp')) { el.querySelector('.passknapp').hidden = klar; el.querySelector('.etter').hidden = !klar || svar === 'ukjent'; }
      el.querySelector('.ikkestr').hidden = el.dataset.merke ? !(klar && svar === 'ukjent') : false;
      const forst = el.querySelector('.sjekkforst'); if (forst) forst.hidden = klar;
    }
    // Rekkefølgen i dokumentet er den samme som på skjermen, så skjermleser og tastatur følger med.
    const na2 = [...liste.children], ny = [...sko, skille].sort((a, b) => plass.get(a) - plass.get(b));
    if (ny.some((el, i) => el !== na2[i])) liste.append(...ny);
    skille.hidden = !klar || !sko.some((el) => !el.hidden && el.querySelector('.passer').dataset.svar === 'ukjent');
    $('v-svar').innerHTML = bareEu ? `<b>${tall.ja} løpesko</b> er på lager i ${visEu(bareEu)}. Vi har ikke regnet om mellom merkene. Velg skoen du har i dag, så blir svaret sikrere.` : klar ? `<b>${tall.ja || 'Ingen'} løpesko</b> er på lager i din størrelse${fraFot ? `, regnet fra foten din på ${String(valg.fotCm).replace('.', ',')} cm` : ''}.${tall.ja ? ' De med passformråd står først.' : ''}`
      : 'Fortell hvilken løpesko du har i dag, så regner vi om og viser bare skoene som finnes i din størrelse.';
    $('v-bred').hidden = !klar || !(fraFot ? valg.fotform?.includes('bred') : valg.bredde === 'bred');
    const felt = $('v-loping'); felt.hidden = !klar || !loping || vis;
    felt.querySelector('p').innerHTML = brukLoping ? `<b>${lop.ja || 'Ingen'} av dem passer til ${loping}.</b>${lop.ukjent ? ` ${lop.ukjent} til står etterpå, fordi vi mangler opplysninger om dem.` : ''}` : `Viser alle, ikke bare for ${loping}.`;
    felt.querySelector('button').textContent = brukLoping ? 'Vis alle i min størrelse' : `Vis bare for ${loping}`;
    $('v-alle').hidden = !klar; $('v-alle').textContent = vis ? 'Vis bare skoene i min størrelse' : 'Vis også skoene som ikke er i min størrelse';
  }
  const endre = (id, f) => { $(id).onchange = (e) => {
    f(e.target.value);
    // Bytter løperen bare mellom dame og herre, gjelder fotlengden eller EU-størrelsen fortsatt.
    if (id === 'v-merke') { fraFot = false; bareEu = null; } else if (id === 'v-str' && bareEu) bareEu = s.str; else if (id === 'v-pass' || id === 'v-modell' || id === 'v-str') fraFot = false;
    tegn(); $(id).focus({ preventScroll: true });
    if (fraFot || bareEu) { try { localStorage.setItem(LAGRING, JSON.stringify({ ...lesValg(), kjonn: s.kjonn, ...(bareEu ? { str: [bareEu] } : {}) })); } catch {} return; }
    if (!s.merke) return;
    // Samme lagring som på forsiden. Vi legger til, og rører ikke andre valg.
    const gml = lesValg();
    const minSko = { plager: [], flere: [], ...(gml.minSko || {}), merke: MERKENAVN[s.merke], modell: s.modell || '', str: s.str, passform: s.passform };
    const a = anbefaling(minSko);
    try { localStorage.setItem(LAGRING, JSON.stringify({ ...gml, kjonn: s.kjonn, minSko, str: [a.str], bredde: a.bredde, fotCm: null })); } catch {}
  }; };
  endre('v-merke', (v) => { s.merke = v; s.modell = ''; }); endre('v-modell', (v) => { s.modell = v; }); endre('v-kjonn', (v) => { s.kjonn = v; }); endre('v-str', (v) => { s.str = Number(v); }); endre('v-pass', (v) => { s.passform = v; });
  // Vi trenger skoen løperen har før vi kan svare. Skoen det ble spurt om, legges øverst med svaret.
  sko.forEach((el) => { for (const k of el.querySelectorAll('.passknapp, .sjekkforst')) k.onclick = () => { spurt = el; tegn(); $('v-svar').innerHTML = `Velg skoen du har i dag, så svarer vi for <b>${el.querySelector('.skonavn').innerHTML}</b>.`; $('dinsko').scrollIntoView({ block: 'start' }); $('v-merke').focus({ preventScroll: true }); }; });
  $('v-loping').querySelector('button').onclick = () => { brukLoping = !brukLoping; tegn(); };
  $('v-alle').onclick = () => { vis = !vis; tegn(); };
  tegn();
}

/** Skoen som står i omregneren på modellsiden. */
const iSkjema = () => { const v = (id) => document.getElementById(id).value; return { merke: v('k-merke'), modell: v('k-modell'), str: Number(v('k-str')), passform: v('k-pass') }; };

/** Omregneren på modellsiden. Bruker skoen eller foten som er lagret. Uten den spør vi, i stedet for å gjette på en sko. */
export function startKalk() {
  const f = document.getElementById('kalk'), $ = (id) => document.getElementById(id), valg = lesValg(), m = f.dataset.merke, modell = f.dataset.modell;
  const merke = String(valg.minSko?.merke || '').toLowerCase(), min = valg.minSko;
  const vis = (r, fra) => { $('k-svar').innerHTML = `Prøv denne størrelsen først i ${modell}: <b>${ca(r)}</b>${fra ? `<br><small>${fra}</small>` : ''}`; };
  const str = (onsket) => ($('k-merke').value ? fyllStr($('k-str'), $('k-merke').value, $('k-kjonn').value, onsket) : $('k-str').replaceChildren());
  function regn() {
    const tom = !$('k-merke').value; $('k-modell').disabled = $('k-str').disabled = $('k-pass').disabled = tom;
    if (tom) { $('k-svar').textContent = 'Velg skoen du har, så regner vi ut størrelsen.'; return; }
    const min = iSkjema(), til = { modell, kjonn: $('k-kjonn').value };
    const r = storrelseIMerke(min, m, til);
    if (r) vis(r); else $('k-svar').textContent = ingenSvarTekst(ingenSvar(min, m, til), m, til.kjonn);
  }
  f.addEventListener('change', (e) => {
    if (e.target.id === 'k-merke') { fyllModell($('k-modell'), $('k-merke').value); str($('k-str').value); }
    if (e.target.id === 'k-kjonn') str();
    regn();
  });
  const rettKjonn = !valg.kjonn || [...$('k-kjonn').options].some((o) => o.value === valg.kjonn);
  if (valg.kjonn && rettKjonn) $('k-kjonn').value = valg.kjonn;
  // Skjemaet viser én sko. Har løperen lagret flere, vises den første, og svaret under er regnet fra alle til noe endres.
  const iFeltene = rettKjonn && !valg.fotCm && min && [...$('k-merke').options].some((o) => o.value === merke && merke), enkel = iFeltene && !min.flere?.length;
  if (iFeltene) { $('k-merke').value = merke; fyllModell($('k-modell'), merke, min.modell); str(min.str); if (LENGDE.some(([v]) => v === min.passform)) $('k-pass').value = min.passform; } else fyllModell($('k-modell'), '');
  regn();
  // Skjemaet står tomt fordi vi ikke kan svare for den profilen løperen har lagret. Da sier vi hvorfor, og at ingenting er borte.
  const harProfil = valg.fotCm || min?.merke, grunn = !enkel && harProfil && ingenSvar(valg.fotCm ? { fotMm: valg.fotCm * 10, passform: 'passe' } : min, m, { modell, kjonn: valg.kjonn || 'herre' });
  if (grunn) $('k-svar').textContent = `${ingenSvarTekst(grunn, m, valg.kjonn)} ${valg.fotCm ? 'Fotmålet ditt' : 'Skoen din'} er fortsatt lagret.`;
  const r = !enkel && rettKjonn && dinStr(valg, m, modell);
  if (r) vis(r, valg.fotCm ? `Regnet fra foten din på ${String(valg.fotCm).replace('.', ',')} cm.` : `Regnet fra ${MERKENAVN[merke]} ${visEu(min.str)}${{ liten: ', som er litt for liten', stor: ', som er litt for stor' }[min.passform] || ''}${min.flere?.length ? ' og de andre skoene dine' : ''}.`);
}

/** Butikkboksen på modellsiden: svaret følger omregneren, og starter med det løperen har lagret. */
export function startModell() {
  const f = document.getElementById('kalk'), blokk = document.querySelector('.kjop'); if (!f || !blokk) return;
  const $ = (id) => document.getElementById(id), valg = lesValg(), m = f.dataset.merke, modell = f.dataset.modell;
  const fraSkjema = () => vurder(blokk, storrelseIMerke(iSkjema(), m, { modell, kjonn: $('k-kjonn').value }), $('k-kjonn').value);
  f.addEventListener('change', fraSkjema);
  const lagret = dinStr(valg, m, modell);
  if (lagret) vurder(blokk, lagret, valg.kjonn || 'herre');
  else { blokk.classList.add('usjekket'); blokk.querySelector('.passer').innerHTML = '<b>Sjekk størrelsen din først.</b> <a href="#kalk">Velg skoen du har i dag</a>, så ser du hvilken størrelse du bør prøve, og om den er på lager.'; blokk.querySelector('.passer').hidden = false; }
}
