# Prompt: DCN binding resolves enumeration literals (slice f0)

Prompt-ID: P-2026-12-01-0925
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (Alfonso, 2026-12-01 09:14: «decidi tu in /lane auto» on the questions of the trace oracle discovery; the chat chose the core fix)
Status: da eseguire
Lane: full (two-phase, Phase 2 in cascade after the report)
Depends: P-2026-12-01-0710
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnenum`, branch `dcn-enum-literal`, cut from `alfonso-frontend-jjtl` at the commit
that adds this prompt or later. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop
and say so. Read `CLAUDE.md`, the last entries of `docs/claude-code-log.md` and `docs/log-inbox/dcn.md`, decision
R-DCN-66 in `docs/decisions.md`, and finding 6b of `docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md`.

No subagents, no background tasks. One probe or test run per tool call. Commit as soon as the gates are green.

## COSA

The trace oracle found a real DCN defect (report 6b, measured in the app with `startRun(..., buildEvalContext, 4242)`):
on the ranged drone every sensor operation halts with `action-defect` «'self.status := SensorStatus.Fault': 'Fault'
does not exist» (and «'OK' does not exist» for `reset`). `SensorStatus` is an M1 object of the UML model; the DCN
context (`dcnHandles.ts` about 267, over the frozen record of `guardContext.ts` about 133-153) binds it as an instance
handle whose properties are its slots, so `.Fault` is absent. The generated ESM fires the same step with the string
`"Fault"` (R-DCN-60), so the two are not bisimilar.

Fix, per R-DCN-66: in the DCN binding, `E.L` where `E` is a UML-level Enumeration of the model and `L` one of its
literals evaluates to the literal's name as a string, the value the slots already store (initial `'OK'`). Both
`self.status := SensorStatus.Fault` and the guard `self.status == SensorStatus.OK` must work, and must agree with
`'Fault'` / `'OK'`. An unknown literal keeps a clear defect naming the enumeration and the literal.

## DOVE

Only under `frontend/src/model/dcn/` (expected: `dcnHandles.ts` and a test under `frontend/src/model/dcn/__tests__/`).
`guardContext.ts`, `frontend/src/jjscript/executor/commands/eval.ts` and every non-DCN simulator path are out of scope:
if the fix cannot stay inside the DCN binding, stop with a question and say why. No critical-zone file
(`useJjomSync.ts`, `portDistribution.ts`, `netStep.ts`). Do not rewrite the drone's bodies as string literals.

## COME

Phase 1 (short, read-only): confirm the cause on the code, find where the DCN handles are built (`bindDcn`, about
227-238) and how a UML Enumeration and its literals are represented in the M1 lookup. Write the discovery report to
`docs/discovery/discovery_2026-12-01_dcn_enum_literals.md` (goal, files read with full paths, findings, the planned
diff, risks). Commit it by name. Then go on to Phase 2 in the same session unless the fix leaves `src/model/dcn/`.

Phase 2: the fix, plus tests: a vitest with a small DCN model holding an Enumeration (assignment, comparison in a
guard and an invariant, unknown literal), and a regression on the ranged drone fixture where every sensor operation
fires after Reset and `status` reads `'Fault'` then `'OK'`. Gates: the DCN vitest folder, the jjel and simulator
vitest folders that import `dcnHandles`, `npm run typecheck`, `npm run build`. Then run
`frontend/scripts/probe/dcn-to-esm-probe.ts` once and report it is still green.

Commit: `fix(dcn): resolve enumeration literals in the DCN binding (P-2026-12-01-0925)`.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md` (6b, 11, 12), R-DCN-60, R-DCN-66,
`frontend/scripts/probe/dcn-drone-fixture.ts` (about 957, the body that only parsed).

## Hard stop

After the code commit and green gates, stop. The final message gives the shas, the gate results, the before/after on
the drone (sensor operations fired vs halted), and an `Outcome:` line. No visual check is needed (no UI change).

## Closing

Entry in `docs/log-inbox/dcn.md` in the format of `CLAUDE.md` §21.2, committed by name. Do not merge, do not push.
