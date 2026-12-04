// Hero: the 3D room follows the pointer; the thermostat ticks from the 26 °C hold to the twin's pick.
const room = document.querySelector('.room');
const scene = document.querySelector('.scene');
if (room && scene && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  scene.addEventListener('pointermove', e => {
    const r = scene.getBoundingClientRect();
    room.style.setProperty('--rx', (((e.clientX - r.left) / r.width - .5) * 40).toFixed(1) + 'deg');
    room.style.setProperty('--ry', (((e.clientY - r.top) / r.height - .5) * -24).toFixed(1) + 'deg');
  });
  scene.addEventListener('pointerleave', () => { room.style.setProperty('--rx', '0deg'); room.style.setProperty('--ry', '0deg'); });
}
const temp = document.getElementById('heroTemp');
if (temp) {
  const seq = [26.46, 26.1, 25.8, 25.61]; let i = 0;
  const step = () => { temp.textContent = seq[i].toFixed(2); i = (i + 1) % seq.length; };
  step(); setInterval(step, 1800);
}

// staggered headline words and parallax decoration
const h1 = document.querySelector('.hero h1');
if (h1 && !h1.dataset.split) {
  h1.dataset.split = '1'; h1.removeAttribute('data-reveal'); h1.style.opacity = 1; h1.style.transform = 'none';
  let i = 0;
  const wrap = n => { [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(t => { if (!t.trim()) { f.append(t); return; } const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = t; f.append(s); }); c.replaceWith(f); } else if (c.nodeType === 1) wrap(c); }); };
  wrap(h1);
}
const hero = document.querySelector('.hero');
if (hero) {
  ['b1', 'b2', 'b3'].forEach(c => { const b = document.createElement('i'); b.className = 'blob ' + c; hero.append(b); });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) addEventListener('scroll', () => { const y = scrollY; hero.querySelectorAll('.blob').forEach((b, k) => { b.style.translate = `0 ${(y * (0.08 + k * 0.05)).toFixed(1)}px`; b.style.rotate = `${y * (0.03 + k * 0.02)}deg`; }); }, { passive: true });
}
