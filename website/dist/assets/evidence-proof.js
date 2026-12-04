// Pre-registration proof: the git timeline, and how to re-verify everything yourself.
import { idx, $ } from './evidence-core.js';
const t = idx.timeline;
const fmtDate = d => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' });
$('evProof').innerHTML = `<div class="proof" data-reveal><h2>Frozen before it was tested</h2><p>The twin's decisions were committed to git before any verification run. These are the real commit times.</p>
<div class="tl">${t.map((s, k) => `<div class="dot${/protocol/.test(s.label) ? ' key' : ''}"><i style="--k:${k}"></i><b>${s.label}</b><small>${fmtDate(s.date)}</small><a href="${s.url}" target="_blank" rel="noopener">commit ${s.hash}</a></div>`).join('')}</div>
<div class="gap">Protocol committed ${idx.protocol_before_results_minutes} minutes before the verification results.</div></div>`;
$('evFiles').innerHTML = `<div class="howto" data-reveal><p class="eyebrow">Verify it yourself</p><h2>Three commands, no trust required.</h2>
<pre>git clone https://github.com/${idx.repo}.git &amp;&amp; cd causaltwin-hvac
git log --format='%h %aI %s' -- evidence/boptest/v2/court_protocol.json evidence/boptest/v2/court_results.json
shasum -a 256 evidence/boptest/v2/court/peak__reference_hold26.csv.gz   # compare with court_results.json</pre>
<p>Or run <code>cd website &amp;&amp; npm run check</code>: it re-hashes all ${idx.items.length + idx.files.length} files in the index and re-runs the browser search against the frozen decisions.</p></div>`;
window.motionScan && (window.motionScan($('evProof')), window.motionScan($('evFiles')));
