/* ===== Case studies in two lengths: Short Version (first) and the full one =====
 * Buttons with data-version="short|full" switch. ?version=full, or a link to any topic of the full version, opens that one.
 */
(() => {
  const views = { short: document.getElementById('v-short'), full: document.getElementById('v-full') };
  if (!views.short || !views.full) return;
  const bar = document.getElementById('versions');

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let turn = 0;   // a newer click always wins over a fade still running

  const press = (v) => bar.querySelectorAll('[data-version]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.version === v));
  const show = (v) => {
    turn++;
    for (const k in views) { views[k].getAnimations().forEach((a) => a.cancel()); views[k].hidden = k !== v; }
    press(v);
    dispatchEvent(new Event('scroll'));   // the Contents note checks again whether it should show
  };
  window.showVersion = show;

  // the open version fades out, then the other one fades in and rises into place
  const change = async (v, then) => {
    const old = Object.keys(views).find((k) => !views[k].hidden);
    if (old !== v && !calm.matches) {
      const mine = ++turn;
      press(v);
      await views[old].animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      if (mine !== turn) return;
    }
    show(v); then?.();
    if (old !== v && !calm.matches) views[v].animate([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22,.8,.3,1)' });
  };

  document.querySelectorAll('[data-version]').forEach((b) => b.addEventListener('click', () => {
    const v = b.dataset.version;
    change(v, () => { if (!bar.contains(b)) { bar.scrollIntoView({ behavior: 'instant' }); bar.querySelector(`[data-version="${v}"]`).focus({ preventScroll: true }); } });
    history.replaceState(null, '', location.pathname + (v === 'full' ? '?version=full' : ''));
  }));

  // a link straight to a topic opens the version it lives in
  const fromHash = () => {
    const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const v = el && Object.keys(views).find((k) => views[k].contains(el));
    if (!v) return false;
    if (views[v].hidden) { show(v); el.scrollIntoView({ behavior: 'instant' }); }
    return true;
  };
  addEventListener('hashchange', fromHash);
  if (!fromHash() && new URLSearchParams(location.search).get('version') === 'full') show('full');
})();
