# CausalTwin HVAC: project status

**Entry:** SNH'26 · AI track · **SNH-AI-01 CausalTwin** · one-room HVAC on BOPTEST v0.9.0 `bestest_air`.
**Submit by:** 5 Dec 2026 IST (internal target; portal says 6 Dec, Terms say "before 6 Dec").

## Done (v1)
- Real BOPTEST runs: peak (seed 2026) and typical (seed 2027) weather, 5 matched arms each, SHA-256 manifests (`evidence/boptest/`).
- PCMCI/ParCorr candidate graph with two versions, one-step Ridge diagnostic, fixed-grid recommender.
- Freeze-then-reveal transfer check (`prospective_*.json`, `typical_validation.json`).
- Static decision lab on GitHub Pages (`website/dist`).

## In progress (v2, branch `claude/causal-twin-v2`)
Plan: events + excitation data, two-stage physics-structured SCM, drift detection and re-learning, minimum-intervention search with abstention, correlation-only baseline, pre-registered "BOPTEST Court" verification, live what-if site, deck.

| Step | Notebook / path | Status |
|---|---|---|
| W2 data | `notebooks/08_event_experiments.ipynb` | todo |
| W3 engine | `notebooks/09_causal_twin_engine.ipynb` | todo |
| W4 court | `notebooks/10_boptest_court.ipynb`, `evidence/boptest/v2/` | todo |
| W5 site | `website/` | todo |
| W6 deck | `docs/deck/` | todo |

## Rules
- Python lives in `.ipynb` notebooks.
- Every reported number must trace to a committed evidence file. No invented results; losses are reported.
- Keep model predictions and simulator measurements clearly separate.
