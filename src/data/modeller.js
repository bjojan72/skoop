import { MODELLKATALOG } from '../../data/modellkatalog.js';
import { MODELLPASSFORM, MERKEPASSFORM } from '../../data/modellpassform.js';
// Støtte per modell: nøytral eller stabil, slik merkene selv plasserer skoen.
// Stabile sko er laget for løpere som overpronerer. Løpere som underpronerer (supinerer)
// eller har nøytralt steg bruker nøytrale sko. Modeller vi ikke kjenner får ingen merking,
// for vi gjetter ikke.
const STABIL = [
  /gel[- ]?kayano/, /\bgt[- ]?(1000|2000)\b/,            // Asics
  /adrenaline/, /\bgts\b/, /\bbeast\b/, /addiction/,      // Brooks
  /arahi/, /gaviota/,                                     // Hoka
  /\bguide\b/, /hurricane/, /tempus/,                     // Saucony
  /\b860\b/, /vongo/,                                     // New Balance
  /structure/,                                            // Nike
  /wave inspire/, /wave horizon/,                         // Mizuno
];
const NOYTRAL = [
  /nimbus/, /novablast/, /cumulus/, /superblast/, /megablast/,
  /ghost/, /glycerin/, /clifton/, /bondi/, /\bmach\b/, /speedgoat/,
  /cloudmonster/, /endorphin/, /triumph/, /\bride\b/, /kinvara/,
  /adizero/, /pegasus/, /vomero/, /\b1080\b/, /\b880\b/, /rebel/,
];

/** 'stabil', 'noytral' eller null når vi ikke kjenner modellen. */
// Butikkene skriver «43.5». På norsk heter det «43,5».
export const norskStr = (t) => (/^\d+\.\d+$/.test(String(t ?? '')) ? String(t).replace('.', ',') : t);

export function stotteFor(tittel = '') {
  const t = tittel.toLowerCase();
  if (STABIL.some((r) => r.test(t))) return 'stabil';
  if (NOYTRAL.some((r) => r.test(t))) return 'noytral';
  // Ellers det merket selv oppgir på produktsiden, når vi har lest den.
  return katalograd(tittel)?.stotte ?? null;
}

// Steget til løperen, og hvilken skotype det gir.
export const STEG = [
  ['', 'Alle'],
  ['noytral', 'Nøytral'],
  ['over', 'Overpronerer'],
  ['under', 'Supinerer'],
];
export const STOTTE_FOR_STEG = { under: 'noytral', noytral: 'noytral', over: 'stabil' };
export const STEGTEKST = {
  under: 'Viser nøytrale sko. Det er de som anbefales når du supinerer, gjerne med god demping.',
  noytral: 'Viser nøytrale sko.',
  over: 'Viser stabile sko, laget for deg som overpronerer.',
};

// Underlag og bruk per modell, slik merkene selv plasserer skoen. Modeller vi ikke kjenner
// får ingen merking og faller ut når løperen filtrerer, for vi gjetter ikke.
export const UNDERLAG = [
  ['', 'Alle'], ['vei', 'Asfalt, grus og mølle'], ['sti', 'Sti og lett terreng'], ['fjell', 'Teknisk terreng og fjell'],
  ['myr', 'Gjørme og myr'], ['vinter', 'Snø og is'], ['bane', 'Bane'],
];
export const BRUK = [
  ['', 'Alle'], ['daglig', 'Daglig trening'], ['rolig', 'Rolige turer'], ['lang', 'Lange turer og maraton'],
  ['tempo', 'Intervall og tempo'], ['konk', 'Konkurranse'], ['ultra', 'Ultraløp'], ['hverdag', 'Hverdag og gange'], ['hybrid', 'Hybrid: løping og styrke'],
];
const V = ['vei'];
const KATALOG = [
  // Hoka
  [/speedgoat/, ['sti', 'fjell'], ['daglig', 'lang', 'ultra']],
  [/clifton/, V, ['daglig', 'rolig', 'hverdag']],
  [/bondi/, V, ['daglig', 'rolig', 'hverdag']],
  [/\bmach\b/, V, ['daglig', 'tempo']],
  [/arahi/, V, ['daglig', 'hverdag']],
  // Asics
  [/novablast/, V, ['daglig', 'tempo', 'lang']],
  [/superblast/, V, ['daglig', 'tempo', 'lang']],
  [/gel[- ]?nimbus/, V, ['daglig', 'rolig', 'lang', 'hverdag']],
  [/gel[- ]?kayano/, V, ['daglig', 'rolig', 'lang', 'hverdag']],
  [/\bgt[- ]?2000\b/, V, ['daglig']],
  // Brooks
  [/ghost/, V, ['daglig', 'hverdag']],
  [/glycerin/, V, ['daglig', 'rolig', 'lang', 'hverdag']],
  [/adrenaline/, V, ['daglig', 'hverdag']],
  // Saucony
  [/endorphin speed/, V, ['tempo', 'konk', 'lang']],
  [/triumph/, V, ['daglig', 'rolig', 'lang']],
  [/\bride\b/, V, ['daglig']],
  [/\bguide\b/, V, ['daglig']],
  // adidas
  [/adizero evo sl/, V, ['daglig', 'tempo']],
  [/adizero boston/, V, ['tempo', 'lang']],
  // Nike
  [/pegasus/, V, ['daglig', 'hverdag']],
  [/vomero/, V, ['daglig', 'rolig', 'lang']],
  // New Balance
  [/\b1080\b/, V, ['daglig', 'rolig', 'lang']],
  [/\b880\b/, V, ['daglig', 'hverdag']],
  // On
  [/cloudmonster/, V, ['daglig', 'rolig', 'lang']],
];

// «9+» er en egen modell hos Altra, ikke det samme som «9». Plusstegnet skrives derfor ut.
// Northug og Ezinne skriver størrelsesspennet i navnet («UP 30 (41-46)»). Det tas bort, så det ikke leses som en versjon.
const rens = (t) => ` ${String(t).toLowerCase().replace(/\(?\b3\d\s?[-–]\s?4\d\b\)?|\(?\b4\d\s?[-–]\s?4\d\b\)?/g, ' ').replace(/(\d)\s?(\+|plus\b)/g, '$1 pluss ').replace(/ä/g, 'a').replace(/í/g, 'i').replace(/inov-8/g, 'inov8').replace(/[^a-z0-9æøå]+/g, ' ').trim()} `;
// Icebug, La Sportiva og Craft skriver kjønnet midt i navnet («Pytho6 M BUGrip», «Myr Women's BUGrip»). Det flyttes bakerst, så modellnavnet henger sammen.
function norm(tekst) {
  const t = rens(tekst);
  if (!/^ (icebug|la sportiva|craft|inov8|nnormal) /.test(t)) return t;
  const kjonn = / (women s|womens|woman|w|dame) /.test(t) ? 'dame ' : / (men s|mens|man|m|herre) /.test(t) ? 'herre ' : '';
  return t.replace(/ (women s|womens|woman|men s|mens|man|w|m|dame|herre)(?= )/g, '').replace(/ gore tex /g, ' gtx ').replace(/ (pytho|acceleritas)(\d)/g, ' $1 $2') + kjonn;
}
const utenVersjon = (m) => m.replace(/\s+v?\d+(\.\d+)?$/i, '');
const RADER = MODELLKATALOG.map((r) => ({ ...r, hel: norm(`${r.merke} ${r.modell}`), familie: norm(`${r.merke} ${utenVersjon(r.modell)}`) }));

/**
 * Raden i merkekatalogen for en tittel. Nøyaktig modell og versjon går foran. Finnes ikke versjonen,
 * brukes samme modellfamilie, for merkene flytter sjelden en modell mellom underlag og bruk.
 * Lengste treff vinner, så «Pegasus Trail» ikke blir til «Pegasus».
 */
export function katalograd(tittel = '') {
  // Samarbeid skrives «PUMA x HYROX», mens modellen heter «HYROX …» hos oss.
  const t = norm(tittel).replace(' x hyrox ', ' hyrox ').replace(' activate nitro training hyrox ', ' hyrox activate nitro ');
  const lengst = (felt) => RADER.filter((r) => t.includes(r[felt])).sort((a, b) => b[felt].length - a[felt].length)[0];
  return lengst('hel') || lengst('familie') || null;
}

/**
 * Merkets eget størrelsesråd for akkurat denne modellen og versjonen, eller null.
 * Versjonen må stemme: «Cloudmonster 2» treffer ikke «Cloudmonster 3», og «Pegasus 4» treffer ikke «Pegasus 41».
 */
export function passformFor(tittel = '') {
  const t = norm(tittel);
  const kjonn = / dame /.test(t) ? 'dame' : / herre /.test(t) ? 'herre' : '';
  const r = MODELLPASSFORM.filter((x) => (!x.kjonn || x.kjonn === kjonn) && new RegExp(` ${norm(`${x.merke} ${x.modell}`).trim()}(?![0-9a-z])(?! [0-9])`).test(t))
    .sort((a, b) => b.modell.length - a.modell.length)[0];
  if (!r || r.ingen) {
    const m = MERKEPASSFORM.find((x) => t.startsWith(norm(x.merke)) && (!x.kjonn || x.kjonn === kjonn));
    return m ? { halv: null, tekst: m.merknad, sitat: m.sitat, kilde: m.kilde, generelt: true } : null;
  }
  const tekst = r.merknad ? r.merknad : r.halv > 0 ? `${r.merke} anbefaler en halv størrelse opp på denne modellen`
    : r.halv < 0 ? `${r.merke} anbefaler en halv størrelse ned på denne modellen`
    : r.halv === 0 ? `${r.merke} sier at modellen er normal i størrelsen` : r.merknad;
  return { halv: r.halv, tekst, sitat: r.sitat, kilde: r.kilde };
}

/** { underlag: [...], bruk: [...] } eller null når vi ikke kjenner modellen. Merkets egne ord går foran vår liste. */
export function egenskaperFor(tittel = '') {
  const t = tittel.toLowerCase();
  const rad = KATALOG.find(([r]) => r.test(t));
  const k = katalograd(tittel);
  const underlag = k?.underlag.length ? k.underlag : rad?.[1], bruk = k?.bruk.length ? k.bruk : rad?.[2];
  return underlag || bruk ? { underlag: underlag ?? null, bruk: bruk ?? null } : null;
}
