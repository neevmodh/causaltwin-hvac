// Scroll story: five steps, one sticky stage. Numbers come from the committed twin model and court files.
const NS = 'http://www.w3.org/2000/svg';
const model = await fetch('twin_model.json').then(r => r.json());
const court = await fetch('evidence/v2/court.json').then(r => r.json());
const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
const peak = model.scenarios.peak;

// layer 1: the hot day
const s1 = document.getElementById('svgHot'); const prof = peak.baseline.hot_day_profile; const W = 520, H = 300, L = 40, B = 30, T = 16;
const x = h => L + h / 23 * (W - L - 12), y = v => T + (1 - (v - 22) / (28 - 22)) * (H - T - B);
for (let v = 22; v <= 28; v += 2) { el('line', { x1: L, x2: W - 12, y1: y(v), y2: y(v), class: 'tw-gl' }, s1); el('text', { x: L - 6, y: y(v) + 4, class: 'tw-tick', 'text-anchor': 'end' }, s1).textContent = v + '°'; }
el('line', { x1: L, x2: W - 12, y1: y(26), y2: y(26), class: 'tw-limit' }, s1);
el('path', { d: prof.map((v, h) => `${h ? 'L' : 'M'}${x(h)},${y(v)}`).join(' '), class: 'tw-line-sel' }, s1);
const pk = prof.indexOf(Math.max(...prof)); el('circle', { cx: x(pk), cy: y(prof[pk]), r: 6, class: 'tw-dot' }, s1);
el('text', { x: W - 14, y: y(26) - 8, class: 'tw-limit-label', 'text-anchor': 'end' }, s1).textContent = 'limit 26°C';

// layer 3: the action space
const s3 = document.getElementById('svgSpace'); const A = peak.actions; const xs = A.map(a => a[5]); const xlo = Math.min(...xs), xhi = Math.max(...xs);
const px = v => 40 + (v - xlo) / (xhi - xlo) * 460, py = v => 16 + (1 - (v - 24) / (28 - 24)) * 254;
el('line', { x1: 40, x2: 500, y1: py(26), y2: py(26), class: 'tw-limit' }, s3);
A.forEach((a, i) => { const c = el('circle', { cx: px(a[5]), cy: py(a[4]), r: 2.4, class: a[4] <= 26 ? 'tw-pt-safe' : 'tw-pt-unsafe' }, s3); c.style.animation = `pop .5s ${(i % 90) * 12}ms both`; });
let best = null; A.forEach(a => { if (a[4] <= 26 && (!best || a[5] < best[5])) best = a; });
if (best) { el('circle', { cx: px(best[5]), cy: py(best[4]), r: 9, class: 'tw-pt-best' }, s3); document.getElementById('bestTxt').textContent = `${best[0].toFixed(2)}°C for ${best[2]} h from ${String(best[1]).padStart(2, '0')}:00, +${best[5].toFixed(1)} kWh`; }

// layer 5: court verdicts
const cv = document.getElementById('courtList'); const twinRows = court.rows.filter(r => /^Twin: (minimum|most)/.test(r.arm));
cv.innerHTML = twinRows.map(r => `<div class="vrow"><span>${r.scenario}<br><small>${r.action}</small></span><b class="${r.verdict === 'safe' ? 'v-safe' : 'v-viol'}">${r.verdict === 'safe' ? '✓' : '✗'} ${r.measured_peak.toFixed(2)}°C</b></div>`).join('');

// scroll spy
const layers = [...document.querySelectorAll('.layer')], steps = [...document.querySelectorAll('.st')];
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const i = steps.indexOf(e.target); steps.forEach((s, j) => s.classList.toggle('active', i === j)); layers.forEach((l, j) => l.classList.toggle('on', i === j)); } }), { rootMargin: '-45% 0px -45% 0px' });
steps.forEach(s => io.observe(s));
steps[0].classList.add('active'); layers[0].classList.add('on');
