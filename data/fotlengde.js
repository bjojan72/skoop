// Fotlengde i millimeter som hver EU-størrelse er laget for, fra merkenes egne tabeller.
// Bare offisielle tall. Tredjepartstabeller spriker med opptil 1 cm og brukes ikke.
// Brukes av størrelsesomregneren i src/passform.js.

import { STORRELSESTABELLER } from './storrelsestabeller.js';

// Anslått fotlengde for merker som ikke oppgir den selv. Amerikanske størrelser bygger på Brannock-standarden:
// herre US = 3 × fotlengde i tommer − 22. Formelen treffer de offisielle fotlengdene til Nike, Adidas og Hoka
// innenfor 1,5 mm (US 9: 26,25 cm mot 26,2, 26,3 og 26,4). `dameTillegg` er hvor mye dame-US ligger over herre-US
// hos merket (1,5 hos New Balance). Resultatet er et anslag og merkes slik i omregneren.
function fraUs(tilEu, dameTillegg) {
  return Object.fromEntries(Object.entries(tilEu)
    .map(([us, eu]) => [eu, Math.round(((Number(us) - dameTillegg + 22) / 3) * 254) / 10]));
}

export const FOTLENGDE = {
  'new balance': {
    // New Balance oppgir bare «Length (cm)», som er den japanske størrelsen (US 9 = 27 cm) med tåplass bakt inn,
    // ikke foten skoen er laget for. Fotlengden er derfor et ANSLAG fra merkets egen US-størrelse (se fraUs).
    // Kilde for US og EU: newbalance.com «Size & Width Guide», sjekket 21.12.2026.
    kilde: 'New Balance sin US-størrelse og Brannock-standarden',
    anslag: true,
    mm: fraUs(STORRELSESTABELLER['new balance'].tilEu, 0),
    dame: fraUs(STORRELSESTABELLER['new balance'].tilEuDame, 1.5),
    // Fotbredde i mm for Standard D, Wide 2E og X-Wide 4E, herre. Samme kilde, «Find your width».
    bredde: {
      38.5: [97, 101, 104], 39.5: [98, 102, 105], 40: [99, 103, 106], 40.5: [100, 104, 107], 41.5: [101, 105, 108],
      42: [102, 106, 109], 42.5: [104, 107, 110], 43: [105, 108, 111], 44: [106, 109, 113], 44.5: [107, 110, 114],
      45: [108, 111, 115], 45.5: [109, 113, 116], 46.5: [110, 114, 117], 47: [111, 115, 118], 47.5: [112, 116, 119],
      48.5: [113, 117, 120], 49: [114, 118, 121], 50: [116, 120, 123], 51: [118, 122, 125],
    },
  },
  altra: {
    // Altra oppgir CM, som er den japanske størrelsen (US 9 = 27 cm), ikke foten skoen er laget for.
    // Fotlengden er derfor et ANSLAG fra merkets egen US-størrelse (se fraUs). Dame-US ligger 1,5 over herre-US.
    kilde: 'Altra sin US-størrelse og Brannock-standarden',
    anslag: true,
    mm: fraUs(STORRELSESTABELLER.altra.tilEu, 0),
    dame: fraUs(STORRELSESTABELLER.altra.tilEuDame, 1.5),
  },
  brooks: {
    // Brooks oppgir ikke fotlengde i sin sammenligningstabell. ANSLAG fra merkets egen US-størrelse (se fraUs).
    // Dame-US ligger 1,5 over herre-US hos Brooks (herre 7 og dame 8,5 er begge EU 40).
    kilde: 'Brooks sin US-størrelse og Brannock-standarden',
    anslag: true,
    mm: fraUs(STORRELSESTABELLER.brooks.tilEu, 0),
    dame: fraUs(STORRELSESTABELLER.brooks.tilEuDame, 1.5),
  },
  asics: {
    // Asics oppgir bare kolonnen CM, som er den japanske størrelsen (US 9 = 27 cm). Asics Australia ber kunden
    // legge 1–1,5 cm til fotmålet før tabellen leses, så CM er ikke fotlengden. Fotlengden er derfor et ANSLAG
    // fra merkets egen US-størrelse (se fraUs). Asics sin egen regel gir en fot som er 2–7 mm kortere enn anslaget.
    // Kilde for US og EU: asics.com «ASICS Size Guide», Men's Shoes Size Chart, sjekket 21.12.2026.
    kilde: 'Asics sin US-størrelse og Brannock-standarden',
    anslag: true,
    bareHerre: true,
    mm: fraUs(STORRELSESTABELLER.asics.tilEu, 0),
  },
  saucony: {
    // Saucony har kolonnen «Foot Length (in)», men tallene er de samme som JPN-kolonnen (US 9 = 10 5/8 tommer = 27 cm),
    // altså den japanske størrelsen og ikke foten skoen er laget for. Fotlengden er derfor et ANSLAG fra merkets
    // egen US-størrelse (se fraUs), slik som hos New Balance, Asics, Altra og Mizuno. Dame-US ligger 1,5 over herre-US.
    kilde: 'Saucony sin US-størrelse og Brannock-standarden',
    anslag: true,
    anslagTekst: 'Saucony har en kolonne for fotlengde i tabellen sin, men tallene der er de samme som den japanske størrelsen, og den er lengre enn foten. Tallene under er derfor vårt anslag, regnet fra Sauconys egne amerikanske størrelser. De kan avvike med en halv størrelse.',
    raad: { tekst: 'Saucony anbefaler å velge en størrelse større i løpesko enn i hverdagsskoene dine.', kilde: 'https://www.saucony.com/en/content?caid=sizechart-universal' },
    mm: fraUs(STORRELSESTABELLER.saucony.tilEu, 0),
    dame: fraUs(STORRELSESTABELLER.saucony.tilEuDame, 1.5),
  },
  mizuno: {
    // Mizuno oppgir «Japan (CM)», som er den japanske størrelsen (US 9 = 27 cm), ikke foten skoen er laget for.
    // Fotlengden er derfor et ANSLAG fra merkets egen US-størrelse (se fraUs). Dame-US ligger 1,5 over herre-US.
    kilde: 'Mizuno sin US-størrelse og Brannock-standarden',
    anslag: true,
    mm: fraUs(STORRELSESTABELLER.mizuno.tilEu, 0),
    dame: fraUs(STORRELSESTABELLER.mizuno.tilEuDame, 1.5),
  },
  puma: {
    // Puma oppgir ikke fotlengde i størrelsesguiden. ANSLAG fra merkets egen US-størrelse (se fraUs).
    kilde: 'Puma sin US-størrelse og Brannock-standarden',
    anslag: true,
    mm: fraUs(STORRELSESTABELLER.puma.tilEu, 0),
    dame: fraUs(STORRELSESTABELLER.puma.tilEuDame, 1.5),
  },
  salomon: {
    // Kilde: Salomons egen «Footwear Sizing Guide» (sg.salomon.com), kolonnen «Foot length (cm)». Sjekket 23.12.2026.
    // Samme EU-størrelse og fotlengde for herre og dame. JP-kolonnen ligger 5 mm over og brukes ikke.
    kilde: 'Salomons offisielle størrelsestabell',
    mm: {
      36: 215, [36 + 2 / 3]: 220, [37 + 1 / 3]: 225, 38: 230, [38 + 2 / 3]: 235, [39 + 1 / 3]: 240, 40: 245,
      [40 + 2 / 3]: 250, [41 + 1 / 3]: 255, 42: 260, [42 + 2 / 3]: 265, [43 + 1 / 3]: 270, 44: 275, [44 + 2 / 3]: 280,
      [45 + 1 / 3]: 285, 46: 290, [46 + 2 / 3]: 295, [47 + 1 / 3]: 300, 48: 305, [48 + 2 / 3]: 310, [49 + 1 / 3]: 315,
      50: 320, [50 + 2 / 3]: 325,
    },
  },
  craft: {
    // Craft oppgir CM uten forklaring. US 9 er 27 cm, altså den japanske størrelsen (som hos Asics og Mizuno), ikke foten.
    // Fotlengden er derfor et ANSLAG fra merkets egen US-størrelse (se fraUs). Dame-US ligger 1 over herre-US (EU 42: 10 og 9).
    kilde: 'Craft sin US-størrelse og Brannock-standarden',
    anslag: true,
    anslagTekst: 'Craft oppgir centimeter i størrelsesguiden sin, men forklarer ikke hva som er målt. Tallene følger den japanske størrelsen, som er lengre enn foten. Tallene under er derfor vårt anslag, regnet fra Crafts egne amerikanske størrelser. De kan avvike med en halv størrelse.',
    mm: fraUs(STORRELSESTABELLER.craft.tilEu, 0),
    dame: fraUs(STORRELSESTABELLER.craft.tilEuDame, 1),
  },
  'la sportiva': {
    // La Sportiva oppgir ikke fotlengde (lasportiva.com/no/footwear-size-guide, lest 27.12.2026). ANSLAG fra merkets egen US-størrelse
    // for herre (se fraUs). Tabellen har mellomtrinn skrevet «6,5+». De er lagt midt mellom naboene (6,75). Samme EU for herre og dame.
    kilde: 'La Sportiva sin US-størrelse og Brannock-standarden',
    anslag: true,
    mm: fraUs({ 4.5: 36, 4.75: 36.5, 5: 37, 5.5: 37.5, 6: 38, 6.5: 38.5, 6.75: 39, 7: 39.5, 7.5: 40, 8: 40.5, 8.5: 41, 8.75: 41.5, 9: 42, 9.5: 42.5, 10: 43, 10.5: 43.5, 10.75: 44, 11: 44.5, 11.5: 45, 12: 45.5, 12.5: 46, 12.75: 46.5, 13: 47, 13.5: 47.5, 14: 48, 14.5: 48.5, 15: 49, 15.5: 49.5, 16: 50 }, 0),
  },
  inov8: {
    // Kilde: inov8.com/no/size-guide, kolonnen «Foot Length (mm)», lest 27.12.2026. Samme UK, EU og fotlengde for herre og dame.
    // UK 14 / EU 50 står med 305 mm hos inov8, bare 4 mm over UK 13. Gjengitt slik merket skriver det.
    kilde: 'inov8 sin offisielle størrelsestabell',
    raad: { tekst: 'inov8 anbefaler å måle begge føttene og velge størrelse etter den lengste.', kilde: 'https://www.inov8.com/no/size-guide' },
    mm: { 35.5: 216, 36: 220, 37: 225, 37.5: 229, 38: 233, 38.5: 237, 39.5: 242, 40: 246, 40.5: 250, 41.5: 254, 42: 259, 42.5: 263, 43: 267, 44: 271, 44.5: 275, 45: 279, 45.5: 284, 46.5: 288, 47: 292, 48: 301, 50: 305 },
    // Fotbredde i mm for Standard og Wide, fra breddeguiden på samme side. Precision ligger 5 mm under Standard.
    breddeFelles: true, // samme guide for herre og dame
    bredde: { 35.5: [85, 90], 36: [85, 90], 37: [87, 92], 37.5: [87, 92], 38: [89, 94], 38.5: [91, 96], 39.5: [91, 96], 40: [93, 98], 40.5: [93, 98], 41.5: [95, 100], 42: [95, 100], 42.5: [98, 103], 43: [98, 103], 44: [100, 105], 44.5: [100, 105], 45: [102, 107], 45.5: [102, 107], 46.5: [104, 109], 47: [104, 109], 48: [107, 112], 50: [107, 112] },
  },
  diadora: {
    // Diadora har kolonnen «Foot length (mm)», men tallene er de samme som JP-kolonnen på hver linje (EU 44 = 280 mm = JP 28), altså den
    // japanske størrelsen, slik som hos Saucony. Adidas har også JP 280 på EU 44, men oppgir 271 mm fot. Fotlengden er derfor et ANSLAG fra
    // merkets egen US-størrelse for herre i «Running/Tennis/Football shoes» (se fraUs). Dame-US ligger 1,5 over, med samme EU.
    // Kilde: diadora.com/en/no/sizechart, lest 30.12.2026.
    kilde: 'Diadora sin US-størrelse og Brannock-standarden',
    anslag: true,
    anslagTekst: 'Diadora har en kolonne for fotlengde i tabellen sin, men tallene der er de samme som den japanske størrelsen, og den er vanligvis lengre enn foten. Tallene under er derfor vårt anslag, regnet fra Diadoras egne amerikanske størrelser for løpesko. De kan avvike med en halv størrelse.',
    raad: { tekst: 'Er du mellom to størrelser, anbefaler Diadora den minste for tettere passform og den største for romsligere passform.', kilde: 'https://www.diadora.com/en/no/sizechart' },
    mm: fraUs({ 3.5: 35, 4: 35.5, 4.5: 36, 5: 36.5, 5.5: 37, 6: 38, 6.5: 38.5, 7: 39, 7.5: 40, 8: 40.5, 8.5: 41, 9: 42, 9.5: 42.5, 10: 43, 10.5: 44, 11: 44.5, 11.5: 45, 12: 45.5, 12.5: 46, 13: 47, 13.5: 47.5, 14: 48, 14.5: 49, 15: 49.5 }, 0),
  },
  merrell: {
    // Merrell oppgir bare JPN uten forklaring (merrell.com/NO, All Size Charts, lest 28.12.2026). ANSLAG fra merkets egen US-størrelse
    // (se fraUs). Dame-US ligger 2 over herre-US (EU 40: 9 og 7).
    kilde: 'Merrell sin US-størrelse og Brannock-standarden',
    anslag: true,
    mm: fraUs({ 7: 40, 7.5: 41, 8: 41.5, 8.5: 42, 9: 43, 9.5: 43.5, 10: 44, 10.5: 44.5, 11: 45, 11.5: 46, 12: 46.5, 12.5: 47, 13: 48, 14: 49, 15: 50, 16: 51 }, 0),
    dame: fraUs({ 5: 35, 5.5: 35.5, 6: 36, 6.5: 37, 7: 37.5, 7.5: 38, 8: 38.5, 8.5: 39, 9: 40, 9.5: 40.5, 10: 41, 10.5: 42, 11: 42.5, 11.5: 43 }, 2),
  },
  salming: {
    // Salming oppgir CM og ber deg legge 5 til 10 mm til fotlengden. CM er altså ikke foten (salming.com, Storleksguide Skor, lest 28.12.2026).
    // ANSLAG fra merkets egen US-størrelse (se fraUs), som treffer midt i det spennet. Dame-US ligger 1,5 over herre-US (EU 42: 10 og 8,5).
    kilde: 'Salming sin US-størrelse og Brannock-standarden',
    anslag: true,
    anslagTekst: 'Salming oppgir centimeter i størrelsesguiden sin, og ber deg legge til 5 til 10 mm på fotlengden for å finne størrelsen. Tallene under er vårt anslag på selve foten, regnet fra Salmings egne amerikanske størrelser. De kan avvike med en halv størrelse.',
    mm: fraUs({ 7.5: 40 + 2 / 3, 8: 41 + 1 / 3, 8.5: 42, 9: 42 + 2 / 3, 9.5: 43 + 1 / 3, 10: 44, 10.5: 44 + 2 / 3, 11: 45 + 1 / 3, 11.5: 46, 12: 46 + 2 / 3, 12.5: 47 + 1 / 3, 13: 48, 13.5: 48 + 2 / 3, 14: 49 + 1 / 3 }, 0),
    dame: fraUs({ 5.5: 36, 6: 36 + 2 / 3, 6.5: 37 + 1 / 3, 7: 38, 7.5: 38 + 2 / 3, 8: 39 + 1 / 3, 8.5: 40, 9: 40 + 2 / 3, 9.5: 41 + 1 / 3, 10: 42, 10.5: 42 + 2 / 3 }, 1.5),
  },
  'under armour': {
    // Under Armour skriver at CM er målt fra hæl til tå, men tommene på samme rad er kortere (US 9: 27 cm og 10 1/4 tommer = 26 cm),
    // og flere damestørrelser deler samme CM. Tallene motsier hverandre, så fotlengden er et ANSLAG fra merkets egen US-størrelse (se fraUs).
    // Dame-US ligger 1,5 over herre-US (EU 40: 8,5 og 7). Kilde: underarmour.no, size-guide, lest 28.12.2026.
    kilde: 'Under Armour sin US-størrelse og Brannock-standarden',
    anslag: true,
    anslagTekst: 'Under Armour oppgir både centimeter og tommer i størrelsesguiden sin, men de to stemmer ikke med hverandre. Tallene under er derfor vårt anslag, regnet fra Under Armours egne amerikanske størrelser. De kan avvike med en halv størrelse.',
    raad: { tekst: 'Er du mellom to størrelser, anbefaler Under Armour å gå opp.', kilde: 'https://www.underarmour.no/en-no/t/size-guide/mens-footwear/' },
    mm: fraUs({ 7: 40, 7.5: 40.5, 8: 41, 8.5: 42, 9: 42.5, 9.5: 43, 10: 44, 10.5: 44.5, 11: 45, 11.5: 45.5, 12: 46, 12.5: 47, 13: 47.5, 13.5: 48, 14: 48.5, 14.5: 49, 15: 49.5, 15.5: 50, 16: 50.5 }, 0),
    dame: fraUs({ 5: 35.5, 5.5: 36, 6: 36.5, 6.5: 37.5, 7: 38, 7.5: 38.5, 8: 39, 8.5: 40, 9: 40.5, 9.5: 41, 10: 42, 10.5: 42.5, 11: 43, 11.5: 44, 12: 44.5 }, 1.5),
  },
  cmp: {
    // CMP oppgir CM uten forklaring, og kaller størrelsen IT (cmpsport.com, «Table guide» på Altak, lest 28.12.2026). ANSLAG fra merkets
    // egen US-størrelse (se fraUs). Dame-US ligger 1 over herre-US (42: 10 og 9). Bare hele størrelser.
    kilde: 'CMP sin US-størrelse og Brannock-standarden',
    anslag: true,
    anslagTekst: 'CMP oppgir centimeter i størrelsesguiden sin, men forklarer ikke hva som er målt. Tallene under er derfor vårt anslag, regnet fra CMPs egne amerikanske størrelser. CMP lager bare hele størrelser, så de kan avvike mer enn hos andre merker.',
    mm: fraUs({ 6.5: 39, 7.5: 40, 8: 41, 9: 42, 10: 43, 10.5: 44, 11.5: 45, 12: 46, 13: 47 }, 0),
    dame: fraUs({ 5.5: 36, 6: 37, 7: 38, 7.5: 39, 8.5: 40, 9: 41, 10: 42 }, 1),
  },
  nnormal: {
    // Kilde: nnormal.com, størrelsesguiden på Kjerag 02, kolonnen «Foot (cm)», lest 27.12.2026. Samme EU og fotlengde for herre og dame.
    kilde: 'NNormals offisielle størrelsestabell',
    raad: { tekst: 'Er du mellom to størrelser, anbefaler NNormal å gå ned hvis du har smal fot eller vil ha tett passform, og opp hvis du har bred fot eller vil ha løsere passform.', kilde: 'https://www.nnormal.com/en_NO/men/shoes/kjerag/nnormal-kjerag_02_shoe_burgundy-N1ZKGM2-002' },
    mm: { [36 + 2 / 3]: 229, [37 + 1 / 3]: 233, 38: 237, [38 + 2 / 3]: 241, [39 + 1 / 3]: 245, 40: 250, [40 + 2 / 3]: 254, [41 + 1 / 3]: 258, 42: 262, [42 + 2 / 3]: 267, [43 + 1 / 3]: 271, 44: 275, [44 + 2 / 3]: 279, [45 + 1 / 3]: 284, 46: 288, [46 + 2 / 3]: 292, [47 + 1 / 3]: 296, [48 + 2 / 3]: 305 },
  },
  icebug: {
    // Icebug oppgir CM, men skriver «The cm and inches length is the length of the innersole». Det er innersålen, ikke foten.
    // Fotlengden er derfor et ANSLAG fra merkets egen US-størrelse (se fraUs). Dame-US ligger 1,5 over herre-US (EU 40: 8,5 og 7).
    kilde: 'Icebug sin US-størrelse og Brannock-standarden',
    anslag: true,
    anslagTekst: 'Icebug oppgir centimeter i størrelsesguiden sin, men skriver selv at det er lengden på innersålen, ikke på foten. Tallene under er derfor vårt anslag, regnet fra Icebugs egne amerikanske størrelser. De kan avvike med en halv størrelse.',
    mm: fraUs(STORRELSESTABELLER.icebug.usTilEu, 0),
    dame: fraUs(STORRELSESTABELLER.icebug.usTilEuDame, 1.5),
  },
  on: {
    // Kilde: on.com «Size & Fit» på Cloudmonster 3, herre og dame, lest 27.12.2026. On oppgir JP-størrelse i cm og skriver selv
    // at den er fotlengden pluss «about 1 cm». Fotlengden er derfor JP minus 10 mm, og merkes som ANSLAG fordi On sier «about».
    kilde: 'On sin offisielle størrelsestabell (JP-størrelse minus ca. 1 cm)',
    anslag: true,
    anslagTekst: 'On oppgir den japanske størrelsen i centimeter, og skriver selv at den er fotlengden pluss omtrent 1 cm. Tallene under er regnet ut fra det, og kan avvike litt.',
    mm: { 40: 240, 40.5: 245, 41: 250, 42: 255, 42.5: 260, 43: 265, 44: 270, 44.5: 275, 45: 280, 46: 285, 47: 290, 47.5: 295, 48: 300, 49: 310 },
    dame: { 36: 210, 36.5: 215, 37: 220, 37.5: 225, 38: 230, 38.5: 235, 39: 240, 40: 245, 40.5: 250, 41: 255, 42: 260, 42.5: 265, 43: 270, 44: 280 },
  },
  adidas: {
    // Kilde: adidas.com «Size Guide», Men's and women's Adidas footwear sizing, «Heel-toe» i cm. Sjekket 21.12.2026.
    // Samme tabell for herre og dame. JP-raden er skostørrelse, ikke fotlengde, og brukes ikke.
    kilde: 'adidas sin offisielle størrelsestabell',
    mm: {
      36: 221, [36 + 2 / 3]: 225, [37 + 1 / 3]: 229, 38: 233, [38 + 2 / 3]: 238, [39 + 1 / 3]: 242, 40: 246,
      [40 + 2 / 3]: 250, [41 + 1 / 3]: 255, 42: 259, [42 + 2 / 3]: 263, [43 + 1 / 3]: 267, 44: 271, [44 + 2 / 3]: 276,
      [45 + 1 / 3]: 280, 46: 284, [46 + 2 / 3]: 288, [47 + 1 / 3]: 293, 48: 297, [48 + 2 / 3]: 301, [49 + 1 / 3]: 305,
      50: 310, [50 + 2 / 3]: 314,
    },
  },
  nike: {
    // Kilde: nike.com/size-fit/mens-footwear, «Foot Length (in)», omregnet til mm. Sjekket 21.12.2026.
    // Nike skriver selv at CM-tallet på esken ikke er fotlengden.
    kilde: 'Nikes offisielle størrelsestabell',
    mm: {
      36: 220.7, 36.5: 223.8, 37.5: 228.6, 38: 233.4, 38.5: 236.5, 39: 241.3, 40: 246.1, 40.5: 249.2,
      41: 254.0, 42: 258.8, 42.5: 261.9, 43: 266.7, 44: 271.5, 44.5: 274.6, 45: 279.4, 45.5: 284.2,
      46: 287.3, 47: 292.1, 47.5: 296.9, 48: 300.0, 48.5: 304.8, 49: 309.6, 49.5: 312.7, 50: 317.5,
    },
  },
  hoka: {
    // Kilde: hoka.com «Men's Shoes Size Guide», Foot Length (mm). Sjekket 21.12.2026.
    // Bekreftet av Hokas tabell i tommer (US 9 = 10 25/64 in = 264 mm, US 10 = 10 45/64 in = 272 mm).
    kilde: 'Hokas offisielle størrelsestabell',
    mm: {
      [39 + 1 / 3]: 243, 40: 247, [40 + 2 / 3]: 251, [41 + 1 / 3]: 256, 42: 260, [42 + 2 / 3]: 264,
      [43 + 1 / 3]: 268, 44: 272, [44 + 2 / 3]: 277, [45 + 1 / 3]: 281, 46: 285, [46 + 2 / 3]: 289,
      [47 + 1 / 3]: 294, 48: 298, [48 + 2 / 3]: 302, [49 + 1 / 3]: 306, 50: 311,
    },
    // Fotbredde i mm for normal, bred (Wide) og ekstra bred (X-Wide). Kilde: hoka.com «Men's Shoes Size Guide».
    // Bred og ekstra bred bekreftet av Hokas tabell i tommer (US 9: 4 1/4 in = 108 mm, 4 29/64 in = 113 mm).
    bredde: {
      [39 + 1 / 3]: [95, 103, 107], 40: [96, 104, 108], [40 + 2 / 3]: [97, 105, 109], [41 + 1 / 3]: [98, 106, 110],
      42: [99, 107, 111], [42 + 2 / 3]: [100, 108, 112], [43 + 1 / 3]: [101, 109, 113], 44: [102, 110, 114],
      [44 + 2 / 3]: [103, 111, 115], [45 + 1 / 3]: [104, 112, 116], 46: [105, 113, 117], [46 + 2 / 3]: [106, 114, 118],
      [47 + 1 / 3]: [107, 115, 119], 48: [108, 116, 120], [48 + 2 / 3]: [109, 117, 121], [49 + 1 / 3]: [111, 119, 123],
      50: [112, 120, 124],
    },
    // Kilde: hoka.com «Women's Shoes Size Guide». Dame har normal og bred.
    breddeDame: {
      36: [87, 93], [36 + 2 / 3]: [88, 93], [37 + 1 / 3]: [89, 95], 38: [90, 96], [38 + 2 / 3]: [91, 97],
      [39 + 1 / 3]: [92, 98], 40: [93, 99], [40 + 2 / 3]: [94, 100], [41 + 1 / 3]: [95, 101], 42: [96, 102],
      [42 + 2 / 3]: [97, 103], [43 + 1 / 3]: [98, 104], 44: [99, 105], [44 + 2 / 3]: [100, 106], [45 + 1 / 3]: [101, 107],
    },
    // Kilde: hoka.com «Women's Shoes Size Guide», Foot Length (mm). Sjekket 21.12.2026.
    dame: {
      [35 + 1 / 3]: 215, 36: 220, [36 + 2 / 3]: 224, [37 + 1 / 3]: 229, 38: 233, [38 + 2 / 3]: 237,
      [39 + 1 / 3]: 241, 40: 245, [40 + 2 / 3]: 250, [41 + 1 / 3]: 254, 42: 258, [42 + 2 / 3]: 262,
      [43 + 1 / 3]: 267, 44: 271, [44 + 2 / 3]: 275, [45 + 1 / 3]: 279,
    },
  },
};

// Modeller som er kortere eller lengre enn merkets vanlige størrelse, i halve størrelser.
// Positivt tall: modellen er kort, gå opp. Gjelder modellnavn som inneholder teksten.
// Kilder, sjekket 21.12.2026: Framsport (norsk Hoka-forhandler) sin størrelsesguide for de korte
// modellene. Hoka selv for dame Clifton 10, Arahi 8 og Challenger 8: en halv størrelse ned.
// Lagt til 27.12.2026 fra hoka.com/en/no, samme tekst fra Hoka: dame Clifton 11, Clifton PRO, Arahi 9 og Rincon 5.
export const MODELLJUSTERING = {
  hoka: [
    { modell: 'mach 6', halve: 1, forhandler: true }, { modell: 'mach 7', halve: 1 },
    { modell: 'mach x', halve: 1, forhandler: true }, { modell: 'cielo x1', halve: 1, forhandler: true },
    { modell: 'rocket x 3', halve: 1, forhandler: true }, { modell: 'tecton x', halve: 1, forhandler: true },
    { modell: 'bondi sr', halve: 1, forhandler: true }, { modell: 'skyward x 2', halve: 1, forhandler: true },
    { modell: 'speedgoat 7', halve: 1 }, { modell: 'mafate hike', halve: 1, forhandler: true },
    { modell: 'arahi 8', halve: -1, kjonn: 'dame' }, { modell: 'arahi sr', halve: -1, kjonn: 'dame' },
    { modell: 'challenger 8', halve: -1, kjonn: 'dame' }, { modell: 'clifton 10', halve: -1, kjonn: 'dame' },
    { modell: 'clifton 11', halve: -1, kjonn: 'dame' }, { modell: 'clifton pro', halve: -1, kjonn: 'dame' },
    { modell: 'arahi 9', halve: -1, kjonn: 'dame' }, { modell: 'rincon 5', halve: -1, kjonn: 'dame' },
  ],
};

// Merker som viser sin egen tabell, men som vi ALDRI regner om til eller fra andre merker.
// VJ: cm-kolonnen er fotlengde (overskriften «Foot length» på vjshoes.no/en/pages/size-guide, lest 27.12.2026), men med
// konkurransepassform og bare noen få millimeter foran tærne. Regnet om mot andre merker gir både cm og US en størrelse
// under det VJ selv anbefaler («vanlig størrelse» på Ultra 3 og Ultra Winter). VJs egne råd går derfor foran.
// `skala` er VJs egen «Fit Scale» per modell, 1 er smalest og 5 er bredest. Modeller uten oppgitt tall står ikke her.
export const EGNE_TABELLER = {
  vj: {
    kilde: 'VJs størrelsesguide', kildeUrl: 'https://vjshoes.no/en/pages/size-guide', kildeUs: 'vjshoes.ca',
    mm: {
      35.5: 227, 36: 231, 37: 235, 37.5: 239, 38: 243, 39: 248, 39.5: 252, 40: 256, 40.5: 260, 41: 264, 42: 268, 42.5: 272,
      43: 276, 44: 280, 44.5: 284, 45: 288, 45.5: 292, 46: 296, 47: 300, 48: 308,
    },
    skala: {
      'Bold Race': 1, 'BOLD XI': 2, 'BOLD Sugar': 2, 'Lightspeed 2': 3, Lightspeed: 3, IROCK4: 3, 'Integrator High': 3, 'Integrator 20': 3,
      'Ultra 3': 4, 'Ultra 2': 4, Ultra: 4, MAXx2: 4, 'IROCK +': 4, 'Fuzion Tempo': 4, 'Fuzion Aerofly': 4, Flow: 4, 'Sarva Ace': 4,
      'Sarva IceHero 2': 4, 'Sarva Devil5': 4, Speedhiker: 4, Falcon: 5,
    },
  },
};

// Merker som ikke har noen størrelsestabell på sidene sine (northug.com og ezinne.com, lest 27.12.2026). De får egen guide med
// merkets egne råd og størrelsene hver modell lages i. Vi regner aldri om til eller fra dem.
// `makker` er søstermerket: Northug lager de største størrelsene og Ezinne de minste av samme modell.
export const UTEN_TABELL = {
  northug: {
    makker: 'ezinne', kildeUrl: 'https://northug.com/',
    storrelser: { 'UP 30': '41 til 46', 'UP 30 Elite': '41 til 46', 'UP 30 4.0': '41 til 46', 'UP 30 Elite 4.0': '41 til 46', 'Taichi 7.0 Pro': '41 til 47', TrailPace: '36 til 46', 'TrailPace WP': '36 til 46', 'TrailPace WP Spike': '36 til 46' },
    merknad: {
      'UP 30 4.0': 'Den eldre UP 30 er noe stor ifølge Northug. Det rådet er ikke gitt for 4.0, så vi overfører det ikke.',
      'UP 30 Elite 4.0': 'Den eldre UP 30 Elite er noe stor ifølge Northug. Det rådet er ikke gitt for 4.0, så vi overfører det ikke.',
    },
  },
  ezinne: {
    makker: 'northug', kildeUrl: 'https://ezinne.com/',
    storrelser: { 'UP 30': '36 til 41', 'UP 30 Elite': '36 til 41', 'UP 30 4.0': '36 til 41', 'UP 30 Elite 4.0': '36 til 41', 'Taichi 7.0 Pro': '36 til 41' },
    merknad: {},
  },
};
