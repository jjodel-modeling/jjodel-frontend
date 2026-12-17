# log-inbox — lane «edge-labels»

Entries written by the edge-labels lane on `edge-labels` (P9, parallel lanes). Whoever closes the
batch moves them into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and empties this
file. The active log is not touched by this lane.

---

## 2026-12-17 — feat: edge labels L1, collision-checked name and end label placement
**Prompt**: P-2026-12-17-0100 Phase 2, GO for slice L1 only: name and cardinality labels placed by a pure helper on the first candidate free of nodes, labels and foreign lines, measured sizes, staircase kept with TODO; fix B (Q2) parked for Alfonso.
**Files touched**: frontend/src/components/editor-v2/EditorV2.tsx, frontend/src/components/editor-v2/edges/UnifiedEdge.tsx, frontend/src/components/editor-v2/utils/edgeUtils.ts, frontend/src/components/editor-v2/utils/edgeLabelPlacement.ts, frontend/src/components/editor-v2/utils/__tests__/edgeLabelPlacement.test.ts (6bc6a71dd)
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (c)
**Regressions**: yes
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato (probe screenshots, gcd2 after Auto layout; no manual check)
**Notes**: gcd2 labLab/labNode/labEdge/mis 3/1/5/4 -> 0/0/0/0, cold == warm; all scenes 0 but fsm. fsm: labEdge 17-19 -> 7, mis 6 -> 8 (the regression): 7 role labels have no free candidate. Routing equals trunk within its run-to-run noise (tiny2ebnf BinaryExpr->Expr varies on trunk too). requiredRepeats.test.ts 5 red on trunk 2ff465761 too. Vite must restart after each edit (HMR leaves no canvas).
**Prompt document name**: 2026-12-17 01:00
