# Validation (v2)

All values come from `evidence/boptest/v2/engine_results.json`, `court_results.json` and `graph_versions_v2.json`. Predictions and measurements are kept separate. Source: BOPTEST v0.9.0 `bestest_air`, 300 s steps.

## Data
Randomized setpoint schedules (notebook 08), daily-window probes (08b, 08c), fan-fault episodes, and the original four fixed-setpoint arms from v1, which are held out for testing.

## Engine (notebook 09)
* Closed-loop confound: IV -0.536 (95% CI -0.682 to -0.436) vs OLS -0.103 K per 5-min step per kW; first-stage R2 0.53.
* Conformal peak margin 0.345 C (90% quantile, 176 calibration days). Day-level coverage on held-out episodes: 79.5% (random schedules), 84.1% (window actions); episode-peak coverage 75%. Below the 90% target.
* Held-out v1 arms: peak MAE 0.142 C, energy relative error 13.4%, sign accuracy 100% (8 arms).
* Weather transfer, leave one scenario out (half the training data): train peak, test typical: peak MAE 0.038 C, energy error 188%. Train typical, test peak: 0.378 C, 69%.
* Weather transfer, eight new summer windows (notebooks 13 and 14, 40 new BOPTEST episodes; windows 4 to 7 never used for fitting or calibration). The twin as shipped: daily peak MAE 0.176 C, energy error 22.9%, day coverage of the 0.345 C margin 85.9%, setpoint-drop effect sign accuracy 8 of 8, energy-effect RMSE 13.6 kWh (it over-predicts the electricity cost of lowering the setpoint: about 17 kWh predicted against 10 measured for 25 C). Refit with windows 0 to 3 added: energy-effect RMSE 8.0 kWh, but daily peak MAE rises to 0.214 C and coverage falls to 81.4%. Four test windows, so indicative only. The shipped twin and its frozen predictions were not changed.
* Baselines on 4 constant-setpoint effect cases: sign accuracy twin 1.0, correlation-only 0.0, v1 dose-response 1.0. Peak-effect RMSE 0.219 / 2.872 / 0.187 C. Energy-effect RMSE twin 19.2 vs v1 8.5 kWh.
* Drift: CUSUM thresholds chosen on calibration episodes only. Fan energy: 11 of 11 faults detected, median delay 2 days, 4 of 12 healthy test episodes alarmed. Total energy: 2 of 11 detected, 1 of 12 false alarm.
* Re-learning: fault-aware model peak MAE 0.302 C vs 0.533 C healthy model on 4 held-out fault episodes.

## BOPTEST Court (notebook 10)
Protocol and decisions committed before verification (`court_protocol.json`, `court_decisions.json`, predictions SHA-256 `eee6427430d9...`). Seeds 7001 to 7004, 19 fresh executions.

| Scenario | Twin decision | Measured peak | Verdict |
|---|---|---:|---|
| Peak day, limit 26 C | 25.00 C, 14 h from 08:00 | 26.10 C | violates by 0.10 C (35 min) |
| Typical day, limit 26 C | 25.25 C, 15 h from 08:00 | 25.84 C | safe, +5.0 kWh vs blunt +6.8 kWh |
| Peak day, limit 25 C | 24.00 C all day | 24.84 C | safe, +18.1 kWh |
| Peak day + fan fault | abstain | best action tried 26.68 C | abstention confirmed |

Summary: 3 acted, 2 safe; bound covers measured peak in 4 of 7 twin arms; mean absolute peak error 0.35 C; all 3 "nearest cheaper" actions confirmed unsafe; correlation-only 27 C setting violated in 4 of 4.

## Limits
One simulated room, one emulator. Sample sizes are small (4 verification scenarios). The twin over-predicts extra energy. Nothing here is evidence about real buildings.
