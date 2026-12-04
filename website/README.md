# CausalTwin decision lab website

Static, responsive website for the SNH 2026 CausalTwin HVAC project. Nine static pages (home, story, track, twin lab, causal graph with streaming replay, court, method, evidence explorer, v1 study). The twin lab runs the committed twin model (`dist/twin_model.json`) in the browser; there is no server, no live building control and no language model.

## Run locally

From this directory:

```sh
npm run build:data
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open `http://127.0.0.1:4173/`. No package installation is required. `npm run check` runs JavaScript syntax checks, the browser-vs-frozen decision parity check (court 1 and court 2 decisions, failure probabilities) and re-hashes every evidence file. `node scripts/build-evidence-index.mjs` regenerates `dist/evidence/v2/evidence_index.json` after any evidence change.

`scripts/build-data.mjs` reads the raw traces and results in `../evidence/boptest/`, samples the temperature traces at 30-minute intervals for browser display, and copies the audit files into `dist/evidence/`. The 14-day summary metrics come directly from the full 5-minute runs. Regenerate `dist/data.json` after changing the committed evidence.

The v1 study page starts on the predeclared `typical_cool_day` transfer case. Its recommendation panel always displays the frozen 25°C choice. The constraint explorer re-ranks the four **measured** setpoints retrospectively and abstains when none meets the selected limit and electricity budget; it is not a fresh AI prediction. The chart replays each measured arm by day. The training case is labeled separately.

The site is deployed to GitHub Pages from `main` by `.github/workflows/deploy-pages.yml`: https://neevmodh.github.io/causaltwin-hvac/. The lab defaults to twin v2.1 and has a switch back to v2.0 as frozen for court 1.
