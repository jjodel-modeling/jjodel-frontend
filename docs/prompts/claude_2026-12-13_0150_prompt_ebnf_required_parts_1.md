# Prompt for Claude Code: EBNF dialect, a required part is written without brackets, slice 1 (exactly one)

Prompt-ID: P-2026-12-13-0150
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done; this branch starts from its tip)
Front: codegen
Depends: P-2026-12-13-0106 (the discovery, on this branch)
Request: Alfonso, 2026-12-13 about 01:00 (his words kept locally by lane-run)

## COSA

First slice of Phase 2 of the discovery `docs/discovery/discovery_2026-12-13_ebnf_required_parts.md` (on this branch; read sections 0, 5, 7 and 9 before anything else). Section 9, paragraph Slice 1, is the specification of this lane: follow it, and where this prompt and the report differ say so and follow the prompt.

The decision of Alfonso (his words: per me 1 statement e Stmt, almeno uno e Stmt {Stmt} e cosi via; ma allora perche non si tolgono le quadre ?): in the EBNF dialect the form of a part says its multiplicity, as in standard EBNF. This slice does the case exactly one:

1. **The forward printer** (`nodeText` in `concreteGrammar.ts`) prints a part bare, with its literals, no brackets and no bound in the comment, exactly where the parser and the LL(1) check already take it as required (`requiredPart`, R-TXT-97). A reference keeps the type in its comment and loses only the bound. A derived name and a groupBy subset keep their brackets. Repetitions and lists are not touched by this slice (slices 2 and 3).
2. **The inverse reads both forms forever, with no migration.** At the top of `inverseEbnf`, a length-preserving rewrite turns the old form (brackets around a part whose own assignment carries the bound 1 in its comment) into the new one in place: the removed characters become spaces, so every offset reported later is unchanged. After it an old stored text gives the same metamodel and the same syntax record as its new form. The discovery reasoned this and did not measure it: measure it first, on Tiny3, before building on it. If it does not hold, stop and report what differs.
3. **The fixture Alfonso read**, `frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.ebnf`, is rewritten in the new form by the printer (not by hand). `tiny.ebnf`, `tiny2.ebnf`, `expr.ebnf` and `tiny4.ebnf` stay in the old form in this slice, as proof that old texts still read.
4. **The model printer and the parser of a model text do not change behaviour** (R-TXT-5 holds: an unset required part is omitted with its literals and reads back with the error of R-TXT-97). `requiredPart` only moves, as the report says, if the move is needed to avoid an import cycle; if it is not needed, do not move it and say so.

## DOVE

- `frontend/src/codegen/textual/concreteGrammar.ts`
- `frontend/src/codegen/textual/parser.ts`
- `frontend/src/codegen/textual/ebnfInverse.ts`
- `frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.ebnf`
- the two existing tests the report names in section 9 (`textual.test.ts`, `cascade.test.ts`: find them with ls, they hold literal EBNF in the old form)
- a new test file `frontend/src/codegen/textual/__tests__/requiredParts.test.ts`
- `docs/decisions.md`
- `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` (section 4 row L2 and section 5 P2 only)

Nine files. More than two files beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

`concreteGrammar.ts`, `ebnfInverse.ts` and `parser.ts` are over 1100 lines each: do not read them whole. Grep for `nodeText`, `requiredPart`, `inverseEbnf`, `IMPLIED` and read windows of 40 to 60 lines.

## COME

Read first: `CLAUDE.md`, the last two entries of `docs/claude-code-log.md`, then the report sections named above.

Tests, in `requiredParts.test.ts`, as section 9 lists them:

- (a) the forward print of the metamodel and record of Tiny3 equals the new `tiny3.ebnf`, token for token;
- (b) the inverse of Tiny3 in the old form (a string in the test) and in the new form gives JSON-equal metamodel and JSON-equal syntax record;
- (c) a bracketed part that holds a required feature and an optional one keeps the optional one at 0..1 (the hand case of the report);
- (d) a required part inside an alternative keeps its bound;
- (e) an issue reported on an old-form text points at the same offset as before the rewrite;
- (f) the old-form fixtures (`tiny.ebnf`, `tiny2.ebnf`, `expr.ebnf`, `tiny4.ebnf`) still give the metamodel and record they gave before this slice (take the expected values before your first edit, as JSON in the test or by comparing the old and new form of the same text);
- every existing test of `src/codegen/textual` you run by file stays as it was: `lowerBound.test.ts`, `ebnfDiagnostics.test.ts`, `textual.test.ts`, `cascade.test.ts`, and `ebnfInverse.test.ts` (A1 on fixtures and 200 seeds; the red on seed 133 is known and not yours: report the failing seeds before and after, they must be the same set); and `npx vitest run src/model/opsem` (it reads `tiny3.ebnf`).

Three mutations, each applied, seen red on a named test, and reverted: the legacy rewrite made a no-op (must kill b); the rewrite unwrapping a part that holds a lower-0 feature (must kill c); the rewrite deleting characters instead of blanking them (must kill e). Report the test that caught each.

Gates: typecheck; the test files named above, each by file. Never the whole suite; never `ebnfDelta.test.ts` whole (it times out under load): run its cases named `empty delta` or the like with `-t` if you need them.

No probe in the app: nothing in the UI changes but the text of a printed EBNF.

Docs, one commit: the spec rows; and two rows in `docs/decisions.md` with the next two free R-TXT numbers (the report says R-TXT-118 is free: check on this tree with grep):

- the first, the principle, header `(<today>, ratified by Alfonso 2026-12-13 01:00, registered by P-2026-12-13-0150, evidence: measured, verified: agent, reversible: trunk).` It quotes his words given above and states the table: exactly one `f=X`; zero or one `[f=X]`; zero or more `{f+=X}`; one or more `f+=X {f+=X}`. It names the rows it amends (R-TXT-62, R-TXT-97, R-TXT-65 as the report says; R-TXT-5 stands) and says that slice 1 lands the case exactly one, the case one or more follows.
- the second, the mechanisms, header `(<today>, provisional, unattended, evidence: measured, verified: agent, reversible: trunk).` Decided by the chat C-2026-12-12-1200 on the delegation of Alfonso of 2026-12-13 01:02 (prepara la discovery e poi procedi all'implementazione), who keeps a veto; registered by P-2026-12-13-0150. It states: the printer prints a part bare exactly where `requiredPart` takes it as required; a bounds comment stays where the form cannot say the bounds (other bounds, operands); both forms are read forever, the inverse rewrites the old form in place and length-preserving; the model printer is unchanged; and the four answers of section 11 as adopted: a part holding a repetition of lower bound 1 or more becomes required for the parser in slice 3; repetitions with other bounds keep their comment; `tiny.ebnf`, `tiny2.ebnf`, `expr.ebnf` stay in the old form; a stored old text is not rewritten when its tab opens.

`verified:` accepts only `agent`, `none`, `probe`. Do not amend the text of ratified rows: the new rows say what they amend.

Log entry through the inbox of the log-entry skill.

Commits, one per step, `git add` of the specific files only, never `git add .`: the test file with the expected values of the old form and the cases that already pass; the legacy rewrite in the inverse with its tests; the printer with its tests and the two existing tests updated; the new `tiny3.ebnf`; the docs; the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. If the context is past half after the printer commit, write the docs, the log entry and the Status flip before the mutations.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-13-0150 . session <id>]`. Then: whether the legacy rewrite gives the same record on Tiny3 (measured), the rules `If`, `While`, `Assign`, `Decl` of the new `tiny3.ebnf` in a code block, the failing seeds of A1 before and after, test counts, the three mutations with the test that caught each, the numbers of the two rows, files outside the list and why, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-13_ebnf_required_parts.md` (sections 0, 5, 7, 9, 11)
- `docs/decisions.md` rows R-TXT-5, R-TXT-62, R-TXT-65, R-TXT-97, R-TXT-116, R-TXT-117
- `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md`
- After this slice, not in this lane: slice 2 (the inverse reads one or more), slice 3 (the printer prints one or more), slice 4 (`tiny4.ebnf` and spec prose)
