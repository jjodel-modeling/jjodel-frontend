# Claude Code Session Log

Newest-first per day (R-RAIL-45, docs/HARNESS-DOCS.md): a new entry goes right under this line. Never append at the bottom.

## 2026-12-04 — fix: compact NumberInput in column hosts, Visibility under the Symbol section
**Prompt**: direct request from the project chat (Alfonso, 2026-12-04 23:30: the border width stepper in the Symbol editor modal is malformed; Visibility belongs to the first entry, Symbol), done from the chat without a lane
**Files touched**: `frontend/src/components/ui/NumberInput/NumberInput.module.css` (`flex: 0 0 96px` became `flex: none`, since in the column flex of ConditionalEditor the basis sized the height and the stepper was 96px tall; `.value` became `.wrapper .value`, so it outranks the global `input[type=text]` rule of `_form-system.scss` that drew a 36px bordered, padded box inside the 32px frame), `frontend/src/components/editor-v2/viewpoint/authoring/VertexAuthoringPanel.tsx` (the Visibility FormSection moved from the Sizing wrapper into `ir-symbol-section`, after Shape), `__tests__/panelSections.test.ts` (inline snapshots of the vertex section order), this entry
**Outcome**: ✅ completed
**Regressions**: no. tsc --noEmit exit 0; vitest on `viewpoint/authoring/__tests__/` 479/479 after the snapshot update. Stepper measured in the page inside a column host with the modal classes: 96x32 frame, input 30px tall, no border, no padding. NumberInput is shared: in row hosts `flex: none` with `width: 96px` gives the same box as before; every host loses the stray inner border
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passed, Alfonso on localhost:3001 (2026-12-04 23:56)
**Prompt document name**: 2026-12-04 23:30

## 2026-12-04 — fix: no left selection bar on the selected viewpoint menu item
**Prompt**: direct request from the project chat (Alfonso, 2026-12-04 19:27, «togli il bordo sinistro»), done from the chat without a lane; the prompt P-2026-12-04-1927 was drafted but not run
**Files touched**: `frontend/src/components/editor-v2/EditorV2.scss` (the inset 3px bar dropped from `.toolbar-viewpoint-menu__option[aria-selected='true']` and from its highlighted variant, which keeps the focus ring), this entry
**Outcome**: ✅ completed
**Regressions**: no. The bar was an inset box-shadow, so removing it moves no text or icon; the class is used only by the toolbar viewpoint/syntax listbox in `Toolbar.tsx`
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passed, Alfonso on localhost:3001 (2026-12-04 23:56)
**Prompt document name**: 2026-12-04 19:27

## 2026-12-01 — merge: as-rename into alfonso-frontend-jjtl (P-2026-12-01-1438)
**Prompt**: `claude_2026-12-01_1438_prompt_merge_as-rename.md`, a direct merge from `lane-run merge --direct` (no session): `as-rename` at `74055388e` into `alfonso-frontend-jjtl`, `--no-ff`, merge base `1d0f689f0`, 4 commits on the branch side (P-2026-12-01-1225: discovery `6b13e5954`, code `6357573d3`, closure `74055388e`), 0 on the trunk side.
**Files touched**: merge `76696bfc4`: 11 files from the branch side (`canvasViewChoices.ts` and its test, `Toolbar.tsx`, `EditorV2.scss`, the probes `as-notation-probe.ts`, `as-clean-probe.ts`, `partition-first-frame.ts`, `bpmn-lanes-fixture.ts`, the discovery, the inbox entry, R-MT-50); this commit: this entry and the Status flip.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (c)
**Regressions**: no. Gates on `76696bfc4`: typecheck 0 errors, typecheck:scripts exit 0, build exit 0; vitest 17296 in 670 files, 17287 passed, 1 failed (`scripts/hooks/__tests__/laneRun.test.ts`, «a missing handoff becomes an incomplete recovery note») plus the 3 red at import and the two Chromium files known from the origin-sync merge, run at load 175-460 (the vitest-before run on the trunk had 16 failures at the same load). `laneRun.test.ts` and `generateFiles.test.ts` rerun alone at load 9: 2 files, 165/165 passed; merge resolved with `lane-run resolve` at 15:08.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat C-2026-12-01-1207, RC-23 on the lane crops (`chip-popover.png`, `syntax-chip.png`, `disabled-titles.txt`): the uml option reads «Abstract syntax» with «Class diagram like», the two disabled titles carry no long dash. Visible label change authorised by Alfonso (2026-12-01 12:19, «ok alle raccomandazioni in /lane auto», recommendation 3).
**Notes**: Partial for check:docs: D red at 47 entries since the origin-sync merge, rotation parked for Alfonso. The heading «Abstract syntax» sits right above the option of the same name in the syntax popover: kept as the prompt asked, raised to Alfonso as a nit.
**Prompt document name**: 2026-12-01 14:38
## 2026-12-01 — ticket: «Show members» truncated in the syntax chip popover
**Ticket**: In the chip popover of a 600 px group the toggle reads «Sho…» beside «Attributes, operations and literals»; the same in the crop of P-2026-11-29-1742, so not caused by the rename. The label column is squeezed by the description.
**Priority**: low
**Found in**: P-2026-12-01-1225
**Detail**: `~/.jjodel-lanes/P-2026-12-01-1225/crops/chip-popover.png`

## 2026-12-01 — ticket: long dashes left in editor-v2 user strings
**Ticket**: Sentences with a long dash remain in user strings of `components/editor-v2/`: `components/ColorSchemeSelector.tsx:217` (its own copy of the old colors title), `EditorV2.tsx:3806, 4084, 4219` («… — no viewpoint available»), `nodes/RendererInspector.tsx:196, 227, 228`, `nodes/RowValue.tsx:225`, `nodes/ObjectNode.tsx:1359`, `sim/DeriveViewpointDialog.tsx:91`, `sim/simBoard.ts:530, 534, 541, 554, 555`, `viewpoint/authoring/`: `LabelListEditor.tsx:63`, `RowAuthoringPanel.tsx:423, 424`, `EdgeAuthoringPanel.tsx:1067`, `FieldCompartmentListEditor.tsx:312`, `SymbolCatalogPicker.tsx:168`, `StructureGroups.tsx:387`, `FormAuthoringBody.tsx:594`, `VertexAuthoringPanel.tsx:763`; `viewpoint/ir/irValidate.ts:472, 612, 686` (error messages). A lone `'—'` used as an empty-value glyph is not counted.
**Priority**: low
**Found in**: P-2026-12-01-1225

## 2026-12-01 — feat: label the uml notation «Abstract syntax», no long dash in two disabled titles
**Prompt**: P-2026-12-01-1225, lane as-rename: rename the label «Structured» of the one abstract syntax notation to «Abstract syntax», update the probes and tests that pick it, drop the long dash from COLORS_DISABLED_TITLE and SHOW_MEMBERS_DISABLED_TITLE
**Files touched**: docs/discovery/discovery_2026-12-01_as_rename_structured.md (6b13e5954); 6357573d3: editor-v2 `canvasViewChoices.ts`, `Toolbar.tsx` (one comment), `__tests__/canvasViewChoices.test.ts`; probes `as-notation-probe.ts`, `as-clean-probe.ts`, `bpmn-lanes-fixture.ts`, `partition-first-frame.ts`; closure: this entry, the Status line, `docs/decisions.md` R-MT-50
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck 0; typecheck:scripts 0; build exit 0; vitest editor-v2 4910/4910 in 226 files; check:scripts, check:addonly exit 0; probes on port 3180: as-notation 29/29, as-pick 44/44, as-custom 50/50, as-clean 30/30, partition-first-frame pass, bpmn-lanes-fixture 12/0
**Out-of-scope changes**: no. Seven code files, all named by the prompt; above five, listed here (RC-11)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: No existing attribute carries the id `uml` (the option id is an index), so probes select by the new label. The popover shows the heading «Abstract syntax» above the option of the same name, kept for the chat: crop `~/.jjodel-lanes/P-2026-12-01-1225/crops/chip-popover.png`, chip `syntax-chip.png`. Native title tooltips do not paint in a screenshot: the two titles are read from the DOM, `crops/disabled-titles.txt`.
**Prompt document name**: 2026-12-01 12:25

## 2026-12-01 — merge: as-clean into alfonso-frontend-jjtl (P-2026-11-30-2353)
**Prompt**: `claude_2026-11-30_2353_prompt_merge_as-clean.md`, a direct merge by `lane-run merge --direct`, no session: `as-clean` at `f41047643` into `alfonso-frontend-jjtl`, merge base `f6576cb07`, 4 commits on the branch side.
**Files touched**: merge `bb067f403`: 18 files from the branch side (`docs/decisions.md`, `docs/discovery/discovery_2026-11-30_as_retired_code.md`, `docs/log-inbox/multi-tab.md`, `docs/prompts/claude_2026-11-30_2205_prompt_as_retired_cleanup.md`, `frontend/scripts/probe/as-clean-probe.ts`, `frontend/scripts/probe/as-pick-probe.ts`, `frontend/src/components/editor-v2/EditorV2.scss`, `frontend/src/components/editor-v2/__tests__/canvasViewChoices.test.ts`, and 10 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `bb067f403` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17252 tests in 666 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: Chat C-2026-11-30-1742: all eight gates green on bb067f403 (vitest 17252, 3 red at import); lane accepted on per-pixel evidence (as-clean probe, as-pick 44/44, as-custom 50/50); no browser smoke on 3001 by the chat; nothing visible changes by design.
**Notes**: Rollback tag `pre-as-clean` on `08e1aefca` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-11-30-2353/result.json`.
**Prompt document name**: 2026-11-30 23:53

## 2026-12-01 — merge: vsplit-dead into alfonso-frontend-jjtl (P-2026-12-01-1525)
**Prompt**: `claude_2026-12-01_1525_prompt_merge_vsplit-dead.md`, a direct merge from `lane-run merge --direct` (no session): `vsplit-dead` at `afea70a0c` into `alfonso-frontend-jjtl`, `--no-ff`, zero conflicts, branch commits of P-2026-12-01-1226 (discovery `f9e0c497f`, deletion `7aa496c05`, closure `afea70a0c`).
**Files touched**: merge `7f1c43b41`: the five deletions of `7aa496c05` (`EditorV2.scss`, `EditorSwitch.scss`, `mtm.scss`, `properties-with-tree-view.scss`, `style_ap.scss` removed), the discovery, the branch entry; this commit: this entry and the Status flip.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (c)
**Regressions**: no. Gates on `7f1c43b41`: typecheck 0 errors, typecheck:scripts exit 0, vitest 17296 in 670 files with the 3 red at import as expected, build exit 0, check:agents, check:scripts and check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat C-2026-12-01-1207 at 15:19 on the lane shots: every after shot matches a pre-deletion shot of one of the two baseline runs pixel for pixel; the six shots that differ also differ between two runs of the same pre-deletion code (Jjodie avatar, JjTL pane corners, one M2 edge, a notification popup); precedent P-2026-11-30-2205.
**Notes**: Partial for check:docs only: D red at 47 entries and B on the four `Causa: c` entries of `5a739aaef`, both from the origin-sync merge, parked for Alfonso; resolved with `lane-run resolve`.
**Prompt document name**: 2026-12-01 15:25
## 2026-12-01 — ticket: dead classicSlot split branch in EditorV2 and its .editor-split CSS
**Ticket**: `EditorV2.tsx:5708-5745` renders `editor-classic-only` and `editor-split-container` only when `classicSlot` is set, and no caller passes it since Fase 5a (`EditorSwitch.tsx:282`, `MetamodelTab.tsx:175`). Dead with it: `.editor-split-container`, `-classic`, `-flow` (`EditorV2.scss:64-83`, `:4718-4738`), the `.editor-split` BEM block of `EditorSwitch.scss`, and the orphaned MTM tab (`Dock.tsx:406`, `mtm.scss`). P-2026-12-01-1226 deleted only the two dividers and the MTM separator.
**Priority**: low
**Found in**: P-2026-12-01-1226
**Detail**: docs/discovery/discovery_2026-12-01_vsplit_dead_css.md

## 2026-12-01 — style(ui): dead splitter CSS deleted, five items of Q5 (P-2026-12-01-1226)
**Prompt**: `claude_2026-12-01_1226_prompt_vsplit_dead_css.md`, full lane, deletion only: the five dead splitter items of the inventory's Q5 (sites 5, 6, 11, `.tree-view-panel-resize-handle`, `style_ap.scss`), discovery first, baseline and after shots, pixel diff at tolerance 0.
**Files touched**: `f9e0c497f`: `docs/discovery/discovery_2026-12-01_vsplit_dead_css.md`. `7aa496c05`: `frontend/src/components/editor-v2/EditorV2.scss`, `abstract/tabs/EditorSwitch.scss`, `editors/mtm.scss`, `editors/properties-with-tree-view.scss`, `abstract/style_ap.scss` (deleted). This commit: this inbox, the prompt's Status line.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: no. The five selectors count 0 in the DOM of every state, controls 1; every after shot is pixel-identical to a pre-deletion shot. Typecheck exit 0; vitest abstract, editor-v2, editors 250 files 5480 tests green; build ok; check:scripts, check:addonly exit 0.
**Out-of-scope changes**: no. Eight files, all named by the prompt: the five code files, the report, this inbox, the Status line.
**Layer Impact Report**: not-required
**Smoke visivo**: fallito (rerun pair differs in 6 shots by run-to-run noise, same-code control differs alike; ~/.jjodel-lanes/P-2026-12-01-1226/shots/README.md); accepted by the chat C-2026-12-01-1207 15:19 on the per-pixel evidence
**Notes**: Hard stop of the prompt: after one rerun 6 shots still differ, all noise (Jjodie avatar, JjTL pane corners, an M2 edge, 18px of the rail-with-jodie crops; first pair also the footer build count and M1 auto-layout). Same-code pairs differ in the same regions. Deviation: the two A..F probes ran in background, against the prompt (load 50 to 430, foreground limit 10 min). Baseline FAIL `script-tab: visible` did not recur.
**Prompt document name**: 2026-12-01 12:26

## 2026-12-01 — merge: test-flakes-disc into alfonso-frontend-jjtl (P-2026-12-01-1614)
**Prompt**: `claude_2026-12-01_1614_prompt_merge_test-flakes-disc.md`, a direct merge from `lane-run merge --direct` (no session): `test-flakes-disc` at `8727a937f` into `alfonso-frontend-jjtl`, `--no-ff`, zero conflicts; docs only (the prompt of P-2026-12-01-1227, its report `04d7d8846`, its Status flip `8727a937f`).
**Files touched**: merge `eeda15bdc`: `docs/discovery/discovery_2026-12-01_test_flakes.md` and the prompt of P-2026-12-01-1227; this commit: this entry and the Status flip.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (c)
**Regressions**: no. Gates on `eeda15bdc`: typecheck 0 errors, typecheck:scripts exit 0, vitest 17301 in 670 files with the 3 red at import as expected, build exit 0, check:agents, check:scripts and check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non richiesto — docs only.
**Notes**: Partial for check:docs only (D at 47 entries, B on the four `Causa: c` entries of `5a739aaef`, both from the origin-sync merge, parked for Alfonso); resolved with `lane-run resolve`. The report answers the three test tickets: three red-at-import files with three causes, `contextCeiling.test.ts` fixed by `69628b86f`, load-sensitive failures mostly Chromium hook timeouts at the 10 s default; six questions in its §6.
**Prompt document name**: 2026-12-01 16:14
## 2026-12-01 — merge: dcn-oracle-f1b into alfonso-frontend-jjtl (P-2026-12-01-1538)
**Prompt**: `claude_2026-12-01_1538_prompt_merge_dcn-oracle-f1b.md`: `dcn-oracle-f1b` at `975441b70` into `alfonso-frontend-jjtl`, `--no-ff` of the explicit sha, merge base `5c2d03f06`, branch commits of P-2026-12-01-1451 (fix `f8f0c9a50`, log `3dbf5a92b`, Status flip `975441b70`).
**Files touched**: merge `3fb11c8b5`: `frontend/src/model/dcn/dcnOracle.ts`, `frontend/src/model/dcn/__tests__/dcnOracle.test.ts`, `docs/log-inbox/dcn.md` (branch entry), the Status flip of the 1451 prompt; this commit: this entry and the Status flip of the 1538 prompt.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: no. Gates on `3fb11c8b5`: typecheck 0 errors, typecheck:scripts exit 0, vitest 17298 passed + 3 skipped (trunk 17293 + 5 new) with the 3 known files red at import, hook tests 990/990, build exit 0, check:agents, check:scripts and check:addonly green; zero conflicts, no union, 5 probes once each.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat on 3001 (200, no UI change), unattended; Alfonso in the morning digest.
**Notes**: Partial: check:docs 3/5, B (42 entries) and D (47/40) red, identical line for line to the gate of 7f1c43b41, none from this branch. Vitest: 3 Chromium files (irCollapsedRender, irSelectionRing, irOmitSelfEdit) red on an afterAll browser.close timeout at load avg 95; alone with dcnOracle, 4 files 44 tests pass. P-2026-12-01-1518, an earlier prompt of this merge, stays da eseguire.
**Prompt document name**: 2026-12-01 15:38
## 2026-12-01 — fix: dcn oracle compares the DCN input with the ESM event, slice f1b (P-2026-12-01-1451)
**Prompt**: `claude_2026-12-01_1451_prompt_dcn_oracle_f1b.md`: the mutation bench (P-2026-12-01-1040) found every event-rewiring mutant survives; the bridge maps each DCN input to its ESM event, per configuration and per input the candidates map one to one, a mismatch is an `event` divergence.
**Files touched**: `f8f0c9a50` — `frontend/src/model/dcn/dcnOracle.ts`, `frontend/src/model/dcn/__tests__/dcnOracle.test.ts`; this commit — `docs/log-inbox/dcn.md`
**Outcome**: ✅ completed
**Corregge**: 2026-12-01 09:26
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Mapping read off the ESM net triggers of the transitions whose dcnEntry the input presses; no event, ε or two are bridge defects. vitest dcn 282/282 (+5), typecheck 0. Bench: per-input check commented out, rewire test dies (1/18). Drone probe unchanged: walks 53601 steps 0 div; reduced BFS 142974 states exhausted 0 div, held, certified, bridge 0 defects. BFS 340 s vs 255 s before. Causa (c): f1 paired steps by dcnEntry only.
**Prompt document name**: 2026-12-01 14:51

## 2026-12-01 — merge: dcn-oracle-f3 into alfonso-frontend-jjtl (P-2026-12-01-1149)
**Prompt**: `claude_2026-12-01_1149_prompt_merge_dcn-oracle-f3.md`, a merge session from `lane-run merge`: `dcn-oracle-f3` at `09626dd00` into `alfonso-frontend-jjtl`, `--no-ff` of the explicit sha, merge base `c9e939e04`, 3 commits on the branch side, none on the trunk side besides this prompt (`8b306dd56`).
**Files touched**: merge `78c329e28`: 4 files from the branch side (`docs/log-inbox/dcn.md`, `frontend/scripts/probe/dcn-oracle-context.ts`, `frontend/scripts/probe/dcn-oracle-context-browser.ts`, `frontend/scripts/probe/dcn-oracle-probe.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `78c329e28`: typecheck 0 errors; typecheck:scripts exit 0; vitest 17278 tests in 668 files (17275 passed, 3 skipped), as expected from trunk 17278/668 plus the branch's 0 new, 0 failed tests, the same 3 red at import; hooks 990 in 22; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended, on 3001: merge diff of 4 files checked (context probes, probe full mode, inbox), scripts only, no UI change, 3001 up, GO given
**Notes**: Zero conflicts, no union resolution; merge tree `12c371d6c` equals the committed tree. The baseline runs (trunk and branch in parallel) each had one Chromium afterAll hook timeout (`irCollapsedRender`, `irSelectionRing`), 18/18 alone; the merge run had none. The 1041 prompt reads `da eseguire` at the branch tip: its flip is the chat's. Lane board not restarted: no file under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-12-01 11:49

## 2026-12-01 — test: dcn oracle f3, context equivalence and resumable full product (P-2026-12-01-1041)
**Prompt**: `claude_2026-12-01_1041_prompt_dcn_oracle_f3_full.md`: compare the stand-in `recordOf` with the app's `buildEvalContext` on the ranged drone (Reset and 20 seeded steps), and add an opt-in resumable full-product BFS to the oracle probe, proven with two slices against a direct run.
**Files touched**: `4111e6dfb`: `frontend/scripts/probe/dcn-oracle-context.ts` (new), `frontend/scripts/probe/dcn-oracle-context-browser.ts` (new); `a36eb1536`: `frontend/scripts/probe/dcn-oracle-probe.ts` (`ORACLE_PARTS=full` only); this commit: `docs/log-inbox/dcn.md`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Context: 53 (site,name) pairs, 15 sites, 11 names, 0 differences at Reset and after 20 steps, same walk and sigma; control (empty pool) 39. ESM texts read only `model`, listed. Default probe unchanged: walks 53601 steps, BFS 142974, 0 div. Resume: 40000+40000 vs direct 80000: states 104294, frontier 24294, edges 879296, both digests equal, 0 div. Full run: `NODE_OPTIONS=--max-old-space-size=8192 ORACLE_PARTS=full npx --no-install tsx scripts/probe/dcn-oracle-probe.ts`.
**Prompt document name**: 2026-12-01 10:41

## 2026-12-01 — merge: dcn-oracle-f1 into alfonso-frontend-jjtl (P-2026-12-01-1034)
**Prompt**: `claude_2026-12-01_1034_prompt_merge_dcn-oracle-f1.md`, a merge session from `lane-run merge`: `dcn-oracle-f1` at `20b750d4d` into `alfonso-frontend-jjtl`, `--no-ff` of the explicit sha, merge base `e44aef05d`, 6 commits on the branch side, 1 on the trunk side besides this prompt (`82e642edd`).
**Files touched**: merge `682726dea`: 5 files from the branch side (`docs/log-inbox/dcn.md`, `frontend/scripts/probe/dcn-oracle-probe.ts`, `frontend/scripts/probe/dcn-to-esm-probe.ts`, `frontend/src/model/dcn/__tests__/dcnOracle.test.ts`, `frontend/src/model/dcn/dcnOracle.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `682726dea`: typecheck 0 errors; typecheck:scripts exit 0; vitest 17278 tests in 668 files (17275 passed, 3 skipped), as expected from trunk 17262/667 plus the branch's 13/1, 0 failed tests, the same 3 red at import; hooks 990 in 22; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended, on 3001: merge diff of 5 files checked, 3001 answers 200, no UI change, GO given
**Notes**: One conflict, `docs/log-inbox/dcn.md`, resolved by union: trunk's 0955 entry, then the branch's two 0926 entries, verbatim (+26/+13 lines, 0 deletions). `irSelectionRing` red at file level on the full run (Chromium afterAll hook timeout under load), 5/5 alone. The 0926 prompt reads `da eseguire` at the branch tip: its flip is the chat's. Lane board not restarted: no file under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-12-01 10:34

## 2026-12-01 — test: drone trace oracle probe and dcn-to-esm-probe rework, slice f1 steps 2-3 (P-2026-12-01-0926)
**Prompt**: `claude_2026-12-01_0926_prompt_dcn_oracle_f1.md`, continued after f0 reached the trunk (merged as `79585b83d`): the drone oracle probe (step 2) and `dcn-to-esm-probe.ts` with the report §7 conformance shim and a short oracle walks run (step 3).
**Files touched**: `ccc5ef5ad` — `frontend/src/model/dcn/dcnOracle.ts`, `frontend/src/model/dcn/__tests__/dcnOracle.test.ts`; `8c0cc1782` — `frontend/scripts/probe/dcn-oracle-probe.ts` (new), `frontend/scripts/probe/dcn-to-esm-probe.ts`; this commit — `docs/log-inbox/dcn.md`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Walks 200 (seeds 1000..1199, <=500): 53601 steps, halts unclassified 103 / domain 94, 3 maxed, 0 divergences, 12.3 s. Reduced BFS: 142974 states, 1572664 edges, depth 136, exhausted, 255 s, 0 divergences, reduction held. dcn-to-esm-probe ALL GREEN, validateConformance conformant. `ccc5ef5ad`: the bridge wanted a Variable for every DCN slot; 9 no body writes are now constants checked against the start at every step (mutant killed). vitest 277/277, typecheck 0.
**Prompt document name**: 2026-12-01 09:26

## 2026-12-01 — feat: trace oracle for dcn_to_esm, slice f1 step 1 (P-2026-12-01-0926)
**Prompt**: `claude_2026-12-01_0926_prompt_dcn_oracle_f1.md`: the R-DCN-67 oracle as a pure module with its vitest (step 1), then the drone probe (step 2, needs f0 on the trunk) and the rework of `dcn-to-esm-probe.ts` (step 3). Continued after a context ceiling.
**Files touched**: `5a5a9a870` — `frontend/src/model/dcn/dcnOracle.ts` (new), `frontend/src/model/dcn/__tests__/dcnOracle.test.ts` (new); this commit — `docs/log-inbox/dcn.md`
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Step 1 done: vitest src/model/dcn + src/model/simulation/dcn 263/263, typecheck exit 0. Oracle test: bisimilar Counter pair 0 divergences (replay, 40 walks, BFS 6 states / 2 halting edges, flag reduction 3 states held, n reduction refused); three broken ESMs caught at steps 1, 2, 3 (slot, enabled, kind). Steps 2-3 not started: f0 (P-2026-12-01-0925) not on alfonso-frontend-jjtl at 09:45. Causa (g): an upstream lane, not this one.
**Prompt document name**: 2026-12-01 09:26

## 2026-12-01 — merge: dcn-enum-literal into alfonso-frontend-jjtl (P-2026-12-01-0955)
**Prompt**: `claude_2026-12-01_0955_prompt_merge_dcn-enum-literal.md`, a merge session from `lane-run merge`: `dcn-enum-literal` at `3f2325cae` into `alfonso-frontend-jjtl`, `--no-ff` of the explicit sha, merge base `f9853bdfb`, 3 commits on the branch side, 0 on the trunk side besides this prompt.
**Files touched**: merge `e44aef05d`: 4 files from the branch side (`docs/discovery/discovery_2026-12-01_dcn_enum_literals.md`, `docs/log-inbox/dcn.md`, `frontend/src/model/dcn/__tests__/dcnEnumLiterals.test.ts`, `frontend/src/model/simulation/dcn/dcnHandles.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `e44aef05d`: typecheck 0 errors; typecheck:scripts exit 0; vitest 17265 tests in 667 files (17262 passed, 3 skipped), as expected from trunk 17252/666 plus the branch's 13/1, 0 failed tests, the same 3 red at import; hooks 990 in 22; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended, on 3001: merge diff of 4 files checked, GO given
**Notes**: Zero conflicts, no union; merge-tree `dc738febc` equals the merge tree. Two files red at suite level on the full run (`irSelectionRing`, `irOmitSelfEdit`: Chromium hook timeout under load) pass alone with `irCollapsedRender`, 26/26. The 0925 prompt reads `da eseguire` at the branch tip, as 0710 did at `6ff3fc945`: its flip is the chat's. Lane board not restarted: no file under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-12-01 09:55

## 2026-12-01 — fix: the DCN binding resolves enumeration literals (P-2026-12-01-0925)
**Prompt**: `claude_2026-12-01_0925_prompt_dcn_enum_literals.md`, slice f0 of the trace oracle (R-DCN-66, finding 6b): `E.L` with `E` a UML Enumeration of the model evaluates to the literal's name in the DCN binding; two-phase, Phase 2 in cascade, resumed after a context ceiling.
**Files touched**: `docs/discovery/discovery_2026-12-01_dcn_enum_literals.md` (`7d1771ede`); `frontend/src/model/simulation/dcn/dcnHandles.ts`, `frontend/src/model/dcn/__tests__/dcnEnumLiterals.test.ts` (`69fe724bc`); this entry.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (a)
**Regressions**: no. Red before: 10 of 13. After: dcn, simulation, jjel 65 files / 1884 tests green; editor-v2/sim 30 / 947 green; typecheck 0; build exit 0; dcn-to-esm-probe ALL GREEN.
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Drone: the 8 sensor operations halted, now fire, status 'Fault' then 'OK', same states as the string form. Out of scope: `dcnHandles.ts` lives in `src/model/simulation/dcn/`, not the `src/model/dcn/` the prompt names (report F0). Partial: an unknown literal is a defect naming the enumeration only in a body; a precondition or an invariant names the literal alone (report F7). Mutation bench M1-M6 in `69fe724bc`.
**Prompt document name**: 2026-12-01 09:25

## 2026-12-01 — merge: dcn-oracle-disc into alfonso-frontend-jjtl (P-2026-12-01-0915)
**Prompt**: `claude_2026-12-01_0915_prompt_merge_dcn-oracle-disc.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-oracle-disc` at `537835927` into `alfonso-frontend-jjtl`, merge base `c865dbe59`, 2 commits on the branch side.
**Files touched**: merge `6ff3fc945`: 2 files from the branch side (`docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md`, `docs/log-inbox/dcn.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `6ff3fc945` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17252 tests in 666 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: docs-only merge: 2 files (discovery report, dcn inbox entry), no code; report present on the trunk
**Notes**: Rollback tag `pre-dcn-oracle-disc` on `219233d9c` (RC-31). Union: `docs/log-inbox/dcn.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-01-0915/result.json`.
**Prompt document name**: 2026-12-01 09:15

## 2026-12-01 — ticket: DCN sensor operations halt in the app, SensorStatus.Fault unresolved
**Ticket**: On the drone export in the app (`startRun(..., buildEvalContext, ...)`, as `SimulationPanel.tsx:652`), all 8 sensor operations halt with `action-defect` «'self.status := SensorStatus.Fault': 'Fault' does not exist» (and `'OK'` for `reset`). `SensorStatus` is bound as an M1 instance handle whose properties are its slots, not its literals. The generated ESM fires (`"Fault"`, R-DCN-60), so DCN and ESM are not bisimilar on the drone as it stands. Fix: string literals in the model, or `E.L` resolution in the DCN binding (core).
**Priority**: high
**Found in**: P-2026-12-01-0710
**Detail**: docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md

## 2026-12-01 — discovery: trace oracle for dcn_to_esm (P-2026-12-01-0710)
**Prompt**: `claude_2026-12-01_0710_prompt_discovery_dcn_trace_oracle.md`, slice (f): read-only discovery of an oracle running the DCN nucleus and the generated ESM side by side; findings 1-12, design, slice plan. Continued once after a context ceiling (verified handoff).
**Files touched**: `docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md` (`af43d17c1`); this entry. Throwaway probes deleted, never committed.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Lockstep prototype on the ranged drone, enum bound in the harness: 200 walks, 51,467 steps, 0 divergences; BFS of the sensor-free product exhausted (142,974 states, 84 s), statuses write-only (static check). Mutations killed 50/50. Crossing blocked: 19 planner defects. Replay already fixed (60/60). validateConformance runs on a lookup shim. Planner 8.8 s live. Details and 7 questions in the report.
**Prompt document name**: 2026-12-01 07:10

**Ticket** (P-2026-12-01-0710): `traceModel.ts:11` claims «Fully serializable to JSON (no circular refs)», but binding `targetValue`s hold live target objects and `JSON.stringify` of the drone's TraceModel throws «Converting circular structure» (measured). Low priority: the oracle does not use the TraceModel.

## 2026-12-01 — merge: dcn-ol-ratify into alfonso-frontend-jjtl (P-2026-12-01-0655)
**Prompt**: `claude_2026-12-01_0655_prompt_merge_dcn-ol-ratify.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-ol-ratify` at `7caaaf052` into `alfonso-frontend-jjtl`, merge base `e4abc9881`, 5 commits on the branch side.
**Files touched**: merge `61b2caa46`: 5 files from the branch side (`docs/decisions.md`, `docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-12-01_0650_prompt_dcn_ol_ratification.md`, `docs/ratifiche/claude_2026-12-01_memo_dcn_to_object_layer.md`, `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `61b2caa46` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17252 tests in 666 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat: docs-only merge, all gates green, 3 known import reds
**Notes**: Rollback tag `pre-dcn-ol-ratify` on `c865dbe59` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-01-0655/result.json`.
**Prompt document name**: 2026-12-01 06:55

## 2026-12-01 — docs: DCN to the object layer ratified, rows, note §9.4, memo (P-2026-12-01-0650)
**Prompt**: `claude_2026-12-01_0650_prompt_dcn_ol_ratification.md`: register Alfonso's «ok alle raccomandazioni» (06:48) on the ten questions of the DCN to object layer discovery: R-OL-9..12, R-DCN-63..65, note §9.4 and §9.2, a memo; a read-only check of `+=` in the JjEL `Action` grammar.
**Files touched**: `docs/decisions.md` (`59a0b6c9e`), `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` (`38d3055fa`), `docs/ratifiche/claude_2026-12-01_memo_dcn_to_object_layer.md` (`1fe4c0c84`), this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. check:addonly exit 0, decisionsQuery.test.ts 25 passed, the query resolves the new rows and the edge R-DCN-64 amends R-DCN-6; check:docs below.
**Out-of-scope changes**: yes. In §9.4 the paragraph under the old table, which called the redefinition row the test of R-OL-2, is replaced by the ratification line, since R-OL-10 contradicts it.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Step 1: `+=` is rejected, `parseAction` consumes only `ASSIGN` (`jjel/parser/parser.ts:176`); a scratch tsx parse of `self.[count] += 1` failed «Unexpected '='», control `self.[count] := 1` parsed. Not committed. The «no user-facing metamodel» sentence is in note §9.1, not §9.2: §9.1 untouched, the R-OL-9 pointer opens §9.2. `verified: none` kept on R-OL-9: the check refutes a precondition, it does not verify the decision.
**Prompt document name**: 2026-12-01 06:50

## 2026-12-01 — merge: dcn-ol-disc into alfonso-frontend-jjtl (P-2026-12-01-0006)
**Prompt**: `claude_2026-12-01_0006_prompt_merge_dcn-ol-disc.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-ol-disc` at `9c0d08c2a` into `alfonso-frontend-jjtl`, merge base `10894181d`, 3 commits on the branch side.
**Files touched**: merge `0bae56672`: 3 files from the branch side (`docs/discovery/discovery_2026-11-30_dcn_object_layer.md`, `docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-11-30_2255_prompt_dcn_object_layer_discovery.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `0bae56672` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17252 tests in 666 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat, unattended: docs-only merge, all gates green, 3 known import reds
**Notes**: Rollback tag `pre-dcn-ol-disc` on `743fa4e9f` (RC-31). Union: `docs/log-inbox/dcn.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-01-0006/result.json`.
**Prompt document name**: 2026-12-01 00:06

## 2026-12-01 — ticket: four #223 log entries carry Causa c without parentheses, check:docs B red
**Ticket**: The four `fix(#223)` entries of `5a739aaef` in `docs/claude-code-log.md` (2026-11-20: reset edge waypoints, persist initial geometry, retain persisted anchors, prevent live edge-anchor bounce) read `**Causa**: c` instead of `(c)`, so check:docs Check B is red on the trunk from merge `17ec7d3fc`. The log is add-only and the entries stay as written; the fix is a decision on the check (an exemption for these four, or tolerance of the bare letter) or a rotation that takes them out of the linted window. Upstream lanes that write into the active log also push Check D over 40 (47 at the merge).
**Priority**: medium
**Found in**: P-2026-12-01-1221
## 2026-12-01 — merge: origin-sync-2026-12-01 into alfonso-frontend-jjtl (P-2026-12-01-1221)
**Prompt**: `claude_2026-12-01_1221_prompt_merge_origin-sync-2026-12-01.md`, a merge session from `lane-run merge`: `origin-sync-2026-12-01` at `734dbfcd9` into `alfonso-frontend-jjtl`, `--no-ff` of the explicit sha, merge base `e4abc9881`, 18 commits on the branch side (#192, #220, #221, #222, #223, #225), 38 on the trunk side counting this prompt (`7058ab547`) and the 1149 flip another chat added on top (`497208480`, docs only, accepted).
**Files touched**: merge `17ec7d3fc`: 30 files from the branch side (editor-v2 sync, nodes and utils with their tests, `VersionFixer.tsx` bump to 2.231, Jodie JjEL context, validation context, Info and JjSelect, `jjel/SPEC.md`, the active log and four inboxes); this commit: this entry, the ticket below and the Status of the prompt file.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (c)
**Regressions**: no. Gates on `17ec7d3fc`: typecheck and typecheck:scripts 0 errors; vitest 17296 in 670 files as expected (trunk 17278 plus the branch's 18), 17292 passed, 3 skipped, 1 failed: the 3 red at import plus `irOmitSelfEdit` (Chromium hook timeout) and `tolerant` (1109 ms over a 1000 ms guard), both green alone (90/90 with the other Chromium files); hooks 990 in 22; build exit 0; check:agents, check:scripts, check:addonly PASS; check:docs 3/5.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat C-2026-12-01-1207 on 3001 at 12:55: app loads with no console error, What is new shows 3.2, Jjodel harness opens at v2.231, its metamodel canvas renders 24 classes and 70 references, GO given
**Notes**: Zero conflicts, no union resolution, no code file on both sides. Partial for check:docs: D red at 47 entries (the branch writes into the active log), accepted by the chat as declared under RC-14 and RC-11, rotation to a later exclusive lane; B red on the four `Causa: c` entries of `5a739aaef`, left as they are (add-only), ticket below. Causa (c): the lane-run measurement did not count the branch's active-log entries. Lane board not restarted: no file under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-12-01 12:21

## 2026-11-30 — merge: sim-variables into alfonso-frontend-jjtl (P-2026-11-30-2114)
**Prompt**: `claude_2026-11-30_2114_prompt_merge_sim-variables.md`, a direct merge by `lane-run merge --direct`, no session: `sim-variables` at `956f417cc` into `alfonso-frontend-jjtl`, merge base `5b9825256`, 13 commits on the branch side.
**Files touched**: merge `ab7227f70`: 25 files from the branch side (`docs/log-inbox/simulation.md`, `docs/prompts/claude_2026-11-30_2044_prompt_sim-variables_take_trunk.md`, `frontend/scripts/probe/sim-variables.ts`, `frontend/src/codegen/target/js/access.ts`, `frontend/src/components/editor-v2/sim/SimDataModal.tsx`, `frontend/src/components/editor-v2/sim/SimWatchesModal.tsx`, `frontend/src/components/editor-v2/sim/__tests__/simDataModalVariables.test.ts`, `frontend/src/components/editor-v2/sim/__tests__/simRoleStatus.test.ts`, and 17 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `ab7227f70` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17235 tests in 666 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: R-SIM-148 S3+S4 variables as model objects; visual GO by Alfonso 2026-11-30; DemoESM unchanged; gates green
**Notes**: Rollback tag `pre-sim-variables` on `406686168` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-11-30-2114/result.json`.
**Prompt document name**: 2026-11-30 21:14
## 2026-11-30 — merge: sim-variables takes alfonso-frontend-jjtl (P-2026-11-30-2044)
**Prompt**: `claude_2026-11-30_2044_prompt_sim-variables_take_trunk.md`, RC-14: the trunk `alfonso-frontend-jjtl` at `5b9825256` into `sim-variables` with one `--no-ff` merge before the branch's own merge; merge base `145bfbb1e`, 172 trunk commits against 10 of the branch.
**Files touched**: merge `ed6907709`: 139 files from the trunk side, the only file changed on both sides `frontend/src/components/editor-v2/sim/simBridge.ts`, auto-merged; this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `ed6907709`: typecheck exit 0, no error; typecheck:scripts exit 0; vitest 17232 passed + 3 skipped in 666 files, 3 red at import, exactly the trunk's 17163 in 663 plus the branch's 69 in 3; hooks 990 = trunk; build exit 0; check:docs 5/5; check:scripts PASS; check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended, 2026-11-30: the GO of Alfonso on the Variables section and the Watch list stands on the merged tree; Alfonso in the morning digest
**Notes**: merge-tree zero conflicts; no union needed in `docs/decisions.md` or `docs/log-inbox/*.md`, 21 decision rows and 46 headings probed once each, R-MT-49 absent. `simBridge.ts` read whole: branch hunks (import, `startRun`) and trunk hunk (`runCandidates` exported) disjoint. The trunk's full run had a 4th red, `irOmitSelfEdit.test.ts` `afterAll` timeout under load; 8/8 alone.
**Prompt document name**: 2026-11-30 20:44

## 2026-11-30 — feat: variables as model objects, domain-text parser and variable roles (P-2026-11-29-0858)
**Prompt**: `claude_2026-11-29_0858_prompt_sim_variables.md`, R-SIM-148 slices S3 and S4 of the DCN/ESM roles report: domain-text parser of a variable instance; roles `variable`, `variableDomain`, `variableInitial`; `modelGlobals` read by the run, board, watches, State page and the JS codegen target; profiles `edit` in Flowchart / Activity and Extended state machine; `simRoleStatus` rows incl. `halting`. Owner GO added a read-only Variables list on the State page.
**Files touched**: S3 `195d40d82` `1fe312d22`: `variableDomain.ts` (new) and `variableDomain.test.ts`. S4 `67c196f2b` `7a80de47d`: `roleCatalog.ts`, `profileCodec.ts`, `simProfiles.ts`, `bindingCompat.ts`, `netCompile.ts`, `netTypes.ts`, `variableDomain.ts`, `simBridge.ts`, `simBoard.ts`, `SimWatchesModal.tsx`, `simStateUsage.ts`, `simRoleStatus.ts`, `codegen/target/js/access.ts`, `simVariables.test.ts` (new) and the count pins of `roleCatalog`, `simProfiles`, `profileBinder`, `simRoleStatus`, `simRolesDraft` tests. State page `3b7876eb4` `cde98a416`: `SimDataModal.tsx`, `simDataModalVariables.test.ts` (new). Probe `53a5a9c0b` `aba2851f0` `ab5f36cf4`: `frontend/scripts/probe/sim-variables.ts` (new). This entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Typecheck 0 errors; vitest `editor-v2/sim` + `model/simulation` 66 files, 1994 passed; build exit 0; the four demo scenes of `sim-verif-bench.ts` identical to base but for MEAS and timing figures (`7a80de47d`).
**Out-of-scope changes**: yes. 23 files, above five (RC-11), listed above. Outside the prompt's DOVE: `netTypes.ts` (optional `variable` on `StateAttributeDecl`, the `element` of the defects) and `SimDataModal.tsx` with its test (owner GO in chat). `stateAttributesCodec.ts` untouched: the parser is the sibling `variableDomain.ts`.
**Layer Impact Report**: not-required
**Smoke visivo**: passato — Alfonso 2026-11-30 20:36 on `state_page_600.png` (Variables read-only, `level : 0..3 · initial 2`, the rule above VARIABLES kept) and `watch_600.png` (`level` 2 after Reset); probe all PASS, 0 page errors
**Notes**: Mutation benches in the commit messages of `7a80de47d` and `3b7876eb4`. One survivor stated as a gap: the variables not passed to `modelDeclarationScope` in SimDataModal, visible only on row selection; the scope itself is pinned in `simVariables.test.ts`. Probe retry 2 failed on its own predicate (textContent joined «object» and «level»), fixed in `aba2851f0`. Encoding (ii) and the `.smv` side (S5) not in this lane.
**Prompt document name**: 2026-11-29 08:58

**Ticket** (to the codegen front, `frontend/src/codegen/target/js/access.ts`): the local copy of `modelRunBag` is removed. `compileModelRun` now reads the model's declarations through `modelGlobals(lookup, modelId, raw)` (`model/simulation/variableDomain.ts`), the helper `simBridge.ts` reads: the bag globals followed by the `Variable` instances in model order, both dropped when the profile turns `stateAttributes` off. The oracle parity on σ0 and five steps is pinned in `simVariables.test.ts`; a future copy in the codegen target must go through the helper (mutant «the codegen copy bypassing the helper», killed there).

## 2026-11-30 — ticket: two abstract syntax probes are not reliable
**Ticket**: `as-style-probe.ts` is stale: it still expects behaviour that later abstract syntax decisions replaced, and this lane left it as it is (chat, 2026-11-30 22:57). `as-clean-probe.ts` shoots the canvas pane with the animated Jodie avatar inside it and can catch the timed Support Jjodel toast after its dismiss step; masking both in the screenshot would make its tolerance-0 diff stable.
**Priority**: medium
**Found in**: P-2026-11-30-2205

## 2026-11-30 — ticket: narrow NotationMode and ColorScheme to the live members
**Ticket**: The exported unions `NotationMode` (`types.ts`, still naming `er`, `simplified`, `wireframe`, `compact`) and `ColorScheme` (still naming `monochrome`, `high-contrast`, `print` and the five curated palettes) keep members that only the opening maps `openingNotationView` and `openingColorView` read. Narrowing needs those maps to take a stored string instead, and touches `VALID_SCHEMES` and the `scheme-` root class branch of `EditorV2.tsx`, the notation dropdown leftovers of `Toolbar.tsx`, and the exported interface `DerivedPaletteVars` of `utils/derivePalette.ts`, which has no reader.
**Priority**: low
**Found in**: P-2026-11-30-2205
**Detail**: docs/discovery/discovery_2026-11-30_as_retired_code.md

## 2026-11-30 — refactor: delete the retired notations, color schemes and palettes
**Prompt**: P-2026-11-30-2205, lane as-clean: delete the code and SCSS that no menu, stored value or opening rule reaches, nothing visible may change; inventory first, baseline and after shots pixel-diffed at tolerance 0
**Files touched**: docs/discovery/discovery_2026-11-30_as_retired_code.md (c081c31fc); 1fd74636d: editor-v2 `EditorV2.scss`, `_color-schemes.scss`, `_notations.scss`, `canvasViewChoices.ts`, `__tests__/canvasViewChoices.test.ts`, `components/ColorSchemeSelector.tsx`, `edges/UnifiedEdge.tsx`, `nodes/ClassNode.tsx`, `nodes/EnumNode.tsx`, `utils/derivePalette.ts`; deleted `hooks/useCustomPaletteStyleSheet.ts` and the test `utils/__tests__/derivePaletteLight.test.ts`; probes `scripts/probe/as-clean-probe.ts` (new), `scripts/probe/as-pick-probe.ts`
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: no. typecheck 0; build exit 0; vitest editor-v2 4897 passed, two files timed out at load 28 and pass 18/18 alone; check:scripts, check:addonly exit 0; as-pick 44/44 (42/44 on the trunk, the two superseded checks updated); as-custom 50/50; each pixel of every shot matched the baseline in at least one after run
**Out-of-scope changes**: yes. `as-pick-probe.ts` is not in the prompt: its two expectations superseded by R-MT-48 updated on the chat's instruction of 2026-11-30 22:57
**Layer Impact Report**: not-required
**Smoke visivo**: fallito (viewpoint-tab differs in both after runs: the animated Jodie avatar, 1269 px, in run 1; 3 px of an M1 edge arrowhead in run 2; the other 24 shots identical in run 1)
**Notes**: The first baseline was not reproducible (layout and zoom of the seeded nodes depend on timing); the probe now pins them by Auto layout, Save and a reload, and the baseline was retaken on c081c31fc in a temporary worktree, since removed. Run 2 also caught the timed Support Jjodel toast on pair-bar-slate. Shots and diffs: `~/.jjodel-lanes/P-2026-11-30-2205/shots/`.
**Prompt document name**: 2026-11-30 22:05

## 2026-11-30 — merge: as-custom into alfonso-frontend-jjtl (P-2026-11-30-2037)
**Prompt**: `claude_2026-11-30_2037_prompt_merge_as-custom.md`, a direct merge by `lane-run merge --direct`, no session: `as-custom` at `f1366d4cc` into `alfonso-frontend-jjtl`, merge base `e20f87169`, 4 commits on the branch side.
**Files touched**: merge `5b9825256`: 15 files from the branch side (`docs/decisions.md`, `docs/log-inbox/multi-tab.md`, `docs/prompts/claude_2026-11-30_1750_prompt_as_custom_ramps.md`, `frontend/scripts/probe/as-custom-probe.ts`, `frontend/src/components/editor-v2/EditorV2.tsx`, `frontend/src/components/editor-v2/Toolbar.tsx`, `frontend/src/components/editor-v2/__tests__/canvasViewChoices.test.ts`, `frontend/src/components/editor-v2/canvasViewChoices.ts`, `frontend/src/components/editor-v2/components/ColorSchemeSelector.tsx`, `frontend/src/components/editor-v2/hooks/__tests__/customPaletteStore.test.ts`, `frontend/src/components/editor-v2/hooks/customPaletteStore.ts`, `frontend/src/components/editor-v2/hooks/useCustomPaletteStyleSheet.ts`, `frontend/src/components/editor-v2/types.ts`, `frontend/src/components/editor-v2/utils/__tests__/derivePaletteColorSet.test.ts`, `frontend/src/components/editor-v2/utils/derivePalette.ts`); this commit: the Status line of the merge prompt and this entry, written by the chat after `lane-run resolve`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `5b9825256` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17166 tests in 663 files, 3 red at import, hooks 990, 1 failed under load; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0. The failure is the time budget of `src/codegen/textual/__tests__/languageService.test.ts` (71 ms against 50 at load 59), not touched by the branch; rerun alone on the merged trunk at load 32 it passes, 62/62.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — Alfonso tried the branch live on the dev server of the worktree (port 3173) and gave the GO on 2026-11-30 20:34; as-custom probe 50/50 on the branch; no browser smoke on 3001 by the chat
**Notes**: Rollback tag `pre-as-custom` on `c97ec4f9d` (RC-31). The worker exited blocked on the vitest gate; resolved by the chat on 2026-11-30 20:53 (`lane-run resolve`), closure written by hand because `lane-run go` refuses a closure over a blocked merge. Worker and gates: `~/.jjodel-lanes/P-2026-11-30-2037/result.json`; rerun: `rerun-alone-1.log` in the same folder.
**Prompt document name**: 2026-11-30 20:37

## 2026-11-30 — feat: custom palettes as color sets, one store for every canvas (P-2026-11-30-1750)
**Prompt**: `claude_2026-11-30_1750_prompt_as_custom_ramps.md`: a custom palette becomes a color set, two ramps derived from its seed (accent on the opposite hue, contrast floor on step 700) usable with the three node styles; one shared store, `useCustomPalettes()`, holds the list and the one style element for every canvas; stored `custom-<uuid>` schemes open as `default` plus the set.
**Files touched**: 1fd850c15 (`utils/derivePalette.ts`, `hooks/customPaletteStore.ts` new, `types.ts`, `canvasViewChoices.ts`, `EditorV2.tsx`, `components/ColorSchemeSelector.tsx`, `Toolbar.tsx`, `hooks/useCustomPaletteStyleSheet.ts` TODO comment only, three test files, all under `frontend/src/components/editor-v2/`); 1275b00c5 (`frontend/scripts/probe/as-custom-probe.ts`); uncommitted per RC-17: this inbox, the Status of the prompt file, `docs/decisions.md` R-MT-48.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck 0 errors; build exit 0; check:scripts exit 0; red before the code: canvasViewChoices 6 failing, the two new suites failing at import; then 82/82 on the three files and vitest editor-v2 4897/4897 in 225 files. Probe 50/50 on port 3172, 0 page errors, 0 console errors.
**Out-of-scope changes**: yes. Eight source files, the cap of the prompt, plus three tests and the probe. The exported `CanvasViewState.colorSet` and `CanvasViewActions.setColorSet` widened to `ActiveColorSet`, accepted by the chat on 2026-11-30 19:06; `Toolbar.tsx` only widens two prop types.
**Layer Impact Report**: not-required
**Smoke visivo**: passato (Alfonso's visual GO live on port 3173, 2026-11-30 20:34: custom palette as a color set in the three styles, second group without reload, reload keeps pairs, delete falls back to Blue; crops in `~/.jjodel-lanes/P-2026-11-30-1750/shots/`)
**Notes**: Closes the ticket «custom palettes are held per canvas» (P-2026-11-30-1438 Notes): the probe lists a palette made in A in B's View › Colors and editor without a reload. Fixed: the unmount of one canvas removed the shared style element for all; it now survives closing a group. `useCustomPaletteStyleSheet.ts` is left without callers, not made the store's writer. Continued once past the context ceiling.
**Prompt document name**: 2026-11-30 17:50

## 2026-11-30 — merge: as-pick into alfonso-frontend-jjtl (P-2026-11-30-1606)
**Prompt**: `claude_2026-11-30_1606_prompt_merge_as-pick.md`, a direct merge by `lane-run merge --direct`, no session: `as-pick` at `b12868c95` into `alfonso-frontend-jjtl`, merge base `80793404c`, 5 commits on the branch side.
**Files touched**: merge `2741bb7de`: 10 files from the branch side (`docs/decisions.md`, `docs/log-inbox/multi-tab.md`, `docs/prompts/claude_2026-11-30_1438_prompt_as_look_ui.md`, `frontend/scripts/probe/as-pick-probe.ts`, `frontend/src/components/editor-v2/EditorV2.tsx`, `frontend/src/components/editor-v2/Toolbar.tsx`, `frontend/src/components/editor-v2/__tests__/canvasViewChoices.test.ts`, `frontend/src/components/editor-v2/canvasViewChoices.ts`, `frontend/src/components/editor-v2/components/ColorSchemeSelector.tsx`, `frontend/src/pages/components/Navbar.tsx`); this commit: the Status line of the merge prompt and this entry, written by the chat after `lane-run resolve`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `2741bb7de` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17118 tests in 659 files, 3 red at import, hooks 990, 10 failed under load; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0. The 10 failures are in `scripts/hooks/__tests__/laneRun.test.ts`, `scripts/hooks/__tests__/laneRunDirect.test.ts` and `src/codegen/textual/__tests__/completion.test.ts`, `languageService.test.ts`, `outline.test.ts`, none touched by the branch; rerun alone on the merged trunk they pass (28/28, 62/62, 245/245).
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: merge gates: seven of eight green in the worker, vitest red with 10 failures in five files the branch does not touch under a load average of 250 to 590, all green when rerun alone on the merged trunk (outline 28/28, languageService 62/62, then completion, laneRun and laneRunDirect 245/245 at load 10); as-pick probe 44/44 on the branch; Alfonso's visual GO on the live dev server of the worktree, 2026-11-30 16:01; no browser smoke on 3001 by the chat
**Notes**: Rollback tag `pre-as-pick` on `f113fa74a` (RC-31). The worker exited blocked on the vitest gate; resolved by the chat on 2026-11-30 17:23 (`lane-run resolve`), closure written by hand because `lane-run go` refuses a closure over a blocked merge. Worker and gates: `~/.jjodel-lanes/P-2026-11-30-1606/result.json`; reruns: `rerun-alone-1.log`, `rerun-alone-2.log` in the same folder.
**Prompt document name**: 2026-11-30 16:06

## 2026-11-30 — feat: View › Style and the three color sets, nine old schemes opened as a pair (P-2026-11-30-1438)
**Prompt**: `claude_2026-11-30_1438_prompt_as_look_ui.md`, Phase 2 of P-2026-11-29-1405, memo points 2, 5, 6, as narrowed by the ACK of chat C-2026-11-29-1405 (reading A) and corrected after Alfonso's visual check: View › Style with three styles; View › Colors and the palette editor list Blue, Slate, High contrast, then the custom palettes; Default, Monochrome, High Contrast, Print and the five curated palettes unlisted and mapped at open; a custom palette or a viewpoint disables Style.
**Files touched**: 191366919 and 7a3b4ea8f (`canvasViewChoices.ts`, `EditorV2.tsx`, `Navbar.tsx`, `ColorSchemeSelector.tsx`, `Toolbar.tsx`, `__tests__/canvasViewChoices.test.ts`); 4317255cc and 540411faf (`frontend/scripts/probe/as-pick-probe.ts`); uncommitted per RC-17: this inbox, the Status of the prompt file, `docs/decisions.md` R-MT-47.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck 0 errors; build exit 0; check:scripts exit 0; canvasViewChoices 59/59, 9 tests red before the correction; vitest editor-v2 and pages 4910/4910 on the correction. Probe 44/44 on port 3171, 0 page errors, 0 console errors.
**Out-of-scope changes**: yes. `Toolbar.tsx` was put in scope by the ACK, not by the prompt: it passes the sets to the palette editor. Six files, five of source.
**Layer Impact Report**: not-required
**Smoke visivo**: passato (Alfonso's visual GO on the live dev server of the worktree, 2026-11-30 16:01, after his correction of 15:24; crops in `~/.jjodel-lanes/P-2026-11-30-1438/shots/`)
**Notes**: Hard stop on the colors chip premise: the bar has no chip since P-2026-11-20-2310; the ACK put the palette editor in its place. Nine retired entries: the five palettes by Alfonso on 2026-11-30 15:24, after his visual check. The editor's Theme button is hidden by `CanvasViewControls.scss:213`, so the crop shows its room empty. Custom palettes are per canvas: one made on A is not in B's editor until a reload.
**Prompt document name**: 2026-11-30 14:38

## 2026-11-30 — merge: as-edge into alfonso-frontend-jjtl (P-2026-11-30-1422)
**Prompt**: `claude_2026-11-30_1422_prompt_merge_as-edge.md`, a direct merge by `lane-run merge --direct`, no session: `as-edge` at `5f954f07a` into `alfonso-frontend-jjtl`, merge base `7f541bb5d`, 3 commits on the branch side.
**Files touched**: merge `a2c9177c7`: 7 files from the branch side (`docs/decisions.md`, `docs/log-inbox/multi-tab.md`, `docs/prompts/claude_2026-11-30_1338_prompt_as_edge_ink.md`, `frontend/scripts/probe/as-style-probe.ts`, `frontend/src/components/editor-v2/EditorV2.scss`, `frontend/src/components/editor-v2/_node-styles.scss`, `frontend/src/components/editor-v2/edges/__tests__/inheritanceStyle.test.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `a2c9177c7` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17090 tests in 658 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: merge gates green per result.json, eight of eight; as-style probe 89/89 on the branch; Alfonso's visual GO on edges-before.png and edges-default.png, 2026-11-30 14:04; no browser smoke on 3001 by the chat
**Notes**: Rollback tag `pre-as-edge` on `baebff868` (RC-31). Union: `docs/decisions.md`, `docs/log-inbox/multi-tab.md`. Worker and gates: `~/.jjodel-lanes/P-2026-11-30-1422/result.json`.
**Prompt document name**: 2026-11-30 14:22

## 2026-11-30 — feat: generalizations lighter than references in the three node styles (P-2026-11-30-1338)
**Prompt**: `claude_2026-11-30_1338_prompt_as_edge_ink.md`, Phase 2 of P-2026-11-29-1405, memo point 4: in `nodestyle-bar`, `-ink` and `-solid` the generalization line, trunk, junction and triangle outline read two new variables set to neutral-500; references, IR and instance edges keep `--edge-color` and `--edge-marker-stroke`. Probe extended with an edge baseline taken before the SCSS.
**Files touched**: 619d17413 (`EditorV2.scss`, `_node-styles.scss`, `edges/__tests__/inheritanceStyle.test.ts`); ea128e753 (`frontend/scripts/probe/as-style-probe.ts`); uncommitted per RC-17: this inbox, the Status of the prompt file, `docs/decisions.md` R-MT-46.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0; build exit 0; check:scripts exit 0; vitest `src/components/editor-v2` 221 files, 4831 tests: two full runs each had 2 different reds under load (`irSelectionRing` hook timeout, then `instantiate` timing), both files 73/73 in isolation; probe baseline 8/8 before the SCSS, 89/89 after, 0 page errors, 0 console errors.
**Out-of-scope changes**: yes. `inheritanceStyle.test.ts` was not named: it pinned by source text the generalization ink to `var(--edge-color)`, the wiring this lane replaces; it now pins the fallback chain. Four files, three of source.
**Layer Impact Report**: not-required
**Smoke visivo**: passato (Alfonso's visual GO 2026-11-30 14:04 on `~/.jjodel-lanes/P-2026-11-30-1338/shots/edges-before.png` and `edges-default.png`)
**Notes**: Rules changed in `EditorV2.scss`: `.inheritance-edge` stroke (3041), `.inheritance-junction` fill (3055), `.inheritance-marker` stroke (3105), new `marker[id^='ir-triangle-hollow-'] > .inheritance-marker` (3117) so the IR hollow-triangle termination keeps `--edge-marker-stroke`. IR edge views decorate only `instanceRef` and `composition` edges (`irEdgeViews.ts:235`), so no IR edge carries `.inheritance-edge`. Contrast 4.34:1 on #f1f5f9.
**Prompt document name**: 2026-11-30 13:38

## 2026-11-30 — merge: as-look into alfonso-frontend-jjtl (P-2026-11-30-1409)
**Prompt**: `claude_2026-11-30_1409_prompt_merge_as-look.md`, a direct merge by `lane-run merge --direct`, no session: `as-look` at `6ac43e59c` into `alfonso-frontend-jjtl`, merge base `0fe6c9032`, 2 commits on the branch side.
**Files touched**: merge `4a6a6c2f5`: 10 files from the branch side (`docs/decisions.md`, `docs/log-inbox/multi-tab.md`, `docs/prompts/claude_2026-11-30_1343_prompt_as_look_pref.md`, `frontend/src/components/abstract/DockManager.tsx`, `frontend/src/components/abstract/tabs/__tests__/groupPersistence.test.ts`, `frontend/src/components/abstract/tabs/groupPersistence.ts`, `frontend/src/components/editor-v2/EditorV2.tsx`, `frontend/src/components/editor-v2/Toolbar.tsx`, and 2 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `4a6a6c2f5` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17090 tests in 658 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: merge gates green per result.json, eight of eight; the lane's unit tests green on the branch; no visible change, no browser smoke by the chat
**Notes**: Rollback tag `pre-as-look` on `5dfa3bb8a` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-11-30-1409/result.json`.
**Prompt document name**: 2026-11-30 14:09

## 2026-11-30 — feat: node style and color set as per-tab view prefs, no UI (P-2026-11-30-1343)
**Prompt**: `claude_2026-11-30_1343_prompt_as_look_pref.md`, first half of lane 5 of P-2026-11-29-1405: `nodeStyle` and `colorSet` per tab in the editor groups record, opening value tab then global key then default, published in the canvas view, no menu entry.
**Files touched**: bf3fdfa3a (`groupPersistence.ts`, `EditorV2.tsx`, `canvasViewChoices.ts`, `Toolbar.tsx`, `DockManager.tsx`, `groupPersistence.test.ts`, `canvasViewChoices.test.ts`); closure: this inbox, the Status of the prompt file, `docs/decisions.md` R-MT-45.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. groupPersistence 32/32 (6 new, 5 red before the code), canvasViewChoices 45/45 (4 new, red before the code); vitest `src/components/abstract` + `src/components/editor-v2` 243 files, 5397 passed; typecheck exit 0; build exit 0; check:scripts exit 0.
**Out-of-scope changes**: yes. `Toolbar.tsx` (publishes the canvas view) and `DockManager.tsx` (seeds the pair on restore) were not named by the prompt; added after a hard stop on six source files, ratified in chat C-2026-11-29-1405 (RC-21), with `EditorContext.tsx` left out.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (no probe: no entry sets the pair, so the look does not change)
**Notes**: the editor context does not carry the pair, unlike `showMembers`: no node reads it, the look is the root classes of R-MT-44. An unknown tab value counts as absent, as for the notation, so it falls to the global key before the default; the readers bound every read. The global keys are the ones R-MT-44 read at mount, now also written by a choice.
**Prompt document name**: 2026-11-30 13:43

