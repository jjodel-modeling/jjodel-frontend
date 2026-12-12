# Prompt for Claude Code: JjSem fragment form, slice S6b, the form uses owner equations

Prompt-ID: P-2026-12-12-1328
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-1305 (slice S6a, owner equations in the core, merged)
Request: Alfonso, 2026-12-12 11:54 (his words kept locally by lane-run)

## COSA

Second half of slice S6 of the fragment form (report `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md`, section 3.1 case 1, section 9.3 row S6; decisions R-OPS-25 and R-OPS-37). The core now has owner equations `attr NAME(CLASS x . feature [child]) = expr`. This slice makes the fragment form use them where today the desugarer answers `fragment-unsupported ... needs owner equations, not supported yet`:

1. **An owner that wires two slots differently.** A `for (init; cond; step) body`: the final of `body` goes to `step`, the final of `step` and of `init` to the position. The same for a named exit that one slot catches and another passes, or that two slots catch with different targets.
2. **The Fragments model** (`opsemFragments.ts`) reads owner equations where it derives a fragment from hand-written equations (a rule text such as `tiny2.owner.opsem`), and resolves the composition through them.

Not in this slice: a hand-written owner of fragment-style children (report 3.1 case 2). It would write `attr final(D d . f) = ...` by hand, and `final` is reserved in the text by R-OPS-30, which Alfonso ratified: the parser keeps refusing it, and the question is parked for him. The desugarer builds its `final` owner equations as declarations, not as text, so it is not concerned. If today's desugarer has a message for a hand-written class that owns fragment-style children, leave it as it is.

## DOVE

- `frontend/src/model/opsem/opsemDesugar.ts`
- `frontend/src/model/opsem/__tests__/opsemDesugar.test.ts`
- `frontend/src/model/opsem/opsemFragments.ts`
- `frontend/src/model/opsem/__tests__/opsemFragments.test.ts`
- new folder `frontend/src/model/opsem/__tests__/fixtures/tiny4/` with four files:
  - `tiny4.ebnf`: `tiny3.ebnf` plus a `For` statement with four parts, `init` and `step` typed by `Stmt_`, `cond` by `Expr_`, `body` by `Stmt_`, written in the conventions of the other rules of that grammar, and added to `Stmt_`
  - `tiny4.frag.opsem`: `tiny3.frag.opsem` plus the fragment of `For` below
  - `tiny4.opsem`: the same semantics hand-written in the core as `tiny3.opsem` is (its own attribute name for the final, since `final` cannot be written by hand), with owner equations written by hand where the desugarer generates them
  - `for4.tiny`: a `for` whose body is a block with a `continue` inside an `if` and a `break` inside another `if`, one statement after the loop, and a second `for` nested in a `while` with a `break` in its `step` slot

Eight files. More than two beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

The fragment of `For`:

```
fragment For f {
  initial -> f.init                 -- entered through init; the position f is the test
  final(f.init) -> f
  f -> test eval(f.cond) {
    true  -> f.body
    false -> final
  }
  final(f.body) -> f.step
  final(f.step) -> f
  break(f.body)    -> final         -- caught on the body only
  continue(f.body) -> f.step        -- a continue runs the step, not the test
}
```

## COME

Read first: `CLAUDE.md`, the last entries of `docs/claude-code-log.md` (the entries of P-2026-12-12-1205 and P-2026-12-12-1305), report sections 3.1, 3.2, 4, 5, row R-OPS-37 of `docs/decisions.md` (owner equations, slice S6a), `opsemDesugar.ts` whole (`wire`, the exit arms, the two places that report `needs owner equations`), and in `opsemFragments.ts` the symbolic evaluation of a call and the chase of the composition (`resolve`).

- **When the desugarer uses an owner equation.** Only where it reports unsupported today. A fragment whose control slots agree keeps the arm of the generated `case s.owner` it gets today: the generated core of `tiny2.frag.opsem` and `tiny3.frag.opsem` does not change by one character, and the S2 and S5 gates stay untouched. A fragment whose single slots disagree on the final gets one owner equation `attr final(C x . f) = [[T]]` per wiring item and no arm of `final` for its class. For an exit `E`: a catch on a slot that the other slots do not share becomes `attr E(C x . f) = [[T]]`; the slots that pass keep the pass-through arm `C x: E(x)`.
- **A list slot beside a single slot wired differently.** The element equation of the list becomes an owner equation with the child binder (`attr final(C x . f s) = case s.following of K t: initial(t) ; else: final(x.f)`), the block equation stays the arm it is. Two list slots of one owner wired differently stay `fragment-unsupported`, with a message that names the reason (a block has no owner equation yet).
- **Origin map.** Every generated owner equation enters the origin map. `opsemArmKey` has no place for a feature: add an optional parameter or a second key function, additive, and say which. Existing keys do not change.
- **`opsemFragments.ts`.** A written fragment with slots wired differently is read as written, as any written fragment (it must stop being marked `unsupported` for this reason). A derived fragment (hand-written class) reads the owner equations of its class as the wiring of its slots, the same way it reads the arms of a `case s.owner` today. The chase of the composition resolves the attribute of a child through an owner equation of its owner before the class equations, as the compiler does. A fragment with named exits stays `unsupported` in this model: reading and drawing exits waits for a decision on the notation.

Tests:

- **The gate of this slice**, in `opsemDesugar.test.ts`: `tiny4.frag.opsem` and `tiny4.opsem` compile to deeply equal `OlProgram`s on `for4.tiny`, on `loop3.tiny` and on `gcd2.tiny`, under the comparison S2 uses.
- On `for4.tiny`, by the operations of the compiled program: the last statement of the body goes to the initial of the step; the step goes to the `for` position; the `continue` goes to the initial of the step; the `break` in the body goes to the statement after the loop; the `break` in the step slot of the nested `for` is not caught by that `for` and leaves the enclosing `while`.
- The generated core of `tiny2.frag.opsem` and of `tiny3.frag.opsem` is the same as before this slice (compare the desugared specs, or their printed text, with the ones of the trunk).
- A list slot beside a single slot wired differently (an inline semantics): the elements chain, the last goes where the list is wired, the single slot where it is wired.
- Two list slots wired differently: `fragment-unsupported` with the new message.
- `opsemFragments.test.ts`: on an inline text with the fragment of `For` without its two catches, the card of `For` has the wiring as written and is not `unsupported`; the cross-check of the composition against the compiled program (R-OPS-13) passes on a small model with a `for`. On `tiny2.owner.opsem` (slice S6a) the derived fragments are the ones derived from `tiny2.opsem`, with no ghost, and the cross-check passes on gcd2 and gcd2_free.
- Every existing opsem test passes.

Three mutations, each applied, seen red on a named test, and reverted: send the final of `body` to the `for` position instead of the step; drop the owner equation of the `break` catch (so the class arm passes it on); in `opsemFragments.ts` resolve by class equations before owner equations. Report the test that caught each.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. No decision rows unless you take a decision that the rows R-OPS-21 onward and this prompt do not cover; then one provisional row with the next free R-OPS number (check with grep), header `(2026-12-12, provisional, unattended, evidence: measured, verified: agent, reversible: trunk).` (`verified:` accepts only `agent`, `none`, `probe`). Do not amend ratified rows (R-OPS-30, R-OPS-36) and do not make the parser accept `final` or `initial` as an attribute name.

Commits, one per step, `git add` of the specific files only, never `git add .`: the fixtures with the gate test, red; the desugarer on single slots, gate green; the list case; `opsemFragments.ts` with its tests; the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. If the context is past half when the code is committed, write the log entry and the Status flip before the mutations.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-1328 . session <id>]`. Then: the desugared core of the `For` fragment as text, the key of an owner equation in the origin map, what stays unsupported, test counts (before, after), the three mutations with the test that caught each, files outside the list and why, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 3.1, 3.2, 4, 5, 9.3
- `docs/decisions.md` rows R-OPS-13, R-OPS-22, R-OPS-25, R-OPS-27, R-OPS-30, R-OPS-34, R-OPS-37
- `docs/prompts/claude_2026-12-12_1305_prompt_jjsem_owner_equations.md` (slice S6a) and `claude_2026-12-12_1205_prompt_jjsem_fragment_exits.md` (slice S5)
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/` and `tiny3/`
- Next slice, not in this lane: S7, Monaco
