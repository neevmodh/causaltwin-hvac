# Errata

## BOPTEST's `seed` does not change the weather (found 4 Dec 2026, after the first court)

**What we claimed.** The court used "fresh BOPTEST runs with seeds (7001 to 7004) no training episode used", and the README, site and deck called them "fresh runs".

**What is true.** In this BOPTEST setup the `seed` parameter of `/scenario` has no effect on the weather or the plant response. Verified by comparing traces: the 26 C reference arm of court 1 (seed 7001) and of court 2 (seed 7101) match to 0.0 in outdoor temperature, solar radiation, room temperature and cooling power. All peak-scenario episodes (training, probes, test, both courts) start at day 282 and share identical weather; all typical-scenario episodes share another.

**What follows.**
* The court tests **actions the twin never saw**, in weather it had seen under other setpoints. It does not test unseen weather. The pre-registration (protocol and decisions committed before results) is unaffected.
* The "held-out" test episodes in notebooks 09 and 11 are unseen setpoint schedules, not unseen weather. Their coverage figures describe that.
* Unseen weather is tested only in notebooks 13 and 14 (eight new start days, none overlapping the scenarios), which is where the transfer numbers come from.
* The committed `court_protocol.json` keeps its original `seeds_note` wording; this file is the correction.
* Court results are deterministic: the v2.0 peak-day pick measured 26.10 C in both courts.
