# CausalTwin HVAC

**SNH-AI-01 · SpectoV National Hackathon 2026**

CausalTwin is a proposed digital twin for a simulated office. It aims to predict whether a room will exceed a temperature limit, find the smallest tested reduction in the cooling setpoint that prevents the breach, and report the change in cooling and fan electricity.

**Status.** Repository setup and design. The application, project dataset, and paired emulator measurements are pending.

## Project documents

| Document | What it covers |
|---|---|
| [Requirements](docs/requirements.md) | Official challenge outputs and what the demo must prove |
| [Architecture](docs/architecture.md) | Data flow, causal discovery, and the what-if model |
| [Data and setup](docs/data-and-setup.md) | Python dependencies, BOPTEST resources, and dataset fields |
| [Validation](docs/validation.md) | Matched runs, minimum-action checks, and energy accounting |
| [Demo and submission](docs/submission.md) | Demo sequence, evidence, and organizer deliverables |

## Local Python setup

Use Python 3.12 and [uv](https://docs.astral.sh/uv/). The dependency list is in `requirements.in` and the resolved versions are in `requirements.txt`.

```sh
uv venv --python 3.12
uv pip sync requirements.txt
```

Use the [BOPTEST BESTEST Air case](https://ibpsa.github.io/project1-boptest/docs-testcases/bestest_air/index.html) to generate the training and evaluation data. Verify a normal run and one setpoint override before relying on the emulator for the demo.

[Official challenge](https://snh.hiringspectov.com/tracks/ai/) · [BOPTEST source](https://github.com/ibpsa/project1-boptest)
