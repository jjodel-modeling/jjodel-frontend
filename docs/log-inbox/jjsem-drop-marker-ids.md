# log-inbox — lane «jjsem-drop-marker-ids»

Entries written by the lane P-2026-12-14-1315 on `jjsem-drop-marker-ids` (P9, parallel lanes). Whoever
closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and
empties this file. The active log is not touched by this lane.

---

## 2026-12-14 — refactor: remove the unused JjSem marker-id helpers
**Prompt**: delete `opsemArrowId` and `opsemArcMarkerEnd` (no caller since P-2026-12-14-0950), their doc comment and TODO, their import and describe block in the test; note the removal in docs/decisions.md.
**Files touched**: opsemFragLayout.ts, opsemFragLayout.test.ts (11da51e50); docs/decisions.md R-OPS-47 note and this inbox (docs commit); the prompt's Status line
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Deletion authorised by Alfonso («toglili»), so the rule against removing unused code did not block it. Grep of frontend/: no other caller. 52 lines out. Typecheck 0; scoped bench 487 -> 483 (4 tests removed), same 3 load timeouts (tiny2.oracle, textDebug) before and after, load avg 377. Prompt named a row of P-2026-12-13-2325 that does not exist; the note went on R-OPS-47 instead, ratified unattended, to the digest with Alfonso's veto.
**Prompt document name**: 2026-12-14 13:15
