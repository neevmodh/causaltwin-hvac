# Validation

The native-controller and changed-setpoint pilot passed on the local BOPTEST v0.9.0 API. Two complete 14-day weather cases are now preserved in `evidence/boptest/`, with a fixed 26 °C project limit and a 26/25/24/23 °C candidate grid. The fixed 26 °C override is the action comparison anchor; the native controller has its own schedule.

- Reset each candidate to the same starting state, warm-up, weather, and occupancy. Compare with the native controller and a fixed adjustment.
- Verify the selected action on held-out episodes. The peak-weather 25 °C comparison is retrospective; the typical-weather rule and decision were saved before its candidate arms were read. To claim the minimum on the grid, check every smaller candidate on the same episode.
- Report peak temperature, minutes above the limit, supported recommendations, and forecast error. A baseline already under the limit should yield zero adjustment. The notebooks include direct zero-action and abstention policy checks; no observed BOPTEST case in this evidence required either branch.
- Integrate cooling electrical watts plus fan electrical watts over the same elapsed interval. Divide watt-seconds by 3,600,000 for kWh. Report the signed difference from baseline.
- Keep saved trace data, per-case outcomes, fixture hashes, and runtime measurements alongside the evaluation.

[Case measurements](https://ibpsa.github.io/project1-boptest/docs-testcases/bestest_air/index.html)
