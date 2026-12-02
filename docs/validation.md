# Validation

First verify a native-controller run and a changed-setpoint run. Capture temperature, actual setpoint, and power for both. Then freeze the room limit, time window, recovery interval, and candidate grid.

- Reset each candidate to the same starting state, warm-up, weather, and occupancy. Compare with the native controller and a fixed adjustment.
- Verify the selected action on held-out episodes. To claim the minimum on the grid, check every smaller candidate on the same episode.
- Report peak temperature, minutes above the limit, supported recommendations, and forecast error. A baseline already under the limit should yield zero adjustment.
- Integrate cooling electrical watts plus fan electrical watts over the same elapsed interval. Divide watt-seconds by 3,600,000 for kWh. Report the signed difference from baseline.
- Keep saved trace data, per-case outcomes, fixture hashes, and runtime measurements alongside the evaluation.

[Case measurements](https://ibpsa.github.io/project1-boptest/docs-testcases/bestest_air/index.html)
