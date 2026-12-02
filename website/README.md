# CausalTwin decision lab website

Static, responsive website for the SNH 2026 CausalTwin HVAC project. The interactive lab uses only committed BOPTEST evidence. It has no browser-side simulator or live building control.

## Run locally

From this directory:

```sh
npm run build:data
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open `http://127.0.0.1:4173/`. No package installation is required. Run `npm run check` for JavaScript syntax checks.

`scripts/build-data.mjs` reads the raw traces and results in `../evidence/boptest/`, samples the temperature traces at 30-minute intervals for browser display, and copies the audit files into `dist/evidence/`. The 14-day summary metrics come directly from the full 5-minute runs. Regenerate `dist/data.json` after changing the committed evidence.

The site starts on the predeclared `typical_cool_day` transfer case. Its recommendation panel always displays the frozen 25°C choice. The constraint explorer re-ranks the four **measured** setpoints retrospectively and abstains when none meets the selected limit and electricity budget; it is not a fresh AI prediction. The chart replays each measured arm by day. The training case is labeled separately.

The deployed Site is owner-private. Its opaque project ID and static directory are in `.openai/hosting.json`. The website source is part of the main CausalTwin repository; the Sites publishing helper creates a temporary nested Git checkout to push this directory to its hosting source repository.
