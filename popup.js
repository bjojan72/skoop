// Skoop: åpner hjelpesider (guider, Om Skoop, personvern) i et vindu oppå siden,
// så brukeren beholder det de holdt på med. Lastes i <head> på alle sider.
(() => {
  // Besøkstelleren lastes herfra, så den er lik på alle sider. Forsiden laster den selv.
  const teller = document.createElement('script');
  teller.src = '/teller.js';
  teller.defer = true;
  teller.async = false;
  document.head.appendChild(teller);

  const innebygd = new URLSearchParams(location.search).has('innebygd');
  const stil = document.createElement('style');
  if (innebygd) {
    document.documentElement.classList.add('innebygd');
    stil.textContent = '.innebygd .toppbar,.innebygd .tillitsstripe,.innebygd header.topp,.innebygd header,.innebygd footer,.innebygd .skjul-innebygd{display:none!important}.innebygd main{padding-top:8px}';
    document.head.appendChild(stil);
    return;
  }
  // Sider med deleknapp under tittelen holder av plassen til knappen er på plass, så teksten ikke hopper. Se del.css og UTEN_KNAPP i del.js.
  if (!['/personvern/', '/butikker/', '/guide/'].includes(location.pathname.replace(/index\.html$/, ''))) document.documentElement.classList.add('med-delknapp');
  stil.textContent = `
dialog.skoop-pop{width:min(640px,96vw);height:min(88vh,900px);padding:0;border:0;border-radius: 0;overflow:hidden}
dialog.skoop-pop::backdrop{background:rgba(0,0,0,.55)}
dialog.skoop-pop .pophode{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid rgba(0,0,0,.12);font:600 17px/1.3 Sora, SoraReserve, system-ui,sans-serif;background:#fff}
dialog.skoop-pop .pophode button{min-height:44px;padding:0 16px;border:0;border-radius: 0;background:#16181D;color:#fff;font:inherit;cursor:pointer}
dialog.skoop-pop iframe{width:100%;height:calc(100% - 65px);border:0;display:block}`;
  document.head.appendChild(stil);

  // Deleknappen, se del.js og del.css.
  const delestil = document.createElement('link');
  delestil.rel = 'stylesheet';
  delestil.href = '/del.css';
  const deleknapp = document.createElement('script');
  deleknapp.src = '/del.js';
  deleknapp.defer = true;
  document.head.append(delestil, deleknapp);

  // «Si fra» nederst på guidene og skosidene, se meldfra.js.
  if (location.pathname.startsWith('/guide/')) {
    const meldfra = document.createElement('script');
    meldfra.src = '/meldfra.js';
    meldfra.defer = true;
    meldfra.async = false;
    document.head.append(meldfra);
  }

  const erHjelpeside = url =>
    url.origin === location.origin &&
    /\/(guide\/(?!sammenlign|finn-lopesko)[^/]+|om|personvern)\/?$/.test(url.pathname.replace(/index\.html$/, ''));

  let d;
  const apne = (url, tittel) => {
    if (!d) {
      d = document.createElement('dialog');
      d.className = 'skoop-pop';
      d.innerHTML = '<div class="pophode"><span></span><button type="button">Lukk</button></div><iframe></iframe>';
      document.body.appendChild(d);
      d.querySelector('button').addEventListener('click', () => d.close());
      d.addEventListener('click', e => { if (e.target === d) d.close(); });
    }
    const u = new URL(url); u.searchParams.set('innebygd', '1');
    d.querySelector('span').textContent = tittel;
    d.querySelector('iframe').title = tittel;
    d.querySelector('iframe').src = u.href;
    d.showModal();
  };

  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (a.closest('header.topp, .toppbar, nav, .kort, [data-ikke-pop]') || a.target) return;
    const url = new URL(a.href, location.href);
    if (!erHjelpeside(url) || !HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
    e.preventDefault();
    apne(url.href, a.textContent.trim() || 'Skoop');
  });
})();
