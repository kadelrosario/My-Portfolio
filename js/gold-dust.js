/* Dust drifting up through the sky background.
 * Load at the end of <body>:  <script src="js/gold-dust.js"></script>               gold (Home, My Projects)
 *                         or  <script src="js/gold-dust.js" data-tint="ice"></script>  icy blue (About Me, Contact Me)
 * Sits behind the content; pauses when the tab is hidden; off with "reduce motion".
 */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ice = (document.currentScript && document.currentScript.dataset.tint) === 'ice';
  const STOPS = ice
    ? ['rgba(235,250,255,1)', 'rgba(120,215,255,.8)', 'rgba(60,170,255,0)']
    : ['rgba(255,240,200,1)', 'rgba(232,186,90,.8)', 'rgba(212,160,60,0)'];
  const cvs = document.createElement('canvas');
  cvs.className = 'gold-dust';
  cvs.setAttribute('aria-hidden', 'true');
  document.body.prepend(cvs);
  const ctx = cvs.getContext('2d');
  let w = 0, h = 0, dpr = 1;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = innerWidth; h = innerHeight;
    cvs.width = w * dpr; cvs.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', resize); resize();

  // one soft glowing speck, drawn once and reused
  const dot = document.createElement('canvas'); dot.width = dot.height = 32;
  { const c = dot.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, STOPS[0]); g.addColorStop(.3, STOPS[1]); g.addColorStop(1, STOPS[2]);
    c.fillStyle = g; c.fillRect(0, 0, 32, 32); }

  const N = Math.round(Math.min(70, (innerWidth * innerHeight) / 22000));
  const make = (anyY) => ({
    x: Math.random() * w, y: anyY ? Math.random() * h : h + 10,
    r: 3 + Math.random() * 7, vy: 8 + Math.random() * 18, sway: 10 + Math.random() * 24,
    ph: Math.random() * 6.28, tw: .6 + Math.random() * 1.6, a: .25 + Math.random() * .5,
  });
  const motes = Array.from({ length: N }, () => make(true));

  let last = performance.now();
  function frame(now) {
    if (!cvs.isConnected) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, w, h);
    const t = now / 1000;
    for (const m of motes) {
      m.y -= m.vy * dt;
      if (m.y < -20) Object.assign(m, make(false));
      const x = m.x + Math.sin(t * .5 + m.ph) * m.sway;
      ctx.globalAlpha = m.a * (.55 + .45 * Math.sin(t * m.tw + m.ph));
      ctx.drawImage(dot, x - m.r, m.y - m.r, m.r * 2, m.r * 2);
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
