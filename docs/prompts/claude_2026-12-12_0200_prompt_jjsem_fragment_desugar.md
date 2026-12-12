# Prompt for Claude Code: JjSem fragment form, slice S2, desugar Tiny (the gate)

Prompt-ID: P-2026-12-12-0200
Chat: C-2026-12-10-2336
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-0125 (slice S1, the parser of the fragment form, merged)
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (Alfonso's words kept locally by lane-run)

## COSA

Second slice of the fragment form of JjSem (report docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md, section 9.3, row S2). A new module desugars fragment declarations into core declarations (`attr`, `rule`, `start`) between parse and check, so that a semantics written in fragments compiles through the existing pipeline unchanged.

This slice is the gate of the whole plan: Tiny written in fragments must compile to the same `OlProgram` as `fixtures/tiny2/tiny2.opsem`. If the equality cannot be reached, stop, do not weaken the test, and report where the two programs differ. Nothing after this slice starts unless it holds.

Scope is what Tiny needs: the default initial, steps with guards and effects, `test` items, single-slot wiring `final(x.f) -> T`, list slots with implicit sequential flow, the frame (`Program`), `done`. Out of this slice: named exits (`raises`, catches), computed targets `{ expr }`, inheritance between fragments, owner equations. A fragment that uses one of these gets one diagnostic from the desugarer saying the construct is not supported yet, with the span of the item; it must not crash and must not be silently dropped.

## DOVE

- new `frontend/src/model/opsem/opsemDesugar.ts`
- `frontend/src/model/opsem/opsemCompile.ts` (the smallest change that runs the desugarer before the check; if the pipeline entry that composes parse, check and compile lives in another file, change that one instead and say so)
- new fixture `frontend/src/model/opsem/fixtures/tiny2/tiny2.frag.opsem` (the text of report section 2.3)
- new `frontend/src/model/opsem/__tests__/opsemDesugar.test.ts`
- the test file of the tiny2 oracle (`tiny2.oracle.test.ts` or the name it has), only to run it on the fragment text too
- `opsemTypes.ts` only for additive types the desugarer needs

Docs: log entry through the inbox of the log-entry skill. No new decision rows unless you take a decision the report does not cover; then one provisional row, header standard fields only: `(2026-12-12, provisional, unattended, evidence: measured, verified: none, reversible: trunk).` (`verified:` accepts only `agent`, `none`, `probe`).

More than two files beyond this list: stop and ask. Critical zone: none.

## COME

Read first: `CLAUDE.md`, the last entries of `docs/claude-code-log.md`, report sections 3 (desugaring, with the measured scratch test of 3.3), 4 (lists), 9.2, and the fragment types S1 added to `opsemTypes.ts`.

1. **Desugarer.** A pure function from the parsed declarations to parsed declarations plus diagnostics: fragments out, core declarations in, everything else untouched and in place. Follow report section 3: steps become rules in text order; wirings become arms of one generated `final` attribute on the control class (`case s.owner`); a list slot gives one `initial`/`final` pair with implicit sequential flow and an empty list passed through; the default initial of a position class is the position. Every generated declaration carries the `at` or span of the item it comes from, so diagnostics of the checker land on written text. Rule numbers: generated rules take numbers in text order together with hand-written ones, as report section 3.2 says; the Tiny fragment text is written so that the numbers equal those of `tiny2.opsem`.
   Names of generated attributes must not collide with names a user wrote: check, and report a diagnostic on collision. One style per class (F1): a class with both a fragment and hand-written rules is a diagnostic.

2. **Pipeline.** Run the desugarer after parse and before check wherever the opsem pipeline is composed. A text without fragments must go through byte-identical: same declarations, same diagnostics, same `OlProgram`.

3. **Tests** in `opsemDesugar.test.ts`:
   - the gate: `tiny2.frag.opsem` and `tiny2.opsem`, each compiled against the tiny2 metamodel with `gcd2.tiny`, with `gcd2_free.tiny` and with the inline model the existing tests use, give deeply equal `OlProgram`s (positions, operations with names, guards, writes, initial state). Compare the whole program, not counts;
   - the desugared declarations of `tiny2.frag.opsem`, printed or structurally compared, are the expected `attr` and `rule` set of report section 3;
   - an empty `Block` passes through; a `While` whose body is an empty block loops on the test;
   - a text without fragments is unchanged by the desugarer (the two existing fixtures);
   - each unsupported construct (raises, a catch, a computed target) gives one diagnostic with the item's span;
   - a class with a fragment and a hand-written rule gives the F1 diagnostic.
   The tiny2 oracle test runs on the fragment text too and passes.
   Mutations: three in the desugarer (drop the loop-back wiring of While, swap the test branches, emit rules in reverse order); the gate must fail each time. Report which test caught each; restore the file.

4. **Gates.** Typecheck; `npx vitest run src/model/opsem`; the Fragments cross-check tests must stay green (they read the core). Do not run the whole suite or `ebnfDelta`.

5. **Commits**, one per step, `git add` of the specific files only, never `git add .`: desugarer with its tests, pipeline hook with the oracle, log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here; no skill needed).

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-0200 . session <id>]`. Then: whether the gate holds, on which models; the generated declarations for While, as text; test counts; the three mutations; files touched outside the list and why; the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 2.3, 3, 4, 9
- `frontend/src/model/opsem/fixtures/tiny2/` (`tiny2.opsem`, `tiny2.ebnf`, `gcd2.tiny`, `gcd2_free.tiny`)
- `docs/decisions.md` rows R-OPS-25 to R-OPS-36
- Next slice, not in this lane: S3, the Fragments view reads the form
