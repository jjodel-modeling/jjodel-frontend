# Prompt for Claude Code: EBNF dialect, a required part is written without brackets, slice 3 (the printer prints one or more)

Prompt-ID: P-2026-12-13-0608
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery and slices 1 and 2 are done and merged)
Front: codegen
Depends: P-2026-12-13-0458 (slice 2, merged)
Request: Alfonso, 2026-12-13 about 01:00 (his words kept locally by lane-run)

## COSA

Third slice of Phase 2 of `docs/discovery/discovery_2026-12-13_ebnf_required_parts.md` (section 9, paragraph Slice 3, is the specification; read sections 0, 7, 9 and 11 first). Rows R-TXT-118 and R-TXT-119 (slices 1 and 2) are in `docs/decisions.md`: read them, and the last three entries of `docs/claude-code-log.md`.

Slice 1 prints a single required part bare. Slice 2 makes the import read `f+=X {f+=X}` and `f+=X {kw f+=X}` as one feature of bounds 1..*. This slice makes the EBNF printer write them, so the case one or more of Alfonso (his words: almeno uno e Stmt {Stmt}) is complete:

1. **The printer** (`nodeText` in `concreteGrammar.ts`): a repetition (`star`) or a list whose feature declares exactly 1..* prints as `item {item}` (with its separator for a list), and the enclosing part is printed bare. Other bounds keep their bounds comment (`{f+=X (* 2..5 *)}`), as R-TXT-119 says. The `bracketed` print option of slice 1 keeps printing the old form.
2. **The parser of a model text** (`requiredPart` in `parser.ts`): a part that holds a repetition of lower bound 1 or more is required (the answer to question 1 of the discovery, adopted in R-TXT-119), so a model missing that part reads back with the error of R-TXT-97 naming the feature. A part with lower bound 0 stays optional.
3. **Old stored texts keep their exact record.** The old list form is detected like the old single part of slice 1. The old repetition `{f+=X (* 1..* *)}` cannot be blanked into `f+=X {f+=X}`; follow section 9 (`ruled`: one canonical token form for both sides of the A1 comparison), and keep the rule of slices 1 and 2: an old-form text matches against the bracketed print first and gets the record it got before slice 1, byte for byte.
4. **A repetition with a terminator** (question 2 of slice 2, adopted by the chat as recommended): this slice prints `{ops+=Term_ kw (* 1..* *)}` as `ops+=Term_ kw {ops+=Term_ kw}`, which slice 2 does not read as one feature. Widen the reading of slice 2 from `f+=X {f+=X}` to `S {S}` for one sequence `S` that holds exactly one assignment `f+=X` and literals, so the new print reads back as one feature of bounds 1..*. The guard of slice 2 stays (question 1, adopted): the second search does not run on a text the import has already reported an issue on.
5. **The model printer is unchanged** in what it prints for a complete model (R-TXT-5 holds for an incomplete one: the missing part is omitted with its literals).

## DOVE

- `frontend/src/codegen/textual/concreteGrammar.ts`
- `frontend/src/codegen/textual/parser.ts`
- `frontend/src/codegen/textual/ebnfInverse.ts`
- `frontend/src/codegen/textual/__tests__/requiredRepeats.test.ts` (slice 2)
- `frontend/src/codegen/textual/__tests__/textual.test.ts` (about line 185, as section 9 says) and `frontend/src/codegen/textual/__tests__/lowerBound.test.ts`
- `docs/decisions.md` (one completion line appended to R-TXT-119)

Seven files. Tests found pinned to the old print by the sweep below may be updated the same way (say which and why). More than three files beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

`concreteGrammar.ts`, `ebnfInverse.ts` and `parser.ts` are over 1100 lines each: do not read them whole. Grep for `nodeText`, `requiredPart`, `legacyRequiredParts`, `ruled`, `bracketed` and the record search, and read windows of 40 to 60 lines.

## COME

Read first: `CLAUDE.md`, then the report sections named above.

Tests, in `requiredRepeats.test.ts`:

- A1 and A2 on the fixtures and the 200 seeds (`ebnfInverse.test.ts`, by `-t`): failing seeds {133} before and after;
- an old stored text with `{parts+=Part (* 1..* *)}` gives the same metamodel and the same record (byte-equal) as before slice 1; the same language printed in the new form gives the same metamodel;
- a model whose 1..* block part is missing reads back with an error naming the feature; a 0..* part missing reads clean as today;
- the corpus of the discovery: count the texts whose print changes in this slice, and for those, old form records byte-equal to pre-slice, new form records canonically equal (report both counts);
- `tiny4.ebnf` and the other old-form fixtures still give their pre-slice records (test (f) of slice 1);
- the two Pascal repetitions with a terminator of the seeds, in the new print, read back as one feature of bounds 1..*;
- `npx vitest run src/model/opsem`.

Four mutations, each applied, seen red on a named test, and reverted: print `item {item}` for 2..* too; skip the canonical form of `ruled` (old repetitions lose their record); leave `requiredPart` unchanged (a model without the part reads clean); read `S {S}` only when `S` is a single assignment (the terminator case reads two features).

Gates: typecheck; the files above, each by file; then every other test file under `frontend/src/codegen/textual/__tests__/` and `frontend/src/codegen/textual/ui/__tests__/`, one file at a time or in small groups (slice 1 missed two tests that pinned the old print because its lane ran only the named files). Never the whole suite; never `ebnfDelta.test.ts` whole (it times out under load): run it in `-t` groups. Check uptime before the longer files; above a load of 20 wait a minute and run again: a 15 s timeout under load is not a failure.

No probe in the app: only the printed EBNF changes.

Docs: append to R-TXT-119 one sentence for this slice (the printer prints one or more as `item {item}`; a part holding a repetition of lower bound 1 or more is required for the parser). Log entry through the inbox of the log-entry skill.

Commits, one per step, `git add` of the specific files only, never `git add .`: the tests that pin today's records; the printer with its tests; the parser with its test; the legacy and canonical form with their tests; tests updated by the sweep; the docs line; the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. If the context is past half after the printer commit, write the docs, the log entry and the Status flip before the mutations.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop. If a measure shows an old-form text losing its record and the fix needs a mechanism this prompt does not name, commit nothing more of the printer and stop with Outcome: question.

## Report

Open with `[P-2026-12-13-0608 . session <id>]`. Then: the rules of `tiny.ebnf` or another fixture with a 1..* part, old and new form, in a code block; the corpus counts; the failing seeds of A1 before and after; the sweep table (file, tests, red before, red after); the four mutations with the test that caught each; files outside the list and why; the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-13_ebnf_required_parts.md` (sections 0, 7, 9, 11)
- `docs/decisions.md` rows R-TXT-5, R-TXT-62, R-TXT-97, R-TXT-118, R-TXT-119
- `docs/prompts/claude_2026-12-13_0150_prompt_ebnf_required_parts_1.md`, `claude_2026-12-13_0415_prompt_ebnf_required_parts_1_tests.md`, `claude_2026-12-13_0458_prompt_ebnf_required_parts_2.md`
- After this slice, not in this lane: slice 4 (`tiny4.ebnf` to the new form, spec prose)
