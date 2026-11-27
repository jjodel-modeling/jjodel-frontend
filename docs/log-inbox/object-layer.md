# log-inbox — lane «object-layer»

Entries written by the object-layer lanes on their own branches (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by these lanes.

---

## 2026-11-27 — docs: object layer discovery, back end and simulator front end (P-2026-11-27-1430)
**Prompt**: P-2026-11-27-1430, read-only discovery D1 to D11 for the OL-Core back end and front end C of the object-layer note.
**Files touched**: `docs/discovery/discovery_2026-11-27_object_layer_backend_and_simulator_frontend.md` (new), this inbox, the prompt's `Status:`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: The session hit its context ceiling before the closure; the chat C-2026-11-27-1430 added section 0 (P16), this entry and the Status flip. Seven contradictions with the note (C1 to C7) and five decisions for Alfonso are in the report.
**Prompt document name**: 2026-11-27 14:30

## 2026-11-27 — ticket: DCN step mode as a property of the model, for Sync parity of the object layer
**Ticket**: The DCN step mode (Interleave or Sync, R-DCN-22) is a run parameter defaulting to Interleave, and the bridge never passes Sync (`dcnStep.ts:227`, `simBridge.ts:868`). R-OL-1 needs the mode declared by the model so that the exported `.smv` and the simulator run the same step; until then Sync parity of the object layer is measured on the bench only. Owner: the DCN front.
**Priority**: medium
**Found in**: P-2026-11-27-1430
**Detail**: docs/discovery/discovery_2026-11-27_object_layer_backend_and_simulator_frontend.md

## 2026-11-27 — feat: object layer slice 1, OL-Core IR and .smv back end on fixtures (P-2026-11-27-1630)
**Prompt**: P-2026-11-27-1630, slice 1 of the object-layer discovery §11: OL-Core IR, flattener, nuXmv printer, expression wrapper over bvToSmv, debugging dump, four pilot fixtures with goldens; Phase 1 report then Phase 2 in cascade.
**Files touched**: `5a631279b` the slice-1 discovery report (new); `b0f76a11d` 13 new files under `frontend/src/model/objectLayer/` (5 sources, 2 tests, 2 fixture modules, 4 goldens); docs commit: report §7, this inbox, the prompt's `Status:`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 13 code files, all declared by the prompt, none existing modified. Gates: typecheck 0, build 0, vitest 43/43; mutation bench 23/23 killed after two tests added for the first-run survivors. nuXmv verdicts match the pilot README on all four goldens; halted reachable over the bound; Sync obligation as LTLSPEC accepted. Session resumed once after a context ceiling. Detail: report §7.
**Prompt document name**: 2026-11-27 16:30

## 2026-11-27 — feat: object layer slice 2, front end C for the Petri nucleus (P-2026-11-27-1705)
**Prompt**: P-2026-11-27-1705, slice 2 of the object-layer discovery §11: front end C from a compiled Petri run to an `OlProgram`, naming, fold over the frozen model, goldens of the two lecture examples, nuXmv parity by hand; Phase 1 report then Phase 2 in cascade.
**Files touched**: `307ae4482` the Phase 1 report (new); `dc1c9f93b` 7 new files under `frontend/src/model/objectLayer/` (`smvNames.ts`, `olFold.ts`, `fromCompiledNet.ts`, 2 tests, 2 goldens) and 2 existing ones widened (`olTypes.ts`, `olToSmv.ts`); docs commit: report §8, this inbox, the prompt's `Status:`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 9 code files; `olTypes.ts` and `olToSmv.ts` were outside the prompt's scope, widened additively by chat C-2026-11-27-1430 (halt flag, per-instance comments). Gates: typecheck 0, build 0, vitest 83/83; mutation bench 18/18 after one test added. nuXmv: both scenarios are traces, reachable sets equal (12, 10), invariants as expected, no mismatch. Fold parity by value, not text. Two context ceilings. Detail: report §8.
**Prompt document name**: 2026-11-27 17:05

## 2026-11-27 — feat: object layer slice 4, oracle:smv with nuXmv verdicts and traces as fixtures (P-2026-11-27-1750)
**Prompt**: P-2026-11-27-1750, slice 4 of the object-layer discovery §11: `oracle:smv` runs nuXmv on the goldens and records verdicts, counterexamples, reachable states and scenario replays; `smvOracle.test.ts` replays them without nuXmv, both directions of D7; Phase 1 report then Phase 2 in cascade.
**Files touched**: `90d7bf136` the Phase 1 report (new); `8f3cdd3ed` `frontend/scripts/oracle/smv-nuxmv.mjs`, `fixtures/smv-oracle.json`, `smvOracle.test.ts` (new), `frontend/package.json` (one script line); docs commit: report §9, this inbox, the prompt's `Status:`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Seven files over three commits, all named by the prompt. Gates: typecheck 0, build 0, vitest objectLayer 105/105 (22 new), check:scripts 0. nuXmv 2.2.0: verdicts as slices 1 and 2 recorded, reachable 12 and 10, replays false and controls true. Regeneration byte-identical. Mutation bench 5/5 killed. Sync interpreter path unexercised (no false sync property). Detail: report §9.
**Prompt document name**: 2026-11-27 17:50
