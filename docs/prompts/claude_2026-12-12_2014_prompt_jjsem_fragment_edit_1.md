# Prompt for Claude Code: JjSem fragment form, slice S8b-1, addresses and patches for the card editor (pure)

Prompt-ID: P-2026-12-12-2014
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-1949 (discovery of slice S8b, merged)
Request: Alfonso, 2026-12-12 19:53 (his words kept locally by lane-run)

## COSA

First slice of Phase 2 of S8b (report `docs/discovery/discovery_2026-12-12_jjsem_fragment_editing_ui.md`, section 6, row S8b-1). It is pure: no component, no SCSS, nothing a user sees changes. It builds what the card editor of the next slices stands on:

1. **A link carries its item's span.** `OpsemFragLink` gets an optional `span`: the span of the wiring or catch item it comes from in a written fragment (report section 3). Derived fragments leave it out.
2. **Addresses.** Pure helpers in `opsemFragLayout.ts` that the view will call: the `OpsemPatchAddress` (and branch) of an arc or of the pill of a test of a written fragment; the target text of a node of a card (`w`, `w.body`, `final`, `done`, an exit name); the candidate targets of a card for a pick, with the control-typed slots of the class that the card does not draw listed apart (report section 4.1, row on picking a target); what is selectable and what is not (report section 4.2).
3. **The selection after a patch.** `opsemFragSelectionAfter` (report section 4.3, last paragraphs): the selection travels as an offset mapped through the replacements; after the new parse, the item of the same fragment whose span contains it, or nothing.
4. **Composed patches.** `opsemPatchCompose(text, steps)` in `opsemPatch.ts` (report section 4.4): a sequence of operations applied through `opsemPatchApply`, parsing between them, returned as one replacement (the text between the common prefix and the common suffix of the old and the new text). With it, the conversion of a step into a test under R-OPS-39: both branches go to the step's current target and its effects are copied into both, as one replacement.
5. **A twelfth operation.** `opsemPatchAddInitial(text, spec, cls, target)`: inserts `initial -> T` in a fragment, as the other insertions do; refused when the fragment already has an `initial` item (report section 4.4, question Q4).
6. **The per-card error gate, as a function, not yet switched on.** Today any lint error other than `fragment-unsupported` blanks the whole Fragments view (`opsemFragLayout.ts`, the gate the report cites at lines 181 to 183). Add the pure decision the next slice will use: given the lint diagnostics and the fragments, which errors lie inside the span of a written fragment (that card becomes read-only, with the error), and which blank the view (a syntax error, or an error outside every fragment). First measure which lint errors carry a span or a position inside a fragment: the desugarer's do; say what the core check gives for a rule generated from a fragment item. The function the view calls today keeps its behaviour in this slice: the next slice switches it.

## DOVE

- `frontend/src/model/opsem/opsemFragments.ts`
- `frontend/src/model/opsem/__tests__/opsemFragments.test.ts`
- `frontend/src/codegen/textual/ui/opsemFragLayout.ts`
- `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`
- `frontend/src/model/opsem/opsemPatch.ts`
- `frontend/src/model/opsem/__tests__/opsemPatch.test.ts`
- `docs/decisions.md` (one row)

Seven files. More than two beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it. `OpsemGraphView.tsx`, its `.scss` and `TextualTab.tsx` are not touched in this slice.

## COME

Read first: `CLAUDE.md`, the last entries of `docs/claude-code-log.md`, the report whole (250 lines: it is the specification of this slice and of the next three), `opsemPatch.ts` and its test, `opsemFragLayout.ts` and its test, the written-fragment part of `opsemFragments.ts` (how an edge gets its `span`, how a link is built from a wiring or a catch item).

- Additive only (rule 11 of `CLAUDE.md`): optional fields, new exported functions. No exported name changes, no existing function changes its result on any input. Names of new exports start with `opsemFrag` or `opsemPatch` as their neighbours do; grep `frontend/src` for each before creating it.
- An address is rebuilt from the text after every patch (R-OPS-39): the helpers take the fragments of the current parse and never keep an address.
- `opsemPatchCompose` refuses as a whole when one of its steps refuses, with that step's reason; a step is a function from the current text and spec to an `OpsemPatchResult`.
- Everything in this slice is testable without a DOM.

Tests:

- `opsemFragments.test.ts`: on `tiny2.frag.opsem`, `tiny3.frag.opsem` and `tiny4.frag.opsem`, every link of a written fragment carries the span of its wiring or catch item; derived fragments are deeply equal to the ones before this slice.
- `opsemFragLayout.test.ts`: every arc and every pill of the cards of the three fixtures resolves to the address of the item whose span it carries, a branch to its branch; applying `opsemPatchDelete` at each resolved address removes exactly that item. The target text of each kind of node. The candidates of the `While` card of tiny3 and of the `For` card of tiny4, with a slot the card does not draw listed apart (build the case with an inline fragment that leaves one control slot unmentioned). What is selectable on a written card, and that nothing is on a derived or unsupported card.
- `opsemFragSelectionAfter` on the patches of `opsemPatch.test.ts`: after a retarget, a guard and an effects edit the same item is selected; after an insertion, the new item; after a deletion, nothing; an edit in another fragment keeps the selection.
- `opsemPatch.test.ts`: the composed conversion to a test of a step with effects is one replacement, the patched text parses, both branches have the old target and the effects, and applying it then undoing it by the inverse replacement gives the original text; a composed sequence whose second step refuses is refused and changes nothing. `opsemPatchAddInitial` on an empty frame fragment, on a fragment that has an `initial` (refused), on a one-line fragment; the patched text parses and `lintOpsem` reports no syntax error.
- The gate: a retarget of `final(w.body)` to `w.bdy` on `tiny2.frag.opsem` gives an error inside the `While` fragment and leaves the other cards read; a syntax error blanks the view; an error outside every fragment blanks the view. The function the view calls today gives, on those three texts, exactly what it gives on the trunk.
- Every existing test of opsem and ui passes.

Three mutations, each applied, seen red on a named test, and reverted: the address of a `false` branch resolved to the `true` branch; `opsemPatchCompose` returning the replacements of its last step only; an error inside a fragment sent to the whole view. Report the test that caught each.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. One decision row in `docs/decisions.md`, new, with the next free R-OPS number (check with grep; do not amend any existing row), header exactly `(2026-12-12, provisional, unattended, evidence: read, verified: none, reversible: trunk). Decided by the chat C-2026-12-12-1200 on the delegation of Alfonso of 2026-12-12 19:53 (procedi quando puoi con la fase 2 in lane auto), who keeps a veto; registered by P-2026-12-12-2014.` and this content, in the form of the neighbouring rows: **a fragment card is edited through a reserved edit bar above the cards and by clicks on the card: click selects, a target is picked on highlighted nodes or from the bar, text parts are edited in a box over their label, Delete deletes, Undo and Redo are buttons of the bar; no drag.** Then, briefly: turning a step into a test asks only the expression (both branches start at the step's target, one composed patch); a twelfth operation writes `initial -> T`; an error inside a fragment makes only its card read-only; the lint runs at once after a card patch. Report `discovery_2026-12-12_jjsem_fragment_editing_ui.md` sections 4 and 5, questions Q2 (b), Q3 to Q7. Not decided, left to Alfonso: Q1 (the Fragments view drawing the draft while a run lives touches R-OPS-16, which he ratified: until he says, a card is read-only while a run lives) and Cmd+Z reaching a card edit through `Navbar.tsx` (Q2 (c)).

Commits, one per step, `git add` of the specific files only, never `git add .`: the span on links with its tests; the address helpers and the selection helper with their tests; the two additions to `opsemPatch.ts` with their tests; the gate with its tests; the row and the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. If the context is past half when the code is committed, write the row, the log entry and the Status flip before the mutations.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-2014 . session <id>]`. Then: the new exports with their signatures, what the core check gives for an error on a generated rule (inside a fragment or not), test counts (before, after), the three mutations with the test that caught each, the row number, files outside the list and why, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_editing_ui.md` (the whole report; sections 3, 4, 5, 6)
- `docs/decisions.md` rows R-OPS-16, R-OPS-29, R-OPS-30, R-OPS-31, R-OPS-39, R-OPS-40
- `docs/prompts/claude_2026-12-12_1438_prompt_jjsem_fragment_patch.md` (slice S8a) and `claude_2026-12-12_1816_prompt_jjsem_fragment_exit_points.md` (slice S5c)
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/`, `tiny3/`, `tiny4/`
- Next slice, not in this lane: S8b-2, apply, select, delete, undo (the first that changes the view)
