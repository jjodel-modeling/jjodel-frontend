# Object layer, slice 3c: the Sync step mode in the DCN front end C

Prompt-ID: P-2026-12-04-1858
Chat: C-2026-12-04-1527
Status: eseguito 2026-12-04 · lane ol-dcn-3c · 0c2b68374, a464f289d · report 8a5ad269b · R-OL-19 · back-end ticket #1111
Lane: full (object-layer module only, no critical zone, nothing outside the module modified)
Depends: P-2026-12-04-1737 (slice 3b, merged as 7fd13e61a), P-2026-12-01-0700 (C7, the step mode declared by the model through the `simDcnStep` role, merged as 18fef8100, closure 4f9169652)
Request: https://claude.ai/code/session_01DQt9R4ye5mgEuo3QAonver
Front: object-layer

## COSA

Extend `frontend/src/model/objectLayer/fromDcnRun.ts` to the Sync step mode, and prove parity with `dcnNucleus` under Sync. Slices 3a and 3b cover Interleave only; C7 (R-DCN-63) now lets a model declare its step mode through the `simDcnStep` role, read on the M1 root object, absent meaning Interleave. Front end C must read the same value the simulator reads and pass it into the `OlProgram`, so that the `.smv` and the nucleus run the same mode.

Under Sync, per R-OL-1 and R-DCN-22..23: all the contributions of one tick fire in one parallel assignment; W6 (two viewpoints never write the same property, a static operation writes only properties no viewpoint writes) is a well-formedness rule, so Sync is always defined on a W6-correct model; the back end already prints the Sync step (`olToSmv.ts`, the `case` path) and A2 under Sync (R-OL-11, merged with the halts slice). Where same-object writers remain, R-OL-1 asks for proof obligations; the halts slice printed them as `LTLSPEC G` when guards read only input variables. Find in Phase 1 what the current back end emits for a DCN program under Sync and whether anything is missing; if the back end needs a change, stop and ask (it is outside this perimeter).

This slice also closes the open item «the Sync path of the oracle has never run»: give the oracle a Sync property that is false, with its counterexample replayed on the nucleus.

Normative sources, in this order: `docs/decisions.md` rows R-OL-1, R-OL-11, R-OL-12, R-OL-13, R-OL-17, R-OL-18, R-DCN-22, R-DCN-23, R-DCN-63 and the C7 rows written by P-2026-12-01-0700 (read them whole); `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §3 and §5; the 3a and 3b reports `docs/discovery/discovery_2026-12-04_object_layer_dcn_3a.md` and `..._3b.md`; the C7 discovery under `docs/discovery/` (search for `simDcnStep`). Where an R- row and this prompt disagree, the row wins: write it in the report and follow the row.

## DOVE

May modify: `frontend/src/model/objectLayer/fromDcnRun.ts`, `smvNames.ts`, and the tests and fixtures of the DCN front end under `frontend/src/model/objectLayer/__tests__/` (including `fixtures/dcn/`). May create new test and fixture files there. Existing goldens and oracles (drone, bench, Petri) stay byte-identical: if one changes, stop and ask.

Must not modify `olTypes.ts`, `olFlatten.ts`, `olToSmv.ts`, `olPrint.ts`, anything in `model/simulation/`, `jjel/` or `codegen/`. Read-only imports from those, as 3a and 3b do, are fine. No new dependency, no `package.json` change.

## COME

- Two-phase inside the session (RC-21/RC-25): a short Phase 1 that writes `docs/discovery/discovery_2026-12-04_object_layer_dcn_3c.md` (objective; files read with paths; how the simulator reads the step mode after C7 and how front end C reads the same value; what the back end prints under Sync for a DCN program, including A2 and the obligations; a test model where two viewpoints tick together, either the drone with the mode set to Sync or a small fixture built in the test, and whether a full search of the nucleus fits in a test; one Sync property expected false; risks; open questions with a `Recommended:` answer each). Commit it, then Phase 2 in cascade. Stop only on a question outside this perimeter.
- Parity with `~/.local/bin/nuXmv`, as in 3a and 3b: reachable set of the `.smv` under Sync equal by hash to a full search of `dcnNucleus` under Sync; `INVARSPEC !halted`, φ and ψ of the test model with their counterexamples replayed step by step on the nucleus; at least one reachable step where two contributions of one tick fire together, shown in both; the Sync property expected false, with its replay. The Interleave oracles of 3a and 3b must still pass unchanged. Record commands, verdicts and counts in the commit body.
- Tests: each new rule has a test that a mutation of it kills on an assertion, never at load. Record the bench in the commit message.
- Gates through `node scripts/run-quiet.mjs` (CLAUDE.md §0.1): `npm run typecheck` exit 0, `npm run build`, `npm run test` on `src/model/objectLayer` and `src/model/simulation/dcn`. Rerun a timed-out suite alone before calling it red; with load above 40, wait.
- Context: 3a needed three sessions and 3b two. Read with offset/limit, never whole files of `dcnStep.ts`, `simBridge.ts`, `olToSmv.ts` or `fromDcnRun.ts`; commit the report before Phase 2 and the code as soon as gates are green; seal the handoff (six headings: Task, Scope, Decisions taken, Evidence, Current diff, Remaining checks) before the ceiling.

## Lane discipline

- No subagents, no background tasks. One probe run per tool call; check for orphan tsx after a probe; scratch probes go under `frontend/scripts/probe/_tmp_*` (now gitignored) and are never committed.
- `git add <specific files>` only, and `git commit -- <paths>`.
- Commit message: `feat(object-layer): the Sync step mode in the DCN front end C (P-2026-12-04-1858)`
- Log entry in `docs/log-inbox/object-layer.md` with the `log-entry` skill; flip `Status` in this file in the same docs-only commit, after the chat's GO. Provisional R- rows, if any, copy the header form of R-OL-13 exactly (no free-text field in the header).
- Final line of the last message: `Outcome: done | hard-stop | question | blocked`.
