# Run ownership (S2): a model's run ends with its last pill

Prompt-ID: P-2026-12-10-1501
Chat: C-2026-12-10-1315
Front: simulator
Lane: full (two-phase: Phase 1 delta check with report and hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-10 · lane full · 9701d2430 · log entry in docs/log-inbox/sim-run-ownership.md
Depends: none (independent of P-2026-12-10-1500)
Request: https://claude.ai/code/session_01DQt9R41VBFzML3yyoUgmU6 · Alfonso, chat C-2026-12-10-1315, 2026-12-10 14:56 «Confermo le tue raccomandazioni» (R-LN-5)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
Worktree: `~/jjodel-w-runown`, branch `sim-run-ownership`, cut from `alfonso-frontend-jjtl` at the commit that adds this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: nothing in CLAUDE.md §3.2 may be modified; if Phase 1 finds that one must be, stop and ask. Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-10-1501 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks. No push, no merge. Time limit 90 minutes.

## Context (do not redo the analysis)

The discovery `docs/discovery/discovery_2026-12-10_language_navigator_run_pill.md` (P-2026-12-10-1322, commit `12f539668` on branch `language-navigator-discovery`; read it with `git show`) found, §C4: the run is kept per model in module maps outside Redux (`simRunState.ts`: `runs` at `:150`, `views` `:180`, `pendings` `:160`, `policies` `:148`; R-SIM-13), but every mounted `SimulationPanel` clears its model's run on unmount (`SimulationPanel.tsx:569-573`, `simClear` at `simRunState.ts:596-601`, intent stated at `simRoleStatus.ts:318-319`). With two canvas tabs on one model (R-MT), closing one ends the run shown in the other. The panel's `rdv` mode (`SimulationPanel.tsx:453`), `open`, inspector and board flags are local to each instance. R-LN-5 decides: the run ends when the last pill of that model unmounts, or on explicit Stop; the Run/Debug/Verify mode and the open state are kept per model. This lane implements slice S2 of the discovery's §8 and must land before the pill is mounted anywhere else (S4).

## What

1. A per-model mount count in `simRunState.ts`: each `SimulationPanel` registers on mount and unregisters on unmount; the run of a model (and its pending, view and policy entries that today die with it) is cleared only when the count of that model reaches zero. Changing `modelid` on a mounted panel unregisters from the old model and registers on the new one. Explicit Stop and Reset keep their current behaviour.
2. The `rdv` mode and the `open` state kept per model in the same module (or the place Phase 1 finds more fitting), so two panels of one model show the same mode and open state. Inspector and board flags stay local unless Phase 1 shows a reason to lift them; say which.
3. Unit tests: two mounts of one model, unmount one, run survives; unmount both, run cleared; `modelid` change; Stop with two mounts; `rdv` shared between two mounts.
4. Smoke on two canvas tabs of the same model (Split Right): start a run, close one tab, the other keeps it; and on the IR viewpoint the discovery lists under §D1.

## Where

Expected: `simRunState.ts`, `SimulationPanel.tsx`, their tests, and possibly `simRoleStatus.ts` for the stated intent comment. Phase 1 lists every file; any other is a question.

## How

- Read `CLAUDE.md`, `docs/PROTOCOL.md`, R-LN-5 and the R-SIM rows on run state (R-SIM-5, R-SIM-13) in `docs/decisions.md`, the discovery §C3, §C4, §D1, and the latest entries of `docs/claude-code-log.md` first.
- **Phase 1** (read-only): confirm §C4 at this commit, list every reader of `runs` / `views` / `pendings` / `policies` that assumes a clear on unmount, design the count API in TypeScript, and save the report as `docs/discovery/discovery_2026-12-10_sim_run_ownership.md` (suffix `_N` if taken): goal, files read with full paths, findings, API, file list, risks (React StrictMode double mount included), questions. Commit only the report. **HARD STOP**.
- **Phase 2** (on GO with this Prompt-ID): point edits, no refactoring, no renames, no new dependency. `npm run build` and the unit tests must pass; smoke as in What 4, with crops for the visual check. Commit with pathspecs only, `fix: a model's run ends with its last pill (R-LN-5)`, and add the log entry in the canonical format.

## References

- R-LN-5, R-SIM-5, R-SIM-13 in `docs/decisions.md`
- Discovery §C3, §C4, §D1, §8 S2 (`12f539668`)
