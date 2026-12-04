// Twin Lab: runs entirely in the browser over twin predictions precomputed by notebooks/09_causal_twin_engine.ipynb.
// Nothing here is simulated live; the sliders move through the notebook's own table of predictions, safe bounds and costs.
// Null object for elements that are not on the current page, so one script can drive lab, graph and court pages.
const ghost = new Proxy(function () {}, { get: (_, k) => (k === 'firstChild' ? null : ghost), set: () => true, apply: () => ghost });
const $ = id => document.getElementById(id) || ghost;
const fmt = (v, d = 1) => Number(v).toFixed(d);
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, parent) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (parent) parent.appendChild(el);
  return el;
};

document.body.classList.add('loading');
let model;
try {
  model = await fetch('twin_model.json').then(r => { if (!r.ok) throw new Error(`twin_model.json returned ${r.status}`); return r.json(); });
} catch (err) {
  document.body.classList.remove('loading');
  const box = document.createElement('div'); box.className = 'load-error';
  box.innerHTML = `<strong>The twin model could not be loaded.</strong> ${String(err.message || err)}. Open the site through a web server (not a file:// path) and reload.`;
  (document.querySelector('main') || document.body).prepend(box);
  throw err;
}
const court = await fetch('evidence/v2/court.json').then(r => (r.ok ? r.json() : null)).catch(() => null);

const calib = await fetch('evidence/v2/probability_calibration.json').then(r => (r.ok ? r.json() : null)).catch(() => null);
// P(worst day exceeds limit) = 1 - F(limit - predicted peak), F = empirical CDF of the 176 calibration residuals (notebook 11). Same function as the notebook.
const pExceed = (peak, limit) => {
  if (!calib) return null;
  const r = calib.residuals_sorted; let lo = 0, hi = r.length; const x = limit - peak;
  while (lo < hi) { const m = (lo + hi) >> 1; r[m] <= x ? (lo = m + 1) : (hi = m); }
  return 1 - (lo + 1) / (r.length + 2);
};
const pct = p => (p < 0.005 ? '<1%' : p > 0.995 ? '>99%' : `${Math.round(p * 100)}%`);
const SCN_LABEL = { peak: 'Peak cooling day', typical: 'Typical cooling day', peak_fault: 'Peak day + fan fault' };
const playback = { hour: null, raf: 0 };
const state = { scn: 'peak', limit: 26.0, sp: 25.0, h0: 8, dur: 14 };
const indexCache = {};

function table(scn) { return model.scenarios[scn]; }
function keyOf(s, h0, d) { return `${Number(s).toFixed(2)}|${h0}|${d}`; }
function lookup(scn) {
  if (!indexCache[scn]) {
    const m = new Map();
    table(scn).actions.forEach((a, i) => m.set(keyOf(a[0], a[1], a[2]), i));
    indexCache[scn] = m;
  }
  return indexCache[scn];
}
function current() {
  const i = lookup(state.scn).get(keyOf(state.sp, state.h0, state.dur));
  if (i === undefined) return null;
  const a = table(state.scn).actions[i];
  return { i, s: a[0], h0: a[1], dur: a[2], peak: a[3], upper: a[4], extra: a[5], profile: table(state.scn).hot_day_profiles[i] };
}

// ---------- minimum intervention search (same objective as the notebook: least extra electricity among safe actions)
function search(scn, limit) {
  const t = table(scn);
  if (t.baseline.peak_upper <= limit) return { decision: 'none-needed' };
  let best = null;
  t.actions.forEach((a, i) => {
    if (a[4] <= limit && (!best || a[5] < best.extra || (a[5] === best.extra && a[2] < best.dur))) best = { i, s: a[0], h0: a[1], dur: a[2], peak: a[3], upper: a[4], extra: a[5] };
  });
  return best ? { decision: 'act', best } : { decision: 'abstain' };
}
function nearestUnsafeCheaper(scn, limit, extra) {
  let pick = null;
  table(scn).actions.forEach((a, i) => {
    if (a[4] > limit && a[5] < extra && (!pick || a[4] < pick.upper)) pick = { i, s: a[0], h0: a[1], dur: a[2], peak: a[3], upper: a[4], extra: a[5] };
  });
  return pick;
}
const hh = h => `${String(h).padStart(2, '0')}:00`;

function explanation(res) {
  const t = table(state.scn); const b = t.baseline;
  if (res.decision === 'none-needed') return `No action needed: holding 26°C is predicted to peak at ${fmt(b.peak_pred, 2)}°C (safe bound ${fmt(b.peak_upper, 2)}°C), within the ${fmt(state.limit)}°C limit.`;
  if (res.decision === 'abstain') {
    let lo = null; t.actions.forEach(a => { if (!lo || a[4] < lo[4]) lo = a; });
    return `Abstain: no tested action keeps the peak within ${fmt(state.limit)}°C at ${Math.round(model.confidence * 100)}% confidence. The most protective one (${fmt(lo[0], 2)}°C for ${lo[2]} h from ${hh(lo[1])}) still has a safe bound of ${fmt(lo[4], 2)}°C. Relax the limit or add capacity.`;
  }
  const x = res.best; const alt = nearestUnsafeCheaper(state.scn, state.limit, x.extra);
  const px = pExceed(x.peak, state.limit), pbase = pExceed(b.peak_pred, state.limit);
  let txt = `Holding 26°C is predicted to peak at ${fmt(b.peak_pred, 2)}°C, above the ${fmt(state.limit)}°C limit. Lowering the setpoint to ${fmt(x.s, 2)}°C for ${x.dur} h from ${hh(x.h0)} each day brings the predicted peak to ${fmt(x.peak, 2)}°C (safe bound ${fmt(x.upper, 2)}°C) for ${x.extra >= 0 ? '+' : ''}${fmt(x.extra, 1)} kWh of cooling and fan electricity.`;
  if (px != null) txt += ` Estimated chance the worst day exceeds the limit: ${pct(px)}, down from ${pct(pbase)} (calibrated on held-out days; a single run can still land in the tail).`;
  if (alt) txt += ` The nearest cheaper alternative (${fmt(alt.s, 2)}°C for ${alt.dur} h from ${hh(alt.h0)}, ${alt.extra >= 0 ? '+' : ''}${fmt(alt.extra, 1)} kWh) is not safe: its bound is ${fmt(alt.upper, 2)}°C.`;
  return txt;
}

// ---------- charts
function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

function drawProfile() {
  const svg = $('twChart'); clear(svg);
  const W = 760, H = 290, L = 46, R = 16, T = 18, B = 34;
  const cur = current(); const base = table(state.scn).baseline.hot_day_profile;
  const vals = [...base, ...(cur ? cur.profile : []), state.limit];
  const lo = Math.floor(Math.min(...vals) - 0.5), hi = Math.ceil(Math.max(...vals) + 0.5);
  const x = h => L + (h / 23) * (W - L - R), y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  for (let v = lo; v <= hi; v++) { svgEl('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'tw-gl' }, svg); const t = svgEl('text', { x: L - 8, y: y(v) + 4, class: 'tw-tick', 'text-anchor': 'end' }, svg); t.textContent = `${v}°`; }
  for (let h = 0; h <= 23; h += 3) { const t = svgEl('text', { x: x(h), y: H - 10, class: 'tw-tick', 'text-anchor': 'middle' }, svg); t.textContent = hh(h); }
  if (cur) svgEl('rect', { x: x(cur.h0), width: Math.max(x(Math.min(cur.h0 + cur.dur, 23)) - x(cur.h0), 2), y: T, height: H - T - B, class: 'tw-window' }, svg);
  svgEl('line', { x1: L, x2: W - R, y1: y(state.limit), y2: y(state.limit), class: 'tw-limit' }, svg);
  if (playback.hour !== null) {
    svgEl('line', { x1: x(playback.hour), x2: x(playback.hour), y1: T, y2: H - B, class: 'tw-cursor' }, svg);
    const i = Math.min(23, Math.floor(playback.hour)), v = cur ? cur.profile[i] : base[i];
    svgEl('circle', { cx: x(playback.hour), cy: y(v), r: 6, class: 'tw-cursor-dot' }, svg);
    const ct = svgEl('text', { x: Math.min(x(playback.hour) + 8, W - 90), y: T + 12, class: 'tw-limit-label' }, svg); ct.textContent = `${hh(i)} · ${fmt(v, 2)}°C`;
  }
  const lt = svgEl('text', { x: W - R - 4, y: y(state.limit) - 6, class: 'tw-limit-label', 'text-anchor': 'end' }, svg); lt.textContent = `limit ${fmt(state.limit)}°C`;
  const path = pts => pts.map((v, h) => `${h ? 'L' : 'M'}${x(h).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  svgEl('path', { d: path(base), class: 'tw-line-base' }, svg);
  if (cur) {
    svgEl('path', { d: path(cur.profile), class: 'tw-line-sel' }, svg);
    const ph = cur.profile.indexOf(Math.max(...cur.profile));
    svgEl('circle', { cx: x(ph), cy: y(cur.profile[ph]), r: 5, class: 'tw-dot' }, svg);
  }
}

function drawPareto(res) {
  const svg = $('twPareto'); clear(svg);
  const W = 520, H = 290, L = 46, R = 14, T = 16, B = 38;
  const acts = table(state.scn).actions;
  const xs = acts.map(a => a[5]), ys = acts.map(a => a[4]);
  const xlo = Math.min(0, ...xs), xhi = Math.max(...xs); const ylo = Math.floor(Math.min(...ys, state.limit) - 0.3), yhi = Math.ceil(Math.max(...ys) + 0.2);
  const x = v => L + ((v - xlo) / (xhi - xlo || 1)) * (W - L - R), y = v => T + (1 - (v - ylo) / (yhi - ylo)) * (H - T - B);
  for (let v = ylo; v <= yhi; v++) { svgEl('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'tw-gl' }, svg); const t = svgEl('text', { x: L - 8, y: y(v) + 4, class: 'tw-tick', 'text-anchor': 'end' }, svg); t.textContent = `${v}°`; }
  const xt = svgEl('text', { x: (L + W - R) / 2, y: H - 6, class: 'tw-tick', 'text-anchor': 'middle' }, svg); xt.textContent = 'extra cooling + fan electricity vs 26°C hold (kWh)';
  svgEl('line', { x1: L, x2: W - R, y1: y(state.limit), y2: y(state.limit), class: 'tw-limit' }, svg);
  acts.forEach(a => { svgEl('circle', { cx: x(a[5]), cy: y(a[4]), r: 2.2, class: a[4] <= state.limit ? 'tw-pt-safe' : 'tw-pt-unsafe' }, svg); });
  const cur = current(); if (cur) svgEl('circle', { cx: x(cur.extra), cy: y(cur.upper), r: 6, class: 'tw-pt-cur' }, svg);
  if (res.decision === 'act') svgEl('circle', { cx: x(res.best.extra), cy: y(res.best.upper), r: 8, class: 'tw-pt-best' }, svg);
}

function renderLevers() {
  const cur = current(), box = $('twLeverRows'); if (!cur) { box.innerHTML = '<p class="tw-note">Pick an action on the grid to compare levers.</p>'; return; }
  const get = (s, h0, dur) => { const i = lookup(state.scn).get(keyOf(s, h0, dur)); return i === undefined ? null : table(state.scn).actions[i]; };
  const base = pExceed(cur.peak, state.limit);
  const tries = [['Setpoint 0.5°C lower', get(cur.s - 0.5, cur.h0, cur.dur)], ['Run 2 hours longer', get(cur.s, cur.h0, cur.dur + 2)], ['Start 2 hours earlier', get(cur.s, cur.h0 - 2, cur.dur)]];
  box.innerHTML = tries.map(([label, a]) => {
    if (!a) return `<div class="lv"><span>${label}</span><em>not in the tested grid</em></div>`;
    const dp = a[3] - cur.peak, dk = a[5] - cur.extra, pp = pExceed(a[3], state.limit);
    const verdict = Math.abs(dp) < 0.1 ? 'negligible' : dp < 0 ? 'helps' : 'hurts';
    return `<div class="lv lv-${verdict}"><span>${label}</span><b>${dp >= 0 ? '+' : ''}${fmt(dp, 2)}°C peak</b><b>${dk >= 0 ? '+' : ''}${fmt(dk, 1)} kWh</b><b>${base == null ? '' : `${pct(base)} → ${pct(pp)} fail`}</b><i>${verdict}</i></div>`;
  }).join('');
}

function renderReadout() {
  renderLevers();
  const cur = current(); const b = table(state.scn).baseline;
  const safe = cur && cur.upper <= state.limit;
  $('twPeak').textContent = cur ? `${fmt(cur.peak, 2)}°C` : '—';
  $('twUpper').textContent = cur ? `${fmt(cur.upper, 2)}°C` : '—';
  $('twExtra').textContent = cur ? `${cur.extra >= 0 ? '+' : ''}${fmt(cur.extra, 1)} kWh` : '—';
  const pc = cur ? pExceed(cur.peak, state.limit) : null, pb = pExceed(b.peak_pred, state.limit);
  $('twProb').textContent = pc == null ? '—' : pct(pc);
  $('twProbSub').textContent = pc == null ? '' : `vs ${pct(pb)} holding 26°C`;
  const badge = $('twSafe'); badge.textContent = cur ? (safe ? 'SAFE AT THIS LIMIT' : 'NOT SAFE AT THIS LIMIT') : 'OUTSIDE TESTED GRID'; badge.className = `badge ${cur && safe ? '' : 'tw-bad'}`;
  $('twBase').textContent = `Holding 26°C: predicted peak ${fmt(b.peak_pred, 2)}°C, safe bound ${fmt(b.peak_upper, 2)}°C.`;
  $('twWindowText').textContent = `${fmt(state.sp, 2)}°C from ${hh(state.h0)} for ${state.dur} h`;
}

function render() {
  $('twSpV').textContent = `${fmt(state.sp, 2)}°C`; $('twH0V').textContent = hh(state.h0); $('twDurV').textContent = `${state.dur} h`; $('twLimV').textContent = `${fmt(state.limit)}°C`;
  const res = search(state.scn, state.limit);
  renderReadout(); drawProfile(); drawPareto(res);
  $('twExplain').textContent = explanation(res);
  $('twDecision').textContent = res.decision === 'act' ? `${fmt(res.best.s, 2)}°C · ${res.best.dur} h from ${hh(res.best.h0)}` : res.decision === 'abstain' ? 'Abstain' : 'No action needed';
  document.querySelectorAll('[data-scn]').forEach(b => b.classList.toggle('active', b.dataset.scn === state.scn));
  return res;
}

function bind() {
  const link = (id, key, cast) => $(id).addEventListener('input', e => { state[key] = cast(e.target.value); render(); });
  link('twSp', 'sp', Number); link('twH0', 'h0', Number); link('twDur', 'dur', Number); link('twLimit', 'limit', Number);
  document.querySelectorAll('[data-scn]').forEach(b => b.addEventListener('click', () => { state.scn = b.dataset.scn; render(); }));
  $('twPlay').addEventListener('click', () => {
    cancelAnimationFrame(playback.raf); const t0 = performance.now(), dur = 7000;
    const frame = now => { const p = (now - t0) / dur; if (p >= 1) { playback.hour = null; render(); return; } playback.hour = p * 23; drawProfile(); playback.raf = requestAnimationFrame(frame); };
    playback.raf = requestAnimationFrame(frame);
  });
  $('twFind').addEventListener('click', () => {
    const r = search(state.scn, state.limit);
    if (r.decision === 'act') { state.sp = r.best.s; state.h0 = r.best.h0; state.dur = r.best.dur; $('twSp').value = state.sp; $('twH0').value = state.h0; $('twDur').value = state.dur; }
    render();
    $('twExplainBox').classList.add('flash'); setTimeout(() => $('twExplainBox').classList.remove('flash'), 700);
  });
}

// ---------- causal graph
const NODES = {
  Tset: { x: 90, y: 52, c: 'exo', label: 'Setpoint' }, evSet: { x: 90, y: 112, c: 'exo', label: 'Setpoint change' },
  Tout: { x: 90, y: 172, c: 'exo', label: 'Outdoor temp' }, sol: { x: 90, y: 232, c: 'exo', label: 'Solar' }, gain: { x: 90, y: 292, c: 'exo', label: 'Internal gains' },
  T: { x: 410, y: 172, c: 'room', label: 'Room temp' }, Ec: { x: 690, y: 92, c: 'plant', label: 'Cooling energy' }, Ef: { x: 690, y: 252, c: 'plant', label: 'Fan energy' }
};
let graphVersion = 1;
function edgeKey(e) { return `${e.src}|${e.dst}|${e.lag}`; }
function stable(v) { return (model.graph_versions[`version_${v}`].edges || []).filter(e => e.stability >= 0.6 && e.src !== e.dst); }

function drawGraph() {
  const svg = $('twGraph'); clear(svg);
  const defs = svgEl('defs', {}, svg);
  ['kept', 'removed', 'added'].forEach(k => { const m = svgEl('marker', { id: `ah-${k}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs); svgEl('path', { d: 'M0,0 L10,5 L0,10 z', class: `tw-arrow-${k}` }, m); });
  const v1 = stable(1), v2 = stable(2);
  const k1 = new Set(v1.map(edgeKey)), k2 = new Set(v2.map(edgeKey));
  let edges;
  if (graphVersion === 1) edges = v1.map(e => ({ ...e, st: 'kept' }));
  else {
    edges = v2.map(e => ({ ...e, st: k1.has(edgeKey(e)) ? 'kept' : 'added' }));
    v1.forEach(e => { if (!k2.has(edgeKey(e))) edges.push({ ...e, st: 'removed' }); });
  }
  edges.forEach(e => {
    const a = NODES[e.src], b = NODES[e.dst]; if (!a || !b) return;
    const dx = b.x - a.x, dy = b.y - a.y; const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + (e.lag ? 18 : -18) * (e.src < e.dst ? 1 : -1);
    const sx = a.x + Math.sign(dx || 1) * 64, ex = b.x - Math.sign(dx || 1) * 68;
    const p = svgEl('path', { d: `M${sx},${a.y} Q${mx},${my} ${ex},${b.y}`, class: `tw-edge tw-edge-${e.st}`, 'stroke-width': (1 + Math.abs(e.strength) * 7).toFixed(1), opacity: (0.25 + 0.75 * e.stability).toFixed(2), 'marker-end': `url(#ah-${e.st})` }, svg);
    const tt = svgEl('title', {}, p); tt.textContent = `${NODES[e.src].label} → ${NODES[e.dst].label} · lag ${e.lag * 5} min · strength ${fmt(e.strength, 2)} · stability ${Math.round(e.stability * 100)}% · ${e.st}`;
  });
  Object.entries(NODES).forEach(([k, n]) => {
    const g = svgEl('g', { class: `tw-node tw-node-${n.c}` }, svg);
    svgEl('rect', { x: n.x - 62, y: n.y - 18, width: 124, height: 36, rx: 10 }, g);
    const t = svgEl('text', { x: n.x, y: n.y + 4, 'text-anchor': 'middle' }, g); t.textContent = n.label;
  });
  const g = model.results.graph;
  $('twGraphCaption').textContent = graphVersion === 1
    ? `Version 1 · healthy plant · ${v1.length} stable edges (stability ≥ 60% over ${g.bootstrap_resamples} episode-bootstrap resamples). Line weight = effect strength, opacity = stability.`
    : `Version 2 · after the fan is forced to 40% · ${edges.filter(e => e.st === 'removed').length} stable edge(s) removed (red, dotted), ${edges.filter(e => e.st === 'added').length} added (green). The fan no longer follows the room, so its causal edges disappear.`;
  document.querySelectorAll('[data-gv]').forEach(b => b.classList.toggle('active', Number(b.dataset.gv) === graphVersion));
}

// ---------- correlation vs causation
function drawConfound() {
  const r = model.results.closed_loop_confound, bl = model.results.baselines_effect_of_lowering_setpoint;
  $('cfIv').textContent = `${fmt(r.iv_estimate, 2)}`; $('cfIvCi').textContent = `95% CI ${fmt(r.iv_ci95[0], 2)} to ${fmt(r.iv_ci95[1], 2)}`;
  $('cfOls').textContent = `${fmt(r.ols_estimate, 2)}`; $('cfOlsCi').textContent = `95% CI ${fmt(r.ols_ci95[0], 2)} to ${fmt(r.ols_ci95[1], 2)}`;
  $('cfRatio').textContent = `${fmt(r.iv_estimate / r.ols_estimate, 1)}×`;
  $('cfCorr').textContent = `${r.native_day_corr_cooling_kwh_vs_peak >= 0 ? '+' : ''}${fmt(r.native_day_corr_cooling_kwh_vs_peak, 2)}`;
  $('cfSignTwin').textContent = `${Math.round(bl.sign_accuracy.twin * 100)}%`; $('cfSignCorr').textContent = `${Math.round(bl.sign_accuracy.correlation_only * 100)}%`;
}

// ---------- court
function drawCourt() {
  const host = $('twCourtBody'); if (!host) return;
  if (!court) { $('twCourt').hidden = true; return; }
  $('twCourtMeta').textContent = 'Decisions frozen before any verification run (twin predictions sha256 eee6427430d9…). Each arm is a new BOPTEST run of an action the twin never saw; BOPTEST ignores the seed, so the weather matches training (see docs/errata.md).';
  const rows = []; let last = null;
  const lim = r => r.limit ?? 26;
  court.rows.forEach(r => {
    if (r.scenario !== last) { last = r.scenario; const g = document.createElement('tr'); g.className = 'group'; g.innerHTML = `<td colspan="8">${r.scenario}</td>`; rows.push(g); }
    const tr = document.createElement('tr'); if (/^Twin/.test(r.arm)) tr.className = 'twin';
    const pos = v => Math.max(0, Math.min(100, ((v - 24) / 4) * 100)).toFixed(1);
    const gauge = `<span class="gauge" title="measured peak ${fmt(r.measured_peak, 2)}°C vs limit ${fmt(lim(r), 1)}°C"><i class="gauge-limit" style="left:${pos(lim(r))}%"></i><i class="gauge-dot ${r.verdict === 'safe' ? 'ok' : 'bad'}" style="left:${pos(r.measured_peak)}%"></i></span>`;
    tr.innerHTML = `<td>${r.arm}</td><td>${r.action}</td><td>${r.predicted_peak == null ? '—' : fmt(r.predicted_peak, 2) + '°C'}</td><td>${fmt(r.measured_peak, 2)}°C${gauge}</td><td>${Math.round(r.minutes_above_limit)}</td><td>${r.extra_kwh >= 0 ? '+' : ''}${fmt(r.extra_kwh, 1)} kWh</td><td class="verdict"><span class="${r.verdict === 'safe' ? 'v-safe' : 'v-viol'}">${r.verdict === 'safe' ? '✓ safe' : '✗ violates'}</span></td>`;
    rows.push(tr);
  });
  host.replaceChildren(...rows);
}

// ---------- boot
const scnAvail = Object.keys(model.scenarios);
document.querySelectorAll('[data-scn]').forEach(b => { b.hidden = !scnAvail.includes(b.dataset.scn); });
document.querySelectorAll('[data-gv]').forEach(b => b.addEventListener('click', () => { graphVersion = Number(b.dataset.gv); drawGraph(); }));
const v21 = await fetch('evidence/v2/twin_v21_calibration.json').then(r => (r.ok ? r.json() : null)).catch(() => null);
const SHIPPED_MARGIN = model.margin_C;                        // v2.0, as frozen for court 1
const V21_MARGIN = v21 ? v21.margin_group_conditional.summary.final_group_margin_C : SHIPPED_MARGIN;
const V21_K = v21 ? v21.cost_scale.k_fitted_on_windows_0_3 : 1;
for (const t of Object.values(model.scenarios)) for (const a of t.actions) a[6] = a[5];   // keep the unscaled electricity prediction
function applyMargin(m, k) {
  for (const t of Object.values(model.scenarios)) {
    t.baseline.peak_upper = Math.round((t.baseline.peak_pred + m) * 1000) / 1000;
    for (const a of t.actions) { a[4] = Math.round((a[3] + m) * 1000) / 1000; a[5] = Math.round(a[6] * k * 100) / 100; }
  }
  model.margin_C = m; $('twMargin').textContent = `${fmt(m, 2)}°C`;
}
$('twMarginSel').addEventListener('change', e => { applyMargin(e.target.value === 'v21' ? V21_MARGIN : SHIPPED_MARGIN, e.target.value === 'v21' ? V21_K : 1); indexCache.__reset && indexCache.__reset(); render(); });
applyMargin(V21_MARGIN, V21_K); $('twMarginSel').value = 'v21';
$('twMargin').textContent = `${fmt(model.margin_C, 2)}°C`;
bind(); render(); drawGraph(); drawConfound(); drawCourt();
document.body.classList.remove('loading');
export { model };
