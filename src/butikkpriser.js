// Henter pris og lager fra Sportsmagasinet (Circlewise) og lagrer løpeskoene i data/butikkpriser.json.
// Kjør: npm run butikkpriser   Adressen ligger bare i miljøvariabelen FEED_SPORTSMAGASINET, aldri i koden eller loggen.
import { VIS_PRISER } from './brytere.js';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { BUTIKKMODELLER } from '../data/butikkmodeller.js';
import { MODELLKATALOG } from '../data/modellkatalog.js';
import { tolkStorrelse } from './normaliser/storrelse.js';
import { tilKroner } from './normaliser/vare.js';

const FIL = new URL('../data/butikkpriser.json', import.meta.url);
const LENKEVERT = 'c.trackmytarget.com';
// Ord rett etter modellnavnet som betyr at det er en annen utgave enn vår.
const ANNEN_UTGAVE = /^(gtx|gore|g-tx|wide|bred|mid|hike|wp|waterproof|shield|pro|max|plus|lite|evo|sl|gs|ps|junior|jr|j|trail|speed|elite|stable|high|low|boa|v\d+)\b/i;
const BARN = /\b(barn|junior|jr|gs|ps|kids)\b/i;

export function lesProdukter(xml) {
  return [...xml.matchAll(/<product>([\s\S]*?)<\/product>/g)].map(([, p]) => {
    const f = (navn) => {
      const m = p.match(new RegExp(`<${navn}>([\\s\\S]*?)</${navn}>`));
      return m ? dekod(m[1].trim().replace(/^<!\[CDATA\[|\]\]>$/g, '')).replace(/\\/g, '').replace(/\s+/g, ' ').trim() : '';
    };
    return { navn: f('name'), merke: f('brand'), str: f('size'), farge: f('color'), pris: f('price'), lager: f('availability') === 'in_stock', kategori: f('categories'), beskrivelse: f('description'), lenke: f('product_url') };
  });
}

const dekod = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&');
const flat = (s) => ` ${s.toLowerCase().replace(/\+/g, ' pluss ').replace(/[^a-z0-9æøå.]+/g, ' ').trim()} `;

// Butikken skriver merket to ganger: «Hoka Hoka M CLIFTON 10 Blå 45». Vi beholder det én gang.
export function ryddNavn(p) {
  const m = p.merke.toLowerCase();
  let n = p.navn;
  while (m && n.toLowerCase().startsWith(`${m} ${m}`)) n = n.slice(m.length + 1);
  return n;
}

export function finnModell(p, katalog = MODELLKATALOG) {
  const navn = ryddNavn(p);
  if (BARN.test(navn) || /> Barn/.test(p.kategori)) return null;
  const egen = BUTIKKMODELLER.find(([re]) => re.test(navn));
  // Navnet er likt vårt når modellen har fått egen side. Butikken skriver det av og til annerledes («XA Pro V9» for «XA Pro 3D V9»).
  if (egen) return { egen: katalog.some((r) => `${r.merke} ${r.modell}` === egen[1]), navn: egen[1] };
  const merke = p.merke.toLowerCase(), n = flat(navn);
  const treff = katalog.filter((r) => r.merke.toLowerCase() === merke && n.includes(flat(r.modell)))
    .sort((a, b) => b.modell.length - a.modell.length)[0];
  if (!treff) return null;
  const etter = n.slice(n.indexOf(flat(treff.modell)) + flat(treff.modell).length);
  return ANNEN_UTGAVE.test(etter) ? null : { egen: true, navn: `${treff.merke} ${treff.modell}` };
}

// «Altra M Experience Flow 3 Dame» er en damesko, så hele ord går foran bokstaven M eller W.
export function finnKjonn(p) {
  const n = ryddNavn(p);
  for (const t of [n, p.kategori]) {
    if (/\bunisex\b/i.test(t)) return 'unisex';
    if (/\b(dame|damesko|women|woman|wmn)\b/i.test(t)) return 'dame';
    if (/\b(herre|herresko|men|man)\b/i.test(t)) return 'herre';
    if (t === n && /\bW\b/.test(n)) return 'dame';
    if (t === n && /\bM\b/.test(n)) return 'herre';
  }
  return 'ukjent';
}

// Noen størrelser kommer som «39,33333333». Tall uten EU, som «10,5», gjetter vi aldri på.
export function finnStorrelse(s) {
  const d = s.match(/^(\d{2})[.,](3{3,}|6{3,}7?)$/);
  return tolkStorrelse(d ? `${d[1]} ${d[2][0] === '3' ? '1/3' : '2/3'}` : s).eu;
}

const farge = (s) => (/^[a-zæøå][a-zæøå -]*$/i.test(s) ? s.toLowerCase() : '');
const trygg = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && x.hostname === LENKEVERT; } catch { return false; } };

export function lagPriser(xml, hentet, katalog = MODELLKATALOG) {
  const modeller = new Map(), ukjente = new Set();
  for (const p of lesProdukter(xml)) {
    const m = finnModell(p, katalog), kroner = tilKroner(p.pris);
    if (!m) { if (/løpesko/i.test(p.navn) && !BARN.test(p.navn)) ukjente.add(ryddNavn(p)); continue; }
    if (!kroner || !trygg(p.lenke)) continue;
    const kjonn = finnKjonn(p), f = farge(p.farge), eu = finnStorrelse(p.str);
    if (!modeller.has(m.navn)) modeller.set(m.navn, { ...m, varianter: new Map() });
    const v = modeller.get(m.navn).varianter, k = `${kjonn}|${f}`;
    if (!v.has(k)) v.set(k, { kjonn, farge: f, str: [] });
    v.get(k).str.push({ eu, pris: kroner, lager: p.lager, lenke: p.lenke });
  }
  const liste = [...modeller.values()].map((m) => ({ egen: m.egen, navn: m.navn, varianter: [...m.varianter.values()].map((v) => variant(v)).sort((a, b) => a.kjonn.localeCompare(b.kjonn) || a.farge.localeCompare(b.farge)) }))
    .sort((a, b) => a.navn.localeCompare(b.navn, 'nb'));
  return { data: { hentet, butikk: 'Sportsmagasinet', modeller: liste }, ukjente: [...ukjente] };
}

function variant({ kjonn, farge: f, str }) {
  const inne = str.filter((s) => s.lager), bruk = inne.length ? inne : str;
  const perStr = new Map();
  for (const s of inne) if (s.eu && (!perStr.has(s.eu) || perStr.get(s.eu).pris > s.pris)) perStr.set(s.eu, s);
  const priser = bruk.map((s) => s.pris), billigst = bruk.find((s) => s.pris === Math.min(...priser));
  return {
    kjonn, farge: f, lager: inne.length > 0, pris: Math.min(...priser), fra: new Set(priser).size > 1, lenke: billigst.lenke,
    // Har butikken varen inne, men i størrelser vi ikke kan tolke som EU, sier vi det i stedet for å gjette.
    ukjentStr: inne.some((s) => !s.eu),
    str: [...perStr.values()].sort((a, b) => a.eu - b.eu).map((s) => ({ eu: s.eu, lenke: s.lenke })),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const adresse = process.env.FEED_SPORTSMAGASINET;
  if (!VIS_PRISER) console.log('Priser er slått av i src/brytere.js. Ingenting hentes.');
  else if (!adresse) console.log('FEED_SPORTSMAGASINET er ikke satt. Prisene står urørt.');
  else {
    try {
      let xml;
      if (/^https:/.test(adresse)) {
        const svar = await fetch(adresse, { headers: { 'user-agent': 'skoop/0.1' }, signal: AbortSignal.timeout(120000) });
        if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
        xml = await svar.text();
      } else xml = await readFile(adresse, 'utf8');
      const { data, ukjente } = lagPriser(xml, new Date().toISOString().slice(0, 10));
      const forrige = JSON.parse(await readFile(FIL, 'utf8').catch(() => '{"modeller":[]}'));
      // En halv feed er verre enn gårsdagens. Da beholder vi det vi har.
      if (!data.modeller.length || data.modeller.length < forrige.modeller.length / 2) throw new Error('for få løpesko');
      await writeFile(FIL, `${JSON.stringify(data, null, 1)}\n`);
      console.log(`Sportsmagasinet: ${data.modeller.length} løpesko, ${data.modeller.filter((m) => m.varianter.some((v) => v.lager)).length} på lager.`);
      if (ukjente.length) console.log(`Ikke med på listen ennå: ${ukjente.join('; ')}`);
    } catch (feil) {
      // Feilmeldinger fra fetch kan inneholde adressen. Skriv bare det vi vet er trygt.
      console.log(`Sportsmagasinet: FEIL (${/^(HTTP \d+|for få løpesko)$/.test(feil.message) ? feil.message : feil.name}). Prisene fra sist beholdes.`);
    }
  }
}
