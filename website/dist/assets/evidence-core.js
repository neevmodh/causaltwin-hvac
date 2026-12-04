// Shared state and helpers for the evidence explorer modules.
export const idx = await fetch('evidence/v2/evidence_index.json').then(r => r.json());
export const state = { group: 'all', q: '', sort: 'id', selected: new Set(), open: null };
export const $ = id => document.getElementById(id);
export const GROUP_LABEL = { random: 'Random schedule', probe: 'Probe', window: 'Window action', weather: 'New weather', posthoc: 'Post-hoc', court2: 'Court 2', fault: 'Fan fault', court: 'Court run', result: 'Result file' };
export const items = [...idx.items, ...idx.files.map(f => ({ ...f, rows: null }))];
export const byId = Object.fromEntries(items.map(i => [i.id, i]));
const bus = new EventTarget();
export const on = (n, f) => bus.addEventListener(n, e => f(e.detail));
export const emit = (n, d) => bus.dispatchEvent(new CustomEvent(n, { detail: d }));
