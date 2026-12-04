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
Protocol and decisions committed before verification (`court_protocol.json`, `court_decisions.json`, predictions SHA-256 `eee6427430d9...`). Seeds 7001 to 7004, 19 executions of actions the twin never saw. The seed does not change BOPTEST weather, so these replay the training weather; see docs/errata.md.

| Scenario | Twin decision | Measured peak | Verdict |
|---|---|---:|---|
| Peak day, limit 26 C | 25.00 C, 14 h from 08:00 | 26.10 C | violates by 0.10 C (35 min) |
| Typical day, limit 26 C | 25.25 C, 15 h from 08:00 | 25.84 C | safe, +5.0 kWh vs blunt +6.8 kWh |
| Peak day, limit 25 C | 24.00 C all day | 24.84 C | safe, +18.1 kWh |
| Peak day + fan fault | abstain | best action tried 26.68 C | abstention confirmed |

Summary: 3 acted, 2 safe; bound covers measured peak in 4 of 7 twin arms; mean absolute peak error 0.35 C; all 3 "nearest cheaper" actions confirmed unsafe; correlation-only 27 C setting violated in 4 of 4.

## Limits
One simulated room, one emulator. Sample sizes are small (4 verification scenarios). The twin over-predicts extra energy. Nothing here is evidence about real buildings.

## After the court: margin and post-hoc rerun (notebooks 15 and 16)

* The shipped 0.345 C margin covered 82.6% of days on the original held-out episodes and 85.9% on the eight new-weather windows, against the 90% target. Recalibrating on the original plus new-weather calibration residuals does not help (pooled margin 0.288 C, coverage 82.7%), because the new-weather residuals are biased the same way as the test ones (measured peaks run about 0.1 C hotter than predicted). The margin that would have given 90% on the held-out episodes is 0.571 C (0.421 C on the new-weather windows alone).
* With 0.571 C the search picks different actions on three of the four court cases. We executed those picks on the court's own seeds (post-hoc, not pre-registered, because they were chosen after the court result was known): peak day 24.5 C / 15 h: 25.59 C, +12.9 kWh, safe (shipped pick: 26.10 C, +8.2 kWh, violated); typical day 25.0 C / 17 h from 07:00: 25.40 C, +6.8 kWh, safe (shipped: 25.84 C, +5.0 kWh); tight limit 23.5 C all day: 24.50 C, +28.4 kWh, safe (shipped: 24.84 C, +18.1 kWh). The price of 90% coverage is 1.7 to 7.8 kWh more electricity per case. On the typical day the wider pick costs the same +6.8 kWh as the blunt all-day fix.
* One weather seed per case, so this shows the wider margin is plausible, not validated. The shipped twin, its frozen predictions and the court table are unchanged.

## Twin v2.1 and court 2 (notebooks 17 and 18)

Three weaknesses were fixed with rules chosen on part of the data and scored on data they had not seen. The ensemble is unchanged; only the margin, a cost scale and the detector change.

* **Margin.** Pooling all 748 out-of-fit days gives 0.349 C, essentially the shipped value, so sample size was not the problem: coverage differs by weather window (80 to 100%). Leave-one-group-out over 12 groups (original peak and typical calibration and test sets, eight weather windows): the pooled rule averages 90.1% but reaches 90% in only 6 groups (minimum 72.7%); the group-max rule (largest per-group 90% quantile, 0.652 C) averages 97.0%, reaches 90% in 11 groups, minimum 81.8%. Cost: a wider margin, so more electricity.
* **Cost scale.** k = 0.461 fitted on windows 0 to 3 (all-day holds); electricity-effect RMSE on windows 4 to 7 falls from 13.64 to 2.77 kWh. On the court-1 picks it now slightly under-predicts (6.0 / 4.6 / 14.2 kWh predicted vs 8.2 / 5.0 / 18.1 measured).
* **Detector.** Moving the CUSUM threshold using more healthy data only reduced false alarms from 11/32 to 8/32; refitting the fan model on more weather made it worse (15/32). A stuck-fan signature (daily supply-airflow std below half the smallest healthy value, 0.0006) flags 0 of 32 unseen healthy episodes and 0 of 1,664 healthy days, and all 11 fault episodes within 1 day. Caveats: it is specific to a stuck or capped fan, and the nearest healthy day (std 0.0012) is only 2x above the threshold.
* **Court 2** (decisions and protocol committed 17:00:49, results 17:07:50 on 4 Dec 2026): v2.1 picks peak 24.5 C / 16 h (measured 25.31 C, +13.0 kWh), typical 24.75 C / 17 h (25.21 C, +8.6 kWh), tight limit 23.5 C all day (24.50 C, +28.4 kWh): 3 of 3 safe. Fan-fault abstention confirmed (every tried action violated). All three "nearest cheaper" calls unsafe. The v2.0 picks on the same runs: 2 of 3 safe (peak day 26.10 C). The blunt 25 C all-day fix was safe and cheaper than v2.1 on the peak day (+8.5 vs +13.0 kWh).
* **Limits of court 2.** BOPTEST ignores the seed (docs/errata.md), so court 2 replays court-1 weather; the v2.1 margin method was chosen after seeing the court-1 miss. It is a pre-registered re-test of new picks, not a blind test and not evidence of new-weather generalization. The weather evidence is the leave-one-group-out result above.

## A second knob and a second fault (notebook 19, measured, one run per arm, peak-day weather)

Reference: 26 C setpoint held, peak 26.35 C, 85.6 kWh (cooling + fan + heating) over complete days.

| Arm | Peak | Extra kWh | Peak change |
|---|---|---|---|
| Setpoint 25 C all day | 25.57 | +8.5 | -0.78 |
| Supply temp 285 K (12 C) | 26.08 | +40.2 | -0.27 |
| Supply temp 288 K | 26.81 | +3.9 | +0.46 |
| Supply temp 291 K | 26.29 | +2.3 | -0.06 |
| Fan capped 0.7 | 26.08 | +31.9 | -0.27 |
| Fan capped 0.5 | 26.53 | +17.3 | +0.18 |
| Setpoint 25 C + supply 288 K | 26.02 | +11.5 | -0.33 |

* **No second-knob action tried beat the setpoint alone.** The best supply-temperature or fan action cut the peak by 0.27 C for +32 to +40 kWh; the setpoint cut it by 0.78 C for +8.5 kWh. Supply temperature is non-monotone (288 K made the peak worse), and adding it to the setpoint made things worse than the setpoint alone. So on this plant, one knob is not only a simplification: in this probe it was also the best one. This is seven actions, one run each, one weather. It is not a search of the whole second-knob space, and the twin does not model these knobs.
* **The stuck-fan rule does not catch a different fault.** Supply temperature stuck at 27 C from day 3 raised the room 1.4 C above the reference on day 3 and 3.4 C by day 7 (peak 31.7 C), yet the airflow rule flagged only days 6, 7 and 12 (the fan still modulates; those are incidental). A capped fan, whose airflow is flat, is flagged every day from day 3, as designed (fan capped from the start, the 0.7 and 0.5 arms, are flagged too, correctly: flat airflow). The rule is a fan-fault detector, not a general one. A general detector needs a signal tied to the room (twin prediction error); a 1.4 C shift on day 3 is well above the twin's typical 0.2 to 0.5 C daily peak error, but we have not tested a threshold on healthy runs, so we make no detection claim for it.
