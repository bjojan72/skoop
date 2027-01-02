// Skoop: «Si fra» nederst på guidene og skosidene. Lastes fra popup.js. Stilen ligger i del.css.
// Knappen åpner leserens eget e-postprogram med navnet på siden fylt inn. Ingenting sendes før leseren selv trykker send.
(() => {
  const ADRESSE = 'hei@skooper.no';
  const sti = location.pathname.replace(/index\.html$/, '');

  // Hva vi spør om, avhenger av siden. Første treff gjelder.
  const SIDER = [
    {
      passer: /^\/guide\/$/,
      sporsmaal: 'Savner du en guide?',
      tekst: ['Jeg skulle gjerne lest om:', ''],
    },
    {
      // Én sko, eller omregning mellom to merker.
      passer: /^\/guide\/(storrelse\/[^/]+\/[^/]+|omregning\/[^/]+)\/$/,
      sporsmaal: 'Stemte ikke størrelsen, eller er noe feil?',
      tekst: ['Skoen jeg hadde fra før, og størrelsen:', '', 'Skoen jeg prøvde, og størrelsen:', '', 'Slik passet den:', ''],
    },
    {
      passer: /^\/guide\//,
      sporsmaal: 'Er noe feil, eller mangler noe?',
      tekst: ['Dette er feil eller mangler:', ''],
    },
  ];

  const side = SIDER.find((s) => s.passer.test(sti));
  const slutt = document.querySelector('main .butikkrad');
  const bunn = document.querySelector('main footer, footer');
  if (!side || !bunn) return;

  const tittel = document.title.replace(/ · Skoop$/, '');
  const innhold = ['Hei Skoop,', '', ...side.tekst, '', `Siden: https://skooper.no${sti}`].join('\r\n');

  const rad = document.createElement('div');
  rad.className = 'delrad meldfra';
  rad.innerHTML = `
    <p><b>${side.sporsmaal}</b><br><span>Skriv til oss på ${ADRESSE}.</span></p>
    <a class="delknapp">Si fra</a>`;
  rad.querySelector('a').href = `mailto:${ADRESSE}?subject=${encodeURIComponent(`Om siden: ${tittel}`)}&body=${encodeURIComponent(innhold)}`;
  if (slutt) slutt.after(rad);
  else bunn.before(rad);
})();
