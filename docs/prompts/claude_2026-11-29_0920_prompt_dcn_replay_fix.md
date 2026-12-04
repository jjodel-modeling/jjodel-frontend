# Prompt: the scenario replay reads the press's own candidates (fix A)

Prompt-ID: P-2026-11-29-0920
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-29 09:17: fix A launched from the dcn front, with a memo to the simulation front)
Front: dcn
Lane: full (outside the critical zone: `sim/` is not in CLAUDE.md §3.1)
Status: eseguito 2026-11-29 · lane full · 380f2f593

Worktree: `/Users/alfonso/jjodel-w-replay`, branch `dcn-replay`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-replay` on `dcn-replay`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-0920 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground. No push.

## COSA

Option A of `docs/discovery/discovery_2026-11-29_dcn_scenario_replay.md` (commit `5ea3a50bc`). Read its F1-F3 and Fix options first.

1. **Memo to the simulation front, first commit.** Write `docs/ratifiche/claude_2026-11-29_memo_scenario_replay_candidates.md`, addressed to the simulation front (owner of R-SIM and of `simScenarios.ts`, R-SIM-139): the bug, the cause measured in the discovery, the fix this lane makes (A), why not B now (it changes the exported `SimNucleus` interface and is wider than the bug), and that B stays open for them together with `explain` and `enabledElements` (F5). Commit it alone.
2. **The fix.** Export `runCandidates` from `frontend/src/components/editor-v2/sim/simBridge.ts` (today a local function, around line 906; a new export, no existing signature changes; grep that the name is not exported elsewhere). Use it at `frontend/src/components/editor-v2/sim/simScenarios.ts:86` in place of `candidates(run.net, ...)`; drop the `candidates` import only if it becomes unused. Touch nothing else in `sim/`.
3. **Tests.** In `frontend/src/components/editor-v2/sim/__tests__/simScenarios.test.ts`: one DCN case (the drone shape with a static `takeOff` whose precondition is `false` and a `Flying` redefinition): record, replay, `Passed`; show it fails with line 86 restored (throwaway, never committed). One Petri-shape scenario case (record and replay a short run on a place/transition net), so the Petri shape is covered by a run and not only by reading. The 24 existing tests stay green.
4. **Probe.** In `frontend/scripts/probe/dcn-crossing-probe.ts` remove the `knownFailing` flag from C-26; the probe must now give 31/31 (plus any check added by other lanes) with the ψ2 hit at step 27 on replay.

Dev servers of your own on free 30xx ports other than 3000, 3001, 3003, 3005, one at a time; `uptime` before browser runs, wait above 40. If you approach the context ceiling, write the handoff (sections exactly `## Task`, `## Scope`, `## Decisions taken`, `## Evidence`, `## Current diff`, `## Remaining checks`) and stop before it.

## Gates

typecheck, typecheck:scripts, full vitest (the 3 known import reds; `tolerant.test.ts` may flake on timing under load: rerun it alone), hook tests, build, check:docs, check:agents, check:scripts, check:addonly. Non-regression: drone fixture 40/0 with `GV_SAVE` in `/tmp`.

## Hard stop

Commits, each with its own `git add <files>`: the memo; the fix with its tests; the probe; the log entry in `docs/log-inbox/dcn.md`. Stop with `Outcome: hard-stop` and a report (shas, tests with and without the fix, probe table, gates). Wait for the GO.

## RIFERIMENTI

`docs/discovery/discovery_2026-11-29_dcn_scenario_replay.md`; `docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md` §6-§7; R-DCN-22; R-SIM-139.
