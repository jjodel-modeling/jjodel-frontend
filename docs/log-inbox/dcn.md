# log-inbox — lane «dcn»

Entries written by the DCN lanes on `dcn` (P9, parallel lanes). Whoever closes the batch moves them
into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and empties this file. The
active log is not touched by this lane.

---


## 2026-12-01 — test: reduced BFS on the walk survivors of the dcn oracle mutation bench, slice f2 closure (P-2026-12-01-2215)
**Prompt**: commit the uncommitted `MUTANTS=bfs` mode of the mutation bench after the gates, run the summary once, flip the Status of 1040 and 1450
**Files touched**: frontend/scripts/probe/dcn-oracle-mutants.ts, docs/prompts/claude_2026-12-01_1040_prompt_dcn_oracle_f2_mutants.md, docs/prompts/claude_2026-12-01_1450_prompt_dcn_oracle_f2b_close.md, docs/prompts/claude_2026-12-01_2215_prompt_dcn_oracle_f2c_commit.md, docs/log-inbox/dcn.md
**Outcome**: ✅ completed
**Corregge**: 2026-12-01 14:50
**Causa**: (g)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Kill matrix (killed, equivalent, survived): effect 21 (20,1,0), guard 149 (37,110,2), target 55 (40,10,5), halting 2 (1,1,0), classes 21 (15,4,2); event: blind spot before P-2026-12-01-1451, 49 of 209 sampled, 49 survived, rerun pending (the prompt said 30; f725cfb62 and the JSON say 49). Reduced BFS on the 9 walk survivors: all killed, step 120 (2 guard) or 121 (5 target, 2 classes). Code 0aa3df2ea; 1450 moved from subject to body (72-char hook).
**Prompt document name**: 2026-12-01 22:15
