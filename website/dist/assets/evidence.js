// Evidence explorer: grid, search, filter, sort. Detail drawer, ledger, timeline and compare are separate modules.
export const idx = await fetch('evidence/v2/evidence_index.json').then(r => r.json());
export const state = { group: 'all', q: '', sort: 'id', selected: new Set(), open: null };
export const $ = id => document.getElementById(id);
export const GROUP_LABEL = { random: 'Random schedule', probe: 'Probe', window: 'Window action', fault: 'Fan fault', court: 'Court run', result: 'Result file' };
const items = [...idx.items, ...idx.files.map(f => ({ ...f, rows: null }))];
export const byId = Object.fromEntries(items.map(i => [i.id, i]));
const bus = new EventTarget(); export const on = (n, f) => bus.addEventListener(n, e => f(e.detail)); export const emit = (n, d) => bus.dispatchEvent(new CustomEvent(n, { detail: d }));

// headline stats
$('evStats').innerHTML = [
  [idx.items.length, 'hashed BOPTEST traces'], [idx.counts.court, 'fresh court runs'], [idx.hash_mismatches, 'hash mismatches at build'], [idx.protocol_before_results_minutes, 'minutes: protocol before results']
].map(([n, l]) => `<div class="ev-stat" data-reveal><strong data-count="${n}">0</strong><span>${l}</span></div>`).join('');

// chips
const chipDefs = [['all', 'All', items.length], ...Object.keys(GROUP_LABEL).map(g => [g, GROUP_LABEL[g], items.filter(i => i.group === g).length])];
$('evChips').innerHTML = chipDefs.map(([g, l, n]) => `<button type="button" class="chip${g === 'all' ? ' on' : ''}" data-g="${g}">${l}<small>${n}</small></button>`).join('');
$('evChips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; state.group = b.dataset.g; document.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); render(); });
$('evSearch').addEventListener('input', e => { state.q = e.target.value.trim().toLowerCase(); render(); });
$('evSort').addEventListener('change', e => { state.sort = e.target.value; render(); });
addEventListener('keydown', e => { if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('evSearch').focus(); } });

const text = i => `${i.id} ${i.title} ${i.scenario || ''} ${i.group} ${i.seed ?? ''} ${i.window ? `${i.window.setpoint_c} ${i.window.start_h} ${i.window.hours}` : ''} ${i.fan_fault_day != null ? 'fault' : ''} ${i.result ? i.result.verdict : ''} ${i.note || ''}`.toLowerCase();
function sorted(list) {
  const k = { peak: i => i.result ? i.result.measured_peak_c : 99, energy: i => i.result ? i.result.extra_kwh : 1e9 }[state.sort];
  return k ? [...list].sort((a, b) => k(a) - k(b)) : [...list].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
}
export function render() {
  const list = sorted(items.filter(i => (state.group === 'all' || i.group === state.group) && (!state.q || state.q.split(/\s+/).every(t => text(i).includes(t)))));
  $('evCount').textContent = `${list.length} of ${items.length} items`;
  $('evGrid').innerHTML = list.length ? list.map((i, n) => {
    const w = i.window ? `${i.window.setpoint_c} °C · ${String(i.window.start_h).padStart(2, '0')}:00 · ${i.window.hours} h` : i.scenario ? i.scenario.replace('_cool_day', '').replace('peak', 'peak day').replace('typical', 'typical day') : '';
    const mini = i.result ? `<div class="mini"><span class="${i.result.verdict === 'safe' ? 'v-safe' : 'v-viol'}">${i.result.verdict === 'safe' ? '✓' : '✗'} ${i.result.measured_peak_c.toFixed(2)}°C</span><span>${i.result.extra_kwh >= 0 ? '+' : ''}${i.result.extra_kwh.toFixed(1)} kWh</span></div>` : '';
    const pick = i.path.endsWith('.gz') ? `<span class="pick${state.selected.has(i.id) ? ' on' : ''}" data-pick="${i.id}" title="Select to compare">${state.selected.has(i.id) ? '✓' : ''}</span>` : '';
    return `<button class="ev-card g-${i.group}" data-id="${i.id}" style="--i:${Math.min(n, 40)}"><span class="tag">${GROUP_LABEL[i.group]}</span>${pick}<h3>${i.title}</h3><p>${w || i.note}</p>${mini}</button>`;
  }).join('') : '<p class="ev-empty">No evidence matches. Try a different search or filter.</p>';
  $('evCompareBtn').hidden = state.selected.size < 2; $('evCmpN').textContent = state.selected.size;
}
$('evGrid').addEventListener('click', e => {
  const pick = e.target.closest('[data-pick]');
  if (pick) { e.stopPropagation(); const id = pick.dataset.pick; state.selected.has(id) ? state.selected.delete(id) : state.selected.size < 4 && state.selected.add(id); render(); return; }
  const c = e.target.closest('.ev-card'); if (c) emit('open', c.dataset.id);
});
render();
await import('./evidence-drawer.js');
await import('./evidence-ledger.js');
await import('./evidence-compare.js');
