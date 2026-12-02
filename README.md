# CausalTwin HVAC

**SNH 2026 · AI Track · AI-01**

CausalTwin is an auditable decision-support prototype for a simulated one-room HVAC system. It combines time-series causal discovery with matched simulator interventions to recommend the **smallest tested cooling setpoint change** that meets a room-temperature limit, then reports the measured electricity tradeoff.

> **Try the public decision lab:** [causaltwin-hvac-snh-2026.github.io/causaltwin-hvac](https://causaltwin-hvac-snh-2026.github.io/causaltwin-hvac/)
>
> Explore both weather cases, replay measured temperature traces, adjust the exploratory temperature and electricity constraints, and download the frozen protocol and validation files. The explorer re-ranks measured actions retrospectively; it does not make a new model prediction.

## The result

Across two matched 14-day cases in the BOPTEST v0.9.0 BESTEST Air emulator, the tested fixed setpoint grid was **26, 25, 24, and 23 °C**. The project limit is **26 °C**. The smallest tested change that met the limit was **25 °C** in both cases.

| Weather case | 26 °C reference peak | 25 °C measured peak | Time above limit at 25 °C | Extra cooling + fan electricity |
|---|---:|---:|---:|---:|
| Peak cooling day · seed 2026 | 26.348 °C | 25.567 °C | 0 min | +10.447 kWh |
| Typical cooling day · seed 2027 | 26.283 °C | 25.397 °C | 0 min | +8.672 kWh |

The second case was a **predeclared weather-transfer check**. Before its candidate runs were collected, the frozen model predicted a 25.528 °C peak for the 25 °C setpoint and selected it using a 0.218 °C warning margin. The measured peak was 25.397 °C, an absolute prediction error of 0.132 °C. This is one transfer case and does not establish statistical coverage or real-building performance.

**Interpretation:** in this emulator, reducing the fixed cooling setpoint by 1 °C eliminated time above the 26 °C limit in the measured cases. The measured cooling and fan electricity increased. The comparison baseline is a fixed 26 °C override, not the emulator's native controller schedule.

## Why it is auditable

- **Matched interventions:** each setpoint arm uses the same emulator case, weather scenario, seed, sampling interval, and episode clock.
- **Frozen transfer decision:** the protocol, warning margin, baseline, and chosen action were recorded before revealing the typical-weather candidate outcomes.
- **Complete records:** raw traces, manifests, summary metrics, candidate graph versions, and validation files are committed under [`evidence/`](evidence/README.md).
- **Clear claim boundaries:** BOPTEST measurements, synthetic thermal-model results, and observational causal-graph hypotheses are labeled separately.
- **Small tested action:** the result is selected from the four measured setpoints. We do not claim continuous control or deployment in an occupied building.

## System overview

```text
BOPTEST matched runs ──> measured traces ──> candidate lagged graph
                                  │                    │
                                  ├──> intervention grid
                                  │                    │
                                  └──> frozen transfer rule ──> measured check
                                                               │
                                                               └──> decision lab
```

PCMCI with ParCorr proposes lagged relationships from the observed time series. Those links are **candidate hypotheses**, not causal proof by themselves. Intervention-backed evidence comes from changing the fixed cooling setpoint in the emulator and measuring each resulting episode. A bounded dose-response rule estimates the peak temperature and energy tradeoff over the tested setpoint grid. The synthetic twin is a separate, disclosed thermal simulator used to demonstrate recursive what-if rollouts; it is not blended with the BOPTEST results.

## Repository guide

| Path | Contents |
|---|---|
| [`website/`](website/README.md) | Responsive static decision lab and instructions to regenerate its data |
| [`notebooks/`](notebooks/) | Explained setup, experiments, causal analysis, intervention evaluation, synthetic twin, transfer validation, and offline demo notebooks |
| [`evidence/boptest/`](evidence/boptest/) | Matched 5-minute raw traces, manifests, graph versions, predictions, and measured results |
| [`evidence/demo.html`](evidence/demo.html) | Standalone offline demo generated from committed evidence |
| [`docs/requirements.md`](docs/requirements.md) | Challenge requirements and demo goals |
| [`docs/architecture.md`](docs/architecture.md) | Data flow and modeling choices |
| [`docs/data-and-setup.md`](docs/data-and-setup.md) | Runtime, dataset fields, and reproducibility notes |
| [`docs/validation.md`](docs/validation.md) | Matched-run, minimum-action, and electricity accounting |
| [`docs/submission.md`](docs/submission.md) | Demo sequence and submission deliverables |

## Run the public website locally

The website is buildless HTML, CSS, and JavaScript. Node.js 20 or newer is needed only to regenerate the data bundle; the web server itself can be any static HTTP server.

```sh
cd website
npm run build:data
npm run check
python3 -m http.server 4173 --directory dist
```

Then open <http://localhost:4173/>. The build script reads the committed CSV and JSON evidence in `../evidence/boptest/`, samples the temperature traces for browser display, and copies audit files into `website/dist/evidence/`. Summary values remain computed from the full 5-minute runs.

GitHub Actions regenerates and deploys the public site from `main` when website or evidence files change. The workflow is in [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml).

## Reproduce the analysis

The project analysis and experiment code lives in explained Jupyter notebooks. Use Python 3.12 and [uv](https://docs.astral.sh/uv/):

```sh
uv venv --python 3.12
uv pip sync requirements.txt
```

Open `notebooks/` in JupyterLab and run the notebooks in order:

1. [`00_project_setup.ipynb`](notebooks/00_project_setup.ipynb) — check the Python packages, project settings, and local BOPTEST availability.
2. [`01_boptest_experiments.ipynb`](notebooks/01_boptest_experiments.ipynb) — collect the matched BESTEST Air traces. Emulator execution is disabled by default.
3. [`02_causal_discovery_and_forecasting.ipynb`](notebooks/02_causal_discovery_and_forecasting.ipynb) — prepare signals, discover candidate lagged links, and score a held-out one-step forecast.
4. [`03_intervention_evaluation.ipynb`](notebooks/03_intervention_evaluation.ipynb) — compare measured room temperature and electricity across the tested setpoints.
5. [`04_reproducible_causal_twin.ipynb`](notebooks/04_reproducible_causal_twin.ipynb) — run the separately labeled synthetic thermal twin and its held-out checks.
6. [`05_boptest_counterfactual_validation.ipynb`](notebooks/05_boptest_counterfactual_validation.ipynb) — predict the withheld 25 °C arm from the peak-weather intervention runs.
7. [`06_boptest_weather_transfer.ipynb`](notebooks/06_boptest_weather_transfer.ipynb) — check the frozen selection rule against the predeclared second weather case.
8. [`07_judge_demo.ipynb`](notebooks/07_judge_demo.ipynb) — regenerate the offline interactive evidence page.

New BOPTEST traces are written under `.local/data/`, which is ignored by Git. Notebooks 02 and 03 can use the committed evidence when the emulator is unavailable. Read [Data and setup](docs/data-and-setup.md) before starting the simulator.

## Limits and next work

- Results cover one emulator model, two weather scenarios, two seeds, one 14-day episode per arm, and the tested fixed setpoint grid.
- The second case is one prospective transfer check, not a confidence interval, coverage guarantee, or population-level reliability estimate.
- PCMCI edges reflect conditional time-series associations and may be affected by hidden variables, model structure, and operating schedules.
- Electricity is the BOPTEST cooling plus fan energy reported for these episodes; it is not a whole-building energy or cost estimate.
- Validate against more weather seeds, more building models, occupancy and humidity constraints, actuator dynamics, and ultimately a safely monitored real building before operational use.

## References

- [SNH 2026 AI track](https://snh.hiringspectov.com/tracks/ai/)
- [BOPTEST project and BESTEST Air case](https://github.com/ibpsa/project1-boptest)
- [CausalTwin source repository](https://github.com/neevmodh/causaltwin-hvac)
