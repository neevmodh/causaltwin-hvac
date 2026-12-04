# Architecture (v2)

**Randomized BOPTEST experiments -> hourly features -> closed-loop check, causal graph and response ensemble -> minimum-intervention search -> frozen decisions -> verification runs of unseen actions.**

1. **Experiments** (notebooks 08, 08b, 08c). Randomized setpoint schedules, daily-window probes including pre-cooling and all-day actions, and fan-fault runs. Each episode is a 14-day, 5-minute BOPTEST run stored as `csv.gz` with a SHA-256 in a manifest.
2. **Closed-loop check.** Two-stage least squares with setpoint-change instruments, compared with naive regression, because the thermostat reacts to temperature.
3. **Causal graph.** PCMCI+ (Tigramite, ParCorr) on hourly data with exogenous nodes (setpoint, setpoint-change event, outdoor temperature, solar, gains) and 30 episode-bootstrap resamples. Versions for the healthy and the faulty plant.
4. **Response model.** Twelve monotone-constrained gradient-boosting models give hourly peak temperature and electricity; a conformal margin from calibration days gives the safe bound.
5. **Search.** Exhaustive over the 16 x 17 x 24 action family. Output: cheapest safe action, or abstain.
6. **Freeze and verify** (notebook 10). Predictions are hashed, decisions committed to git, and only then 19 BOPTEST runs of actions the twin never saw execute (BOPTEST replays identical weather per scenario; see errata).
7. **Site.** Static pages read `twin_model.json` and the evidence files; the browser search is checked against the frozen decisions by `npm run check`.

CPU only; the full engine run takes about six minutes. No language model is used at runtime.

[Tigramite](https://github.com/jakobrunge/tigramite) · [BESTEST Air case](https://ibpsa.github.io/project1-boptest/docs-testcases/bestest_air/index.html)
