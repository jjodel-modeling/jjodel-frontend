# Prompt for Claude Code: JjSem fragment form, slice S6c, a hand-written owner of fragment-style children

Prompt-ID: P-2026-12-12-1907
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-1816 (slice S5c, merged)
Request: Alfonso, 2026-12-12 18:18 (his words kept locally by lane-run)

## COSA

The case slice S6b left out (report `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md`, section 3.1 case 2 and section 3.2): in a text that has fragments, a class written by hand with rules owns control-typed slots whose children are fragment-style. It must wire the final of those slots, and it could not: `final` is reserved in the text (R-OPS-30), so `attr final(D d . f) = ...` was refused by the parser. Alfonso accepted the chat's recommendation on 2026-12-12:

1. **The parser accepts `final` as the name of an owner equation, and only there.** `attr final(D d . f [s]) = expr` parses. The class equation `attr final(K s) = ...`, `attr final(block K b) = ...`, and `attr initial(...)` in any form stay refused, with today's message. Everything else R-OPS-30 reserves stays reserved.
2. **A raised exit name is accepted as the name of an owner equation.** `attr break(D d . f [s]) = expr` is legal when some fragment raises `break`; the class equation `attr break(K s) = ...` in a text where a fragment raises `break` stays the error `exit-name`.
3. **The hand-written owner.** Its owner equations of `final` and of exits are its wiring: they live beside the generated equations and win over them by the lookup of R-OPS-37. It gets no generated arm and no implicit pass-through: an exit it does not mention is uncaught through it, and it passes one on by writing `attr break(D d . f) = break(d)`. It enters a slot with `initial(d.f)` and leaves with `final(d)`, which already parse.
4. **Checks of the language.** In a text with fragments, a class without a fragment that has a control-typed containment slot and no owner equation of `final` for it: an error on the first rule or equation of that class (or on the `control` declaration if it has none), in the spirit of R-OPS-27, with a message that shows the line to write. A class that has a fragment and also a hand-written owner equation of `final` or of an exit: an error (one style per class, premise F1). The `exit-escape` walk and the per-instance `exit-uncaught` check read hand-written owner equations as they read generated ones.

## DOVE

- `frontend/src/model/opsem/opsemParse.ts`
- `frontend/src/model/opsem/__tests__/opsemParse.test.ts`
- `frontend/src/model/opsem/opsemDesugar.ts`
- `frontend/src/model/opsem/__tests__/opsemDesugar.test.ts`
- `frontend/src/model/opsem/__tests__/opsemFragments.test.ts` (tests only; `opsemFragments.ts` itself only if a test shows it does not read these equations, and then say what was missing)
- `frontend/src/model/opsem/opsemCheck.ts` and its test only if one of the checks of point 4 belongs there; say so
- `docs/decisions.md` (one row)

Five to eight files. More than two beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

## COME

Read first: `CLAUDE.md`, the last entries of `docs/claude-code-log.md` (P-2026-12-12-1305, P-2026-12-12-1328, P-2026-12-12-1816), report sections 3.1 and 3.2, rows R-OPS-27, R-OPS-30 and R-OPS-37 of `docs/decisions.md`, the `attr` head in `opsemParse.ts` and how it refuses a reserved name, the checks of names in `opsemDesugar.ts` (`exit-name`, the unwired slot, the escape walk, `opsemUncaughtExits`).

- The reserve is lifted in one place only: the name of an `attr` whose parameter has the slot form. The parser decides it by looking ahead to the `.` after the binder, or by parsing the head first and refusing afterwards; in both cases the message for the refused forms does not change.
- A text without fragments may write `attr final(D d . f) = ...` too: it is the same attribute. Do not add a rule for that case; one test that it parses and compiles is enough.
- Nothing changes for a text that has no hand-written owner equation of `final` or of an exit: the generated core of `tiny2.frag.opsem`, `tiny3.frag.opsem` and `tiny4.frag.opsem` is the same as on the trunk, character for character (the test S6b added compares two of them; extend it to the third if it is not there).
- `opsemPatch.ts`, `opsemMonaco.ts` and the views are not touched.

Tests:

- **The gate of this slice**, in `opsemDesugar.test.ts`, with inline texts built from the fixtures:
  - `tiny2.frag.opsem` with the fragment of `While` replaced by two rules (`pc := initial(w.body)` when the condition holds, `pc := final(w)` when it does not) and `attr final(While w . body) = w`: the same `OlProgram` as `tiny2.opsem` on `gcd2.tiny`, `gcd2_free.tiny` and the inline model of the S2 gate.
  - `tiny3.frag.opsem` with `While` by hand as above plus `attr break(While w . body) = final(w)` and `attr continue(While w . body) = w`: the same `OlProgram` as `tiny3.opsem` on `loop3.tiny`.
  - `tiny3.frag.opsem` with `Block` by hand (one rule entering `initial(k.stmts)`, `attr final(Block k . stmts s)` with the child binder chaining the elements and ending in `final(k)`, and `attr break` and `attr continue` passing on to `break(k)` and `continue(k)`): the same `OlProgram` as `tiny3.opsem` on `loop3.tiny`.
- The same `Block` by hand without its two pass-through equations: `exit-uncaught` for the `break` inside the block on `loop3.tiny`, and the `exit-escape` warning names `Block` in its path.
- The unwired slot: `While` by hand without `attr final(While w . body)`: the error of point 4, its code, its message, where it lands.
- One style per class: a fragment of `While` plus `attr final(While w . body) = w`: the error.
- Parser: `attr final(D d . f) = d` and with a child binder parse; `attr final(Stmt s) = s`, `attr final(block Stmt b) = b`, `attr initial(While w . body) = w` are refused with today's message; `attr break(While w . body) = w` parses.
- `exit-name` still fires for `attr break(Stmt s) = ...` when a fragment raises `break`.
- `opsemFragments.test.ts`: on the first gate text the derived fragment of `While` has the link `final` from its body slot to its position and no ghost, and the cross-check against the compiled program passes on gcd2; on the second gate text it passes on `loop3.tiny`.
- Every existing opsem test passes.

Three mutations, each applied, seen red on a named test, and reverted: accept `final` as the name of a class equation too; skip the check of the unwired slot; make the `exit-name` check refuse the owner equation form. Report the test that caught each.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. One decision row in `docs/decisions.md`, new, with the next free R-OPS number (check with grep). Do not edit the text of R-OPS-30: the new row refines it. Header `(2026-12-12, ratified by Alfonso 2026-12-12 18:18, registered by P-2026-12-12-1907, evidence: measured, verified: agent, reversible: trunk).`, content in the form of the neighbouring rows: **the reserve of `final` does not cover the name of an owner equation: `attr final(D d . f [s]) = ...` is how a hand-written class wires the final of its slots, and a raised exit name may head an owner equation the same way; the class equations `attr final(K s)` and `attr initial(...)` stay refused.** Then: refines R-OPS-30; recommended by the chat C-2026-12-12-1200 (report 3.1 case 2 could not be written otherwise); asked to Alfonso whether his `ok alle raccomandazioni` covered it, his answer: `procedi`; the measures of the gate.

Commits, one per step, `git add` of the specific files only, never `git add .`: the parser with its tests; the desugarer checks with the gate; the Fragments tests; the row and the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. If the context is past half when the code is committed, write the row, the log entry and the Status flip before the mutations.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-1907 . session <id>]`. Then: how the parser lifts the reserve, the three gate texts in a few lines each, the new diagnostic codes, test counts (before, after), the three mutations with the test that caught each, the row number, files outside the list and why, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 3.1, 3.2, 5
- `docs/decisions.md` rows R-OPS-25, R-OPS-27, R-OPS-30, R-OPS-37
- `docs/prompts/claude_2026-12-12_1305_prompt_jjsem_owner_equations.md` (S6a), `claude_2026-12-12_1328_prompt_jjsem_fragment_owner.md` (S6b)
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/`, `tiny3/`, `tiny4/`
- Next, not in this lane: the discovery of slice S8b, the editing UI on the card
