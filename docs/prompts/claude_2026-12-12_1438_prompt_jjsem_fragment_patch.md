# Prompt for Claude Code: JjSem fragment form, slice S8a, edits as text patches (pure)

Prompt-ID: P-2026-12-12-1438
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-1410 (slice S7, merged)
Request: Alfonso, 2026-12-12 11:54 (his words kept locally by lane-run)

## COSA

Slice S8a of the fragment form of JjSem (report `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md`, sections 7.2 and 7.3, section 9.3 row S8a; R-OPS-30: fragments are editable, the text is the source, an edit is a text patch). A new pure module computes, for each edit a fragment card will offer, the replacements to make on the semantics text. No UI, no Monaco, no React: the editing gestures on the card are slice S8b and wait for Alfonso.

The operations, from the table of report 7.2. Each takes the text, its parsed spec (`parseOpsem`), an address (the fragment by class name, the item by index, the branch `true` or `false` where it applies) and the new parts as text:

1. add a step arc to a fragment (`x -> T`, with optional guard and effects)
2. add a wiring arc (`final(x.f) -> T`)
3. retarget an arc or a branch (any target text: the binder, a slot, `final`, `done`, an exit, a computed target `{ expr }`)
4. delete an arc
5. set, replace or remove the guard of a step
6. set, replace or remove the effects of a step or of a branch
7. turn a step into a test (`x -> test e { true -> T1 ; false -> T2 }`)
8. replace the expression of a test
9. add a catch (`E(x.f) -> T`)
10. raise an exit from a step: retarget it to `E` and add `raises E` to the head of its fragment when the head does not have it
11. add a fragment for a class (`fragment C x {` and `}` on two lines, after the last fragment, or at the end of a text that has none)

## DOVE

- new `frontend/src/model/opsem/opsemPatch.ts`
- new `frontend/src/model/opsem/__tests__/opsemPatch.test.ts`
- `frontend/src/model/opsem/opsemTypes.ts`: one comment only, in any case. The comment above `OPSEM_FRAGMENT_KEYWORDS` says the list is kept apart until the Monaco slice (S7); S7 is merged and reads both lists from `opsemMonaco.ts`, so say that instead (asked by the lane of P-2026-12-12-1410)
- `frontend/src/model/opsem/opsemTypes.ts`, `opsemParse.ts` and `__tests__/opsemParse.test.ts` beyond that comment only if a span that report 7.2 lists is missing on a node (fragment `span`, `head`, `close`; item `span`, source, target, guard, effects; test expression; each branch's span, target, effects): then add it as an optional field, with its parser test, and say which

Three files, five at most. More than two beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it, and grep `frontend/src` for `opsemPatch` before creating the names.

## COME

Read first: `CLAUDE.md`, the last entries of `docs/claude-code-log.md`, report sections 2.2, 7.1, 7.2, 7.3, the fragment types in `opsemTypes.ts` (which spans each node carries), the item parser in `opsemParse.ts`, the fixtures `tiny2.frag.opsem` and `tiny3.frag.opsem`.

- **Shape.** One exported type for a replacement, `{ start, end, text }` with the offsets of `OpsemSpan` (0-based, end exclusive), and one for the result of an operation: either the list of replacements, or a refusal with a reason in words (unknown fragment, item index out of range, the item is not a step, a guard on a structural arc, the exit is raised by no fragment for a catch). Every operation returns exactly one replacement, except operation 10 when it must also extend the head (two). One exported function applies a list to a text: the replacements must not overlap, are applied from the last to the first, and the function refuses an overlapping list. Names start with `opsemPatch` or `OpsemPatch`.
- **Only spans.** A replacement is computed from the spans of the parsed nodes and from the text around them (line bounds, indentation). The module never prints a fragment again from its parsed form: whatever it does not replace stays byte for byte, comments and blank lines included.
- **Insertions** go before the `}` of the fragment, on a line of their own, indented as the previous item of that fragment, or by two spaces in an empty fragment. A fragment written on one line (`fragment A a { a -> final }`) stays valid after an insertion; say how you insert there.
- **Deletion** removes the whole line or lines of the item when nothing else is on them but white space; when a comment or another item shares a line, only the item's own text goes and the rest of the line stays.
- **Guard and effects.** Setting a guard on a step that has none inserts ` [g]` after the target; removing it removes the brackets with the space before them. The same for effects with ` / e1, e2` after the guard or the target. An operation that would put a guard or an effect on a structural arc is refused (the parser rejects it).
- **The operations do not check the meaning** of the text they are given (a target that names no slot, an expression that does not type): that is the job of the lint after the patch. They do refuse what would not parse as the part it stands for when that is cheap to see (an empty target, an unbalanced bracket in a guard).
- No change to the parser's behaviour on any text; a missing span is added as an optional field only.

Tests, in `opsemPatch.test.ts`, on `tiny2.frag.opsem` and `tiny3.frag.opsem` as read from the fixtures:

- For every operation, at least one case that asserts, after applying it: the patched text parses with no error; the parsed spec differs from the original only in the edited part (compare the two specs with spans and positions removed: every other fragment and item is equal, and the edited one has the expected new part); the text outside the replaced ranges is byte for byte the original, checked by cutting the ranges out of both.
- Comments and blank lines: every `--` comment of the fixture and every blank line is still in the patched text, for every operation except a deletion of the line that holds the comment-free item.
- Deletion: an item alone on its line (the line goes); an item with a trailing comment (the comment stays); the multi-line `test` item of `While` (all its lines go); the last item of a fragment (the fragment stays valid, empty).
- Round trips that give back the original text exactly: retarget and retarget back, for every item and branch of `tiny3.frag.opsem`; set a guard and remove it; set effects and remove them; add an arc and delete it.
- Operation 10 on a fragment without `raises`, with `raises` of another exit, and with the exit already there (one replacement).
- Operation 11 on a text with fragments and on `tiny2.opsem`, which has none.
- A one-line fragment: insertion, deletion, retarget.
- The refusals, each with its reason.
- Applying an overlapping list is refused.
- After each successful operation on `tiny2.frag.opsem` that keeps the semantics well formed (retarget to another valid target, guard, effects, add and delete of a wiring), `lintOpsem` on the patched text against the tiny2 metamodel reports no syntax error.

Three mutations, each applied, seen red on a named test, and reverted: take the end of a guard span one character short; delete the whole line also when a comment follows the item; insert a new item without its line break. Report the test that caught each.

Gates: typecheck; `npx vitest run src/model/opsem`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. No decision rows unless you take a decision that the rows R-OPS-21 onward and this prompt do not cover; then one provisional row with the next free R-OPS number (check with grep), header `(2026-12-12, provisional, unattended, evidence: measured, verified: agent, reversible: trunk).` (`verified:` accepts only `agent`, `none`, `probe`). Do not amend ratified rows (R-OPS-30, R-OPS-36).

Commits, one per step, `git add` of the specific files only, never `git add .`: the comment fix, and any missing span with its parser test; the module with the tests of operations 1 to 6; operations 7 to 11 with their tests; the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. If the context is past half when the code is committed, write the log entry and the Status flip before the mutations.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-1438 . session <id>]`. Then: the exported names with their signatures, the spans added if any, how a one-line fragment is handled, test counts (before, after), the three mutations with the test that caught each, files outside the list and why, the commit shas. Then the list of what S8b will need from Alfonso that you met while writing the operations (choices a gesture must make that the text patch leaves open). Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 2.2, 7, 9.3
- `docs/decisions.md` rows R-OPS-29 (renumbering accepted), R-OPS-30, R-OPS-31, R-OPS-36
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/` and `tiny3/`
- Next slice, not in this lane and not to be started: S8b, the editing UI on the card
