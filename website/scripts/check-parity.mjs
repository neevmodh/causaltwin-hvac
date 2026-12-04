// Parity check: the browser search (same objective as notebook 09/10) must reproduce the decisions frozen in court_decisions.json.
import { readFileSync } from 'node:fs';
const model = JSON.parse(readFileSync(new URL('../dist/twin_model.json', import.meta.url)));
const frozen = JSON.parse(readFileSync(new URL('../dist/evidence/v2/court_decisions.json', import.meta.url)));
const search = (table, limit) => {
  if (table.baseline.peak_upper <= limit) return { decision: 'none-needed' };
  let best = null;
  for (const a of table.actions) if (a[4] <= limit && (!best || a[5] < best[5] || (a[5] === best[5] && a[2] < best[2]))) best = a;
  return best ? { decision: 'act', best } : { decision: 'abstain' };
};
const cases = { peak: ['peak', 26], typical: ['typical', 26], peak_fault: ['peak_fault', 26], peak_tight: ['peak', 25] };
let bad = 0;
for (const [name, [scn, limit]] of Object.entries(cases)) {
  const want = frozen.decisions[name], got = search(model.scenarios[scn], limit);
  let ok = want.decision === got.decision;
  if (ok && got.decision === 'act') ok = want.best.setpoint_C === got.best[0] && want.best.start_hour === got.best[1] && want.best.duration_h === got.best[2];
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}: frozen=${want.decision}${want.best ? ` ${want.best.setpoint_C}C/${want.best.duration_h}h@${want.best.start_hour}` : ''} browser=${got.decision}${got.best ? ` ${got.best[0]}C/${got.best[2]}h@${got.best[1]}` : ''}`);
  if (!ok) bad++;
}
// failure probability: same empirical-CDF function as notebook 11, compared with the notebook's own court table
const calib = JSON.parse(readFileSync(new URL('../dist/evidence/v2/probability_calibration.json', import.meta.url), 'utf8'));
const pExceed = (peak, limit) => { const r = calib.residuals_sorted, x = limit - peak; let lo = 0, hi = r.length; while (lo < hi) { const m = (lo + hi) >> 1; r[m] <= x ? (lo = m + 1) : (hi = m); } return 1 - (lo + 1) / (r.length + 2); };
for (const row of calib.court_actions) {
  const got = Math.round(pExceed(row.predicted_peak_C, row.limit_C) * 1000) / 1000, ok = Math.abs(got - row.P_fail_action) < 0.0006;
  console.log(`${ok ? 'OK  ' : 'FAIL'} P(fail) ${row.scenario}/${row.arm}: notebook=${row.P_fail_action} browser=${got}`); if (!ok) bad++;
}
// lab margin switch: with the wide margin the browser must pick what notebook 15 derived
const mr = JSON.parse(readFileSync(new URL('../dist/evidence/v2/margin_recalibration.json', import.meta.url), 'utf8'));
const wide = mr.margin_needed_for_exactly_90pct_on_test.original_test;
for (const [name, [scn, limit]] of Object.entries(cases)) {
  const t = model.scenarios[scn]; let best = null;
  const baseOk = t.baseline.peak_pred + wide <= limit;
  if (!baseOk) for (const a of t.actions) if (a[3] + wide <= limit && (!best || a[5] < best[5] || (a[5] === best[5] && a[2] < best[2]))) best = a;
  const got = baseOk ? 'none-needed' : best ? `${best[0]} C / ${best[2]} h @ ${String(best[1]).padStart(2, '0')}:00, +${best[5]} kWh` : 'abstain';
  const want = mr.recommendations_predicted_not_executed.find(r => r.case === name).margin_for_90pct_decision, ok = got.replace(/(\d)\.0 /g, '$1 ').replace(/^(\d+) C/, '$1 C') === want.replace(/(\d)\.0 /g, '$1 ');
  console.log(`${ok ? 'OK  ' : 'FAIL'} wide margin ${name}: notebook15="${want}" browser="${got}"`); if (!ok) bad++;
}
process.exit(bad ? 1 : 0);
