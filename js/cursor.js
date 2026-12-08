/* Custom cursor: swaps to the "click" cursor while the mouse button is held (css/cursor.css). */
(() => {
  if (window.__cursorWired) return;          // the landing page's warp swaps pages in place: wire once
  window.__cursorWired = true;
  for (const n of ['pointer', 'click']) new Image().src = new URL('cursors/' + n + '.svg', document.baseURI).href;   // no blank flash on first use
  const root = document.documentElement;
  const up = () => root.classList.remove('cursor-down');
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) root.classList.add('cursor-down'); }, true);
  addEventListener('pointerup', up, true);
  addEventListener('pointercancel', up, true);
  addEventListener('blur', up);
})();
