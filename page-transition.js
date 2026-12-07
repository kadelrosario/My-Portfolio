/* ===== Homepage arrival: fog warp ease-out =====
 * Add to your homepage's <head>:  <script src="page-transition.js"></script>
 * If the visitor arrived through the banner's warp (landing-page.html sets the flag),
 * the fog keeps rushing past at full speed, then eases out to a stop and clears,
 * the white-blue flash fades away, and the page settles in from a slight zoom.
 */
(function () {
  "use strict";

  const ARRIVE_MS = 1600;   // total length of the ease-out: follows the warp sound's fading tail
  const SOUND_URL = "audio/warp.mp3";

  let fromWarp = false, soundStart = NaN;
  try {
    fromWarp = sessionStorage.getItem("portfolio-transition") === "1";
    soundStart = parseFloat(sessionStorage.getItem("portfolio-warp-sound"));
    sessionStorage.removeItem("portfolio-transition"); // only play once
    sessionStorage.removeItem("portfolio-warp-sound");
  } catch (err) { /* storage blocked: skip the effect */ }
  if (!fromWarp) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // ---- warp sound: carry on from the exact point the banner reached ----
  if (isFinite(soundStart)) {
    const offset = (Date.now() - soundStart) / 1000;          // seconds into the sound
    if (offset >= 0 && offset < 3) {                         // the tail is silent after ~3.1s
      const sound = new Audio(SOUND_URL);
      sound.volume = 0;
      const resume = () => {
        try { sound.currentTime = (Date.now() - soundStart) / 1000; } catch (e) {}
        const target = 0.85, t0 = performance.now();
        const fade = (t) => {                                  // quick fade-in hides the page-load gap
          sound.volume = Math.min(target, target * (t - t0) / 120);
          if (sound.volume < target) requestAnimationFrame(fade);
        };
        sound.play().then(() => requestAnimationFrame(fade), () => {}); // autoplay blocked: stay silent
      };
      if (sound.readyState >= 1) resume();
      else sound.addEventListener("loadedmetadata", resume, { once: true });
    }
  }

  // ease-out curve: fast start, gentle stop
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);

  const style = document.createElement("style");
  style.textContent = `
    html.arriving body > *:not(.warp-arrive) {
      animation: warpArrive ${ARRIVE_MS}ms cubic-bezier(.16,1,.3,1) both;
    }
    /* content stays hidden while the fog rushes past, then appears as the fog clears,
       fully in place only when the arrival ends */
    @keyframes warpArrive {
      from { transform: scale(1.12); filter: brightness(1.4) blur(4px); opacity: 0; }
      45%  { opacity: 0; }
      to   { transform: scale(1);    filter: brightness(1) blur(0);    opacity: 1; }
    }
    .warp-arrive { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 9998; }
    .warp-arrive--flash {
      z-index: 9999;
      background: radial-gradient(circle at 50% 50%, #4a4b4e 0%, #2a2b2e 40%, #141416 75%, #08080a 100%);
    }`;
  document.head.appendChild(style);
  const root = document.documentElement;
  root.classList.add("arriving");

  // ---- fog tunnel (same as the one in landing-page.html) ----
  function makeFogTunnel(w, h, cx, cy) {
    const TAU = Math.PI * 2, f = Math.max(w, h) * 0.6, m = Math.min(w, h);
    const sprites = [[88,90,94], [122,124,128], [58,60,64], [150,151,154]].map(([r, g, b]) => {
      const s = document.createElement("canvas"); s.width = s.height = 128;
      const c = s.getContext("2d"), grd = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      grd.addColorStop(0, `rgba(${r},${g},${b},1)`);
      grd.addColorStop(0.4, `rgba(${r},${g},${b},.5)`);
      grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
      c.fillStyle = grd; c.fillRect(0, 0, 128, 128);
      return s;
    });
    const spawn = (p, first) => {
      const ang = Math.random() * TAU, rad = (0.1 + Math.random() * 1.1) * Math.max(w, h) * 0.9;
      p.wx = Math.cos(ang) * rad; p.wy = Math.sin(ang) * rad * 0.85;
      p.z = first ? f * (0.2 + Math.random() * 1.9) : f * (1.8 + Math.random() * 0.5);
      p.size = (0.45 + Math.random() * 0.6) * m;
      p.a = 0.13 + Math.random() * 0.17;
      p.sp = sprites[(Math.random() * sprites.length) | 0];
      return p;
    };
    const puffs = Array.from({ length: 130 }, () => spawn({}, true));

    return function step(ctx, speed, dt, glow) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
      const dz = (f * speed * dt) / 1000;
      for (const p of puffs) {
        p.z -= dz;
        if (p.z < f * 0.05) { spawn(p); continue; }
        const k = f / p.z, sx = cx + p.wx * k, sy = cy + p.wy * k, R = p.size * k * 0.5;
        const fadeIn = Math.min(1, Math.max(0, (2.3 * f - p.z) / (0.6 * f)));
        const fadeNear = Math.min(1, Math.max(0, (p.z - 0.05 * f) / (0.3 * f)));
        const a = p.a * fadeIn * fadeNear;
        if (a < 0.003) continue;
        const stretch = 1 + Math.min(speed, 3.4) * 0.45;
        ctx.save();
        ctx.translate(sx, sy); ctx.rotate(Math.atan2(sy - cy, sx - cx));
        ctx.globalAlpha = a;
        ctx.drawImage(p.sp, -R * stretch, -R, 2 * R * stretch, 2 * R);
        ctx.restore();
      }
      if (glow > 0) {
        const r = m * (0.15 + 0.5 * glow);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, `rgba(225,226,228,${0.35 * glow})`);
        g.addColorStop(1, "rgba(120,122,126,0)");
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      }
      ctx.globalAlpha = 1;
    };
  }

  function run() {
    const cvs = document.createElement("canvas");
    cvs.className = "warp-arrive";
    const flash = document.createElement("div");
    flash.className = "warp-arrive warp-arrive--flash";
    document.body.append(cvs, flash);

    const ctx = cvs.getContext("2d");
    const w = innerWidth, h = innerHeight;
    cvs.width = w; cvs.height = h;
    const step = makeFogTunnel(w, h, w / 2, h / 2);

    const start = performance.now();
    let last = start;

    function draw(t) {
      const dt = Math.min(50, t - last); last = t;
      const p = Math.min(Math.max(0, (t - start) / ARRIVE_MS), 1);
      const e = easeOut(p);

      // flash fades out quickly at first, then softly; fog clears over the second half
      flash.style.opacity = 1 - easeOut(Math.min(p / 0.55, 1));
      cvs.style.opacity = 1 - Math.max(0, (p - 0.45) / 0.55);

      // speed starts where the banner's warp ended (3.35) and eases out to a stop
      step(ctx, 3.35 * 1.6 * (1 - e), dt, 1 - e);   // starts at the banner warp's top speed (x1.6)

      if (p < 1) requestAnimationFrame(draw);
      else { cvs.remove(); flash.remove(); root.classList.remove("arriving"); style.remove(); }
    }
    requestAnimationFrame(draw);
  }

  if (document.body) run();
  else document.addEventListener("DOMContentLoaded", run, { once: true });
})();
