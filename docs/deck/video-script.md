# Video script (target 4:15, limit 4:30)
Record the live site (neevmodh.github.io/causaltwin-hvac) with voice-over. Numbers below are all on the site; do not add others.

1. 0:00 Hook. "A room runs hot. The dashboard says more cooling goes with hotter rooms: correlation +0.96. That is the closed loop lying." (Home page counters)
2. 0:20 Track page. "AI-01 asks for nine things. Four are met cleanly and five with a caveat. We list the caveats." Expand one card.
3. 0:40 Twin lab, Peak day. Holding 26 °C peaks at 26.46 °C and has a 95% chance of exceeding the limit. Click the recommendation: 25 °C for 14 h from 08:00, +13 kWh, chance down to 8%.
4. 1:15 "Which lever matters": 0.5 °C lower helps, two hours longer is negligible, starting two hours earlier hurts (8% → 42%). Then the cost-vs-safety scatter: the nearest cheaper action is not safe.
5. 1:50 Causal graph: naive −0.10 vs IV −0.54. Press play on the streaming monitor for a fault run: the CUSUM crosses the threshold, the pill switches to the fault-aware model, the graph flips to v2.
6. 2:35 BOPTEST Court: decisions frozen first. Typical and tight limit safe; fault scenario abstained; peak day missed by 0.10 °C.
7. 3:05 "After the court" section, said plainly: the margin covered 80 to 86% of days, not 90. The margin for 90% is 0.57 °C; those picks were all safe on the same seeds, but chosen after the fact, so it is plausible, not validated.
8. 3:30 Evidence explorer: open a trace, click "Verify SHA-256 in my browser", show the match. Show the git timeline: protocol 9 minutes before results.
9. 3:55 Limits in one breath: one room, one knob, over-predicts energy cost, 4 of 12 false alarms. Close: third-party emulator, pre-registered, every number traceable.
