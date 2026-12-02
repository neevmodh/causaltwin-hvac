# Challenge requirements

CausalTwin ingests HVAC time-series readings and events, learns and updates a graph of candidate causal relationships, simulates a change, and recommends the smallest tested intervention supported by the evidence.

| Required output | Planned evidence |
|---|---|
| Working causal engine | Replay temperature, weather, controller readings, and setpoint events |
| Dynamic causal graph | Refit on comparable replay batches and display edge, lag, and stability changes |
| What-if simulator | Predict temperature and electricity use under each candidate adjustment |
| Intervention recommender | Show the smallest qualifying setpoint reduction, zero if already compliant, or why the system withheld a recommendation |
| Confidence and explanation | Show the evidence, assumptions, prediction error, and reason the action qualified |
| Data-backed demo | Compare predicted and actual outcomes from independent emulator replays |

Scope the first version to one virtual office, one cooling setpoint, and an occupied analysis window. Declare the room temperature limit and candidate grid before evaluation.

[Official brief](https://snh.hiringspectov.com/tracks/ai/) · [Judging rubric](https://snh.hiringspectov.com/rules/)
