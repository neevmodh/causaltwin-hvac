const data = await fetch('data.json').then(response => {
  if (!response.ok) throw new Error(`Evidence load failed: ${response.status}`);
  return response.json();
});

const state = { caseKey: 'typical', selected: 25, day: 8, limit: 26, budget: 50 };
const $ = id => document.getElementById(id);
const fmt = (value, decimals = 1) => Number(value).toFixed(decimals);

function currentCase() { return data.cases[state.caseKey]; }
function currentRow() { return currentCase().rows.find(row => row.setpoint === state.selected); }
function choiceRow() { return currentCase().rows.find(row => row.setpoint === 25); }

function updateDecision() {
  const row = choiceRow();
  $('decisionTitle').textContent = '25°C setpoint';
  $('decisionSub').textContent = state.caseKey === 'typical' ? 'Selected before candidate arms were collected · seed 2027' : 'Smallest qualifying intervention on the training grid · seed 2026';
  $('decisionBadge').textContent = state.caseKey === 'typical' ? 'PREDECLARED' : 'TRAINING CASE';
  $('predictedPeak').textContent = state.caseKey === 'typical' ? `${fmt(row.predictedPeak, 3)}°C` : '—';
  $('measuredPeak').textContent = `${fmt(row.measuredPeak, 3)}°C`;
  $('extraEnergy').textContent = `+${fmt(row.extraKwh, 2)} kWh`;
  $('decisionNote').textContent = state.caseKey === 'typical'
    ? `The frozen upper estimate was ${fmt(row.predictedUpper, 3)}°C, below the 26°C limit. The measured peak was ${fmt(row.predictedPeak - row.measuredPeak, 3)}°C below the prediction.`
    : 'This case was used to fit and calibrate the transfer rule. It is not an independent held-out result.';
}

function updateGrid() {
  $('gridBody').replaceChildren(...currentCase().rows.map(row => {
    const tr = document.createElement('tr');
    tr.className = row.setpoint === state.selected ? 'selected' : '';
    tr.tabIndex = 0;
    tr.setAttribute('aria-label', `${row.setpoint} degrees Celsius, measured peak ${fmt(row.measuredPeak, 2)}, ${row.minutesAbove} minutes above limit`);
    const qualifies = row.measuredPeak <= 26;
    tr.innerHTML = `<td>${row.setpoint}°C${row.setpoint === 25 ? ' · chosen' : ''}</td><td>${fmt(row.measuredPeak, 3)}°C</td><td>${Math.round(row.minutesAbove).toLocaleString()}</td><td>${fmt(row.measuredKwh, 2)} kWh</td><td>${row.extraKwh ? '+' : ''}${fmt(row.extraKwh, 2)} kWh</td><td><span class="status-pill ${qualifies ? '' : 'fail'}">${qualifies ? 'Qualifies' : 'Exceeds'}</span></td>`;
    const select = () => { state.selected = row.setpoint; updateGrid(); updateChart(); };
    tr.addEventListener('click', select);
    tr.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(); } });
    return tr;
  }));
}

function updateExplorer() {
  $('limitValue').textContent = `${fmt(state.limit)}°C`;
  $('budgetValue').textContent = state.budget === 50 ? 'No cap' : `+${state.budget} kWh`;
  const rows = currentCase().rows;
  const qualifies = rows.filter(row => row.measuredPeak <= state.limit && row.extraKwh <= state.budget + 1e-9);
  const choice = qualifies.sort((a, b) => b.setpoint - a.setpoint)[0];
  $('explorerChoice').textContent = choice ? `${choice.setpoint}°C setpoint` : 'No supported action';
  $('explorerReason').textContent = choice
    ? `${fmt(choice.measuredPeak, 2)}°C measured peak · ${choice.extraKwh ? '+' : ''}${fmt(choice.extraKwh, 2)} kWh vs 26°C. This is a retrospective measured-grid selection.`
    : 'No tested fixed setpoint meets both constraints in this weather case. Expand the budget or relax the limit.';
}

const svgNS = 'http://www.w3.org/2000/svg';
function svg(name, attrs = {}) { const el = document.createElementNS(svgNS, name); for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value); return el; }
function updateChart() {
  const chart = $('chart'); chart.replaceChildren();
  const caseData = currentCase();
  const start = (state.day - 1) * 48, end = start + 48;
  const selected = caseData.series[state.selected].slice(start, end);
  const baseline = caseData.series[26].slice(start, end);
  const W = 840, H = 270, left = 40, right = 12, top = 14, bottom = 30;
  const yMin = 18, yMax = 31;
  const x = i => left + i / 47 * (W - left - right);
  const y = value => top + (yMax - value) / (yMax - yMin) * (H - top - bottom);
  [20, 22, 24, 26, 28, 30].forEach(tick => {
    chart.append(svg('line', { x1:left, x2:W-right, y1:y(tick), y2:y(tick), stroke:tick === 26 ? '#f6ba7b' : '#2a414b', 'stroke-width':tick === 26 ? 1.5 : 1, 'stroke-dasharray':tick === 26 ? '5 5' : '0' }));
    const label = svg('text', { x:0, y:y(tick)+4, fill:tick === 26 ? '#f6ba7b' : '#78939e', 'font-size':11 }); label.textContent = `${tick}°`; chart.append(label);
  });
  [0, 12, 24, 36, 47].forEach((i, j) => { const label = svg('text', { x:x(i), y:H-4, fill:'#78939e', 'font-size':11, 'text-anchor': j === 0 ? 'start' : j === 4 ? 'end' : 'middle' }); label.textContent = ['00:00','06:00','12:00','18:00','24:00'][j]; chart.append(label); });
  function line(points, color, width, opacity) { const path = svg('polyline', { points:points.map((row,i)=>`${x(i).toFixed(1)},${y(row[1]).toFixed(1)}`).join(' '), fill:'none', stroke:color, 'stroke-width':width, 'stroke-linecap':'round', 'stroke-linejoin':'round', opacity }); chart.append(path); }
  line(baseline, '#90a8b4', 2.4, .75);
  if (state.selected !== 26) line(selected, '#58e8db', 3.4, 1);
  const marker = svg('line', { y1:top, y2:H-bottom, stroke:'#d9f8f4', 'stroke-width':1, opacity:0 }); chart.append(marker);
  const hit = svg('rect', { x:left, y:top, width:W-left-right, height:H-top-bottom, fill:'transparent' }); chart.append(hit);
  const tip = $('chartTip'); tip.hidden = true;
  hit.addEventListener('pointermove', event => {
    const rect = chart.getBoundingClientRect();
    const relative = (event.clientX - rect.left) / rect.width * W;
    const i = Math.max(0, Math.min(47, Math.round((relative-left)/(W-left-right)*47)));
    marker.setAttribute('x1',x(i)); marker.setAttribute('x2',x(i)); marker.setAttribute('opacity',.7);
    const hour = Math.floor(i/2), minute = i%2 ? '30' : '00';
    tip.innerHTML = `<strong>${String(hour).padStart(2,'0')}:${minute}</strong> · ${state.selected}°C: ${fmt(selected[i][1],2)}°C · baseline: ${fmt(baseline[i][1],2)}°C`;
    tip.hidden = false;
    tip.style.left = `${Math.max(0, Math.min(rect.width - tip.offsetWidth, event.clientX - rect.left + 12))}px`;
    tip.style.top = `${Math.max(0, event.clientY - rect.top - 42)}px`;
  });
  hit.addEventListener('pointerleave', () => { tip.hidden = true; marker.setAttribute('opacity',0); });
  $('dayValue').textContent = state.day;
  chart.setAttribute('aria-label', `Day ${state.day} room temperature in ${caseData.label}: ${state.selected} degree setpoint versus 26 degree baseline, with 26 degree project limit`);
}

function render() { updateDecision(); updateGrid(); updateExplorer(); updateChart(); }
document.querySelectorAll('[data-case]').forEach(button => button.addEventListener('click', () => {
  state.caseKey = button.dataset.case; state.selected = 25;
  document.querySelectorAll('[data-case]').forEach(item => item.classList.toggle('active', item === button));
  render();
}));
$('daySlider').addEventListener('input', event => { state.day = +event.target.value; updateChart(); });
$('limitSlider').addEventListener('input', event => { state.limit = +event.target.value; updateExplorer(); });
$('budgetSlider').addEventListener('input', event => { state.budget = +event.target.value; updateExplorer(); });
function applyConstraints(limit, budget) {
  state.limit = limit;
  state.budget = budget;
  $('limitSlider').value = limit;
  $('budgetSlider').value = budget;
  updateExplorer();
}

$('explorerChoice').setAttribute('role', 'status');
$('applyExample').addEventListener('click', () => {
  applyConstraints(26, 10);
  $('limitSlider').focus();
});
$('resetControls').addEventListener('click', () => applyConstraints(26, 50));
render();
