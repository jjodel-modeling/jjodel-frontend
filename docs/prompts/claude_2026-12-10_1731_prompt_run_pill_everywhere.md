# Pill as execution surface in every tab, derivations out of the pill (S4)

Prompt-ID: P-2026-12-10-1731
Chat: C-2026-12-10-1315
Front: simulator
Lane: full (two-phase: Phase 1 delta check with report and hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-10 · lane full · 81fff9605 · merged ee539edc1 (P-2026-12-10-2106, resolved: ebnfDelta timeout under load) · log entry in docs/log-inbox/run-pill-everywhere.md
Depends: P-2026-12-10-1501 (merged 3043a9ca0) and P-2026-12-10-1730 (S3) merged on the trunk; do not launch before
Request: https://claude.ai/code/session_01DQt9R41VBFzML3yyoUgmU6 · Alfonso, chat C-2026-12-10-1315, 2026-12-10 17:27 «vai» on S3 and S4
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
Worktree: `~/jjodel-w-runpill`, branch `run-pill-everywhere`, cut from `alfonso-frontend-jjtl` at the trunk commit that contains the S3 merge. Model and tier as pinned (RC-16). No critical-zone go-ahead: nothing in CLAUDE.md §3.2 may be modified. Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-10-1731 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks. No push, no merge. Time limit 120 minutes.

## Context (do not redo the analysis)

Decisions R-LN-5, R-LN-7 and R-GEN-45 in `docs/decisions.md`. Discovery `docs/discovery/discovery_2026-12-10_language_navigator_run_pill.md` (commit `12f539668`) §C1..C5. S2 is on the trunk: per-model mount tokens, shared Run/Debug/Verify mode and open state, lead pill for the auto clocks (`simRunState.ts`, `SimulationPanel.tsx`); its inbox `docs/log-inbox/sim-run-ownership.md` holds the ticket "stale status lines in the second pill" assigned to S4. S3 is on the trunk: the language chip and the `jjodel:language-navigate` listener.

## What

Slice S4:

1. Mount the Simulation pill in the M1 Text tab, with a textual placement rule (bottom left of the Monaco host; no palette, no minimap; discovery §C2). The Text tab already observes the run (`useSimVersion`, `getSimOlText`).
2. The pill is execution only (R-LN-7): the M2 "Simulation roles" face moves to the navigator's Semantics entry (the chip of S3 opens it), and metamodel canvases show no pill. A verb whose language has no semantics shows disabled with the reason, never hidden.
3. Derivations leave the pill (R-GEN-45): «Export to nuXmv…» moves to the navigator (an output action of the language), the nuXmv fallback text in `nuxmvClient.ts:15` moves with it; the «Code» pill (`CodegenSlot`) is replaced by the navigator's generator entries opening the generator tab. «Load counterexample…» stays in the pill, since it starts a run.
4. Close the S2 ticket: every mounted pill of a model refreshes its status lines when the run changes, so a Reset or a step in one pill shows in the other. Phase 1 states how this squares with R-SIM-36 and, if it needs an amendment, stops for Alfonso.

## Where

Phase 1 lists every file. Expected: `SimulationPanel.tsx`, `simRoleStatus.ts`, `EditorV2.tsx` (mount sites), `TextualTab.tsx`, `CodePanel.tsx` or `CodegenSlot`, `nuxmvClient.ts`, the S3 chip or listener for the new entries, tests.

## How

- Read `CLAUDE.md`, `docs/PROTOCOL.md`, R-LN-5, R-LN-7, R-GEN-45, R-SIM-36 in `docs/decisions.md`, the discovery, the S2 and S3 reports and inbox entries, and the latest entries of `docs/claude-code-log.md` first.
- **Phase 1** (read-only): confirm §C1..C5 at this commit, design the textual placement and the moves, list files, and save the report as `docs/discovery/discovery_2026-12-10_run_pill_everywhere.md` (suffix `_N` if taken). Commit only the report. **HARD STOP**.
- **Phase 2** (on GO with this Prompt-ID): point edits, no refactoring, no renames, no new dependency. Build and tests green. Smoke: a Tiny model with graphical and textual tabs split, Debug started from the Text tab and observed on the canvas, Reset in one pill seen in the other; a metamodel canvas without pill; Export to nuXmv from the navigator. Crops kept in the lane folder. Commit by pathspec, `feat: run pill in every tab, derivations to the navigator (S4)`, log entry, Status line flipped. Then stop: the merge waits for Alfonso's visual check.

## References

- R-LN-5, R-LN-7, R-GEN-45, R-SIM-36 in `docs/decisions.md`
- Discovery §C1..C5, R1, R6, §8 S4 (`12f539668`); S2 and S3 reports
