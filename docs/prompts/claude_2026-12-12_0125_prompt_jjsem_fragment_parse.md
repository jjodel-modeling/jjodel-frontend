# Prompt for Claude Code: JjSem fragment form, slice S1, parse the form

Prompt-ID: P-2026-12-12-0125
Chat: C-2026-12-10-2336
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-0036 (discovery, report docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md)
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (Alfonso's words kept locally by lane-run)

## COSA

First slice of the fragment form of JjSem (report section 9.3, row S1): the parser reads the form and keeps spans. Nothing is desugared, checked or compiled yet; a text with fragments parses to declarations and nothing else in the pipeline looks at them. What a user sees does not change.

Alfonso delegated the design to the chat on 2026-12-12 (00:30 and 00:48, lane auto). The chat adopts the twelve recommendations of report section 10.2. This lane also registers them (step 4).

## DOVE

Code, these three files only:

- `frontend/src/model/opsem/opsemTypes.ts`
- `frontend/src/model/opsem/opsemParse.ts`
- `frontend/src/model/opsem/__tests__/opsemParse.test.ts` (if the parser tests live under another name in `__tests__`, use that file; do not create a second one)

Docs: `docs/decisions.md` (new rows only, step 4), the log entry through the inbox of the log-entry skill, the Status line of this prompt.

If any other file must change for the build to pass (for instance an exhaustive switch over the declaration kind in `opsemCheck.ts` or `opsemCompile.ts`), make the smallest change that ignores the new kind, list it in the report, and do not go further. If more than two such files are needed, stop and ask.

Critical zone: none (report section 9.4).

## COME

Read first: `CLAUDE.md`, the last entries of `docs/claude-code-log.md`, report sections 2 (syntax), 4.1 to 4.4 (lists), 5.1 (named exits syntax), 7 (which spans editing needs), 9.

1. **Types.** Add the fragment declaration to `opsemTypes.ts`, additive only: a declaration kind `fragment` with class, binder, raised exits, and items. An item is either an arc (source, target, optional guard, effects) or a test (the binder, the tested expression, branches `true` and `false` each with a target and effects). Sources: `initial`, the binder, `final(slot)`, `E(slot)`. Targets: the binder, a slot, `final`, `done`, an exit name, a computed target `{ expr }`. Every node carries a span (start and end offsets in the source text, in the convention the file already uses for `at`): the fragment, each item, its source, target, guard, each effect, each branch. Existing types keep their shape.

2. **Parser.** Extend `opsemParse.ts` to the grammar of report section 2.2:
   - the head `fragment CLASS ID [raises ID {, ID}] { items }`;
   - items with no mandatory separator, `;` accepted and ignored;
   - guard in square brackets after the target, effects after `/` separated by commas (the effect separator `/` is ratified by Alfonso, 2026-12-12 01:08);
   - `test` items with `true` and `false` branches;
   - `initial` and `final` callable inside expressions, as `eval` is today;
   - the short form `start CLASS ID` only if the report section 2.2 defines it without ambiguity against today's `start`; otherwise leave `start` alone and say so.
   New keywords: `fragment`, `raises`, `test`, `initial`, `final`. New punctuation: `{`, `}`, `/`. `entry`, `next`, `exit` stay free identifiers: a text that uses them as names must parse exactly as today.
   Errors, as parse issues with a span, in the style of the existing ones: a guard or an effect on a structural arc (source `initial`, `final(slot)` or `E(slot)`); a `test` with a missing or repeated branch; an unclosed fragment. Error recovery: after an error inside a fragment, resume at the next declaration head, as the parser does today.
   Rule numbering of hand-written rules must not change.

3. **Tests** in the parser test file:
   - the full Tiny text of report section 2.3, copied as a string in the test, parses with no issue to the expected declarations: five fragments (Program, Block, Assign, While, If) with the expected items, sources, targets, effects and test branches, the `state` and `eval` declarations unchanged;
   - spans: for at least the While fragment, slicing the source text by the span of the fragment, of each item, of the test expression and of each target gives back exactly the written text;
   - a fragment with `raises`, a catch `break(w.body) -> final`, a guard `[x.[n] < 3]` and a computed target `{ initial(g.target) }` parses to the expected nodes;
   - each error above gives one issue with the expected span, and the declarations after it are still parsed;
   - every existing `.opsem` fixture under `frontend/src/model/opsem` parses to the same result as before this change (compare against the parse before the change, taken at the start of the lane; a test that asserts no issues and the same declaration counts and rule numbers is enough);
   - a text using `entry`, `next`, `exit` as attribute names parses as today.
   Mutations: break the parser in three places (drop the structural-arc check, swap the two test branches, shift a span by one) and confirm a test fails each time; report which. Remove the mutations.

4. **Decisions.** Add rows R-OPS-25 onward to `docs/decisions.md`, after R-OPS-24, one row per answer of report section 10.2, in its order, each one or two sentences stating the answer, with the report as evidence. Before writing, check the highest R-OPS number in the file and continue from it.
   Header format, exactly, standard fields only, nothing else inside the parentheses:
   `(2026-12-12, provisional, unattended, evidence: read, verified: none, reversible: trunk).`
   then the sentence: Decided by the chat C-2026-12-10-2336 on the delegation of Alfonso of 2026-12-12, who keeps a veto; registered by P-2026-12-12-0125.
   Exception, the row for question 12 (effect separator `/`): header `(2026-12-12, ratified by Alfonso 2026-12-12 01:08, registered by P-2026-12-12-0125, evidence: read, verified: none, reversible: trunk).`, the form R-OPS-14 uses.
   `verified:` accepts only `agent`, `none` or `probe`. Use `evidence: measured` only for rows whose claim the report measured (questions 2 and 3 are read; the desugaring equality behind question 1 is measured).
   Question 6 amends R-OPS-14 and R-OPS-17. Do not edit those two rows: the new row says which row it amends and in which wording (report section 10.2, question 6). If the registry has a convention for amendments (look at how an earlier row amends another), follow it.
   Run the registry tests (`decisionsQuery`, `docsDigest`) after the edit; they must pass.

5. **Gates.** Typecheck; the opsem tests (`npx vitest run src/model/opsem`); the two registry tests. Do not run the whole suite: the merge does. Do not run `ebnfDelta`.

6. **Commits**, one per step, `git add` of the specific files only, never `git add .`: types and parser with tests (one or two commits), decisions, log entry and Status flip. Commit after each step so that a context ceiling loses nothing.

Context: this lane is small; if the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-0125 . session <id>]`. Then: what parses, the test count, the three mutations and which test caught each, any file outside the three touched and why, what you decided on `start`, the R-OPS numbers written, the commit shas. Questions for Alfonso or the chat with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 2, 4, 5.1, 7, 9, 10.2
- `frontend/src/model/opsem/fixtures/tiny2/tiny2.opsem`
- `docs/decisions.md` rows R-OPS-13 to R-OPS-24
- Next slice, not in this lane: S2 desugar Tiny (the gate: same OlProgram as tiny2.opsem)
