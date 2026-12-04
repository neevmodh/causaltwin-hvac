// Post-hoc wider-margin results (notebook 16), shown beside the court's measured result for the shipped pick.
const d = await fetch('evidence/v2/posthoc_results.json').then(r => r.json());
const m = await fetch('evidence/v2/margin_recalibration.json').then(r => r.json());
const NAME = { peak: 'Peak day, 26 °C limit', typical: 'Typical day, 26 °C limit', peak_tight: 'Peak day, 25 °C limit' };
const act = Object.fromEntries(m.recommendations_predicted_not_executed.map(r => [r.case, r]));
const f = (v, n = 2) => Number(v).toFixed(n), sgn = v => (v >= 0 ? '+' : '') + f(v, 1);
document.getElementById('phGrid').innerHTML = d.results.map(r => `<div class="ph" data-reveal><span class="tag">post-hoc</span><h3>${NAME[r.case]}</h3>
<div class="row"><div><span class="tag">Shipped pick, pre-registered</span><small>${act[r.case].shipped_margin_decision}</small></div><b class="${r.shipped_verdict === 'safe' ? 'v-safe' : 'v-viol'}">${f(r.shipped_pick_peak_C)}°C</b></div>
<div class="row"><div><span class="tag">Wider-margin pick</span><small>${act[r.case].margin_for_90pct_decision}</small></div><b class="${r.wider_verdict === 'safe' ? 'v-safe' : 'v-viol'}">${f(r.wider_pick_peak_C)}°C</b></div>
<div class="row"><div><span class="tag">Extra electricity</span><small>measured vs the 26 °C hold</small></div><b>${sgn(r.shipped_pick_extra_kwh)} → ${sgn(r.wider_pick_extra_kwh)} kWh</b></div></div>`).join('');
document.getElementById('phNote').textContent = `Margin used: ${f(d.margin_used_C, 3)} °C. All three wider picks stayed under their limits. The price is more electricity (the typical-day pick costs the same +6.8 kWh as the blunt all-day fix, so the saving over the blunt fix is gone there). Single weather seed per case.`;
window.motionScan && window.motionScan(document.getElementById('posthoc'));
