# log-inbox — lane «multi-tab»

Entries written by the multi-tab lanes (P9, parallel lanes). Whoever closes the batch moves them
into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and empties this file. The
active log is not touched by this lane.

## 2026-12-10 — feat: language navigator core (S1) (P-2026-12-10-1500)
**Prompt**: P-2026-12-10-1500, slice S1 of the language navigator discovery: pure module tab → language → four entries (R-LN-1), one decoder of `primary` (R-LN-6) used by the left bar, optional `desugaring` field (R-LN-4), `JjodelEvents.LANGUAGE_NAVIGATE`, tests with mutation bench. GO with Q1 one primary entry, Q2 encodeSyntax writes `desugaring`, Q3 agreement test, Q4 Semantics = JjSem or STC roles with parts, Q5 fallback
**Files touched**: 6dde5d4b0: `docs/discovery/discovery_2026-12-10_language_navigator_core.md`; 56f5d2fbd: new `abstract/tabs/languageOfTab.ts` and its test, `codegen/textual/annotations.ts`, `codegen/textual/syntaxRecord.ts`, `pages/components/LeftBar.tsx`, `events/registry.ts`; this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck 0 errors before and after; build exit 0; new test 15/15; codegen/textual + abstract + pages + events 79 files, 4 red by 15 s timeouts under load average 16-33, the same 4 files 55/55 with `--testTimeout=180000`
**Out-of-scope changes**: no. The six files of the GO
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (no UI; left bar marker unchanged by equivalence test on every encodeSyntax string, not checked in a browser)
**Notes**: Mutation bench 18/18 killed on `languageOfTab.ts`. Gap (§5): the `txt_`, `txt_new_`, `txt_ebnf_` spellings copied from `openTextualTab.tsx` are not pinned, that file does not import in the bench; the EBNF and sim keys are pinned against their owners. The `encodeSyntax` line is held by the round-trip test, not benched. Roles = `simEnabled === true` or a non-empty `simProfile`, read on `definedOn`
**Prompt document name**: 2026-12-10 15:00

## 2026-12-05 — fix: canvas overlays anchored to their own pane in a split (P-2026-12-02-0953)
**Prompt**: P-2026-12-02-0953 Phase 2, GO of chat C-2026-12-04-2354 (Q1 to Q5 as recommended): items 1 to 3 of report §4 plus Q2, switch and MiniMap off the rail inset in panes not under the rail, pills 16 px in in panes that do not host the palette
**Files touched**: 200fbf19f: `EditorV2.tsx`, `abstract/DockManager.tsx`, `utils/canvasSplit.ts`, `styles/tokens/_layout.scss`, `sim/simulation-panel.scss`, new `utils/__tests__/canvasSplitRail.test.ts`; 8f1cb1f5a: probe, `.after.out.txt`, four `canvas_overlays_after_*` crops; this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0, 0 errors; build exit 0; canvasSplit tests 34/34; vitest editor-v2 + abstract 5498/5499, the red is `dataManagerPicker.test.ts:398`, a source read of `EditorV2.scss`, a file this lane does not touch (ticket below); probe 52/52
**Out-of-scope changes**: no. Six files in 200fbf19f, all named by the GO (five source plus the test it asked for)
**Layer Impact Report**: not-required
**Smoke visivo**: passato (chat C-2026-12-04-2354, RC-23 on `canvas_overlays_after_1`, `_3`, `_4`, `_6`: two groups at 90%, the switch 16 px from its own pane edge in both panes, pills 280 px in the first pane and 16 px in the second, zoom moves nothing. Known, not blocking: (a) a first pane about 375 px wide still has the pills over the MiniMap box, left to the narrow-pane ladder (Q2); (b) the three-group crop has a first pane under 280 px, outside the supported range, ticket below)
**Notes**: Q5: the `// TODO: cleanup` over `EditorV2.scss:4651-4653` is not added, the file is outside the GO's list; owed. Mutation bench on the new helpers: 3 of 3 killed. Status flipped in the closure commit (P13). check:docs red only on `docs/claude-code-log.md` of the tip (B at :5 and :15, D 42 > 40), none from the inbox
**Prompt document name**: 2026-12-02 09:53

## 2026-12-05 — ticket: PreviewBar off-centre in split panes not under the rail
**Ticket**: `.jj-preview-bar` (`preview/PreviewBar.scss:9`, `left: calc(50% - var(--jj-rail-width)/2)`) subtracts the rail in every pane. Measured on 200fbf19f, three groups, preview of `create instance of Package`: pane 200 px bar left -161, centre 80 px left of the pane centre; pane 436 px bar left -143, centre -180, spilling out of the pane; last pane 796 px centre -180, as designed. Q3 kept it out of this lane
**Priority**: low
**Found in**: P-2026-12-02-0953
**Detail**: docs/discovery/harness/probe_2026-12-02_canvas_overlays_split.after.out.txt

## 2026-12-05 — ticket: Jodie covers the second pane's Simulation pill when the first pane is narrow
**Ticket**: Jodie is fixed at window x 216..264. With the pills at 16 px in panes other than the first (200fbf19f), a first pane under about 280 px puts Jodie over the second pane's pill: three groups made by the probe gave a first pane of 200 px (under the 280 px minimum of R-MT) and the middle pill read «mulation» under Jodie. Two-group widths of 338 px and up are clear
**Priority**: medium
**Found in**: P-2026-12-02-0953
**Detail**: docs/discovery/harness/shots/canvas_overlays_after_6-three_window.png

## 2026-12-05 — ticket: dataManagerPicker selection-token test red on the tip
**Ticket**: `editor-v2/__tests__/dataManagerPicker.test.ts:398` fails: it still expects `box-shadow: inset 3px 0 0 var(--color-selection-bar);` in the `.toolbar-viewpoint-menu__option[aria-selected='true']` block of `EditorV2.scss`, which the 2026-12-04 chat fix «no left selection bar on the selected viewpoint menu item» dropped on purpose without updating the test. The test reads only `EditorV2.scss`, untouched by this lane, so it is red on the tip; the test needs the new expectation
**Priority**: medium
**Found in**: P-2026-12-02-0953

## 2026-12-05 — discovery: canvas overlays drift in split view (P-2026-12-02-0953)
**Prompt**: P-2026-12-02-0953, lane canvas-overlays-split, discovery read-only: why «Inspect node.[x]» and the Simulation and Code pills move in the left pane of a split; inventory, reproduction, root cause, fix design, tests
**Files touched**: 8be9ec157: `docs/discovery/discovery_2026-12-02_canvas_overlays_split_view.md`, probe `docs/discovery/harness/probe_2026-12-02_canvas_overlays_split.test.ts` and its `.out.txt`, six crops in `docs/discovery/harness/shots/`; this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. No product code touched. check:docs red on 5 errors, all in `docs/claude-code-log.md` on HEAD (B: the 2026-12-04 entry at :5 lacks Corregge and Causa; D: 42 entries over 40, rotation owed in an exclusive lane); this inbox entry raises none
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Measured on 5df3120b1, 24 pass, 6 fail (the defect). The switch reads the page-wide `--jj-canvas-right-inset` (368 px), true only under the rail: left pane right 384 instead of 16, x = -18 at 1440. The MiniMap was patched for `:first-child` only, so the middle pane of 3 groups is wrong too. Zoom moves nothing. The pills keep the 280 px palette+Jodie reservation in every pane. Override 0px on the pane: 16 px (OV-C). Five questions in the report.
**Prompt document name**: 2026-12-02 09:53

## 2026-12-01 — feat: syntax popover drops lone headings, «Show members» reads in full
**Prompt**: P-2026-12-01-2223, lane as-polish: no heading over a single-option section of the syntax popover, «Show members» readable at the popover's width, no long dash in editor-v2 user strings; split by chat C-2026-12-01-1207 (RC-21): this lane outside `sim/` and `viewpoint/`, the empty-value dash followed by a note left as is
**Files touched**: discovery `docs/discovery/discovery_2026-12-01_as_popover_polish.md` (f1cb967df); 8dc9dc9fd, eleven files: `canvasViewChoices.ts` (`syntaxChipChoices`), `CanvasViewControls.scss` (desc wraps, label before a desc does not shrink), `__tests__/canvasViewChoices.test.ts` (one test), probe `as-notation-probe.ts` (heading and fit checks, two popover crops), and seven strings: `components/ColorSchemeSelector.tsx:217` «The active viewpoint defines the colors. Switch to Abstract syntax to change them.»; `EditorV2.tsx:3806, 4084, 4219` «Create row view (no viewpoint available)», «Create View (no viewpoint available)», «Create edge view (no viewpoint available)»; `nodes/RendererInspector.tsx:196, 227` « (winning rule)», `:228` « (not evaluated)»; `nodes/RowValue.tsx:225` «Required by cardinality: no value»; `nodes/ObjectNode.tsx:1359` «${row.name}. Alt+click the value: why this renderer»; `nodes/DisplayAnnotations.tsx:263` «Instances may resolve differently by value. Inspect a row on the canvas for the full ladder.»; `problems/ValidationResultsModal.tsx:161` «Validation: {result.modelName}». Closure: this entry, the Status line, `docs/decisions.md` R-MT-51
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck 0; typecheck:scripts 0; build exit 0; vitest editor-v2 4911/4911 in 226 files, 3 Chromium files red on a 10 s hook timeout at load 75, 26/26 rerun alone; check:scripts, check:addonly exit 0; probes on port 3180: as-notation 31/31 (29/31 before the fix), as-pick 44/44, as-custom 50/50, as-clean 30/30
**Out-of-scope changes**: no. Eleven files in 8dc9dc9fd, nine of them source, all within the split the chat set; above five, listed here (RC-11)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Fit read first with scrollWidth: 81 = 81 passed while the crop painted «Show membe…», a sub-pixel shrink. Now Range text width vs fractional box; bench without the label rule: box 58.94, text 80.84, FAIL. After: label 80.84 in full, desc 103 px on three lines, row 52 px. Crops `~/.jjodel-lanes/P-2026-12-01-2223/crops/{before,after}/chip-popover*.png`. as-pick ran without AS_PICK_OUT and rewrote `~/.jjodel-lanes/P-2026-11-30-1438/shots`.
**Prompt document name**: 2026-12-01 22:23
**Ticket** (second lane, long dashes of `sim/` and `viewpoint/`, inventory `docs/discovery/discovery_2026-12-01_as_popover_polish.md` F3): `sim/DeriveViewpointDialog.tsx:91` «Derive viewpoint — ${metamodelName}» (test `DeriveViewpointDialog.test.ts`); `viewpoint/authoring/`: `LabelListEditor.tsx:63` «No labels — …», `RowAuthoringPanel.tsx:423` «No segments — …», `:424`, `EdgeAuthoringPanel.tsx:1067`, `FieldCompartmentListEditor.tsx:312` «Segment #N — …», `SymbolCatalogPicker.tsx:168` «${p.label} — ${p.notation}», `StructureGroups.tsx:387` «Not shown — », `FormAuthoringBody.tsx:594` «) — overridden by this view · », `VertexAuthoringPanel.tsx:763` «Rounds every vertex of the shape — …»; `viewpoint/ir/irValidate.ts:472, 612, 686` (tests `irValidate`, `irMarked`, `formAuthoring`). Eleven files. Kept by the chat: the six «— (note)» empty-value strings of `sim/simBoard.ts:530-555` and `sim/DeriveViewpointDialog.tsx:84`.

## 2026-12-01 — merge: as-polish into alfonso-frontend-jjtl (P-2026-12-01-2334)
**Prompt**: `claude_2026-12-01_2334_prompt_merge_as-polish.md`, a direct merge from `lane-run merge --direct` (no session): `as-polish` into `alfonso-frontend-jjtl`, `--no-ff`, zero conflicts; branch commits of P-2026-12-01-2223 (discovery `f1cb967df`, code `8dc9dc9fd`, closure with R-MT-51).
**Files touched**: merge `00bfdc490`: `canvasViewChoices.ts` (no heading over a single-option section of the syntax popover), `CanvasViewControls.scss` (the «Show members» row wraps its description), the long dashes of nine editor-v2 files, `as-notation-probe.ts`, the discovery, the branch entry, R-MT-51; fix `d9d74ed19` (R-MT-51 header); this commit: this entry and the Status flip.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (c)
**Regressions**: no, after `d9d74ed19`. Gates on `00bfdc490`: typecheck 0 errors, typecheck:scripts, build, check:docs, check:agents, check:scripts and check:addonly exit 0; vitest 17322 in 670 files, 2 failed (`docsDigest.test.ts`, `decisionsQuery.test.ts`: HeaderParseError on R-MT-51, whose header carried a nested parenthesis) plus `UDComparator.test.ts` red at import as known. Fixed by `d9d74ed19`; both files green alone; resolved with `lane-run resolve`.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat C-2026-12-01-1207, RC-23 on `~/.jjodel-lanes/P-2026-12-01-2223/crops/after/chip-popover.png`: no heading over the single option «Abstract syntax», «Show members» in full with its description wrapped. Change authorised by Alfonso (2026-12-01 22:12, questions 3 and 4).
**Notes**: Ticket: the long dashes of `sim/` and `viewpoint/` (11 files) wait for a second lane; the six dashes standing for no value stay. The lane overwrote the shots of P-2026-11-30-1438 by running `as-pick` without `AS_PICK_OUT`.
**Prompt document name**: 2026-12-01 23:34

## 2026-12-02 — fix: no long dash in the user strings of editor-v2 sim/ and viewpoint/
**Prompt**: P-2026-12-02-0915, lane dash-sim-vp: replace the long dashes in the user strings of the 11 files of `sim/` and `viewpoint/` left as a ticket by P-2026-12-01-2223, and the copy at `InstanceManagerTab.tsx:184`; the six «— (note)» empty-value strings stay; comments and code out of scope
**Files touched**: 60667aee5, twelve files, under `frontend/src/components/`: `editor-v2/sim/DeriveViewpointDialog.tsx:91` «Derive viewpoint — ${metamodelName}» → «Derive viewpoint: ${metamodelName}»; `editor-v2/viewpoint/authoring/LabelListEditor.tsx:63` «No labels — the node renders without text.» → «No labels. The node renders without text.»; `RowAuthoringPanel.tsx:423` «No segments — a row must render at least one segment.» → «No segments. A row must render at least one segment.»; `RowAuthoringPanel.tsx:424` and `EdgeAuthoringPanel.tsx:1067` «Segment #${i + 1} — ${seg.from}» → «Segment #${i + 1}: ${seg.from}»; `FieldCompartmentListEditor.tsx:312` «Segment #${si + 1} — ${seg.kind}» → «Segment #${si + 1}: ${seg.kind}»; `SymbolCatalogPicker.tsx:168` «${p.label} — ${p.notation}» → «${p.label} (${p.notation})»; `StructureGroups.tsx:387` «Not shown — » → «Not shown: »; `FormAuthoringBody.tsx:594` «) — overridden by this view · » → «), overridden by this view · »; `VertexAuthoringPanel.tsx:763` «Rounds every vertex of the shape — rectangles, …» → «Rounds every vertex of the shape: rectangles, …»; `editor-v2/viewpoint/ir/irValidate.ts:472` «… in view ${viewId} — must be one of …» → «… in view ${viewId}: must be one of …», `:612` «… the Manhattan default — read ${…}» → «… the Manhattan default. Read ${…}», `:686` «… endpoint — an endpoint cannot read …» → «… endpoint. An endpoint cannot read …»; `abstract/tabs/InstanceManagerTab.tsx:184` «Required by cardinality — no value» → «Required by cardinality: no value»; test `editor-v2/sim/__tests__/DeriveViewpointDialog.test.ts:54`. Closure: this entry, the Status line of the prompt file
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0; typecheck:scripts exit 0; build exit 0; vitest `src/components/editor-v2` + `src/components/abstract/tabs` 5438/5438 in 245 files at load 98; check:scripts, check:addonly, check:docs exit 0
**Out-of-scope changes**: no. Twelve files, all named by the prompt (11 source files plus the test it asks to update); above five, listed here (RC-11)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Final grep on the 11 files: only the six kept strings and the lone '—' glyph at simBoard.ts:532 remain in literals (control: 4 hits in irValidate.ts at f431369dc). irMarked, irValidate and formAuthoring tests match the prefix before the dash: unchanged. No string persisted; none matched by other product code. My first perl edit wrote «()» at SymbolCatalogPicker.tsx:168; seen in the diff, fixed, gates rerun green. Closes the ticket of P-2026-12-01-2223.
**Prompt document name**: 2026-12-02 09:15
**Ticket** (`abstract/tabs/InstanceManagerTab.tsx`, outside this lane's scope): long dashes remain in its user strings at :200, :741, :2442, :2457, :2769, :2770, :2893, :2906, besides the lone empty-value glyphs at :171, :387, :401, :2974.

## 2026-12-02 — merge: dash-sim-vp into alfonso-frontend-jjtl (P-2026-12-02-0931)
**Prompt**: `claude_2026-12-02_0931_prompt_merge_dash-sim-vp.md`, a direct merge by `lane-run merge --direct`, no session: `dash-sim-vp` at `6b57dba61` into `alfonso-frontend-jjtl`, merge base `a02100adb`, 3 commits on the branch side.
**Files touched**: merge `6376f0126`: 14 files from the branch side (`docs/log-inbox/multi-tab.md`, `docs/prompts/claude_2026-12-02_0915_prompt_dash_sweep_sim_viewpoint.md`, `frontend/src/components/abstract/tabs/InstanceManagerTab.tsx`, `frontend/src/components/editor-v2/sim/DeriveViewpointDialog.tsx`, `frontend/src/components/editor-v2/sim/__tests__/DeriveViewpointDialog.test.ts`, `frontend/src/components/editor-v2/viewpoint/authoring/EdgeAuthoringPanel.tsx`, `frontend/src/components/editor-v2/viewpoint/authoring/FieldCompartmentListEditor.tsx`, `frontend/src/components/editor-v2/viewpoint/authoring/FormAuthoringBody.tsx`, and 6 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `6376f0126` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17323 tests in 670 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: Chat C-2026-12-01-1207: user strings only, verified by the lane grep (only the six kept no-value dashes and one empty-value glyph remain) and 5438 editor-v2 tests; all merge gates green.
**Notes**: Rollback tag `pre-dash-sim-vp` on `6849f0af4` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-02-0931/result.json`.
**Prompt document name**: 2026-12-02 09:31

## 2026-12-05 — merge: canvas-overlays-split into alfonso-frontend-jjtl (P-2026-12-05-0056)
**Prompt**: `claude_2026-12-05_0056_prompt_merge_canvas-overlays-split.md`: one `--no-ff` merge of `canvas-overlays-split` at `d8ffdc187` into `alfonso-frontend-jjtl`, merge base `9481b346d`, 6 commits on the branch side; first parent `e234433ab`, a docs-only commit another chat added during the session, accepted as trunk.
**Files touched**: merge `19458adf7`: 22 files from the branch side (the fix `200fbf19f`, `canvasSplitRail.test.ts`, the discovery, the probe, `docs/log-inbox/multi-tab.md`, the prompt of P-2026-12-02-0953, and more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. On `19458adf7`: typecheck exit 0, no error TS; typecheck:scripts exit 0; vitest 17561 tests in 686 files, the expected total, 3 red all on the tips (dataManagerPicker red on ff3cc2ae3; two dcnToEsm timeouts under load, 26/26 alone); hooks 990; build exit 0; check:agents, check:scripts, check:addonly PASS; check:docs 2/5, B, D, E in files byte-identical to e234433ab.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat C-2026-12-04-2354, unattended, 01:24 on 3001: app loads, the off-rail and off-palette rules are served, no console errors; the split behaviour verified per pixel by the branch probe (52/52) and RC-23 on its crops.
**Notes**: Zero conflicts at ff3cc2ae3 and again at e234433ab; no union resolution; probes on the staged tree 61c334967 each once, control R-HWF-15 absent. The reds and check:docs B, D, E were accepted by the chat as predating this merge. Lane board not restarted: no file under frontend/scripts/lane-board/ changed.
**Prompt document name**: 2026-12-05 00:56

## 2026-12-04 — discovery: Split Right on every tab kind, textual tabs included
**Prompt**: P-2026-12-04-1809, lane split-right-all-tabs (read-only): tab kinds an editor group hosts and whether Split Right is offered; text ownership per textual kind; a shared document layer (one ITextModel per document, ref-counted); non-splittable kinds; plan in slices
**Files touched**: `docs/discovery/discovery_2026-12-04_split_right_all_tabs.md`, `docs/discovery/harness/probe_2026-12-04_split_all_tab_ids.test.ts`, `docs/discovery/harness/probe_2026-12-04_split_all_monaco_models.test.ts`, this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. No product code; probes 6/6 and 3/3, each with a mutation bench that turns it red; check:docs exit 1 on the tip, not on this lane: B, two entries of docs/claude-code-log.md (:5, :15) without Corregge and Causa; D, 42 active entries over 40 (rotation is an exclusive lane). This entry passes B and C
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Split is gated only by makeModelTab and the DModel active-group predicate; id scheme and move veto are kind-agnostic (probe). No textual editor shares a Monaco model; @monaco-editor/react disposes a shared model on the first unmount unless keepCurrentModel (probe). Five slices, no critical-zone file, possible overlap with P-2026-12-02-0953 on DockManager.tsx. Five questions for Alfonso in the report. Continued after a context ceiling (session 183fb60c).
**Prompt document name**: 2026-12-04 18:09

## 2026-12-05 — discovery: Split Right on every tab kind, coordination with the overlay lane
**Prompt**: P-2026-12-04-1809 resumed unattended from C-2026-12-04-2354 (/lane auto) after a context ceiling: add to the report a section on P-2026-12-02-0953 (its `railPane` on `CanvasSplit`, `railPaneOf(rows)`, `refreshCanvasSplit`), restate the non-splittable list against Alfonso's preference with a reason per added kind, gates, commit, Status flip
**Files touched**: `docs/discovery/discovery_2026-12-04_split_right_all_tabs.md` (section 6 new, section 4 rewritten, brief, files read, question 6), this entry, Status line of `docs/prompts/claude_2026-12-04_1809_prompt_split_right_all_tabs_discovery.md`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. No product code. check:docs exit 1 on the tip, not on this lane: B on docs/claude-code-log.md:5 and :15 (Corregge, Causa absent), D 42 active entries over 40; this entry passes B and C
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: No slice touches the overlay lane's lines: it changes refreshCanvasSplit and canvasSplit.ts, this lane splitRightOf, the predicate, open and openTransformation in the same DockManager.tsx. S1 rebases on its merge and needs its railPane for a canvas beside a text tab. Read, not measured: the rail column covers a text tab in the last group (question 6). The previous entry's probes and report stand (7bc188d78).
**Prompt document name**: 2026-12-04 18:09

## 2026-12-05 — merge: split-right-all-tabs into alfonso-frontend-jjtl (P-2026-12-05-0137)
**Prompt**: `claude_2026-12-05_0137_prompt_merge_split-right-all-tabs.md`: one `--no-ff` merge of `split-right-all-tabs` at `035f453c6` into `alfonso-frontend-jjtl`, merge base `9481b346d`, 4 commits on the branch side; first parent `9ef689027`, a docs-only commit another chat added during the session (the led-dynamic-class Status flip), accepted as trunk.
**Files touched**: merge `0ef402b52`: 5 files from the branch side (the Split Right discovery, two harness probes under `docs/discovery/harness/`, this inbox, the prompt of P-2026-12-04-1809); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. On `0ef402b52`: typecheck exit 0, no error TS; typecheck:scripts exit 0; vitest 17574 tests in 687 files, the expected total (the branch adds no test the include globs reach), 2 red both on the tip (dataManagerPicker; one dcnToEsm timeout under load, 26/26 alone); hooks 990; build exit 0; check:agents, check:scripts, check:addonly PASS; check:docs 2/5, B, D, E in files byte-identical to 9ef689027.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile — docs-only merge, no product code; GO from chat C-2026-12-04-2354, unattended.
**Notes**: One conflict, this inbox, resolved by union: the trunk's file whole, a blank line, the branch's two entries verbatim (byte-checked). Probes on the staged tree 01e89ecbb each once, control R-HWF-15 absent. The reds and check:docs B, D, E were accepted by the chat as predating this merge. Lane board not restarted: no file under frontend/scripts/lane-board/ changed. 3001 up, not restarted.
**Prompt document name**: 2026-12-05 01:37

## 2026-12-10 — feat: language chip and navigator, S3 (P-2026-12-10-1730)
**Prompt**: `claude_2026-12-10_1730_prompt_language_navigator_ui.md`, Phase 2 on GO (chat C-2026-12-10-1315, Q1..Q6 as recommended): language chip on the model and metamodel canvas, the M1 Text tab and the EBNF tab (now on EditorBar); `jjodel:language-navigate` sender and listener; metamodel-level text tab `txt_<metamodelId>` for Syntax and Semantics with no model.
**Files touched**: `3ac9b9755`: EbnfTab.scss, EbnfTab.tsx, TextualTab.tsx, openTextualTab.tsx (codegen/textual/ui); languageNavigate.ts and its test (components/abstract/tabs); LanguageChip.tsx, LanguageChip.scss, EditorBar.scss, Toolbar.tsx (components/editor-v2); events/registry.ts; pages/components/Navbar.tsx. Report `c5ad95e43`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown — gates green and smoke ALL GREEN, but the EBNF bar's visible change waits for Alfonso's visual check (Q6).
**Out-of-scope changes**: no — 12 files, above five, all listed in §5 of the report and approved with the GO.
**Layer Impact Report**: not-required
**Smoke visivo**: passato — four hosts and a New EBNF language, plain, Alt-click and Alt+Enter routing, 0 page errors; crops in `~/.jjodel-lanes/P-2026-12-10-1730/shots/` (`ebnf_bar_old_new.png` side by side).
**Notes**: EBNF bar on EditorBar: height 32→40, left padding 8→20, border slate-300→200, Apply 8→12 from the right; gap 8px kept on the scroller. Deviation from report §4.4: the route is computed in openTextualTab.tsx, not Navbar. A primary EBNF left empty reads «primary», not «Derive EBNF». R3: two dirty Semantics editors of one metamodel both register; project Save flushes both, the later wins (read, not measured). Mutation bench 13/14, survivor equivalent.
**Prompt document name**: 2026-12-10 17:30

## 2026-12-10 — ticket: dataManagerPicker test red on the tip since 34cfb9217
**Ticket**: `editor-v2/__tests__/dataManagerPicker.test.ts` «the selected state is drawn with the ratified tokens» expects `box-shadow: inset 3px 0 0 var(--color-selection-bar);` in `EditorV2.scss`; `34cfb9217` (2026-12-04, «remove left accent bar from selected viewpoint menu item») removed it and left the test. Both files identical to HEAD of `language-navigator-ui`, so the red is the trunk's. Also: under machine load 10 textual tests time out at 15 s and pass with `--testTimeout=90000`.
**Priority**: medium
**Found in**: P-2026-12-10-1730
