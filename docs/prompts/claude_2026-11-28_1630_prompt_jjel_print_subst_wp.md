# Prompt: JjEL printer, substitution and weakest precondition as a pure module

Prompt-ID: P-2026-11-28-1630
Chat: C-2026-11-28-1305
Request: https://claude.ai/code/session_01DQt9R3MjKAEbFjm8saBcP6 (Alfonso, 2026-11-28 16:20: «va bene tutto» on the slice plan of the dcn-esm discovery, first slices (a) and (c))
Lane: full (new language module)
Depends: P-2026-11-28-1545
Front: dcn
Status: eseguito 2026-11-28 · full · 39d5ac5ff

Worktree: `/Users/alfonso/jjodel-w-esmsubst`, branch `dcn-esm-subst`, cut from `alfonso-frontend-jjtl`. Before
anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md` and
the last entries of `docs/claude-code-log.md` and `docs/log-inbox/dcn.md` first.

No subagents, no background tasks. One probe or test run per tool call. Commit as soon as the gates are green.

## Context

The transformation `dcn_to_esm` (decisions R-DCN-45..53 in `docs/decisions.md`, discovery
`docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md`) needs three operations on JjEL expressions that do
not exist today (discovery §3): a printer whose output parses back to the same AST, a general substitution, and the
weakest precondition of a condition across an action body (R-DCN-46). They are slices (a) and (c) of the
discovery's plan, merged into one lane because (c) is a few lines over (a). Nothing calls them yet.

## COSA

A new pure module with three exported functions and their tests. No existing file changes, except an index
re-export if the JjEL package has one and the module belongs under it.

1. `printJjel(e: JjelExpression): string` and `printAction(a: JjelAction): string`. Output must satisfy
   `parse(print(parse(t)))` equal to `parse(t)` as an AST, ignoring source positions, for every node kind in
   `jjel/types/ast.ts` (discovery §3 lists them: Literal, Identifier, Binary, Unary, MemberAccess,
   NullSafeMemberAccess, MethodCall, FunctionCall, IfThenElse, Implies, Lambda, ForAll, Exists, IndexAccess,
   StateAccess, ClassificationTest, and the action forms with `StateAccessExpr` and `SlotTarget`). Parentheses are
   inserted only where precedence or associativity requires them, using the parser's own precedence table, not a
   copy of it. If a node kind cannot be printed faithfully, throw with its kind; do not approximate.
2. `substitute(e: JjelExpression, map: SubstitutionMap): JjelExpression`. The map sends a **slot of `self`**
   (`self.f`, the `MemberAccess` on the `Identifier` `self`) and a **state access** (`self.[x]`, `model.[i]`) to a
   replacement expression. It returns a new AST and never mutates its input. It respects binders: inside a
   `Lambda`, `ForAll` or `Exists` that rebinds a name, occurrences of that name are not replaced, and a replacement
   that would be captured by a binder is refused with an error naming the variable (no silent renaming). The map's
   key type must be explicit and typed, not a string.
3. `weakestPrecondition(body: JjelAction[], cond: JjelExpression): JjelExpression`. The body is a **parallel**
   assignment, read on the pre-state (R-SIM-17): build one map from all its assignments and substitute once, never
   sequentially. A target assigned twice in the body is an error (double assignment). Accept the targets the DCN
   action mode accepts (`self.f := e`, `self.[x] := e`; `parseAction(source, { dcn: true })`); any other receiver
   is an error with the target's text.

Also export, from the same module, `readsOf(e)` and `writesOf(body)` returning the slots of `self` and the state
accesses read or written, as typed keys of the same kind as the substitution map, so that later slices can decide
which machines an action affects without regexes (discovery risk R3). Do not modify `dcnWellFormedness.ts`.

## DOVE

- New directory under the JjEL sources, for example `frontend/src/jjel/transform/` with `print.ts`,
  `substitute.ts`, `wp.ts`, `index.ts` and a `__tests__/` folder. Before creating any directory, file or exported
  name, search the codebase globally and make sure it is not already in use (`CLAUDE.md`).
- Read only: `frontend/src/jjel/parser/parser.ts` (`parseExpressionStrict` 1186, `parseAction` 1258, the precedence
  table), `frontend/src/jjel/types/ast.ts`, the walkers named in discovery §3 (`olFlatten.ts`, `subsetChecker.ts`,
  `bvToSmv.ts`, `dcnWellFormedness.ts`) for the node shapes and the binder handling, and the drone fixture
  `frontend/scripts/probe/dcn-drone-fixture.ts` for test texts.
- Log entry in `docs/log-inbox/dcn.md` (P13), not in `docs/claude-code-log.md`.

Out of scope: JjTL, the simulator, the DCN nucleus, any UI, `docs/decisions.md`, any spec.

## COME

Tests, all in the new `__tests__/` folder:

1. **Round trip.** Every expression and action text found in the repository's fixtures and tests that parses today
   (collect them with a script inside the test, or a fixed list harvested once and committed as test data; say
   which) satisfies the round-trip property. Report how many texts were checked. Include the seven drone
   invariants, both Alert spellings (`&&`/`and`), and at least one text per node kind.
2. **Precedence.** Hand-written ASTs whose printing needs parentheses: `(a or b) and c`, `-(x + y)`,
   `a - (b - c)`, `not (a and b)`, an `Implies` nested on both sides, a member access on a parenthesised
   expression.
3. **Substitution.** Replacing `self.speed` by the literal `1` in Flying's invariant gives
   `self.battery > 0 and 1 > 0`; a lambda that binds `s` leaves `s.speed` untouched; a capture is refused.
4. **Weakest precondition.** `wp(drain, inv_Empty)` prints as `self.battery - 1 == 0`; `wp(takeOff, inv_Flying)`
   prints as `self.battery > 0 and 1 > 0`; the swap `self.x := self.y, self.y := self.x` against
   `self.x < self.y` gives `self.y < self.x` (parallel, not sequential); a double assignment and a non-`self`
   receiver are errors.
5. **Reads and writes.** On the drone: `writesOf(drain)` is battery and distance; `readsOf(inv_Charging)` is
   distance, speed and battery.
6. **Purity.** The input AST is deep-equal before and after every call.

Gates: `npm run typecheck`, the new tests, the existing JjEL test files once, `npm run check:docs`. No build is
needed for a module nothing imports, but run `npm run build` once before the final commit.

## Hard stop

Stop if the parser's precedence table is not reachable without editing `parser.ts`, or if any node kind cannot be
printed so that it parses back: report it, do not change the parser.

## Closing

1. Entry in `docs/log-inbox/dcn.md` in the format of `CLAUDE.md` §21.2.
2. Flip `Status:` of this prompt to `eseguito <date> · <lane> · <sha>`.
3. Commits by name, never `git add .`. Code: `feat(jjel): printer, substitution and weakest precondition
   (P-2026-11-28-1630)`. Docs (log entry and Status flip): `docs(dcn): close P-2026-11-28-1630`. Do not push and do
   not merge.
4. End your last message with `Outcome: done` and the counts of the round-trip test.
