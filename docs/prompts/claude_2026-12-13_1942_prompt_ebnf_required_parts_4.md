# Prompt for Claude Code: EBNF dialect, a required part is written without brackets, slice 4 (tiny4, spec prose, an empty required repetition)

Prompt-ID: P-2026-12-13-1942
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, slices 1 to 3 are done and merged)
Front: codegen
Depends: P-2026-12-13-0608 (slice 3, merged)
Request: Alfonso, 2026-12-13 19:05 (his words: decidi tu, on the open points of the night)

## COSA

Last slice of `docs/discovery/discovery_2026-12-13_ebnf_required_parts.md` (section 9, paragraph Slice 4), plus one gap found by slice 3. Rows R-TXT-118 and R-TXT-119 in `docs/decisions.md` are the rules; read them and the last four entries of `docs/claude-code-log.md`.

1. **`tiny4.ebnf` in the new form.** `frontend/src/model/opsem/__tests__/fixtures/tiny4/tiny4.ebnf` is rewritten by the printer (not by hand), as slice 1 did for `tiny3.ebnf`. `tiny.ebnf`, `tiny2.ebnf` and `expr.ebnf` stay in the old form (R-TXT-119). Every opsem test that reads tiny4 stays green, and the old text of tiny4 (a string in the test) still gives its pre-slice metamodel and record.
2. **Spec prose.** In `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md`, the rows of the table of section 6.3 (and any example of sections 4 and 5 not already updated by slice 1) that show a required part in brackets with a bounds comment are written in the new form, with one sentence pointing to R-TXT-118. Nothing else in the spec changes.
3. **An empty required repetition reads with an error.** Slice 3 found it: a required part whose item can be empty (only the repetition, with an inline or item-keyword containment) is nullable for the LL(1) check, so a model that gives no item reads back clean although the feature has lower bound 1 or more. Close it in the parser of a model text without touching the LL(1) check: after a part is parsed, a feature of lower bound n that received fewer than n values is reported with the error of R-TXT-97 naming the feature and its class. Measure first that the check does not fire on any fixture or seed model that reads clean today; if it does, stop and report which.

## DOVE

- `frontend/src/model/opsem/__tests__/fixtures/tiny4/tiny4.ebnf`
- `frontend/src/codegen/textual/parser.ts`
- `frontend/src/codegen/textual/__tests__/requiredRepeats.test.ts`
- `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md`
- `docs/decisions.md` (one completion line appended to R-TXT-119)
- opsem tests that pin the old text of tiny4, if any (say which and why)

Five files plus those tests. More than three files beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

`parser.ts` is over 1600 lines: do not read it whole. Grep for `requiredPart`, the error code of R-TXT-97 and where a part's values are collected, and read windows of 40 to 60 lines.

## COME

Read first: `CLAUDE.md`, then the report sections named above.

Tests, in `requiredRepeats.test.ts`:

- `tiny4.ebnf` equals the forward print of its metamodel and record; its old form (a string) gives the same metamodel and a byte-equal record;
- a language with a required part holding only a 1..* repetition of inline items: a model with no item reads back with an error naming the feature; with one item it reads clean; a 0..* part with no item reads clean as today;
- the bound check fires on no fixture and no seed model that reads clean today (count them);
- `npx vitest run src/model/opsem`.

Three mutations, each applied, seen red on a named test, and reverted: the bound check skipped; the bound check applied to a 0..* feature; `tiny4.ebnf` left in the old form.

Gates: typecheck; the files above, each by file; then every test file under `frontend/src/codegen/textual/__tests__/` and `frontend/src/codegen/textual/ui/__tests__/`, one file at a time or in small groups. Never the whole suite; never `ebnfDelta.test.ts` whole: run it in `-t` groups. Check uptime before the longer files; above a load of 20 wait and run again: a 15 s timeout under load is not a failure.

No probe in the app.

Docs: append to R-TXT-119 one sentence for this slice (tiny4 in the new form; a feature of lower bound n given fewer than n values is an error of R-TXT-97). Log entry through the inbox of the log-entry skill.

Commits, one per step, `git add` of the specific files only, never `git add .`: the bound check with its tests; tiny4 and the tests that read it; the spec; the docs line; the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-13-1942 . session <id>]`. Then: the rules of tiny4 that changed, old and new, in a code block; the count of models checked by the bound check; the sweep table (file, tests, red before, red after); the three mutations with the test that caught each; files outside the list and why; the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-13_ebnf_required_parts.md` (sections 7, 9)
- `docs/decisions.md` rows R-TXT-97, R-TXT-118, R-TXT-119
- `docs/prompts/claude_2026-12-13_0608_prompt_ebnf_required_parts_3.md` (slice 3, its question 2)
