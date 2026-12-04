// Streaming monitor replay: day-by-day records exported by notebooks/12_streaming_monitor.ipynb. Nothing is recomputed here.
const $ = id => document.getElementById(id);
const data = await fetch('evidence/v2/stream_replay.json').then(r => r.json());
const NS = 'http://www.w3.org/2000/svg';
const S = data.summary, f2 = v => Number(v).toFixed(2), f3 = v => Number(v).toFixed(3);
$('monSel').innerHTML = data.streams.map((s, i) => `<option value="${i}">${s.is_fault ? 'fault' : 'healthy'} · ${s.episode}</option>`).join('');
const fc = S.false_alarm_cost_C;
$('monSum').innerHTML = [
  [`${S.detected}/${S.fault_streams}`, 'fan faults caught by the stuck-fan signature, median delay ' + S.median_delay_days + ' day', ''],
  [`${S.false_alarms}/${S.healthy_streams}`, 'healthy streams wrongly switched to the fault model', ''],
  [`${f2(S.peak_mae_after_fault_C.never_update)} → ${f2(S.peak_mae_after_fault_C.self_updating)} °C`, `daily peak error after the fault, never-updating vs self-updating (${S.heldout_fault_streams_scored} held-out runs; oracle ${f2(S.peak_mae_after_fault_C.oracle_switch)})`, ''],
  [`${S.cusum_warnings_on_healthy}/${S.healthy_streams}`, 'healthy streams where the general CUSUM drift warning fired (it warns, it does not switch the model)', 'loss']
].map(([a, b, c]) => `<div class="${c}"><strong>${a}</strong><span>${b}</span></div>`).join('');
let cur = 0, shown = 0, timer = null;
const W = 780, H = 250, L = 46, R = 12, T = 14, B = 34;
const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
function draw() {
  const s = data.streams[cur], svg = $('monSvg'); svg.innerHTML = '';
  const n = s.days.length, h = data.fan_energy.h, ymax = Math.max(h * 1.6, ...s.days.map(d => d.cusum)) * 1.05;
  const x = i => L + (i + 0.5) / n * (W - L - R), y = v => T + (1 - v / ymax) * (H - T - B), bw = (W - L - R) / n * 0.62;
  for (let v = 0; v <= ymax; v += Math.max(2, Math.round(ymax / 5 / 2) * 2)) { el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'tw-gl' }, svg); el('text', { x: L - 6, y: y(v) + 4, class: 'tw-tick', 'text-anchor': 'end' }, svg).textContent = v; }
  s.days.forEach((d, i) => { el('text', { x: x(i), y: H - 16, class: 'tw-tick', 'text-anchor': 'middle' }, svg).textContent = d.day; });
  el('text', { x: (L + W - R) / 2, y: H - 2, class: 'tw-tick', 'text-anchor': 'middle' }, svg).textContent = 'day of episode';
  if (s.is_fault) { const fx = L + (3 - s.days[0].day) / n * (W - L - R); el('line', { x1: fx, x2: fx, y1: T, y2: H - B, class: 'mon-fault' }, svg); el('text', { x: fx + 4, y: T + 10, class: 'tw-tick' }, svg).textContent = 'fan fault starts'; }
  el('line', { x1: L, x2: W - R, y1: y(h), y2: y(h), class: 'mon-thr' }, svg); el('text', { x: W - R - 2, y: y(h) - 4, class: 'tw-tick', 'text-anchor': 'end' }, svg).textContent = `alarm threshold h = ${h}`;
  s.days.slice(0, shown).forEach((d, i) => el('rect', { x: x(i) - bw / 2, y: y(d.cusum), width: bw, height: Math.max(1, y(0) - y(d.cusum)), class: 'mon-bar-c' + (d.cusum > h ? ' over' : ''), rx: 3 }, svg));
  const last = shown ? s.days[shown - 1] : null, adapted = last && last.mode === 'adapted';
  $('monPill').textContent = adapted ? 'fault-aware model · graph v2' : 'healthy model · graph v1'; $('monPill').className = 'mon-pill' + (adapted ? ' adapted' : '');
  $('monRead').innerHTML = last ? [[`day ${last.day}`, 'latest day'], [f2(last.cusum) + (last.flow_std < data.stuck_fan_eps ? ' · airflow flat' : ''), 'CUSUM statistic' + (last.flow_std < data.stuck_fan_eps ? ' · stuck-fan trigger fired' : '')], [`${f2(last.pred_used)} °C`, 'twin\'s predicted peak (model in use)'], [`${f2(last.measured_peak)} °C`, 'measured peak']].concat(last.warned ? [['warning', 'CUSUM drift warning raised']] : []).map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('') : '<div style="grid-column:1/-1"><span>Press Step or Play to feed the first day.</span></div>';
  const gvBtn = document.querySelector(`[data-gv="${adapted ? 2 : 1}"]`); if (gvBtn && !gvBtn.classList.contains('active')) gvBtn.click();
}
function step() { const n = data.streams[cur].days.length; if (shown < n) { shown++; draw(); } else stop(); }
function stop() { clearInterval(timer); timer = null; $('monPlay').textContent = 'Play'; }
$('monPlay').addEventListener('click', () => { if (timer) return stop(); if (shown >= data.streams[cur].days.length) shown = 0; $('monPlay').textContent = 'Pause'; timer = setInterval(step, 650); step(); });
$('monStep').addEventListener('click', () => { stop(); step(); });
$('monReset').addEventListener('click', () => { stop(); shown = 0; draw(); });
$('monSel').addEventListener('change', e => { stop(); cur = +e.target.value; shown = 0; draw(); });
draw(); window.motionScan && window.motionScan($('monitor'));
