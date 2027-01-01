// Siden der andre kopierer størrelsesverktøyet til sin egen nettside.
const SIDE = 'https://skooper.no/verktoy/storrelse/';

/** Koden som limes inn hos andre. Alt ligger i én iframe, så den trenger ingen skript eller stiler hos dem. */
export const innbygging = (tema = '') => `<iframe src="${SIDE}${tema === 'mork' ? '?tema=mork' : ''}" title="Finn løpeskostørrelsen din i et annet merke" width="100%" height="610" style="border:0;border-radius:20px;max-width:640px" loading="lazy"></iframe>`;

export function startKopiside() {
  const $ = (id) => document.getElementById(id), knapper = [...document.querySelectorAll('.farger button')];
  // Feltet er alltid så høyt som koden, så ingenting er skjult på mobilen.
  const hoyde = () => { $('kode').style.height = 'auto'; $('kode').style.height = `${$('kode').scrollHeight}px`; };
  const vis = (tema) => {
    for (const k of knapper) k.setAttribute('aria-pressed', String(k.dataset.tema === tema));
    $('kode').value = innbygging(tema); $('kvittering').textContent = ''; hoyde();
  };
  addEventListener('resize', hoyde);
  for (const k of knapper) k.addEventListener('click', () => { vis(k.dataset.tema); $('prove').src = `/verktoy/storrelse/${k.dataset.tema ? '?tema=mork' : ''}`; });
  $('kode').addEventListener('focus', (e) => e.target.select());
  $('kopier').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('kode').value); $('kvittering').textContent = 'Koden er kopiert. Nå kan du lime den inn på siden din.'; }
    catch { $('kode').select(); $('kvittering').textContent = 'Nettleseren slapp oss ikke til. Koden er merket, så du kan kopiere den selv.'; }
  });
  vis('');
}
