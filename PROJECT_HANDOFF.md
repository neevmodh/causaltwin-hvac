# CausalTwin HVAC: project status

**Entry:** SNH'26 · AI track · **SNH-AI-01 CausalTwin** · one simulated room on BOPTEST v0.9.0 `bestest_air`.
**Live site:** https://neevmodh.github.io/causaltwin-hvac/ · **Repo:** https://github.com/neevmodh/causaltwin-hvac (public, MIT)
**Submit by:** 5 Dec 2026 IST (portal says 6 Dec).

## Status: code complete
Notebooks 00-19, evidence under `evidence/boptest/v2/`, nine-page site, deck (`docs/deck/`), video script. CI (`npm run check`) re-hashes every evidence file and checks the browser against the frozen decisions.

## Headline results (all measured; see docs/validation.md)
- Closed-loop confound: naive -0.10 vs instrumental-variable -0.54 K per kW.
- Court 1 (v2.0, 19 runs): 2 of 3 picks safe, abstention confirmed; peak-day pick missed by 0.10 C.
- Court 2 (v2.1, 18 runs): 3 of 3 safe, abstention confirmed, higher electricity.
- Weather transfer (8 unseen windows): peak error 0.18 C, effect sign 8 of 8.
- Stuck-fan detector: 11/11 faults, 0/32 healthy false switches.

## Known limits (stated everywhere)
One room, one control knob (no second knob beat the setpoint in notebook 19); BOPTEST ignores the seed so courts test unseen actions, not unseen weather (docs/errata.md); v2.1 margin chosen after the court-1 miss; stuck-fan rule misses a stuck supply temperature; one weather group at 82% coverage.

## Your steps (only you can do these)
1. Replace {{NAME}}, {{PID}} and {{REG}} in `docs/deck/deck.html` (slides 1 and 12), regenerate the PDF:
   `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf=docs/deck/CausalTwin_deck.pdf file://$PWD/docs/deck/deck.html`
2. Upload the PDF to Google Drive, share "anyone with the link".
3. Record the video (at most 4:30) from `docs/deck/video-script.md`.
4. Submit on the portal with the repo URL, live URL, Drive link and video.
See `docs/submission.md`.
