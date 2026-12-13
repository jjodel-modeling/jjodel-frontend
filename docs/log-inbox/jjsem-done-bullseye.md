# log-inbox — lane «jjsem-done-bullseye»

Entries written by the lane P-2026-12-13-0015 on `jjsem-done-bullseye` (P9, parallel lanes). Whoever
closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and
empties this file. The active log is not touched by this lane.

---

## 2026-12-13 — feat: JjSem views, done drawn as a bull's eye
**Prompt**: draw `done` as a UML final node (ring, dot, caption) on the card of a frame and in the Model view; current state at the end of a run, still a pick target on the frame card; `done` inside a fragment with a binder stays the pill.
**Files touched**: opsemFragLayout.test.ts (d3691697e pin; d57e0b0d9 helper tests), opsemFragLayout.ts (d57e0b0d9), OpsemGraphView.tsx, OpsemGraphView.scss, TextualTab.tsx (0f3593071), docs/decisions.md R-OPS-42, R-OPS-43 (f469c99bd), crops jjsem_done_bullseye_{frame,model,current}.png
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: TextualTab.tsx (one line) passes modelId to OpsemFragmentsView, which had no run to read. Card layout needs a DOM: commit 1 pins the layout input sizes, card boxes taken by the probe before the first edit. Program card 535x257 -> 522x265, done 56x30 pill -> 36x38 eye; other cards equal at 1700 and 1230, tiny2 and tiny3. Gates: typecheck 0, 474 passed (467 before). Mutations: three caught.
**Prompt document name**: 2026-12-13 00:15

**Ticket** (P-2026-12-13-0015): dropping the fallback `offer('done')` in `opsemFragCandidates` survives the tests, because on the frames of tiny2 and tiny3 the `done` node is offered through the node loop; on a frame with no arc into `done` the bar would lose it. No fixture covers that case.
