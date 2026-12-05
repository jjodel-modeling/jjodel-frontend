# Running on the text: current statement and variable values in the Text tab and on the canvas (lane L5)

Prompt-ID: P-2026-12-05-0522
Chat: C-2026-12-05-0140
Status: eseguito 2026-12-05 · lane sim-opsem-text · f84869ac3
Lane: full (textual tab and sim readers, no critical zone)
Depends: the OL run in the panel (lane L2, P-2026-12-05-0426, `simOlRuns.ts`, `startOlRun`; this worktree is cut from its branch `sim-opsem-panel`, being merged into the trunk now), the Semantics mode (P-2026-12-05-0343). Report `docs/discovery/discovery_2026-12-05_opsem_simulator.md` §3.4, §3.6 item 6, §4 L5.
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
Front: simulator

Note: Alfonso suspended the ownership rules for tonight (2026-12-05 02:07) and delegated the UI choices; every `Recommended:` of the report is adopted; the UI choices are provisional.

## COSA

While a model has an OL run, its Text tab shows the run read-only: the current statement (the M1 element `pc` points to) highlighted with a whole-line background and a glyph-margin arrow (class `textual-tab__sim-current`, name checked unused), and after each variable declaration an inline decoration with its current value (`= 12`), emphasized for one step when the last step wrote it. The highlight follows the configuration the panel shows (slider, step back), through an exported shown-configuration reader in `simRunState.ts` (create it if L2 did not) and the `OlRunText` registry; it reveals the current statement only when outside the viewport. On the canvas, the current statement's node gets the run highlight through a reader twin of `getSimDcnNode`. Also fix the placement noted by P-2026-12-05-0343: when opened by `jjodel:open-semantics` or for a run, the Text tab opens beside the canvas (`open-beside`), not as a third tab.

## DOVE

`frontend/src/codegen/textual/ui/TextualTab.tsx` and `.scss` (tokens from `styles/tokens/`), `frontend/src/codegen/textual/ui/openTextualTab.tsx` and placement helper for the beside fix, `frontend/src/components/editor-v2/sim/simRunState.ts`, `simOlRuns.ts`, the canvas reader file DCN uses, tests. Read `TextualTab.tsx` with offset/limit; minimal diff.

## COME

- Phase 1: `docs/discovery/discovery_2026-12-05_opsem_text_run.md` (decorations and subscriptions today with file:line, the shown-configuration reader, the DCN canvas card reader, the placement logic, risks, questions with `Recommended:`). Commit, then Phase 2 in cascade.
- Tests: the decoration set for a given configuration (pure function from spans plus configuration to ranges and labels); step back moves the highlight; values update. Mutations killed on assertions.
- Visual check on a probe at a free port (not 3000, 3001, 3003): Tiny `gcd` with the Text tab beside the canvas, crops at Reset, mid-run and Terminated to `docs/discovery/crops/opsem_text_run_*.png`, committed.
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build, tests on `src/codegen/textual`, `src/components/editor-v2/sim`. Pre-existing reds (check:docs log debt; check:addonly from trunk commit 441b28217; vitest dataManagerPicker NAV2 and two dcnToEsm): note, do not fix.
- No subagents, no background tasks; `git add <files>`; commit `feat(sim): the OL run on the text and the canvas (P-2026-12-05-0522)`; log entry; flip Status. Seal a handoff before the context ceiling.
- Final line: `Outcome: done | hard-stop | question | blocked`.
