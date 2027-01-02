// Skoop: deleknappen på guidene, modellsidene og verktøyene. Utseendet ligger i del.css.
// Lastes fra popup.js på alle undersider, og direkte fra forsiden.
// Ingen skript fra Facebook eller andre: ingenting sendes noe sted før leseren selv velger en tjeneste.
(() => {
  // Sider som handler om oss og avtalene våre, trenger ingen deleknapp.
  const UTEN_KNAPP = ['/personvern/', '/butikker/'];

  // På oversikten er søk og emner det viktigste øverst. Der står deleknappen bare nederst.
  const BARE_NEDERST = ['/guide/'];

  // Dette får følge med i en delt adresse. Resten fjernes, så ingen deler sin egen størrelse uten å vite det.
  const VALG_SOM_DELES = {
    '/guide/sammenlign/': ['a', 'b', 'c', 'k'],
    '/guide/finn-lopesko/': ['underlag', 'bruk', 'vekt', 'dropp', 'saale', 'plate', 'bredde', 'merke', 'sorter', 'k'],
  };

  const sti = location.pathname.replace(/index\.html$/, '');
  if (UTEN_KNAPP.includes(sti)) return;

  function adresse() {
    const url = new URL(document.querySelector('link[rel="canonical"]')?.href || location.origin + sti);
    const valgt = new URLSearchParams(location.search);
    for (const navn of VALG_SOM_DELES[sti] || []) {
      if (valgt.has(navn)) url.searchParams.set(navn, valgt.get(navn));
    }
    return url.href;
  }

  const tittel = () => document.title.replace(/ · Skoop$/, '');

  // Våre egne strekikoner, tegnet i et rutenett på 24 x 24.
  const ikon = (strek) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${strek}"/></svg>`;
  const IKON_DEL = ikon('M12 15V3M7 8l5-5 5 5M5 13v7h14v-7');
  const IKON_LENKE = ikon('M10 14a4 4 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1.5 1.5M14 10a4 4 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1.5-1.5');
  const IKON_EPOST = ikon('M3 6h18v13H3zM3 7l9 7 9-7');

  // Offisielle filer. Hvor de er hentet, og reglene for bruk, står i docs/LOGOER.md.
  const logo = (fil) => `<img src="/grafikk/logoer/${fil}" alt="" width="40" height="40">`;

  // Instagram har ingen delelenke for nettsider. Der kopierer vi lenken, og sier hva leseren gjør videre.
  const TJENESTER = [
    { navn: 'E-post', bilde: IKON_EPOST, lenke: (url) => `mailto:?subject=${encodeURIComponent(tittel())}&body=${encodeURIComponent(url)}` },
    { navn: 'Facebook', bilde: logo('facebook.png'), lenke: (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { navn: 'WhatsApp', bilde: logo('whatsapp.svg'), lenke: (url) => `https://wa.me/?text=${encodeURIComponent(`${tittel()} ${url}`)}` },
    { navn: 'Instagram', bilde: logo('instagram.png'), kopiert: 'Lenken er kopiert. Åpne Instagram og lim den inn.' },
  ];

  const tjenesteknapp = (t) => (t.lenke
    ? `<a data-tjeneste="${t.navn}" target="_blank" rel="noopener" aria-label="${t.navn}" title="${t.navn}">${t.bilde}</a>`
    : `<button type="button" data-tjeneste="${t.navn}" aria-label="${t.navn}, kopier lenken" title="${t.navn}">${t.bilde}</button>`);

  // Mobilens egen delemeny viser appene leseren har installert. Den finnes ikke i alle nettlesere.
  const harDelemeny = () => Boolean(navigator.share) && matchMedia('(pointer: coarse)').matches;

  async function kopier(url, status, beskjed = 'Lenken er kopiert. Lim den inn der du vil.') {
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = beskjed;
    } catch {
      status.textContent = `Kopier denne: ${url}`;
    }
  }

  function lagMeny() {
    const meny = document.createElement('dialog');
    meny.className = 'delemeny';
    meny.setAttribute('aria-labelledby', 'delemeny-tittel');
    meny.innerHTML = `
      <h2 id="delemeny-tittel">Del med en løpevenn</h2>
      <button type="button" class="delevalg" data-kopier>${IKON_LENKE}Kopier lenke</button>
      <div class="deletjenester">${TJENESTER.map(tjenesteknapp).join('')}</div>
      <p class="delestatus" role="status"></p>
      <p class="delehjelp">Vil du dele på Strava? Kopier lenken og lim den inn i en økt.</p>
      <button type="button" class="delelukk">Lukk</button>`;
    document.body.append(meny);

    const status = meny.querySelector('.delestatus');
    meny.querySelector('[data-kopier]').addEventListener('click', () => kopier(adresse(), status));
    for (const t of TJENESTER.filter((x) => x.kopiert)) {
      meny.querySelector(`[data-tjeneste="${t.navn}"]`).addEventListener('click', () => kopier(adresse(), status, t.kopiert));
    }
    meny.querySelector('.delelukk').addEventListener('click', () => meny.close());
    meny.addEventListener('click', (e) => { if (e.target === meny) meny.close(); });
    return meny;
  }

  let meny;
  function visMeny() {
    meny ??= lagMeny();
    const url = adresse();
    for (const t of TJENESTER.filter((x) => x.lenke)) {
      meny.querySelector(`[data-tjeneste="${t.navn}"]`).href = t.lenke(url);
    }
    meny.querySelector('.delestatus').textContent = '';
    meny.showModal();
  }

  async function del() {
    if (!harDelemeny()) return visMeny();
    try {
      await navigator.share({ title: tittel(), url: adresse() });
    } catch (feil) {
      // AbortError betyr at leseren ombestemte seg. Alt annet betyr at delemenyen ikke virket.
      if (feil.name !== 'AbortError') visMeny();
    }
  }

  function lagKnapp(tekst) {
    const knapp = document.createElement('button');
    knapp.type = 'button';
    knapp.className = 'delknapp';
    knapp.innerHTML = IKON_DEL + tekst;
    knapp.addEventListener('click', del);
    return knapp;
  }

  function settInn() {
    // Øverst, i det blå feltet under tittelen.
    if (!BARE_NEDERST.includes(sti)) document.querySelector('main.inn > h1:first-child + :is(.ingress, .lede)')?.append(lagKnapp('Del'));

    // Nederst, når leseren er ferdig.
    const foran = document.querySelector('main .butikkrad') || document.querySelector('footer');
    if (!foran) return;
    const rad = document.createElement('div');
    rad.className = 'delrad';
    rad.innerHTML = '<p><b>Kjenner du en løper som trenger dette?</b></p>';
    rad.append(lagKnapp('Del siden'));
    foran.before(rad);
  }

  // Knappen settes inn først når del.css er hentet, ellers får den feil høyde og siden hopper. Svikter del.css, kommer knappen likevel.
  function settInnMedStil() {
    const stil = document.querySelector('link[href="/del.css"]');
    if (!stil || stil.sheet) { settInn(); return; }
    stil.addEventListener('load', settInn, { once: true });
    stil.addEventListener('error', settInn, { once: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', settInnMedStil);
  else settInnMedStil();
})();
