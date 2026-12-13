# Prompt for Claude Code: EBNF required parts, slice 1 follow-up, two tests still pinned to the bracketed print

Prompt-ID: P-2026-12-13-0415
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, tests only)
Front: codegen
Depends: P-2026-12-13-0150 (slice 1, merged on the trunk as 62d81d660)
Request: Alfonso, 2026-12-13 about 01:00 (his words kept locally by lane-run)

## COSA

Slice 1 (rows R-TXT-118 and R-TXT-119) makes the EBNF printer print a required part bare. Its lane ran the test files its prompt named; the merge ran the whole suite and found two more tests of `src/codegen/textual` that assert the old bracketed print. Rerun alone at low load they fail in a few milliseconds, so they are not timeouts:

- `frontend/src/codegen/textual/__tests__/blockTokens.test.ts`, test `P5: the prefix goes before the class keyword with its own origin, prints and reads back` (line about 649): it expects the line of `Program` to read `[name=NAME (* 1 *)]`; the printer now prints `name=NAME`.
- `frontend/src/codegen/textual/__tests__/ebnfParse.test.ts`, test `typed references and bounds (R-TXT-61, R-TXT-62) attach to the assignment they follow` (line about 221): it expects the bounds comment `{ lower: 1, upper: 1 }` on `Sys.name` and `Sys.main`; in the new form a required single part carries no bounds comment.

The behaviour is the intended one. Update the two tests so that each keeps what it was written to check:

1. `blockTokens` P5 checks where the head prefix goes: expect the new line (the part bare). Nothing else in that test changes.
2. `ebnfParse` checks that a comment attaches to the assignment it follows. Keep that check alive by printing this fixture with the `bracketed` print option of slice 1 (the printer as it was before the slice), so the four bounds comments are still there to attach; then add the same rule printed in the default form and assert what it carries now: no comment on `Sys.name`, the type only on `Sys.main`, the bounds `1..*` still on `Sys.parts` (repetitions are slice 3), none on `Sys.width`. Measure each value before writing it: do not guess what the printer gives.

Then run every test file under `frontend/src/codegen/textual/__tests__/` and `frontend/src/codegen/textual/ui/__tests__/`, one file at a time or in small groups (not `ebnfDelta.test.ts` whole: run its cases by `-t` in groups), to find any other test that still pins the old print. A red that takes more than a few seconds under a load above 20 is rerun at low load before it counts. Fix only tests that pin the old print, the same way; a red with any other cause is reported, not fixed.

## DOVE

- `frontend/src/codegen/textual/__tests__/blockTokens.test.ts`
- `frontend/src/codegen/textual/__tests__/ebnfParse.test.ts`
- any other test file of `src/codegen/textual` found pinned to the old print (say which and why)

No product file changes. If a fix seems to need one, stop and ask. Check every path on the tree.

## COME

Read first: `CLAUDE.md`, the last entry of `docs/claude-code-log.md` (slice 1), rows R-TXT-118 and R-TXT-119 in `docs/decisions.md`, and how `requiredParts.test.ts` calls the `bracketed` print option.

One mutation, applied, seen red, reverted: in the `ebnfParse` test, print the fixture in the default form where it should be bracketed (must turn the attachment check red).

Gates: typecheck; the files you changed, each by file; the sweep above, with its result as a table (file, tests, red before, red after).

Log entry through the inbox of the log-entry skill. Commits: one per test file changed, `git add` of that file only; the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-13-0415 . session <id>]`. Then: the sweep table, the tests changed with one line each, the mutation and the test that caught it, the commit shas.

## RIFERIMENTI

- `docs/prompts/claude_2026-12-13_0150_prompt_ebnf_required_parts_1.md` (slice 1)
- `docs/decisions.md` rows R-TXT-61, R-TXT-62, R-TXT-118, R-TXT-119
