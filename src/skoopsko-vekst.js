// Sålen vokser fra en lav såle til høyden modellen har, og så kommer pilene. Skoen er allerede ferdig tegnet.
// Bildet deles langs sålekanten: sålen strekkes opp fra bakken, og resten av skoen følger med uten å endre form.
// Alle starter like lavt og vokser like fort, så den høyeste sålen vokser lengst.
import { BAKKE, FORFOT, HAEL, PER_MM } from '../data/skoopsko.js';

export const START_MM = 15;
const VENSTRE = 130, BREDDE = 1340;
const vist = new Set();

/** Tallene for bevegelsen. Delen er 0 til 1, resten er prosent av bildet og grader. */
export function vekst(hael, forfot, topp) {
  const h = BAKKE + 12 - topp, hoydeVed = (x) => (hael + ((forfot - hael) * (x - HAEL.x)) / (FORFOT.x - HAEL.x)) * PER_MM;
  const venstre = hoydeVed(VENSTRE), hoyre = hoydeVed(VENSTRE + BREDDE), del = Math.min(1, START_MM / hael), prosent = (v) => (v / h) * 100;
  return {
    del,
    ned: prosent((1 - del) * venstre),
    vinkel: (Math.atan(((1 - del) * (hoyre - venstre)) / BREDDE) * 180) / Math.PI,
    kant: [prosent(BAKKE - topp - venstre), prosent(BAKKE - topp - hoyre)],
    bakke: prosent(BAKKE - topp),
    tid: Math.min(850, 150 + (hael - Math.min(hael, START_MM)) * 18),
  };
}

/** Lar skoen vokse når den kommer til syne. Samme sko med samme mål vokser bare én gang. */
export function voks(tegning) {
  const overdel = tegning.querySelector('canvas'), svg = tegning.querySelector('svg'), { type, hael, forfot, topp, farge } = overdel.dataset;
  const nokkel = [type, hael, forfot, farge].join();
  // Uten oppgitt hælhøyde finnes det ikke noe ekte mål å vokse til.
  if (vist.has(nokkel) || !svg.querySelector('.hoyde') || !overdel.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const v = vekst(Number(hael), Number(forfot), Number(topp)), [a, b] = v.kant;
  const saale = Object.assign(document.createElement('canvas'), { width: overdel.width, height: overdel.height });
  saale.getContext('2d').drawImage(overdel, 0, 0);
  saale.style.cssText = `clip-path:polygon(0 ${a}%,100% ${b}%,100% 100%,0 100%);transform-origin:0 ${v.bakke}%`;
  // Litt overlapp, så det aldri blir en strek mellom delene.
  overdel.style.cssText = `clip-path:polygon(0 0,100% 0,100% ${b + 0.4}%,0 ${a + 0.4}%);transform-origin:0 0`;
  overdel.before(saale);

  const valg = { duration: v.tid, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' };
  const spill = [
    saale.animate([{ transform: `scaleY(${v.del})` }, { transform: 'scaleY(1)' }], valg),
    overdel.animate([{ transform: `translateY(${v.ned}%) skewY(${v.vinkel}deg)` }, { transform: 'translateY(0%) skewY(0deg)' }], valg),
    svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: v.tid, fill: 'both' }),
  ];
  for (const s of spill) s.pause();
  const ferdig = () => { for (const s of spill) s.cancel(); saale.remove(); overdel.style.cssText = ''; syn.disconnect(); };
  const syn = new IntersectionObserver((l) => {
    if (!l.some((x) => x.isIntersecting)) return;
    syn.disconnect(); vist.add(nokkel);
    for (const s of spill) s.play();
    spill[2].finished.then(ferdig, () => {});
  }, { threshold: 0.6 });
  syn.observe(tegning);
  addEventListener('beforeprint', ferdig, { once: true });
}
