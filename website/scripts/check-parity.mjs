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
process.exit(bad ? 1 : 0);
