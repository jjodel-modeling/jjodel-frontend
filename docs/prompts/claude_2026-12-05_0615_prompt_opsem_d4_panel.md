# D4 in the panel: «Export to nuXmv…» and «Load counterexample…», replay with initial values (lane L6b)

Prompt-ID: P-2026-12-05-0615
Chat: C-2026-12-05-0140
Status: eseguito 2026-12-05 · lane sim-opsem-d4 · 5d7bf57ac
Lane: full (panel menu and scenario replay, no critical zone)
Depends (this worktree is cut from `sim-opsem-text`, which already holds the trunk and L5; it is being merged into the trunk now): the OL run in the panel (P-2026-12-05-0426, R-SIM-153), the pure D4 part (P-2026-12-05-0450, `frontend/src/model/objectLayer/counterexample.ts`, `olSmvExport.ts`, `ScenarioRecord.initial` and `.loop`, R-SIM-154), the text run (P-2026-12-05-0522). Memo D4; report `docs/discovery/discovery_2026-12-05_opsem_simulator.md` §3.5, §3.6 item 5.
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
Front: simulator

Note: Alfonso suspended the ownership rules for tonight (2026-12-05 02:07) and delegated the UI choices; every `Recommended:` is adopted; UI choices provisional.

## COSA

In the overflow menu of the Simulation panel's M1 face, only for an OL run: «Export to nuXmv…» downloads `<model>.smv` from `olSmvExport.ts` (the name table in the comment header); «Load counterexample…» opens a small dialog (paste area plus file picker) for nuXmv's text trace, converts it with `counterexample.ts` against the current run's program and name table, and saves it as a scenario named after the refuted property line if present, otherwise «Counterexample N». Replaying a scenario that has `initial` gives those values to the Reset chooser instead of asking or drawing (replacing the random draw L2 uses for replay); `loop` is shown as a marker on the timeline/slider at that step. Errors in the trace (unknown names, wrong program) are reported in the dialog, never as a thrown exception.

## DOVE

`frontend/src/components/editor-v2/sim/SimulationPanel.tsx` (menu items, dialog mount), a new small dialog component beside `SimInputDialog.tsx` (name checked unused), `simScenarios.ts` (replay with `initial`), `simBridge.ts` (the Reset chooser takes recorded initials), the slider marker, tests. Nothing in `model/` except read-only use.

## COME

- Short Phase 1: `docs/discovery/discovery_2026-12-05_opsem_d4_panel.md` (menu, scenarios, replay path, the chooser L2 added, with file:line; risks; questions with `Recommended:`). Commit, then Phase 2 in cascade.
- Tests: loading the `gcd` free-initials counterexample fixture (`frontend/src/model/objectLayer/__tests__/fixtures/counterexample/gcd_free.cex.txt`) yields a scenario whose replay starts from its initial values and follows its steps to the lasso; export gives the same text as `olSmvExport` for the run's program; a malformed trace reports an error. Mutations killed on assertions.
- Visual check on a probe at a free port (not 3000, 3001, 3003): the menu items, the load dialog with a pasted trace, the replayed scenario at its loop marker; crops to `docs/discovery/crops/opsem_d4_panel_*.png`, committed.
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build, tests on `src/components/editor-v2/sim`, `src/model/simulation`, `src/model/objectLayer`. Pre-existing reds (check:docs log debt; check:addonly from 441b28217; vitest dataManagerPicker NAV2 and two dcnToEsm): note, do not fix.
- No subagents, no background tasks; `git add <files>`; commit `feat(sim): export to nuXmv and load counterexamples in the panel (D4, P-2026-12-05-0615)`; log entry; flip Status (do not forget it: the merge refuses otherwise). Seal a handoff before the context ceiling.
- Final line: `Outcome: done | hard-stop | question | blocked`.
