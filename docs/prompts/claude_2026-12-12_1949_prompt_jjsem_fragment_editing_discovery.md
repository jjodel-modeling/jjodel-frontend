# Prompt for Claude Code: discovery, editing a JjSem fragment on its card (slice S8b)

Prompt-ID: P-2026-12-12-1949
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (Phase 1 discovery, read-only)
Front: object-layer
Depends: P-2026-12-12-1907 (slice S6c, merged)
Request: Alfonso, 2026-12-12 18:10 and 18:18 (his words kept locally by lane-run)

## COSA

Phase 1 of slice S8b of the fragment form of JjSem: a discovery, read-only, that ends with a design Alfonso can approve and with slices small enough to build. S8b makes the card of a fragment in the Fragments view an editor: an edit on the card is one text patch on the semantics text, which stays the source (R-OPS-30). The pure half exists: `frontend/src/model/opsem/opsemPatch.ts` (slice S8a) computes the replacements of eleven operations. The five rules Alfonso ratified for the card are row R-OPS-39. What nobody has designed yet is how each operation is invoked on the card, and how a patch reaches the text.

Answer these questions, in this order, each in its own section:

1. **Mounting.** How the Semantics layer of the Text tab mounts the editor and the two views (Text, Model, Fragments): which component owns the text, the draft and the undo stack; whether the Monaco editor (and its model) is alive while the Fragments view is shown; where `OpsemGraphView` gets its text from. Read, with paths and lines. Report section 7.3 of the form discovery says a patch goes through `executeEdits` on the editor of `SemanticsEditor`: confirm or correct it against today's code.
2. **One undo step.** How a list of replacements from `opsemPatchApply` or from an operation becomes exactly one undo step of the editor and runs the same `onChange` as typing, with the view shown and the editor hidden if that is the case. Name the Monaco calls (`executeEdits`, `pushEditOperations`, `pushStackElement`), and what Cmd+Z does when the focus is on the view. If a small spike in a scratch file or a vitest of the Text tab can measure it without editing product code, do it and tag the result as measured; otherwise say it is read only.
3. **Where gestures attach.** What the card is in the DOM today (the SVG, its groups for nodes, edges, labels, the exit points, the test pill, the rule lines of R-OPS-24), which pointer handlers exist (pan, zoom, hover, focus), and what a click or a double click on a node, an arc or a label would collide with. Which elements carry enough identity to build an `OpsemPatchAddress` (fragment class, item index, branch).
4. **The gestures: one concrete proposal**, not a menu of options. For each of the eleven operations of `opsemPatch.ts`, the gesture that invokes it, what the user sees while it is pending, how it is confirmed and cancelled, and the keyboard path. Start from this draft of the chat and improve it where the code says otherwise; say what you changed and why:
   - Selection: a click on an arc, a node or a slot selects it; the item is marked in the text as hover does today; Escape clears.
   - A small action bar beside the selection, with Bootstrap Icons and text labels. On a position: add an arc. On a slot: wire its final, add a catch (a menu of the exits some fragment raises, R-OPS-39). On an arc: retarget, guard, effects, to test (refused while the arc has a guard, R-OPS-39), raise (a menu of exits and a field for a new name), delete. On the pill of a test: edit the expression. On the view, not on a card: add a fragment (a menu of the control classes and frames that have none).
   - Picking a target: after add an arc, wire, catch or retarget, the nodes that can be a target are highlighted and one click picks one; `final`, `done` and the exit points are among them; a computed target is a text box opened from the same bar.
   - Text parts (guard, effects, test expression, a new exit name) are edited in a text box placed on the label; Enter applies, Escape cancels; an operation refused by `opsemPatch` shows its reason beside the box and changes nothing.
   - Delete or Backspace deletes the selected arc. No drag in the first version: the canvas already uses drag for pan.
   - After every patch the card parses the text again and rebuilds its addresses (R-OPS-39); the selection is kept when the same item can be found again.
   - When the text does not parse, or the fragment is unsupported, the card is read-only and says why.
5. **What the text patch leaves open** for the view: where a new arc appears before the layout runs again, how the view avoids jumping (automatic layout, R-OPS-31), what happens to pan and zoom after an edit, how an error of the lint after a valid patch (a target that names no slot) is shown on the card.
6. **Slices.** Phase 2 as slices of fewer than ten files each, in order, each with its files, the test that closes it and what a probe by DOM measures can check; say which need Alfonso's eyes on localhost and cannot be accepted by measures alone. Critical zone (`CLAUDE.md` section 3.1): say whether any slice touches it.
7. **Risks and questions for Alfonso**, each question with one `Recommended:`.

## DOVE

Read only. Starting points (confirm; list every file read with path and line ranges): `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` and its `.scss`, `frontend/src/codegen/textual/ui/opsemFragLayout.ts`, the Semantics part of `frontend/src/codegen/textual/ui/TextualTab.tsx` (grep windows around `SemanticsEditor`, `OpsemGraphView`, `executeEdits`, `onMount`, the draft), `frontend/src/codegen/textual/ui/opsemMonaco.ts`, `frontend/src/model/opsem/opsemPatch.ts` and its test, `frontend/src/model/opsem/opsemFragments.ts` (the keys of nodes and the spans of edges), `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 6.4 and 7, `docs/decisions.md` rows R-OPS-17, R-OPS-22 to R-OPS-24, R-OPS-28 to R-OPS-31, R-OPS-36 to the last R-OPS row, and how another editor of this codebase applies programmatic edits to a Monaco model (grep `executeEdits` and `pushEditOperations` under `frontend/src`).

Write exactly one file: `docs/discovery/discovery_2026-12-12_jjsem_fragment_editing_ui.md`. It opens with `## 0. Answer in brief`, tags every claim as read, measured or worked, and carries the gesture table in full (operation, gesture, pending state, confirm, cancel, keyboard, the `opsemPatch` function it calls).

## COME

- Read `CLAUDE.md` and the last entries of `docs/claude-code-log.md` first.
- Write the report as you go: commit its skeleton with section 0 empty after the first reading, then commit after each question answered (`git add` of the report only). A report in commits survives the context ceiling.
- No subagents, no background tasks. No edits outside the report, the log entry and the Status line. A spike for question 2 lives in a scratch file that is not committed; say where it was and delete nothing of the product.
- Design within the rules of the project: Bootstrap Icons only, the design tokens of `CLAUDE.md`, no new dependency, no layout shift when a control appears, text labels on actions.
- Log entry through the inbox of the log-entry skill. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Final commit subject of the report: `docs(discovery): editing a JjSem fragment on its card (P-2026-12-12-1949)`. Hard stop after it: Phase 2 needs Alfonso's GO and new prompts.
- Seal a handoff before the context ceiling, with the headings `## Decisions taken` and `## Evidence` exactly (no suffix), saying which questions are answered in the committed report.
- Final line: `Outcome: done | hard-stop | question | blocked`.

## Report

Open with `[P-2026-12-12-1949 . session <id>]`. Then, short: the answer in brief of the report, the gesture table as a compact list, the slices with their file counts, the questions with a `Recommended:` each, the commit shas.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 6.4, 7, 9.3 (row S8b), 10
- `docs/decisions.md` rows R-OPS-17, R-OPS-28 to R-OPS-31, R-OPS-38, R-OPS-39
- `docs/prompts/claude_2026-12-12_0036_prompt_jjsem_fragment_form_discovery.md` (the discovery of the form) and `claude_2026-12-12_1438_prompt_jjsem_fragment_patch.md` (slice S8a)
- `docs/sessioni/sessione_2026-12-12_jjsem_fragment_form_2.md` (Open 2: the five choices, now R-OPS-39)
