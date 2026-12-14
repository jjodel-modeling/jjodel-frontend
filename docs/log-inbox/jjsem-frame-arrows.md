# log-inbox — lane «jjsem-frame-arrows»

Entries written by the lane P-2026-12-13-2325 on `jjsem-frame-arrows` (P9, parallel lanes). Whoever
closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and
empties this file. The active log is not touched by this lane.

---

## 2026-12-13 — fix: JjSem Fragments view, arrowheads in the model tab
**Prompt**: measure the marker-end of the arcs of the card `Program` (and one more card) before, during and at the end of a run of `gcd2.tiny` on tiny2, at 1700 and 1230; fix inside the view if the app draws them without arrowheads.
**Files touched**: opsemFragLayout.ts, opsemFragLayout.test.ts (ae06ebb48); OpsemGraphView.tsx (1872efc2d); crop jjsem_frame_arrows_end_of_run.png and this entry
**Outcome**: ✅ completed
**Corregge**: 2026-12-13 00:15
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Cause: every card of every view defined `opsem-frag-arrow`; url(#id) takes the first copy, in the language tab's view, which computes visibility hidden once the model tab is beside it. Not tied to the run: the model tab lost every arrowhead in every state. Fix: useId scope per card and Model view. Gates: typecheck 0; vitest 478 passed (textDebug timed out once under load 28, passed alone). Mutations: scope dropped, `on` marker dropped (two tests), marker off while a run lives (probe, 8 FAIL).
**Prompt document name**: 2026-12-13 23:25

**Measure** (P-2026-12-13-2325, probe `_tmp_jjsem-frame-arrows.ts`, gitignored). Arcs with a marker / visible lines; the marker named; copies of its id; where the first copy lives; its computed visibility. Identical at 1700 and 1230. Program: 4 arcs, 4 markers; While: 5 arcs, 4 markers (the line to the test pill has none, by design).

| state | view | before: marker, copies, first copy in, visibility | after |
|---|---|---|---|
| no run, language tab alone | frags#0 | opsem-frag-arrow x5, frags#0, visible | own id x1, own svg, visible |
| no run, model tab beside | frags#1 (shown) | opsem-frag-arrow x10, frags#0, hidden | own id x1, own svg, visible |
| during a run (assign #1 current) | frags#1 | x10, frags#0, hidden | own, visible |
| end of run (done current) | frags#1 | x10, frags#0, hidden | own, visible |
| Model view, no run and end | model#0 | opsem-graph-arrow x1, own, visible | own, visible |

frags#0 computes visibility hidden in every state after the model tab opens (its own lines too), so the earlier crop `jjsem_done_bullseye_frame.png` (language tab) had arrowheads and `jjsem_done_bullseye_current.png` (model tab) had none. Both are what the app drew.

## 2026-12-14 — merge: jjsem-frame-arrows takes alfonso-frontend-jjtl (P-2026-12-13-2351)
**Prompt**: bring the trunk alfonso-frontend-jjtl at 8669543c7 into jjsem-frame-arrows with one --no-ff merge commit (RC-14); gates; visual probe of the branch on the merge; Status flip and this entry.
**Files touched**: merge 2b097f841 (OpsemGraphView.tsx, opsemFragLayout.ts, opsemFragLayout.test.ts resolved by union); crop jjsem_frame_arrows_end_of_run.png; prompt Status and this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Merge 2b097f841. 3 code conflicts, union by hand on GO (trunk block first; doneEyeClass left the view import). Gates: typecheck 0, build, hooks 1032, check:scripts, check:addonly green; check:docs B and vitest 17 failed (5 assertions as on trunk, rest load timeouts; trunk 24) accepted by chat as trunk state. Probe _tmp_jjsem-frame-arrows (npx tsx, vite 3262 from this tree, stopped): ALL GREEN, 23 PASS at 1700/1230, rows as the after column; done is the terminate; crop overwritten.
**Prompt document name**: 2026-12-13 23:51
