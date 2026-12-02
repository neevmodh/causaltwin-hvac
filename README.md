# CausalTwin HVAC

**SNH-AI-01 · SpectoV National Hackathon 2026**

CausalTwin is a proposed digital twin for a simulated office. It aims to predict whether a room will exceed a temperature limit, find the smallest tested reduction in the cooling setpoint that prevents the breach, and report the change in cooling and fan electricity.

**Status.** The project workflow is being built in Jupyter notebooks. BOPTEST runs and project-specific measurements are still pending; no performance result is claimed yet.

## Project documents

| Document | What it covers |
|---|---|
| [Requirements](docs/requirements.md) | Official challenge outputs and what the demo must prove |
| [Architecture](docs/architecture.md) | Data flow, causal discovery, and the what-if model |
| [Data and setup](docs/data-and-setup.md) | Python dependencies, BOPTEST resources, and dataset fields |
| [Validation](docs/validation.md) | Matched runs, minimum-action checks, and energy accounting |
| [Demo and submission](docs/submission.md) | Demo sequence, evidence, and organizer deliverables |

## Local Python setup

Use Python 3.12 and [uv](https://docs.astral.sh/uv/). The dependency list is in `requirements.in` and the resolved versions are in `requirements.txt`. Project analysis and experiment code belongs in the notebooks; each code section is explained in a Markdown cell.

```sh
uv venv --python 3.12
uv pip sync requirements.txt
```

## Notebook workflow

Open `notebooks/` in JupyterLab and run these in order:

1. [`00_project_setup.ipynb`](notebooks/00_project_setup.ipynb) — check Python packages, project settings, and local BOPTEST availability.
2. [`01_boptest_experiments.ipynb`](notebooks/01_boptest_experiments.ipynb) — collect matched BESTEST Air traces (native controller plus four fixed setpoints). Simulation is disabled by default; set `RUN_EXPERIMENTS = True` when BOPTEST is ready.
3. [`02_causal_discovery_and_forecasting.ipynb`](notebooks/02_causal_discovery_and_forecasting.ipynb) — prepare signals, discover candidate lagged links with PCMCI, and score a held-out one-step forecast.
4. [`03_intervention_evaluation.ipynb`](notebooks/03_intervention_evaluation.ipynb) — compare measured temperature and energy across setpoints and select the smallest tested qualifying action.

Generated traces and results are saved under `.local/data/`, which is ignored by Git. Read [Data and setup](docs/data-and-setup.md) before starting BOPTEST.

Use the [BOPTEST BESTEST Air case](https://ibpsa.github.io/project1-boptest/docs-testcases/bestest_air/index.html) to generate the training and evaluation data. Verify a normal run and one setpoint override before relying on the emulator for the demo.

[Official challenge](https://snh.hiringspectov.com/tracks/ai/) · [BOPTEST source](https://github.com/ibpsa/project1-boptest)
