# Discovery: syntax popover polish and long dashes in editor-v2 user strings

- Prompt-ID: P-2026-12-01-2223
- Prompt: `docs/prompts/claude_2026-12-01_2223_prompt_as_popover_polish.md`
- Session: `b82d5829-9d37-48d4-ac43-2f9cb5e980cf`
- Tree: `/Users/alfonso/jjodel-w-aspolish`, branch `as-polish`, HEAD `7d769ce2c`
- Executor model: Opus 5.5 (`claude-opus-5-5`)

This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream rereads the real files.

## Goal

Locate (1) where the syntax popover draws its section headings and whether a count of the options exists there, (2) why «Show members» is cut to «Sho…», (3) every user-visible string under `frontend/src/components/editor-v2/` that carries a long dash (U+2014), with path and line, and whether any is persisted or matched by another front's product code. Then check the size of the change against the hard stop of the prompt (more than twelve source files, tests and probes excluded).

## Hypotheses under test

1. **The heading rule can live in the popover builder with no new prop.** Holds (read). `syntaxChipChoices` (`canvasViewChoices.ts:269-273`) is the popover's own list and already holds the count it needs: `const n = NOTATION_OPTIONS.length;`. The Toolbar renders `entry.section` as is (`Toolbar.tsx:1361-1363`). View › Syntax renders `syntaxChoices`, not `syntaxChipChoices`, so a rule there leaves the menu unchanged.
2. **«Show members» is cut by the description column, not by the popover width.** Holds (read). The description cannot shrink: `CanvasViewControls.scss:92-97`, `.toolbar-viewpoint-menu__desc { flex: none; ... white-space: nowrap; }`, while the label is the only shrinking item, `EditorV2.scss:768-774`, `flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`. The popover caps at `max-width: 260px` (`EditorV2.scss:729`). The desc of the row is `'Attributes, operations and literals'` (`canvasViewChoices.ts:258`). Not yet measured in a browser in this phase.
3. **The long dashes in editor-v2 user strings fit in twelve source files.** Falsified (measured on HEAD `7d769ce2c`). They sit in 18 source files; with the two files of items 1 and 2 the change touches 20. List below.
4. **No changed string is persisted or matched by another front's product code.** Holds (measured). Every candidate literal was searched with `command grep -rlF` over `frontend/src`, `frontend/scripts` and `docs/spec`; the only matches outside the defining file are tests of the same file, or unrelated text (details under Findings).

## Files read

- `frontend/src/components/editor-v2/canvasViewChoices.ts` lines 125-294
- `frontend/src/components/editor-v2/Toolbar.tsx` lines 510-709, 1335-1394
- `frontend/src/components/editor-v2/EditorV2.scss` lines 721-815
- `frontend/src/components/editor-v2/CanvasViewControls.scss` lines 70-110
- `frontend/src/components/editor-v2/sim/simBoard.ts` lines 522-558
- `frontend/src/components/editor-v2/nodes/DisplayAnnotations.tsx` lines 255-266
- `frontend/src/components/editor-v2/problems/ValidationResultsModal.tsx` lines 158-163
- `docs/claude-code-log.md`, the two tickets of P-2026-12-01-1225

## Findings

### F1. The popover component and its headings

- `canvasViewChoices.ts:224`: `section: i === 0 ? ABSTRACT_SYNTAX_SECTION : undefined,`, the heading on the first notation; `NOTATION_OPTIONS` has one entry (`canvasViewChoices.ts:26`, `{ id: 'uml', name: 'Abstract syntax', ... }`).
- `canvasViewChoices.ts:236`: `section: i === firstViewpoint ? VIEWPOINTS_SECTION : undefined,`, the «Viewpoints» heading, followed by the tab entries after a `sep` (`canvasViewChoices.ts:237`).
- `canvasViewChoices.ts:272`: `return [...syntax.slice(0, n), { ...showMembersChoice(view), sep: true }, ...syntax.slice(n)];`. In the popover a section therefore runs from its heading to the next entry that carries a `section` or a `sep`: the notation section is one option long (Show members follows after a hairline), the viewpoint section is as long as the viewpoints.
- `Toolbar.tsx:1361-1363`: `{entry.section && ( <div className="toolbar-viewpoint-menu__section" role="presentation">{entry.section}</div> )}`.

Proposed rule (not applied): in `syntaxChipChoices`, drop `section` from an entry whose section spans exactly one option, counted up to the next `section` or `sep`. It also drops «Viewpoints» on a model with a single viewpoint, as item 1 asks of any section.

### F2. The «Show members» row

See hypothesis 2. Proposed fix (not applied): let the description yield first and wrap, e.g. `.toolbar-viewpoint-menu__desc { flex: 0 1000 auto; white-space: normal; }`, leaving the label's ellipsis for long viewpoint names. To be measured on the popover crop.

### F3. Long dashes in user-visible strings under `components/editor-v2/`

Search: `command grep -rn "—"` over `*.ts`, `*.tsx`, tests excluded, minus lines that open with a comment marker: 99 lines (exit 0; positive control: `components/ColorSchemeSelector.tsx:217`, known from the ticket, is among them). Read by hand; comment interiors, a lone `'—'` empty-value glyph and code are excluded. What remains, with the verbatim fragment:

| # | file:line | fragment |
|---|-----------|----------|
| 1 | `components/ColorSchemeSelector.tsx:217` | `'The active viewpoint defines the colors — switch to Abstract syntax to change them'` |
| 2 | `EditorV2.tsx:3806` | `'Create row view — no viewpoint available'` |
| 3 | `EditorV2.tsx:4084` | `'Create View — no viewpoint available'` |
| 4 | `EditorV2.tsx:4219` | `'Create edge view — no viewpoint available'` |
| 5 | `nodes/RendererInspector.tsx:196` | `<span className="inode-inspector__won-tag"> — winning rule</span>` |
| 6 | `nodes/RendererInspector.tsx:227` | `> — winning rule</span>` |
| 7 | `nodes/RendererInspector.tsx:228` | `> — not evaluated</span>` |
| 8 | `nodes/RowValue.tsx:225` | `title="Required by cardinality — no value"` |
| 9 | `nodes/ObjectNode.tsx:1359` | `` `${row.name} — Alt+click the value: why this renderer` `` |
| 10 | `nodes/DisplayAnnotations.tsx:263` | `Instances may resolve differently by value — inspect a row on the canvas for the full ladder.` |
| 11 | `problems/ValidationResultsModal.tsx:161` | `Validation — {result.modelName}` |
| 12 | `sim/DeriveViewpointDialog.tsx:91` | `` `Derive viewpoint — ${metamodelName}` `` |
| 13 | `sim/simBoard.ts:530` | `'— (a silkscreen; not exported)'` |
| 14 | `sim/simBoard.ts:534` | `'— (sounds on the rising edge; not exported)'` |
| 15 | `sim/simBoard.ts:541` | `'— (reads the trace; not exported)'` |
| 16 | `sim/simBoard.ts:554` | `'— (reads the trace; not exported)'` |
| 17 | `sim/simBoard.ts:555` | `'— (the configuration)'` |
| 18 | `sim/DeriveViewpointDialog.tsx:84` | `` `— (${roleLabel(...)}, inherited)` `` |
| 19 | `viewpoint/authoring/LabelListEditor.tsx:63` | `emptyHint="No labels — the node renders without text."` |
| 20 | `viewpoint/authoring/RowAuthoringPanel.tsx:423` | `emptyHint="No segments — a row must render at least one segment."` |
| 21 | `viewpoint/authoring/RowAuthoringPanel.tsx:424` | `` `Segment #${i + 1} — ${seg.from}` `` |
| 22 | `viewpoint/authoring/EdgeAuthoringPanel.tsx:1067` | `` `Segment #${i + 1} — ${seg.from}` `` |
| 23 | `viewpoint/authoring/FieldCompartmentListEditor.tsx:312` | `` `Segment #${si + 1} — ${seg.kind}` `` |
| 24 | `viewpoint/authoring/SymbolCatalogPicker.tsx:168` | `` title={`${p.label} — ${p.notation}`} `` |
| 25 | `viewpoint/authoring/StructureGroups.tsx:387` | `{'Not shown — '}` |
| 26 | `viewpoint/authoring/FormAuthoringBody.tsx:594` | `{') — overridden by this view · '}` |
| 27 | `viewpoint/authoring/VertexAuthoringPanel.tsx:763` | `'Rounds every vertex of the shape — rectangles, diamonds, hexagons, parallelograms alike. 0 keeps sharp corners.'` |
| 28 | `viewpoint/ir/irValidate.ts:472` | `` `[ir] unknown predicate operator "${unknownOp}" in view ${viewId} — must be one of ...` `` |
| 29 | `viewpoint/ir/irValidate.ts:612` | `` `..., or absent for the Manhattan default — read ${JSON.stringify(routing)}` `` |
| 30 | `viewpoint/ir/irValidate.ts:686` | `` `... '${CONTAINER_ENDPOINT}' endpoint — an endpoint cannot read the whole array ...` `` |

Rows 13-18 open with the empty-value glyph `—` followed by a parenthetical: the dash there stands for «no value», the case the ticket of P-2026-12-01-1225 excluded for a lone `'—'`. Whether they count is question 2.

Files, 18: `ColorSchemeSelector.tsx`, `EditorV2.tsx`, `RendererInspector.tsx`, `RowValue.tsx`, `ObjectNode.tsx`, `DisplayAnnotations.tsx`, `ValidationResultsModal.tsx`, `DeriveViewpointDialog.tsx`, `simBoard.ts`, `LabelListEditor.tsx`, `RowAuthoringPanel.tsx`, `EdgeAuthoringPanel.tsx`, `FieldCompartmentListEditor.tsx`, `SymbolCatalogPicker.tsx`, `StructureGroups.tsx`, `FormAuthoringBody.tsx`, `VertexAuthoringPanel.tsx`, `irValidate.ts`. Without rows 13-18, `simBoard.ts` drops out and `DeriveViewpointDialog.tsx` stays for row 12: 17 files. Items 1 and 2 add `canvasViewChoices.ts` and `CanvasViewControls.scss`.

Tests that compare the literals (measured by `command grep -rlF`): `sim/__tests__/DeriveViewpointDialog.test.ts` (row 12), `sim/__tests__/simBoard.test.ts` (rows 13-17), `viewpoint/ir/__tests__/irValidate.test.ts` (rows 28, 29), `viewpoint/ir/__tests__/irMarked.test.ts` and `viewpoint/authoring/__tests__/formAuthoring.test.ts` (row 28), possibly `viewpoint/authoring/__tests__/symbolCatalogPopover.test.ts` (row 24, matched on `p.notation`, not read).

### F4. Persisted or matched elsewhere

- `Required by cardinality — no value` also stands in `components/abstract/tabs/InstanceManagerTab.tsx:184`, its own copy, not a match: it does not read the editor-v2 one, and it is outside the scope.
- `jjform/create.ts:370`, `` `Required by cardinality ${multiplicity(a)}` ``: a different string.
- `EdgeAuthoringPanel.tsx:74`, `ENDPOINT_ARRAY_ERROR = "An endpoint cannot read the whole array (.values): ..."`: its own sentence, it does not match the irValidate message.
- `not exported)` in `scripts/probe/dcn-*-fixture.ts:619/670`: a comment about `VIS`, unrelated.
- `not evaluated` / `winning rule` elsewhere: comments or unrelated strings (`valueRenderer.ts:401`, `previewInstances.ts:68`, `rendererInspector.scss:172`).
- No row is written to the store or to a saved project: they are labels, titles, hints and validation messages built at render.

## Dependencies and risks

- Hard stop of the prompt: 20 source files (19 if rows 13-18 stay as glyphs) against a cap of twelve. Split by directory: this lane would keep 9 (the seven files outside `sim/` and `viewpoint/`, plus `canvasViewChoices.ts` and `CanvasViewControls.scss`), a second lane 11 (`sim/` 2, `viewpoint/` 9).
- The irValidate messages are also matched by three test files; their wording carries no meaning to code.

## Open questions

1. Split the dash sweep into a second lane (`sim/` and `viewpoint/`, 11 files; this lane keeps 9), or lift the cap for this lane?
2. Do rows 13-18, the empty-value glyph followed by a parenthetical note, count as long dashes to replace?
