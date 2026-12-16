# log-inbox — lane «jjsem-open-heads»

Entries written by the lane P-2026-12-14-0950 on `jjsem-open-heads` (P9, parallel lanes). Whoever
closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and
empties this file. The active log is not touched by this lane.

---

## 2026-12-14 — feat: JjSem open arrowheads along the chord of the last h
**Prompt**: arrowheads of the Fragments cards and the Model view open (UML open arrow), axis along the chord of the last `h` of the edge instead of the last tangent, one size whether highlighted or not; R-OPS-47.
**Files touched**: opsemFragLayout.ts, opsemFragLayout.test.ts (9d1ed174d); OpsemGraphView.tsx, OpsemGraphView.scss (053af5464); docs/decisions.md R-OPS-47 (b4db56b72); crops jjsem_open_heads_program.png, jjsem_open_heads_while.png, jjsem_open_heads_model.png and this inbox; the prompt's Status line
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes — ten files, all named by the prompt (five code and docs files, three crops, the log entry, the Status line); none outside it
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Way (a): head as its own open path, line cut at L - h then straight to the tip; HEAD_LEN 9, HEAD_HALF 4.5 in user space; markers dropped, opsemArrowId kept with TODO cleanup. Probe (tiny3 Fragments 26 heads, gcd2 Model view 12): worst axis vs chord 0.03 deg, old tangent up to 30 deg; hovered head box equal. Bench 506 -> 513; typecheck 0. Three mutations caught. Program crop retaken once: the first run hovered «non-empty».
**Prompt document name**: 2026-12-14 09:50
