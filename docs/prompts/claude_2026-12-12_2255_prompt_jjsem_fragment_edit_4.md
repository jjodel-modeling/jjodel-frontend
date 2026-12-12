# Prompt for Claude Code: JjSem fragment form, slice S8b-4, text boxes on the card

Prompt-ID: P-2026-12-12-2255
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-2148 (slice S8b-3, merged)
Request: Alfonso, 2026-12-12 19:53 (his words kept locally by lane-run)

## COSA

Fourth and last slice of Phase 2 of S8b (report `docs/discovery/discovery_2026-12-12_jjsem_fragment_editing_ui.md`, section 4.3 rows 5, 6, 7, 8 and the text parts of rows 1 to 3, 10 and 11, section 4.4, section 6 row S8b-4; decisions R-OPS-39 and R-OPS-41). Slices S8b-2 and S8b-3 gave the Fragments view its edit bar, selection, Delete, Undo, the pick of a target and the menus, all through the pure reducer `opsemEditReduce` and the apply path of `SemanticsEditor`. This slice adds the operations that need typed text, with one more state of the same reducer, the box:

1. **The box.** An `<input>` placed over the label (or the pill) it edits, the label hidden under it with `visibility: hidden` so nothing reflows; its width is the label's or 160 px, whichever is larger. Enter applies; Escape cancels and restores the label; a refusal of `opsemPatch` shows its reason beside the box in the error colour, changes nothing, and leaves the box open for a fix. While a box is open the accelerators and Delete do nothing.
2. **Guard**, on a step: the box holds the guard's text or is empty; Enter with an empty box removes the guard: `opsemPatchSetGuard`.
3. **Effects**, on a step or a branch: one string (R-OPS-39), on the effects line of the label or under its head line when there is none; empty removes: `opsemPatchSetEffects`.
4. **Edit test**, on the pill of a test, also by Enter on a selected pill: `opsemPatchSetTest`.
5. **To test**, on a step without a guard: the box asks only the expression; both branches start at the step's target with its effects (R-OPS-39), one composed patch and one undo step: `opsemPatchStepToTest`. On a step with a guard the button is disabled and its title reads `Remove the guard first: a test takes none`.
6. **Computed target**: the pick of slice S8b-3 gets a `Computed` button that opens a box in the edit bar for the expression, written into the text as `{ expr }` through the operation the pick was for. The view does not draw a computed target yet, so the card becomes `Not drawn yet` and read-only after it: the title of the button says so, and Undo brings the card back.
7. **A new exit name**: the Raise menu of slice S8b-3 gets a last entry `New exit` with a box for the name: `opsemPatchRaise` (two replacements, one undo step). With no raised exit the Raise button is now enabled and opens straight on that box.
8. **The binder of a new fragment**: the Add fragment menu of slice S8b-3 gets a box beside the class, prefilled with the lowercase initial of the class: `opsemPatchAddFragment`.
9. **Accelerators** on a selection, shown in the titles: `G` guard, `E` effects, `X` to test, Enter edit test on a pill (report section 4.2).
10. **A class that still has to get its fragment does not blank the view** (found by slice S8b-3). In a text with fragments, a class with control slots that has neither a fragment nor an owner equation gives `owner-unwired` (R-OPS-40), an error outside every fragment: today it blanks the whole Fragments view, so Add fragment cannot be reached and a deleted fragment cannot be added back from the card. Treat `owner-unwired` in the gate as `fragment-unwired` is treated: the cards stay drawn and editable, the edit bar shows the error in one line while nothing is selected (`<Class> has no fragment yet: Add fragment`), and the Add fragment menu lists that class first. The error itself is not changed: the text is in error until the class gets its fragment or its owner equations.

After this slice every operation of `opsemPatch.ts` can be invoked on the card.

## DOVE

- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`
- `frontend/src/codegen/textual/ui/OpsemGraphView.scss`
- `frontend/src/codegen/textual/ui/opsemFragLayout.ts`
- `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`

Four files. `TextualTab.tsx` should not need a change; if it does, say why before editing it. More than two files beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

## COME

Read first: `CLAUDE.md` (design tokens, SCSS rules, no layout shift), the last entries of `docs/claude-code-log.md` (the entries of P-2026-12-12-2052 and P-2026-12-12-2148 and their probes), the report sections 4 and 5, the reducer `opsemEditReduce` and `opsemEditBarView` as slice S8b-3 left them, the label rendering of the Fragments view in `OpsemGraphView.tsx` (how a label, its lines and the pill are measured and placed) and its `.scss`.

- **Names from slice S8b-3**: the reducer state has `pick` and `menu`; events `action`, `key`, `target`, `menu-move`, `menu-choose`; helpers `opsemFragRaisedExits`, `opsemFragAddable`, `opsemFragBinderOf`, `OPSEM_EDIT_KEYS`, `opsemEditPatchStep`. Add the box beside them in the same style.
- **Everything through the reducer.** The box (what it edits, its text, a refusal) is a state of `opsemEditReduce`; opening, typing is not an event of the reducer (the input keeps its own text), applying, refusing and cancelling are. Tested without a DOM.
- **No layout shift**: the bounding boxes of every card are equal before a box opens, while it is open and after it closes without a change. The box is positioned over the drawing; say how (a `foreignObject`, or an absolutely positioned element over the card) and why.
- **Focus**: opening a box focuses it and selects its text; closing it gives the focus back to the selected thing.
- **SCSS.** New class names under the blocks of slices S8b-2 and S8b-3; grep `frontend/src` for each before adding it. Do not rename or restyle existing classes. Colours and the focus state from the tokens in use in the file and in `CLAUDE.md`.
- After a patch the selection follows `opsemFragSelectionAfter`.
- The Model view is not touched.

Tests, in `opsemFragLayout.test.ts`:

- The reducer, for each operation of this slice: the action opens the box with the current text (the guard, the effects, the test expression; empty for a new one); apply with a text gives the step that calls the right `opsemPatch` function; apply with an empty text removes the guard or the effects; a refusal keeps the box open with its reason and the next apply clears it; Escape closes the box and keeps the selection; Delete and the accelerators do nothing while a box is open; To test is not offered on a step with a guard.
- Applied on the fixtures through the real operations (no DOM): on `tiny2.frag.opsem`, a guard set on the step of `Block` and removed gives back the original text; the effects of `Assign` replaced; the test of `While` replaced; the step of `Assign` turned into a test, with its effects on both branches, as one replacement. On `tiny3.frag.opsem`, the step of `Assign` raising a new exit `stop` adds `raises stop` to its head; a new fragment with a typed binder; a computed target written as `{ expr }`.
- The refusals of `opsemPatch` reach the box with their reason: an unbalanced bracket in a guard, an empty test expression, `pc :=` in the effects, a keyword as an exit name.
- The gate and the bar for `owner-unwired`: `tiny3.frag.opsem` without the fragment of `While` gives the other cards drawn and editable, the line in the idle bar, and `While` first in the add-fragment list; with one more error outside every fragment the view is blank as today.
- `opsemEditBarView` with a box open, and with the `Computed` box of a pick.
- Every existing test of opsem and ui passes.

Three mutations, each applied, seen red on a named test, and reverted: Escape applying the text of the box; an empty guard written as empty brackets instead of removed; To test offered on a step that has a guard. Report the test that caught each.

Probe in the app, after the code is committed, by DOM measures, at the two column widths the earlier probes used, on the tiny2 project with `tiny2.frag.opsem` (and the tiny3 project for the new exit name):

- for each operation of this slice: the gesture, the typed text, Enter, then the Text view holds the expected text, and one Undo gives back the original byte for byte;
- the bounding boxes of all cards are equal before a box opens, with it open, and after Escape;
- a refused guard (one opening bracket alone): the reason is shown beside the box, the text of the Text view is unchanged, the box is still open and focused;
- To test on the step of `Assign`: the card then has a pill and two arcs to the old target, both with the effects; one Undo restores the single step;
- a computed target: the card turns `Not drawn yet`, the edit bar and Undo are there, Undo restores the card;
- on the tiny3 project, the fragment of `While` deleted in Text: the Fragments view still draws the other cards, the bar shows the line for `While`; Add fragment for `While`: the new card exists with its error line for the unwired slot, is selectable, and Start at, Add step and Wire final build it back on the card;
- the keyboard path of one operation end to end (select by Tab and Enter, `G`, type, Enter).

Crops for Alfonso under `docs/discovery/crops/`, named `jjsem_card_box_<what>.png`: the guard box open on a label, a refusal beside a box, the card after To test. One attempt per crop. Nobody in this loop can look at images: the measures are the acceptance, the crops are for Alfonso. If the probe cannot be set up in two attempts, note it, say exactly what was not measured, and go on.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui src/codegen/textual/__tests__/semanticsLint.test.ts`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. No decision rows unless you take a decision that the rows up to the last R-OPS row and this prompt do not cover; then one provisional row with the next free R-OPS number (check with grep), header `(2026-12-12, provisional, unattended, evidence: measured, verified: probe, reversible: trunk).` (`verified:` accepts only `agent`, `none`, `probe`). Do not amend ratified rows (R-OPS-16, R-OPS-30, R-OPS-36, R-OPS-38, R-OPS-39, R-OPS-40).

Commits, one per step, `git add` of the specific files only, never `git add .`: the box state of the reducer and the bar view with their tests; the boxes on labels and the pill in the view with the SCSS; the boxes of the bar (computed target, new exit, binder); the `owner-unwired` routing with its tests; crops and log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. Commit the code before the probe; if the context is past half then, write the log entry and the Status flip before the mutations and the crops.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-2255 . session <id>]`. Then: how the box is positioned, the new states of the reducer, the new class names, the probe table (expected, found), the crops written, test counts (before, after), the three mutations with the test that caught each, files outside the list and why, the commit shas. Then, in three lines at most, what is still missing for a user to write the semantics of Tiny on the cards alone, if anything. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_editing_ui.md` (sections 4, 5, 6)
- `docs/decisions.md` rows R-OPS-27, R-OPS-31, R-OPS-36, R-OPS-39, R-OPS-40, R-OPS-41
- `docs/prompts/claude_2026-12-12_2148_prompt_jjsem_fragment_edit_3.md` (slice S8b-3), `claude_2026-12-12_2052_prompt_jjsem_fragment_edit_2.md` (slice S8b-2)
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/` and `tiny3/`
- After this slice, not in this lane: nothing is queued; the chat reports to Alfonso
