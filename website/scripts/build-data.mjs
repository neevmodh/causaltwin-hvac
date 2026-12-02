import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const dist = resolve(import.meta.dirname, '../dist');
const evidence = resolve(root, 'evidence/boptest');
mkdirSync(resolve(dist, 'evidence'), { recursive: true });
const json = path => JSON.parse(readFileSync(path, 'utf8'));

function series(path) {
  const rows = readFileSync(path, 'utf8').trim().split('\n');
  const columns = rows.shift().split(',');
  const pick = ['time', 'zon_reaTRooAir_y', 'zon_weaSta_reaWeaTDryBul_y', 'fcu_reaPCoo_y', 'fcu_reaPFan_y'].map(name => columns.indexOf(name));
  if (pick.some(i => i < 0)) throw new Error(`Missing column in ${path}`);
  return rows.filter((_, i) => i % 6 === 0).map(row => {
    const cells = row.split(',');
    const [time, roomK, outdoorK, coolingW, fanW] = pick.map(i => Number(cells[i]));
    return [time, +(roomK - 273.15).toFixed(3), +(outdoorK - 273.15).toFixed(3), +(coolingW + fanW).toFixed(2)];
  });
}

const peak = json(resolve(evidence, 'evaluation_result.json'));
const typical = json(resolve(evidence, 'typical_validation.json'));
const graphRows = readFileSync(resolve(evidence, 'causal_edges_versions.csv'), 'utf8').trim().split('\n').slice(1).map(line => {
  const [version, source, target, lagSteps, lagMinutes, mark, association, pValue, versionsSupported] = line.split(',');
  return { version: +version, source, target, lag: +lagMinutes, association: +association, support: +versionsSupported };
});
const graph = graphRows.filter(row => row.version === 2 && row.source !== row.target).sort((a, b) => b.support - a.support || Math.abs(b.association) - Math.abs(a.association)).slice(0, 16);

const cases = {
  peak: {
    label: 'Peak cooling day', scenario: 'peak_cool_day', seed: 2026,
    kind: 'Training and calibration case',
    rows: peak.arms.filter(row => row.setpoint_c !== null).map(row => ({
      setpoint: row.setpoint_c, measuredPeak: row.peak_room_c,
      measuredKwh: row.cooling_fan_electricity_kwh, minutesAbove: row.minutes_above_limit,
      extraKwh: row.extra_electricity_kwh_vs_reference
    })),
    series: Object.fromEntries([26,25,24,23].map(setpoint => [setpoint, series(resolve(evidence, setpoint === 26 ? 'reference_26C.csv' : `candidate_${setpoint}C.csv`))]))
  },
  typical: {
    label: 'Typical cooling day', scenario: 'typical_cool_day', seed: 2027,
    kind: 'Predeclared weather transfer',
    rows: typical.rows.map(row => ({
      setpoint: row.setpoint_c, measuredPeak: row.measured_peak_c,
      measuredKwh: row.measured_kwh, minutesAbove: row.measured_minutes_above_26c,
      extraKwh: row.measured_extra_kwh_vs_26c,
      predictedPeak: row.frozen_predicted_peak_c, predictedUpper: row.frozen_peak_upper_c,
      predictedKwh: row.frozen_predicted_kwh
    })),
    series: Object.fromEntries([26,25,24,23].map(setpoint => [setpoint, series(resolve(evidence, 'typical', setpoint === 26 ? 'reference_26C.csv' : `candidate_${setpoint}C.csv`))]))
  }
};

for (const name of ['prospective_protocol.json', 'prospective_decision.json', 'typical_validation.json', 'evaluation_result.json', 'run_manifest.json', 'forecast_metrics.json']) {
  copyFileSync(resolve(evidence, name), resolve(dist, 'evidence', name));
}
copyFileSync(resolve(evidence, 'typical/run_manifest.json'), resolve(dist, 'evidence/typical_run_manifest.json'));
copyFileSync(resolve(root, 'evidence/README.md'), resolve(dist, 'evidence/README.md'));
writeFileSync(resolve(dist, 'data.json'), JSON.stringify({ cases, graph, validation: typical }));
console.log(`Generated ${resolve(dist, 'data.json')} from measured BOPTEST evidence`);
