// Scroll-triggered reveals and animated counters. Respects prefers-reduced-motion.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); if (e.target.dataset.count !== undefined) countUp(e.target); } });
}, { threshold: .15 });
function countUp(el) {
  const end = parseFloat(el.dataset.count), dec = Number(el.dataset.dec || 0), dur = reduce ? 0 : 1400, t0 = performance.now();
  const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
  const tick = now => { const p = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - p, 3); el.textContent = pre + (end * e).toFixed(dec) + suf; if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
const seen = new WeakSet();
window.motionScan = (root = document) => root.querySelectorAll('[data-reveal],[data-count]').forEach(el => { if (seen.has(el)) return; seen.add(el); if (reduce) { el.classList.add('in'); if (el.dataset.count !== undefined) countUp(el); } else io.observe(el); });
window.motionScan();
