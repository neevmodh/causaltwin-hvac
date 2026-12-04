// Injects the shared header and footer so every page keeps one navigation.
const PAGES = [['index.html', 'Home'], ['story.html', 'Story'], ['track.html', 'Track'], ['lab.html', 'Twin lab'], ['graph.html', 'Causal graph'], ['court.html', 'Court'], ['method.html', 'Method'], ['evidence.html', 'Evidence'], ['v1.html', 'v1 study']];
const here = location.pathname.split('/').pop() || 'index.html';
const header = document.createElement('header');
header.className = 'site-header';
header.innerHTML = `<div class="shell"><a class="brand" href="index.html"><span class="brand-mark" aria-hidden="true"></span>CausalTwin</a><nav class="nav" aria-label="Main">${PAGES.map(([h, t]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav></div>`;
document.body.prepend(header);
const footer = document.createElement('footer');
footer.className = 'site-footer';
footer.innerHTML = `<div class="shell"><div class="cols"><div><div class="brand" style="color:var(--cream)"><span class="brand-mark" aria-hidden="true"></span>CausalTwin</div><p style="max-width:34ch;margin-top:1rem;opacity:.8">A causal twin for one simulated room, graded by BOPTEST. A research prototype, not a building-control product.</p></div><div><strong>Explore</strong><p><a href="lab.html">Twin lab</a><br><a href="graph.html">Causal graph</a><br><a href="court.html">BOPTEST Court</a></p></div><div><strong>Open evidence</strong><p><a href="evidence.html">Downloads</a><br><a href="https://github.com/neevmodh/causaltwin-hvac">Source on GitHub</a></p></div></div><small>SNH 2026 · AI track · AI-01. BOPTEST (BSD), Tigramite (GPL-3). No language model runs in this site.</small></div>`;
document.body.append(footer);

// scroll progress bar and back-to-top button
const bar = document.createElement('div'); bar.className = 'progress'; document.body.append(bar);
const top = document.createElement('button'); top.className = 'to-top'; top.type = 'button'; top.setAttribute('aria-label', 'Back to top'); top.textContent = '↑'; document.body.append(top);
top.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
const onScroll = () => { const h = document.documentElement; const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight); bar.style.transform = `scaleX(${p})`; top.classList.toggle('show', h.scrollTop > 600); header.classList.toggle('scrolled', h.scrollTop > 8); };
addEventListener('scroll', onScroll, { passive: true }); onScroll();
