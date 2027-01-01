// Skoop-skoene: våre egne, oppdiktede sko som viser sålehøyde og dropp. De er ikke tegninger av modellene.
// Bare typer med status 'godkjent' vises på nettsiden. 'prove' vises bare når siden kjøres lokalt.
// Alle tegninger er 1600 x 800. Sålen er tegnet med 38 mm hæl og 8 mm dropp, 5 piksler per millimeter.
export const BAKKE = 718;
export const PER_MM = 5;
export const HAEL = { x: 320, mm: 38 };
export const FORFOT = { x: 1130, mm: 30 };
// topp er øverste punkt på skoen. bunn er der skummet slutter der sålen er flat.
export const TYPER = {
  konkurranse: { lag: ['overdel', 'saale'], topp: 246, bunn: BAKKE, status: 'godkjent' },
  trening: { lag: ['overdel', 'saale'], topp: 168, bunn: BAKKE, status: 'godkjent' },
  // Yttersålen med knaster strekkes aldri. Skummet strekkes ned til oversiden av den.
  terreng: { lag: ['overdel', 'skum', 'yttersaale'], topp: 87, bunn: 673, status: 'godkjent' },
};
// Fargene i rekkefølge for sko 1, 2 og 3. Den første er fargen skoen er tegnet i.
export const FARGER = [null, [86, 150, 126], [134, 134, 202]];
