// Builds dist/evidence/v2/evidence_index.json: every evidence file with its SHA-256 (re-computed here and compared with the manifest),
// plus the git timeline that proves the court protocol was committed before the verification results.
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const v2 = resolve(root, 'evidence/boptest/v2');
const out = resolve(import.meta.dirname, '../dist/evidence/v2');
mkdirSync(out, { recursive: true });
const json = p => JSON.parse(readFileSync(p, 'utf8'));
const sha = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const REPO = 'neevmodh/causaltwin-hvac';

const groupOf = id => id.endsWith('__widermargin') ? 'posthoc' : id.startsWith('wx') ? 'weather' : id.startsWith('probe_') ? 'probe' : id.startsWith('win_') || id.startsWith('ext_') ? 'window' : id.startsWith('fault_') || id.startsWith('exc_fault') ? 'fault' : 'random';
const GROUP_TEXT = {
  random: 'Randomized setpoint schedule (training)', probe: 'Randomized probe schedule (training / calibration / test)',
  window: 'Daily-window action probe (training / calibration / test)', fault: 'Fan forced to 40% from day 3 (fault data)',
  weather: 'New-weather window (transfer test, notebooks 13 and 14)',
  court2: 'Court 2: pre-registered re-test of twin v2.1 (unseen actions, same weather)',
  posthoc: 'Post-hoc run: wider-margin pick, same seed as the court (not pre-registered)',
  court: 'Pre-registered court run (verification only)'
};
const items = [];
let mismatches = 0;
for (const name of ['run_manifest.json', 'run_manifest_windows.json', 'run_manifest_windows_ext.json', 'weather/run_manifest_weather.json']) {
  for (const e of json(resolve(v2, name)).episodes) {
    const file = resolve(root, e.file);
    const actual = sha(file); if (actual !== e.sha256) { mismatches++; console.error('HASH MISMATCH', e.file); }
    items.push({
      id: e.episode_id, group: groupOf(e.episode_id), title: e.episode_id, path: e.file, bytes: statSync(file).size, rows: e.rows, scenario: e.scenario, seed: e.seed,
      manifest_sha256: e.sha256, sha256: actual, window: e.window_setpoint_c ? { setpoint_c: e.window_setpoint_c, start_h: e.window_start_h, hours: e.window_hours } : null,
      fan_fault_day: e.fan_fault_day ?? null, note: GROUP_TEXT[groupOf(e.episode_id)]
    });
  }
}
const court = json(resolve(v2, 'court_results.json'));
for (const a of court.arms) {
  const rel = `evidence/boptest/v2/court/${a.scenario}__${a.arm}.csv.gz`, file = resolve(root, rel);
  const actual = sha(file); if (actual !== a.sha256) { mismatches++; console.error('HASH MISMATCH', rel); }
  items.push({
    id: `${a.scenario}__${a.arm}`, group: 'court', title: `${a.scenario} · ${a.arm}`, path: rel, bytes: statSync(file).size, rows: a.rows, scenario: a.scenario,
    seed: null, manifest_sha256: a.sha256, sha256: actual, window: null, fan_fault_day: null, note: GROUP_TEXT.court,
    result: { measured_peak_c: +a.peak.toFixed(3), minutes_above_limit: a.minutes_above_limit, extra_kwh: +a.extra_kwh.toFixed(2), limit_c: a.limit, verdict: a.verdict }
  });
}
const ph = json(resolve(v2, 'posthoc_results.json'));
for (const f of ph.files) {
  const file = resolve(root, f.file), actual = sha(file); if (actual !== f.sha256) { mismatches++; console.error('HASH MISMATCH', f.file); }
  const r = ph.results.find(x => f.episode_id.startsWith(x.case + '__'));
  items.push({ id: f.episode_id, group: 'posthoc', title: `${f.episode_id.replace('__widermargin', '')} · wider margin`, path: f.file, bytes: statSync(file).size, rows: f.rows, scenario: r.case, seed: null,
    manifest_sha256: f.sha256, sha256: actual, window: null, fan_fault_day: null, note: GROUP_TEXT.posthoc,
    result: { measured_peak_c: r.wider_pick_peak_C, minutes_above_limit: r.wider_pick_minutes_over, extra_kwh: r.wider_pick_extra_kwh, limit_c: r.limit_C, verdict: r.wider_verdict } });
}
const court2 = json(resolve(v2, 'court2_results.json'));
for (const a of court2.arms) {
  const rel = a.file, file = resolve(root, rel), actual = sha(file); if (actual !== a.sha256) { mismatches++; console.error('HASH MISMATCH', rel); }
  items.push({ id: `court2__${a.scenario}__${a.arm}`, group: 'court2', title: `court 2 · ${a.scenario} · ${a.arm}`, path: rel, bytes: statSync(file).size, rows: a.rows, scenario: a.scenario, seed: null,
    manifest_sha256: a.sha256, sha256: actual, window: null, fan_fault_day: null, note: GROUP_TEXT.court2,
    result: { measured_peak_c: +a.peak.toFixed(3), minutes_above_limit: a.minutes_above_limit, extra_kwh: +a.extra_kwh.toFixed(2), limit_c: a.limit, verdict: a.verdict } });
}
const FILES = [
  ['court_protocol.json', 'Court protocol', 'Limits, search space and the SHA-256 of the frozen predictions. Committed before any verification run.'],
  ['court_decisions.json', 'Frozen decisions', 'What the twin chose in each scenario before verification.'],
  ['court_results.json', 'Court results', 'Measured peaks, minutes above limit, energy and verdict for every arm.'],
  ['engine_results.json', 'Engine metrics', 'Closed-loop IV estimate, calibration, held-out arms, baselines, drift detection, re-learning.'],
  ['graph_versions_v2.json', 'Causal graph versions', 'PCMCI+ edges with strength and bootstrap stability for the healthy and the faulty plant.'],
  ['probability_calibration.json', 'Failure-probability calibration', 'Calibration residuals, held-out reliability tables and predicted failure-probability reduction for the court actions (notebook 11).'],
  ['twin_v21_calibration.json', 'Twin v2.1 calibration', 'Group-conditional margin, cost scale and the stuck-fan detector, each scored on data it never saw (notebook 17).'],
  ['knob2_results.json', 'Second knob and second fault probe', 'Supply-temperature and fan actions and a stuck supply-temperature fault, one run each, with the stuck-fan rule applied (notebook 19).'],
  ['court2_protocol.json', 'Court 2 protocol', 'Margin, rule, scenarios and the SHA-256 of the frozen v2.1 decisions. Committed before any court-2 run.'],
  ['court2_decisions.json', 'Court 2 frozen decisions', 'What twin v2.1 and v2.0 would each do in every scenario, frozen before the runs.'],
  ['court2_results.json', 'Court 2 results', 'Measured peaks, minutes above limit, energy and verdict for every court-2 arm (notebook 18).'],
  ['margin_recalibration.json', 'Margin recalibration', 'Margin needed for 90% coverage on held-out episodes and what it would change in the recommendations (notebook 15).'],
  ['posthoc_results.json', 'Post-hoc wider-margin runs', 'Wider-margin picks executed on the court seeds. Not pre-registered (notebook 16).'],
  ['weather_transfer_v2.json', 'Weather transfer test', 'Old vs refit twin on eight unseen summer windows: peak, energy, coverage and effect of lowering the setpoint (notebook 14).'],
  ['stream_replay.json', 'Streaming monitor replay', 'Day-by-day CUSUM, model in use and predicted vs measured peak for 23 streams (notebook 12).'],
  ['twin_predictions_frozen.json', 'Frozen predictions', 'The twin\'s full action table, hashed into the protocol.']
];
const files = FILES.map(([f, title, note]) => { const p = resolve(v2, f); return { id: f, group: 'result', title, path: `evidence/boptest/v2/${f}`, bytes: statSync(p).size, sha256: sha(p), note }; });

const log = file => execSync(`git log --format=%h%x09%aI%x09%s -- ${file}`, { cwd: root }).toString().trim().split('\n').filter(Boolean).map(l => { const [hash, date, subject] = l.split('\t'); return { hash, date, subject }; });
const first = file => log(file).at(-1);
const timeline = [
  ['Experiments collected', first('evidence/boptest/v2/run_manifest_windows_ext.json')],
  ['Engine run, frozen predictions written', first('evidence/boptest/v2/twin_predictions_frozen.json')],
  ['Court protocol and decisions committed', first('evidence/boptest/v2/court_protocol.json')],
  ['Verification results committed', first('evidence/boptest/v2/court_results.json')],
  ['Court 2 protocol committed (twin v2.1)', first('evidence/boptest/v2/court2_protocol.json')],
  ['Court 2 results committed', first('evidence/boptest/v2/court2_results.json')]
].filter(([, c]) => c).map(([label, c]) => ({ label, ...c, url: `https://github.com/${REPO}/commit/${c.hash}` }));
const protoAt = Date.parse(timeline.find(t => t.label.startsWith('Court protocol'))?.date), resultsAt = Date.parse(timeline.find(t => t.label.startsWith('Verification'))?.date);
const gapMin = Math.round((resultsAt - protoAt) / 60000);

writeFileSync(resolve(out, 'evidence_index.json'), JSON.stringify({
  repo: REPO, branch: 'main', raw_base: `https://raw.githubusercontent.com/${REPO}/main/`, blob_base: `https://github.com/${REPO}/blob/main/`,
  groups: GROUP_TEXT, counts: Object.fromEntries(Object.keys(GROUP_TEXT).map(g => [g, items.filter(i => i.group === g).length])),
  hash_mismatches: mismatches, protocol_before_results_minutes: gapMin, timeline, files, items
}, null, 1) + '\n');
console.log(`evidence index: ${items.length} traces, ${files.length} result files, ${mismatches} hash mismatches, protocol ${gapMin} min before results`);
if (mismatches) process.exit(1);
