# Object layer, slice 3b: redefinitions in the DCN front end C, on the bench model with `land`

Prompt-ID: P-2026-12-04-1737
Chat: C-2026-12-04-1527
Status: eseguito 2026-12-04 · lane ol-dcn-3b · 643242847, 595167628 · report 26b9037aa
Lane: full (object-layer module only, no critical zone, nothing outside the module modified)
Depends: P-2026-12-04-1605 (slice 3a, merged as eff0b5f66, closure 24850c096)
Request: https://claude.ai/code/session_01DQt9R4ye5mgEuo3QAonver
Front: object-layer

## COSA

Extend `frontend/src/model/objectLayer/fromDcnRun.ts` (slice 3a) to dynamic-class redefinitions, and prove parity with `dcnNucleus` under Interleave on the bench model that has `land` and its redefinition (`frontend/src/model/simulation/dcn/__tests__/dcnStep.test.ts`, around lines 124 and 144; read with offset/limit).

The rule is R-OL-10, ratified by Alfonso: for the DCN, front end C follows the simulator, so an active redefinition enables its invocation also when the static guard is false. One operation per invocation, whose `pre` is the disjunction of the static guard and of each redefinition's class invariant and precondition, with each write gated by its own guard (a guarded contribution whose guard also enables the invocation). R-OL-2 is unchanged and still binds front ends A and B: do not touch the back end's extension semantics. A double write of two active contributions halts through `haltWhen` (A1, R-OL-11), as R-DCN-22 and the simulator do; check that the simulator halts in the same case and record it.

Slice 3a refuses operations with arguments, redefinitions, and write targets other than a slot of `self`. Lift the redefinition refusal. Lift the other two only if the bench model needs them; if it does, write in the report what changes and test it. Sync stays out (slice 3c, after C7).

Normative sources, in this order: `docs/decisions.md` rows R-OL-10, R-OL-11, R-OL-12, R-OL-17, R-OL-18, R-DCN-22 (read them whole); `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §1.1 and §5; `docs/discovery/discovery_2026-12-04_object_layer_dcn_3a.md` (the 3a report). Where an R- row and this prompt disagree, the row wins: write it in the report and follow the row.

## DOVE

May modify: `frontend/src/model/objectLayer/fromDcnRun.ts`, `smvNames.ts`, and the tests and fixtures of the DCN front end under `frontend/src/model/objectLayer/__tests__/` (including `fixtures/dcn/`). May create new test and fixture files there. Existing goldens, including the 3a drone goldens and `dcn-oracle.json`, stay byte-identical: if one changes, stop and ask.

Must not modify `olTypes.ts`, `olFlatten.ts`, `olToSmv.ts`, `olPrint.ts`, anything in `model/simulation/`, `jjel/` or `codegen/`. Importing from `jjel/` read-only, as 3a does, is fine. No new dependency, no `package.json` change.

## COME

- Two-phase inside the session (RC-21/RC-25): a short Phase 1 that writes `docs/discovery/discovery_2026-12-04_object_layer_dcn_3b.md` (objective; files read with paths; the bench model: classes, operations, `land` and its redefinition, arguments and write targets; how R-OL-10 maps onto `pre` and gated writes; the double-write case and what the simulator does; whether the bench model is small enough for a full search; risks; open questions with a `Recommended:` answer each). Commit it, then Phase 2 in cascade. Stop only on a question outside this perimeter.
- Parity with `~/.local/bin/nuXmv`, as in 3a: reachable set of the `.smv` equal by hash to a full search of `dcnNucleus` under Interleave; `INVARSPEC !halted` and any φ/ψ of the bench model with their counterexamples replayed step by step on the nucleus; at least one reachable state where the static guard of `land` is false and the redefinition fires, shown in both. Record commands, verdicts and counts in the commit body. The drone parity of 3a must still hold (rerun its oracle test).
- Tests: each new mapping rule has a test that a mutation of it kills, and the test must fail on the assertion, not at load (3a had two mutants caught only by load failure: do not repeat that pattern for the new rules). Record the bench in the commit message.
- Gates through `node scripts/run-quiet.mjs` (CLAUDE.md §0.1): `npm run typecheck` exit 0, `npm run build`, `npm run test` on `src/model/objectLayer` and `src/model/simulation/dcn`. Rerun a timed-out suite alone before calling it red; with load above 40, wait.
- Context: slice 3a needed three sessions. Read with offset/limit, never whole files of `dcnStep.ts`, `simBridge.ts` or `fromDcnRun.ts`; commit the report before Phase 2 and the code as soon as gates are green; seal the handoff (six headings: Task, Scope, Decisions taken, Evidence, Current diff, Remaining checks) before the ceiling.

## Lane discipline

- No subagents, no background tasks. One probe run per tool call; check for orphan tsx after a probe; leave scratch probes untracked.
- `git add <specific files>` only, and `git commit -- <paths>`.
- Commit message: `feat(object-layer): redefinitions in the DCN front end C (P-2026-12-04-1737)`
- Log entry in `docs/log-inbox/object-layer.md` with the `log-entry` skill; flip `Status` in this file in the same docs-only commit, after the chat's GO. Provisional R- rows, if any, copy the header form of R-OL-13 exactly.
- Final line of the last message: `Outcome: done | hard-stop | question | blocked`.
