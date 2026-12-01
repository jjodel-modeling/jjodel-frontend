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
