// Oversikten på /guide/: søkefeltet ligger bak en knapp, så siden starter med emnene.
// Uten JavaScript er knappen skjult og feltet synlig (se <noscript> i guide/index.html).
(() => {
  const knapp = document.getElementById('gsokknapp');
  const boks = document.getElementById('gsokfelt');
  const felt = document.getElementById('gsok');

  function vis(aapen) {
    boks.hidden = !aapen;
    knapp.setAttribute('aria-expanded', String(aapen));
  }

  // Har nettleseren husket et søk fra sist, skal feltet stå åpent.
  vis(felt.value !== '');

  knapp.addEventListener('click', () => {
    const aapne = boks.hidden;
    if (!aapne && felt.value) {
      felt.value = '';
      felt.dispatchEvent(new Event('input'));
    }
    vis(aapne);
    if (aapne) felt.focus();
  });
})();
