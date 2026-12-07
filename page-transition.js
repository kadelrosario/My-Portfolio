/* ===== Portfolio warp: fog-tunnel transitions between the landing page and the homepage =====
 * Put this in the <head> of BOTH pages:  <script src="page-transition.js?v=2"></script>
 * (raise the ?v= number in both pages whenever this file changes, so browsers fetch the new copy)
 *
 * - Leaving: fog rushes toward the viewer, the page zooms in and fades, a charcoal cover builds,
 *   and the warp sound plays. The next page is swapped into this same tab at the sound's peak,
 *   so the sound never breaks.
 * - Arriving: the fog keeps rushing past, then eases out to a stop and the page settles in.
 *
 * What starts a warp:
 * - any link with a data-warp attribute, e.g. <a href="landing-page.html" data-warp>Back</a>
 * - the browser's Back / Forward buttons, between pages a warp has swapped in
 * - the landing page's ENTER button (it uses PortfolioWarp.leave with its ring as the origin)
 */
(function () {
  "use strict";

  const ARRIVE_MS = 1600;     // arrival ease-out: follows the warp sound's fading tail
  const LEAVE_MS = 1000;      // leaving warp: lands exactly on the sound's peak (measured at 1.0s)
  const WARP_SPEED = 1.6;     // how fast the smoke rushes past
  const SOUND_URL = "audio/warp.mp3";
  const VOLUME = 0.85;
  const COVER_BG = "radial-gradient(circle at var(--ox, 50%) var(--oy, 50%), #4a4b4e 0%, #2a2b2e 40%, #141416 75%, #08080a 100%)";
  const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const noHash = (u) => String(u).split("#")[0];

  // the page that registers a custom leave (the landing page) sets this again after us
  window.__warpLeave = null;
  const pageUrl = location.href;

  // ---- fog tunnel: mist clouds rush out of a point toward the viewer ----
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

    // speed: depth travelled per second, in units of f. glow: brightness of the portal core (0..1)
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
        const stretch = 1 + Math.min(speed, 3.4) * 0.45;           // smeared outward when fast
        ctx.save();
        ctx.translate(sx, sy); ctx.rotate(Math.atan2(sy - cy, sx - cx));
        ctx.globalAlpha = a;
        ctx.drawImage(p.sp, -R * stretch, -R, 2 * R * stretch, 2 * R);
        ctx.restore();
      }
      if (glow > 0) {                                              // bright portal core
        const r = m * (0.15 + 0.5 * glow);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, `rgba(225,226,228,${0.35 * glow})`);
        g.addColorStop(1, "rgba(120,122,126,0)");
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      }
      ctx.globalAlpha = 1;
    };
  }

  // full-screen layers for the warp; they sit outside <body> so a page swap leaves them in place
  function overlay(kind, z) {
    const el = document.createElement(kind);
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z};`;
    return el;
  }

  // ======================= ARRIVING =======================
  (function arrive() {
    let fromWarp = false, soundStart = NaN;
    try {
      fromWarp = sessionStorage.getItem("portfolio-transition") === "1";
      soundStart = parseFloat(sessionStorage.getItem("portfolio-warp-sound"));
      sessionStorage.removeItem("portfolio-transition");   // only play once
      sessionStorage.removeItem("portfolio-warp-sound");
    } catch (err) { /* storage blocked: skip the effect */ }
    if (!fromWarp || reduceMotion()) return;

    // after a normal page load (fallback), pick the sound back up from the point the last page reached
    if (isFinite(soundStart)) {
      const offset = (Date.now() - soundStart) / 1000;
      if (offset >= 0 && offset < 3) {                       // the tail is silent after ~3.1s
        const sound = new Audio(SOUND_URL);
        sound.volume = 0;
        const resume = () => {
          try { sound.currentTime = (Date.now() - soundStart) / 1000; } catch (e) {}
          const t0 = performance.now();
          const fade = (t) => {                                // quick fade-in hides the page-load gap
            sound.volume = Math.min(VOLUME, VOLUME * (t - t0) / 120);
            if (sound.volume < VOLUME) requestAnimationFrame(fade);
          };
          sound.play().then(() => requestAnimationFrame(fade), () => {});   // autoplay blocked: stay silent
        };
        if (sound.readyState >= 1) resume();
        else sound.addEventListener("loadedmetadata", resume, { once: true });
      }
    }

    const easeOut = (x) => 1 - Math.pow(1 - x, 3);
    const style = document.createElement("style");
    style.textContent = `
      html.arriving body > * { animation: warpArrive ${ARRIVE_MS}ms cubic-bezier(.16,1,.3,1) both; }
      /* content stays hidden while the fog rushes past, then appears as the fog clears,
         fully in place only when the arrival ends */
      @keyframes warpArrive {
        from { transform: scale(1.12); filter: brightness(1.4) blur(4px); opacity: 0; }
        45%  { opacity: 0; }
        to   { transform: scale(1);    filter: brightness(1) blur(0);    opacity: 1; }
      }`;
    document.head.appendChild(style);
    const root = document.documentElement;
    root.classList.add("arriving");

    function run() {
      const cvs = overlay("canvas", 2147483645);
      const flash = overlay("div", 2147483646);
      flash.className = "warp-arrive--flash";               // the page swap looks for this to hand over its cover
      flash.style.background = COVER_BG;
      root.append(cvs, flash);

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
        // cover fades out quickly at first, then softly; fog clears over the second half
        flash.style.opacity = 1 - easeOut(Math.min(p / 0.55, 1));
        cvs.style.opacity = 1 - Math.max(0, (p - 0.45) / 0.55);
        // speed starts at the leaving warp's top speed and eases out to a stop
        step(ctx, 3.35 * WARP_SPEED * (1 - e), dt, 1 - e);
        if (p < 1) requestAnimationFrame(draw);
        else { cvs.remove(); flash.remove(); root.classList.remove("arriving"); style.remove(); }
      }
      requestAnimationFrame(draw);
    }
    if (document.body) run();
    else document.addEventListener("DOMContentLoaded", run, { once: true });
  })();

  // ======================= LEAVING =======================
  const sound = new Audio(SOUND_URL);   // preloaded, so it starts the instant a warp begins
  sound.preload = "auto";
  sound.volume = VOLUME;

  let busy = false, stopLoop = null;

  /* Warp to url.
   *   push:   true for a link (adds a history entry); false for Back/Forward (the URL already changed)
   *   target: the element that zooms into the warp (default: the whole page)
   *   origin: [x, y] on screen where the fog pours out (default: the centre) */
  function leave(url, { push = true, target = document.body, origin } = {}) {
    if (busy) return;
    busy = true;
    try { sessionStorage.setItem("portfolio-transition", "1"); } catch (e) {}
    const navigate = () => (push ? (location.href = url) : location.replace(url));
    if (reduceMotion()) { navigate(); return; }

    const [ox, oy] = origin || [innerWidth / 2, innerHeight / 2];
    document.body.classList.add("is-leaving");
    document.body.style.pointerEvents = "none";

    // fetch the next page now, while the warp plays, so it's ready at the peak
    // (no-cache: always check the server, so an old saved copy is never swapped in)
    const page = fetch(url, { cache: "no-cache" }).then((r) => (r.ok ? r.text() : Promise.reject())).catch(() => null);

    const cvs = overlay("canvas", 2147483645);
    const cover = overlay("div", 2147483646);
    cover.style.background = COVER_BG;
    cover.style.setProperty("--ox", ox + "px"); cover.style.setProperty("--oy", oy + "px");
    cover.style.opacity = "0";
    document.documentElement.append(cvs, cover);
    const ctx = cvs.getContext("2d");
    const w = innerWidth, h = innerHeight;
    cvs.width = w; cvs.height = h;           // fog is soft: 1x resolution is plenty
    cvs.style.opacity = "0";
    const tr = target.getBoundingClientRect();
    target.style.transformOrigin = `${ox - tr.left}px ${oy - tr.top}px`;

    let start = null, last = null, running = true;
    stopLoop = () => { running = false; };
    const tunnel = makeFogTunnel(w, h, ox, oy);
    function draw(t) {
      if (!running) return;
      const dt = Math.min(50, Math.max(0, t - last)); last = t;
      const p = Math.min(Math.max(0, (t - start) / LEAVE_MS), 1);
      // the page zooms into the portal and fades, then the charcoal cover builds (last 35%)
      const q = Math.min(Math.max(0, (t - start) / (LEAVE_MS * 0.69)), 1), e = Math.pow(q, 2.6);
      target.style.transform = `scale(${1 + 0.6 * e})`;
      target.style.opacity = 1 - e;
      target.style.filter = `blur(${6 * e}px)`;
      cover.style.opacity = Math.pow(Math.max(0, (p - 0.65) / 0.35), 1.7);
      // fog accelerates (ease-in) and thickens as the warp builds
      cvs.style.opacity = Math.min(1, p * 2.5);
      tunnel(ctx, (0.15 + 3.2 * p * p) * WARP_SPEED, dt, p);
      requestAnimationFrame(draw);
    }

    // start the sound and the warp together (never wait more than 150ms on the sound)
    let started = false;
    const go = (soundOk) => {
      if (started) return; started = true;
      start = last = performance.now();
      requestAnimationFrame(draw);
      setTimeout(async () => {                           // lands on the sound's peak
        const html = await page;
        try { sessionStorage.removeItem("portfolio-warp-sound"); } catch (e) {}
        try {
          if (html && (await swapIn(html, url, push, cover))) { running = false; cvs.remove(); return; }
        } catch (e) {}
        // fallback (opened from a file, or the fetch failed): normal page load,
        // and the next page picks the sound back up from the same point
        try {
          if (soundOk) sessionStorage.setItem("portfolio-warp-sound", String(Date.now() - sound.currentTime * 1000));
        } catch (e) {}
        navigate();
      }, LEAVE_MS);
    };
    try { sound.currentTime = 0; } catch (e) {}
    const playing = sound.play();
    if (playing && playing.then) playing.then(() => go(true), () => go(false));
    else go(true);
    setTimeout(() => go(!sound.paused), 150);

    // came back to this page from the browser's cache (after a fallback page load): reset it
    addEventListener("pageshow", (ev) => {
      if (!ev.persisted) return;
      running = false; busy = false; sound.pause();
      cvs.remove(); cover.remove();
      target.style.transform = target.style.opacity = target.style.filter = target.style.transformOrigin = "";
      document.body.classList.remove("is-leaving");
      document.body.style.pointerEvents = "";
    }, { once: true });
  }

  // Swap the next page into this same tab instead of loading it, so the warp sound plays on unbroken.
  // `cover` stays fully over the screen until the new page's own arrival cover takes over.
  async function swapIn(html, url, push, cover) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    if (!doc.body) return false;
    if (push) history.pushState({ warp: true }, "", url);
    cover.style.opacity = "1";
    document.title = doc.title;
    const rootEl = document.documentElement;
    for (const a of [...rootEl.attributes]) rootEl.removeAttribute(a.name);
    for (const a of doc.documentElement.attributes) rootEl.setAttribute(a.name, a.value);

    // scripts copied from parsed HTML don't run by themselves: re-create them, in order
    const revive = (old) => {
      const s = document.createElement("script");
      for (const a of old.attributes) s.setAttribute(a.name, a.value);
      s.textContent = old.textContent;
      return s;
    };
    const runScripts = async (root) => {
      for (const old of [...root.querySelectorAll("script")]) {
        const s = revive(old);
        const loaded = s.src && !s.async && !s.defer && s.type !== "module"
          ? new Promise((r) => { s.onload = s.onerror = r; }) : null;
        old.replaceWith(s);
        if (loaded) await loaded;                      // keep classic scripts in order, like the browser does
      }
    };

    const head = document.adoptNode(doc.head), body = document.adoptNode(doc.body);
    // wait (briefly) for the new page's stylesheets, so it never shows unstyled
    const sheets = [...head.querySelectorAll('link[rel~="stylesheet"]')].map((l) =>
      new Promise((r) => { l.addEventListener("load", r, { once: true }); l.addEventListener("error", r, { once: true }); }));
    document.head.replaceWith(head);
    await Promise.race([Promise.all(sheets), new Promise((r) => setTimeout(r, 1500))]);
    document.body.replaceWith(body);
    await runScripts(head);
    await runScripts(body);
    document.dispatchEvent(new Event("DOMContentLoaded"));   // for page scripts that wait for it
    dispatchEvent(new Event("load"));
    scrollTo(0, 0);

    // hand over to the new page's own arrival cover; if it has none, fade ours out
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (document.querySelector(".warp-arrive--flash")) cover.remove();
    else {
      cover.style.transition = "opacity .6s ease-out";
      cover.style.opacity = "0";
      setTimeout(() => cover.remove(), 700);
    }
    return true;
  }

  // a page can supply its own leave (the landing page zooms into its ring); otherwise the default
  function go(url, push) {
    if (noHash(url) === noHash(pageUrl)) return;
    if (typeof window.__warpLeave === "function") window.__warpLeave(url, push);
    else leave(url, { push });
  }

  // the newest page's copy of this script is the one in charge
  window.PortfolioWarp = { leave, go, url: pageUrl };

  // wire links and Back/Forward once per tab (the listeners outlive page swaps)
  if (!window.__portfolioWarpWired) {
    window.__portfolioWarpWired = true;
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest("a[data-warp]");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey ||
          (a.target && a.target !== "_self")) return;
      e.preventDefault();
      window.PortfolioWarp.go(a.href, true);
    });
    // Back / Forward between pages a warp swapped in: warp to the page the browser moved to
    addEventListener("popstate", () => {
      const P = window.PortfolioWarp;
      if (noHash(location.href) !== noHash(P.url)) P.go(location.href, false);
    });
  }
})();
