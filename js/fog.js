/* ===== Fog between pages (menu clicks), no sound =====
 * Load in the <head> of each page (after css/site.css):  <script src="js/fog.js"></script>
 * - Leaving: soft grey fog billows in until the page is hidden, then the next page loads.
 * - Arriving: the next page starts under the fog, which drifts apart and clears.
 * The bottom menu stays above the fog, so it never disappears.
 */
(() => {
  const KEY = 'menu-fog';
  const LEAVE_MS = 1200;     // fog rolls in
  const ARRIVE_MS = 1800;    // fog clears
  const Z = 40;              // below the menu (z-index 50)
  const COVER = 'radial-gradient(130% 100% at 50% 45%, #e6e3eb 0%, #d3cfdc 60%, #c2bdcd 100%)';
  const TINTS = [[238, 236, 242], [206, 201, 215], [178, 172, 190], [220, 213, 203]];   // pale grey, lavender-grey, deep storm grey, warm stone
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  // arriving from a menu click? hide the page at once (css/site.css: html.fog-arriving)
  let arriving = false;
  try { arriving = sessionStorage.getItem(KEY) === '1'; sessionStorage.removeItem(KEY); } catch (e) {}
  if (arriving && !reduce) root.classList.add('fog-arriving');

  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeInOut = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  // soft, billowy cloud sprites: several blobs clumped together
  let sprites = null;
  function getSprites() {
    if (sprites) return sprites;
    sprites = [];
    for (const [r, g, b] of TINTS) for (let k = 0; k < 2; k++) {
      const s = document.createElement('canvas'); s.width = s.height = 160;
      const c = s.getContext('2d');
      for (let i = 0; i < 7; i++) {
        const x = 80 + (Math.random() - .5) * 64, y = 80 + (Math.random() - .5) * 52, rad = 26 + Math.random() * 30;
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
    document.body.append(cover, cvs);
    const k = .5;                                // fog is soft: half resolution is plenty
    const w = innerWidth, h = innerHeight;
    cvs.width = Math.ceil(w * k); cvs.height = Math.ceil(h * k);
    const ctx = cvs.getContext('2d'); ctx.scale(k, k);
    return { cvs, cover, ctx, w, h };
  }

  // a field of puffs spread over the screen, each drifting away from (or toward) the centre
  function makePuffs(w, h) {
    const sp = getSprites(), m = Math.max(w, h);
    return Array.from({ length: 34 }, () => {
      const x = Math.random() * w, y = Math.random() * h;
      const ang = Math.atan2(y - h / 2, x - w / 2) + (Math.random() - .5) * .8;
      return { x, y, ang, r: m * (.16 + Math.random() * .2), a: .55 + Math.random() * .45,
               spin: (Math.random() - .5) * .6, rot: Math.random() * 6.28, sp: sp[(Math.random() * sp.length) | 0] };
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
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    const { cvs, cover, ctx, w, h } = overlay();
    cover.style.opacity = '0';
    const list = makePuffs(w, h);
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
    root.classList.remove('fog-arriving');           // our own layers cover the page now
    const list = makePuffs(w, h);
    const start = performance.now();
    (function frame(t) {
      if (!cvs.isConnected) return;
      const p = Math.min(1, Math.max(0, (t - start) / ARRIVE_MS)), e = easeOut(p);
      // fog thins first, then the puffs drift apart and fade
      cover.style.opacity = 1 - easeOut(Math.min(1, p / .55));
      drawPuffs(ctx, list, w, h, { grow: 1.3 + .5 * e, push: e, alpha: 1 - e, time: (t - start) / 1000 });
      if (p < 1) requestAnimationFrame(frame);
      else { cvs.remove(); cover.remove(); }
    })(start);
  }

  if (arriving && !reduce) {
    if (document.body) arrive();
    else document.addEventListener('DOMContentLoaded', arrive, { once: true });
  }

  // back to a page from the browser's cache: clear any fog left on it
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    leaving = false;
    root.classList.remove('fog-arriving');
    document.querySelectorAll('.fog-layer').forEach((el) => el.remove());
  });

  window.MenuFog = { leave };
})();
