# log-inbox — lane «maintenance»

Entries written by the maintenance lane on its own branch (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---


## 2026-12-02 — fix: no long dash in InstanceManagerTab user strings, two timings to perf files (P-2026-12-02-1550)
**Prompt**: `claude_2026-12-02_1550_prompt_minor_leftovers.md`: the long dashes left in the user strings of `InstanceManagerTab.tsx`; the two wall-clock assertions left in the default run moved to their `*.perf.test.ts` siblings (RC-55), counts staying behind, default titles renamed.
**Files touched**: `d54950012`, five files: `frontend/src/components/abstract/tabs/InstanceManagerTab.tsx` :200 `${cell.text} — ${d.reason}` → `${cell.text} (${d.reason})`; :448 «declares no editable feature — «Create» makes …» → «declares no editable feature. «Create» makes …»; :741 «Delete anyway — ${n} reference…» → «Delete anyway: ${n} reference…»; :2442 «Model outline — the containment…» → «Model outline: the containment…»; :2457 «Neighborhood — the graph…» → «Neighborhood: the graph…»; :2769 «…on every instance — check to show it anyway» → «…on every instance. Check to show it anyway»; :2770 «Empty on every instance — check…» → «Empty on every instance. Check…»; :2893 « — derived» / « — read-only» → « (derived)» / « (read-only)»; :2906 «Incoming references — how many…» → «Incoming references: how many…». `frontend/src/codegen/textual/__tests__/tolerant.test.ts` (viii) renamed «…: the print has a tree», `best` helper and `< 50` moved to `tolerant.perf.test.ts`; `languageService.test.ts` describe «measured» → «at scale: objects and symbols», «6,000 objects: every object a symbol», figures and `analysis < 1000` moved to `languageService.perf.test.ts`. This commit: this entry, the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Touched default files alone: 2 files, 126 passed, load 11.32. `test:perf` once: 3 files, 5 passed (3 before), load 17.16. vitest `src/components/abstract/` + `src/codegen/textual/`: 58 files, 1951 passed, 3 skipped, load 34.95. typecheck exit 0 (0 `error TS`), typecheck:scripts exit 0, build exit 0, check:scripts, check:addonly, check:docs exit 0.
**Out-of-scope changes**: no. The JSX text at :448 was missing from the ticket's inventory; it is a user string of the named file, so item 1 covers it.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile, tooltips and labels; no layout change.
**Notes**: Final grep: in code lines of InstanceManagerTab.tsx only the four empty-value glyphs (:171, :387, :401, :2974) keep U+2014; the rest are comments. No `performance.now` left in the two default files; the remaining `toBeLessThan` compare spans and lookup counts. No changed string is persisted or matched elsewhere: `jjform/delete.ts` has its own «Delete anyway - …» label, not this one. Closes the tickets of the 0915 entry (multi-tab.md) and the 0916 entry (harness.md).
**Prompt document name**: 2026-12-02 15:50

## 2026-12-03 — merge: minor-leftovers into alfonso-frontend-jjtl (P-2026-12-02-1625)
**Prompt**: `claude_2026-12-02_1625_prompt_merge_minor-leftovers.md`, a merge by `lane-run merge` in session 4e7c8dbf-7be9-43ad-9220-029d2e489cc0: `minor-leftovers` at `330eaf3a8` into `alfonso-frontend-jjtl`, merge base `93361b9af`, 3 commits on the branch side.
**Files touched**: merge `7d528e3a6`: 7 files from the branch side (`docs/log-inbox/maintenance.md`, `docs/prompts/claude_2026-12-02_1550_prompt_minor_leftovers.md`, `frontend/src/codegen/textual/__tests__/languageService.perf.test.ts`, `languageService.test.ts`, `tolerant.perf.test.ts`, `tolerant.test.ts`, `frontend/src/components/abstract/tabs/InstanceManagerTab.tsx`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `7d528e3a6` at load 8: typecheck 0 errors; typecheck:scripts exit 0; vitest 17340 tests (17337 passed, 3 skipped) in 671 files, the tip's 17340 plus 0, 0 red at import; hooks 990/990; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: strings and tests only, gates green at load 8
**Notes**: Zero conflicts, no union. Merge committed 2026-12-02; gates first ran at load 80-160 (trunk-tip vitest: `laneRun.test.ts` status null; `tolerant.test.ts` 120 s timeout; typecheck killed past 20 min), session stopped `blocked`. After a Mac restart, all gates green at load 8 on the same commit, no reset. The branch moves timings to `*.perf.test.ts`, so the default-run count is unchanged.
**Prompt document name**: 2026-12-02 16:25
