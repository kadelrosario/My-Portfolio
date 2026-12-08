/* ===== Fog between pages (menu clicks), no sound =====
 * Load in the <head> of each page (after css/site.css):  <script src="js/fog.js"></script>
 * - Leaving: soft grey fog billows in until the page is hidden, then the next page loads.
 * - Arriving: the next page starts under the fog, which drifts apart and clears.
 * The bottom menu stays above the fog, so it never disappears.
 */
(() => {
  const KEY = 'menu-fog';
  const LEAVE_MS = 1200;     // fog rolls in
  const ARRIVE_MS = 2600;    // fog clears
  const Z = 40;              // below the menu (z-index 50)
  const COVER = 'radial-gradient(130% 100% at 50% 45%, #e6e3eb 0%, #d3cfdc 60%, #c2bdcd 100%)';
  const TINTS = [[238, 236, 242], [206, 201, 215], [178, 172, 190], [220, 213, 203]];   // pale grey, lavender-grey, deep storm grey, warm stone
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  // arriving from a menu click? hide the page at once (css/site.css: html.fog-arriving)
  // The stored number is the seed of the fog the last page drew, so this page can pick up the very same clouds.
  let seed = null;
  try { const v = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); if (v && /^\d+$/.test(v)) seed = +v; } catch (e) {}
  const arriving = seed !== null;
  if (arriving && !reduce) root.classList.add('fog-arriving');

  // repeatable random numbers: the same seed gives the same clouds on both pages
  function rng(a) {
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // the menu's colour on the last page (js/site.js saves it): if it differs here, it animates over (css/site.css)
  try {
    const was = sessionStorage.getItem('menu-theme'); sessionStorage.removeItem('menu-theme');
    const now = root.dataset.menu || 'dark';
    if ((was === 'dark' || was === 'light') && was !== now) root.classList.add('menu-from-' + was);
  } catch (e) {}

  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeInOut = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  // soft, billowy cloud sprites: several blobs clumped together
  function makeSprites(rand) {
    const sprites = [];
    for (const [r, g, b] of TINTS) for (let k = 0; k < 2; k++) {
      const s = document.createElement('canvas'); s.width = s.height = 160;
      const c = s.getContext('2d');
      for (let i = 0; i < 7; i++) {
        const x = 80 + (rand() - .5) * 64, y = 80 + (rand() - .5) * 52, rad = 26 + rand() * 30;
        const grd = c.createRadialGradient(x, y, 0, x, y, rad);
        grd.addColorStop(0, `rgba(${r},${g},${b},.7)`);
        grd.addColorStop(.55, `rgba(${r},${g},${b},.3)`);
        grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
        c.fillStyle = grd; c.fillRect(0, 0, 160, 160);
      }
      sprites.push(s);
    }
    return sprites;
  }

  function overlay() {
    const cvs = document.createElement('canvas');
    const cover = document.createElement('div');
    for (const el of [cover, cvs]) {
      el.setAttribute('aria-hidden', 'true');
      el.className = 'fog-layer';
      el.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${Z};`;
    }
    cover.style.background = COVER;
    (document.body || root).append(cover, cvs);   // before <body> exists (arriving), sit on <html>
    const k = .5;                                // fog is soft: half resolution is plenty
    const w = innerWidth, h = innerHeight;
    cvs.width = Math.ceil(w * k); cvs.height = Math.ceil(h * k);
    const ctx = cvs.getContext('2d'); ctx.scale(k, k);
    return { cvs, cover, ctx, w, h };
  }

  // a field of puffs spread over the screen, each drifting away from (or toward) the centre
  function makePuffs(w, h, seed) {
    const rand = rng(seed), sp = makeSprites(rand), m = Math.max(w, h);
    return Array.from({ length: 34 }, () => {
      const x = rand() * w, y = rand() * h;
      const ang = Math.atan2(y - h / 2, x - w / 2) + (rand() - .5) * .8;
      return { x, y, ang, r: m * (.16 + rand() * .2), a: .55 + rand() * .45,
               spin: (rand() - .5) * .6, rot: rand() * 6.28, sp: sp[(rand() * sp.length) | 0] };
    });
  }
  function drawPuffs(ctx, list, w, h, { grow, push, alpha, time }) {
    ctx.clearRect(0, 0, w, h);
    const m = Math.max(w, h);
    for (const p of list) {
      const d = push * m * .22;
      const x = p.x + Math.cos(p.ang) * d, y = p.y + Math.sin(p.ang) * d, R = p.r * grow;
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot + p.spin * time);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.a * alpha));
      ctx.drawImage(p.sp, -R, -R, 2 * R, 2 * R);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  let leaving = false;
  function leave(url) {
    if (leaving) return;
    if (reduce) { location.href = url; return; }
    leaving = true;
    const s = (Math.random() * 1e9) | 0;
    try { sessionStorage.setItem(KEY, String(s)); } catch (e) {}
    const { cvs, cover, ctx, w, h } = overlay();
    cover.style.opacity = '0';
    const list = makePuffs(w, h, s);
    const start = performance.now();
    (function frame(t) {
      if (!cvs.isConnected) return;
      const p = Math.min(1, Math.max(0, (t - start) / LEAVE_MS)), e = easeInOut(p);
      // puffs roll in from the edges toward the middle, swelling as they come
      drawPuffs(ctx, list, w, h, { grow: .55 + .75 * e, push: 1 - e, alpha: Math.min(1, p * 2.2), time: (t - start) / 1000 });
      cover.style.opacity = Math.pow(Math.max(0, (p - .3) / .7), 1.3);   // the page disappears into the fog
      if (p < 1) requestAnimationFrame(frame);
      else location.href = url;                     // the next page opens under the same fog
    })(start);
  }

  function arrive() {
    const { cvs, cover, ctx, w, h } = overlay();
    const list = makePuffs(w, h, seed);               // the same clouds the last page ended on
    const t0 = LEAVE_MS / 1000;                       // ...and the same spin, carried on
    let start = null;
    (function frame(t) {
      if (!cvs.isConnected) return;
      if (start === null) start = t;
      const p = Math.min(1, Math.max(0, (t - start) / ARRIVE_MS)), e = easeOut(p);
      // fog thins first, then the puffs drift apart and fade
      cover.style.opacity = 1 - easeOut(Math.min(1, p / .55));
      drawPuffs(ctx, list, w, h, { grow: 1.3 + .5 * e, push: e, alpha: 1 - e, time: t0 + (t - start) / 1000 });
      if (p < 1) requestAnimationFrame(frame);
      else { cvs.remove(); cover.remove(); }
    })(performance.now());
    root.classList.remove('fog-arriving');           // our own layers (already drawn) cover the page now
  }

  // start at once, before the page is painted, so the clouds never blink out between pages
  if (arriving && !reduce) arrive();

  // back to a page from the browser's cache: clear any fog left on it
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    leaving = false;
    root.classList.remove('fog-arriving');
    root.querySelectorAll('.fog-layer').forEach((el) => el.remove());
  });

  window.MenuFog = { leave };
})();
