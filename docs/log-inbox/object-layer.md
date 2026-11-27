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
