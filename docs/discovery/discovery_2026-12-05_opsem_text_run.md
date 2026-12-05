# Discovery 2026-12-05 — an OL run on the text and on the canvas (lane L5)

Prompt: P-2026-12-05-0522 · Chat: C-2026-12-05-0140 · Branch: `sim-opsem-text` · Phase 1 (read-only), Phase 2 in cascade.
Builds on `docs/discovery/discovery_2026-12-05_opsem_simulator.md` §3.4, §3.6 item 6, §4 L5 and on lane L2
(`docs/discovery/discovery_2026-12-05_opsem_panel.md`).

## 0. Branch state

The worktree was cut from `sim-opsem-panel` (L2) before the Semantics mode (P-2026-12-05-0343, `Depends:`) reached it.
`TextualTab.tsx` is touched by both lanes (simulator report R6), so the trunk's merge of it, `ae79599ec`, was merged
into this branch first (`fbe730a7d`, no conflict). Line numbers below are after that merge.

## 1. Decorations and subscriptions of the Text tab today

- One editor per tab, mounted in `TextualTab.tsx:2212` with `TEXT_EDITOR_OPTIONS` (`:1105-1112`): `glyphMargin: false`,
  folding on, `lineDecorationsWidth: 14`. The glyph margin is off on purpose (comment `:1099-1103`), so the arrow of the
  current statement goes in the line decorations lane (`linesDecorationsClassName`), not in a glyph margin.
- Carried spans: `carriedSpans()` `:1500`, `ObjectSpan { id, start, end }` (`printer.ts`), ids are the model's D ids.
- Collections: the span table by `deltaDecorations` (`setDecorations` `:1349-1367`, which repaints the canvas
  selection after every span change), and the canvas selection by its own collection, created on mount
  (`canvasHighlightRef` `:1345`, `:2003`), painted by `paintCanvasSelection(reveal)` `:1377-1402` with
  `revealRangeInCenterIfOutsideViewport` `:1401`.
- Store subscriptions: `useSelector(idlookup)` `:1251`, the problems registry `:1462`, window events `:1877`, `:1887`.
  No sim subscription. `TextualTab.tsx` already imports `simBridge` (`:31`), so the sim modules are reachable from it.

## 2. The shown configuration

`simRunState.ts:199` `function shown(modelId, run): SimRun` (the viewed step's cached record, else the live run) and
`:204` `shownBefore` (σ before it) are module-private. Every canvas reader goes through them (`isSimActive :222`,
`getSimNodeState :263`, `getSimDcnNode :296`, `getSimPresentation :311`). `simSetView` (slider) and `simStepBack`
bump the `'mark'` version, read by `useSimVersion` `:565`. L2 did not export a shown reader.

## 3. The OL run data

`simOlRuns.ts:25-33` `OlRunText { nucleus, trace, classOf, initial }`, by net (`olRunOf :43`). `OpsemTrace`
(`opsemCompile.ts:94-103`): `positions` pc literal → M1 id (`done` → null), `vars` OL attribute → `{ id, state }`
(the M1 id is the `var` declaration's object), `object.name` the OL object whose σ holds `pc` and the variables.
`olWatchRows :132` already computes value and `changed` per variable from (state, prev).

## 4. The DCN canvas card reader

`simRunState.ts:272-302`: `dcnNodeOf(record, objectId)` cached per shown record in a `WeakMap`, `getSimDcnNode`
loops the runs on `shown(...)`. Its one consumer is `SimNodeRunState.tsx:117` (the overlay ObjectNode mounts per node,
`ObjectNode.tsx:1003, 1242, 1442`), styles in `simNodeRunState.scss`. An OL run marks nothing in `isSimActive`: its σ
is keyed by the OL object name, not by M1 ids, so no node is lit today.

## 5. Placement

`openTextualTab.tsx:162` `textualPlacement` gives `open-beside` only when the model's own canvas is the shown tab of
its panel; `dockBeside` (`canvasSelection.ts:77-98`) then puts a `models`-group tab into the **active group** as a
tab (R-MT-30 Q12: Split Right is the only way to make a group), pinned by `openTextualTab.test.ts` «docks the new tab
in the active editor group». `openSemantics` (`:135-152`) calls `openTextualTab`; «Edit semantics…» is pressed with
the metamodel's canvas shown, so the Text tab lands as one more tab of that group (the third tab of the note in the
0343 log entry). Split Right itself: `DockManager.splitRightOf` (`DockManager.tsx:367-382`) is
`withSplitRight(() => dock.dockMove(tab, group, 'right'))` (`dockGroups.ts:89`).

## 6. Design (Phase 2)

- `simRunState.ts`: export `getSimShown(modelId) → { record, before } | null`; `getSimOlText(modelId)` (current
  position id and the variable values, cached per shown record); `isSimOlCurrent(objectId)`, the twin of
  `getSimDcnNode`.
- `simOlRuns.ts`: pure `olTextMarks(text, state, prev) → { current: id | null, values: { id, attr, value, changed }[] }`.
- `TextualTab.tsx`: pure exported `simRunMarks(spans, marks)` → the current line (start offset of the position's span,
  one whole line, not the whole body of a `while`) and per variable the end of its declaration span with the label
  `= 12`; a third decoration collection painted on `useSimVersion` and after every span change; reveal only when the
  current statement changed and is outside the viewport; the editor read-only while the model has an OL run.
- `TextualTab.scss`: `textual-tab__sim-current` (line background), `textual-tab__sim-current-glyph` (CSS triangle in
  the decorations lane, no glyph character), `textual-tab__sim-value` and `--changed`; existing `--color-sim-*` tokens.
- `SimNodeRunState.tsx` + `simNodeRunState.scss`: a solid ring `sim-node-run__ol-current` on the node of the current
  statement (the DCN card's consumer; ObjectNode and `isSimActive` untouched).
- `openTextualTab.tsx`: pure `besideGroupAction(groups, anchorGroup, tabId)` and `openTextualTabBeside(modelId)`: the
  anchor is the group of the model's canvas, else the active group; the Text tab goes into the group right of it when
  there is one, else a Split Right; already in another group, brought forward. Used by `openSemantics` and at Reset.
- `SimulationPanel.tsx` (outside DOVE): after an OL run starts, the Text tab opened beside through a lazy import of
  `openTextualTab` (R-GEN-2), under `CODEGEN_BUILD` as `loadOlDeps`.

## 7. Files (Phase 2) — more than 5, listed per rule 19

1. `codegen/textual/ui/TextualTab.tsx` — sim subscription, collection, read-only, `simRunMarks`.
2. `codegen/textual/ui/TextualTab.scss` — four classes.
3. `codegen/textual/ui/openTextualTab.tsx` — `besideGroupAction`, `openTextualTabBeside`, `openSemantics` on it.
4. `components/editor-v2/sim/simRunState.ts` — three readers.
5. `components/editor-v2/sim/simOlRuns.ts` — `olTextMarks`.
6. `components/editor-v2/sim/SimNodeRunState.tsx`, `simNodeRunState.scss` — the canvas ring.
7. `components/editor-v2/sim/SimulationPanel.tsx` — open beside at an OL Reset (scope expansion).
8. Tests: `sim/__tests__/simOlRun.test.ts`, `codegen/textual/__tests__/simRunText.test.ts` (new),
   `codegen/textual/__tests__/openTextualTab.test.ts`, `semanticsWrite.test.ts` if `openSemantics` pins the old path.

## 8. Risks

- R1. `TextualTab.tsx` is hot (2813 lines): additive hooks and one collection; nothing of the edit pipeline changes.
- R2. Read-only during a run blocks typing while a run lives; an edit would end it anyway (R-SIM-13). Stop restores.
- R3. A Split Right from code goes through the `dockMoveAllowed` veto only inside `withSplitRight`; outside it rc-dock
  refuses the `right` move, so the helper must wrap it.
- R4. A statement's span covers its body (`while`): painted on its first line only, else the whole program is lit.
- R5. Statement nodes may be nested or hidden on the gcd canvas: the ring is painted where a node exists; measured by
  the probe.

## 9. Questions

1. Which lines does the current statement light? Recommended: the first line of its span only, plus the arrow.
2. Should Reset of an OL run open the Text tab? Recommended: yes, beside the canvas, when it is not shown already.
3. Read-only during a run? Recommended: yes, `readOnly` while the model has an OL run, as the prompt says.
4. Canvas highlight form? Recommended: a solid ring in the sim cyan on the overlay, twin of the DCN card, not a change
   of `isSimActive` (its IR `isMarked` contract stays token-based).
