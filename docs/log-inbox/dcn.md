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

## 2026-12-01 — merge: dcn-oracle-f2 into alfonso-frontend-jjtl (P-2026-12-01-2246)
**Prompt**: merge dcn-oracle-f2 at 4323defd6 into the trunk with one --no-ff merge commit, base d664f97da, gates on the merge, smoke on 3001 by the chat
**Files touched**: docs/log-inbox/dcn.md, docs/prompts/claude_2026-12-01_1040_prompt_dcn_oracle_f2_mutants.md, docs/prompts/claude_2026-12-01_1450_prompt_dcn_oracle_f2b_close.md, docs/prompts/claude_2026-12-01_2215_prompt_dcn_oracle_f2c_commit.md, frontend/scripts/probe/dcn-oracle-mutants.ts (by the merge f808f36a2); docs/prompts/claude_2026-12-01_2246_prompt_merge_dcn-oracle-f2.md (Status)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Zero conflicts, no union, both probes 1. Gates green: typecheck 0, typecheck:scripts 0, build 0, check:docs 5/5 (prompt said 4/4), agents/scripts/addonly PASS, hooks 990/990. Vitest 17310 passed + 3 skipped as expected (branch adds no test); 2 red at import as on the tip, plus 3 Chromium files at setup timeout under load avg 40-53, 26/26 alone. Lane board untouched, 3001 up, not restarted.
**Prompt document name**: 2026-12-01 22:46

## 2026-12-01 — test: dcn oracle mutation bench, event operator over all 209 sites (P-2026-12-01-2318)
**Prompt**: rerun MUTANTS=event of dcn-oracle-mutants.ts on all 209 sites with the event-aware oracle (P-2026-12-01-1451), in slices of 30, BFS on every walk survivor, fold into the summary
**Files touched**: 45c51c495 frontend/scripts/probe/dcn-oracle-mutants.ts (PARTIAL emptied: event no longer sampled); this commit docs/log-inbox/dcn.md, docs/prompts/claude_2026-12-01_2318_prompt_dcn_oracle_event_rerun.md (Status)
**Outcome**: ✅ completed
**Corregge**: 2026-12-01 10:40
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Event 209 (209 killed, 0 equivalent, 0 survived), all event divergences: 161 at step 0, 45 at 117, 3 at 110. Slices 34/388/347/30/13/14/13 s. No walk survivor, no BFS; the nine earlier BFS verdicts stay killed. Summary ALL GREEN; other rows from the f2 JSONs of the dcnf2 archive. typecheck 0, typecheck:scripts 0, check:scripts PASS. The 30:209 loop passed the 600 s tool cap and was backgrounded by the harness, still one probe at a time.
**Prompt document name**: 2026-12-01 23:18

## 2026-12-02 — merge: dcn-oracle-event into alfonso-frontend-jjtl (P-2026-12-01-2348)
**Prompt**: merge dcn-oracle-event at 20adc118c into the trunk with one --no-ff merge commit, base 75256778a, gates on the merge, smoke on 3001 by the chat
**Files touched**: docs/log-inbox/dcn.md, docs/prompts/claude_2026-12-01_2318_prompt_dcn_oracle_event_rerun.md, frontend/scripts/probe/dcn-oracle-mutants.ts (by the merge 3f815904b); docs/prompts/claude_2026-12-01_2348_prompt_merge_dcn-oracle-event.md (Status), docs/log-inbox/dcn.md (this entry)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat GO: scripts and docs only, no runtime change
**Notes**: Zero conflicts, no union, 8 probes once each, R-MT-52 absent. Gates green: typecheck 0, typecheck:scripts 0, build 0, check:docs 5/5 (prompt said 4/4), agents/scripts/addonly PASS, hooks 990/990. Vitest 17322 (17319 passed + 3 skipped) as expected (branch adds no test); UDComparator red at import as on the tip. One trunk-tip baseline irCollapsedRender afterAll timeout came from three suites run at once; 13/13 alone. Lane board untouched, 3001 up, not restarted.
**Prompt document name**: 2026-12-01 23:48

## 2026-12-02 — discovery: dcn_to_esm on the crossing, redefinitions and two-machine steps (P-2026-12-02-0925)
**Prompt**: discovery, read-only: what planner, adapter, .jjtl, nucleus and oracle need so the crossing plans with no defects and the oracle runs on it; five questions, slices, decisions
**Files touched**: docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md (c04bb3281, 17190c91b, 052b6765c, 073334aa7, 4e6038c8d), docs/prompts/claude_2026-12-02_0925_prompt_dcn_crossing_planner_discovery.md (Status), docs/log-inbox/dcn.md (this entry)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Subset fold (static pre AND redef pre falsified: switch pre false). Hidden blockers: self.in not rewritten, ns/ew color collision. Counts: sync 7 machines 57 tr; product per component 3 machines 16 states 65 tr. Oracle refuses but reports only the defect count. DCN BFS exhausted: 24,800 states, 43 s. Recommended D2 (b), amends R-DCN-47. Two sessions (context ceiling). Probes deleted; the heading keeps the format's em dash.
**Prompt document name**: 2026-12-02 09:25

**Ticket** (low): `.gitignore:68` covers `scripts/smoke/_tmp_*` only; `frontend/scripts/probe/_tmp_*` probes show as untracked though prompts call them gitignored (D7 in the report).
