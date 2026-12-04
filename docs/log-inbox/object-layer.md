# log-inbox — lane «object-layer»

Entries written by the object-layer lanes on their own branches (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by these lanes.

---


## 2026-12-04 — feat: object layer halts haltWhen, haltUnless and S5 in front end C (P-2026-12-04-1535)
**Prompt**: P-2026-12-04-1535: OL-Core A1 `haltWhen` and A2 `haltUnless` (R-OL-11) in types, flatten, print and the `.smv` back end under both step modes; S5, the halting places of R-SIM-149, in Petri front end C through A1; nuXmv parity; Phase 1 report then Phase 2 in cascade.
**Files touched**: `cc9fcf1b9` `olTypes.ts`, `olFlatten.ts`, `olToSmv.ts`, `olPrint.ts`, `fromCompiledNet.ts`, `__tests__/olHalts.test.ts` (new); `545ae4006` the discovery report (new); docs commit: `docs/decisions.md` R-OL-13..16, this inbox, the prompt's `Status:`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. Six code files in one commit, all in the DOVE list (RC-11); `docs/decisions.md` added to the perimeter by the chat's GO for R-OL-13..16.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Gates: typecheck 0, build 0, vitest objectLayer 118/118, goldens byte-identical, oracle:smv left fixtures unchanged. nuXmv 2.2.0: `INVARSPEC !halted` false on turnstile with halting {unlocked}, counterexample replays on netStep halting at step 3; A1, A2 false in both modes. Bench 12/12. Commit subject shortened to pass the 72-char gate. A2 substitutes on text: `olExprToSmv.ts` is outside DOVE.
**Prompt document name**: 2026-12-04 15:35

## 2026-12-04 — feat: object layer 3a, front end C for the DCN nucleus, ranged drone (P-2026-12-04-1605)
**Prompt**: P-2026-12-04-1605: front end C turning a compiled DCN run into an `OlProgram` under Interleave on the ranged drone, with nuXmv parity against `dcnNucleus` (reachable set on a reduced copy, counterexample replays), φ and ψ as properties
**Files touched**: `39b5fece0` discovery report (new); `ecbf24e1a` `fromDcnRun.ts` (new), `olTypes.ts`, `olFlatten.ts`, `olToSmv.ts`, `olPrint.ts`, `smvNames.ts`, `dcn-drone-ranged-fixture.ts`, fixture `.jjodel` (new), `__tests__/fromDcnRun.test.ts`, `fixtures/dcn/{droneDcn.ts,drone.smv,drone_reduced.smv}` (new); `0f4fe4f8a` `fromDcnRun.ts`, the two tests, `dcn-oracle.json` (new); docs: `docs/decisions.md` R-OL-17, R-OL-18, this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. Above five files (RC-11, listed above); `olTypes`, `olFlatten`, `olToSmv`, `olPrint` and `decisions.md` added by the chat at 16:20; `fromDcnRun.ts` also imports `jjel/` (`qualifyBareNames`, types), beyond the prompt's import rule.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: nuXmv 2.2.0, both drones: !halted false (unclassified, replayed), φ true, ψ false/false, replays match `coherenceHits`. Reduced: 49 728 states = BFS 26 992 + 22 736 halting, hash equal. Full: 2.89e6 states in 9 s, BFS not run. Gates: typecheck 0, build 0, vitest 16 files 331 tests. Bench in `0f4fe4f8a`: 17 mutants killed by rule tests, 2 in beforeAll, 1 equivalent.
**Prompt document name**: 2026-12-04 16:05
