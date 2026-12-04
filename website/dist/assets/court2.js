// Court 2: pre-registered re-test of twin v2.1 (notebook 18), beside the v2.0 pick and the blunt fix on the same weather.
const r = await fetch('evidence/v2/court2_results.json').then(x => x.json()); const dec = await fetch('evidence/v2/court2_decisions.json').then(x => x.json());
const NAME = { peak: 'Peak day, 26 °C limit', typical: 'Typical day, 26 °C limit', peak_tight: 'Peak day, 25 °C limit', peak_fault: 'Peak day + fan fault' };
const f = (v, n = 2) => Number(v).toFixed(n), sgn = v => (v >= 0 ? '+' : '') + f(v, 1), by = {};
r.arms.forEach(a => { by[a.scenario + '|' + a.arm] = a; });
const cell = (a, label, sub) => a ? `<div class="row"><div><span class="tag">${label}</span><small>${sub}</small></div><b class="${a.verdict === 'safe' ? 'v-safe' : 'v-viol'}">${f(a.peak)}°C</b></div>` : '';
const act = d => d.decision === 'act' ? `${d.best.setpoint_C} °C, ${d.best.duration_h} h from ${String(d.best.start_hour).padStart(2, '0')}:00` : d.decision;
document.getElementById('c2Grid').innerHTML = Object.keys(NAME).map(k => {
  const d = dec.decisions[k], lim = d.limit;
  if (k === 'peak_fault') return `<div class="ph" data-reveal><span class="tag">pre-registered</span><h3>${NAME[k]}</h3><div class="row"><div><span class="tag">v2.1 decision</span><small>abstain: no tested action is safe under the fault</small></div><b class="v-safe">abstain</b></div>${cell(by[k + '|twin_v21_most_protective'], 'Best tried', '22 °C all day')}${cell(by[k + '|blunt_hold25'], 'Blunt 25 °C', 'all day')}<div class="row"><div><span class="tag">Result</span><small>abstention confirmed: every action tried violated the limit</small></div><b>confirmed</b></div></div>`;
  const t = by[k + '|twin_v21'], x = d.twin_v21.best;
  return `<div class="ph" data-reveal><span class="tag">pre-registered</span><h3>${NAME[k]}</h3>${cell(t, 'v2.1 pick', act(d.twin_v21))}${cell(by[k + '|twin_v20'], 'v2.0 pick', act(d.twin_v20))}${cell(by[k + '|twin_v21_milder'], 'Nearest cheaper', 'v2.1 called it unsafe')}${cell(by[k + '|blunt_hold25'], 'Blunt 25 °C', 'all day')}
  <div class="row"><div><span class="tag">v2.1 electricity</span><small>predicted ${f(x.scaled_extra_kwh, 1)} kWh (scaled), unscaled ${f(x.predicted_extra_kwh, 1)}</small></div><b>${sgn(t.extra_kwh)} kWh</b></div></div>`;
}).join('');
const s = r.summary;
document.getElementById('c2Note').textContent = `v2.1 acted ${s.v21_acted} times and was safe ${s.v21_acted_and_safe}; the v2.0 pick was safe ${s.v20_acted_and_safe} of ${s.v20_acted}. Abstention confirmed ${s.abstentions_confirmed} of ${s.abstentions}. "Nearest cheaper" confirmed unsafe ${s.v21_milder_confirmed_unsafe} of ${s.v21_milder_calls}. Safety costs electricity: the v2.1 pick uses more than v2.0 in every case, and the blunt 25 °C fix is cheaper than v2.1 on the peak day (+8.5 vs +13.0 kWh) and safe there. Cost scale: predicted 10.5 / 7.4 / 22.9 kWh against 13.0 / 8.6 / 28.4 measured (unscaled 22.8 / 16.1 / 49.6).`;
window.motionScan && window.motionScan(document.getElementById('court2'));
