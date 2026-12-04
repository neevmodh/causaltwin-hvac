<p align="center"><img src="docs/img/banner.svg" alt="CausalTwin banner" width="100%"></p>

<p align="center">
<a href="https://neevmodh.github.io/causaltwin-hvac/"><img alt="Live demo" src="https://img.shields.io/badge/live%20demo-open-F2B705?style=for-the-badge&labelColor=241610"></a>
<a href="https://youtu.be/1CKbW0VLgV0"><img alt="Demo video" src="https://img.shields.io/badge/demo%20video-3%3A28-C4553A?style=for-the-badge&logo=youtube&labelColor=241610"></a>
<img alt="Track" src="https://img.shields.io/badge/SNH%202026-AI--01%20CausalTwin-C4553A?style=for-the-badge&labelColor=241610">
<img alt="Emulator" src="https://img.shields.io/badge/BOPTEST-v0.9.0-5F7F8F?style=for-the-badge&labelColor=241610">
<img alt="Notebooks" src="https://img.shields.io/badge/code-Jupyter%20notebooks-7D8B5E?style=for-the-badge&labelColor=241610">
</p>

> **A room runs hot. What is the cheapest safe fix?**  
> *Submission to SpectoV National Hackathon 2026, AI track, challenge AI-01 CausalTwin.*
> CausalTwin learns what each setpoint action *causes* in a simulated room, searches every daily setpoint window for the cheapest action that stays under the limit, and then gets graded by BOPTEST, an emulator it did not write. Decisions are **frozen and committed first**, executed second. Wins, misses and abstentions are all on the record. The scope is one simulated room with one control knob (the cooling setpoint); see [limits](#what-did-not-work).

<p align="center"><img src="docs/img/scoreboard.svg" alt="Key numbers" width="100%"></p>

## SNH'26 submission

| Field | Value |
|---|---|
| Registration ID | `SNH-2ELSUREN` |
| Project ID | `SNH-AI-01` |
| Full name | Modh Neev Paraskumar |
| Institution | Nirma University |
| Track | AI · Challenge AI-01 CausalTwin (solo entry) |
| Presentation | [`docs/deck/CausalTwin_deck.pdf`](docs/deck/CausalTwin_deck.pdf) (editable [`.pptx`](docs/deck/CausalTwin_deck.pptx)) |
| Source code | [github.com/neevmodh/causaltwin-hvac](https://github.com/neevmodh/causaltwin-hvac) |
| Live prototype | [neevmodh.github.io/causaltwin-hvac](https://neevmodh.github.io/causaltwin-hvac/) |
| Demo video (3:28) | [youtu.be/1CKbW0VLgV0](https://youtu.be/1CKbW0VLgV0) |

**Problem statement.** Monitoring AI can predict that a system is likely to fail, but not *why*, or which action would prevent it. In buildings, this gap is made worse by a feedback loop. The thermostat cools *because* the room is hot, so cooling and room temperature rise together (r = +0.96 over 15 days of native operation). A correlation-based model therefore learns the wrong lesson and gets the direction of the cooling effect wrong. Operators need to know the cheapest safe fix, what it costs, and how sure the system is.

**Proposed solution.** CausalTwin is a causal digital twin of a cooled room. Each step below adds to the one before.

1. **Measure the real effect.** It runs randomized setpoint experiments in BOPTEST, a physics emulator it did not write, to break the feedback loop.
   - An instrumental-variable estimate puts the real cooling effect at −0.536, 5.2× the naive −0.103.
   - It gets the direction of the effect right in 4 of 4 cases. The correlation model gets 0 of 4.
2. **Learn the cause graph.** PCMCI+ learns a graph of what causes what, over time.
3. **Search for the smallest fix.** A monotone response ensemble with conformal uncertainty searches 4,352 setpoint windows per day type. It picks the cheapest action that keeps the room under the limit with high confidence, or it abstains.
   - On the hottest day it picks 24.5 °C for 16 h. This cuts the chance of overheating from 95% to 2%.
4. **Catch faults and re-learn.** A drift monitor catches fan faults (11 of 11, with 0 of 32 false alarms) and re-learns the graph.
5. **Freeze first, then test.** Every decision is committed to git before BOPTEST executes it.
   - In the second court, the twin was safe on 3 of 3 cases and correctly abstained during a fan fault.

Losses and limits are reported in [What did not work](#what-did-not-work).

**Technologies used.** Python 3.12 (Jupyter notebooks), BOPTEST v0.9.0 (Docker), Tigramite PCMCI+, scikit-learn, NumPy, pandas, SciPy, NetworkX, HTTPX, vanilla HTML/CSS/JavaScript and SVG, Node.js build scripts, GitHub Actions and GitHub Pages. It runs on a laptop CPU, with no GPU and no LLM.

## See it

| Home | Twin lab |
|---|---|
| <img src="docs/img/shot-home.jpg" alt="Home page with the 3D room"> | <img src="docs/img/shot-lab.jpg" alt="Twin lab with sliders and chart"> |

<p align="center"><img src="docs/img/shot-court.jpg" alt="BOPTEST court table with gauges" width="92%"></p>

**Nine pages:** [Home](https://neevmodh.github.io/causaltwin-hvac/) · [Story](https://neevmodh.github.io/causaltwin-hvac/story.html) · [Track](https://neevmodh.github.io/causaltwin-hvac/track.html) · [Twin lab](https://neevmodh.github.io/causaltwin-hvac/lab.html) · [Causal graph + streaming monitor](https://neevmodh.github.io/causaltwin-hvac/graph.html) · [Court](https://neevmodh.github.io/causaltwin-hvac/court.html) · [Method](https://neevmodh.github.io/causaltwin-hvac/method.html) · [Evidence explorer](https://neevmodh.github.io/causaltwin-hvac/evidence.html) · [v1 study](https://neevmodh.github.io/causaltwin-hvac/v1.html)

## Track AI-01 mapping

The [track page](https://neevmodh.github.io/causaltwin-hvac/track.html) maps each of the nine required outputs and the judging rubric to evidence, with the caveats stated. The [evidence explorer](https://neevmodh.github.io/causaltwin-hvac/evidence.html) lets you open every BOPTEST trace and re-verify its SHA-256 in your browser.

## How it works

<p align="center"><img src="docs/img/pipeline.svg" alt="Six-step pipeline" width="100%"></p>

```mermaid
flowchart LR
    A[BOPTEST experiments<br/>randomized setpoints, window probes, fan faults]:::y --> B[Closed-loop check<br/>IV vs naive regression]:::r
    A --> C[PCMCI+ causal graph<br/>healthy and faulty plant]:::g
    A --> D[Response ensemble<br/>monotone, conformal margin]:::b
    C --> E[Minimum-intervention search<br/>16 x 17 x 24 actions]:::p
    D --> E
    B --> E
    E --> F{Safe action exists?}:::p
    F -- yes --> G[Recommend cheapest safe action]:::y
    F -- no --> H[Abstain]:::r
    G --> I[Freeze: hash + git commit]:::r
    H --> I
    I --> J[Verify in BOPTEST: 19 runs, then 18 more for v2.1]:::b
    classDef y fill:#ffd86b,stroke:#241610,color:#241610
    classDef r fill:#f0b4a4,stroke:#241610,color:#241610
    classDef g fill:#cfe0a8,stroke:#241610,color:#241610
    classDef b fill:#bfd4de,stroke:#241610,color:#241610
    classDef p fill:#f7eed9,stroke:#241610,color:#241610
```

1. **Experiments, not dashboards.** 99 BOPTEST training episodes with randomized setpoints and daily-window probes break the thermostat's feedback loop. On the native controller, daily cooling energy and peak temperature correlate at **+0.96**: more cooling, hotter room.
2. **Closed-loop correction.** A naive regression says one extra kW of cooling changes the next step by **-0.10 K**; the instrumental-variable estimate is **-0.54 K** (95% CI -0.68 to -0.44).
3. **Causal graph.** PCMCI+ over hourly data with 30 episode-bootstrap resamples, kept for the healthy and the faulty plant.
4. **Safe search.** A monotone-constrained ensemble predicts the hourly peak and electricity for every setpoint, start hour and length, adds a safety margin (v2.0: 0.35 C; v2.1: 0.65 C, valid across weather groups), and picks the cheapest action whose safe bound meets the limit, or abstains.
5. **Freeze, then verify.** Predictions are hashed and committed before the verification runs, so the emulator has the last word. Two courts: v2.0 (19 runs) and v2.1 (18 runs). BOPTEST replays the same weather for every run of a scenario, so the courts test unseen actions, not unseen weather ([errata](docs/errata.md)).

### The graph rewires after a fan fault

<p align="center"><img src="docs/img/graph-rewire.svg" alt="Causal graph before and after the fan fault" width="100%"></p>

### The court: frozen decisions against measured peaks

<p align="center"><img src="docs/img/court.svg" alt="Measured peaks by scenario and arm" width="100%"></p>

| Scenario | Twin decision | Measured peak | Verdict |
|---|---|---:|---|
| Peak day, 26 C limit | 25.00 C, 14 h from 08:00 | 26.10 C | missed by 0.10 C (35 min) |
| Typical day, 26 C limit | 25.25 C, 15 h from 08:00 | 25.84 C | safe, +5.0 kWh vs +6.8 kWh for the blunt fix |
| Peak day, 25 C limit | 24.00 C all day | 24.84 C | safe |
| Peak day + fan fault | abstain | best tried 26.68 C | abstention confirmed |

## Added after the court

> **Erratum.** BOPTEST ignores its `seed` parameter in these runs, so every run of a scenario replays identical weather. The court tests actions the twin never saw, not unseen weather; see [docs/errata.md](docs/errata.md). Unseen weather is tested only in notebooks 13 and 14.

| Addition | What it is | Measured |
|---|---|---|
| **Failure probability** (notebook 11) | Empirical CDF of 176 calibration residuals gives the chance a day exceeds the limit; the lab shows it before and after an action | Held-out calibration error 0.026 (Brier skill 0.69). Multiplying daily probabilities over a run is overconfident (error 0.135), so the hottest day is used. |
| **Streaming monitor** (notebooks 12, 17) | Day-by-day replay on the graph page. A stuck-fan signature (supply airflow pinned flat) switches the twin to graph v2 and a fault-aware model; the CUSUM only warns. | Stuck-fan trigger: 11/11 faults, median delay 1 day, 0 of 32 unseen healthy runs flagged; peak error after the fault 0.53 to 0.32 C. The CUSUM still warns on 4/12 healthy runs. The rule is specific to a stuck fan. |
| **Weather transfer** (notebooks 13, 14) | 40 new BOPTEST episodes in eight unseen summer windows | Shipped twin: peak error 0.18 C, energy error 23%, effect signs 8/8, but it over-predicts the electricity cost of lowering the setpoint (13.6 kWh effect error). A refit with more weather cuts that to 8.0 kWh but worsens peak error to 0.21 C. |
| **Twin v2.1** (notebooks 17, 18) | Safety margin that must hold in every weather group (0.65 C), electricity cost scale 0.46, stuck-fan detector. Court 2: decisions frozen and committed, then run. | Leave-one-weather-group-out coverage: group rule at least 90% in 11 of 12 groups (min 82%), pooled rule in 6 of 12 (min 73%). Cost error on unseen windows 13.6 to 2.8 kWh. Court 2: v2.1 safe 3 of 3, abstention confirmed (v2.0 pick 2 of 3). Same weather as court 1, and v2.1 costs more electricity than v2.0; the blunt 25 C fix was cheaper on the peak day. |
| **Second knob and fault probe** (notebook 19) | Ten peak-day runs: supply-temperature and fan actions, and a stuck supply-temperature fault | No second-knob action beat the setpoint alone (best alternative -0.27 C for +32 kWh vs -0.78 C for +8.5 kWh). The stuck-fan rule does not catch a stuck supply temperature (room +3.4 C by day 7). Not modelled by the twin. |
| **Evidence explorer** | 179 traces and 16 result files; opens the real trace, re-hashes it in the browser, compares runs, and shows the git timeline of the pre-registration | 0 hash mismatches; `npm run check` re-hashes everything in CI |

## What did not work

We report the misses and the limits:

- **Court 1:** the v2.0 peak-day pick was over the limit (26.10 C) while the blunt 25 C all-day fix was safe at similar energy.
- **Court 2 (v2.1):** safe 3 of 3, but it uses more electricity than v2.0, and on the peak day the blunt 25 C fix was safe and cheaper (+8.5 vs +13.0 kWh). It replays court-1 weather, and the v2.1 margin method was chosen after the court-1 miss, so it is a re-test, not a blind one.
- **Coverage:** one weather group still sits below 90% (82%); the 0.65 C margin is conservative.
- **Detector:** the stuck-fan rule is specific to that fault (it missed a stuck supply temperature); the general CUSUM warns on 4 of 12 healthy runs.
- **Scope:** one simulated room, one control knob, four verification scenarios, no real building. Fixing that needs a new engine.
- **Seed:** BOPTEST ignores the seed, so no run tests unseen weather except notebooks 13 and 14.

Full tables: [docs/validation.md](docs/validation.md).

## Run it

```bash
# site (static, no build step needed for the pages)
cd website && python3 -m http.server 8765 -d dist     # open http://localhost:8765
npm run check                                          # syntax + browser-vs-frozen parity check

# notebooks (all Python lives in notebooks/)
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/jupyter lab notebooks/
```

| Folder | What is in it |
|---|---|
| `notebooks/` | 00-07 the v1 study; 08, 08b, 08c experiments; 09 engine; 10 court; 11-19 probability, monitor, weather, margin, v2.1, court 2, second knob |
| `evidence/boptest/` | raw emulator traces with SHA-256 manifests (v1 and `v2/`) |
| `website/dist/` | the nine-page static site and its data |
| `docs/` | validation write-up, errata, requirements map, deck (PDF + HTML), video script, architecture notes |

## Credits and disclosures

This project is released under the [MIT License](LICENSE). Third-party components keep their own licenses.

BOPTEST (BSD) from IBPSA; Tigramite (GPL-3) for PCMCI+; ideas from ThermoForce (arXiv 2607.03942), MINT (2002.06278) and InsightBuild (2507.08235). No language model runs in the site. Development was AI-assisted with Claude Code and every commit credits it with a `Co-Authored-By` trailer; every reported number comes from a committed notebook.

---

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
9. [`08_event_experiments.ipynb`](notebooks/08_event_experiments.ipynb), [`08b`](notebooks/08b_window_probes.ipynb), [`08c`](notebooks/08c_extended_window_probes.ipynb) — v2 randomized excitation, window probes and fan-fault episodes (need a running BOPTEST).
10. [`09_causal_twin_engine.ipynb`](notebooks/09_causal_twin_engine.ipynb) — the v2 engine: closed-loop check, PCMCI+, response ensemble, conformal margin, drift, search.
11. [`10_boptest_court.ipynb`](notebooks/10_boptest_court.ipynb) — freeze decisions, then verify in 19 runs of actions the twin never saw.
12. [`11_failure_probability.ipynb`](notebooks/11_failure_probability.ipynb) — calibrated chance of exceeding the limit.
13. [`12_streaming_monitor.ipynb`](notebooks/12_streaming_monitor.ipynb) — online drift monitor and model switch.
14. [`13_weather_windows.ipynb`](notebooks/13_weather_windows.ipynb), [`14_weather_transfer.ipynb`](notebooks/14_weather_transfer.ipynb) — new-weather runs and the transfer test.
15. [`15_margin_recalibration.ipynb`](notebooks/15_margin_recalibration.ipynb), [`16_posthoc_wider_margin.ipynb`](notebooks/16_posthoc_wider_margin.ipynb) — the margin needed for 90% coverage and a post-hoc BOPTEST rerun of the picks it implies.
16. [`17_twin_v21_calibration.ipynb`](notebooks/17_twin_v21_calibration.ipynb), [`18_court2_v21.ipynb`](notebooks/18_court2_v21.ipynb) — twin v2.1 calibration (margin, cost scale, stuck-fan detector) and its pre-registered court.
17. [`19_second_knob_probe.ipynb`](notebooks/19_second_knob_probe.ipynb) — measures supply-temperature and fan actions and a second fault type: no second knob beat the setpoint; the stuck-fan rule does not catch a stuck supply temperature.

New emulator output goes to `.local/data/`, which is Git-ignored. Notebooks 02 and 03 can replay committed evidence without a running emulator. See [`docs/data-and-setup.md`](docs/data-and-setup.md) before launching BOPTEST.

## Scope and next validation steps

- v1 evidence covers one emulator model, two weather scenarios and four fixed setpoints; v2 adds 99 training episodes, 40 weather-window episodes, and 37 court runs (19 + 18), all in the same room.
- The transfer evaluation is one predeclared case; it is not a confidence interval, reliability guarantee, or population estimate.
- PCMCI links are candidate observational relationships and may reflect feedback, schedules, or omitted variables.
- Cooling-plus-fan electricity is not a whole-building energy, carbon, or cost estimate.
- Before operational use, evaluate other building models and real weather, add occupancy and humidity constraints and actuator dynamics, and validate under supervised real-building safety controls.

## References

- [SNH 2026 AI track](https://snh.hiringspectov.com/tracks/ai/)
- [BOPTEST and BESTEST Air](https://github.com/ibpsa/project1-boptest)
- [Tigramite causal discovery](https://github.com/jakobrunge/tigramite)
- [Public source repository](https://github.com/neevmodh/causaltwin-hvac)
