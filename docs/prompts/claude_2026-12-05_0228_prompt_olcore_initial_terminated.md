# OL back end: R-OL-20 (unconstrained initial values) and R-OL-21 (terminatedWhen)

Prompt-ID: P-2026-12-05-0228
Chat: C-2026-12-05-0140
Status: eseguito 2026-12-05 · lane full · df7b0cf95 (discovery), 6c731f469 (code) · gates green, nuXmv evidence in the commit · log entry in docs/log-inbox/object-layer.md
Lane: full (object-layer back end only, no critical zone)
Depends: R-OL-20, R-OL-21 (ratified 2026-12-05 01:52); report `docs/discovery/discovery_2026-12-05_opsem_simulator.md` §4 lane L0 (branch `opsem-sim-discovery`)
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
Front: object-layer

Note: R-OL-23 orders ticket #1111 before this; Alfonso suspended the ordering rules for tonight (2026-12-05 02:07) and this chat schedules it now. Write it in the report.

## COSA

Implement two ratified rows in the OL back end.

R-OL-20: a state attribute without an initial value starts unconstrained (memo D3a). `OlStateVar.initial` (or its equivalent in `olTypes.ts`) becomes optional; `olFlatten.ts` stops raising `no-initial` for state attributes (`olFlatten.ts:532-533` at the time of the discovery); `olToSmv.ts` prints no `init(...)` (or the equivalent `INIT` conjunct) for such a variable. Additive: every existing golden and oracle stays byte-identical.

R-OL-21: `OlProgram.terminatedWhen`, an optional predicate printed as `DEFINE terminated := <expr>;`, read later by the simulator to report Terminated instead of Deadlock; `halted` stays the defect flag. Absent, nothing is printed and goldens stay identical.

Lane P-2026-12-05-0215 (branch `ol-semantics-rules`) works around the missing R-OL-20 with a placeholder; do not touch its files. A later lane removes the workaround.

## DOVE

May modify: `frontend/src/model/objectLayer/olTypes.ts`, `olFlatten.ts`, `olToSmv.ts`, `olPrint.ts` if it prints programs, and tests and fixtures under `frontend/src/model/objectLayer/__tests__/`. Must not modify anything else. Existing goldens and oracles byte-identical; if one changes, stop and ask.

## COME

- Short Phase 1: `docs/discovery/discovery_2026-12-05_olcore_initial_terminated.md` (files read with paths and lines, the exact shapes to change, risks, open questions each with `Recommended:`). Commit it, then Phase 2 in cascade; the chat adopts every `Recommended:` tonight.
- Tests: a variable without initial flattens without defect and prints no `init`; nuXmv (`~/.local/bin/nuxmv`) on a small fixture shows that the free variable takes every value of its domain in the initial states (`print_reachable_states` or an `INVARSPEC` with a counterexample); `terminatedWhen` prints `DEFINE terminated` and an `INVARSPEC !terminated` is refuted on a fixture that terminates. Each new rule killed by a mutation on an assertion.
- Gates through `node scripts/run-quiet.mjs`: `npm run typecheck` exit 0, `npm run build`, `npm run test` on `src/model/objectLayer`.
- No subagents, no background tasks; `git add <files>`; commit `feat(object-layer): unconstrained initial values and terminatedWhen (R-OL-20, R-OL-21, P-2026-12-05-0228)`; log entry in `docs/log-inbox/object-layer.md`; flip Status in this file.
- Final line: `Outcome: done | hard-stop | question | blocked`.
