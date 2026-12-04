// Detail drawer: metadata, real trace chart (gzip decoded in the browser), SHA-256 re-verification.
import { idx, byId, on, emit, state, GROUP_LABEL, $ } from './evidence-core.js';
const NS = 'http://www.w3.org/2000/svg';
const cache = new Map();
const fmt = (v, d = 2) => Number(v).toFixed(d);
async function bytesOf(it) {
  if (!cache.has(it.id)) cache.set(it.id, fetch(idx.raw_base + it.path).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); }));
  return cache.get(it.id);
}
async function parseTrace(buf) {
  const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  const txt = await new Response(stream).text(); const lines = txt.trim().split('\n'); const cols = lines.shift().split(',');
  const ix = n => cols.indexOf(n); const c = { t: ix('time'), room: ix('zon_reaTRooAir_y'), out: ix('zon_weaSta_reaWeaTDryBul_y'), sp: ix('cmd_setpoint_c'), pc: ix('fcu_reaPCoo_y'), pf: ix('fcu_reaPFan_y') };
  const T = [], R = [], O = [], S = []; let kwh = 0;
  for (const l of lines) { const p = l.split(','); T.push(+p[c.t]); R.push(+p[c.room] - 273.15); O.push(+p[c.out] - 273.15); S.push(+p[c.sp]); kwh += (+p[c.pc] + +p[c.pf]) * 300 / 3.6e6; }
  return { T, R, O, S, kwh };
}
export function drawTrace(host, d, limit = 26) {
  const W = 760, H = 270, L = 44, Rr = 12, Tp = 14, B = 30; const t0 = d.T[0]; const days = (d.T.at(-1) - t0) / 86400;
  const lo = Math.floor(Math.min(...d.R, ...d.S) - .5), hi = Math.ceil(Math.max(...d.R, ...d.S, limit) + .5);
  const x = t => L + ((t - t0) / 86400 / days) * (W - L - Rr), y = v => Tp + (1 - (v - lo) / (hi - lo)) * (H - Tp - B);
  const step = Math.max(1, Math.floor(d.T.length / 700));
  const path = a => a.filter((_, i) => i % step === 0).map((v, i) => `${i ? 'L' : 'M'}${x(d.T[i * step]).toFixed(1)},${y(v).toFixed(1)}`).join('');
  let g = ''; for (let v = lo; v <= hi; v += 2) g += `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" class="tw-gl"/><text x="${L - 6}" y="${y(v) + 4}" class="tw-tick" text-anchor="end">${v}°</text>`;
  for (let k = 0; k <= Math.floor(days); k += 2) g += `<text x="${x(t0 + k * 86400)}" y="${H - 8}" class="tw-tick" text-anchor="middle">day ${k}</text>`;
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Room temperature trace">${g}<line x1="${L}" x2="${W - Rr}" y1="${y(limit)}" y2="${y(limit)}" class="tw-limit"/><path d="${path(d.O)}" class="ev-line-out"/><path d="${path(d.S)}" class="ev-line-sp"/><path d="${path(d.R)}" class="ev-line-room"/><line class="ev-cross" y1="${Tp}" y2="${H - B}" x1="-9" x2="-9"/></svg><div class="ev-readout"></div>`;
  const svg = host.querySelector('svg'), cross = svg.querySelector('.ev-cross'), ro = host.querySelector('.ev-readout');
  svg.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W; const i = Math.max(0, Math.min(d.T.length - 1, Math.round(((px - L) / (W - L - Rr)) * (d.T.length - 1))));
    cross.setAttribute('x1', x(d.T[i])); cross.setAttribute('x2', x(d.T[i]));
    const hr = ((d.T[i] % 86400) / 3600), dd = Math.floor((d.T[i] - t0) / 86400);
    ro.textContent = `day ${dd} ${String(Math.floor(hr)).padStart(2, '0')}:${String(Math.round((hr % 1) * 60)).padStart(2, '0')} · room ${fmt(d.R[i])}° · setpoint ${fmt(d.S[i])}° · outdoor ${fmt(d.O[i], 1)}°`;
  });
}
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
function drawer(it) {
  const w = it.window ? `${it.window.setpoint_c} °C from ${String(it.window.start_h).padStart(2, '0')}:00 for ${it.window.hours} h` : null;
  const rows = [['Kind', GROUP_LABEL[it.group]], ['Scenario', it.scenario], ['BOPTEST seed (does not change the weather)', it.seed], ['Rows', it.rows && it.rows.toLocaleString()], ['Window action', w], ['Fan fault', it.fan_fault_day != null ? `forced to 40% from day ${it.fan_fault_day}` : null], ['Size', `${(it.bytes / 1024).toFixed(0)} KB`], ['Path', it.path], ['Manifest SHA-256', it.manifest_sha256 || it.sha256]].filter(r => r[1] != null && r[1] !== '');
  const res = it.result ? `<div class="ev-tstats"><div><b class="${it.result.verdict === 'safe' ? 'v-safe' : 'v-viol'}">${it.result.verdict}</b><span>verdict at ${it.result.limit_c} °C</span></div><div><b>${fmt(it.result.measured_peak_c)}°C</b><span>measured peak</span></div><div><b>${it.result.extra_kwh >= 0 ? '+' : ''}${fmt(it.result.extra_kwh, 1)}</b><span>extra kWh vs hold 26 °C</span></div></div>` : '';
  $('evDrawerBody').innerHTML = `<button class="ev-close" aria-label="Close" id="evClose">✕</button><span class="sticker">${GROUP_LABEL[it.group]}</span><h2>${it.title}</h2><p style="color:var(--ink-soft)">${it.note || ''}</p>${res}<dl class="ev-kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
  <div class="ev-actions"><button class="btn" id="evVerify" type="button">Verify SHA-256 in my browser</button><a class="btn ghost" href="${idx.blob_base + it.path}" target="_blank" rel="noopener">Open on GitHub</a><a class="btn ghost" href="${idx.raw_base + it.path}" download>Download</a></div>
  <div id="evVerifyOut"></div><div id="evBody"></div>`;
  $('evClose').addEventListener('click', close);
  $('evVerify').addEventListener('click', async () => {
    const out = $('evVerifyOut'); out.innerHTML = '<div class="ev-verify">Fetching the file from GitHub and hashing it here…</div>';
    try {
      const buf = await bytesOf(it); const got = hex(await crypto.subtle.digest('SHA-256', buf)); const ok = got === (it.manifest_sha256 || it.sha256);
      out.innerHTML = `<div class="ev-verify ${ok ? 'ok' : 'bad'}"><b>${ok ? '✓ Match' : '✗ Mismatch'}</b><br>computed in your browser: ${got}<br>expected from manifest: ${it.manifest_sha256 || it.sha256}<br>${(buf.byteLength / 1024).toFixed(0)} KB hashed locally with crypto.subtle</div>`;
    } catch (err) { out.innerHTML = `<div class="ev-verify bad">Could not fetch the file: ${err.message}</div>`; }
  });
  const body = $('evBody');
  if (it.path.endsWith('.gz')) {
    body.innerHTML = '<div class="ev-trace"><div class="loading">Decoding the 5-minute trace…</div></div><p style="font-size:.8rem;color:var(--ink-soft)">Brown: room temperature · dashed blue: commanded setpoint · green: outdoor temperature · yellow: limit. Hover to read values.</p>';
    bytesOf(it).then(parseTrace).then(d => {
      const host = body.querySelector('.ev-trace'); drawTrace(host, d, it.result ? it.result.limit_c : 26);
      const above = d.R.filter(v => v > (it.result ? it.result.limit_c : 26)).length * 5 / 60;
      host.insertAdjacentHTML('afterend', `<div class="ev-tstats"><div><b>${fmt(Math.max(...d.R))}°C</b><span>peak room temperature</span></div><div><b>${fmt(above, 1)} h</b><span>above ${it.result ? it.result.limit_c : 26} °C (all 14 days)</span></div><div><b>${fmt(d.kwh, 1)} kWh</b><span>cooling + fan electricity</span></div></div>`);
    }).catch(err => { body.innerHTML = `<div class="ev-verify bad">Could not load the trace: ${err.message}</div>`; });
  } else {
    body.innerHTML = '<pre class="ev-json">Loading…</pre>';
    bytesOf(it).then(b => { const s = new TextDecoder().decode(b); let t; try { t = JSON.stringify(JSON.parse(s), null, 1); } catch { t = s; } body.querySelector('pre').textContent = t.length > 40000 ? t.slice(0, 40000) + '\n… (truncated; open the file for the rest)' : t; }).catch(err => { body.innerHTML = `<div class="ev-verify bad">${err.message}</div>`; });
  }
}
let lastFocus = null;
function open(id) { const it = byId[id]; if (!it) return; lastFocus = document.activeElement; state.open = id; drawer(it); $('evDrawer').classList.add('on'); $('evScrim').classList.add('on'); $('evDrawer').setAttribute('aria-hidden', 'false'); history.replaceState(null, '', '#' + encodeURIComponent(id)); $('evClose').focus(); }
function close() { $('evDrawer').classList.remove('on'); $('evScrim').classList.remove('on'); $('evDrawer').setAttribute('aria-hidden', 'true'); history.replaceState(null, '', location.pathname); lastFocus && lastFocus.focus(); }
on('open', open); $('evScrim').addEventListener('click', close);
addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
if (location.hash.length > 1) open(decodeURIComponent(location.hash.slice(1)));
export { parseTrace, bytesOf, close };
