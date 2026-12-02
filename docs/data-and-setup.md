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

## Notebook run order

The implementation uses Jupyter notebooks rather than standalone Python source files. Each notebook explains its code cells in Markdown:

1. `notebooks/00_project_setup.ipynb` checks the Python kernel and declared case settings. It does not start a simulation.
2. `notebooks/01_boptest_experiments.ipynb` collects the native controller plus four constant cooling-setpoint arms (26, 25, 24, and 23 °C) for `peak_cool_day`, using the same seed and 300-second step. The 26 °C arm is the declared fixed-setpoint comparison reference; it is not the native controller schedule. Set `RUN_EXPERIMENTS = True` only after the BOPTEST API responds.
3. `notebooks/02_causal_discovery_and_forecasting.ipynb` prepares the traces, runs PCMCI/ParCorr on separate episode arrays, then scores a Ridge one-step forecast with an episode-grouped holdout.
4. `notebooks/03_intervention_evaluation.ipynb` requires all four matched traces and calculates measured peak temperature, time above the project threshold, and cooling-plus-fan electrical energy.

The notebook's 26 °C threshold is a fixed project evaluation threshold, not a regulatory comfort limit. BOPTEST API output fields are saved as received; analysis converts the room and outdoor temperatures from K to °C. Generated traces and metrics are stored in ignored `.local/data/`.

## Start the local BOPTEST service

The archive is saved at `.local/boptest-v0.9.0.tar.gz`. After Docker is available, extract it and follow the upstream compose workflow from that source directory:

```sh
mkdir -p .local/boptest-v0.9.0
tar -xzf .local/boptest-v0.9.0.tar.gz -C .local/boptest-v0.9.0 --strip-components=1
cd .local/boptest-v0.9.0
docker compose up web worker provision
```

The API is then expected at `http://127.0.0.1:80`. Stop it with `docker compose down` in the same directory. The service has not been launched or checked from this workspace yet because Docker was unavailable during notebook setup.

[Official field reference](https://ibpsa.github.io/project1-boptest/docs-testcases/bestest_air/index.html)
