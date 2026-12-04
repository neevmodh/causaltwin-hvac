// Page-to-page curtain transition and a soft pointer spotlight.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reduce) {
  const curtain = document.createElement('div'); curtain.className = 'curtain out'; document.body.append(curtain);
  curtain.addEventListener('animationend', () => { if (curtain.classList.contains('out')) { curtain.className = 'curtain'; } });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || a.target || e.metaKey || e.ctrlKey) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || u.pathname === location.pathname || !u.pathname.endsWith('.html')) return;
    e.preventDefault(); curtain.className = 'curtain up'; setTimeout(() => { location.href = a.href; }, 520);
  });
  window.addEventListener('pageshow', ev => { if (ev.persisted) curtain.className = 'curtain'; });
  const spot = document.createElement('div'); spot.className = 'spot'; document.body.append(spot);
  addEventListener('pointermove', e => { spot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; spot.classList.add('on'); });
  document.addEventListener('pointerleave', () => spot.classList.remove('on'));
}
