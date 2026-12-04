# log-inbox — lane «multi-tab»

Entries written by the multi-tab lanes (P9, parallel lanes). Whoever closes the batch moves them
into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and empties this file. The
active log is not touched by this lane.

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
