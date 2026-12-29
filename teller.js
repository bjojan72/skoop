// Skoop: teller besøk uten informasjonskapsler. Se personvern/ for hva vi forteller leserne.
// Sender bare hvilken side som vises og hvilket nettsted leseren kom fra. Aldri sko, størrelse eller annet fra adressen.
(() => {
  const TJENESTE = 'https://skooper.goatcounter.com/count';
  const NEI = 'skoopIkkeTell';
  const telles = () => { try { return localStorage.getItem(NEI) !== '1'; } catch { return true; } };

  const visValg = () => {
    const knapp = document.getElementById('telleknapp');
    if (!knapp) return;
    const vis = () => {
      knapp.textContent = telles() ? 'Ikke tell meg' : 'Tell meg igjen';
      document.getElementById('tellestatus').textContent = telles() ? 'Besøkene dine telles.' : 'Besøkene dine telles ikke i denne nettleseren.';
    };
    knapp.addEventListener('click', () => {
      try { if (telles()) localStorage.setItem(NEI, '1'); else localStorage.removeItem(NEI); } catch { /* nettleseren tillater ikke lagring */ }
      vis();
    });
    knapp.parentElement.hidden = false;
    vis();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', visValg); else visValg();

  // Bare den ekte nettsiden telles, og aldri automatiske nettlesere som testene våre.
  if (location.hostname !== 'skooper.no' || navigator.webdriver || !telles()) return;

  let fra = '';
  try { fra = new URL(document.referrer).hostname; } catch { /* leseren kom rett hit */ }
  const inne = fra === 'skooper.no';
  const send = (felt) => {
    const url = TJENESTE + '?' + new URLSearchParams({ ...felt, rnd: Math.random().toString(36).slice(2, 7) });
    if (!navigator.sendBeacon?.(url)) new Image().src = url;
  };
  send({ p: location.pathname.replace(/index\.html$/, ''), ...(fra && !inne ? { r: 'https://' + fra } : {}) });
  // Tjenesten teller hver side for seg. Denne telles én gang per besøk, og viser hvor mange besøk vi har.
  if (!inne) send({ p: 'besok', t: 'Besøk på Skoop', e: 'true' });
})();
