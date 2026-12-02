# Data and setup

## Emulator

Use BOPTEST v0.9.0 and its `bestest_air` test case. The upstream release provides the emulator source, case documentation, and published baseline KPIs. The local runtime follows upstream's Docker or Podman setup. The public hosted endpoint previously failed certificate verification from this workspace, and the local Docker daemon was unavailable during the research check. Runtime and paired data collection still need verification.

[Release v0.9.0](https://github.com/ibpsa/project1-boptest/releases/tag/v0.9.0) · [Upstream runtime instructions](https://github.com/ibpsa/project1-boptest/tree/v0.9.0) · [Published baseline](https://github.com/ibpsa/project1-boptest/blob/master/baselines/csv/df_kpi_bestest_air.csv)

## Dataset to collect

| Record | Fields |
|---|---|
| Telemetry | Episode ID, simulation time, room and outdoor temperature, cooling and fan electrical watts, and applied setpoint |
| Events | Episode ID, time, event type, requested setpoint, activation flag, and reason |
| Run manifest | Emulator version, scenario, seed, warm-up, sample interval, control policy, and split |

Use `zon_reaTRooAir_y` for room temperature, `fcu_reaPCoo_y` and `fcu_reaPFan_y` for electrical watts, and `con_oveTSetCoo_u` with its activation flag for the cooling setpoint. Temperature API values are in kelvin. Keep full episodes and all paired arms together when splitting training, development, and evaluation.

[Official field reference](https://ibpsa.github.io/project1-boptest/docs-testcases/bestest_air/index.html)
