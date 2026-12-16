/* ===== Scrapbook helpers (every redesigned page) =====
 * Load in the <head>:  <script src="js/scrapbook.js"></script>
 * - <h1 data-ransom>Albert</h1>     -> cut-out letters (each on its own scrap of paper)
 * - <h2 data-boxed>What I do</h2>   -> letters in little boxes + a brown marker bar
 * - <i class="doodle" data-d="star"></i> -> a hand-drawn doodle that draws itself in view
 *   (star, sparkle, heart, swirl, arrow, burst, squiggle, circle, smile, loops)
 * - class="drop" on anything        -> it falls into place when scrolled into view
 * - page turn: a sheet of paper sweeps over the screen between pages (the bottom menu
 *   in js/site.js calls window.MenuFog.leave(url), so it uses this too)
 */
(() => {
  const root = document.documentElement;
  root.classList.add('sb-js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'sb-turn';
  let arriving = false;
  try { arriving = sessionStorage.getItem(KEY) === '1'; sessionStorage.removeItem(KEY); } catch (e) {}
  if (arriving && !reduce) root.classList.add('sb-arriving');

  // repeatable "random" numbers, so a word always gets the same cut-out letters
  const rand = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  const RANSOM = [
    ['#2b2826', '#f3ead8', "'Abril Fatface', serif"],
    ['#d8bf93', '#2b2826', "'Bagel Fat One', sans-serif"],
    ['#f6f0e4', '#e5484d', "'Abril Fatface', serif"],
    ['#6b80b0', '#fdf3ec', "'Special Elite', monospace"],
    ['#f2b544', '#2b2826', "'Bagel Fat One', sans-serif"],
    ['#ef6f7a', '#fdf3ec', "'Gaegu', cursive"],
    ['#f6874f', '#2b2826', "'Abril Fatface', serif"],
    ['#efe3cf', '#6b80b0', "'Bagel Fat One', sans-serif"],
    ['#8b2f2f', '#f2d88a', "'Special Elite', monospace"],
    ['#a7c7e0', '#2b2826', "'Gaegu', cursive"],
  ];
  // irregular scissor cuts
  const cut = (r) => {
    const j = () => (r() * 9).toFixed(1) + '%', k = () => (100 - r() * 9).toFixed(1) + '%';
    return `polygon(${j()} ${j()}, ${k()} ${j()}, ${k()} ${k()}, ${j()} ${k()})`;
  };

  function ransom(el) {
    const text = el.textContent.trim();
    const r = rand([...text].reduce((a, c) => a + c.charCodeAt(0) * 31, 7) || 7);
    const vis = document.createElement('span'); vis.className = 'ransom__letters'; vis.setAttribute('aria-hidden', 'true');
    vis.style.display = 'contents';
    let i = 0;
    for (const word of text.split(/\s+/)) {
      const w = document.createElement('span'); w.className = 'ransom__word';
      for (const ch of word) {
        const s = document.createElement('span');
        const [bg, fg, font] = RANSOM[Math.floor(r() * RANSOM.length)];
        s.className = 'rl' + (r() < .25 && /[a-z]/i.test(ch) ? ' rl--sm' : '');
        s.textContent = r() < .5 ? ch.toUpperCase() : ch.toLowerCase();
        s.style.cssText = `--bg:${bg};--fg:${fg};font-family:${font};--r:${((r() - .5) * 14).toFixed(1)}deg;--cut:${cut(r)};--i:${i++}`;
        w.appendChild(s);
      }
      vis.appendChild(w);
    }
    const sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = text;
    el.textContent = ''; el.append(sr, vis); el.classList.add('ransom');
    el._count = i;
  }

  function boxed(el) {
    const text = el.textContent.trim();
    const wrap = document.createElement('span'); wrap.className = 'boxed__letters'; wrap.setAttribute('aria-hidden', 'true');
    // each word keeps its boxes together, so a title wraps between words, never inside one
    let i = 0;
    const words = text.split(/\s+/);
    wrap.style.setProperty('--n', Math.max(...words.map((w) => [...w].length)));
    for (const word of words) {
      const w = document.createElement('span'); w.className = 'bxw';
      for (const ch of word) {
        const b = document.createElement('span');
        b.className = 'bx'; b.textContent = ch;
        b.style.setProperty('--i', i++);
        w.appendChild(b);
      }
      wrap.appendChild(w);
    }
    const sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = text;
    const bar = document.createElement('span'); bar.className = 'boxed__bar'; bar.setAttribute('aria-hidden', 'true');
    el.textContent = ''; el.append(sr, wrap, bar); el.classList.add('boxed');
  }

  const D = {
    star: ['M50 8 L61 38 L93 39 L67 58 L77 90 L50 71 L23 90 L33 58 L7 39 L39 38 Z'],
    sparkle: ['M50 5 C53 38 62 47 95 50 C62 53 53 62 50 95 C47 62 38 53 5 50 C38 47 47 38 50 5 Z'],
    heart: ['M50 86 C20 64 6 46 12 28 C18 12 40 10 50 30 C60 10 82 12 88 28 C94 46 80 64 50 86 Z'],
    swirl: ['M52 50 C52 44 60 44 60 51 C60 60 46 61 44 50 C42 37 58 30 68 40 C80 52 70 72 52 72 C32 72 24 54 30 40'],
    arrow: ['M8 30 C30 8 62 12 72 40 C78 58 72 70 88 76', 'M76 64 L89 77 L73 84'],
    burst: ['M42 30 L20 10', 'M34 46 L6 42', 'M50 22 L46 2'],
    squiggle: ['M4 60 C18 40 28 80 42 60 C56 40 66 80 80 60 C88 50 94 56 98 58'],
    circle: ['M50 12 C80 10 96 30 92 52 C88 78 56 92 30 84 C8 76 4 48 18 28 C28 14 46 8 70 16'],
    smile: ['M34 30 L34 42', 'M66 30 L66 42', 'M24 60 C36 82 64 82 76 60'],
    loops: ['M5 62 C15 22 36 22 31 50 C26 80 52 76 51 50 C50 22 72 26 69 52 C66 78 90 72 95 40'],
  };
  function doodle(el) {
    const paths = D[el.dataset.d];
    if (!paths || el.querySelector('svg')) return;
    el.setAttribute('aria-hidden', 'true');
    const stretch = /^(squiggle|circle)$/.test(el.dataset.d) ? ' preserveAspectRatio="none"' : '';
    el.innerHTML = `<svg viewBox="0 0 100 100"${stretch}>${paths.map((d, i) => `<path class="ink" pathLength="1" style="--dl:${(i * .18).toFixed(2)}s" d="${d}"/>`).join('')}</svg>`;
  }

  // ---- scroll into view: add .in ----
  function watch(scope = document) {
    const els = scope.querySelectorAll('.ransom, .boxed, .doodle, .drop, .reveal');
    const done = (el) => {
      el.classList.add('in');
      if (el.classList.contains('ransom')) setTimeout(() => el.classList.add('done'), (el._count || 10) * 55 + 600);
    };
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(done); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { done(e.target); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    els.forEach((el) => io.observe(el));
  }

  // ---- page turn ----
  let sheet = null;
  function makeSheet() {
    sheet = document.createElement('div'); sheet.className = 'sb-sheet'; sheet.setAttribute('aria-hidden', 'true');
    sheet.innerHTML = '<i class="doodle in" data-d="sparkle"></i>';
    doodle(sheet.firstChild);
    document.body.appendChild(sheet);
  }
  function leave(url) {
    if (reduce || !sheet) { location.href = url; return; }
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    document.body.classList.add('is-leaving');
    sheet.classList.remove('away'); void sheet.offsetWidth;
    sheet.classList.add('cover');
    setTimeout(() => { location.href = url; }, 520);
  }
  window.MenuFog = { leave };     // js/site.js (bottom menu, footer links) uses this name
  window.Scrapbook = { leave, watch, ransom, boxed, doodle };

  function isInternal(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || !/\.html?$|\/$/.test(u.pathname)) return false;
    return !(u.pathname === location.pathname && u.hash);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-ransom]').forEach(ransom);
    document.querySelectorAll('[data-boxed]').forEach(boxed);
    document.querySelectorAll('.doodle[data-d]').forEach(doodle);
    makeSheet();
    if (root.classList.contains('sb-arriving')) {
      sheet.classList.add('cover'); sheet.style.transition = 'none';
      root.classList.remove('sb-arriving');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        sheet.style.transition = ''; sheet.classList.remove('cover'); sheet.classList.add('away');
      }));
    }
    watch();
    // touch screens: tap the character to swap poses
    document.querySelectorAll('.pose').forEach((p) => p.addEventListener('click', () => {
      p.classList.remove('swap'); void p.offsetWidth; p.classList.toggle('swap');
    }));
  });

  // any other link to a page of this site turns the page too
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!isInternal(a)) return;
    e.preventDefault(); leave(a.href);
  });
  // back to this page with the browser's Back button: take the sheet away again
  addEventListener('pageshow', (e) => {
    if (!e.persisted || !sheet) return;
    document.body.classList.remove('is-leaving', 'page-out');
    sheet.classList.remove('cover'); sheet.classList.add('away');
  });
})();
