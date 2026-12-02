# Architecture

**Emulator readings and events → validated replay batches → learned graph and forecast → candidate comparison → recommendation → independent emulator verification.**

1. Collect fixed-interval records with Python and HTTPX. Align readings and events with pandas. Preserve episode boundaries and timestamps.
2. Use Tigramite PCMCI with ParCorr for candidate lagged relationships on comparable continuous channels. Refit on new batches and record graph versions. Treat learned edges as hypotheses because thermostat feedback can make cooling and high temperature appear together.
3. Use scikit-learn Ridge with lagged inputs to estimate room temperature and electrical power. Train with varied setpoints so the model observes controlled changes. Simulate candidate adjustments only within tested conditions.
4. Search a declared grid of cooling reductions. Choose the smallest candidate that meets the temperature limit. Report unsupported conditions when no candidate qualifies or the evidence is weak.
5. Use Streamlit, Plotly, and NetworkX to show the actual graph and compare forecast and emulator outcomes.

Python analytics run on CPU. BOPTEST supplies the independent simulator. The eventual app will operate on simulated equipment.

[Tigramite](https://github.com/jakobrunge/tigramite) · [BESTEST Air case](https://ibpsa.github.io/project1-boptest/docs-testcases/bestest_air/index.html)
