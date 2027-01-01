// Husker innholdet på hver side i nettkartet, så lastmod bare endres når innholdet faktisk gjør det.
// Loggen ligger i guide/sidelogg.json: { sti: [avtrykk, dato] }. Datoen er tom til vi har sett en endring.
// Endres bare malen, som menyen eller en fast setning, kjøres merkeguidene med --bare-mal. Da flyttes ingen datoer.
import { createHash } from 'node:crypto';

/** Avtrykk av tittel, søketekst og hovedinnhold, med lenkene. Topp, bunn, skript, stil og strukturerte data teller ikke. */
export function avtrykk(html) {
  const tittel = html.match(/<title>(.*?)<\/title>/s)?.[1] ?? '', beskrivelse = html.match(/<meta name="description" content="(.*?)"/s)?.[1] ?? '';
  const hoved = (html.match(/<main\b[\s\S]*<\/main>/)?.[0] ?? '').replace(/<(script|style|footer|svg)\b[\s\S]*?<\/\1>/g, '');
  const tekst = hoved.replace(/<a\b[^>]*?href="([^"]*)"[^>]*>/g, ' [$1] ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return createHash('sha256').update(`${tittel}\n${beskrivelse}\n${tekst}`).digest('hex').slice(0, 16);
}

/** Datoen siden sist ble endret, og den nye linjen til loggen. En ny side i loggen får ingen dato: vi vet ikke når den ble endret. */
export function sisteEndring(forrige, html, idag, { bareMal = false } = {}) {
  const nytt = avtrykk(html);
  if (!forrige) return [nytt, ''];
  return [nytt, forrige[0] === nytt || bareMal ? forrige[1] : idag];
}
