// Compare up to four traces on one chart.
import { idx, byId, state, $, emit } from './evidence-core.js';
import { parseTrace, bytesOf } from './evidence-drawer.js';
const COL = ['#c4553a', '#5f7f8f', '#7d8b5e', '#b8763a'];
const NS = 'http://www.w3.org/2000/svg';
async function show() {
  const ids = [...state.selected]; const modal = $('evCompare'); modal.classList.add('on'); modal.setAttribute('aria-hidden', 'false');
  $('evCompareBody').innerHTML = '<button class="ev-close" id="cmpClose" aria-label="Close">✕</button><h2>Compare runs</h2><p>Loading traces…</p>';
  $('cmpClose').addEventListener('click', hide);
  const data = await Promise.all(ids.map(id => bytesOf(byId[id]).then(parseTrace)));
  const W = 900, H = 330, L = 44, R = 14, T = 14, B = 30; const lim = 26;
  const all = data.flatMap(d => d.R), lo = Math.floor(Math.min(...all) - .5), hi = Math.ceil(Math.max(...all, lim) + .5);
  const days = 14, x = t => L + t / days * (W - L - R), y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  let g = ''; for (let v = lo; v <= hi; v += 2) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="tw-gl"/><text x="${L - 6}" y="${y(v) + 4}" class="tw-tick" text-anchor="end">${v}°</text>`;
  for (let k = 0; k <= 14; k += 2) g += `<text x="${x(k)}" y="${H - 8}" class="tw-tick" text-anchor="middle">day ${k}</text>`;
  const lines = data.map((d, i) => { const t0 = d.T[0], st = Math.max(1, Math.floor(d.T.length / 800)); return `<path d="${d.R.filter((_, j) => j % st === 0).map((v, j) => `${j ? 'L' : 'M'}${x((d.T[j * st] - t0) / 86400).toFixed(1)},${y(v).toFixed(1)}`).join('')}" fill="none" stroke="${COL[i]}" stroke-width="1.8" opacity=".9"/>`; }).join('');
  const row = (id, d, i) => { const it = byId[id]; const above = d.R.filter(v => v > lim).length * 5 / 60; return `<tr><td><i style="display:inline-block;width:14px;height:4px;background:${COL[i]};margin-right:.4rem"></i>${it.title}</td><td>${Math.max(...d.R).toFixed(2)}°C</td><td>${above.toFixed(1)} h</td><td>${d.kwh.toFixed(1)} kWh</td><td>${it.window ? `${it.window.setpoint_c} °C ${it.window.start_h}:00 ${it.window.hours} h` : it.scenario}</td></tr>`; };
  $('evCompareBody').innerHTML = `<button class="ev-close" id="cmpClose" aria-label="Close">✕</button><span class="sticker">Compare</span><h2>Room temperature, ${ids.length} runs</h2><div class="ev-trace"><svg viewBox="0 0 ${W} ${H}">${g}<line x1="${L}" x2="${W - R}" y1="${y(lim)}" y2="${y(lim)}" class="tw-limit"/>${lines}</svg></div>
  <table class="cmp-table"><thead><tr><th>Run</th><th>Peak</th><th>Time above 26 °C</th><th>Cooling + fan</th><th>Action / scenario</th></tr></thead><tbody>${ids.map((id, i) => row(id, data[i], i)).join('')}</tbody></table>
  <p style="font-size:.8rem;color:var(--ink-soft)">Runs of the same scenario share identical weather (the BOPTEST seed does not change it); they differ in the action. Compare shapes and totals.</p>`;
  $('cmpClose').addEventListener('click', hide);
}
function hide() { $('evCompare').classList.remove('on'); $('evCompare').setAttribute('aria-hidden', 'true'); }
$('evCompareBtn').addEventListener('click', show);
$('evCompare').addEventListener('click', e => { if (e.target === $('evCompare')) hide(); });
addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
