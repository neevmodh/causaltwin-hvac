# Challenge requirements

CausalTwin ingests HVAC time-series readings and events, learns and updates a graph of candidate causal relationships, simulates a change, and recommends the smallest tested intervention supported by the evidence.

| Required output | Current evidence |
|---|---|
| Working causal engine | Ten matched BOPTEST replays with room, weather, cooling/fan electricity, and applied setpoint control fields |
| Dynamic causal graph | PCMCI graph versions over two training batches, with per-edge lag and persistence; candidate links are labeled as hypotheses |
| What-if simulator | Bounded BOPTEST dose-response prediction of peak temperature and electricity; separate disclosed synthetic trajectory twin with unseen-weather tests |
| Intervention recommender | Fixed-grid minimum tested against every smaller action in two BOPTEST weather cases; zero-action and abstention policy branches checked in the notebook |
| Confidence and explanation | One-residual warning margin, signed prediction errors, source hashes, model limits, and reason the action qualified |
| Data-backed demo | Offline interactive page with predicted and measured outcomes, raw CSV links, and a frozen second-weather decision |

The current scope is one virtual office, one cooling setpoint, and the full 14-day scenario window. The 26 °C room limit and candidate grid were declared before the runs. The limit is a project test criterion, not a building-code threshold.

[Official brief](https://snh.hiringspectov.com/tracks/ai/) · [Judging rubric](https://snh.hiringspectov.com/rules/)
