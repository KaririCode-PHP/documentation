// Preserve native semantics while making actual scroll regions keyboard reachable.
const managed = new Set();
let pending = false;
function update() {
  pending = false;
  const current = new Set();
  for (const root of document.querySelectorAll('.sl-markdown-content')) {
    for (const element of root.querySelectorAll('*')) {
      if (!(element instanceof HTMLElement) || element.hidden) continue;
      const style = getComputedStyle(element);
      const x = /^(auto|scroll)$/.test(style.overflowX) && element.scrollWidth > element.clientWidth + 1;
      const y = /^(auto|scroll)$/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 1;
      if (!x && !y) continue;
      if (managed.has(element)) current.add(element);
      else if (!element.hasAttribute('tabindex') && element.tabIndex < 0) {
        element.tabIndex = 0;
        current.add(element);
      }
    }
  }
  for (const element of managed) {
    if (!current.has(element) && element.getAttribute('tabindex') === '0') element.removeAttribute('tabindex');
  }
  managed.clear();
  for (const element of current) managed.add(element);
}
function schedule() {
  if (!pending) { pending = true; requestAnimationFrame(update); }
}
update();
addEventListener('resize', schedule, {passive:true});
addEventListener('load', schedule, {once:true});
document.fonts?.ready.then(schedule);
document.addEventListener('astro:page-load', schedule);
