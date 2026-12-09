/* ===== Thunderstorm for the landing page =====
 * In-cloud lightning: every few seconds a storm cloud somewhere in the sky lights up from inside
 * in blue-violet, flickering in a quick burst of 2-5 pulses; sometimes a short bolt crawls through it.
 * Draws on <canvas id="storm"> (between the fog and the ring), blended with "screen" so it only adds light.
 * - Stays out of the circle, so the welcome text is always easy to read.
 * - "Toggle Animation" off (window.animOff) stops the storm; reduced motion turns it off completely.
 */
(() => {
  const STORM = {
    gapMin: 2.6, gapMax: 7,     // seconds between bursts
    strength: 0.9,              // overall brightness of the flashes (0-1)
    res: 0.5,                   // render resolution; low res = softer + faster
  };

  const cvs = document.getElementById('storm');
  const slotEl = document.getElementById('ringSlot');
  if (!cvs || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = cvs.getContext('2d');
  let w = 0, h = 0;
  function resize() {
    w = cvs.clientWidth; h = cvs.clientHeight;
    cvs.width = Math.max(1, Math.round(w * STORM.res));
    cvs.height = Math.max(1, Math.round(h * STORM.res));
  }
  addEventListener('resize', resize); resize();

  const rand = (a, b) => a + Math.random() * (b - a);

  // ---- lit cloud sprites: billowy clusters of soft blobs, bright blue-white core, violet edges ----
  function cloudSprite() {
    const S = 256, s = document.createElement('canvas'); s.width = s.height = S;
    const c = s.getContext('2d');
    const blob = (x, y, r, inner, outer) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, inner); g.addColorStop(.6, outer); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    };
    // 1. the cloud body: many lumps of light, brighter toward the middle, wider than tall like a storm cell
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) {
      const ang = Math.random() * Math.PI * 2, d = Math.pow(Math.random(), .8) * 95;
      const x = S / 2 + Math.cos(ang) * d * 1.25, y = S / 2 + Math.sin(ang) * d * .75;
      const near = 1 - d / 95;
      const r = rand(10, 34) * (.6 + near * .6);
      const a = (.07 + near * .2) * rand(.6, 1.2);
      blob(x, y, r, `rgba(${170 + near * 60 | 0},${165 + near * 70 | 0},255,${a})`, `rgba(110,95,230,${a * .4})`);
    }
    // 2. carve dark folds and gaps, so it reads as a lumpy cloud lit from inside, not a lamp
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++) {
      const ang = Math.random() * Math.PI * 2, d = rand(15, 105);
      blob(S / 2 + Math.cos(ang) * d * 1.25, S / 2 + Math.sin(ang) * d * .75, rand(8, 22), 'rgba(0,0,0,.42)', 'rgba(0,0,0,.15)');
    }
    // 3. soften the outline into the dark sky
    const fade = c.createRadialGradient(S / 2, S / 2, S * .3, S / 2, S / 2, S * .5);
    fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
    c.fillStyle = fade; c.fillRect(0, 0, S, S);
    return s;
  }
  const clouds = Array.from({ length: 5 }, cloudSprite);

  // ---- a short, jagged bolt crawling sideways through the cloud (in-cloud lightning) ----
  function makeBolt(R) {
    const pts = [[rand(-.5, -.2) * R, rand(-.15, .15) * R]];
    const dir = Math.random() < .5 ? 1 : -1;
    const steps = 7 + (Math.random() * 6 | 0);
    for (let i = 0; i < steps; i++) {
      const [x, y] = pts[pts.length - 1];
      pts.push([x + rand(.035, .08) * R, y + rand(-.06, .08) * R * dir]);
    }
    const branches = [];
    for (let b = 0; b < 2; b++) {
      const from = pts[2 + (Math.random() * (pts.length - 4) | 0)], br = [from];
      for (let i = 0; i < 5; i++) { const [x, y] = br[br.length - 1]; br.push([x + rand(-.02, .06) * R, y + rand(.03, .08) * R]); }
      branches.push(br);
    }
    return { main: pts, branches };
  }

  // ---- bursts: where, how many pulses, how bright ----
  let bursts = [], next = performance.now() + rand(1200, 2600), last = performance.now(), looping = false;

  function ringBox() {   // the circle's centre and radii in canvas pixels (to keep the storm out of it)
    const s = slotEl.getBoundingClientRect(), b = cvs.getBoundingClientRect(), sc = s.width / 1419;
    return { x: s.left - b.left + 709.5 * sc, y: s.top - b.top + 504 * sc, rx: 300 * sc, ry: 280 * sc };
  }

  function spawn(now) {
    const ring = ringBox(), m = Math.min(w, h);
    let x, y, tries = 0;
    do {   // somewhere in the sky, outside the circle
      x = rand(.06, .94) * w; y = rand(.08, .72) * h; tries++;
    } while (tries < 20 && ((x - ring.x) / (ring.rx * 1.15)) ** 2 + ((y - ring.y) / (ring.ry * 1.15)) ** 2 < 1);
    const R = m * rand(.2, .36);
    const pulses = [];
    let t = 0;
    const n = 2 + (Math.random() * 4 | 0);
    for (let i = 0; i < n; i++) {
      pulses.push({ t, peak: rand(.45, 1), decay: rand(.16, .32), dx: rand(-.25, .25) * R, dy: rand(-.15, .15) * R,
                    hx: rand(-.2, .2), hy: rand(-.12, .12) });
      t += rand(.11, .34);   // flickers come in quick succession, like the real thing
    }
    bursts.push({
      x, y, R, start: now, pulses, end: t + .6,
      cloud: clouds[Math.random() * clouds.length | 0], rot: rand(-.3, .3),
      bolt: Math.random() < .45 ? makeBolt(R) : null, boltPulse: Math.random() * n | 0,
    });
  }

  function intensity(p, t) {   // one pulse: very fast rise, soft exponential fade
    const d = t - p.t;
    if (d < 0) return 0;
    if (d < .035) return p.peak * (d / .035);
    return p.peak * Math.exp(-(d - .035) / p.decay * 2.2);
  }

  function frame(now) {
    if (!cvs.isConnected) return;                       // page swapped out by a warp
    const dt = (now - last) / 1000; last = now;
    if (window.animOff) { bursts = []; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cvs.width, cvs.height); looping = false; return; }

    if (now >= next) {
      spawn(now);
      if (Math.random() < .25) spawn(now + 150);        // sometimes a second cloud answers the first
      next = now + rand(STORM.gapMin, STORM.gapMax) * 1000;
    }

    const k = STORM.res;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);

    let sky = 0;
    bursts = bursts.filter(b => (now - b.start) / 1000 < b.end);
    ctx.globalCompositeOperation = 'lighter';
    for (const b of bursts) {
      const t = (now - b.start) / 1000;
      b.pulses.forEach((p, i) => {
        const I = intensity(p, t) * STORM.strength;
        if (I < .01) return;
        sky = Math.max(sky, I);
        // the cloud lights up from inside; each pulse lights a slightly different part of it
        ctx.save();
        ctx.translate(b.x + p.dx, b.y + p.dy); ctx.rotate(b.rot);
        ctx.globalAlpha = Math.min(1, I);
        const R = b.R * (1 + .15 * p.peak);
        ctx.drawImage(b.cloud, -R * 1.3, -R, R * 2.6, R * 2);
        ctx.globalAlpha = Math.min(1, I * .45);             // a small hot spot where the discharge is
        const hx = p.hx * R, hy = p.hy * R, hr = R * .28;
        const hot = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr);
        hot.addColorStop(0, 'rgba(225,232,255,.35)'); hot.addColorStop(1, 'rgba(140,140,255,0)');
        ctx.fillStyle = hot; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        if (b.bolt && i === b.boltPulse && I > .2) drawBolt(b, I);
      });
    }
    // the whole sky brightens a touch with each flash
    if (sky > .01) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(70,80,170,${sky * .07})`;
      ctx.fillRect(0, 0, w, h);
    }

    // keep the circle clear so the welcome text stays readable
    const ring = ringBox();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out';
    ctx.save(); ctx.translate(ring.x, ring.y); ctx.scale(1, ring.ry / ring.rx);
    const cut = ctx.createRadialGradient(0, 0, ring.rx * .75, 0, 0, ring.rx * 1.05);
    cut.addColorStop(0, 'rgba(0,0,0,1)'); cut.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cut; ctx.beginPath(); ctx.arc(0, 0, ring.rx * 1.05, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    requestAnimationFrame(frame);
  }

  function drawBolt(b, I) {
    const line = (pts, width, color) => {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
      ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
    };
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalAlpha = Math.min(1, I);
    const u = Math.max(1, b.R / 160);
    line(b.bolt.main, 9 * u, 'rgba(120,120,255,.18)');      // glow
    line(b.bolt.main, 3.2 * u, 'rgba(180,190,255,.5)');
    line(b.bolt.main, 1.2 * u, 'rgba(245,248,255,.85)');    // white-hot core
    for (const br of b.bolt.branches) { line(br, 4 * u, 'rgba(140,140,255,.22)'); line(br, .9 * u, 'rgba(225,232,255,.8)'); }
    ctx.restore();
  }

  function start() { if (looping || window.animOff) return; looping = true; last = performance.now(); next = last + rand(800, 2000); requestAnimationFrame(frame); }
  start();
  addEventListener('animation-toggle', () => { if (!window.animOff) start(); });
})();
