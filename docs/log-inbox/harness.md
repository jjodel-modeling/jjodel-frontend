# log-inbox — lane «harness»

Entries written by the harness lane while sessions share this tree (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---


## 2026-12-01 — fix(ai): ai-prompt-sanitization.test.ts loads, preference helpers in a UI-free module (P-2026-12-01-2221)
**Prompt**: `claude_2026-12-01_2221_prompt_ai_prompt_sanitization_import.md`: move `isProviderId`, `preferredProviderId`, `preferredModelId` out of `ProviderModelSelector.tsx` so `AIMatcher` stops dragging monaco and the test loads under node (report `discovery_2026-12-01_test_flakes.md` §1.3).
**Files touched**: `8faf526ab`: `docs/discovery/discovery_2026-12-01_ai_sanit_import.md`; `c20c555cf`: new `frontend/src/components/common/providerPreference.ts`, `ProviderModelSelector.tsx` (import lines, re-export, moved bodies), `frontend/src/jjtl/services/AIMatcher.ts:12`; this commit: this entry and the Status flip.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Typecheck 0 errors, typecheck:scripts exit 0, vitest `src/jjtl src/components/common src/services/ai` 61 files 1136 tests green, `ai-prompt-sanitization.test.ts` alone 12/12, build exit 0 (chunk-size warning only), check:scripts and check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Bodies moved verbatim. Eight importers outside scope (Jodie, ChatInput, jjodieProvider, AIDisclaimer, ExplainModal, DocumentationTab, SuggestedMappingsPanel, DocumentationService) keep importing from `ProviderModelSelector`, which re-exports the three names. `PROVIDER_IDS` and `modelDirectory` left its import list, used only by the moved bodies. The full-suite red-at-import count should drop from 3 to 2, not measured here.
**Prompt document name**: 2026-12-01 22:21

## 2026-12-01 — merge: ai-sanit-import into alfonso-frontend-jjtl (P-2026-12-01-2233)
**Prompt**: `claude_2026-12-01_2233_prompt_merge_ai-sanit-import.md`, a direct merge from `lane-run merge --direct` (no session): `ai-sanit-import` at `b0d58ed77` into `alfonso-frontend-jjtl`, `--no-ff`, zero conflicts; branch commits of P-2026-12-01-2221 (discovery `8faf526ab`, fix `c20c555cf`, closure `b0d58ed77`).
**Files touched**: merge `eceb38793`: the new UI-free module of the three preference helpers, `AIMatcher.ts` and `ProviderModelSelector.tsx` import lines, the discovery, the branch entry; this commit: this entry and the Status flip.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (c)
**Regressions**: no. Gates on `eceb38793`: typecheck 0 errors, typecheck:scripts exit 0, build exit 0, check:docs, check:agents, check:scripts and check:addonly exit 0; vitest 17313 in 670 files with 2 red at import instead of the expected 3, because `ai-prompt-sanitization.test.ts` now loads and passes, which is the purpose of the branch.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non richiesto — no visible change.
**Notes**: Partial only because the gate expected 3 red at import; resolved with `lane-run resolve` at 22:47. Flakes report P-2026-12-01-1227, §1.3 and §6 Q1 (second of three lanes).
**Prompt document name**: 2026-12-01 22:33

## 2026-12-01 — refactor: pure executorContext module, context-binding.test.ts loads in node
**Prompt**: P-2026-12-01-2222, two-phase: extract the ExecutionContext construction and the singleton-rebuild rule of the JjScript executor into a pure module and test that, so `context-binding.test.ts` stops being red at import. Phase 2 after the chat's GO (C-2026-12-01-1207): names as proposed, Q1 yes, Q3 a ticket.
**Files touched**: discovery `docs/discovery/discovery_2026-12-01_context_binding_pure.md` (121fd54cb); 8c9d12f2e: `jjscript/executor/executorContext.ts` (new), `jjscript/executor/executor.ts`, `jjscript/__tests__/context-binding.test.ts`; closure: this entry, the Status line
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck 0; typecheck:scripts 0; build exit 0; vitest src/jjtl + src/jjscript 2031/2031 in 99 files, 1 red at import (`ai-prompt-sanitization.test.ts`, known); context-binding 8/8; check:scripts, check:addonly exit 0
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: The prompt title says JjTL; the code is the JjScript executor (discovery §0). Mutation bench, 10 mutations of executorContext.ts, all killed (commit message of 8c9d12f2e). Not covered: the constructor and getExecutor calling the module, and the singleton identity, since the executor does not load in the bench. Red at import now 2, not 3.
**Prompt document name**: 2026-12-01 22:22

## 2026-12-01 — ticket: CLAUDE.md §17 still counts context-binding.test.ts red at import
**Ticket**: Root `CLAUDE.md` §17 lists `src/jjscript/__tests__/context-binding.test.ts` among the three files that fail at import with `window is not defined`. Since 8c9d12f2e it imports only the pure `executor/executorContext.ts` and passes 8/8: the known red at import are two. The fix touches `CLAUDE.md` and the generated `AGENTS.md` (npm run gen:agents), out of scope for this lane by the chat's decision.
**Priority**: low
**Found in**: P-2026-12-01-2222
**Detail**: `docs/discovery/discovery_2026-12-01_context_binding_pure.md` §5

## 2026-12-01 — merge: ctx-binding-pure into alfonso-frontend-jjtl (P-2026-12-01-2320)
**Prompt**: `claude_2026-12-01_2320_prompt_merge_ctx-binding-pure.md`, a direct merge by `lane-run merge --direct`, no session: `ctx-binding-pure` at `a1946af96` into `alfonso-frontend-jjtl`, merge base `d664f97da`, 4 commits on the branch side.
**Files touched**: merge `019286029`: 6 files from the branch side (`docs/discovery/discovery_2026-12-01_context_binding_pure.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-01_2222_prompt_context_binding_import.md`, `frontend/src/jjscript/__tests__/context-binding.test.ts`, `frontend/src/jjscript/executor/executor.ts`, `frontend/src/jjscript/executor/executorContext.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `019286029` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17321 tests in 670 files, 1 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: Chat C-2026-12-01-1207: no visible change (a pure module for the jjscript executor context); all gates green, vitest 17321 with 1 red at import, as the branch intends.
**Notes**: Rollback tag `pre-ctx-binding-pure` on `1d717155a` (RC-31). Union: `docs/log-inbox/harness.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-01-2320/result.json`.
**Prompt document name**: 2026-12-01 23:20

## 2026-12-01 — test: UDComparator loads in node, Chromium hook timeouts, perf tag, single-shot budget dropped (P-2026-12-01-2220)
**Prompt**: `claude_2026-12-01_2220_prompt_test_hygiene.md`, the six recommendations of §6 of `docs/discovery/discovery_2026-12-01_test_flakes.md`, accepted by Alfonso 2026-12-01 22:12. Item 5: the ticket of 2026-11-21 on `contextCeiling.test.ts` (`docs/log-inbox/multi-tab.md`) is closed, fixed by `69628b86f`, evidence in §2 of the report (0 failures in 13 runs, none in 67 merge gates); no code change.
**Files touched**: `a2a10dc13`: `frontend/src/utils/PerformanceMetrics.ts`, `frontend/src/utils/__tests__/UDComparator.test.ts`, `frontend/src/components/editor-v2/nodes/__tests__/irSelectionRing.test.ts`, `frontend/src/components/editor-v2/nodes/__tests__/irCollapsedRender.test.ts`, `frontend/src/codegen/textual/__tests__/languageService.test.ts`, `frontend/src/codegen/textual/__tests__/tolerant.test.ts`, `frontend/src/codegen/textual/__tests__/outline.test.ts`, `frontend/vitest.config.ts`, `frontend/package.json`; this commit: this entry; next commit: the Status of the prompt file and RC-54 in `docs/decisions.md`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Touched files alone: 6 files passed, 170 passed, 3 skipped (the perf tag), load 50.52. Full `npm test` once: 670 of 670 files passed, 17317 passed, 6 skipped (3 perf), 17323 total, load 43.19 at start, 37.33 at end; trunk `019286029` recorded 17321 with UDComparator red at import, the trunk was not remeasured here. `test:perf`: 3 passed, load 41.66. typecheck 0 errors, typecheck:scripts, build, check:scripts, check:addonly exit 0.
**Out-of-scope changes**: no. Nine code files, each one named by an item of the prompt or required by its mechanism (`vitest.config.ts` and `package.json` for item 3).
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile, tests and test configuration; the product line only guards a debug global, unchanged where `window` exists.
**Notes**: Run the wall-clock budgets with `npm run test:perf` from `frontend/` (vitest `--tagsFilter=perf`); the default `vitest run` filters the `perf` tag out in `vitest.config.ts` and reports the three tests as skipped. `tagsFilter` in the config file is honoured at run time but typed as a CLI option in vitest 4.1, hence a `@ts-expect-error`; the file is outside both typecheck projects. All runs were above load 20.
**Prompt document name**: 2026-12-01 22:20

**Ticket** (low, found in P-2026-12-01-2220): `tolerant.test.ts:401` carries a second single-shot `expect(ms).toBeLessThan(1000)` (1,001 against 6,001 objects), not in the §3.1 inventory and not touched here; and `irOmitSelfEdit.test.ts:126` keeps its `afterAll` at the 10 s default, outside this prompt's scope (its `beforeAll` already had a timeout).

## 2026-12-02 — merge: test-hygiene into alfonso-frontend-jjtl (P-2026-12-02-0010)
**Prompt**: `claude_2026-12-02_0010_prompt_merge_test-hygiene.md`, a direct merge by `lane-run merge --direct`, no session: `test-hygiene` at `a87ea8c75` into `alfonso-frontend-jjtl`, merge base `3ab6c0ac3`, 4 commits on the branch side.
**Files touched**: merge `d67309174`: 12 files from the branch side (`docs/decisions.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-01_2220_prompt_test_hygiene.md`, `frontend/package.json`, `frontend/src/codegen/textual/__tests__/languageService.test.ts`, `frontend/src/codegen/textual/__tests__/outline.test.ts`, `frontend/src/codegen/textual/__tests__/tolerant.test.ts`, `frontend/src/components/editor-v2/nodes/__tests__/irCollapsedRender.test.ts`, and 4 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `d67309174` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17323 tests in 670 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: Chat C-2026-12-01-1207: no visible change, tests and test configuration only; all gates green, vitest 17323 in 670 files, 0 red at import for the first time.
**Notes**: Rollback tag `pre-test-hygiene` on `3f815904b` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-02-0010/result.json`.
**Prompt document name**: 2026-12-02 00:10

## 2026-12-02 — test: perf budgets in *.perf.test.ts, second single-shot budget dropped, afterAll 60 s, CLAUDE.md §17 (P-2026-12-02-0916)
**Prompt**: `claude_2026-12-02_0916_prompt_test_leftovers.md`, the four leftovers of P-2026-12-01-2220: the three wall-clock tests split into `*.perf.test.ts` siblings run only by `npm run test:perf`, the file naming replacing the `perf` tag; the single-shot `ms < 1000` of `tolerant.test.ts` (viii) dropped; `irOmitSelfEdit.test.ts` `afterAll` at 60 s; `CLAUDE.md` §17 brought to the measured state.
**Files touched**: `5512d1e0f`: `frontend/vitest.config.ts`, `frontend/package.json`, `frontend/src/codegen/textual/__tests__/{languageService,outline,tolerant}.test.ts`, the three new `{languageService,outline,tolerant}.perf.test.ts` beside them, `frontend/src/components/editor-v2/viewpoint/ir/__tests__/irOmitSelfEdit.test.ts`; `b50f92b1a`: `CLAUDE.md`, `AGENTS.md` (regenerated by `npm run gen:agents`); this commit: this entry, `docs/decisions.md` (RC-55), the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: 2026-12-01 22:20
**Causa**: (c)
**Regressions**: no. Touched files alone: 4 files, 162 passed, 0 skipped, load 18.83. Full `npm test` once: 670 of 670 files passed, 17320 passed, 3 skipped, 17323 total, load 36.00 at start, 100.55 at end; trunk `d67309174` per its entry: 17317 passed, 6 skipped, 17323 total, so +3 passed and -3 skipped, the total unchanged. `test:perf`: 3 files, 3 passed, load 21.11. `vitest list`: perf mode lists the 3 siblings, default mode 670 files and none `.perf`. typecheck 0 errors, typecheck:scripts, build, check:scripts, check:addonly, check:agents, check:docs exit 0.
**Out-of-scope changes**: no. Eleven work files, each named by an item of the prompt; `AGENTS.md` is the regenerated artifact item 4 names.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile, tests, test configuration and governance text.
**Notes**: `test:perf` is `vitest run --mode perf`; `vitest.config.ts` is a function of `mode`. The `best` helper of `tolerant.test.ts` (v) moved with its timing. `CLAUDE.md` §17 also names `npm run test:perf` in the command list. Causa c: the inventory of RC-54 missed `:401`. Eleven files against the hard stop of ten: read as the ten work files the prompt names plus the artifact it asks to regenerate.
**Prompt document name**: 2026-12-02 09:16

**Ticket** (low, found in P-2026-12-02-0916): two wall-clock assertions remain in the default run, untagged in RC-54 and outside this prompt's scope: `tolerant.test.ts` (viii) «print within the 50 ms budget» (best of 7, `< 50`) and `languageService.test.ts` «6,000 objects: figures» (best of 7, `analysis < 1000`). Under RC-55 both belong in the `*.perf.test.ts` siblings, their counts staying behind.

## 2026-12-02 — merge: test-leftovers takes alfonso-frontend-jjtl (P-2026-12-02-1013)
**Prompt**: `claude_2026-12-02_1013_prompt_test-leftovers_take_trunk.md`, rendered by `lane-run merge --trunk-into`: the trunk `alfonso-frontend-jjtl` at `7864b4a02` into `test-leftovers` with one `--no-ff` merge commit before the branch's own merge (RC-14), merge base `a02100adb`, 32 commits on the trunk side, 4 on the branch side.
**Files touched**: merge `cff8c1617`: 40 files from the trunk side (`docs/log-inbox/dcn.md`, `docs/log-inbox/multi-tab.md`, two discovery reports, eight prompts, `frontend/package.json`, the DCN probes and `frontend/scripts/tsconfig.probe-dcn.json`, the sim/ and viewpoint/ dash files, `jjtl/executor/executor.ts`, the guard files and their tests, and the rest); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `cff8c1617`: typecheck exit 0, no `error TS`; typecheck:scripts exit 0; vitest 671 of 671 files passed, 17327 passed, 3 skipped, 17330 total, 0 red at import, against the expectation set first from the trunk tip `7864b4a02` (671 files, 17324 passed, 6 skipped, measured read-only in `/Users/alfonso/jjodel-release`) plus the branch's +3 passed, -3 skipped (RC-55); hooks 22 files, 990 passed, equal to the trunk; build exit 0, chunk-size warning only; check:docs 5/5; check:scripts PASS; check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: Chat C-2026-12-01-1207: no visible change on the branch (tests, test config, CLAUDE.md §17, AGENTS.md); no visual probe needed; all gates green, 671 files, 17327 passed, 3 skipped, 0 red at import.
**Notes**: merge-tree re-measured: zero conflicts. Union: none, `docs/decisions.md` and the inboxes auto-merged; 8 probes once each, control RC-56 absent. `frontend/package.json`, changed on both sides, read whole: branch `test:perf` and trunk `typecheck:probe-dcn` side by side, each key once. check:docs counts 5 checks, not the 4 the prompt expected (Check E). Governance files on the branch: `AGENTS.md`, `CLAUDE.md`, go-ahead 10:13.
**Prompt document name**: 2026-12-02 10:13

## 2026-12-02 — merge: test-leftovers into alfonso-frontend-jjtl (P-2026-12-02-1052)
**Prompt**: `claude_2026-12-02_1052_prompt_merge_test-leftovers.md`, rendered by `lane-run merge`: `test-leftovers` at `c47274242` into `alfonso-frontend-jjtl` with one `--no-ff` merge commit of the explicit sha (RC-14), merge base `7864b4a02`, 7 commits on each side.
**Files touched**: merge `5ef0f08ad`: the 15 branch files (`AGENTS.md`, `CLAUDE.md`, `docs/decisions.md`, `docs/log-inbox/harness.md`, two prompts, `frontend/package.json`, `frontend/vitest.config.ts`, three `*.perf.test.ts` and their three `*.test.ts`, `irOmitSelfEdit.test.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `5ef0f08ad`: typecheck exit 0, no `error TS`; typecheck:scripts exit 0; vitest 671 of 671 files passed, 17337 passed, 3 skipped, 17340 total, 0 failed, 0 red at import, against the expectation set first of 17336 (trunk tip 17336, branch net 0); a JSON rerun counted 17336, matching `vitest list` per file (merge minus branch: +6 in `dcnToEsm.test.ts`); hooks 989/990 at load 77, the `laneTracking` timeout and a `laneRun` port in use pass alone 236/236; build exit 0, chunk-size warning only; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: Chat C-2026-12-01-1207: tests, test config, CLAUDE.md §17 and AGENTS.md only, no visible change, no smoke on 3001 needed.
**Notes**: merge-tree re-measured: zero conflicts, no file on both sides, no union. 5 probes as expected (RC-55 once, RC-56 absent, three headings once). Governance files on the branch: `AGENTS.md`, `CLAUDE.md`, go-ahead 10:52. The tip moved by two docs-only commits of another chat (`284c42eda`, `a61c9444f`), accepted as trunk; first parent `a61c9444f`. The +4 of the first vitest run is not traced. Lane board untouched.
**Prompt document name**: 2026-12-02 10:52

## 2026-12-05 — ticket: lane-run handoff refuses section headings with a suffix
**Ticket**: lane-run handoff/resume --fresh refuses a handoff whose section heading carries a suffix, e.g. "## Evidence (all measured or read this session)" or "## Decisions taken (by the chat, ratified)": HANDOFF_SECTIONS is matched with ^## <name>\\s*\\n (scripts/lane-run.mjs:1454), so the section reads as missing.

Seen twice on 2026-12-04/05 (P-2026-12-04-1809, P-2026-12-02-0953): both sessions wrote suffixed headings after a context ceiling. Fixed by hand, originals kept as handoff.md.orig in the lane folders.

Fix options: accept an optional parenthesised suffix in the regex, or make the handoff template say the headings must be exact.
**Priority**: low
**Found in**: P-2026-12-04-1809

## 2026-12-05 — feat: lane board search field for Prompt-ID and chat ID (P-2026-12-05-2208)
**Prompt**: `claude_2026-12-05_2208_prompt_board_search.md`: a search field on the Lanes page of the 4700 board finding lanes by Prompt-ID (P-) and chat ID (C-) over all lanes, results in the 24 h table, `/` and Esc, Enter marks a single match, refresh-safe; short discovery then implementation in one lane. Explicit exception to R-TACK-2 (board frozen, bug fixes only) for this feature only, granted by Alfonso on 2026-12-05 22:07; R-TACK-2 not amended.
**Files touched**: 7 files, all in DOVE. `cc920913f`: `frontend/scripts/lane-board/lane-board.mjs`, `frontend/scripts/hooks/__tests__/laneBoardSearch.test.ts` (new). Docs commit: `docs/discovery/discovery_2026-12-05_board_search.md`, `docs/discovery/discovery_2026-12-05_board_search_P.png`, `docs/discovery/discovery_2026-12-05_board_search_C.png`, this inbox, the prompt's Status line.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Board tests 7 files, 179 of 179 passed (laneBoardSearch 10 new); typecheck:scripts exit 0; check:scripts PASS; check:docs run after this entry. Mutation bench 9 of 9 killed.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — own instance on 4790, Playwright: P- and C- queries rendered, refresh kept query, focus and caret, Esc restored the page; two screenshots in docs/discovery. The chat's check after the merge replaces P8.
**Notes**: No server path: /api already serves all 1891 lanes, so the search is client-side and /api is untouched. The prompt's "/api accepts ?days" is wrong: /api?days=7 serves the page HTML (report, hypothesis 3). /api warm 12-16 ms; search 0.6-57 ms by hit count. Unattended decisions: chat ID matched on the first C- token; a strip/KPI filter empties the field.
**Prompt document name**: 2026-12-05 22:08

## 2026-12-10 — ticket: Routing lanes hit the context ceiling repeatedly; handoff refuses suffixed headings
**Ticket**: Lanes of 2026-12-10 hit the context ceiling repeatedly: P-2026-12-10-1325 three times (Phase 1 before writing the report, Phase 2 before code, Phase 2 before the gates) and P-2026-12-10-1610 once in Phase 2 after writing only one test. All ran heavy tier, model claude-opus-5-5, effort xhigh (forced by --critical-zone-goahead or by the visual-bug Lane line), on dense routing files (handlePosition.ts, edgeUtils.ts, approachSideSwitch.ts) with probes and benches. Each stop costs a handoff, a manual fix of section headings (lanes write headings with suffixes such as «Decisions taken (…)», which `lane-run handoff` refuses) and a resume --fresh. Proposals to evaluate: (1) let `handoff` accept a section heading followed by a parenthesised suffix; (2) a soft warning in the session before the ceiling so the lane writes the handoff and the report first; (3) guidance in prompts of routing lanes: probes write to files and print only summaries, benches print one table; (4) measure whether effort high instead of xhigh changes the ceiling rate on such lanes.
**Priority**: medium
**Found in**: P-2026-12-10-1325

## 2026-12-13 — feat: lane-run merge takes a tree lock, busy exits 3 (P-2026-12-13-1020)
**Prompt**: `claude_2026-12-13_1020_prompt_lane_run_trunk_lock.md`: after two collisions on ~/jjodel-release (01:33, 04:07), one merge at a time per receiving tree: refuse while busy (exit 3, --wait), an mkdir lock per tree handed to the launched lane, stale locks broken, status --all lists them.
**Files touched**: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunLock.test.ts` (new), `frontend/scripts/hooks/__tests__/laneRunDirect.test.ts` (`7cb18a5ed`); `docs/PROTOCOL.md` (`a86a9cb51`); this inbox and the prompt's Status line.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. vitest scripts/ 41 files, 1444 of 1444 passed; typecheck:scripts and check:scripts exit 0; mutation bench 8 of 8 killed. check:docs keeps its old reds B and E only.
**Out-of-scope changes**: yes. `laneRunDirect.test.ts` lost its 'running lane' fallback case, which the new refusal replaces by design; six files in all, one over the five of rule 19.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: RC-56 is provisional, in P16 only: no row in docs/decisions.md yet. A merge session's lock is released lazily (its exit.txt), since no lane-run process outlives it; the worker removes its lock itself. A lane resumed after it exits does not retake the lock; runningIn still blocks merges while it runs.
**Prompt document name**: 2026-12-13 10:20

## 2026-12-13 — merge: lane-run-trunk-lock into alfonso-frontend-jjtl (P-2026-12-13-1055)
**Prompt**: `claude_2026-12-13_1055_prompt_merge_lane-run-trunk-lock.md`: one --no-ff merge of a8f3fb518 (lane-run-trunk-lock, 4 commits, base 08e7ed19b) into the trunk; governance file docs/PROTOCOL.md on Alfonso's yes.
**Files touched**: merge `e5624db58`: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunLock.test.ts` (new), `frontend/scripts/hooks/__tests__/laneRunDirect.test.ts`, `docs/PROTOCOL.md`, `docs/log-inbox/harness.md`, the P-2026-12-13-1020 prompt; then this inbox and this prompt's Status line.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: no. Zero conflicts, no union, probe once. typecheck, typecheck:scripts, build exit 0; check:agents, check:scripts, check:addonly PASS; hooks 1007 of 1007 (trunk 1000 + 7). vitest 737 files, 18571 tests, 20 failed: the trunk tip's red set, no new failure (ebnfDiagnostics timed out under load, 28/28 alone). check:docs 3/5, B and E as on the tip.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Partial because the trunk tip f844c9be3 was already red (left by a72777686): requiredRepeats (4 assertions), dataManagerPicker (selection box-shadow), 15 s timeouts under load (dcnToEsm, ebnfDelta, cascade, lowerBound, requiredParts), check:docs B (Corregge missing, claude-code-log.md:18 and :28) and E (front "codegen (textual)"). Gates judged on that set by ACK of chat C-2026-12-13-0108. Separate lane owed.
**Prompt document name**: 2026-12-13 10:55

## 2026-12-13 — feat: lane-run runs lanes and gates on the .nvmrc node engine (P-2026-12-13-1301)
**Prompt**: `claude_2026-12-13_1301_prompt_lane_run_node_engine.md`: lanes ran on the caller's node (v23 or v26), the trunk on 22/23; short discovery, then one engine from .nvmrc enforced by lane-run (re-exec or refuse, --engine override, engine line, engine.txt, status).
**Files touched**: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunEngine.test.ts` (new), `frontend/scripts/hooks/__tests__/laneRun.test.ts` (`492ca1f07`); `docs/PROTOCOL.md`, `docs/harness/gates.md` (`ea6f279db`); `docs/discovery/discovery_2026-12-13_node_engine.md` (`a612490a1`); this inbox and the prompt's Status line.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. vitest scripts/ 42 files, 1451 of 1451; typecheck:scripts and check:scripts exit 0; bench 15 of 15 mutants killed. A first run had 3 probe tests red, caused by this lane and fixed before the commit. check:docs keeps its old red B (2026-12-04 entries) only.
**Out-of-scope changes**: yes. Eight files, over the five of rule 19; two harness docs where the prompt named one; `laneRun.test.ts:370` now expects the engine's directory, not the suite node's.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Engine is node 22 (.nvmrc 22.12.0 -> /opt/homebrew/opt/node@22, v22.23.3): nothing needs 26 (Claude Code is native, CI pins 22.x). Existing lane-run suites now re-exec on node 22 when vitest runs on 23. Open: the 3001 dev server and the lane-board plist still run node 23; requiredRepeats stays red on 22 until P-2026-12-13-1300. Report: docs/discovery/discovery_2026-12-13_node_engine.md.
**Prompt document name**: 2026-12-13 13:01

## 2026-12-13 — merge: lane-run-node-engine into alfonso-frontend-jjtl (P-2026-12-13-1640)

**Prompt**: `claude_2026-12-13_1640_prompt_merge_lane-run-node-engine.md`: merge session of the lane-run node engine (P-2026-12-13-1301), governance go-ahead from Alfonso (PROTOCOL.md P16)
**Files touched**: merge `ff94c4a14`; this inbox; Status line of the prompt
**Outcome**: ✅ completed (closed by the chat after the session's hard stop)
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (harness and docs only, nothing under frontend/src)
**Notes**: load 300-600 and swap near full during the run; vitest re-run as 6 shards (18578 tests, 32 failed: 27 timeouts in untouched files, 4 requiredRepeats as on the trunk tip, 1 timing race in the laneRunLock --wait test that passes alone, ticket handed to P-2026-12-13-1651). check:addonly, typecheck, build, check:agents, check:scripts pass; check:docs B red only on entries the merge does not touch.
**Prompt document name**: 2026-12-13 16:40

## 2026-12-13 — feat: lane-run takes over the verified gates (P-2026-12-13-1855)
**Prompt**: `claude_2026-12-13_1855_prompt_harness_verified_gates.md`: implement RC-57 in lane-run: push after a green direct merge (PUSH_POLICY), critical-zone go-ahead by default, governance cited by a decision of Alfonso, log rotation at merge above 40, isolated rerun of red test files, load admission at start.
**Files touched**: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunVerifiedGates.test.ts` (new), `laneRun.test.ts`, `laneRunEngine.test.ts`, `laneRunRouting.test.ts` (`cb38cc938`); `docs/PROTOCOL.md`, `docs/harness/gates.md`, `docs/discovery/discovery_2026-12-13_verified_gates.md`, this inbox and the prompt's Status line (docs commit).
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. New suite 18 of 18; bench 6 of 6 mutants killed. typecheck, typecheck:scripts, check:scripts, build exit 0. Full vitest 741 files, 17 failed in 7 untouched src/ files (src/ identical to the tip): requiredRepeats 4 as on the trunk tip, the rest 15 s timeouts at load 175 that pass alone with time.
**Out-of-scope changes**: yes. Ten files, over the five of rule 19, without a pause (unattended lane); all inside the DOVE.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Session 1c7e8c33 continued 04ce30e7 after its context ceiling. Push refused inside a Claude Code session (CLAUDECODE or JJODEL_LANE_LOG): the chat runs lane-run through osascript, so its merges push. Rotation and push live only in the direct worker; --launch merges keep the old path. master added to the never-push list. Report: docs/discovery/discovery_2026-12-13_verified_gates.md.
**Prompt document name**: 2026-12-13 18:55

## 2026-12-13 — merge: harness-verified-gates into alfonso-frontend-jjtl (P-2026-12-13-2047)

**Prompt**: `claude_2026-12-13_2047_prompt_merge_harness-verified-gates.md`: merge session of the verified gates in lane-run (P-2026-12-13-1855), governance go-ahead from Alfonso on docs/PROTOCOL.md (RC-57, P16)
**Files touched**: merge `53c965c72`; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (harness and docs only, nothing under frontend/src; 3001 answers 200)
**Notes**: zero conflicts, no union. Vitest 18623 tests in 741 files as expected (trunk 18605/740 + 18): 8 failed, 4 requiredRepeats as on the trunk tip and 4 timeouts at load ~20 that pass alone (64/64). Hooks 1032/26 (1014 + 18). check:addonly, typecheck, typecheck:scripts, build, check:agents, check:scripts pass; check:docs 4/5, B red only on entries the merge does not touch.
**Prompt document name**: 2026-12-13 20:47

## 2026-12-13 — feat: discovery cache keyed by blob sha, Phase 1 never skipped (P-2026-12-13-1856)
**Prompt**: `claude_2026-12-13_1856_prompt_discovery_cache_phase1.md`: Phase 1 report on a cache of discovery findings keyed by git blob sha; Phase 2 (chat C-2026-12-13-1850, unattended) implements its §6 with `skip: never`: sidecar index per report, `## Findings in scope` injected by lane-run start, 1-in-4 sampling check.
**Files touched**: `6ccc0a5bf`: `docs/discovery/discovery_2026-12-13_discovery_cache.md`; `81c899b15`: `frontend/scripts/gates/findings-index.ts` (new), `frontend/scripts/gates/__tests__/findings-index.test.ts` (new), `frontend/scripts/lane-run.mjs`, `frontend/package.json`; docs commit: `docs/PROTOCOL.md` (P4, P16), `docs/HARNESS-DOCS.md` §4.2, `docs/decisions.md` (RC-58), `.claude/skills/discovery-report/SKILL.md`, the prompt's Status line, this inbox.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. New suite 18 of 18; bench 6 of 6 mutants killed. typecheck, typecheck:scripts, check:scripts exit 0. Full vitest 742 files, 7 red, all in frontend/src identical to trunk tip 53c965c72: requiredRepeats 4 as on the tip, the rest timeouts at load 300-518 (four files rerun alone still time out at load 518).
**Out-of-scope changes**: yes. Nine files, over the five of rule 19, confirmed by the Phase 2 message (report §6.7); the lab's test Prompt-ID sits before FRONT_FROM to avoid a fronts.json fixture.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Session b8f289de continued d7e26379 after its context ceiling. docs/discovery/index/ is not created here (no back-fill): the cache switches on with the first report that runs `npm run findings -- --write`; until then start's stdin is unchanged. Stale is judged before reusability, so an inferred finding on changed files is listed stale. Report: docs/discovery/discovery_2026-12-13_discovery_cache.md §6.
**Prompt document name**: 2026-12-13 18:56

## 2026-12-14 — feat: merge gates against the receiving tip, light tier trial (P-2026-12-13-2345)
**Prompt**: `claude_2026-12-13_2345_prompt_harness_merge_gates.md`: levers 1, 4, 7 of the report of P-2026-12-13-2230. Direct-merge vitest and check:docs green when their reds are a subset of the receiving tip's; scripts-only merges run only the frontend/scripts tests; merge sessions light for a 20-merge trial; RC-59 row, P16, gates.md.
**Files touched**: `1414bfb6b`: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunMergeGates.test.ts` (new), `laneRun.test.ts`, `laneRunVerifiedGates.test.ts`, `frontend/scripts/lane-templates/merge-into-trunk.md`, `trunk-into-branch.md`; docs commit: `docs/decisions.md` (RC-59), `docs/PROTOCOL.md` (P16), `docs/harness/gates.md`, this entry, the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. New suite 11 of 11, bench 14 of 14 mutants killed; laneRun.test.ts + laneRunVerifiedGates.test.ts 175 of 175 after 7 expectations moved to the new rule. typecheck, typecheck:scripts, check:scripts exit 0, build exit 0. Full vitest 6 red files, all under frontend/src, none importing frontend/scripts: requiredRepeats assertions as on the tip, the rest 15 s timeouts at load ~40.
**Out-of-scope changes**: yes. Ten files, over the five of rule 19. Adopted by the chat under RC-25 (00:40): the two merge templates (COSA 1), scripts scope narrowed to no file under frontend/ outside frontend/scripts/, merge --tier heavy opts out and --tier light refused, check:docs compared per check.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Session c6501dba continued e8715fd0 after its context ceiling. The six red files rerun alone at load 36-40 stayed red (23 failed, mostly timeouts): not conclusive about load, and not this diff, which touches no file the red tests import. check:docs per check: a new error inside a check already red on the tip passes (gates.md says so). Trial counter starts empty: the first merge session to fall back writes it.
**Prompt document name**: 2026-12-13 23:45

## 2026-12-14 — feat: ceilings continue without the chat, read windows, Phase 2 fresh (P-2026-12-14-0010)
**Prompt**: `claude_2026-12-14_0010_prompt_harness_ceilings.md`: levers 2, 3, 6 of the report of P-2026-12-13-2230. A sealed ceiling stop continues through `lane-run after-exit` with no chat, cap three; handoffs gain `## Read windows` with blob shas; resume after a Phase 1 hard stop starts fresh from the committed report; RC-60 row, P13, P16, gates.md.
**Files touched**: `a4717fe2e`: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/context-ceiling.mjs`, `frontend/scripts/hooks/__tests__/laneRunCeilings.test.ts` (new), `contextCeiling.test.ts`, `laneRun.test.ts`; docs commit: `docs/decisions.md` (RC-60), `docs/PROTOCOL.md` (P13, P16), `docs/harness/gates.md`, this entry, the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Scripts tests 46 files, 1511 passed before a header-only comment edit; the three touched files rerun after it, 203 of 203. typecheck, typecheck:scripts, check:scripts exit 0. Bench: lane-run 15 of 15 mutants killed, hook 3 of 3, hook restored byte-identical (cmp).
**Out-of-scope changes**: yes. Ten files, over the five of rule 19. The hook context-ceiling.mjs and its test, outside the DOVE list and a HARD STOP item, adopted by the chat under RC-25 (option A): its deny text is the only instruction a session gets at the ceiling, so it names `## Read windows`, and `git hash-object <path>` is allowed above hard.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Session continued 3555c958 after its context ceiling. Q2: the automatic path lived only behind `wait --continue-on-ceiling`, which no skill or doc passed; the detached wrapper did nothing after exit. 130 of 139 sealed handoffs on disk were ceiling continuations. Cap binds manual `resume --fresh` too. Phase 2 fresh only on resume, never on go (RC-52). No handoff template under .claude/skills/ to update. Bench: /tmp/rc60bench, .agent-logs/rc60-bench.log.
**Prompt document name**: 2026-12-14 00:10

## 2026-12-14 — merge: harness-ceilings into alfonso-frontend-jjtl (P-2026-12-14-0302)
**Prompt**: `claude_2026-12-14_0302_prompt_merge_harness-ceilings.md`, a direct merge by `lane-run merge --direct`, no session: `harness-ceilings` at `90cc14e90` into `alfonso-frontend-jjtl`, merge base `f7d5b4ff5`, 2 commits on the branch side.
**Files touched**: merge `36f2148dd`: 10 files from the branch side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-14_0010_prompt_harness_ceilings.md`, `frontend/scripts/hooks/__tests__/contextCeiling.test.ts`, `frontend/scripts/hooks/__tests__/laneRun.test.ts`, `frontend/scripts/hooks/__tests__/laneRunCeilings.test.ts`, and 2 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `36f2148dd` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1438 tests in 38 files, scope scripts, 0 red at import, hooks 1056; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: dev server on 3001 answers HTTP 200; the merge changes only frontend/scripts and docs, nothing the app renders (RC-53, RC-57)
**Notes**: Rollback tag `pre-harness-ceilings` on `0c5565e48` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-14-0302/result.json`.
**Prompt document name**: 2026-12-14 03:02

## 2026-12-15 — feat: the direct merge's vitest rerun waits for the load to fall (P-2026-12-15-0935)
**Prompt**: `claude_2026-12-15_0935_prompt_harness_load_rerun.md`: after merge P-2026-12-14-1403 was blocked by load timeouts, the direct worker defers the RC-57 rerun until the load falls. Hard stop on the RC-56 lock and on vitest 4.1.4 naming no timeout; the chat's GO (RC-25) set the trigger by load, the class as information, COSA 3 dropped.
**Files touched**: `a71f2c648`: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunLoadRerun.test.ts` (new), `laneRunVerifiedGates.test.ts`, `laneRunDirect.test.ts`, `laneRunLock.test.ts`; docs commit: `docs/decisions.md` (RC-61), `docs/PROTOCOL.md` (P16), `docs/harness/gates.md`, this entry, the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: yes, fixed in the lane. The full vitest run (load ~57) hung one `laneRunDirect` test: its lab read the real load, so its red vitest waited; `laneRunDirect` and `laneRunLock` labs now stub `LANE_RUN_LOADAVG=0`, scripts tests 1525 of 1525 after. typecheck, typecheck:scripts, check:scripts exit 0. Full vitest 10 red files: that one, plus 9 under frontend/src (timeouts at 15-180 s and the `requiredRepeats` assertions of the tip's before-suite on P-2026-12-14-1403), none touched by this diff.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Bench 19 of 19 mutants killed (listed in the code commit). `result.json` `rerun` is now an object; two `laneRunVerifiedGates` expectations moved to it, `go` reads both shapes. The lock stays held during the wait, up to 20 min beyond the gates (1403 held it ~61 min).
**Prompt document name**: 2026-12-15 09:35

## 2026-12-15 — discovery: harness cost after RC-57..RC-61, tokens, time, interventions (P-2026-12-15-1350)
**Prompt**: `claude_2026-12-15_1350_prompt_harness_cost_reanalysis.md`: Phase 1 read-only reanalysis of where the harness spends tokens, wall time and Alfonso's interventions, against the baseline of P-2026-12-13-2230, with ranked levers.
**Files touched**: `docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md` (new), `docs/discovery/index/discovery_2026-12-15_harness_cost_reanalysis.jsonl` (new), `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-15_1350_prompt_harness_cost_reanalysis.md` (Status)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: New window 22 lanes, figures are directions. Top three levers: lock for every trunk writer, before-suite cache on frontend tree plus governance docs (59 of 72 min), suite semaphore with load net of our own suite (one suite = load 63). One ceiling continuation (sessions adec659d, cc8c60e4). Four decisions await Alfonso (report §7). Scripts under /tmp/p1350, commands in §0.1.
**Prompt document name**: 2026-12-15 13:50

## 2026-12-15 — merge: harness-cost-reanalysis into alfonso-frontend-jjtl (P-2026-12-15-1420)
**Prompt**: `claude_2026-12-15_1420_prompt_merge_harness-cost-reanalysis.md`, a direct merge by `lane-run merge --direct`, no session: `harness-cost-reanalysis` at `3249b3d1d` into `alfonso-frontend-jjtl`, merge base `b2e8d01f9`, 2 commits on the branch side.
**Files touched**: merge `fa05d06a5`: 4 files from the branch side (`docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md`, `docs/discovery/index/discovery_2026-12-15_harness_cost_reanalysis.jsonl`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-15_1350_prompt_harness_cost_reanalysis.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `fa05d06a5` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1447 tests in 39 files, scope scripts, 0 red at import, hooks 1065; 1 failed; new red: scripts/hooks/__tests__/laneRunLock.test.ts; rerun at load 6.53 after 120 s waiting for the load, 20.99/26.6 during the after-suite, under the tree lock: scripts/hooks/__tests__/laneRunLock.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: localhost:3001 answers 200; docs-only merge (discovery report, index, log entry), no UI change
**Notes**: Rollback tag `pre-harness-cost-reanalysis` on `fa65aa360` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-15-1420/result.json`. rerun: `scripts/hooks/__tests__/laneRunLock.test.ts` (green alone, RC-57).
**Prompt document name**: 2026-12-15 14:20

## 2026-12-15 — feat: the RC-56 lock holds for every trunk writer, push after resolve and go (P-2026-12-15-1430)
**Prompt**: `claude_2026-12-15_1430_prompt_harness_trunk_lock_push.md`: levers 2 and 5 of the report of P-2026-12-15-1350. A pre-commit hook enforcing the RC-56 lock, `lane-run install-hooks [--check]`, session lanes in the trunk tree take the lock, lock waits and refusals recorded, push after a vitest-only resolve and after the GO of a session merge (trial of ten). RC-62.
**Files touched**: `677adfda5`: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/git/pre-commit.mjs` (new), `frontend/scripts/hooks/__tests__/laneRunTrunkLock.test.ts` (new); docs commit: `docs/decisions.md` (RC-62), `docs/PROTOCOL.md` (P16), `docs/harness/gates.md`, the prompt's Status, this inbox
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: yes, fixed in the lane. The `hooks: warning:` line of merge turned three `laneRun.test.ts` Request-line tests red (they assert no `warning:` in stdout); reworded to `hooks: check failed (<state>)`, green in the full run.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 8 files, all in DOVE. Bench: 17 of 17 lane-run and 3 of 3 hook mutants killed. Hook ~90 ms, 10 ms over bare node (load 9). Unattended under RC-25: holder by env LANE_RUN_LOCK_HOLDER, session lock test = trunk branch checked out, trial shape as RC-59. Full vitest: 2 src files red (load 45-54); dcnToEsm green alone, requiredRepeats red on the tip (ticket below). Context-ceiling continuation of session afcc3ca8. The chat runs `lane-run install-hooks` in ~/jjodel after the merge.
**Prompt document name**: 2026-12-15 14:30

## 2026-12-15 — ticket: requiredRepeats.test.ts red on the trunk tip, 5 tests
**Ticket**: `frontend/src/codegen/textual/__tests__/requiredRepeats.test.ts` fails 5 tests (R-TXT-118 slices 2 and 3, R-TXT-119 slice 4; e.g. `{ rewritten: 76 }` against 81, 65 against 70) on a tree whose `frontend/src`, `vitest.config.ts` and `package.json` are byte-identical to `18719563f` (fa65aa360 plus a prompt doc). Red alone too, at load 10: not a load artefact. Likely the textual commits of P-2026-12-15-1235 (merged by P-2026-12-15-1345) against the fixtures the test counts.
**Priority**: high
**Found in**: P-2026-12-15-1430
**Detail**: .agent-logs/p1430-src-rerun-20261215-150321.log in ~/jjodel-w-trunklock

## 2026-12-15 — merge: harness-trunk-lock into alfonso-frontend-jjtl (P-2026-12-15-1507)
**Prompt**: `claude_2026-12-15_1507_prompt_merge_harness-trunk-lock.md`, a direct merge by `lane-run merge --direct`, no session: `harness-trunk-lock` at `7361df3ee` into `alfonso-frontend-jjtl`, merge base `fa65aa360`, 3 commits on the branch side.
**Files touched**: merge `d28186bd3`: 8 files from the branch side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-15_1430_prompt_harness_trunk_lock_push.md`, `frontend/scripts/hooks/__tests__/laneRunTrunkLock.test.ts`, `frontend/scripts/hooks/git/pre-commit.mjs`, `frontend/scripts/lane-run.mjs`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `d28186bd3` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1459 tests in 40 files, scope scripts, 0 red at import, hooks 1077; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: localhost:3001 answers 200; harness-only merge (lane-run.mjs, git pre-commit hook, scripts tests, docs), no UI change
**Notes**: Rollback tag `pre-harness-trunk-lock` on `8698b90da` (RC-31). Union: `docs/log-inbox/harness.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-15-1507/result.json`.
**Prompt document name**: 2026-12-15 15:07

## 2026-12-15 — feat: result cache for the direct merge's before-suite (P-2026-12-15-1530)
**Prompt**: `claude_2026-12-15_1530_prompt_harness_before_suite_cache.md`: lever 1 of the report of P-2026-12-15-1350. Verify which paths outside `frontend/` tests read, key the before-suite on them from git objects, never write a run under load, live check 1 in 4 (1 in 10 after 20 agreeing), prune at 14 days, `merge --no-suite-cache`. RC-63.
**Files touched**: `471c3fdca`: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunSuiteCache.test.ts` (new); docs commit: `docs/decisions.md` (RC-63), `docs/PROTOCOL.md` (P16), `docs/harness/gates.md`, the prompt's Status, this inbox
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 7 files, all in DOVE. 12 tests; 25 of 25 mutants killed, config-blob mutant equivalent (the frontend/ tree holds it). Under RC-25: docs/log-inbox/ keyed against the prompt's list (laneTracking.test.ts:574 reads it), day, tree, branch, nuXmv and env keyed. Full vitest once: requiredRepeats red on the tip (open ticket), dcnToEsm 2 timeouts at load 22.6, green alone. Context-ceiling continuation of session 70014e13.
**Prompt document name**: 2026-12-15 15:30

## 2026-12-15 — merge: harness-suite-cache into alfonso-frontend-jjtl (P-2026-12-15-1610)
**Prompt**: `claude_2026-12-15_1610_prompt_merge_harness-suite-cache.md`, a lane-run merge session (direct fell back: governance file `docs/PROTOCOL.md`, go-ahead given): `harness-suite-cache` at `c11313d98` into `alfonso-frontend-jjtl`, merge base `d28186bd3`, 3 commits on the branch side.
**Files touched**: merge `2edd931eb`: 7 files from the branch side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-15_1530_prompt_harness_before_suite_cache.md`, `frontend/scripts/hooks/__tests__/laneRunSuiteCache.test.ts`, `frontend/scripts/lane-run.mjs`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `2edd931eb`: typecheck exit 0, 0 errors; typecheck:scripts exit 0; vitest scope scripts 1471 tests in 41 files, 0 red (tip 1459 in 40, 3 files red by timeout); hooks 1089 in 31 (tip 1077); build exit 0; check:docs exit 1, inherited: B; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: localhost:3001 answers 200; harness-only merge (lane-run.mjs, scripts tests, docs), no UI change
**Notes**: Rollback tag `pre-harness-suite-cache` on `1fc3d5181` (RC-31). Union: `docs/log-inbox/harness.md`, trunk's 1507 entry then branch's 1530 entry. Probes all as expected (RC-63 once, RC-64 none). Untracked `.agents/` and `.codex/` appeared at 16:31 during the vitest run; left untouched.
**Prompt document name**: 2026-12-15 16:10

## 2026-12-15 — feat: optional compact profile for lane sessions, sticky per lane (P-2026-12-15-1645)
**Prompt**: `claude_2026-12-15_1645_prompt_harness_compact_profile.md`: apply the Codex kit patch (compact.json: `disableSynced`, `batchReads`) and make the profile sticky per lane: start reads the file, every later launch inherits the last `runs.jsonl` line's `compact`, off always wins. RC-65.
**Files touched**: `6cdeb8e01`: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunRouting.test.ts`; docs commit: `docs/decisions.md` (RC-65), `docs/harness/gates.md`, the prompt's Status, this inbox
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Patch applied clean on c31f381c7; four Claude launches confirmed, the fifth `launch` is the node direct-run worker. 11 compact tests (patch 3 + 8); 10 of 10 mutants killed, a first fresh-ordering mutant equivalent. Gates: typecheck:scripts 0, check:scripts 0, scripts tests 1560 in 50. compact.json not created, kit not committed.
**Prompt document name**: 2026-12-15 16:45

## 2026-12-15 — merge: harness-compact-profile into alfonso-frontend-jjtl (P-2026-12-15-2221)
**Prompt**: `claude_2026-12-15_2221_prompt_merge_harness-compact-profile.md`, a direct merge by `lane-run merge --direct`, no session: `harness-compact-profile` at `4801eaf14` into `alfonso-frontend-jjtl`, merge base `d5af37393`, 3 commits on the branch side.
**Files touched**: merge `7c4f17a49`: 6 files from the branch side (`docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-15_1645_prompt_harness_compact_profile.md`, `frontend/scripts/hooks/__tests__/laneRunRouting.test.ts`, `frontend/scripts/lane-run.mjs`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `7c4f17a49` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1482 tests in 41 files, scope scripts, 0 red at import, hooks 1100; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat, unattended: localhost:3001 answers 200; harness-only merge (lane-run.mjs, scripts tests, docs), no UI change
**Notes**: Rollback tag `pre-harness-compact-profile` on `d5af37393` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-15-2221/result.json`.
**Prompt document name**: 2026-12-15 22:21

## 2026-12-15 — feat: suite-cache after-suite records and a fenced log inbox (P-2026-12-15-1615)
**Prompt**: `claude_2026-12-15_1615_prompt_harness_suite_cache_hits.md`: a direct merge's after-suite, complete and not under load, writes a suite-cache record under the merge commit's key with the rerun's low-load greens folded in; `docs/log-inbox/` fenced out of the base key with its readers, so a closure-commit tip is a partial hit running only them; RC-63's live check on partial hits too. RC-64.
**Files touched**: `6942e31ae`: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunSuiteCache.test.ts`; docs commit: `docs/decisions.md` (RC-64), `docs/PROTOCOL.md` (P16), `docs/harness/gates.md`, the prompt's Status, this inbox
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 6 files, in DOVE. 19 tests (7 new); 14 of 14 mutants killed, unlisted probe reader caught. Gates: typecheck:scripts 0, check:scripts 0, scripts tests 50 files 1556 green; check:docs red on Check B only, 12 errors in claude-code-log.md, maintenance.md, simulation.md, untouched here (inherited). Under RC-25: records named by base key, no record on a partial hit. Resumed after a network drop (ENOTFOUND).
**Prompt document name**: 2026-12-15 16:15

## 2026-12-15 — merge: harness-suite-cache-hits takes alfonso-frontend-jjtl (P-2026-12-15-2242)
**Prompt**: `claude_2026-12-15_2242_prompt_harness-suite-cache-hits_take_trunk.md`, a lane-run merge session (direct fell back: governance file `docs/PROTOCOL.md`, go-ahead given; `lane-run.mjs` changed on both sides): the trunk `alfonso-frontend-jjtl` at `977141f75` into `harness-suite-cache-hits`, merge base `d5af37393`, 6 commits on the trunk side (RC-14).
**Files touched**: merge `d571b612b`: 7 files from the trunk side (`docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-15_1645_prompt_harness_compact_profile.md`, `docs/prompts/claude_2026-12-15_2221_prompt_merge_harness-compact-profile.md`, `frontend/scripts/hooks/__tests__/laneRunRouting.test.ts`, `frontend/scripts/lane-run.mjs`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `d571b612b`: typecheck exit 0, 0 errors; typecheck:scripts exit 0; vitest scope scripts 1489 tests in 41 files, 0 red (expected: trunk 1482 + branch 7; branch tip 1478, 0 red); hooks 1107 in 31 (trunk 1100 + 7); build exit 0; check:docs exit 1, inherited: B; check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface, harness-only branch (lane-run.mjs, scripts tests, docs); scripts tests 1489 green on the merged tree
**Notes**: Union: `docs/decisions.md` RC-65 (trunk) then RC-64 (branch); `docs/log-inbox/harness.md` trunk's file whole, then the branch's 1615 entry. Probes all as expected (RC-66 none). `lane-run.mjs` auto-merged: compact profile and suite cache in disjoint regions, no shared identifier, no duplicate declaration, `node --check` OK.
**Prompt document name**: 2026-12-15 22:42

## 2026-12-15 — merge: harness-suite-cache-hits into alfonso-frontend-jjtl (P-2026-12-15-2257)
**Prompt**: `claude_2026-12-15_2257_prompt_merge_harness-suite-cache-hits.md`, a lane-run merge session (direct fell back: governance file `docs/PROTOCOL.md`, go-ahead given 2026-12-15 22:57): `harness-suite-cache-hits` at `450bb9579` into `alfonso-frontend-jjtl`, merge base `977141f75`, 6 commits on the branch side, 0 on the trunk side besides this prompt (RC-14).
**Files touched**: merge `c072473a4`: 8 files from the branch side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-15_1615_prompt_harness_suite_cache_hits.md`, `docs/prompts/claude_2026-12-15_2242_prompt_harness-suite-cache-hits_take_trunk.md`, `frontend/scripts/hooks/__tests__/laneRunSuiteCache.test.ts`, `frontend/scripts/lane-run.mjs`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `c072473a4`: typecheck exit 0, 0 errors; typecheck:scripts exit 0; vitest scope scripts 1489 tests in 41 files, 0 red (expected: trunk tip 1482 + branch 7, branch tip 1489); hooks 1107 in 31 (trunk 1100 + 7); build exit 0; check:docs exit 1, inherited: B; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: localhost:3001 answers 200; harness-only merge (lane-run.mjs, scripts tests, docs), no UI change; scripts tests 1489 green
**Notes**: Union: none; merge-tree zero conflicts, committed tree equals the merge-tree result `5405821ca`. Probes: RC-64 once, both branch inbox headings once, RC-66 none. Lane board not restarted: no file under `frontend/scripts/lane-board/`. 3001 up, not restarted.
**Prompt document name**: 2026-12-15 22:57

## 2026-12-15 — feat: digest with veto for short ratifications, two-week trial, compact profile measure (P-2026-12-15-2330)
**Prompt**: `claude_2026-12-15_2330_prompt_harness_digest_trial.md`: lever 7 of the report of P-2026-12-15-1350 as a trial 2026-12-16 to 2026-12-29 (digest, 48 hours of silence ratify, veto reverts), the `ratified by digest <date>` header in the digest parser, and the first measure of the RC-65 compact profile. RC-66.
**Files touched**: `30fb81491`: `frontend/scripts/gates/docs-digest.ts`, `frontend/scripts/gates/__tests__/docsDigest.test.ts`; docs commit: `docs/decisions.md` (RC-66), `docs/PROTOCOL.md` (P16), `docs/harness/ratification-digest.md` (new), the prompt's Status, this inbox
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Compact profile: fresh-run first call median 54 414 (10 lanes) to 52 611 (3 lanes), -1 803 (-3.3 %), a direction (spread 15.8k). Register parse byte-identical before and after the code (1073 rows); bench 15 of 15 killed. Gates: typecheck:scripts 0, check:scripts pass, scripts tests 1571 in 49, check:agents pass, check:docs B red on 12 inherited entries (none in this inbox). List (c) puts the MODELS demo back as Alfonso's, which RC-57 had let go: flagged. docs/digest/README.md outside DOVE.
**Prompt document name**: 2026-12-15 23:30

## 2026-12-15 — merge: harness-digest-trial takes alfonso-frontend-jjtl (P-2026-12-15-2328)
**Prompt**: `claude_2026-12-15_2328_prompt_harness-digest-trial_take_trunk.md`, a direct merge by `lane-run merge --direct`, no session: `alfonso-frontend-jjtl` at `80487fc9b` into `harness-digest-trial`, merge base `977141f75`, 9 commits on the trunk side.
**Files touched**: merge `34c717366`: 9 files from the trunk side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-15_1615_prompt_harness_suite_cache_hits.md`, `docs/prompts/claude_2026-12-15_2242_prompt_harness-suite-cache-hits_take_trunk.md`, `docs/prompts/claude_2026-12-15_2257_prompt_merge_harness-suite-cache-hits.md`, `frontend/scripts/hooks/__tests__/laneRunSuiteCache.test.ts`, and 1 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `34c717366` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1505 tests in 41 files, scope scripts, 0 red at import, hooks 1107; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface: harness-only branch (docs, register parser, scripts tests); gates green on the merged branch tree
**Notes**: Union: `docs/decisions.md`, `docs/log-inbox/harness.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-15-2328/result.json`.
**Prompt document name**: 2026-12-15 23:28

## 2026-12-16 — merge: harness-digest-trial into alfonso-frontend-jjtl (P-2026-12-15-2347)
**Prompt**: `claude_2026-12-15_2347_prompt_merge_harness-digest-trial.md`, a direct merge by `lane-run merge --direct`, no session: `harness-digest-trial` at `8760e8700` into `alfonso-frontend-jjtl`, merge base `80487fc9b`, 6 commits on the branch side.
**Files touched**: merge `85333cd88`: 8 files from the branch side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/ratification-digest.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-15_2328_prompt_harness-digest-trial_take_trunk.md`, `docs/prompts/claude_2026-12-15_2330_prompt_harness_digest_trial.md`, `frontend/scripts/gates/__tests__/docsDigest.test.ts`, `frontend/scripts/gates/docs-digest.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `85333cd88` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1505 tests in 41 files, scope scripts, 0 red at import, hooks 1107; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: localhost:3001 answers 200; docs and register parser only, no UI change
**Notes**: Rollback tag `pre-harness-digest-trial` on `80487fc9b` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-15-2347/result.json`.
**Prompt document name**: 2026-12-15 23:47

## 2026-12-16 — feat(lane-run): suite slot, load net of own suite, handoff checks, light-tier trial closed (P-2026-12-15-1630)
**Prompt**: `claude_2026-12-15_1630_prompt_harness_suite_semaphore_load.md`: levers 3, 4, 9 of the report of P-2026-12-15-1350: one machine-wide full-suite slot, start admission and the RC-61 wait net of our own suite, automatic handoff naming the failed condition and accepting the lane's new files, RC-59 (3) light-tier trial closed. Two sessions (context-ceiling continuation before the docs commit).
**Files touched**: `95685044c`: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRun.test.ts`, `laneRunLoadRerun.test.ts`, `laneRunMergeGates.test.ts`, new `laneRunSuiteSlot.test.ts`, new `laneRunHandoffChecks.test.ts`; docs commit: `docs/decisions.md` (RC-67, RC-68), `docs/PROTOCOL.md` (P16), `docs/harness/gates.md`, this entry, the Status flip.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck 0, typecheck:scripts 0, check:scripts PASS 198 files, scripts tests 43 files 1506 passed plus the two new files, the six touched test files 205 passed after the renumber; mutation bench 25 of 25 killed (list in the `95685044c` body). The one full vitest run: 751 files passed, 5 files and 13 tests red, all under `frontend/src`, which the lane does not touch.
**Out-of-scope changes**: no (11 files, above five, all named by the prompt's DOVE; `run-quiet.mjs` not changed)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: RC-66 was taken on trunk (P-2026-12-15-2330), so this lane uses RC-67 and RC-68: the merge keeps both rows after RC-64. Option (a) of point 2, numbers in RC-67 and gates.md. Full-suite reds are known tickets (jjsem-fragment-trims.md:22, stacked-edges.md:22). Incident: the bench's `pkill -f _mut_lane-run` also hit 3 orphan processes of ~/jjodel-w-node22all (pids 78622 85330 94054, from 2026-12-13); they trap TERM, are still alive, and were not touched again.
**Prompt document name**: 2026-12-15 16:30

## 2026-12-16 — merge: harness-suite-load takes alfonso-frontend-jjtl (P-2026-12-16-0021)
**Prompt**: `claude_2026-12-16_0021_prompt_harness-suite-load_take_trunk.md`, a direct merge by `lane-run merge --direct`, no session: `alfonso-frontend-jjtl` at `ba547ab49` into `harness-suite-load`, merge base `80487fc9b`, 9 commits on the trunk side.
**Files touched**: merge `0b1255c0e`: 9 files from the trunk side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/ratification-digest.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-15_2328_prompt_harness-digest-trial_take_trunk.md`, `docs/prompts/claude_2026-12-15_2330_prompt_harness_digest_trial.md`, `docs/prompts/claude_2026-12-15_2347_prompt_merge_harness-digest-trial.md`, `frontend/scripts/gates/__tests__/docsDigest.test.ts`, and 1 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `0b1255c0e` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1522 tests in 43 files, scope scripts, 0 red at import, hooks 1124; 2 failed; inherited red: scripts/gates/__tests__/decisionsQuery.test.ts, scripts/gates/__tests__/docsDigest.test.ts; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface: harness-only branch (lane-run.mjs, scripts tests, docs); gates green on the merged branch tree
**Notes**: Union: `docs/decisions.md`, `docs/log-inbox/harness.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-0021/result.json`.
**Prompt document name**: 2026-12-16 00:21

## 2026-12-15 — discovery: fixed prefix of lane sessions, CLAUDE.md and connectors (P-2026-12-15-2345)
**Prompt**: `claude_2026-12-15_2345_prompt_harness_fixed_prefix_phase1.md`: Phase 1, read-only: what the ~50k first-call prefix is made of, `CLAUDE.md` section by section, a split outline, the claude.ai connectors and their switch, a Phase 2 ablation plan.
**Files touched**: `docs/discovery/discovery_2026-12-15_fixed_prefix.md` (new), `docs/discovery/index/discovery_2026-12-15_fixed_prefix.jsonl` (new, 6 findings), this entry, the Status line of the prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Docs only; no gate run (no vitest per the prompt).
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Measured on 7 throwaway `claude -p` runs in /tmp and 849 lane sessions: root `CLAUDE.md` 17.6k tokens per call (not 11.8k), 14.5% of 30-day context tokens; compact fixed prefix 41.8k; connectors a 6.2k block from call 2 in 71% of starts, 0 MCP calls in 30 days; `disableClaudeAiConnectors` removes it. Split outline ~14k B. Five questions in report §9.
**Prompt document name**: 2026-12-15 23:45

## 2026-12-16 — docs: root CLAUDE.md split, 44.9k to 18.5k bytes (P-2026-12-15-2345)
**Prompt**: `claude_2026-12-15_2345_prompt_harness_fixed_prefix_phase1.md`, Phase 2 on the chat's GO (RC-25): split the root `CLAUDE.md` per §4 of the discovery report, format block and self-assessment to `docs/PROTOCOL.md` P9 with the `log-entry` skill and check A, the §6 ablation, decision row RC-69. Continued after a context ceiling.
**Files touched**: `3ad7df14f` (16 files: split into `docs/PROTOCOL.md`, `docs/harness/evidence-rules.md`, `docs/lir/README.md`, `docs/CODEBASE-MAP.md`, `docs/harness/claude-md-map.md`, `docs/harness/rule-triggers.json`, nested `frontend/src/{,jjel/,jjtl/,services/ai/}CLAUDE.md` and their `AGENTS.md`, two skills), `156e1ad7f` (`check-docs.ts`, `checkDocs.test.ts`, two skills), `1fe2429c4` (`CLAUDE.md`, `AGENTS.md`, `docs/PROTOCOL.md`, `claude-md-map.md`), `cb500d180` (RC-67 to RC-69 in the two gate files), `52508003d` (RC-69 citations, `docs/decisions.md`, `claude-md-map.md`), this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. check:agents, check:triggers, check:scripts, typecheck:scripts exit 0; check:docs A PASS, B red with the same 12 inherited errors; `vitest run scripts` 50 files, 1571 passed at `1fe2429c4`; ablation 12 of 12 pass on both arms.
**Out-of-scope changes**: yes. Over five files (Rule 19 lifted by the GO), four commits instead of two (bash-guard refuses docs and code in one commit, P13), row RC-69 not RC-66 (taken).
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Ablation, compact profile, base `d197f98e2` against `1fe2429c4`, 2 runs x 3 prompts: first-call context 41.8k to 31.6k tokens, minus 10 250 on every prompt (expected 11-13k). Critical-zone trigger compared mechanically: same 6 files, 3 tokens, 11 paths. Per section destination and the script lines citing root sections: `docs/harness/claude-md-map.md`.
**Prompt document name**: 2026-12-15 23:45

## 2026-12-16 — merge: harness-fixed-prefix takes alfonso-frontend-jjtl (P-2026-12-16-0052)
**Prompt**: `claude_2026-12-16_0052_prompt_harness-fixed-prefix_take_trunk.md`, a lane-run merge session (direct fell back: governance files `AGENTS.md`, `CLAUDE.md`, `docs/PROTOCOL.md` on the branch, go-ahead given 2026-12-16 00:52): `alfonso-frontend-jjtl` at `176a9a46e` into `harness-fixed-prefix`, merge base `80487fc9b`, 18 commits on the trunk side, 8 on the branch side (RC-14).
**Files touched**: merge `996548e38`: 19 files from the trunk side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/gates.md`, `docs/harness/ratification-digest.md`, `docs/log-inbox/harness.md`, six trunk prompt files, `frontend/scripts/lane-run.mjs`, `frontend/scripts/gates/docs-digest.ts`, six scripts test files); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `996548e38`: typecheck exit 0, 0 errors; typecheck:scripts exit 0; vitest scope scripts 1526 tests in 43 files, 0 red (trunk tip 1522 in 43, branch tip 1493 in 41, both 0 red; branch adds 4 in `checkDocs.test.ts`); hooks 1124 in 33 (trunk 1124); build exit 0; check:docs exit 1, inherited: B (12 errors, as on the branch tip); check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface: governance docs, skills and the register checks; gates green on the merged branch tree (check:agents, check:scripts, scripts tests 1526)
**Notes**: Union: `docs/decisions.md` RC-66, RC-67, RC-68 (trunk) then RC-69 (branch); `docs/log-inbox/harness.md` the trunk's five entries, then the branch's two. Probes all once, RC-70 none. `docs/PROTOCOL.md` auto-merged in disjoint regions (branch P9 and P12, trunk P16). Stated vitest expectation 1523 was a miscount: a grep saw 1 of the 4 new `checkDocs` tests; per-file lists confirm 1522 + 4.
**Prompt document name**: 2026-12-16 00:52

## 2026-12-16 — merge: harness-fixed-prefix into alfonso-frontend-jjtl (P-2026-12-16-0122)
**Prompt**: `claude_2026-12-16_0122_prompt_merge_harness-fixed-prefix.md`, a lane-run merge session (direct fell back: governance files `AGENTS.md`, `CLAUDE.md`, `docs/PROTOCOL.md` on the branch, go-ahead given 2026-12-16 01:22): `harness-fixed-prefix` at `27986a8e2` into `alfonso-frontend-jjtl`, `--no-ff` of the explicit sha, merge base `176a9a46e`, 11 commits on the branch side, 0 on the trunk side plus this prompt (RC-14).
**Files touched**: merge `e048ad660`: 26 files from the branch side (root and nested `CLAUDE.md`/`AGENTS.md`, `docs/PROTOCOL.md`, `docs/decisions.md`, `docs/CODEBASE-MAP.md`, `docs/harness/*`, `docs/lir/README.md`, the discovery report and its index, `docs/log-inbox/harness.md`, two branch prompts, two skills, `check-docs.ts` and its test); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `e048ad660`: typecheck exit 0, 0 errors; typecheck:scripts exit 0; vitest full scope (branch touches `frontend/src/**/CLAUDE.md`) 18905 tests in 756 files, red `requiredRepeats.test.ts` (inherited: red on the trunk tip, 18901 in 756, and on the branch tip, 18905 in 756); hooks 1124 in 33 (trunk 1124); build exit 0; check:docs exit 1, inherited: B; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface: governance docs, skills and register checks only; gates green on the merged trunk, port 3001 up
**Notes**: Zero conflicts, no union; merge tree `6879d8be2` equal to the merge-tree measurement. Probes all once (RC-69 and the three harness headings), RC-70 none. `dcnToEsm.test.ts` was red on the trunk tip only (15 s timeouts at load ~8), green after the merge. Lane board untouched, no restart.
**Prompt document name**: 2026-12-16 01:22

## 2026-12-16 — feat: connectors off in the compact profile, narrower findings injection, tier reads writes, resolved closure
**Prompt**: P-2026-12-16-0100: `disableConnectors` key in the RC-65 profile; findings injection selected by DOVE/RIFERIMENTI paths and capped at 4000 bytes; `tierRule` ignores paths named in prohibitions; `go` closes a resolved direct merge; RC-70; docs.
**Files touched**: 4b375b8ae `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunRouting.test.ts`, `frontend/scripts/hooks/__tests__/laneRunDirect.test.ts`, `frontend/scripts/gates/__tests__/findings-index.test.ts`; docs commit: `docs/decisions.md` (RC-70), `docs/PROTOCOL.md` (P16), `docs/harness/gates.md`, this inbox, the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 9 files over two commits (RC-11). Scope: the cache tests live in `scripts/gates/__tests__/findings-index.test.ts`, not under hooks/. 21/21 mutants killed; scripts tests 52 files, 1612 tests green. Throwaway `claude -p`, first-call context 31 933 -> 25 897 tokens with the key. One context-ceiling continuation (handoff in the lane folder). RC-70 because RC-69 is taken on `harness-fixed-prefix`.
**Prompt document name**: 2026-12-16 01:00

**Ticket** (check:docs red at the tip): Check B fails on e81a8acab before this lane with 12 errors, none in this lane's files: 4 in `docs/claude-code-log.md` (two 2026-12-04 entries without Corregge/Causa), 6 in `docs/log-inbox/maintenance.md`, 2 in `docs/log-inbox/simulation.md`; measured in a temporary worktree of the tip, same count after this lane.

## 2026-12-16 — merge: harness-connectors-scope takes alfonso-frontend-jjtl (P-2026-12-16-0150)
**Prompt**: `claude_2026-12-16_0150_prompt_harness-connectors-scope_take_trunk.md`, a lane-run merge session (direct fell back: governance file `docs/PROTOCOL.md` on the branch, go-ahead given 2026-12-16 01:50): `alfonso-frontend-jjtl` at `ed5615d97` into `harness-connectors-scope`, merge base `176a9a46e`, 14 commits on the trunk side, 3 on the branch side plus this prompt (RC-14).
**Files touched**: merge `1ceeb040a`: 27 files from the trunk side (root and nested `CLAUDE.md`/`AGENTS.md`, `docs/PROTOCOL.md`, `docs/decisions.md`, `docs/CODEBASE-MAP.md`, `docs/harness/*`, `docs/lir/README.md`, the fixed-prefix discovery report and its index, `docs/log-inbox/harness.md`, three trunk prompts, two skills, `check-docs.ts` and its test); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `1ceeb040a`: typecheck exit 0, 0 errors; typecheck:scripts exit 0; vitest full scope (trunk brings `frontend/src/**/CLAUDE.md`) 18917 tests in 756 files as stated (trunk tip 18905 + 12 of the branch), red `requiredRepeats.test.ts` (inherited, red on both tips) and `dcnToEsm.test.ts` (2 timeouts at load 23, alone 26/26; accepted at the GO); hooks 1132 (trunk 1124 + 8); build exit 0; check:docs inherited B; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface: lane-run code and governance docs; gates green on the merged branch tree, dcnToEsm timeouts under load pass alone 26/26
**Notes**: Union: `docs/decisions.md` RC-69 (trunk) then RC-70 (branch); `docs/log-inbox/harness.md` the trunk's four entries, then the branch's one with its Ticket paragraph. Probes all once, RC-71 none. `docs/PROTOCOL.md` auto-merged in disjoint regions (trunk P9 and P12, branch P16). Trunk tip also had `cascade.test.ts` red.
**Prompt document name**: 2026-12-16 01:50

## 2026-12-16 — merge: harness-connectors-scope into alfonso-frontend-jjtl (P-2026-12-16-0220)
**Prompt**: `claude_2026-12-16_0220_prompt_merge_harness-connectors-scope.md`, a lane-run merge session (direct fell back: governance file `docs/PROTOCOL.md` on the branch, go-ahead given 2026-12-16 02:20): `harness-connectors-scope` at `373d390a8` into `alfonso-frontend-jjtl`, `--no-ff` of the explicit sha, merge base `ed5615d97`, 6 commits on the branch side, 0 on the trunk side plus this prompt (RC-14).
**Files touched**: merge `9910f7c3d`: 10 files from the branch side (`frontend/scripts/lane-run.mjs`, `laneRunRouting.test.ts`, `laneRunDirect.test.ts`, `findings-index.test.ts`, `docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, two branch prompts); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `9910f7c3d`: typecheck exit 0, 0 errors; typecheck:scripts exit 0; vitest scripts scope (nothing under `frontend/` outside `frontend/scripts/`, RC-59) 1538 tests in 43 files as stated (trunk tip 1526 + 12 of the branch, branch tip 1538), none red on either side; hooks 1132 in 33 (trunk 1124 + 8); build exit 0; check:docs exit 1, inherited: B; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface: lane-run code and governance docs; gates green on the merged trunk, port 3001 up
**Notes**: Zero conflicts, no union; merge tree `8aa89aa8e` equal to the merge-tree measurement. Probes all once (RC-70 and the two harness headings), RC-71 none. Lane board untouched, no restart. `CLAUDE_SESSION_ID` unset, session id not known.
**Prompt document name**: 2026-12-16 02:20

## 2026-12-16 — merge: harness-suite-load into alfonso-frontend-jjtl (P-2026-12-16-0036)
**Prompt**: `claude_2026-12-16_0036_prompt_merge_harness-suite-load.md`, a direct merge by `lane-run merge --direct`, no session: `harness-suite-load` at `5ab4506d1` into `alfonso-frontend-jjtl`, merge base `ba547ab49`, 6 commits on the branch side.
**Files touched**: merge `981458a6d`: 12 files from the branch side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-15_1630_prompt_harness_suite_semaphore_load.md`, `docs/prompts/claude_2026-12-16_0021_prompt_harness-suite-load_take_trunk.md`, `frontend/scripts/hooks/__tests__/laneRun.test.ts`, `frontend/scripts/hooks/__tests__/laneRunHandoffChecks.test.ts`, and 4 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown. Gates on `981458a6d` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1522 tests in 43 files, scope scripts, 0 red at import, hooks 1124; 2 failed; new red: scripts/gates/__tests__/decisionsQuery.test.ts, scripts/gates/__tests__/docsDigest.test.ts; rerun: scripts/gates/__tests__/decisionsQuery.test.ts, scripts/gates/__tests__/docsDigest.test.ts still red alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface: lane-run code and governance docs; merge resolved after the RC-67 header fix 176a9a46e
**Notes**: Blocked (red: vitest), resolved: 2026-12-16 00:51 · chat-C-2026-12-13-1850 · vitest: the two new reds (decisionsQuery, docsDigest) were a real HeaderParseError caused by this merge: the RC-67 header carried free text inside the parenthesis of a provisional row (the shape the chat prescribed in prompt P-2026-12-15-1630, wrong). Fixed on the trunk in 176a9a46e (header in the RC-63 shape, text unchanged); the register parses and the two files pass alone, 101 of 101, at load 3.. Rollback tag `pre...
**Prompt document name**: 2026-12-16 00:36

## 2026-12-16 — merge: harness-load-rerun into alfonso-frontend-jjtl (P-2026-12-15-1053)
**Prompt**: `claude_2026-12-15_1053_prompt_merge_harness-load-rerun.md`, a direct merge by `lane-run merge --direct`, no session: `harness-load-rerun` at `af644b405` into `alfonso-frontend-jjtl`, merge base `1d8a7c194`, 3 commits on the branch side.
**Files touched**: merge `44a8d4ca8`: 10 files from the branch side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-15_0935_prompt_harness_load_rerun.md`, `frontend/scripts/hooks/__tests__/laneRunDirect.test.ts`, `frontend/scripts/hooks/__tests__/laneRunLoadRerun.test.ts`, `frontend/scripts/hooks/__tests__/laneRunLock.test.ts`, and 2 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown. Gates on `44a8d4ca8` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1447 tests in 39 files, scope scripts, 0 red at import, hooks 1065; 2 failed; new red: scripts/gates/__tests__/decisionsQuery.test.ts, scripts/gates/__tests__/docsDigest.test.ts; rerun: scripts/gates/__tests__/decisionsQuery.test.ts, scripts/gates/__tests__/docsDigest.test.ts still red alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface: lane-run code and tests; merge resolved, the two reds came from another row header since fixed in ded7b1e36
**Notes**: Blocked (red: vitest), resolved: 2026-12-15 11:08 · chat-C-2026-12-13-1850 · vitest: the two new reds (decisionsQuery.test.ts, docsDigest.test.ts) are a HeaderParseError on docs/decisions.md line 7851, row R-TXT-120, whose header uses semicolons. That row came in a4b2a5a9f, committed on the trunk at 10:57:56 by another chat while this merge held the lock; the before-suite ran on 5a942eedc without it. This merge touches no header parser and its own RC-61 header parses. Not caused by this merge...
**Prompt document name**: 2026-12-15 10:53

## 2026-12-16 — feat: the push after resolve and after go made permanent (P-2026-12-16-1005)
**Prompt**: P-2026-12-16-1005: remove the cap of ten of RC-62's push trial on resolve, go on a session merge and go on a resolved merge; keep push-trial.json as a log with no cap; an unreadable record no longer blocks the push; RC-71; docs.
**Files touched**: 06531181e `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunTrunkLock.test.ts`, `frontend/scripts/hooks/__tests__/laneRunDirect.test.ts`; docs commit: `docs/decisions.md` (RC-71), `docs/PROTOCOL.md` (P16), `docs/harness/gates.md`, this inbox, the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 8 files over two commits (RC-11), all in DOVE. 12 of 12 mutants killed (cap on each of the three paths, unreadable blocks, session push on resolve and go-resolved, protected branch, record overwritten, unwritten unsaid, records dropped). Scripts tests 51 files, 1613 tests green; register tests 101 green. pushTrialClosed removed; PUSH_TRIAL_MAX kept as the max of a new record.
**Prompt document name**: 2026-12-16 10:05

## 2026-12-16 — merge: harness-push-permanent into alfonso-frontend-jjtl (P-2026-12-16-1014)
**Prompt**: `claude_2026-12-16_1014_prompt_merge_harness-push-permanent.md`, a direct merge by `lane-run merge --direct`, no session: `harness-push-permanent` at `f52521c6c` into `alfonso-frontend-jjtl`, merge base `9e61140dc`, 3 commits on the branch side.
**Files touched**: merge `54afbcab4`: 8 files from the branch side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-16_1005_prompt_harness_push_permanent.md`, `frontend/scripts/hooks/__tests__/laneRunDirect.test.ts`, `frontend/scripts/hooks/__tests__/laneRunTrunkLock.test.ts`, `frontend/scripts/lane-run.mjs`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `54afbcab4` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1540 tests in 43 files, scope scripts, 0 red at import, hooks 1134; 2 failed; new red: scripts/hooks/__tests__/laneRun.test.ts; rerun at load 12.82 after 60 s waiting for the load, 5.68/51.94 during the after-suite, under the tree lock and the suite slot: scripts/hooks/__tests__/laneRun.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface: lane-run code and governance docs; port 3001 up
**Notes**: Rollback tag `pre-harness-push-permanent` on `9e61140dc` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-1014/result.json`. rerun: `scripts/hooks/__tests__/laneRun.test.ts` (green alone, RC-57).
**Prompt document name**: 2026-12-16 10:14

## 2026-12-16 — feat: go pushes the closure of a green direct merge (P-2026-12-16-1120)
**Prompt**: P-2026-12-16-1120: after the closure commit of a direct merge with green gates, `lane-run go` pushes the receiving branch under the limits of RC-71, recorded as `go-direct`; RC-72; docs.
**Files touched**: bb2c788d3 `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunDirect.test.ts`, `frontend/scripts/hooks/__tests__/laneRunVerifiedGates.test.ts`; docs commit: `docs/decisions.md` (RC-72), `docs/PROTOCOL.md` (P16), `docs/harness/gates.md`, this inbox, the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 8 files over two commits (RC-11), all in DOVE. Push only when the closure sits on the tip the worker left (merge or rotation commit), the receiving branch alone; a failed merge push, once resolved, takes it. 11 of 11 mutants killed. Scripts tests 51 files, 1618 green. Open: `go-resolved` has no such tip guard.
**Prompt document name**: 2026-12-16 11:20

## 2026-12-16 — merge: harness-go-direct-push into alfonso-frontend-jjtl (P-2026-12-16-1140)
**Prompt**: `claude_2026-12-16_1140_prompt_merge_harness-go-direct-push.md`, a direct merge by `lane-run merge --direct`, no session: `harness-go-direct-push` at `8a15611c2` into `alfonso-frontend-jjtl`, merge base `1ad843b85`, 3 commits on the branch side.
**Files touched**: merge `65e14984e`: 8 files from the branch side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-16_1120_prompt_harness_go_direct_push.md`, `frontend/scripts/hooks/__tests__/laneRunDirect.test.ts`, `frontend/scripts/hooks/__tests__/laneRunVerifiedGates.test.ts`, `frontend/scripts/lane-run.mjs`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `65e14984e` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1545 tests in 43 files, scope scripts, 0 red at import, hooks 1139; 8 failed; new red: scripts/hooks/__tests__/laneRun.test.ts, scripts/hooks/__tests__/laneRunCeilings.test.ts, scripts/hooks/__tests__/laneRunLock.test.ts, scripts/hooks/__tests__/laneRunRouting.test.ts, scripts/hooks/__tests__/laneRunSuiteSlot.test.ts; rerun at load 6.15 after 481 s waiting for the load, 13.71/20.8 during the after-suite, under the tree lock and the suite slot: scripts/hooks/__tests__/laneRun.test.ts, scripts/hooks/__tests__/laneRunCeilings.test.ts, scripts/hooks/__tests__/laneRunLock.test.ts, scripts/hooks/__tests__/laneRunRouting.test.ts, scripts/hooks/__tests__/laneRunSuiteSlot.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface: lane-run code and governance docs; port 3001 up
**Notes**: Rollback tag `pre-harness-go-direct-push` on `1ad843b85` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-1140/result.json`. rerun: `scripts/hooks/__tests__/laneRun.test.ts`, `scripts/hooks/__tests__/laneRunCeilings.test.ts`, `scripts/hooks/__tests__/laneRunLock.test.ts`, `scripts/hooks/__tests__/laneRunRouting.test.ts`, `scripts/hooks/__tests__/laneRunSuiteSlot.test.ts` (green alone, RC-57).
**Prompt document name**: 2026-12-16 11:40

## 2026-12-16 — feat: every push of go carries only the merge's own commits (P-2026-12-16-1250)
**Prompt**: P-2026-12-16-1250: the tip guard of `go-direct` on `go-resolved`, the third path (the GO of a session merge) checked and guarded, RC-73, docs.
**Files touched**: f0d54b206 `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunDirect.test.ts`, `frontend/scripts/hooks/__tests__/laneRunTrunkLock.test.ts`; docs commit: `docs/decisions.md` (RC-73), `docs/PROTOCOL.md` (P16), `docs/harness/gates.md`, this inbox, the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 8 files over two commits (RC-11), all in DOVE. One guard in `closurePush` for both closures. Session GO: it pushed by branch name and nothing recorded the hard-stop tip; the launch wrapper now writes `exit-head.txt`, and `go` plans no push when the tree moved. 8 of 8 mutants killed. Scripts tests 51 files, 1621 green. Open: the merged branch is pushed by name, unguarded.
**Prompt document name**: 2026-12-16 12:50

## 2026-12-16 — merge: harness-go-tip-guard into alfonso-frontend-jjtl (P-2026-12-16-1316)
**Prompt**: `claude_2026-12-16_1316_prompt_merge_harness-go-tip-guard.md`, a direct merge by `lane-run merge --direct`, no session: `harness-go-tip-guard` at `2859aafb1` into `alfonso-frontend-jjtl`, merge base `bb283825e`, 3 commits on the branch side.
**Files touched**: merge `b248cc96b`: 8 files from the branch side (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-16_1250_prompt_harness_go_tip_guard.md`, `frontend/scripts/hooks/__tests__/laneRunDirect.test.ts`, `frontend/scripts/hooks/__tests__/laneRunTrunkLock.test.ts`, `frontend/scripts/lane-run.mjs`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `b248cc96b` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1548 tests in 43 files, scope scripts, 0 red at import, hooks 1142; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface: lane-run code and governance docs; port 3001 up
**Notes**: Rollback tag `pre-harness-go-tip-guard` on `ee6293245` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-1316/result.json`.
**Prompt document name**: 2026-12-16 13:16

## 2026-12-13 — feat: lane-run exec puts the board, 3001 and the chat's gates on the engine (P-2026-12-13-1651)
**Prompt**: `claude_2026-12-13_1651_prompt_node22_everywhere.md`: the 3001 dev server, the lane board and the chat's direct gates on the .nvmrc engine (open questions 1 and 2 of P-2026-12-13-1301), plus the laneRunLock --wait timing race.
**Files touched**: `frontend/scripts/lane-run.mjs`, `frontend/scripts/hooks/__tests__/laneRunExec.test.ts` (new), `frontend/scripts/hooks/__tests__/laneRunLock.test.ts` (`f6f419cb5`); `frontend/scripts/lane-board/README.md` (`f903ada96`); `docs/PROTOCOL.md`, `docs/harness/gates.md` (`b11f4cbe5`); `docs/discovery/discovery_2026-12-13_node22_everywhere.md` (`3e1912877`); this inbox and the prompt's Status line.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. vitest scripts/ 43 files, 1457 of 1457; typecheck:scripts exit 0; check:scripts PASS; bench 15 of 15 mutants killed; laneRunLock 20 of 20 under four yes loads. check:docs keeps its old red B (2026-12-04 entries) only.
**Out-of-scope changes**: yes. Six code and doc files, over the five of rule 19; two harness docs (gates.md and the lane-board README) where the prompt named one.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: One subcommand, no wrapper file: lane-run exec [--engine <path>] -- <cmd>, execve on node 22 (same pid), spawn with signal forwarding on node 23. The plist and 3001 are not changed: patch and restart commands for the chat in the report, section 4, after the release tree carries this branch.
**Prompt document name**: 2026-12-13 16:51

## 2026-12-16 — merge: node22-everywhere takes alfonso-frontend-jjtl (P-2026-12-16-1728)
**Prompt**: `claude_2026-12-16_1728_prompt_node22-everywhere_take_trunk.md`: bring the trunk at `d8278ddfc` into `node22-everywhere`, one merge commit `--no-ff` (RC-14), union on the log inboxes, gates, hard stop for the GO.
**Files touched**: merge commit `e66ebd0f3` (parents `42f8d01a2`, `d8278ddfc`), union resolution of `docs/log-inbox/harness.md`, hand resolution of two hunks of `frontend/scripts/lane-run.mjs`; this entry; the prompt's Status line
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 2 conflicts: harness.md by union (trunk file, then branch entry); lane-run.mjs, 2 hunks by hand on the chat's approval after a step-2 stop (os import with both names; exec line, then start { cli: true }). Probes: 49 rows, 81 headings once; R-OPS-66 0. Gates: addonly, typecheck 0, typecheck:scripts, check:scripts PASS; build exit 0; hooks 1148 = trunk 1142 + 6 exec. Vitest 759 files, 18987 tests, 8 red, the trunk tip's. check:docs 4/5, B red on trunk entries only. GO by the chat.
**Prompt document name**: 2026-12-16 17:28

## 2026-12-16 — merge: node22-everywhere into alfonso-frontend-jjtl (P-2026-12-16-1824)
**Prompt**: `claude_2026-12-16_1824_prompt_merge_node22-everywhere.md`: `node22-everywhere` at `ff4521ed6` into `alfonso-frontend-jjtl`, merge base `d8278ddfc`, 8 commits on the branch side, one merge commit `--no-ff` (RC-14) in a session: `merge --direct` fell back on `docs/PROTOCOL.md`, launched on Alfonso's `--governance-goahead`.
**Files touched**: merge `b9c8ffc91` (parents `078b5c4fe`, `ff4521ed6`): 10 files from the branch side (`docs/PROTOCOL.md`, `docs/discovery/discovery_2026-12-13_node22_everywhere.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, two prompt files, `frontend/scripts/hooks/__tests__/laneRunExec.test.ts`, `frontend/scripts/hooks/__tests__/laneRunLock.test.ts`, `frontend/scripts/lane-board/README.md`, `frontend/scripts/lane-run.mjs`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `b9c8ffc91`: typecheck 0 errors; typecheck:scripts exit 0; vitest scope scripts 44 files, 1554 tests, 0 red (trunk tip 43/1548, branch tip 44/1554, expected 44/1554); hooks 1148 = 1142 + 6; build exit 0; check:docs exit 1, inherited: B; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface: harness scripts and docs only; port 3001 up
**Notes**: Zero conflicts, union: none; merge tree `16ad5c845` equal to the index. Probes: the two harness.md headings once each. Lane board restarted with launchctl kickstart (lane-board/README.md changed), /api 200 after 2 s. 3001 not restarted. GO by the chat.
**Prompt document name**: 2026-12-16 18:24

## 2026-12-16 — fix: lane-run's own commits under its lock pass the hook (P-2026-12-16-1911)
**Prompt**: `claude_2026-12-16_1911_prompt_lane_run_self_lock.md`: the prompt commit of `merge --trunk-into forward-ebnf-call-name --launch` (16:21, P-2026-12-16-1621) refused by the RC-62 hook, committer `unknown`; every commit lane-run makes under its own lock must carry the holder.
**Files touched**: `docs/discovery/discovery_2026-12-16_lane_run_self_lock.md` and its index sidecar (`6ac53008b`); `frontend/scripts/hooks/__tests__/laneRunLock.test.ts` (`a4f99e437`, two tests); this entry and the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: No code change: the tip already sets the holder (lane-run.mjs:3794, :1144). Cause: the 16:21 run used the branch's pre-RC-62 lane-run.mjs against the trunk's shared hook; reproduced with that copy (committer unknown), 0 branches exposed today. Mutants 4/5 killed, 1 equivalent. Gates: typecheck:scripts 0, check:scripts PASS, scripts 1629 green (14 load reds at load 370 green in isolation). See the report.
**Prompt document name**: 2026-12-16 19:11

## 2026-12-16 — merge: lane-run-self-lock into alfonso-frontend-jjtl (P-2026-12-16-2146)
**Prompt**: `claude_2026-12-16_2146_prompt_merge_lane-run-self-lock.md`, a direct merge by `lane-run merge --direct`, no session: `lane-run-self-lock` at `96afba959` into `alfonso-frontend-jjtl`, merge base `dccf501ec`, 6 commits on the branch side.
**Files touched**: merge `34f84fdd3`: 5 files from the branch side (`docs/discovery/discovery_2026-12-16_lane_run_self_lock.md`, `docs/discovery/index/discovery_2026-12-16_lane_run_self_lock.jsonl`, `docs/log-inbox/harness.md`, `docs/prompts/claude_2026-12-16_1911_prompt_lane_run_self_lock.md`, `frontend/scripts/hooks/__tests__/laneRunLock.test.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `34f84fdd3` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1556 tests in 44 files, scope scripts, 0 red at import, hooks 1150; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: tests and docs only, no visual surface; the chat read the gates: scripts vitest 1556/44 and hooks 1150, typecheck and build exit 0, check:docs B inherited
**Notes**: Rollback tag `pre-lane-run-self-lock` on `43b80f57e` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-2146/result.json`.
**Prompt document name**: 2026-12-16 21:46
