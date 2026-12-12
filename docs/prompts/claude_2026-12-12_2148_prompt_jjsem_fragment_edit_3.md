# Prompt for Claude Code: JjSem fragment form, slice S8b-3, picks and menus on the card

Prompt-ID: P-2026-12-12-2148
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-2052 (slice S8b-2, merged)
Request: Alfonso, 2026-12-12 19:53 (his words kept locally by lane-run)

## COSA

Third slice of Phase 2 of S8b (report `docs/discovery/discovery_2026-12-12_jjsem_fragment_editing_ui.md`, section 4.3 rows 1, 2, 3, 9, 10, 11 and section 4.4, section 6 row S8b-3; decisions R-OPS-39 and R-OPS-41). Slice S8b-2 gave the Fragments view its edit bar, the selection, Delete and Undo, with the state of the bar in the pure reducer `opsemEditReduce` of `opsemFragLayout.ts` and the apply path in `SemanticsEditor`. This slice adds the operations that need a target or a choice from a list, all through that reducer and that apply path:

1. **The pick of a target.** A pending state of the reducer: the nodes of the card that can be a target get a candidate class, the others are dimmed, the edit bar reads `Pick the target of <what>` and lists the candidates as buttons (the keyboard path), then the control slots of the class the card does not draw, from `opsemFragCandidates`. A click on a candidate node or on its button confirms; Escape, or a click that is not on a candidate, cancels the pick and keeps the selection. The `Computed` target is a text box and belongs to the next slice: do not offer it yet.
2. **The operations with a pick**, each one patch and one undo step:
   - **Add step**, on the position (`self`): `opsemPatchAddStep`, no guard, no effects.
   - **Wire final**, on a slot: `opsemPatchAddWiring`.
   - **Retarget**, on an arc (a step, an `initial` arc, a branch, a wiring, a catch): `opsemPatchRetarget`; the arc is drawn dashed while the pick is pending.
   - **Start at**, on the initial dot of a fragment that has no `initial` item (a frame just added, or a position class entered elsewhere): `opsemPatchAddInitial`.
3. **The operations with a menu**, a list under their edit-bar button, arrow keys and Enter, Escape closes:
   - **Catch**, on a slot: the menu of the exits some fragment raises (R-OPS-39), then the pick of its target: `opsemPatchAddCatch`. With no raised exit the button is disabled and its title says why.
   - **Raise**, on a step or a branch: the menu of the exits already raised: `opsemPatchRaise`. Naming a new exit is a text box and belongs to the next slice; with no raised exit the button is disabled and its title says that a new exit can be named in the text for now.
   - **Add fragment**, on the edit bar, with no selection: the menu of the concrete control classes and frames that have neither a fragment nor hand-written rules (R-OPS-40: a class written in rules would be `fragment-style`); the binder is the lowercase initial of the class: `opsemPatchAddFragment`. The new card appears, in error for its unwired slots and editable (slice S8b-2), and is brought into view.
4. **Accelerators** on a selection, shown in the titles of the buttons, ignored while the focus is in a text box or a menu: `A` add step, `W` wire, `T` retarget, `C` catch, `R` raise (report section 4.2).
5. A refusal of `opsemPatch` is shown in the edit bar as slice S8b-2 does and changes nothing.

Out of this slice: every text box (guard, effects, test expression, to test, computed target, new exit name, an edited binder): slice S8b-4.

## DOVE

- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`
- `frontend/src/codegen/textual/ui/OpsemGraphView.scss`
- `frontend/src/codegen/textual/ui/opsemFragLayout.ts`
- `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`

Four files. `TextualTab.tsx` should not need a change (the apply path takes any operation); if it does, say why before editing it. More than two files beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

## COME

Read first: `CLAUDE.md` (design tokens, SCSS rules, no layout shift), the last entries of `docs/claude-code-log.md` (the entry of P-2026-12-12-2052 and its probe), the report sections 4 and 5, in `opsemFragLayout.ts` the reducer `opsemEditReduce` with its state, events and steps, `opsemEditBarView`, `opsemFragCandidates`, `opsemFragTargetOf`, `opsemFragAddress`, `opsemFragSelectable`, and the edit bar and selection code slice S8b-2 put in `OpsemGraphView.tsx` and its `.scss`.

- **Everything through the reducer.** The pending pick, the open menu and their transitions are states and events of `opsemEditReduce`, tested without a DOM. What the bar shows for each state comes from `opsemEditBarView`. The component renders and forwards events; it holds no rule of its own about what is allowed.
- **No layout shift**: the edit bar keeps its height with the candidate buttons (they scroll or wrap inside the row's height, say which); a menu is laid over the cards, it does not push them; the candidate and dimmed styles change colours and outlines only.
- **What can be a target** is what `opsemFragCandidates` says for that card; the initial dot and ghosts are never targets; a card that is read-only takes no pick.
- **SCSS.** New class names under the blocks slice S8b-2 introduced (`opsem-frags__...`, `opsem-frag__...`, `opsem-graph__...`); grep `frontend/src` for each before adding it. Do not rename or restyle existing classes. Colours from the tokens in use in the file. Bootstrap Icons with text labels on the buttons.
- After a patch the selection follows `opsemFragSelectionAfter`, as in S8b-2; a new item is selected and brought into view.
- The Model view is not touched.

Tests, in `opsemFragLayout.test.ts`:

- The reducer, for each operation of this slice: from a selection, the action enters the pending state; a candidate confirms and gives the step that calls the right `opsemPatch` function with the right address and target; Escape cancels the pick and keeps the selection, a second Escape clears the selection; a click on a node that is not a candidate cancels; an accelerator key does what its button does and is ignored in a box or a menu; a read-only card or a live run refuses every action.
- Applied on the fixtures through the real operations (no DOM): on `tiny3.frag.opsem`, each operation's step gives a text that parses and holds the expected item (`w -> final` added to `While`; `final(i.then)` retargeted; a catch of `continue` added on the body of `If`; the step of `Assign` raising `break`; `fragment Break` deleted in the text and added again from the menu list; `initial -> p.body` on a `Program` fragment without it).
- The menus: the catch menu and the raise menu list exactly the exits some fragment raises, in the order of the text; the add-fragment menu lists exactly the classes with neither a fragment nor rules, on `tiny3.frag.opsem` with one fragment removed and on a mixed text with one class written in rules.
- `opsemEditBarView` for the pending pick (the sentence, the candidate buttons, the other slots) and for an open menu.
- Every existing test of opsem and ui passes.

Three mutations, each applied, seen red on a named test, and reverted: a pick confirmed on a node that is not a candidate; Escape during a pick also clearing the selection; the catch menu offering an exit no fragment raises. Report the test that caught each.

Probe in the app, after the code is committed, by DOM measures, at the two column widths the earlier probes used, on a project whose metamodel comes from `tiny3.ebnf` with `tiny3.frag.opsem` in its Semantics, Fragments view (see in the log how P-2026-12-12-1816 and P-2026-12-12-2052 set it up):

- for each operation of this slice: the gesture, then the Text view holds the expected item, and one Undo gives back the original text byte for byte;
- during a pick: the number of nodes with the candidate class equals the list the helper gives for that card, the bar's height is unchanged, the bounding boxes of all cards are unchanged; Escape leaves the text and the selection unchanged;
- a menu open: it overlaps the cards and moves none of them;
- Add fragment after deleting the fragment of `Break` in Text: the new card exists, shows its error line, is selectable, and is inside the visible area of the cards;
- the keyboard path of one operation end to end (select by Tab and Enter, `T`, Tab to a candidate button, Enter).

Crops for Alfonso under `docs/discovery/crops/`, named `jjsem_card_pick_<what>.png`: a pick pending on the `While` card, the catch menu open, the new empty card. One attempt per crop. Nobody in this loop can look at images: the measures are the acceptance, the crops are for Alfonso. If the probe cannot be set up in two attempts, note it, say exactly what was not measured, and go on.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui src/codegen/textual/__tests__/semanticsLint.test.ts`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. No decision rows unless you take a decision that the rows up to R-OPS-41 and this prompt do not cover; then one provisional row with the next free R-OPS number (check with grep), header `(2026-12-12, provisional, unattended, evidence: measured, verified: probe, reversible: trunk).` (`verified:` accepts only `agent`, `none`, `probe`). Do not amend ratified rows (R-OPS-16, R-OPS-30, R-OPS-36, R-OPS-38, R-OPS-39, R-OPS-40).

Commits, one per step, `git add` of the specific files only, never `git add .`: the reducer states and the bar view with their tests; the picks in the view with the SCSS; the menus in the view; crops and log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. Commit the code before the probe; if the context is past half then, write the log entry and the Status flip before the mutations and the crops.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-2148 . session <id>]`. Then: the new states and events of the reducer, the new class names, how the candidate buttons fit the bar's height, the probe table (expected, found), the crops written, test counts (before, after), the three mutations with the test that caught each, files outside the list and why, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_editing_ui.md` (sections 4, 5, 6)
- `docs/decisions.md` rows R-OPS-27, R-OPS-31, R-OPS-38, R-OPS-39, R-OPS-40, R-OPS-41
- `docs/prompts/claude_2026-12-12_2052_prompt_jjsem_fragment_edit_2.md` (slice S8b-2), `claude_2026-12-12_2014_prompt_jjsem_fragment_edit_1.md` (slice S8b-1)
- `frontend/src/model/opsem/__tests__/fixtures/tiny3/`
- Next slice, not in this lane: S8b-4, text boxes
