# CausalTwin HVAC

**SNH 2026 · AI Track · AI-01**

> **A practical question:** when a room exceeds its temperature limit, what is the smallest tested HVAC setpoint change that brings it back within bounds, and how much extra electricity does that use?

CausalTwin is an evidence-first decision-support prototype for one simulated room. It combines lagged time-series analysis with controlled emulator runs, makes a bounded recommendation from a fixed setpoint grid, and keeps predictions beside the measured outcomes so a judge can inspect how the answer was reached.

**The site now has six pages** (home, twin lab, causal graph, BOPTEST court, method, evidence) in a warm brown, yellow and cream design with 3D and scroll animation. The original v1 study is kept at `v1.html`.

**Explore the decision lab** to replay both weather cases, compare the tested thermostat settings, and download the experiment records. [Open the demo](https://neevmodh.github.io/causaltwin-hvac/)

[Results](#what-the-emulator-showed) · [Architecture](#architecture-from-measurements-to-a-decision) · [Worked example](#worked-example) · [Technology stack](#technology-stack) · [Local setup](#run-the-website-locally)

## v2: a twin that is graded by an emulator it did not write

v2 adds a **learned causal twin** and a **pre-registered, blind verification** against BOPTEST. Every number below is a measurement or a model prediction, labelled as such, and traces to a committed file under `evidence/boptest/v2/`.

**What it does.** For any daily setpoint window (setpoint, start hour, length; 26 °C otherwise) the twin predicts the hourly peak room temperature and the cooling-plus-fan electricity, adds a conformal safety margin (0.35 °C), and searches 16 setpoints x 17 start hours x 24 lengths for the cheapest action whose safe bound meets the limit. It abstains when nothing qualifies.

**How it was built** (notebooks 08 to 10): 99 BOPTEST episodes of randomized setpoint schedules and window probes, PCMCI+ over hourly data with 30 episode-bootstrap resamples, a monotone-constrained gradient-boosted response ensemble, a drift detector, and a frozen-then-verified court.

| Question | Measured result |
|---|---|
| Does the closed loop confound naive estimates? | Yes. Cooling effect per kW: naive regression -0.10, instrumental variable -0.54 (95% CI -0.68 to -0.44). On the native controller, day-level cooling energy and peak temperature correlate at +0.96. |
| Held-out v1 arms (26/25/24/23 C, never trained on) | Peak error 0.14 C MAE, energy error 13.4%, effect sign accuracy 8/8 |
| Correlation-only twin | Effect sign accuracy 0 of 4, peak-effect RMSE 2.87 C. The twin: 4 of 4 and 0.22 C. |
| Fan-fault detection (CUSUM on fan energy) | 11 of 11 detected, median delay 2 days, but **4 of 12 healthy test episodes also alarmed**. The total-energy signal detected only 2 of 11. |
| Re-learning after the fault | Peak error on held-out fault episodes 0.30 C with the re-learned model vs 0.53 C healthy. |
| **BOPTEST Court** (19 fresh runs, decisions frozen first) | Acted on 3 scenarios, **2 were safe**, 1 missed the limit by 0.10 C (35 minutes). Abstained under the fan fault; every tried action was in fact unsafe. 3 of 3 "nearest cheaper action" calls were confirmed unsafe. |

**Losses we report.** On the peak-cooling day the twin's pick (25 C for 14 h from 08:00) peaked at 26.10 C against a 26.00 C limit, while the blunt 25 C all-day setting was safe at similar energy. The twin over-predicts extra electricity (13.0 predicted vs 8.2 measured). The v1 dose-response beats the twin on the four constant-setpoint effect checks (peak RMSE 0.19 vs 0.22 C, energy RMSE 8.5 vs 19.2 kWh). Day-level interval coverage is 80 to 84% against a 90% target, and the leave-one-weather-out energy error is large (69 to 188%). The twin's value is the closed-loop correction, the full action space, abstention, and a checkable protocol, not a claim of beating every baseline. Only on the typical day did the twin save energy over the blunt fix (+5.0 vs +6.8 kWh, 27%).

Full tables: [docs/validation.md](docs/validation.md). The pre-registration is `evidence/boptest/v2/court_protocol.json`, committed in git before any verification run.

## v1 baseline study: what the emulator showed

The experiment used BOPTEST v0.9.0 BESTEST Air, two matched 14-day scenarios, 300-second samples, and fixed cooling setpoints of 26, 25, 24, and 23 °C. The declared temperature limit is 26 °C. In both cases, **25 °C was the smallest tested setpoint change that met the limit**.

| Weather case | 26 °C reference peak | 25 °C measured peak | Minutes above 26 °C at 25 °C | Extra cooling + fan electricity |
|---|---:|---:|---:|---:|
| Peak cooling day · seed 2026 | 26.348 °C | 25.567 °C | 0 | +10.447 kWh |
| Typical cooling day · seed 2027 | 26.283 °C | 25.397 °C | 0 | +8.672 kWh |

The typical-weather run was a **predeclared transfer check**. The rule was frozen before candidate outcomes were collected. From the new 26 °C reference it predicted a 25.528 °C peak at 25 °C and selected that setting with a 0.218 °C warning margin. The measured peak was 25.397 °C, an absolute error of 0.132 °C. This is one transfer case, not a statistical coverage guarantee.

The comparator is a fixed 26 °C override, not BOPTEST's native controller schedule. These results describe a simulator, not a real building. The increased cooling and fan electricity is part of the decision: lower temperatures came with higher energy use.

## Architecture: from measurements to a decision

```mermaid
flowchart LR
    A[ BOPTEST BESTEST Air ] -->| matched 5-minute episodes | B[ Raw traces + SHA-256 manifests ]
    B --> C[ Align, validate, and derive signals ]
    C --> D[ PCMCI / ParCorr candidate lagged graph ]
    C --> E[ Matched peak-weather interventions ]
    E --> F[ Bounded episode-level dose response ]
    F --> G[ Frozen transfer rule + warning margin ]
    H[ New 26°C reference only ] --> G
    G --> I[ Select smallest qualifying tested setpoint ]
    I --> J[ Reveal candidate arms and score the decision ]
    B --> K[ Static website data builder ]
    J --> K
    D --> L[ Offline evidence demo ]
    K --> M[ Decision lab: replay, constraints, evidence ]
    classDef input fill:#164e63,color:#fff,stroke:#22d3ee
    classDef model fill:#4c1d95,color:#fff,stroke:#a78bfa
    classDef output fill:#14532d,color:#fff,stroke:#86efac
    class A,B,H input
    class D,F,G,I model
    class J,L,M output
```

### 1. Collect matched episodes

The experiment notebook talks to BOPTEST over HTTP, selects the BESTEST Air case, and records temperature, cooling and fan power, weather, timestamps, controller overrides, scenario, seed, and setpoint for each episode. Fixed-setpoint arms share the same scenario, seed, clock, and five-minute interval. This makes their differences interpretable as emulator intervention outcomes under the tested setup. Each committed CSV has a SHA-256 hash in its run manifest.

### 2. Discover candidate time relationships

The causal-analysis notebook cleans and aligns the time series, then applies **Tigramite PCMCI with ParCorr** to selected continuous variables. It stores multiple graph versions so stable and newly appearing links can be compared. A graph edge is an observational, lagged association: it can be influenced by feedback, schedules, weather, and omitted variables. Intervention evidence comes from the matched BOPTEST runs, not from treating graph arrows as causal proof.

### 3. Estimate a bounded response

For the measured BOPTEST recommendation, the counterfactual notebook uses episode-level peak temperature and electricity changes across tested setpoints. It predicts the withheld 25 °C peak-weather arm before reading that arm's result. The separate transfer notebook freezes the learned slope, uncertainty warning margin, and selection rule before the typical-weather candidate runs are revealed. The model only makes claims over this small, tested action grid.

The one-step Ridge forecast is a diagnostic score, not a multi-day what-if trajectory. A separately labeled synthetic notebook demonstrates a learned recursive thermal twin using a disclosed synthetic heat-balance simulator and held-out seeds. Synthetic metrics are kept distinct from BOPTEST evidence.

### 4. Make and check a conservative choice

The frozen rule measures the new case's 26 °C reference, predicts candidate grid outcomes, adds the warning margin to the temperature estimate, and selects the highest setpoint (smallest change) whose upper estimate meets the 26 °C limit. It abstains if none qualifies. After the decision is written, the candidate runs are revealed and the predicted peak, measured peak, violation minutes, and electricity tradeoff are compared.

### 5. Present the evidence

The public-repository website is static HTML, CSS, and JavaScript. Its data-builder script converts committed experiment CSVs into a compact, downsampled chart bundle and copies the protocol and validation JSON files beside the page. The 14-day metrics come from the full-resolution data. In the browser, the visitor can switch weather cases, inspect individual measured setpoints, scrub through each day, and retrospectively re-rank the measured grid under different limits and energy budgets. That explorer is explicitly labeled as measured replay, not a new model prediction. `evidence/demo.html` is a second, offline-ready presentation generated by a notebook.

## Worked example

Can a 1 °C thermostat change keep the room under the 26 °C limit in typical weather?

```mermaid
sequenceDiagram
    participant B as BOPTEST
    participant R as Frozen rule
    participant E as Evidence files
    B->>R: Measure the 26 °C reference peak (26.283 °C)
    R->>R: Predict 25.528 °C and add a 0.218 °C margin
    R->>E: Record the 25 °C choice before candidate results
    B->>E: Record the measured peak (25.397 °C)
```

The reference exceeded the limit. The next setting, 25 °C, had a margin-adjusted estimate of **25.746 °C**, which passed the rule. Its measured run recorded **zero minutes above 26 °C** and used **8.672 kWh** more cooling and fan electricity than the reference. [Frozen decision](evidence/boptest/prospective_decision.json) · [Measured validation](evidence/boptest/typical_validation.json)

### Try a 10 kWh budget

Choose **Typical cooling day** in the decision lab and apply **10 kWh cap**. At a 26 °C room limit, the measured 25 °C setpoint qualifies. Switch to **Peak cooling day** with the same cap. The 25 °C run used an extra 10.447 kWh and the colder settings used more, so the explorer reports no supported action.

```mermaid
flowchart TD
    A["Set temperature limit and electricity budget"] --> B["Read measured outcomes for all four setpoints"]
    B --> C{"Any setpoint meets both constraints?"}
    C -->|Yes| D["Show the highest qualifying setpoint"]
    C -->|No| E["Report no supported action"]
```

## Technology stack

| Layer | Technology | Role |
|---|---|---|
| Building emulator | BOPTEST v0.9.0 · BESTEST Air | Repeatable virtual HVAC episodes and fixed-setpoint interventions |
| Runtime | Python 3.12 · CPU | Experiment collection and analysis; no GPU or hosted inference required |
| Data and numerics | NumPy · pandas · SciPy | Arrays, time alignment, summaries, and statistical routines |
| Causal discovery | Tigramite · PCMCI · ParCorr | Candidate lagged conditional-independence relationships |
| Prediction | scikit-learn · Ridge and Lasso | One-step diagnostic, response and synthetic model fits |
| Graph and figures | NetworkX · Plotly | Notebook graph handling and analysis visualizations |
| Emulator connection | HTTPX | BOPTEST API calls from explained Jupyter notebooks |
| Local emulator services | Docker Compose · MinIO | Runs the BOPTEST web and worker services with local object storage |
| Research workflow | JupyterLab · ipykernel | Reproducible, narrated project analysis notebooks |
| Python environment | uv · pinned requirements | Installs the project environment from resolved dependencies |
| Interactive website | HTML · CSS · vanilla JavaScript · SVG | Responsive static decision lab, charts, controls, and evidence downloads |
| Site data generation | Node.js 20+ · npm scripts | Build browser data from committed raw evidence without third-party runtime libraries |
| Public website delivery | GitHub Actions · GitHub Pages | Rebuild and publish the static site when website or evidence files change |
| Private review deployment | OpenAI Sites | Owner-private preview deployment used during development |

The resolved Python package versions are in [`requirements.txt`](requirements.txt); direct dependencies are listed in [`requirements.in`](requirements.in). The website uses no frontend framework or install-time npm dependencies.

## Repository map

| Path | What is there |
|---|---|
| [`website/dist/`](website/dist/) | Static site files that can be hosted directly |
| [`website/scripts/build-data.mjs`](website/scripts/build-data.mjs) | Converts the committed BOPTEST evidence into browser-ready data and downloads |
| [`notebooks/`](notebooks/) | Setup, BOPTEST experiments, causal analysis, evaluation, synthetic twin, transfer check, and demo generation |
| [`evidence/boptest/`](evidence/boptest/) | Raw traces, SHA-256 manifests, candidate graph versions, predictions, and measured checks |
| [`evidence/demo.html`](evidence/demo.html) | Standalone interactive evidence demo for offline presentation |
| [`evidence/synthetic_evaluation.json`](evidence/synthetic_evaluation.json) | Synthetic twin results, separate from emulator measurements |
| [`docs/`](docs/) | Requirements, architecture, data setup, validation, and submission notes |
| [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) | Public static site deployment workflow |

## Run the website locally

Use Node.js 22 to regenerate the browser data, matching GitHub Actions. Serving the built files needs only a static HTTP server.

```sh
cd website
npm run build:data
npm run check
python3 -m http.server 4173 --directory dist
```

Open <http://localhost:4173/>. The builder samples chart points at 30-minute spacing for display while retaining full five-minute episode data in `evidence/boptest/`. Run it again after updating the source evidence. GitHub Actions runs the builder and syntax check before publishing from `main`.

## Reproduce the analysis

Use Python 3.12 and [uv](https://docs.astral.sh/uv/):

```sh
uv venv --python 3.12
uv pip sync requirements.txt
```

Run the explained notebooks in order:

1. [`00_project_setup.ipynb`](notebooks/00_project_setup.ipynb) — environment, project configuration, and BOPTEST availability.
2. [`01_boptest_experiments.ipynb`](notebooks/01_boptest_experiments.ipynb) — matched BESTEST Air runs; emulator execution is disabled by default.
3. [`02_causal_discovery_and_forecasting.ipynb`](notebooks/02_causal_discovery_and_forecasting.ipynb) — signal preparation, graph discovery, and held-out one-step diagnostic.
4. [`03_intervention_evaluation.ipynb`](notebooks/03_intervention_evaluation.ipynb) — measured setpoint, temperature, violation, and electricity comparisons.
5. [`04_reproducible_causal_twin.ipynb`](notebooks/04_reproducible_causal_twin.ipynb) — separate synthetic simulator and held-out recursive what-if checks.
6. [`05_boptest_counterfactual_validation.ipynb`](notebooks/05_boptest_counterfactual_validation.ipynb) — withheld-arm peak-weather counterfactual check.
7. [`06_boptest_weather_transfer.ipynb`](notebooks/06_boptest_weather_transfer.ipynb) — predeclared frozen-rule weather-transfer evaluation.
8. [`07_judge_demo.ipynb`](notebooks/07_judge_demo.ipynb) — regenerate the offline evidence demo.

New emulator output goes to `.local/data/`, which is Git-ignored. Notebooks 02 and 03 can replay committed evidence without a running emulator. See [`docs/data-and-setup.md`](docs/data-and-setup.md) before launching BOPTEST.

## Scope and next validation steps

- Evidence covers one emulator model, two weather scenarios, two seeds, one 14-day episode per arm, and four fixed setpoints.
- The transfer evaluation is one predeclared case; it is not a confidence interval, reliability guarantee, or population estimate.
- PCMCI links are candidate observational relationships and may reflect feedback, schedules, or omitted variables.
- Cooling-plus-fan electricity is not a whole-building energy, carbon, or cost estimate.
- Before operational use, evaluate more seeds and building models, add occupancy and humidity constraints and actuator dynamics, and validate under supervised real-building safety controls.

## References

- [SNH 2026 AI track](https://snh.hiringspectov.com/tracks/ai/)
- [BOPTEST and BESTEST Air](https://github.com/ibpsa/project1-boptest)
- [Tigramite causal discovery](https://github.com/jakobrunge/tigramite)
- [Public source repository](https://github.com/neevmodh/causaltwin-hvac)
