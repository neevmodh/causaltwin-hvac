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
