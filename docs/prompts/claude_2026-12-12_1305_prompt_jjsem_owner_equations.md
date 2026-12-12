# Prompt for Claude Code: JjSem slice S6a, owner equations in the core

Prompt-ID: P-2026-12-12-1305
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-1241 (slice S5b, merged)
Request: Alfonso, 2026-12-12 11:54 (his words kept locally by lane-run)

## COSA

First half of slice S6 of the fragment form (report `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md`, section 3.1 cure (a), section 9.3 row S6; decision R-OPS-25). The core of JjSem gains **owner equations**: an attribute equation keyed by the owner and the slot, as an inherited attribute of an attribute grammar is defined by the parent.

```
attr final(For f . step) = f                    -- the final of whatever sits in f.step
attr next(Block k . stmts s) = s.following ?? next(k)   -- the element after s, or the next of the block
```

1. **Syntax.** `attr NAME ( CLASS BINDER . FEATURE [CHILD] ) = expr`. `BINDER` is the owner; the optional `CHILD` binds the object sitting in the slot (needed in a list slot, where the value depends on the element). `block` and a slot do not combine in this slice: `attr f(block C x . g)` is a syntax error with its own message.
2. **Lookup.** A call `NAME(o)` on an object `o` looks first for an owner equation of `NAME` whose feature is the containment feature `o` sits in and whose class the owner of `o` conforms to; among several, the most specific owner class, ties to the first in the text. If one matches it is evaluated with the owner bound to `BINDER` (and `o` to `CHILD`). Only when none matches does the lookup go on to the equations by the class of `o`, exactly as today. A root object has no place, so only class equations apply to it. Calls on a block are unchanged.
3. **Check.** The class exists; the feature is a containment feature of the class, own or inherited (any containment, not only one typed by the control class); in the body `BINDER` has the class of the owner and `CHILD` the type of the feature (an object, also when the feature is many-valued). Two owner equations with the same name, class and feature are a `duplicate-equation`. An owner equation and a class equation of the same name coexist. An owner equation named as a state, an evaluator or a primitive gets the diagnostics a class equation gets today.
4. **Statics.** Wherever the compiler lists the attributes of a position (the `statics` of the compile result, R-OPS-20), a position has an equation of `NAME` also when an owner equation matches its place.

Out of this slice, for the next one (S6b): the desugarer still reports `fragment-unsupported` for two slots wired differently, and `opsemFragments.ts` does not read owner equations yet. Do not touch `opsemDesugar.ts`, `opsemFragments.ts`, `opsemGraph.ts` or the views.

## DOVE

- `frontend/src/model/opsem/opsemTypes.ts` (optional fields on the `attr` declaration: the slot, the child binder, their spans if the other nodes have spans; additive, rule 11 of `CLAUDE.md`)
- `frontend/src/model/opsem/opsemParse.ts`
- `frontend/src/model/opsem/opsemCheck.ts`
- `frontend/src/model/opsem/opsemCompile.ts`
- `frontend/src/model/opsem/__tests__/opsemParse.test.ts`
- `frontend/src/model/opsem/__tests__/opsemCheck.test.ts`
- `frontend/src/model/opsem/__tests__/opsemCompile.test.ts`
- new fixture `frontend/src/model/opsem/__tests__/fixtures/tiny2/tiny2.owner.opsem`: `tiny2.opsem` with the equation `attr next(Stmt s)` replaced by owner equations, one per slot (`Program.body`, `Block.stmts`, `While.body`, `If.then`, `If.else`), so that no `case s.owner` is left; the block equations `entry(block Stmt b)` and `next(block Stmt b)` stay as they are

Eight files. More than two beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

## COME

Read first: `CLAUDE.md`, the last entries of `docs/claude-code-log.md`, report section 3.1, row R-OPS-25 of `docs/decisions.md`, then the four modules where they handle `attr`: the `attr` head in `opsemParse.ts`, `duplicate` and the `attr` case in `opsemCheck.ts`, `call`, `mostSpecific` and `statics` in `opsemCompile.ts`, and `OpsemPlace` in `opsemModel.ts` (the owner and the feature of an object are already there).

- Everything is additive: a text without owner equations parses to the same spec, checks with the same diagnostics and compiles to the same program as today. No exported type changes shape; new fields are optional.
- The memo and the cycle detection of `call` keep working by attribute and object: an owner equation that calls the same attribute on the owner (`next(k)`) is the normal case, not a cycle.
- Diagnostics of an owner equation land on its own `at`; a compile error inside its body names the child object, as for a class equation.
- Do not reserve new words: the form is recognised by the `.` after the binder.

Tests:

- **The gate of this slice**, in `opsemCompile.test.ts`: `tiny2.owner.opsem` and `tiny2.opsem` compile to deeply equal `OlProgram`s on `gcd2.tiny`, `gcd2_free.tiny` and the inline model the S2 gate uses, under the same comparison (see `opsemDesugar.test.ts`).
- Precedence: a text with both `attr next(Stmt s) = ...` and `attr next(While w . body) = w`: the child of a `while` body takes the owner equation, any other statement the class equation.
- Specificity and inheritance: an owner equation on a superclass applies to an owner of a subclass through an inherited feature; one on the subclass wins over it; two on the same class and feature are a `duplicate-equation`.
- The child binder in a list slot: first, middle and last element of a block resolve as `tiny2.opsem` resolves them.
- Parser: the two forms, with spans if the node carries them; errors for `block` with a slot, a missing feature name, a second word after the child binder.
- Checker: unknown class, unknown feature, a feature that is an attribute or a reference and not a containment, the type of the two binders (a navigation that does not exist on the owner class is reported).
- `statics` on `tiny2.owner.opsem` with gcd2 equals `statics` on `tiny2.opsem`.
- Every existing opsem test passes untouched, the S2 and S5 gates included.

Three mutations, each applied, seen red on a named test, and reverted: look at class equations before owner equations; ignore the feature when matching (match on the owner class alone); bind the child binder to the owner. Report the test that caught each.

Gates: typecheck; `npx vitest run src/model/opsem`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. One decision row, new, with the next free R-OPS number (check with grep; do not amend R-OPS-25, R-OPS-30 or R-OPS-36), header exactly `(2026-12-12, provisional, unattended, evidence: measured, verified: agent, reversible: trunk). Decided by the chat C-2026-12-12-1200 on the delegation of Alfonso of 2026-12-12, who keeps a veto; registered by P-2026-12-12-1305.` and this content in your words, checked against what you built: the syntax `attr NAME(CLASS x . feature [child])`; an owner equation that matches the place of an object wins over the equations by its class, and the two styles coexist under one name; any containment feature qualifies, not only control-typed ones; `block` with a slot is out. Refines R-OPS-25.

Commits, one per step, `git add` of the specific files only, never `git add .`: types and parser with tests; checker with tests; compiler with the fixture and the gate; the decision row and the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. If the context is past half when the code is committed, write the log entry, the row and the Status flip before the mutations.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-1305 . session <id>]`. Then: the declaration type as extended, the lookup as implemented in one paragraph, test counts (before, after), the three mutations with the test that caught each, the row number, files outside the list and why, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 3.1, 3.2, 9.2, 9.3
- `docs/decisions.md` rows R-OPS-20, R-OPS-25
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/`
- `docs/prompts/claude_2026-12-12_1205_prompt_jjsem_fragment_exits.md` (slice S5, the shape of a slice prompt and of its gate)
- Next slice, not in this lane: S6b, the desugarer emits owner equations for slots wired differently, a `For` fixture, and `opsemFragments.ts` reads owner equations
