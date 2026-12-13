# Prompt for Claude Code: EBNF dialect, a required part is written without brackets, slice 2 (the import reads one or more)

Prompt-ID: P-2026-12-13-0458
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery and slice 1 are done and merged)
Front: codegen
Depends: P-2026-12-13-0150 (slice 1, merged)
Request: Alfonso, 2026-12-13 about 01:00 (his words kept locally by lane-run)

## COSA

Second slice of Phase 2 of `docs/discovery/discovery_2026-12-13_ebnf_required_parts.md` (section 9, paragraph Slice 2, is the specification; read sections 0, 2.1 and 9 first). Rows R-TXT-118 and R-TXT-119 (slice 1) are in `docs/decisions.md`: read them.

The decision of Alfonso: the form of a part says its multiplicity; one or more is written `f+=X {f+=X}`, with a separator `f+=X {kw f+=X}` (kw: a quoted literal). Today the import reads `f+=X {f+=X}` as two features of the same name, and the delta of an Apply does not notice (measured by the discovery on 20 texts). This slice makes the import read it as one feature of bounds 1..*. Reading only: no printed text changes in this slice (slice 3 makes the printer print it).

Two parts:

1. **One or more.** In `ebnfInverse.ts` (`occurrences`, and the list recogniser beside `bareListItem`): an assignment `f+=X` followed in the same sequence by a repetition `{f+=X}` or `{kw f+=X}`, with the same feature and the same value, is one occurrence of bounds 1..*. The list form `kw1 f+=X {kw2 f+=X} kw3` is accepted the same way. A repetition whose value differs (`f+=X {f+=Y}`) and a repeat that is not adjacent (`f+=X kw {f+=X}`) are not fused.
2. **A text that mixes both forms** (the question of slice 1, adopted by the chat as recommended): a text marked as old by `legacyRequiredParts` that finds no exact match against the bracketed print runs the new-print search once more on `legacyRequiredParts(text)`, which keeps every offset. Today such a text gets only the closest record, which is what broke a test of slice S6b. The second search runs only when the first one fails.

## DOVE

- `frontend/src/codegen/textual/ebnfInverse.ts`
- a new test file `frontend/src/codegen/textual/__tests__/requiredRepeats.test.ts`
- `frontend/src/codegen/textual/__tests__/requiredParts.test.ts` (only the mixed-text test of slice 1: its expectation changes from the closest record to the exact one)
- `docs/decisions.md` (one completion line appended to R-TXT-119; a new row only if you take a decision this prompt does not cover)

Four files. More than two files beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

`ebnfInverse.ts` is over 1100 lines: do not read it whole. Grep for `occurrences`, `bareListItem`, `legacyRequiredParts`, `IMPLIED` and the record search and read windows of 40 to 60 lines.

## COME

Read first: `CLAUDE.md`, the last two entries of `docs/claude-code-log.md` (slice 1), the report sections named above.

Tests, in `requiredRepeats.test.ts`:

- the small languages of the discovery probe (`kw {ps+=P {ps+=P}} kw` as a block, `kw vs+=INT {kw vs+=INT} kw` as a list) give one feature of bounds 1..*;
- `f+=X {f+=Y}` gives two features as today; `f+=X kw {f+=X}` is not fused;
- the 27 seed repetitions and 54 seed lists, rewritten to the one-or-more form as the discovery probe did (`canon`), give the same metamodel as their old form in every text (the discovery measured 20 that differ today);
- the delta of an Apply from the old form `{ps+=P (* 1..* *)}` to the new form `ps+=P {ps+=P}` of the same language is empty;
- the mixed text: an old stored text with one rule rewritten in the new form gets the exact record of the new print, and its model reads and prints as before;
- every test of slice 1 (`requiredParts.test.ts`), `textual.test.ts`, `cascade.test.ts`, `lowerBound.test.ts`, `ebnfDiagnostics.test.ts`, `ebnfInverse.test.ts` (failing seeds: the set {133} before and after), and `npx vitest run src/model/opsem`.

Three mutations, each applied, seen red on a named test, and reverted: fuse also when the value of the repetition differs; drop the separator case; fuse a repeat that is not adjacent. Plus one on part 2: skip the second search (must kill the mixed-text test).

Gates: typecheck; the test files named above, each by file; then every other test file under `frontend/src/codegen/textual/__tests__/` and `frontend/src/codegen/textual/ui/__tests__/`, one file at a time or in small groups (slice 1 missed two tests that pinned the old print because its lane ran only the named files). Never the whole suite; never `ebnfDelta.test.ts` whole (it times out under load): run the cases you need with `-t`. Check uptime before the longer files; above a load of 20 wait a minute and run again: a 15 s timeout under load is not a failure.

No probe in the app: nothing in the UI changes.

Docs: append to R-TXT-119 one sentence for this slice (the import reads one or more as 1..*; a mixed text runs the new search once more). Log entry through the inbox of the log-entry skill.

Commits, one per step, `git add` of the specific files only, never `git add .`: the tests that pin today's behaviour where it must not change; part 1 with its tests; part 2 with its test; the docs line; the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. If the context is past half after part 1, write the docs, the log entry and the Status flip before the mutations.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-13-0458 . session <id>]`. Then: the count of seed texts whose metamodel differs between the old and the new one-or-more form, before and after; the failing seeds of A1 before and after; test counts; the four mutations with the test that caught each; files outside the list and why; the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-13_ebnf_required_parts.md` (sections 0, 2.1, 9, 11)
- `docs/decisions.md` rows R-TXT-62, R-TXT-118, R-TXT-119
- `docs/prompts/claude_2026-12-13_0150_prompt_ebnf_required_parts_1.md` (slice 1)
- After this slice, not in this lane: slice 3 (the printer prints one or more, and the parser takes a part holding a repetition of lower bound 1 or more as required), slice 4 (`tiny4.ebnf` and spec prose)
