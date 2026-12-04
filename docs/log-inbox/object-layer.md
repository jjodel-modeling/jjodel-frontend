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
