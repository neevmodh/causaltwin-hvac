# Architecture

**Emulator readings and control events → validated matched replays → updated candidate graph and bounded what-if estimate → minimum-grid decision → withheld and second-weather replay checks.**

1. Collect fixed-interval records with Python and HTTPX. Align readings and events with pandas. Preserve episode boundaries and timestamps.
2. Use Tigramite PCMCI with ParCorr for candidate lagged links on comparable continuous channels. Two graph versions add a training episode and record which links persist. These links remain hypotheses because thermostat feedback and weather can create associations.
3. Use a Ridge one-step room forecast as a diagnostic. For the BOPTEST intervention decision, estimate the episode-level response from matched 26 °C and 24 °C arms, with a 23 °C extrapolation residual as a warning margin. The separate synthetic notebook learns and tests a recursive trajectory twin on unseen weather seeds. Do not present the one-step score as a trajectory validation.
4. Search the declared 26/25/24/23 °C grid. On peak weather, reveal the withheld 25 °C arm after a retrospective prediction. For the second weather case, freeze the slope and margin first, measure only the new 26 °C reference, record a decision, then reveal all candidate arms. Report no action if the reference qualifies and abstain if no estimate qualifies.
5. Use Plotly and NetworkX in the notebooks and an offline HTML demo to show traces, the graph, predictions, measured outcomes, and signed electricity differences.

Python analytics run on CPU. BOPTEST supplies an independent simulated building. The current evidence covers two weather cases in one virtual room; it does not validate a live-building control policy.

[Tigramite](https://github.com/jakobrunge/tigramite) · [BESTEST Air case](https://ibpsa.github.io/project1-boptest/docs-testcases/bestest_air/index.html)
