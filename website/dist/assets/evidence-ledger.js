// Claim ledger: every headline number, read live from the committed result files, with a link that opens its source.
import { $, emit } from './evidence-core.js';
const [eng, court] = await Promise.all(['engine_results.json', 'court_results.json'].map(f => fetch('evidence/v2/' + f).then(r => r.json())));
const e = eng.results, s = court.summary, pct = v => `${Math.round(v * 100)}%`, f = (v, d = 2) => Number(v).toFixed(d);
const pc = await fetch('evidence/v2/probability_calibration.json').then(r => r.json());
const wt = await fetch('evidence/v2/weather_transfer_v2.json').then(r => r.json());
const CLAIMS = [
  ['Unseen weather: energy error / daily peak error (existing twin)', `${pct(wt.peak_energy_coverage.old.energy_rel_error)} / ${f(wt.peak_energy_coverage.old.daily_peak_mae_C)} °C`, 'weather_transfer_v2.json', 'peak_energy_coverage.old', 'weather_transfer_v2.json'],
  ['Unseen weather: energy-effect error, existing vs refit with new weather', `${f(wt.effect_of_lowering_setpoint.old.energy_effect_rmse_kwh, 1)} → ${f(wt.effect_of_lowering_setpoint.new.energy_effect_rmse_kwh, 1)} kWh`, 'weather_transfer_v2.json', 'effect_of_lowering_setpoint', 'weather_transfer_v2.json'],
  ['Failure probability, held-out calibration error (ECE)', f(pc.day_level_held_out.all_held_out.ece, 3), 'probability_calibration.json', 'day_level_held_out.all_held_out.ece', 'probability_calibration.json'],
  ['Failure probability, Brier skill vs base rate', f(pc.day_level_held_out.all_held_out.brier_skill), 'probability_calibration.json', 'day_level_held_out.all_held_out.brier_skill', 'probability_calibration.json'],
  ['Closed loop biases naive regression', `${f(e.closed_loop_confound.ols_estimate)} naive vs ${f(e.closed_loop_confound.iv_estimate)} IV`, 'engine_results.json', 'results.closed_loop_confound', 'engine_results.json'],
  ['Cooling energy correlates with peak on the native controller', `+${f(e.closed_loop_confound.native_day_corr_cooling_kwh_vs_peak)}`, 'engine_results.json', 'results.closed_loop_confound.native_day_corr_cooling_kwh_vs_peak', 'engine_results.json'],
  ['Conformal safety margin', `${f(e.calibration.peak_margin_C)} °C`, 'engine_results.json', 'results.calibration.peak_margin_C', 'engine_results.json'],
  ['Day coverage, window-action test (target 90%)', pct(e.calibration.window_action_test.day_coverage), 'engine_results.json', 'results.calibration.window_action_test.day_coverage', 'engine_results.json'],
  ['Held-out v1 arms: peak error / sign accuracy', `${f(e.legacy_arm_validation.peak_mae_C)} °C / ${pct(e.legacy_arm_validation.effect_peak_sign_accuracy)}`, 'engine_results.json', 'results.legacy_arm_validation', 'engine_results.json'],
  ['Effect sign accuracy: twin vs correlation-only', `${pct(e.baselines_effect_of_lowering_setpoint.sign_accuracy.twin)} vs ${pct(e.baselines_effect_of_lowering_setpoint.sign_accuracy.correlation_only)}`, 'engine_results.json', 'results.baselines_effect_of_lowering_setpoint.sign_accuracy', 'engine_results.json'],
  ['Fan fault detection and false alarms', `${e.drift_detection.fan_energy_signal.detected}/${e.drift_detection.fan_energy_signal.of} found, ${e.drift_detection.fan_energy_signal.false_alarms_on_healthy_episodes}/${e.drift_detection.fan_energy_signal.healthy_episodes_checked} false`, 'engine_results.json', 'results.drift_detection.fan_energy_signal', 'engine_results.json'],
  ['Court: acted / safe', `${s.twin_acted} / ${s.twin_acted_and_safe}`, 'court_results.json', 'summary', 'court_results.json'],
  ['Court: abstentions confirmed', `${s.abstentions_confirmed_by_measurement} / ${s.abstentions}`, 'court_results.json', 'summary.abstentions_confirmed_by_measurement', 'court_results.json'],
  ['Court: "nearest cheaper" calls confirmed unsafe', s.twin_milder_unsafe_confirmed, 'court_results.json', 'summary.twin_milder_unsafe_confirmed', 'court_results.json'],
  ['Court: correlation-only violations', s.correlation_only_violations, 'court_results.json', 'summary.correlation_only_violations', 'court_results.json']
];
$('evLedger').innerHTML = `<div class="ledger" data-reveal><p class="eyebrow">Claim ledger</p><h2>Every claim, its value, its source.</h2><p style="color:var(--ink-soft)">Values below are read from the committed JSON files when you open this page. Click a row to open its source.</p>
<table><thead><tr><th>Claim</th><th>Value</th><th>Source</th></tr></thead><tbody>${CLAIMS.map((c, i) => `<tr class="claim" data-i="${i}" tabindex="0"><td>${c[0]}</td><td class="val">${c[1]}</td><td><code>${c[2]} › ${c[3]}</code></td></tr>`).join('')}</tbody></table></div>`;
const open = tr => tr && emit('open', CLAIMS[tr.dataset.i][4]);
$('evLedger').addEventListener('click', ev => open(ev.target.closest('.claim')));
$('evLedger').addEventListener('keydown', ev => { if (ev.key === 'Enter') open(ev.target.closest('.claim')); });
window.motionScan && window.motionScan($('evLedger'));
