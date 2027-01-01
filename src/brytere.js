// Av og på for deler av Skoop som skal kunne komme tilbake uten å bygges på nytt.
// Priser og butikklenker: slått av. Slik slås de på igjen:
//   1. Sett VIS_PRISER til true, og kjør `npm run butikkpriser` og `npm run merkeguider`.
//   2. Hent tilbake tekstene om annonselenker på forsiden, Om, personvern og butikker, kortet i guide/index.html
//      og linjen i sitemap.xml fra commit 05197224. Testen «priser og tekster følges ad» sier fra hvis noe mangler.
export const VIS_PRISER = false;
