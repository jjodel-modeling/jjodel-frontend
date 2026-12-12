# Prompt for Claude Code: JjSem fragment form, slice S5c, the Fragments view reads and draws named exits

Prompt-ID: P-2026-12-12-1816
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-1438 (slice S8a, merged)
Request: Alfonso, 2026-12-12 18:10 (his words kept locally by lane-run)

## COSA

Since slice S5 a fragment may raise and catch named exits (`raises break`, `b -> break`, `break(w.body) -> final`), and the desugarer and the Model view handle them. The Fragments view does not: `opsemFragments.ts` marks such a fragment `unsupported` (`the catch at line N is not read yet`, and the same for a raising target) and the card shows `Not drawn yet`. This slice closes that, with the notation Alfonso ratified on 2026-12-12: **the UML exit point**.

1. **The model reads exits.** In a written fragment:
   - a raising step `x -> E` is a solid edge (a rule) from the position to the end `{ k: 'exit', attr: E }`, the same kind of end the anonymous final already is with `attr` `final`;
   - a catch `E(x.f) -> T` is a structural link of attribute `E` from the slot `x.f` to the end of `T`, as the wiring `final(x.f) -> T` is a link of attribute `final`;
   - the implicit pass-through is not an item and gives no node and no link.
   A fragment is no longer `unsupported` because of exits. Computed targets and whatever else is unsupported today stay so.
2. **The composition resolves exits** (report 5.5): the exit `E` of an object is found by the link `E` of its owner's fragment from the object's slot; when the owner's fragment has no such link and passes (a control class with that slot and no catch), by the owner's own exit `E`, recursively; an owner equation of slice S6b counts as the link of its slot. An exit that reaches a frame or a root is the existing `ComposeError`, with a message that names the exit and the instance. The cross-check of the composition against the compiled program (R-OPS-13) passes on the fixtures with exits.
3. **The view draws exit points.**
   - The fragment's own named exit: a small circle with a cross inside (two diagonal strokes), the name of the exit beside it. It sits on the frame of the card when the layout can put it there, otherwise it is a node of the layout near the frame; say which you built. It is not a position: no position styling, never marked as current during a run.
   - A raising step: a solid arc from the position to that exit point, with its rule number, guard and effects as any step.
   - A catch: a small exit point of the same shape on the border of the slot node `x.f`, labelled with the exit name, and from it an arc in the style of the structural wiring of `final` (the style the card uses today for `final(x.f) -> T`) to the target.
   - The anonymous final stays the bull's eye. A fragment without exits is drawn exactly as today.
   - Tooltips in the wording of the existing ones: on the fragment's exit point `exit <name>: raised here, caught by a fragment that contains <binder>`; on a slot's exit point `<name> of <slot>: caught here`.

Also in this lane, two decision rows (see Docs).

## DOVE

- `frontend/src/model/opsem/opsemFragments.ts`
- `frontend/src/model/opsem/__tests__/opsemFragments.test.ts`
- `frontend/src/codegen/textual/ui/opsemFragLayout.ts`
- `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`
- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`
- `frontend/src/codegen/textual/ui/OpsemGraphView.scss`
- `docs/decisions.md` (two rows)

Seven files. More than two beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

## COME

Read first: `CLAUDE.md` (design tokens, SCSS rules), the last entries of `docs/claude-code-log.md` (how P-2026-12-12-1110 drew the dot, the bull's eye and the test pill, and how it and P-2026-12-12-1241 probed the view), report sections 5 and 6.4, `opsemFragments.ts` whole (the ends, `written`, `unsupported`, the links, `resolve` and the `ComposeError`), `opsemFragLayout.ts`, the Fragments part of `OpsemGraphView.tsx` and its `.scss`.

- **Types.** Additive only (rule 11): reuse the end `exit` with the exit name as `attr` and the link with the exit name as `attr`; add optional fields where the view needs to tell a named exit from the final or a caught exit of a slot from its final. No exported type changes shape.
- **Layout.** The exit point of the card is a node of the layout or a mark on the frame; the exit point of a slot is a mark on the border of the slot node, on the side its arc leaves from, so that no label box crosses an edge. Labels go through the existing label path.
- **SCSS.** New class names under the existing block (`opsem-graph__...`); grep the whole `frontend/src` for each before adding it. Do not rename or restyle existing classes. The unused class `opsem-frag__exit-mark` (kept with a TODO cleanup by P-2026-12-12-1110) may be used if it fits; say what you did with it. Colours from the tokens in use in the file; shapes are SVG circles and lines, no icon font.
- **Derived fragments** (hand-written classes) are untouched: a hand-written `attr break(Stmt s) = case s.owner of ...` keeps being read as today.
- **A fragment that is still unsupported** keeps its `Not drawn yet` card.

Tests:

- `opsemFragments.test.ts`, on `tiny3.frag.opsem`: the fragment of `Break` has the end `exit` of `break` and one solid edge to it with its rule number; the fragment of `While` has the links `break` (to the final) and `continue` (to the position) from its body slot, beside the link `final`; no fragment is `unsupported`; `If`, `Block` and `Program` have no exit node and no exit link.
- The cross-check against the compiled program passes on `loop3.tiny` with `tiny3.frag.opsem`, and on `for4.tiny` with `tiny4.frag.opsem` (catches on the body only, by owner equations; `init` and `step` pass).
- `uncaught3.tiny`: the composition gives the error that names `break` and the instance.
- `tiny2.frag.opsem`: fragments and composition deeply equal to the ones before this slice.
- `opsemFragLayout` tests: what nodes, marks and edges a fragment with a raised exit and one with two catches give to the layout.
- Every existing test of opsem and ui passes.

Three mutations, each applied, seen red on a named test, and reverted: a catch read as a link of `final`; the pass-through not followed in the composition (stop at the first owner without a link); the exit point of the card given the class of a position. Report the test that caught each.

Probe in the app, after the code is committed, by DOM measures, at the two column widths P-2026-12-12-1110 used: a project whose metamodel comes from `tiny3.ebnf` and whose semantics text is `tiny3.frag.opsem`, Fragments view. Expected: seven cards, none with the text `Not drawn yet`; the card of `Break` and the card of `Continue` each have one exit point with its name and one solid arc into it; the card of `While` has two slot exit points labelled `break` and `continue` on its body slot, one bull's eye, one test pill; no label box intersects an edge path or leaves its card; no exit point has the current class while stepping a run of `loop3.tiny`. Then the tiny2 project with `tiny2.frag.opsem`: the counts of P-2026-12-12-1110, no exit point. Crops for Alfonso under `docs/discovery/crops/`, named `jjsem_exit_points_<what>.png`: the cards of `Break`, `Continue`, `While`, and the whole view. One attempt per crop. Nobody in this loop can look at images: the measures are the acceptance, the crops are for Alfonso. If the tiny3 project cannot be set up in two attempts, note it, probe what you can on tiny2, and say that the exit points were not measured in the app.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. Two decision rows in `docs/decisions.md`, new, with the next two free R-OPS numbers (check with grep; do not amend any existing row), each with the header `(2026-12-12, ratified by Alfonso 2026-12-12 18:10, registered by P-2026-12-12-1816, evidence: read, verified: none, reversible: trunk).`, in the form of rows R-OPS-30 and R-OPS-36:

- **A named exit is drawn as the UML exit point**: a circle with a cross, labelled with the exit name, on the frame of the fragment that raises it and on the border of the slot that catches it; the anonymous final stays the bull's eye. Asked by the chat C-2026-12-12-1200 with this recommendation; Alfonso: `ok con exit point UML`.
- **Five rules for the editing of a fragment card (slice S8b)**, as recommended by the lane of P-2026-12-12-1438 and accepted by Alfonso (`ok alle raccomandazioni`): turning a step into a test is refused while the step has a guard, and its effects are copied into both branches; effects travel as one string and the card rebuilds the list; an exit may be raised from a branch of a test; the menu of catches offers only the exits some fragment raises; items are addressed by position, so the card parses the text again after every patch and keeps no address across edits.

Commits, one per step, `git add` of the specific files only, never `git add .`: the model with its tests; the layout helper and the view; the two rows; crops and log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. Commit the code before the probe; if the context is past half then, write the rows, the log entry and the Status flip before the mutations.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-1816 . session <id>]`. Then: where the exit point of the card sits (frame or layout node), the new class names and optional fields, the probe table (expected, found), the crops written, test counts (before, after), the three mutations with the test that caught each, the two row numbers, files outside the list and why, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 5, 6.4, 9.2
- `docs/decisions.md` rows R-OPS-13, R-OPS-22, R-OPS-23, R-OPS-28, R-OPS-30, R-OPS-36, R-OPS-37
- `docs/prompts/claude_2026-12-12_1110_prompt_jjsem_fragment_draw.md` (slice S4), `claude_2026-12-12_1205_prompt_jjsem_fragment_exits.md` (slice S5), `claude_2026-12-12_1328_prompt_jjsem_fragment_owner.md` (slice S6b)
- `frontend/src/model/opsem/__tests__/fixtures/tiny3/` and `tiny4/`
- Next, not in this lane: the discovery of slice S8b, the editing UI on the card
