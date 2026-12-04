# Video script (target 4:20, limit 4:30)
Record the live site (neevmodh.github.io/causaltwin-hvac) with voice-over. Numbers below are all on the site; do not add others.

1. 0:00 Hook. "A room runs hot. The dashboard says more cooling goes with hotter rooms: correlation +0.96. That is the closed loop lying." (Home page counters)
2. 0:20 Track page. "AI-01 asks for nine things. Three are met cleanly and six with a caveat. We list the caveats." Expand one card.
3. 0:40 Twin lab, Peak day. Holding 26 °C peaks at 26.46 °C and has a 95% chance of exceeding the limit. Click the recommendation: 25 °C for 14 h from 08:00, +13 kWh, chance down to 8%.
4. 1:15 "Which lever matters": 0.5 °C lower helps, two hours longer is negligible, starting two hours earlier hurts (8% → 42%). Then the cost-vs-safety scatter: the nearest cheaper action is not safe.
5. 1:50 Causal graph: naive −0.10 vs IV −0.54. Press play on the streaming monitor for a fault run: airflow goes flat, the pill switches to the fault-aware model, the graph flips to v2. Say that the CUSUM only warns and the flat-airflow rule is specific to a stuck fan.
6. 2:35 BOPTEST Court 1: decisions frozen first. Typical and tight limit safe; fault scenario abstained; peak day missed by 0.10 °C.
7. 3:00 Court 2: after the fixes (group margin 0.65 °C, cost scale), decisions frozen and committed again; 3 of 3 safe, abstention confirmed. Say plainly: same weather as court 1 because BOPTEST ignores the seed, v2.1 costs more electricity, and the blunt 25 °C fix was cheaper on the peak day.
8. 3:35 Evidence explorer: open a trace, "Verify SHA-256 in my browser", show the match and the git timeline.
9. 3:55 Limits in one breath: one room, one knob, unseen actions not unseen weather (eight new windows test weather), stuck-fan-specific detector. Close: third-party emulator, pre-registered, every number traceable.
