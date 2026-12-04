# Track AI-01 CausalTwin: requirements and where each is met

**The brief.** Ingest HVAC time-series readings and events, learn and update a graph of causal relationships, simulate a change, and recommend the smallest effective intervention, with confidence and an explanation. Judged on Technical 25, Innovation 20, Impact 20, UX 15, Scalability 10, Demo 10.

| Required output | v2 implementation | Evidence |
|---|---|---|
| Working causal engine | Notebook 09: hourly features, instrumental-variable closed-loop check, PCMCI+ graph, monotone response ensemble | `evidence/boptest/v2/engine_results.json`, 99 hashed episodes |
| Dynamic causal graph | PCMCI+ with 30 episode-bootstrap resamples, version 1 (healthy) and version 2 (after the fan fault); edge strength and stability | `graph_versions_v2.json`, [graph page](../website/dist/graph.html) |
| Events | 10,320 events logged: setpoint changes, fan-fault starts, and detected occupancy, heat-wave onset and cooling saturation. Setpoint changes and the internal-gain signal enter the graph as nodes. | `events_all.csv` |
| What-if simulator | Predicts hourly peak temperature and cooling-plus-fan electricity for any daily setpoint window (setpoint, start hour, length) | `twin_model.json`, [lab page](../website/dist/lab.html) |
| Minimum effective intervention | Search over 16 setpoints x 17 start hours x 24 lengths; cheapest action whose safe bound meets the limit; abstains if none | `court_decisions.json`, notebook 09 |
| Confidence | Conformal margin 0.35 C (coverage 80 to 84% vs 90% target) plus a calibrated chance of exceeding the limit (calibration error 0.026). Twin v2.1 uses a margin that must hold in every weather group (0.65 C; leave-one-group-out coverage at least 90% in 11 of 12 groups) | `engine_results.json`, `probability_calibration.json`, `twin_v21_calibration.json`, notebooks 11 and 17 |
| Explanation | Template over the twin's own numbers: baseline peak, chosen action, safe bound, and the nearest cheaper action that is unsafe | lab page |
| Drift and re-learning | Streaming monitor: a stuck-fan airflow signature switches to graph v2 and a fault-aware model (11 of 11 faults, median 1 day, 0 of 32 unseen healthy runs flagged); CUSUM only warns (4 of 12 healthy). Peak error 0.53 to 0.32 C on held-out runs | `stream_replay.json`, notebooks 12 and 17, [graph page](../website/dist/graph.html) |
| Independent verification | Pre-registered court: decisions committed first, then 19 BOPTEST runs of actions the twin never saw (same weather as training; see errata) | `court_protocol.json`, `court_results.json` |
| Data-backed demo | Seven-page static site with predictions beside measurements, an evidence explorer that re-verifies hashes in the browser | [evidence page](../website/dist/evidence.html) |

Weather: the twin was also scored on eight unseen summer windows (23% energy error, effect signs 8 of 8); see `weather_transfer_v2.json`.

Scope: one virtual office (BOPTEST bestest_air), one cooling setpoint, 14-day scenarios. The 26 C limit is a project test criterion, not a building-code threshold.

[Official brief](https://snh.hiringspectov.com/tracks/ai/) · [Judging rubric](https://snh.hiringspectov.com/rules/)
