import { VIS_PRISER } from '../src/brytere.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anbefaling, MERKEJUSTERING, plagerFor, PLAGER, LENGDE } from '../src/passform.js';

test('sko som passer gir samme størrelse', () => {
  assert.deepEqual(anbefaling({ merke: 'adidas', str: 44, passform: 'passe' }), { str: 44, bredde: '', rad: [] });
});

test('for små eller for store flytter en halv størrelse', () => {
  assert.equal(anbefaling({ str: 44, passform: 'liten' }).str, 44.5);
  assert.equal(anbefaling({ str: 44, passform: 'stor' }).str, 43.5);
});

test('trang over vristen endrer verken lengden eller bredden', () => {
  { const a = anbefaling({ str: 44, passform: 'vrist' }); assert.deepEqual([a.str, a.bredde], [44, '']); }
});

test('tredjedelsstørrelser rundes til nærmeste halve', () => {
  assert.equal(anbefaling({ str: 42 + 2 / 3, passform: 'passe' }).str, 42.5);
});

test('merkejustering virker mellom merker', () => {
  MERKEJUSTERING.testmerke = 1;
  assert.equal(anbefaling({ merke: 'adidas', str: 44, passform: 'passe' }, 'Testmerke').str, 45);
  delete MERKEJUSTERING.testmerke;
});

test('mangler størrelse gir ingen anbefaling', () => {
  assert.equal(anbefaling({ passform: 'passe' }), null);
});

import { storrelseIMerke, fotlengde, modellAvvik, visEu } from '../src/passform.js';

test('fotlengde fra offisielle tabeller', () => {
  assert.equal(fotlengde('Hoka', 44), 272);
  assert.equal(fotlengde('Hoka', 42 + 2 / 3), 264);
  assert.equal(fotlengde('Nike', 42.5), 261.9);
  assert.equal(fotlengde('Endurance', 44), null);
});

test('Hoka 44 blir Nike 44, og Nike 44 blir Hoka 44', () => {
  assert.equal(storrelseIMerke({ merke: 'Hoka', str: 44, passform: 'passe' }, 'Nike').eu, 44);
  assert.equal(storrelseIMerke({ merke: 'Nike', str: 44, passform: 'passe' }, 'Hoka').eu, 44);
});

test('for små sko gir en størrelse opp i det nye merket', () => {
  const r = storrelseIMerke({ merke: 'Nike', str: 44, passform: 'liten' }, 'Hoka');
  assert.ok(r.eu > 44, `fikk ${r.eu}`);
});

test('Hoka-modeller som er korte gir en halv størrelse opp', () => {
  assert.equal(modellAvvik('Hoka', 'Tecton X 3'), 1);
  assert.equal(modellAvvik('Hoka', 'Clifton 10', 'herre'), 0);
  assert.equal(modellAvvik('Hoka', 'Clifton 10', 'dame'), -1);
  const vanlig = storrelseIMerke({ merke: 'Nike', str: 44, passform: 'passe' }, 'Hoka').eu;
  const tecton = storrelseIMerke({ merke: 'Nike', str: 44, passform: 'passe' }, 'Hoka', { modell: 'Tecton X 3' }).eu;
  assert.ok(tecton > vanlig);
});

test('Saucony regnes fra merkets US-størrelse og vises som anslag', () => {
  assert.equal(fotlengde('Saucony', 42.5), 262.5);
  assert.equal(fotlengde('Saucony', 40, 'dame'), fotlengde('Saucony', 40));
  const r = storrelseIMerke({ merke: 'Brooks', str: 44, passform: 'passe' }, 'Saucony');
  assert.equal(r.eu, 44);
  assert.equal(r.anslag, true);
});

test('ukjent merke gir ikke noe svar', () => {
  assert.equal(storrelseIMerke({ merke: 'Endurance', str: 44, passform: 'passe' }, 'Hoka'), null);
});

test('tredjedeler vises som brøk', () => {
  assert.equal(visEu(42 + 2 / 3), '42 2/3');
  assert.equal(visEu(44.5), '44,5');
});

test('Hoka har egen dametabell', () => {
  assert.equal(fotlengde('Hoka', 40, 'dame'), 245);
  assert.equal(fotlengde('Hoka', 40, 'herre'), 247);
  assert.equal(storrelseIMerke({ merke: 'Hoka', str: 40, passform: 'passe' }, 'Hoka', { kjonn: 'dame', modell: 'Clifton 10' }).eu, 39.33);
});

import { storrelseForFot } from '../src/passform.js';
test('målt fotlengde gir størrelse i hvert merke', () => {
  assert.equal(storrelseForFot(272, 'Hoka').eu, 44);
  assert.equal(storrelseForFot(272, 'Nike').eu, 44);
  assert.equal(storrelseForFot(50, 'Hoka'), null);
});

import { breddeForFot } from '../src/passform.js';
test('fotbredde gir riktig bredde hos Hoka', () => {
  assert.equal(breddeForFot('Hoka', 44, 102).bredde, 'normal');
  assert.equal(breddeForFot('Hoka', 44, 108).bredde, 'bred');
  assert.equal(breddeForFot('Hoka', 44, 112).bredde, 'ekstra bred');
  assert.equal(breddeForFot('Hoka', 40, 99, 'dame').bredde, 'bred');
  assert.equal(breddeForFot('Nike', 44, 108), null);
});

test('adidas: offisiell fotlengde, EU 44 er laget for 27,1 cm', async () => {
  const { fotlengde, storrelseForFot, storrelseIMerke } = await import('../src/passform.js');
  assert.equal(fotlengde('adidas', 44), 271);
  assert.equal(storrelseForFot(271, 'adidas').eu, 44);
  // Hoka 44 (272 mm) passer akkurat → adidas 44 (271 mm)
  assert.equal(storrelseIMerke({ merke: 'Hoka', str: 44, passform: 'passe' }, 'adidas').eu, 44);
});

test('Asics: anslag fra US-størrelsen, ikke fra CM-kolonnen', async () => {
  const { fotlengde, storrelseIMerke } = await import('../src/passform.js');
  // Asics 43,5 er US 9,5, som etter Brannock er laget for 26,7 cm (CM-kolonnen sier 27,5).
  assert.equal(fotlengde('asics', 43.5), 266.7);
  const adidas = storrelseIMerke({ merke: 'Asics', str: 43.5, passform: 'passe' }, 'adidas');
  assert.ok(Math.abs(adidas.eu - (43 + 1 / 3)) < 0.01); // ikke 44 2/3, som CM mot heel-toe ville gitt
  assert.equal(adidas.anslag, true);
  assert.equal(storrelseIMerke({ merke: 'Hoka', str: 44, passform: 'passe' }, 'asics').anslag, true);
  assert.equal(storrelseIMerke({ merke: 'Hoka', str: 44, passform: 'passe' }, 'adidas').anslag, false);
  // Ingen dametabell for Asics ennå, så vi gjetter ikke.
  assert.equal(storrelseIMerke({ merke: 'Hoka', str: 40, passform: 'passe' }, 'asics', { kjonn: 'dame' }), null);
});

test('New Balance: anslag fra US-størrelsen for herre og dame', async () => {
  const { fotlengde, storrelseIMerke } = await import('../src/passform.js');
  assert.equal(fotlengde('New Balance', 42.5), 262.5); // US 9
  assert.equal(fotlengde('New Balance', 40, 'dame'), 245.5); // dame US 8,5 = herre US 7
  const r = storrelseIMerke({ merke: 'Hoka', str: 44, passform: 'passe' }, 'new balance');
  assert.equal(r.eu, 44); // Hoka 44 er 272 mm, New Balance US 10 er 270,9 mm
  assert.equal(r.anslag, true);
});

test('Plager: endrer aldri størrelsen, og bare trangt foran gir bred passform', () => {
  const sko = { merke: 'Asics', str: 43.5, passform: 'passe' };
  for (const [id] of PLAGER) assert.equal(anbefaling({ ...sko, plager: [id] }).str, 43.5);
  assert.equal(anbefaling({ ...sko, plager: ['ta'] }).bredde, '');
  assert.equal(anbefaling({ ...sko, plager: ['foran'] }).bredde, 'bred');
  assert.equal(anbefaling({ ...sko, plager: ['ta', 'hael'] }).rad.length, 2);
  assert.match(anbefaling({ ...sko, plager: ['ta'] }).rad[0].rad, /romsligere tåboks/);
  assert.equal(anbefaling(sko).rad.length, 0);
});

test('Plager: gammelt lagret valg «vrist» virker fortsatt, uten å bety bred fot', () => {
  assert.equal(anbefaling({ str: 44, passform: 'vrist' }).bredde, '');
  assert.deepEqual(plagerFor({ passform: 'vrist' }).map(([id]) => id), ['vrist']);
  assert.equal(LENGDE.length, 3);
});

test('Støtte: stabile og nøytrale modeller kjennes igjen, ukjente gjettes ikke', async () => {
  const { stotteFor, STOTTE_FOR_STEG } = await import('../src/data/modeller.js');
  assert.equal(stotteFor('ASICS Gel-Kayano 32 herre'), 'stabil');
  assert.equal(stotteFor('Brooks Glycerin GTS 22 dame'), 'stabil');
  assert.equal(stotteFor('Brooks Glycerin 22 dame'), 'noytral');
  assert.equal(stotteFor('HOKA Clifton 10 herre'), 'noytral');
  assert.equal(stotteFor('Ukjent Modell 3'), null);
  assert.deepEqual(STOTTE_FOR_STEG, { under: 'noytral', noytral: 'noytral', over: 'stabil' });
});

test('Flere sko: merker med offisiell fotlengde styrer, anslag teller bare alene', async () => {
  const { storrelseIMerke, fotFraSko } = await import('../src/passform.js');
  const asics = { merke: 'Asics', str: 43.5, passform: 'passe' };
  // Alene gir Asics et anslag som havner en halv størrelse lavt.
  assert.equal(storrelseIMerke(asics, 'hoka').anslag, true);
  // Med en adidas 44 som også passer, er det adidas-tabellen som bestemmer.
  const to = { ...asics, flere: [{ merke: 'adidas', str: 44, passform: 'passe' }] };
  assert.deepEqual(fotFraSko(to), { mm: 271, anslag: false, antall: 2 });
  assert.equal(storrelseIMerke(to, 'hoka').eu, 44);
  assert.equal(storrelseIMerke(to, 'hoka').anslag, false);
  assert.equal(storrelseIMerke(to, 'nike').eu, 44);
  // To sikre sko gir snittet, og en sko som er litt for liten trekker opp.
  const snitt = fotFraSko({ merke: 'adidas', str: 44, passform: 'passe', flere: [{ merke: 'Hoka', str: 44, passform: 'passe' }] });
  assert.equal(snitt.mm, 271.5);
  assert.ok(fotFraSko({ merke: 'adidas', str: 44, passform: 'liten' }).mm > 271);
});

test('Forsiden beholder bekreftelsen for Google Search Console', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  // Fjernes denne linjen, mister Skoop eierskapet i Search Console.
  assert.match(html, /<meta name="google-site-verification" content="[\w-]{20,}">/);
});

test('Brooks og Altra: anslag fra merkenes egne US-størrelser, herre og dame', () => {
  for (const merke of ['Brooks', 'Altra']) {
    const r = storrelseIMerke({ merke, str: 44, passform: 'passe' }, 'adidas', { kjonn: 'herre' });
    assert.equal(r.eu, 44);
    assert.equal(r.anslag, true);
    // EU-nummeret er et lengdemål: herre 40 og dame 40 er laget for samme fot, selv om US-tallene er ulike.
    assert.equal(fotlengde(merke, 40, 'dame'), fotlengde(merke, 40, 'herre'));
  }
  assert.equal(storrelseIMerke({ merke: 'adidas', str: 40, passform: 'passe' }, 'Brooks', { kjonn: 'herre' }).eu, 40);
});

test('Mizuno, Puma og Salomon fra merkenes egne tabeller', () => {
  // Mizuno 43 er US 10, samme fot som adidas 44.
  const m = storrelseIMerke({ merke: 'Mizuno', str: 43, passform: 'passe' }, 'adidas', { kjonn: 'herre' });
  assert.equal(m.eu, 44);
  assert.equal(m.anslag, true);
  // Mizuno har ingen 43,5. Da gjetter vi ikke.
  assert.equal(fotlengde('Mizuno', 43.5, 'herre'), null);
  // Salomon oppgir fotlengde selv: 44 er laget for 27,5 cm.
  assert.equal(fotlengde('Salomon', 44), 275);
  assert.equal(storrelseIMerke({ merke: 'adidas', str: 44, passform: 'passe' }, 'Salomon').anslag, false);
  assert.equal(fotlengde('Puma', 44, 'dame'), null);
});

test('Icebug: fotlengde fra US-størrelsen, ikke fra innersålen, og kjønn midt i modellnavnet', async () => {
  const { katalograd, passformFor } = await import('../src/data/modeller.js');
  // Innersålen i 43 er 280 mm. Foten er kortere.
  assert.equal(fotlengde('Icebug', 43, 'herre'), 270.9);
  assert.equal(fotlengde('Icebug', 40, 'dame'), fotlengde('Icebug', 40, 'herre'));
  assert.equal(storrelseIMerke({ merke: 'adidas', str: 44, passform: 'passe' }, 'Icebug', { kjonn: 'herre' }).anslag, true);
  assert.equal(katalograd('Icebug Pytho6 M BUGrip').modell, 'Pytho 6 BUGrip');
  assert.equal(katalograd("Icebug Myr Women's BUGrip").modell, 'Myr BUGrip');
  assert.equal(katalograd('Icebug Jarv Gaiter Mens RB9X GTX').modell, 'Järv Gaiter RB9X GTX');
  assert.match(passformFor('Icebug Arcus 2 W BUGrip GTX').tekst, /bred lest/);
  assert.equal(passformFor('Icebug Aura W RB9X').generelt, true);
});

test('Craft: fotlengde fra US-størrelsen, og riktig modell når navnene ligner', async () => {
  const { katalograd, passformFor } = await import('../src/data/modeller.js');
  assert.equal(fotlengde('Craft', 42, 'herre'), 262.5);
  assert.equal(fotlengde('Craft', 39.5, 'dame'), fotlengde('Craft', 39.5, 'herre'));
  assert.equal(katalograd('Craft Nordlite Ultra Pro Matryx W').modell, 'Nordlite Ultra Pro Matryx');
  assert.equal(katalograd('Craft Endurance 3 M').modell, 'Endurance 3');
  assert.match(passformFor('Craft OL Norway Endurance 2 dame').tekst, /liten i størrelsen/);
  assert.match(passformFor('Craft OL Norway Endurance 2 herre').tekst, /romslig forfot/);
});

test('La Sportiva, inov8 og NNormal: fotlengde, bredde og riktig modell og kjønn', async () => {
  const { katalograd, passformFor } = await import('../src/data/modeller.js');
  assert.equal(fotlengde('inov8', 42.5, 'dame'), 263);
  assert.equal(fotlengde('NNormal', 42 + 2 / 3, 'herre'), 267);
  assert.equal(fotlengde('La Sportiva', 42, 'herre'), 262.5);
  assert.equal(breddeForFot('inov8', 42.5, 103).bredde, 'bred');
  const k = (t) => katalograd(t)?.modell;
  assert.equal(k('La Sportiva Prodigio 2 Woman GTX'), 'Prodigio 2 GTX');
  assert.equal(k('La Sportiva Bushido III Wide Woman Gtx'), 'Bushido III');
  assert.equal(k('inov-8 TRAILFLY™ MAX V2 Womens'), 'Trailfly Max V2');
  assert.equal(k('NNormal Cadi Gore-Tex'), 'Cadí GTX');
  assert.equal(passformFor('inov8 Trailtalon herre').halv, 0.5);
  assert.equal(passformFor('inov8 Trailtalon Max dame').halv, 0.5);
  assert.equal(passformFor('inov8 Trailtalon Max herre'), null);
});

test('VJ: egen tabell og egne råd, men aldri omregning til eller fra andre merker', async () => {
  const { storrelseIMerke, storrelseForFot, storrelserFor, MERKER_MED_TABELL } = await import('../src/passform.js');
  const { passformFor } = await import('../src/data/modeller.js');
  const { EGNE_TABELLER } = await import('../data/fotlengde.js');
  const { MODELLKATALOG } = await import('../data/modellkatalog.js');
  const { STORRELSESTABELLER } = await import('../data/storrelsestabeller.js');
  assert.ok(!MERKER_MED_TABELL.includes('vj'));
  assert.equal(storrelseIMerke({ merke: 'adidas', str: 43, passform: 'passe' }, 'VJ', { kjonn: 'herre' }), null);
  assert.equal(storrelseIMerke({ merke: 'VJ', str: 43, passform: 'passe' }, 'adidas', { kjonn: 'herre' }), null);
  assert.equal(storrelseForFot(276, 'VJ'), null);
  assert.ok(storrelserFor('VJ').includes(44.5) && !storrelserFor('VJ').includes(43.5));
  assert.match(passformFor('VJ Ultra 3 herre').tekst, /vanlige størrelse/);
  assert.equal(passformFor('VJ MAXx2').halv, -0.5);
  assert.equal(passformFor('VJ MAXx').halv, 0);
  assert.equal(passformFor('VJ XTRM 2').halv, 0.5);
  assert.match(passformFor('VJ Lightspeed 2').tekst, /smal/);
  assert.equal(passformFor('VJ Lightspeed').halv, 0);
  const modeller = new Set(MODELLKATALOG.filter((r) => r.merke === 'VJ').map((r) => r.modell));
  for (const m of Object.keys(EGNE_TABELLER.vj.skala)) assert.ok(modeller.has(m), m);
  for (const eu of [...Object.values(STORRELSESTABELLER.vj.tilEu), ...Object.values(STORRELSESTABELLER.vj.tilEuDame)]) assert.ok(EGNE_TABELLER.vj.mm[eu], String(eu));
});

test('Altra: rådet følger kjønn og variant, og 9+ er ikke det samme som 9', async () => {
  const { passformFor, katalograd } = await import('../src/data/modeller.js');
  const halv = (t) => passformFor(t)?.halv ?? null;
  assert.equal(halv('Altra Torin 9 Herre'), 0.5);
  assert.equal(halv('Altra Torin 9 GTX Herre'), null);
  assert.equal(halv('Altra Lone Peak 9+ Dame'), 0.5);
  assert.equal(halv('Altra Lone Peak 9 Plus Dame'), 0.5);
  assert.equal(halv('Altra Lone Peak 9 Dame'), null);
  assert.equal(halv('Altra Lone Peak 9+ GTX Dame'), null);
  assert.equal(halv('Altra Olympus 7 Dame'), 0.5);
  assert.equal(halv('Altra Olympus 7 Herre'), null);
  assert.equal(halv('Altra Timp 5 GTX Dame'), 0.5);
  assert.equal(halv('Altra Timp 5 GTX Herre'), null);
  assert.equal(halv('Altra Timp 5 GTX'), null);
  assert.equal(halv('Altra FWD VIA 2 Herre'), null);
  assert.equal(katalograd('Altra Lone Peak 9+ GTX Herre').modell, 'Lone Peak 9+ GTX');
  assert.equal(modellAvvik('Altra', 'Torin 9', 'herre'), 1);
  assert.equal(modellAvvik('Altra', 'Torin 9 GTX', 'herre'), 0);
  assert.equal(modellAvvik('Altra', 'Lone Peak 9+', 'dame'), 1);
  assert.equal(modellAvvik('Altra', 'Lone Peak 9', 'dame'), 0);
});

test('Stabile løpesko: siden viser alle modellene merket selv kaller stabile, og ingen andre', async () => {
  const { readFile } = await import('node:fs/promises');
  const { MODELLKATALOG } = await import('../data/modellkatalog.js');
  const html = await readFile(new URL('../guide/stabile-lopesko/index.html', import.meta.url), 'utf8');
  const liste = html.slice(html.indexOf('<h2>Alle modellene'), html.indexOf('<h2>Tre råd'));
  const stabile = MODELLKATALOG.filter((r) => r.stotte === 'stabil');
  assert.equal((liste.match(/<li><b>/g) || []).length, stabile.length);
  for (const r of stabile) assert.ok(liste.includes(`>${r.modell}</a>`), r.modell);
  assert.ok(liste.includes('Guide 19') && !liste.includes('Ghost'));
});

test('Duellene: egne adresser, i nettkartet, tall fra data.json og ingen påstand om test', async () => {
  const { readFile } = await import('node:fs/promises');
  const { DUELLER } = await import('../data/dueller.js');
  const les = (s) => readFile(new URL(`../${s}`, import.meta.url), 'utf8');
  const data = JSON.parse(await les('guide/sammenlign/data.json')), kart = await les('sitemap.xml'), titler = new Set();
  for (const d of DUELLER) {
    const sti = `guide/sammenlign/${d.a.replace('/', '-')}-mot-${d.b.replace('/', '-')}/`, h = await les(`${sti}index.html`);
    assert.equal(kart.split(`https://skooper.no/${sti}<`).length, 2, sti);
    assert.ok(h.includes(`rel="canonical" href="https://skooper.no/${sti}"`));
    titler.add(h.match(/<title>(.*?)<\/title>/)[1]);
    for (const id of [d.a, d.b]) {
      const s = data.find((x) => x.id === id);
      for (const k of ['herre', 'dame']) if (s[k].vekt) assert.ok(h.includes(`${s[k].vekt} g`), `${id} ${k}`);
      assert.ok((await les(`guide/storrelse/${id}/index.html`)).includes(sti), id);
    }
    assert.ok(!/NaN|undefined|null/.test(h.slice(h.indexOf('<main'))), sti);
    // Tekstene lover bredder og dropp. Stemmer ikke dataene lenger, skal dette stoppe.
    const [a, b] = [d.a, d.b].map((id) => data.find((x) => x.id === id));
    if (/\b[Ll]ik dropp|samme dropp|Droppen (er|og bruken er) den samme/.test(d.ingress)) assert.equal(a.herre.dropp, b.herre.dropp, sti);
  }
  assert.equal(titler.size, DUELLER.length);
});

test('Modellsidene sier ikke at merket anbefaler en justering som kommer fra en forhandler', async () => {
  const { readFile } = await import('node:fs/promises');
  const les = (s) => readFile(new URL(`../guide/storrelse/hoka/${s}/index.html`, import.meta.url), 'utf8');
  for (const s of ['mach-6', 'mach-x-3', 'tecton-x-3']) { const h = await les(s); assert.ok(h.includes('fordi en norsk forhandler anbefaler') && !h.includes('fordi Hoka anbefaler'), s); }
  assert.ok((await les('mach-7')).includes('fordi Hoka anbefaler'));
  for (const s of ['clifton-10', 'arahi-8']) { const h = await les(s); assert.ok(h.includes('sizing-information') && !h.includes('Vi har ikke funnet noe eget størrelsesråd') && /ny hos Hoka/.test(h) && !h.includes('fordi Hoka anbefaler'), s); }
});

test('Små i størrelsen: siden følger merkenes egne råd, og blander ikke små og store', async () => {
  const { readFile } = await import('node:fs/promises');
  const { MODELLKATALOG } = await import('../data/modellkatalog.js');
  const { passformFor } = await import('../src/data/modeller.js');
  const html = await readFile(new URL('../guide/sma-i-storrelsen/index.html', import.meta.url), 'utf8');
  const sma = html.slice(html.indexOf('<h2>Små i'), html.indexOf('<h2>Store i')), store = html.slice(html.indexOf('<h2>Store i'), html.indexOf('<h2>Trang'));
  const finnes = (r, test) => ['herre', 'dame'].some((k) => (!r.kjonn || r.kjonn === k) && test(passformFor(`${r.merke} ${r.modell} ${k}`)));
  const opp = new Set(MODELLKATALOG.filter((r) => finnes(r, (x) => x?.halv > 0)).map((r) => `${r.merke} ${r.modell}`));
  assert.ok(opp.size > 30);
  for (const r of MODELLKATALOG) if (opp.has(`${r.merke} ${r.modell}`)) assert.ok(sma.includes(`>${r.modell}</a>`), r.modell);
  for (const m of ['Cloudmonster 2', 'MAXx2', 'UP 30', 'Wave Skyrise 6']) assert.ok(store.includes(`>${m}</a>`) && !sma.includes(`>${m}</a>`), m);
  assert.ok(sma.includes('OL Norway Endurance 2') && sma.includes('FuelCell Rebel v5') && !sma.includes('Clifton 11') && !sma.includes('Lightspeed'));
});

test('Størrelsesguidene bygges for alle merker med tabell', async () => {
  const { readFile } = await import('node:fs/promises');
  const { MERKER_MED_TABELL } = await import('../src/passform.js');
  for (const m of MERKER_MED_TABELL) {
    const html = await readFile(new URL(`../guide/storrelse/${m.replace(/ /g, '-')}/index.html`, import.meta.url), 'utf8');
    assert.match(html, /størrelsesguide/);
    assert.match(html, /rel="canonical"/);
  }
});

test('Underlag og bruk kommer fra katalogen, og ukjente modeller får ingen merking', async () => {
  const { egenskaperFor, UNDERLAG, BRUK } = await import('../src/data/modeller.js');
  assert.deepEqual(egenskaperFor('HOKA Speedgoat 6 GTX herre').underlag, ['sti', 'fjell']);
  assert.ok(egenskaperFor('ASICS Novablast 5 dame').bruk.includes('tempo'));
  assert.equal(egenskaperFor('Ukjent Modell 3 herre'), null);
  const u = new Set(UNDERLAG.map(([v]) => v)), b = new Set(BRUK.map(([v]) => v));
  for (const tittel of ['HOKA Clifton 10', 'Saucony Endorphin Speed 5', 'Nike Vomero 18', 'New Balance Fresh Foam X 880 v15']) {
    const e = egenskaperFor(tittel);
    assert.ok(e.underlag.every((x) => u.has(x)) && e.bruk.every((x) => b.has(x)), tittel);
  }
});

test('Eget svar om en sko gir samme størrelse, ett trinn opp eller ett trinn ned', async () => {
  const { storrelserFor, storrelseFraSvar } = await import('../src/passform.js');
  const adidas = storrelserFor('adidas', 'herre');
  assert.ok(adidas.includes(44) && adidas.some((x) => Math.abs(x - 44.67) < 0.05));
  assert.equal(storrelseFraSvar({ str: 44, svar: 'passe' }, adidas), 44);
  assert.ok(Math.abs(storrelseFraSvar({ str: 44, svar: 'liten' }, adidas) - 44.67) < 0.05);
  assert.ok(Math.abs(storrelseFraSvar({ str: 44, svar: 'stor' }, adidas) - 43.33) < 0.05);
  assert.deepEqual(storrelserFor('ukjent merke').slice(0, 3), [35, 35.5, 36]);
  assert.equal(storrelseFraSvar({ str: 12, svar: 'passe' }, adidas), null);
});

test('Merkets egen beskrivelse går foran, og lengste modellnavn vinner', async () => {
  const { egenskaperFor, katalograd, UNDERLAG, BRUK } = await import('../src/data/modeller.js');
  const { MODELLKATALOG } = await import('../data/modellkatalog.js');
  assert.equal(katalograd('Nike Pegasus 42 herre').modell, 'Pegasus 42');
  assert.equal(katalograd('Nike Pegasus 41 dame').modell.startsWith('Pegasus'), true);
  assert.equal(katalograd('Ukjent Modell 3 herre'), null);
  assert.deepEqual(egenskaperFor('HOKA Speedgoat 6 GTX herre').underlag, ['sti', 'fjell']);
  const u = new Set(UNDERLAG.map(([v]) => v)), b = new Set(BRUK.map(([v]) => v));
  for (const r of MODELLKATALOG) {
    assert.ok(r.kilde.startsWith('https://'), r.modell);
    assert.ok(r.underlag.every((x) => u.has(x)) && r.bruk.every((x) => b.has(x)), r.modell);
    assert.equal(katalograd(`${r.merke} ${r.modell} herre`).modell, r.modell);
  }
});

test('merkets eget modellråd flytter størrelsen en halv, og bare for riktig versjon og kjønn', () => {
  assert.equal(modellAvvik('Brooks', 'Brooks Ariel GTS 26 dame', 'dame'), 1);
  assert.equal(modellAvvik('Brooks', 'Brooks Ariel GTS 24 dame', 'dame'), 0);
  assert.equal(modellAvvik('adidas', 'Adizero Adios Pro 4', 'dame'), 1);
  assert.equal(modellAvvik('adidas', 'Adizero Adios Pro 4', 'herre'), 0);
  assert.equal(modellAvvik('Nike', 'Nike Structure 26 herre', 'herre'), 1);
  assert.equal(modellAvvik('Nike', 'Nike Structure 25 herre', 'herre'), 0);
  assert.equal(modellAvvik('Hoka', 'HOKA Clifton 11 dame', 'dame'), -1);
  const min = { merke: 'adidas', str: 44, passform: 'passe' };
  assert.ok(storrelseIMerke(min, 'Nike', { kjonn: 'herre', modell: 'Nike Structure 26 herre' }).eu > storrelseIMerke(min, 'Nike', { kjonn: 'herre' }).eu);
});

test('spesifikasjonene er plausible, har merkets egen kilde og treffer en modell i katalogen', async () => {
  const { SPESIFIKASJONER } = await import('../data/spesifikasjoner.js');
  const { MODELLKATALOG } = await import('../data/modellkatalog.js');
  const kjente = new Set(MODELLKATALOG.map((r) => `${r.merke}|${r.modell}`));
  const VERTER = { Diadora: 'diadora.com', Merrell: 'merrell.com', 'La Sportiva': 'lasportiva.com', inov8: 'inov8.com', NNormal: 'nnormal.com', Asics: 'asics.com', Adidas: /^www\.adidas\.(com|no|co\.uk)$/, Altra: 'altrarunning.com', Craft: 'craftsportswear.com', Icebug: 'icebug.com', Mizuno: 'mizuno.com', On: 'on.com', Northug: 'northug.com', Ezinne: 'ezinne.com', Puma: 'puma.com', Saucony: 'saucony.com', Hoka: 'hoka.com', Salomon: /salomon\.(com|jp)$/, Brooks: 'brooksrunning.com', Nike: 'nike.com', 'New Balance': /^(www\.)?newbalance\.(com|co\.uk|no|com\.hk|com\.sg)$/, VJ: /vj(shoes|sport)\./ };
  const sett = new Set();
  for (const s of SPESIFIKASJONER) {
    const id = `${s.merke}|${s.modell}|${s.kjonn}`;
    assert.ok(kjente.has(`${s.merke}|${s.modell}`), `ukjent modell: ${id}`);
    assert.ok(!sett.has(id), `dobbel rad: ${id}`); sett.add(id);
    assert.ok([null, 'herre', 'dame'].includes(s.kjonn), id);
    // Over 400 g er i praksis vekten av et par, og skal ikke vises som én sko.
    assert.ok(s.vekt === null || (s.vekt >= 120 && s.vekt <= 400), `vekt: ${id} ${s.vekt}`);
    assert.ok(s.dropp === null || (s.dropp >= 0 && s.dropp <= 13), `dropp: ${id} ${s.dropp}`);
    if (s.dropp !== null && s.hael !== null && s.forfot !== null) assert.ok(Math.abs(s.hael - s.forfot - s.dropp) < 0.6, `sålen stemmer ikke med droppen: ${id}`);
    const v = new URL(s.kilde).hostname;
    assert.ok(VERTER[s.merke] instanceof RegExp ? VERTER[s.merke].test(v) : v.endsWith(VERTER[s.merke]), `kilde: ${id} ${v}`);
  }
});

test('Northug og Ezinne: rådet for UP 30 smitter ikke over på 4.0, og vi regner aldri om', async () => {
  const { passformFor, katalograd } = await import('../src/data/modeller.js');
  const { UTEN_TABELL } = await import('../data/fotlengde.js');
  const { MODELLKATALOG } = await import('../data/modellkatalog.js');
  assert.match(passformFor('Northug UP 30 (41-46)').tekst, /én hel størrelse ned/);
  assert.match(passformFor('Northug UP 30 Elite (41-46)').tekst, /én hel størrelse ned/);
  assert.equal(passformFor('Ezinne UP 30 Elite (36-41)').halv, 0);
  for (const t of ['Northug UP 30 4.0 (41-46)', 'Northug UP 30 Elite 4.0 (41-46)', 'Ezinne UP 30 4.0 (36-41)', 'Ezinne UP 30 Elite 4.0']) assert.equal(passformFor(t), null, t);
  assert.equal(katalograd('Northug UP 30 Elite 4.0 (41-46)').modell, 'UP 30 Elite 4.0');
  assert.equal(katalograd('Northug TrailPace WP Spike 41-46').modell, 'TrailPace WP Spike');
  assert.equal(storrelseIMerke({ merke: 'adidas', str: 43, passform: 'passe' }, 'Northug', { kjonn: 'herre' }), null);
  for (const [m, t] of Object.entries(UTEN_TABELL)) {
    const modeller = MODELLKATALOG.filter((r) => r.merke.toLowerCase() === m).map((r) => r.modell).sort();
    assert.deepEqual(Object.keys(t.storrelser).sort(), modeller);
  }
});

test('Bredder: kjente modeller, gyldige bredder, merkets egen side og ingen dobble rader', async () => {
  const { BREDDER } = await import('../data/bredder.js');
  const { MODELLKATALOG } = await import('../data/modellkatalog.js');
  const kjente = new Set(MODELLKATALOG.map((r) => `${r.merke}|${r.modell}`)), sett = new Set();
  const VERT = { 'La Sportiva': 'lasportiva.com', inov8: 'inov8.com', Asics: 'asics.com', Brooks: 'brooksrunning.com', Hoka: 'hoka.com', 'New Balance': /newbalance\.(com|co\.uk|no|com\.hk|com\.sg)$/, Nike: 'nike.com', On: 'on.com', Salomon: 'salomon.com', Saucony: 'saucony.com' };
  for (const x of BREDDER) {
    const id = `${x.merke}|${x.modell}|${x.kjonn}`;
    assert.ok(kjente.has(`${x.merke}|${x.modell}`), `ukjent modell: ${id}`);
    assert.ok(!sett.has(id), `dobbel rad: ${id}`); sett.add(id);
    assert.ok([null, 'herre', 'dame'].includes(x.kjonn), id);
    const b = Object.keys(x.bredder);
    assert.ok(b.every((y) => ['smal', 'normal', 'bred', 'ekstra'].includes(y)) && b.some((y) => y !== 'normal'), `bredder: ${id}`);
    const koder = x.kjonn === 'dame' ? { smal: '2A', normal: 'B', bred: 'D', ekstra: '2E' } : { smal: 'B', normal: 'D', bred: '2E', ekstra: '4E' };
    for (const y of b) assert.ok(!x.bredder[y] || x.bredder[y] === koder[y], `kode: ${id} ${y} ${x.bredder[y]}`);
    const v = new URL(x.kilde).host;
    assert.ok(VERT[x.merke] instanceof RegExp ? VERT[x.merke].test(v) : v.endsWith(VERT[x.merke]), `kilde: ${id} ${v}`);
  }
});

test('Sammenligning: data for alle modeller, vekt kåres bare på samme grunnlag, og manglende tall gjettes ikke', async () => {
  const { readFile } = await import('node:fs/promises');
  const { rader, kortFortalt, storrelseI, kanRegnes, MANGLER } = await import('../src/sammenlign.js');
  const data = JSON.parse(await readFile(new URL('../guide/sammenlign/data.json', import.meta.url)));
  assert.equal(new Set(data.map((x) => x.id)).size, data.length);
  const finn = (id) => data.find((x) => x.id === id);
  const g17 = finn('brooks/ghost-17'), g18 = finn('brooks/ghost-18'), c11 = finn('hoka/clifton-11'), vj = data.find((x) => x.merke === 'vj');
  const vektet = (s, vekt, str) => ({ ...s, herre: { ...s.herre, vekt, str } }), kaarer = (a, b) => kortFortalt(a, b, 'herre').some((t) => /lettere|veier det samme/.test(t));
  assert.ok(kaarer(vektet(g17, 280, 'US 9'), vektet(g18, 270, 'US 9')), 'samme oppgitte størrelse');
  assert.ok(!kaarer(vektet(g17, 280, ''), vektet(g18, 270, '')), 'samme merke er ikke nok uten oppgitt størrelse');
  assert.ok(!kaarer(vektet(g17, 280, 'US 9'), vektet(g18, 270, 'US 10')), 'ulike størrelser');
  const asics = finn('asics/gel-kayano-32'), pegasus = finn('nike/pegasus-42');
  assert.equal(kanRegnes(asics, pegasus, 'dame'), false);
  assert.equal(kanRegnes(asics, pegasus, 'herre'), true);
  assert.ok(!kortFortalt(c11, g18, 'herre').some((t) => /lettere|veier det samme/.test(t)), 'ulike merker uten oppgitt størrelse');
  const tom = { ...g18, id: 'x', modell: 'X', form: null, herre: {}, dame: {} };
  assert.equal(rader(g18, tom, 'herre').find(([n]) => n === 'Dropp')[2], MANGLER);
  assert.ok(!kortFortalt(g18, tom, 'herre').some((t) => /dropp|såle/.test(t)));
  assert.equal(storrelseI(g18, vj, 43, 'herre'), null);
  assert.equal(kanRegnes(g18, vj), false);
  assert.equal(storrelseI(g17, g18, 43, 'herre').eu, 43);
  for (let i = 0; i < data.length; i++) for (const k of ['herre', 'dame']) {
    const b = data[(i * 7 + 3) % data.length], t = JSON.stringify([rader(data[i], b, k), kortFortalt(data[i], b, k)]);
    assert.ok(!/undefined|NaN|null/.test(t), `${data[i].id} mot ${b.id}: ${t}`);
  }
});

test('Filter: vekt, dropp, plate og bredde treffer riktig, og ukjente tall havner i egen liste', async () => {
  const { readFile } = await import('node:fs/promises');
  const { filtrer, platetype } = await import('../src/filter.js');
  const data = JSON.parse(await readFile(new URL('../guide/sammenlign/data.json', import.meta.url)));
  const har = (l, id) => l.some((x) => x.id === id);
  assert.equal(filtrer(data, 'herre', {}).treff.length, data.length);
  for (const k of ['herre', 'dame']) {
    const { treff, mangler } = filtrer(data, k, { vekt: '250', dropp: 'lav' });
    assert.ok(treff.length && treff.every((x) => x[k].vekt < 250 && x[k].dropp <= 4));
    assert.ok(mangler.every((x) => x[k].vekt == null || x[k].dropp == null));
    assert.deepEqual(treff.map((x) => x[k].vekt), treff.map((x) => x[k].vekt).sort((a, b) => a - b));
    // De tre droppgruppene dekker alle modeller med kjent dropp, uten overlapp.
    const n = ['lav', 'middels', 'hoy'].map((d) => filtrer(data, k, { dropp: d }).treff.length).reduce((a, b) => a + b);
    assert.equal(n, data.filter((x) => x[k].dropp != null).length);
    const p = ['karbon', 'annen', 'stein', 'ingen'].map((d) => filtrer(data, k, { plate: d }).treff.length).reduce((a, b) => a + b);
    assert.equal(p, data.filter((x) => platetype(x[k])).length);
  }
  assert.equal(platetype({ plate: 'Uten steinplate', vekt: 200 }), 'ingen');
  assert.equal(platetype({ vekt: 200 }), null);
  assert.ok(har(filtrer(data, 'herre', { plate: 'karbon' }).treff, 'puma/deviate-nitro-elite-4') && !har(filtrer(data, 'herre', { plate: 'ingen' }).treff, 'on/cloudboom-strike-2'));
  assert.ok(har(filtrer(data, 'herre', { plate: 'karbon' }).treff, 'asics/metaspeed-sky-tokyo'));
  assert.ok(har(filtrer(data, 'herre', { bredde: 'bred' }).treff, 'asics/gel-kayano-33') && !har(filtrer(data, 'dame', { bredde: 'bred' }).treff, 'asics/gel-kayano-33'));
  assert.ok(har(filtrer(data, 'herre', { vekt: '250' }).mangler, 'la-sportiva/bushido-iii'));
  assert.ok(filtrer(data, 'herre', { merke: 'hoka', underlag: 'Sti og lett terreng' }).treff.every((x) => x.merke === 'hoka'));
});

test('platesko: merkets egen beskrivelse avgjør hva slags plate filteret viser', async () => {
  const { SPESIFIKASJONER } = await import('../data/spesifikasjoner.js');
  const { platetype } = await import('../src/filter.js');
  const type = (merke, modell) => [...new Set(SPESIFIKASJONER.filter((s) => s.merke === merke && s.modell === modell).map((s) => platetype({ plate: s.plate, ingenPlate: s.plate === '' })))];
  for (const [m, n] of [['Hoka', 'Tecton X 3'], ['Hoka', 'Mafate X'], ['Asics', 'Metafuji Trail 2'], ['Mizuno', 'Hyperwarp Racer'], ['Puma', 'Fast-R NITRO Elite 2']]) assert.deepEqual(type(m, n), ['karbon'], n);
  assert.deepEqual(type('Adidas', 'Adizero Takumi Sen 10'), ['annen']);
  assert.deepEqual(type('Mizuno', 'Wave Daichi 9'), ['stein']);
  assert.deepEqual(type('Adidas', 'Adizero Evo SL ATR'), ['ingen']);
});

test('hybridsko får egen merking og blandes ikke med den vanlige modellen', async () => {
  const { katalograd } = await import('../src/data/modeller.js');
  assert.deepEqual(katalograd('PUMA x HYROX Deviate NITRO Elite 4 Training Shoes').bruk, ['hybrid']);
  assert.deepEqual(katalograd('Puma Deviate NITRO Elite 4').bruk, ['konk']);
  assert.deepEqual(katalograd('adidas Adizero Dropset Elite Training').bruk, ['hybrid']);
  for (const [tittel, modell] of [['PUMA Activate NITRO Training HYROX Shoes', 'HYROX Activate NITRO'], ['On Cloud X Tempo Pro', 'Cloud X Tempo Pro'], ['On Cloud X Tempo', 'Cloud X Tempo'], ['Inov8 F-Fly Max', 'F-Fly Max'], ['Nike Hybrid RN', 'Hybrid RN'], ['PUMA x HYROX Deviate NITRO 4', 'HYROX Deviate NITRO 4'], ['adidas Adizero Dropset Plus', 'Adizero Dropset Plus']]) assert.equal(katalograd(tittel).modell, modell);
  assert.equal(katalograd('Puma Deviate NITRO 4').modell, 'Deviate NITRO 4');
});

test('såletykkelse: 40 mm er med i «Maks 40 mm», og sko uten tall gjettes ikke', async () => {
  const { filtrer } = await import('../src/filter.js');
  const sko = (id, hael) => ({ id, navn: 'X', modell: id, merke: 'x', underlag: [], herre: { hael } });
  const data = [sko('a', 40), sko('b', 40.5), sko('c', undefined), sko('d', 28)];
  const id = (l) => l.map((s) => s.id).sort().join('');
  assert.equal(id(filtrer(data, 'herre', { saale: '40' }).treff), 'ad');
  assert.equal(id(filtrer(data, 'herre', { saale: 'over' }).treff), 'b');
  assert.equal(id(filtrer(data, 'herre', { saale: '30' }).treff), 'd');
  assert.equal(id(filtrer(data, 'herre', { saale: '40' }).mangler), 'c');
});

test('utropstegnet for såle over 40 mm står bare på modellene det gjelder', async () => {
  const { readFile } = await import('node:fs/promises');
  const side = (id) => readFile(new URL(`../guide/storrelse/${id}/index.html`, import.meta.url), 'utf8');
  assert.match(await side('hoka/mafate-x'), /popovertarget="saaleinfo"/);
  assert.match(await side('hoka/clifton-11'), /popovertarget="saaleinfo"/);
  // 40 mm er innenfor, og 39 mm er innenfor.
  assert.doesNotMatch(await side('puma/fast-r-nitro-elite-3'), /saaleinfo/);
  assert.doesNotMatch(await side('adidas/adizero-adios-pro-4'), /saaleinfo/);
});

test('bruk: hybridskoene kan velges, og sko uten oppgitt bruk gjettes ikke', async () => {
  const { filtrer } = await import('../src/filter.js');
  const { readFile } = await import('node:fs/promises');
  const data = JSON.parse(await readFile(new URL('../guide/sammenlign/data.json', import.meta.url), 'utf8'));
  const sko = Array.isArray(data) ? data : data.sko;
  const svar = filtrer(sko, 'herre', { bruk: 'Hybrid: løping og styrke' });
  assert.equal(svar.treff.length, 12);
  assert.ok(svar.mangler.every((s) => !s.bruk.length));
});

test('Sammenligning av tre sko: tall nevnes bare når alle tre har dem, og vekt bare på samme grunnlag', async () => {
  const { raderFor, kortFortaltTre } = await import('../src/sammenlign.js');
  const { readFile } = await import('node:fs/promises');
  const sko = (modell, herre, merke = 'x') => ({ id: modell, merke, navn: 'X', modell, stotte: null, form: null, underlag: [], bruk: [], herre });
  const a = sko('A', { vekt: 200, str: 'EU 42', dropp: 4 }), b = sko('B', { vekt: 250, str: 'EU 42', dropp: 8 }), c = sko('C', { vekt: 230, str: 'EU 42', dropp: 8 });
  assert.deepEqual(kortFortaltTre([a, b, c], 'herre'), ['A er lettest, 200 g. B er tyngst, 250 g.', 'A har minst dropp, 4 mm. B og C har mest, 8 mm.']);
  assert.deepEqual(kortFortaltTre([a, b, sko('D', { vekt: 230, str: 'US 9' }, 'y')], 'herre'), []);
  assert.deepEqual(raderFor([a, b, c], 'herre').find(([n]) => n === 'Dropp'), ['Dropp', '4 mm', '8 mm', '8 mm']);
  const data = JSON.parse(await readFile(new URL('../guide/sammenlign/data.json', import.meta.url), 'utf8'));
  for (let i = 0; i < data.length; i++) for (const k of ['herre', 'dame']) {
    const l = [data[i], data[(i * 7 + 3) % data.length], data[(i * 5 + 11) % data.length]], t = JSON.stringify([raderFor(l, k), kortFortaltTre(l, k)]);
    assert.ok(!/undefined|NaN|null/.test(t), t);
  }
});

test('forsiden: lenker til filter og sammenligning, og tallene stemmer med katalogen', async () => {
  const { readFile, readdir } = await import('node:fs/promises');
  const { MODELLKATALOG } = await import('../data/modellkatalog.js');
  const side = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(side, /href="guide\/finn-lopesko\/"/);
  assert.match(side, /href="guide\/sammenlign\/"/);
  assert.ok(MODELLKATALOG.length > Number(side.match(/over (\d+) modeller/)[1]));
  const merker = (await readdir(new URL('../guide/storrelse/', import.meta.url), { withFileTypes: true })).filter((x) => x.isDirectory()).length;
  assert.equal(Number(side.match(/(\d+) merker, fra Adidas/)[1]), merker);
});

test('forrige utgave treffer sin egen rad, ikke årets', async () => {
  const { katalograd } = await import('../src/data/modeller.js');
  for (const [tittel, modell] of [['Nike Pegasus 41', 'Pegasus 41'], ['Nike Pegasus Trail 5', 'Pegasus Trail 5'], ['Hoka Mach 6', 'Mach 6'], ['Hoka Mach X 2', 'Mach X 2'], ['Hoka Skyward X 2', 'Skyward X 2'], ['Hoka Skyward X', 'Skyward X'], ['ASICS Gel-Kayano 32', 'Gel-Kayano 32'], ['Saucony Endorphin Speed 5', 'Endorphin Speed 5'], ['Salomon Genesis 2', 'Genesis 2'], ['Nike Pegasus Plus 2', 'Pegasus Plus 2'], ['Asics Gel-Trabuco 13 GTX', 'Gel-Trabuco 13 GTX']]) assert.equal(katalograd(tittel).modell, modell, tittel);
});

test('ingen oppdiktede priser er publisert, og guidesiden har riktige tall', async () => {
  const { readFile } = await import('node:fs/promises');
  const les = (f) => readFile(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.notEqual(JSON.parse(await les('sok/tilbud.json')).demo, true, 'npm run demo er bare for prøving lokalt: kjør git checkout sok sko etterpå');
  for (const f of ['index.html', 'om/index.html', 'guide/index.html', 'sko/index.html']) assert.doesNotMatch(await les(f), /eksempelbutikk|eksempelpris|laveste pris/i, f);
  const { MODELLKATALOG } = await import('../data/modellkatalog.js');
  const antall = new Set(MODELLKATALOG.map((r) => `${r.merke} ${r.modell}`)).size;
  for (const [, n] of (await les('guide/index.html')).matchAll(/over (\d+) modeller/g)) assert.ok(antall > Number(n) && antall - n < 100, `${antall} modeller`);
});

test('Butikkmodellene: nye merker, riktig modell og egen side fra prislisten', async () => {
  const { katalograd } = await import('../src/data/modeller.js');
  const { finnModell } = await import('../src/butikkpriser.js');
  const { MODELLKATALOG } = await import('../data/modellkatalog.js');
  const { readFile } = await import('node:fs/promises');
  // Diadoras «Foot length» er lik JP-kolonnen, altså ikke foten. Anslag fra US for løpesko: EU 43 = US 10 = 270,9 mm, og likt for dame.
  assert.equal(fotlengde('Diadora', 43, 'herre'), 270.9);
  assert.equal(fotlengde('Diadora', 43, 'dame'), 270.9);
  assert.equal(storrelseIMerke({ merke: 'Adidas', str: 44, passform: 'passe' }, 'Diadora', { kjonn: 'herre' }).eu, 43);
  assert.equal(storrelseIMerke({ merke: 'Adidas', str: 44, passform: 'passe' }, 'Diadora', { kjonn: 'herre' }).anslag, true);
  assert.equal(fotlengde('Merrell', 42, 'dame'), fotlengde('Merrell', 42, 'herre'));
  // Samme EU skal gi samme fot for herre og dame hos merkene vi anslår, innenfor en halv størrelse.
  for (const m of ['Merrell', 'Salming', 'Under Armour', 'CMP']) assert.ok(Math.abs(fotlengde(m, 42, 'dame') - fotlengde(m, 42, 'herre')) < 4.3, m);
  assert.equal(katalograd('Brooks Ghost Trail 2 herre').modell, 'Ghost Trail 2');
  assert.equal(katalograd('Brooks Cascadia 19 herre').modell, 'Cascadia 19');
  assert.deepEqual(finnModell({ merke: 'Salomon', navn: 'Salomon XA Pro V9 GTX Herre', kategori: '' }), { egen: true, navn: 'Salomon XA Pro 3D V9 GTX' });
  assert.deepEqual(finnModell({ merke: 'Salming', navn: 'Salming Greyhound Herre', kategori: '' }), { egen: false, navn: 'Salming Greyhound' });
  const navn = new Set(MODELLKATALOG.map((r) => `${r.merke} ${r.modell}`));
  for (const m of JSON.parse(await readFile(new URL('../data/butikkpriser.json', import.meta.url), 'utf8')).modeller) assert.equal(m.egen, navn.has(m.navn), m.navn);
});

test('fra merke til merke: hvert par har én side, og svaret er det samme som på forsiden', async () => {
  const { readFile, readdir } = await import('node:fs/promises');
  const { storrelseIMerke, visEu } = await import('../src/passform.js');
  const rot = new URL('../guide/omregning/', import.meta.url);
  const par = (await readdir(rot, { withFileTypes: true })).filter((x) => x.isDirectory()).map((x) => x.name);
  assert.equal(par.length, 28);
  const side = await readFile(new URL('adidas-og-salomon/index.html', rot), 'utf8');
  const r = storrelseIMerke({ merke: 'adidas', str: 44, passform: 'passe' }, 'salomon', { kjonn: 'herre' });
  assert.ok(side.includes(`44 i Adidas blir ${visEu(r.eu)} i Salomon`));
  // Modellen skal kunne velges på begge sidene, både den du har og den du vil ha.
  assert.ok(side.includes('id="k-modell"') && side.includes('id="k-ny"') && side.includes('Speedcross 6'));
  const kart = await readFile(new URL('../sitemap.xml', import.meta.url), 'utf8');
  for (const x of par) { assert.ok(kart.includes(`/guide/omregning/${x}/`), x); assert.doesNotMatch(await readFile(new URL(`${x}/index.html`, rot), 'utf8'), /undefined|NaN|null i /); }
});

test('alle steder man velger skoen man har, kan man også velge modellen', async () => {
  const { readFile } = await import('node:fs/promises');
  const les = (f) => readFile(new URL(`../${f}`, import.meta.url), 'utf8');
  for (const [f, id] of [['sok/index.html', 'ms-modell'], ...(VIS_PRISER ? [['guide/priser/index.html', 'v-modell']] : []), ['guide/storrelse/hoka/clifton-10/index.html', 'k-modell'], ['guide/omregning/adidas-og-salomon/index.html', 'k-modell']]) assert.ok((await les(f)).includes(`id="${id}"`), f);
  assert.ok((await les('index.html')).includes('Hvilken modell fra'));
});
test('Hokas endrede damemodeller: ny hos Hoka får vanlig størrelse, Hoka-brukere en halv ned', async () => {
  const { storrelseIMerke } = await import('../src/passform.js');
  const i = (merke, modell, mer = {}) => storrelseIMerke({ merke, str: 38 + 2 / 3, passform: 'passe', ...mer }, 'hoka', { modell, kjonn: 'dame' }).eu;
  assert.equal(i('adidas', 'Clifton 10'), i('adidas', ''));
  assert.ok(i('hoka', 'Clifton 10') < i('hoka', ''));
  assert.ok(i('adidas', 'Clifton 10', { flere: [{ merke: 'Hoka', str: 38 + 2 / 3, passform: 'passe' }] }) < i('adidas', ''));
});

test('utenfor merkets tabell gir vi ingen størrelse, men sier hvorfor', async () => {
  const { ingenSvar, ingenSvarTekst } = await import('../src/passform.js');
  for (const m of ['hoka', 'puma', 'cmp', 'on', 'altra']) {
    assert.equal(storrelseForFot(300, m, { kjonn: 'dame' }), null, m);
    assert.equal(ingenSvar({ fotMm: 300, passform: 'passe' }, m, { kjonn: 'dame' }), 'stor', m);
  }
  assert.equal(storrelseForFot(180, 'hoka', { kjonn: 'herre' }), null);
  assert.equal(storrelseForFot(340, 'adidas', { kjonn: 'herre' }), null);
  assert.equal(storrelseForFot(271, 'adidas').eu, 44);
  // Det samme når størrelsen regnes fra en sko: største Hoka til herre som er for liten, har ingen større utgave.
  assert.equal(storrelseIMerke({ merke: 'Hoka', str: 50, passform: 'liten' }, 'hoka', { kjonn: 'herre' }), null);
  assert.equal(storrelseIMerke({ merke: 'Hoka', str: 50, passform: 'passe' }, 'hoka', { kjonn: 'herre' }).eu, 50);
  assert.equal(ingenSvar({ fotMm: 245, passform: 'passe' }, 'asics', { kjonn: 'dame' }), 'dame');
  assert.equal(ingenSvar({ fotMm: 245, passform: 'passe' }, 'vj', { kjonn: 'dame' }), 'tabell');
  assert.equal(ingenSvar({ fotMm: 245, passform: 'passe' }, 'hoka', { kjonn: 'dame' }), null);
  for (const g of ['stor', 'liten', 'dame', 'tabell', 'skoen']) assert.ok(ingenSvarTekst(g, 'hoka', 'dame').length > 20, g);
});

test('ingen størrelse vi foreslår, ligger mer enn et halvt steg fra foten', async () => {
  const { MERKER_MED_TABELL } = await import('../src/passform.js');
  for (const m of MERKER_MED_TABELL) for (const kjonn of ['herre', 'dame']) for (let mm = 180; mm <= 340; mm++) {
    const r = storrelseForFot(mm, m, { kjonn });
    if (r) assert.ok(Math.abs(r.mm - mm) <= 5.1, `${m} ${kjonn} ${mm} mm ga ${r.eu} (${r.mm} mm)`);
  }
});

test('råd fra en forhandler gir anslag, og råd fra merket gjør det ikke', async () => {
  const { fraForhandler } = await import('../src/passform.js');
  const evo = { merke: 'Adidas', modell: 'Adizero Evo SL', str: 44, passform: 'passe' };
  assert.equal(storrelseIMerke(evo, 'hoka', { modell: 'Cielo X1 2.0', kjonn: 'herre' }).anslag, true);
  assert.equal(storrelseIMerke(evo, 'hoka', { modell: 'Speedgoat 7', kjonn: 'herre' }).anslag, false);
  assert.equal(fraForhandler('hoka', 'Mach 7', 'herre'), false);
  assert.equal(fraForhandler('hoka', 'Clifton 11', 'dame'), false);
});

test('en modell låner aldri størrelsesrådet fra en annen utgave', async () => {
  const { MODELLKATALOG } = await import('../data/modellkatalog.js');
  const { MODELLPASSFORM } = await import('../data/modellpassform.js');
  const { passformFor } = await import('../src/data/modeller.js');
  const lik = (a, b) => a.toLowerCase() === b.toLowerCase();
  for (const { merke, modell } of MODELLKATALOG) for (const k of ['herre', 'dame']) {
    const r = passformFor(`${merke} ${modell} ${k}`);
    if (r && !r.generelt) assert.ok(MODELLPASSFORM.some((x) => lik(x.merke, merke) && lik(x.modell, modell) && (!x.kjonn || x.kjonn === k)), `${merke} ${modell} ${k}`);
  }
});

test('bredde: herremål brukes aldri for dame, og to sko som spriker, varsles', async () => {
  const { fotFraSko } = await import('../src/passform.js');
  assert.equal(breddeForFot('new balance', 40, 99, 'dame'), null);
  assert.ok(breddeForFot('new balance', 40, 99, 'herre'));
  assert.ok(breddeForFot('inov8', 42, 100, 'dame'));
  const sko = (str) => ({ merke: 'Adidas', str: 44, passform: 'passe', flere: [{ merke: 'Hoka', str, passform: 'passe' }] });
  assert.equal(fotFraSko(sko(47 + 1 / 3), 'herre').sprik, true);
  assert.equal(storrelseIMerke(sko(47 + 1 / 3), 'nike', { kjonn: 'herre' }).anslag, true);
  assert.equal(fotFraSko(sko(44), 'herre').sprik, undefined);
});

test('alle modellsidene bruker samme mal: rådet først, så størrelsen, så fakta', async () => {
  const { readdir, readFile } = await import('node:fs/promises');
  const rot = new URL('../guide/storrelse/', import.meta.url);
  const sider = (await readdir(rot, { recursive: true })).filter((x) => /^[^/]+\/[^/]+\/index\.html$/.test(x));
  assert.ok(sider.length > 600);
  for (const f of sider) {
    const html = await readFile(new URL(f, rot), 'utf8');
    assert.ok(html.includes('href="/guide/modell.css"'), f);
    const [raad, storrelse, fakta] = [/liten eller stor i størrelsen\?<\/h2>/, /id="kalk"|egen størrelsestabell<\/h2>|Hvilke størrelser lages/, /<h2>Kort fortalt<\/h2>/].map((x) => html.search(x));
    assert.ok(raad > 0 && raad < storrelse && storrelse < fakta, f);
    assert.doesNotMatch(html, /<p class="msvar">\s*<\/p>|undefined|NaN/, f);
  }
});
