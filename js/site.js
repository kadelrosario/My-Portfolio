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

  // ---- footer: written once here so every page shares it ----
  if (!document.querySelector('.site-footer')) {
    const f = document.createElement('footer');
    f.className = 'site-footer';
    f.innerHTML = `
      <div class="site-footer__grid">
        <div class="site-footer__brand">
          <p class="site-footer__name">Karl Albert del Rosario</p>
          <p class="site-footer__about">Calgary-based UX/UI designer who also builds what I design, from the first wireframe to the live site.</p>
          <a class="site-footer__cta" href="contact-me.html" data-via-menu>Let's work together</a>
        </div>
        <nav aria-label="Footer">
          <h2>Explore</h2>
          <ul>
            <li><a href="index.html" data-via-menu>Home</a></li>
            <li><a href="about-me.html" data-via-menu>About Me</a></li>
            <li><a href="my-projects.html" data-via-menu>My Projects</a></li>
            <li><a href="contact-me.html" data-via-menu>Contact Me</a></li>
          </ul>
        </nav>
        <div>
          <h2>Get in Touch</h2>
          <ul>
            <li><a href="mailto:karl_albert25@yahoo.com">karl_albert25@yahoo.com</a></li>
            <li><a href="https://www.linkedin.com/in/karl-albert-del-rosario-a00887201/" target="_blank" rel="noopener">LinkedIn</a></li>
            <li><a href="https://github.com/kadelrosario" target="_blank" rel="noopener">GitHub</a></li>
          </ul>
        </div>
      </div>
      <div class="site-footer__bottom">
        <span>&copy; ${new Date().getFullYear()} Karl Albert del Rosario. Designed and built by me.</span>
        <a href="#" class="site-footer__top">Back to top &uarr;</a>
      </div>`;
    const main = document.querySelector('main');
    (main ? main.after(f) : document.body.appendChild(f));
    document.body.classList.add('has-footer');

    // page links travel through the same fog as the bottom menu
    for (const a of f.querySelectorAll('a[data-via-menu]')) {
      a.addEventListener('click', (e) => {
        const m = document.querySelector(`.menu a[href="${a.getAttribute('href')}"]`);
        if (!m || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); e.stopImmediatePropagation(); m.click();   // stop: the homepage has its own handler for these links
      });
    }
    f.querySelector('.site-footer__top').addEventListener('click', (e) => {
      e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  // coming back with the browser's Back button: show the page again
  addEventListener('pageshow', (e) => { if (e.persisted) document.body.classList.remove('page-out'); });
})();
