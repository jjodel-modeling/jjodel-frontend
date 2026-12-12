# Prompt for Claude Code: JjSem fragment form, slice S3, the Fragments view reads the form

Prompt-ID: P-2026-12-12-1050
Chat: C-2026-12-10-2336
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-0200 (slice S2, desugaring, merged as 907bca3cc); R-OPS-30 ratified by Alfonso on 2026-12-12 10:35
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (Alfonso's words kept locally by lane-run)

## COSA

Third slice of the fragment form of JjSem (report docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md, section 9.3, row S3). Today `opsemFragments.ts` derives the fragments of a semantics from its `rule` and `attr` declarations with a symbolic evaluator. When a class has a written fragment, the module must read that fragment instead: its items are the edges, as written, with no ghost node and no symbolic evaluation. Classes without a written fragment keep today's derivation, so a hand-written semantics (`tiny2.opsem`) gives exactly the result of today, and a mixed semantics works class by class (premise F1: one style per class).

This slice is the model only. The React view (`OpsemGraphView.tsx`) and what is drawn (initial dot, bull's eye, the test pill) are slice S4: do not touch them. The view must keep rendering whatever this module returns without crashing; if the existing fragment type cannot carry a written fragment without a breaking change, extend it with optional fields and say so.

Also in this slice, adopted from the S2 report: the desugarer returns an origin map, as an optional field of its result, from each generated declaration (rule number or generated attribute arm) to the fragment item it came from (class, item index, span). The two rules of a `test` item share one origin.

## DOVE

- `frontend/src/model/opsem/opsemFragments.ts`
- `frontend/src/model/opsem/__tests__/opsemFragments.test.ts`
- `frontend/src/model/opsem/opsemDesugar.ts` and `frontend/src/model/opsem/__tests__/opsemDesugar.test.ts` (the origin map only)
- `frontend/src/model/opsem/opsemTypes.ts` only for additive, optional fields

Docs: log entry through the inbox of the log-entry skill. No decision rows unless you take a decision the report and R-OPS-22..36 do not cover; then one provisional row with the header `(2026-12-12, provisional, unattended, evidence: measured, verified: none, reversible: trunk).` (`verified:` accepts only `agent`, `none`, `probe`).

More than two files beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it; the tiny2 fixtures are under `frontend/src/model/opsem/__tests__/fixtures/tiny2/`.

## COME

Read first: `CLAUDE.md`, the last entries of `docs/claude-code-log.md`, report sections 2, 3, 4, 9.1, 9.2, the rows R-OPS-22 to R-OPS-36 of `docs/decisions.md`, and `opsemFragments.ts` whole. Note that `lintOpsem` returns the parsed spec with its fragments (not the desugared core): that spec is the input for the written fragments.

1. **Origin map** in `opsemDesugar.ts`: optional field on the result, built while desugaring, no change to the generated declarations. Tests: on `tiny2.frag.opsem` every generated rule and every generated arm has an origin; the two rules of the While test share it; a text without fragments gives an empty map. The S2 gate must stay green and untouched.

2. **Reading written fragments** in `opsemFragments.ts`: for a class with a written fragment, build its fragment from the items: the initial, the position, the slots it mentions, steps with their guard and effects, test items (one node for the test with its two branches; if today's type has no such node, represent it with an optional field so that S4 can draw the pill, and keep the two rule lines available as today), structural arcs from `final(slot)`, the final, `done`. Rule lines and rule numbers shown for a written fragment come from the origin map, so they are the numbers of the compiled program. Named exits and computed targets are out of scope as in S2: a fragment using them is reported as not supported, not half-read.

3. **Composition and cross-check.** The composition of fragments over a model (the function the cross-check of R-OPS-13 uses) must work on written fragments too, and its result must equal `opsemGraph` of the compiled program. Tests in `opsemFragments.test.ts`:
   - `tiny2.frag.opsem`: five fragments read as written (Program as a frame, Block, Assign, While, If), expected nodes and edges spelled out for While and If, zero ghost nodes;
   - the cross-check passes on `gcd2.tiny`, `gcd2_free.tiny` and the inline model the existing tests use, for the fragment text;
   - the composition of the fragment text equals the composition of `tiny2.opsem` on the same three models (same positions, same solid edges with the same residues, same dashed edges), up to what differs by construction; list any difference in the report instead of hiding it in the comparison;
   - every existing test of the file passes unchanged: a hand-written semantics gives today's result;
   - a mixed text (one class with a fragment, the others hand-written) is read class by class, if the desugarer accepts that text; if it does not, say why.
   Mutations: three in the reading code (drop the loop-back of While, swap the branches of a test, read a structural arc as a step); the tests must fail each time. Report which; restore the file.

4. **Gates.** Typecheck; `npx vitest run src/model/opsem`; the tests of `frontend/src/codegen/textual/ui` that render the Fragments view, if any, must stay green. Do not run the whole suite or `ebnfDelta`.

5. **Commits**, one per step, `git add` of the specific files only, never `git add .`: origin map with tests, reading with tests, log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here).

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-1050 . session <id>]`. Then: what a written fragment reads to (While, as a list of nodes and edges); whether the cross-check and the equality with `tiny2.opsem` hold and on which models; what changes for the React view, if anything; test counts; the three mutations; files outside the list and why; the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 2, 3, 4, 9
- `docs/decisions.md` rows R-OPS-13, R-OPS-22 to R-OPS-36 (R-OPS-30 ratified)
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/` (`tiny2.opsem`, `tiny2.frag.opsem`, `gcd2.tiny`, `gcd2_free.tiny`)
- Next slice, not in this lane: S4, the views draw the form (initial dot, bull's eye, test pill)
