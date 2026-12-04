# log-inbox — lane «reference-kind-toggle»

Entries written by the reference-kind-toggle lane while sessions share this tree (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---

## 2026-12-03 — fix(editor-v2): unchecking composition/aggregation repaints the edge
**Prompt**: In the metamodel editor, disabling the composition or aggregation flag of a reference did not update the view until the metamodel was closed and reopened; fix it.
**Files touched**: `frontend/src/components/editor-v2/utils/syncPatchIdentity.ts`, `frontend/src/components/editor-v2/utils/__tests__/syncPatchIdentity.test.ts` (55b0de236, on staging); this inbox (docs commit)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: produced
**Smoke visivo**: passato (Library template: composition off, aggregation on/off, composition on, live, no reopen)
**Notes**: Cause: mergeSyncedEdge kept a current composition/aggregation kind over an incoming association (Feb 2026 workaround), so the D-layer flag was false but the RF edge kept the diamond. Block removed; kind comes from the transformer. M7 replaced by M7/M7b/M7c; bench: old block restored fails M7 and M7b. Typecheck 0, build ok. Not checked live: waypoints/pinned anchors across a toggle, save-reopen after a toggle.
**Prompt document name**: —
