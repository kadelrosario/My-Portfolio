/* ===== Bottom menu for the portfolio pages =====
 * - Lights up the icon of the page you're on.
 * - Fog between pages (js/fog.js); the menu stays above it, so it feels like one site.
 *   If the fog script is missing, a quick fade is used instead (css/site.css).
 */
(() => {
  const FADE_MS = 200;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pageOf = (url) => (new URL(url, location.href).pathname.split('/').pop() || 'index.html');
  const here = pageOf(location.href);
  const section = document.documentElement.dataset.section;   // a sub-page (like a case study) lights its parent's icon

  for (const a of document.querySelectorAll('.menu a')) {
    const current = pageOf(a.href) === here;
    if (current) a.setAttribute('aria-current', 'page');
    else if (section && pageOf(a.href) === section) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');

    a.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (current) { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }   // already here
      try { sessionStorage.setItem('menu-theme', document.documentElement.dataset.menu || 'dark'); } catch (e) {}   // js/fog.js
      if (reduce) { location.href = a.href; return; }
      if (window.MenuFog) { window.MenuFog.leave(a.href); return; }   // fog rolls in, then the next page
      document.body.classList.add('page-out');
      setTimeout(() => { location.href = a.href; }, FADE_MS);
    });
  }

  // coming back with the browser's Back button: show the page again
  addEventListener('pageshow', (e) => { if (e.persisted) document.body.classList.remove('page-out'); });
})();
