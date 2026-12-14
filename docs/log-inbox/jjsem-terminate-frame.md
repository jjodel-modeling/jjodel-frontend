# log-inbox — lane «jjsem-terminate-frame»

Entries written by the lane P-2026-12-14-0015 on `jjsem-terminate-frame` (P9, parallel lanes). Whoever
closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and
empties this file. The active log is not touched by this lane.

---

## 2026-12-14 — feat: JjSem terminate against bull's eye, frame card without crossings
**Prompt**: terminate disc fills its thick ring (gap at most 1 px), bull's eye keeps at least 3 px, outer radius `EXIT_R` for both; on the frame card `done` out of the corridor of the entry arcs, no wiring arc through a node box, every label on its own arc; cards with a binder pinned and unchanged; R-OPS-46.
**Files touched**: opsemFragLayout.ts, OpsemGraphView.tsx, opsemFragLayout.test.ts (0bd9746d7, f8792fc5f, 9c347b129); docs/decisions.md R-OPS-46 (b8de90cc6); crops jjsem_frame_program_tiny3.png, jjsem_symbols_final_done.png; this inbox; the prompt's Status line
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes — eight files, all named by the prompt except this inbox and the Status line that it asks for; OpsemGraphView.tsx changed beyond the final dot literal: `place`, its types and constants moved verbatim to opsemFragLayout.ts
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: The move of `place` lets the bench measure the layout; accepted by the chat C-2026-12-13-2245. Program card 520x210 -> 480x304 in the app. Probe green at 1700 and 1230; the same probe on 89fb79457 fails the crossings, the label reach and the terminate gap. opsemFragLayout.test.ts 102 -> 122; scoped gate 502/502; typecheck 0. Three mutations caught. Lane name taken from the branch: the skill ran without one.
**Prompt document name**: 2026-12-14 00:15

## 2026-12-14 — merge: jjsem-terminate-frame takes alfonso-frontend-jjtl (P-2026-12-14-0245)
**Prompt**: bring the trunk at 0c5565e48 into jjsem-terminate-frame with one --no-ff merge commit (RC-14), union on docs, gates of step 7 against the branch tip
**Files touched**: merge fe61adc24 (27 trunk files, 2 code conflicts resolved by union: OpsemGraphView.tsx imports, opsemFragLayout.test.ts imports and describe blocks); this inbox; the prompt's Status line
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes — the two code conflicts were resolved by hand in this lane, which the prompt excluded; ratified by the chat (RC-21) after the lane stopped with Outcome: question
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Gates on fe61adc24: typecheck 0, typecheck:scripts 0, build 0, check:scripts and check:addonly PASS, check:docs B as on the tip; vitest 744/18704 = tip 743/18689 + trunk's 15, hooks 27/1043. Red: requiredRepeats inherited (tip, trunk); ebnfDelta, dcnToEsm load timeouts, green isolated. Trunk counts in jjodel-release included harness-ceilings, merged mid-run. No visual probe run in this session.
**Prompt document name**: 2026-12-14 02:45
