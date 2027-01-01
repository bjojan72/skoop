// Valgene «Hvor løper du mest?» og «Hva slags løping?», brukt likt på forsiden og i lagerlisten. Kjører i nettleseren og i testene.
import { UNDERLAG, BRUK } from './data/lopevalg.js';

const navn = (liste, v) => liste.find(([id]) => id === v)?.[1] ?? '';

/** Passer skoen til løpingen? Gir true, false, eller null når merket ikke har oppgitt det vi trenger. */
export function passerLopingen(sko, valg) {
  const svar = ['underlag', 'bruk'].filter((k) => valg[k]).map((k) => (sko?.[k]?.length ? sko[k].includes(valg[k]) : null));
  return svar.includes(false) ? false : svar.includes(null) ? null : true;
}

/** Valgene som tekst, for eksempel «asfalt, grus og mølle + daglig trening». Tom når ingenting er valgt. */
export const lopingTekst = (valg) => [navn(UNDERLAG, valg.underlag), navn(BRUK, valg.bruk)].filter((t) => t && t !== 'Alle').join(' + ').toLowerCase();
