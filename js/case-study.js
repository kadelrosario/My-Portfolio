/* ===== Case study pages: banner light, before/after slider, screenshot lightbox, sections rising in =====
 * Load at the end of <body>: <script src="js/case-study.js"></script>. Each part skips itself if the page lacks it.
 */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // banner: a warm light follows the cursor across the picture
  const banner = document.getElementById('banner');
  if (banner && !reduce && matchMedia('(hover: hover)').matches) {
    banner.addEventListener('pointermove', (e) => {
      const r = banner.getBoundingClientRect();
      banner.style.setProperty('--x', (e.clientX - r.left) + 'px');
      banner.style.setProperty('--y', (e.clientY - r.top) + 'px');
      banner.classList.add('lit');
    });
    banner.addEventListener('pointerleave', () => banner.classList.remove('lit'));
  }

  // before / after slider
  const cmp = document.getElementById('compare');
  if (cmp) {
    const range = cmp.querySelector('input');
    const set = () => cmp.style.setProperty('--pos', range.value + '%');
    range.addEventListener('input', set); set();
  }

  // screenshots open larger (data-full: a bigger file to show instead)
  const box = document.getElementById('lightbox');
  if (box) {
    const big = box.querySelector('img');
    document.querySelectorAll('img.zoom').forEach((img) => {
      img.tabIndex = 0; img.setAttribute('role', 'button');
      const open = () => { big.src = img.dataset.full || img.src; big.alt = img.alt; box.classList.toggle('lightbox--full', !!img.dataset.full); box.showModal(); box.scrollTo(0, 0); };
      img.addEventListener('click', open);
      img.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    box.querySelector('button').addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  }

  // sections rise in as you scroll
  const els = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: .12 });
  els.forEach((el) => io.observe(el));
})();
