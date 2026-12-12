# Prompt for Claude Code: JjSem fragment form, slice S5, named exits

Prompt-ID: P-2026-12-12-1205
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-1110 (slice S4, the views draw the form, merged)
Request: Alfonso, 2026-12-12 11:54 (his words kept locally by lane-run)

## COSA

Fifth slice of the fragment form of JjSem (report `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md`, section 5 and section 9.3 row S5). The desugarer accepts named exits, which today get a `fragment-unsupported` diagnostic:

1. **Raising.** `fragment Break b raises break { b -> break }`: the step `x -> E`, with `E` in the `raises` list of the same fragment, becomes `rule C x: pc = x -> pc := E(x)` (guard and effects as for any step).
2. **Catch.** `E(x.f) -> T` in the fragment of an owner becomes the arm `C x: [[T]]` of one generated equation `attr E(K s) = case s.owner of ...`, `K` the control class. A catch is a structural arc: no guard, no effect.
3. **Implicit pass-through.** A fragment on a control class that has a control-typed slot and no catch of `E` on it gets the arm `C x: E(x)`. Nothing is written for it. A frame (a class that is not a control class, such as `Program`) gets no arm: an exit that reaches it is uncaught.
4. **Language check, a warning** (report 5.3): over the containment graph of the metamodel classes, for each raised exit, walk upward from the raising class through classes that pass it; if the walk reaches the frame class or a class nobody contains, one warning on the `raises` head, naming the exit, the raising class and one shortest path, in the wording of the report: `'break' can escape from Break through Block, If, Program`. A warning never stops `lintOpsem`, `compileOpsem` or the views.
5. **Program check, an error per instance** (report 5.3, the second way): per instance of a raising class whose walk of the owners in the model ends without a catch, one error with its own message that names the exit and the instance: `uncaught 'break' from <id> (line <n> of the model): no enclosing fragment catches it`. Leave out the parenthesis if a `TextObject` carries no line. The generic `no-equation` of the generated equation must not be shown for that instance.

Out of this slice: `finally` (R-OPS-35), inheritance of fragments (R-OPS-32), owner equations (S6), computed targets, anything in the views. A fragment with named exits stays a `not drawn yet` card in the Fragments view; do not touch `opsemFragments.ts`, `opsemGraph.ts` or the `.tsx`.

## DOVE

- `frontend/src/model/opsem/opsemDesugar.ts` (points 1 to 5; the program check is an exported pure function of this file)
- `frontend/src/model/opsem/opsemCompile.ts` (only the call of the program check in `compileOpsem`, where the objects are known)
- `frontend/src/model/opsem/__tests__/opsemDesugar.test.ts`
- new folder `frontend/src/model/opsem/__tests__/fixtures/tiny3/` with five files:
  - `tiny3.ebnf`: `tiny2.ebnf` plus `Break ::= "break" ; (* extends Stmt *)`, `Continue ::= "continue" ; (* extends Stmt *)`, and both added to `Stmt_`
  - `tiny3.frag.opsem`: `tiny2.frag.opsem` plus the fragments of report 5.1 (Break, Continue, and While with its two catches)
  - `tiny3.opsem`: the same semantics hand-written in the core, that is `tiny2.opsem` plus the two rules and the two `attr` equations of report 5.2, with the names the desugarer generates
  - `loop3.tiny`: a loop that ends only through a `break` inside an `if` inside the block of a `while`, with a `continue` placed the same way, and one statement after the loop
  - `uncaught3.tiny`: a well-formed program with a `break` outside any loop

Eight files. More than two beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it (the fixtures live under `__tests__/fixtures/`).

## COME

Read first: `CLAUDE.md`, the last entries of `docs/claude-code-log.md`, report sections 2.2, 3.1, 5, `opsemDesugar.ts` whole, the fixtures of `tiny2/`, and how `opsemDesugar.test.ts` builds the equality gate of S2.

- **Names.** An exit name is declared by appearing in a `raises` list; several fragments may raise the same name. Errors of the language, each with its own code and message, on the span of the item or head: a target `E` that the fragment does not raise and that is not its binder; a catch of a name no fragment raises; a `raises E` whose fragment has no item raising it; an exit name equal to a keyword, to `done`, to a hand-written attribute or evaluator of the same semantics, or to the binder of a fragment that uses it.
- **Two slots of one owner that treat one exit differently** (one catches it, another passes it, or two catches with different targets): `fragment-unsupported`, in the wording used today for the final (`needs owner equations, not supported yet`). Slots that agree share one arm, as `If` does for `final`.
- **Lists.** A statement in a list slot has the owner of the list as `s.owner`, so the same arm serves single and list slots. An exit from inside a list leaves the list: it never goes on to the following element.
- **Arms** sorted most specific owner first, then text order, as for `final`. Every generated rule, equation and arm carries the `at` of the item it comes from, and enters the origin map with the same keys S3 defined (`opsemArmKey(E, false, cls)`); a pass-through arm has the fragment head as origin. `OPSEM_GENERATED_ATTRS` stays the constant it is; export the list of exit names of a desugared spec in the result as a new optional field, so a later slice can tell generated exit attributes from hand-written ones.
- **Mixed style** (report 3.2): a hand-written rule may write `pc := E(x)` when a fragment raises `E`; a hand-written owner of fragment-style children cannot add an arm until S6. Do not build anything for it; one test that the first works is enough.

Tests, in `opsemDesugar.test.ts`:

- **The gate of this slice.** `tiny3.frag.opsem` and `tiny3.opsem` compile to deeply equal `OlProgram`s on `loop3.tiny` and on `gcd2.tiny` (from `tiny2/`), under the same comparison S2 uses.
- On `loop3.tiny`: the operation of the `break` instance has the target the report predicts (the position after the loop, through `If`, `Block` and the catch of `While`), the operation of the `continue` instance targets the `While` position.
- `tiny2.frag.opsem` and `tiny2.opsem` keep desugaring and compiling exactly as before (the S2 gate untouched).
- The language warning on `tiny3.frag.opsem`: one per raised exit, severity `warning`, the message and the span; `lintOpsem` returns no error; `compileOpsem` on `loop3.tiny` succeeds with the warnings present.
- The program error on `uncaught3.tiny`: one error per uncaught instance, its code and message, and no `no-equation` for it.
- One test per language error listed under Names, and one for the two-slot case.
- The origin map has an entry for the raising rule and for each catch and pass-through arm.

Three mutations, each applied, seen red on a named test, and reverted: drop the pass-through arms; swap the target of the `break` catch of `While`; skip the program check. Report test name and failure for each.

Gates: typecheck; `npx vitest run src/model/opsem`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. No decision rows unless you take a decision that R-OPS-21..36 and this prompt do not cover; then one provisional row with the next free R-OPS number (check with grep), header `(2026-12-12, provisional, unattended, evidence: measured, verified: agent, reversible: trunk).` (`verified:` accepts only `agent`, `none`, `probe`). Do not amend R-OPS-30 or R-OPS-36: Alfonso ratified them.

Commits, one per step, `git add` of the specific files only, never `git add .`: the fixtures with the failing gate test; raising, catches and pass-through with the gate green; the language warning and the name errors; the program check with its hook in `opsemCompile.ts`; the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here).

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-1205 . session <id>]`. Then: the desugared core of the three changed fragments as text, the warning and the error as produced, the diagnostic codes added, test counts (before, after), the three mutations with the test that caught each, files outside the list and why, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 2.2, 3.1, 3.2, 5, 9.3
- `docs/decisions.md` rows R-OPS-21 to R-OPS-36
- `docs/prompts/claude_2026-12-12_0200_prompt_jjsem_fragment_desugar.md` if present (slice S2), and `claude_2026-12-12_1050_prompt_jjsem_fragment_read.md` (the origin map)
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/`
- Next slice, not in this lane: the origin map passed to `opsemGraph` for the Model view tooltips, then S6 owner equations
