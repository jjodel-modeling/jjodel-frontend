# Prompt for Claude Code: JjSem fragment form, slice S8b-2, the card applies a patch: select, delete, undo

Prompt-ID: P-2026-12-12-2052
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-2014 (slice S8b-1, merged)
Request: Alfonso, 2026-12-12 19:53 (his words kept locally by lane-run)

## COSA

Second slice of Phase 2 of S8b (report `docs/discovery/discovery_2026-12-12_jjsem_fragment_editing_ui.md`, section 6, row S8b-2; decisions R-OPS-39 and R-OPS-41). It is the first slice a user sees: the Fragments view gets its edit bar, a selection, one operation (delete) and undo. The other operations come in the next two slices and plug into what this one builds.

1. **The apply path** (report section 2). `SemanticsEditor` in `TextualTab.tsx` gets one function that takes the replacements of an `opsemPatch` operation, checks them with `opsemPatchApply`, and applies them to the hidden Monaco editor as exactly one undo step: `pushUndoStop`, `executeEdits` with a source name of its own, `pushUndoStop`, as the Text editor of the same file already does. The operation is computed on `editor.getValue()` and its fresh parse, never on the text the card last drew. The wrapper's `onChange` runs as for typing (draft, unsaved state).
2. **Lint at once** after a card patch (report section 5, question Q7): the 300 ms debounce stays for typing; a patch from the card settles the text and lints in the same turn, so the card draws the new text on the next render.
3. **The edit bar** (report sections 4.1 and 4.2): a row of fixed height between the head row of the view and the cards, present whenever the Fragments view is shown and in every state of the text. Idle: `Select an arc, a node or a slot to edit it`. With a selection: the text of the selected item quoted, and the actions that apply to it; in this slice the only action is **Delete**. On the right, always: **Undo** and **Redo**, calling the editor's own undo and redo through `editor.trigger`. Bootstrap Icons with text labels; titles say what the button does; the title of Undo says that Cmd+Z here undoes the project, not the semantics (report section 7.1).
4. **Selection** (report section 4.2): a click on an arc (its hit path or its label), a node or the pill of a test of a written card selects it; a second click on it, a click on the empty area, or Escape clears. Selectable groups get `tabIndex`, a `role` and an `aria-label`; Enter or Space selects. The selected thing is shown on the card (selection style by class, colours from the tokens in use), its rule line lit as hover does, and the editor's selection is set on the item's span so that switching to Text shows it selected. Derived cards and cards not read: nothing is selectable and the edit bar says why (`Written as rules: edit them in Text`, or the card's reason). After a patch the selection follows `opsemFragSelectionAfter` of slice S8b-1, and the selected thing is brought into view with `scrollIntoView` with `nearest` on both axes.
5. **Delete**: the Delete button, or the Delete or Backspace key with a selection and the focus not in a text box, deletes the selected arc (or the whole test for a pill) through `opsemPatchDelete`; a refusal (a branch) shows its reason in the edit bar and changes nothing.
6. **The per-card error gate, switched on** (report section 5, question Q5; slice S8b-1 built it as `opsemFragmentsGated` and `opsemFragErrorGate`, and the view still calls `opsemFragmentsOf`: switch it): an error located inside a written fragment makes only that card read-only, with the error in one line in the error colour and a wording that differs from `Not drawn yet`; a syntax error or an error outside every fragment keeps today's message for the view. The edit bar, with Undo, is drawn in every one of these states. One exception, found by slice S8b-1: a fragment under construction is always in error, because every control slot must be wired (`fragment-unwired`, R-OPS-27) and a fragment just added has none. A card whose only errors are `fragment-unwired` stays editable: it draws the items it has and the slots they mention, shows the error line, and takes gestures, so that a fragment can be built on the card step by step. R-OPS-27 is not changed: the text is still in error until every slot is wired.
7. **While a run lives** the cards draw the stored text (R-OPS-16, ratified, not changed here) and take no gesture: the edit bar says that a run is live and that edits wait for it to stop. Undo and Redo stay.
8. **Reveal**: a click on a problem of the Problems list while a graph view is shown switches the view to Text first, so the located text is visible (report section 5).

Out of this slice: every other operation (picks, menus, text boxes), Cmd+Z reaching the editor through `Navbar.tsx` (parked for Alfonso), the Fragments view drawing the draft during a run (parked for Alfonso).

## DOVE

- `frontend/src/codegen/textual/ui/TextualTab.tsx` (only `SemanticsEditor` and what it passes to the view)
- `frontend/src/codegen/textual/ui/opsemMonaco.ts` (pure: replacements with offsets to Monaco edit operations with ranges, through a model's `getPositionAt`)
- `frontend/src/codegen/textual/__tests__/semanticsLint.test.ts` (that mapping, on a fake model)
- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`
- `frontend/src/codegen/textual/ui/OpsemGraphView.scss`
- `frontend/src/codegen/textual/ui/opsemFragLayout.ts` and `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts` (the state of the edit bar as a pure reducer, see COME; the gate switched on)

Seven files. More than two beyond this list: stop and ask. Critical zone: none of these is in `CLAUDE.md` section 3.1; `TextualTab.tsx` is large and shared, so touch `SemanticsEditor` only and say every line range you changed. Check every path on the tree before using it.

## COME

Read first: `CLAUDE.md` (design tokens, SCSS rules, no layout shift), the last entries of `docs/claude-code-log.md` (how P-2026-12-12-1816 and P-2026-12-12-1410 probed these views), the report whole, the exports slice S8b-1 added to `opsemFragLayout.ts` (`opsemFragAddress`, `opsemFragTargetOf`, `opsemFragCandidates`, `opsemFragSelectable`, `opsemFragSelectionAfter`, `opsemFragErrorGate`, `opsemFragmentsGated`) and to `opsemPatch.ts`, `SemanticsEditor` in `TextualTab.tsx` and the recipe of the Text editor the report cites, the Fragments part of `OpsemGraphView.tsx` and its `.scss`.

- **A pure reducer for the edit bar.** The state of the bar (idle; selected, with what; refusal shown; read-only with its reason) and its transitions on click, Escape, Delete, a patch applied, a new parse, lives in a pure function of `opsemFragLayout.ts`, tested without a DOM. The component holds that state and renders it. The next slices add the pending pick and the box to the same reducer: leave room, do not build them.
- **No layout shift**: the edit bar has its height in every state; a button that does not apply is not rendered and the row does not change height; the cards do not move when a selection appears.
- **SCSS.** New class names under the existing block (`opsem-graph__...` or the block the Fragments view uses for its head row); grep `frontend/src` for each before adding it. Do not rename or restyle existing classes. Colours from the tokens in use in the file; the selection style is the accent, as the report says.
- **Identity in the DOM**: arcs and labels already carry `data-edge`; nodes get a `data-node` with their key. No other attribute changes.
- **The Model view is not touched**: no selection, no edit bar there.
- Nothing is persisted beyond the semantics text, which the user stores with Save as today.

Tests:

- `semanticsLint.test.ts`: the mapping of one replacement, of two in one call (the raise with its head), of an insertion (empty range), of a replacement that spans lines, on a fake model with LF and with CRLF text.
- `opsemFragLayout.test.ts`: the reducer: select, clear by second click, by Escape, by a click on the empty area; Delete with a selection asks for the delete of its address, without one does nothing, in a box does nothing; a refusal is shown and cleared by the next action; after a patch the selection is the one `opsemFragSelectionAfter` gives; a read-only card selects nothing; a live run makes the bar read-only with its reason. The gate switched on: the three texts of the S8b-1 gate tests now give, through the function the view calls, one card in error and the others drawn, or the whole view blank; a fragment whose only errors are `fragment-unwired` (an inline text: the `While` of `tiny2.frag.opsem` without its wiring item) is editable, draws its remaining items and carries the error line; the same fragment with one more error of another code is read-only.
- Every existing test of opsem and ui passes.

Three mutations, each applied, seen red on a named test, and reverted: the mapping giving a replacement the start position for both ends; Delete acting while the focus is in a text box; an error inside a fragment blanking the whole view again. Report the test that caught each.

Probe in the app, after the code is committed, by DOM measures, at the two column widths the earlier probes used, on the tiny2 project with `tiny2.frag.opsem` in its Semantics and the Fragments view shown:

- the edit bar exists, with the idle text and the Undo and Redo buttons; its height is the same idle, with a selection, and with a refusal shown;
- a click on a solid arc of the `While` card gives it the selection class and puts its text in the edit bar; the bounding boxes of all cards are equal before and after the click;
- Delete: the count of `[data-edge]` elements of that card drops by the edges of the item, the tab shows its unsaved state, and the Text view holds the text without that item;
- one click on Undo: the count is back and the text of the Text view equals the original byte for byte; one more Undo does not change it further than the edits made before the probe (say what it does);
- Cmd+Z with the focus on a card after a delete: say what happens to the semantics text (the report predicts it is not restored); do not change that behaviour;
- a retarget made by typing in the Text view to a slot that does not exist (`w.bdy`), then back to Fragments: the `While` card is in error with its message, the other cards are drawn, the edit bar and Undo are there;
- a syntax error typed in Text: today's message for the view, and the edit bar with Undo still there;
- with the wiring item of `While` deleted on the card (select the dashed arc of `final(w.body)`, Delete): the card shows the unwired error line and still selects; Undo restores it;
- with a run of gcd2 started: the edit bar says a run is live and a click selects nothing.

Crops for Alfonso under `docs/discovery/crops/`, named `jjsem_card_edit_<what>.png`: the view idle, an arc selected, the card after the delete, the card in error. One attempt per crop. Nobody in this loop can look at images: the measures are the acceptance, the crops are for Alfonso, and the look of the selection and of the bar is his to judge. If the probe cannot be set up in two attempts, note it, say exactly what was not measured, and go on.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui src/codegen/textual/__tests__/semanticsLint.test.ts`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. No decision rows unless you take a decision that the rows up to R-OPS-41 and this prompt do not cover; then one provisional row with the next free R-OPS number (check with grep), header `(2026-12-12, provisional, unattended, evidence: measured, verified: probe, reversible: trunk).` (`verified:` accepts only `agent`, `none`, `probe`). Do not amend ratified rows (R-OPS-16, R-OPS-30, R-OPS-36, R-OPS-38, R-OPS-39, R-OPS-40).

Commits, one per step, `git add` of the specific files only, never `git add .`: the mapping with its tests; the reducer and the gate with their tests; the apply path, lint at once and reveal in `TextualTab.tsx`; the edit bar, selection and delete in the view with the SCSS; crops and log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. Commit the code before the probe; if the context is past half then, write the log entry and the Status flip before the mutations and the crops.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-2052 . session <id>]`. Then: the line ranges changed in `TextualTab.tsx`, the new class names and exports, the probe table (expected, found), what Cmd+Z did, the crops written, test counts (before, after), the three mutations with the test that caught each, files outside the list and why, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_editing_ui.md` (sections 1, 2, 4.1, 4.2, 4.3, 5, 6, 7)
- `docs/decisions.md` rows R-OPS-16, R-OPS-24, R-OPS-27, R-OPS-29, R-OPS-31, R-OPS-39, R-OPS-41
- `docs/prompts/claude_2026-12-12_2014_prompt_jjsem_fragment_edit_1.md` (slice S8b-1), `claude_2026-12-12_1816_prompt_jjsem_fragment_exit_points.md` (slice S5c, the probe of the Fragments view)
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/`
- Next slice, not in this lane: S8b-3, picks and menus
