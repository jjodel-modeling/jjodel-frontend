# Object layer, slice 1: OL-Core IR and the .smv back end, on fixtures

Prompt-ID: P-2026-11-27-1630
Chat: C-2026-11-27-1430
Status: eseguito 2026-11-27 · lane object-layer · b0f76a11d
Lane: full (new pure module, no critical zone, no existing file modified)
Depends: P-2026-11-27-1430
Request: https://claude.ai/code/session_01DQt9R6Nqck63bNfjwzaS2Q
Front: object-layer

## COSA

Implement slice 1 of `docs/discovery/discovery_2026-11-27_object_layer_backend_and_simulator_frontend.md` §11: the OL-Core IR and the back end that prints an `OlProgram` as nuXmv text, tested on fixtures. No front end reads a model yet; nothing in the app calls the module.

Normative sources, in this order: `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` §10 (amendments R-OL-3..R-OL-8), then §9.2 (OL-Core), §3 (kernel), §4 (translation), and the rows R-OL-1..R-OL-8 of `docs/decisions.md`. Where §10 and an earlier section disagree, §10 wins. Read all of them before writing code.

What the back end must do:

1. Flatten (`olFlatten.ts`): resolve dispatch per object at translation time; extension as a guarded contribution and `replaces` (R-OL-2); unroll quantifiers over frozen references (§3.5); compute write targets; report a static double `:=` as a defect (front end A refuses it, §10.2); combine `+=` on one target by summing, and report `+=` beside `:=` as a defect (R-OL-4); under Sync check W6 and emit `INVARSPEC !(en_a & en_b)` for each pair of writers of one target within one object (R-OL-1).
2. Print (`olToSmv.ts`): flat `VAR` per (object, state attribute) (R-OL-8); Interleave with `IVAR ev` over the events plus `eps`, the selector `IVAR sel`, per-event enabledness, `idle` for discard and quiescence, and `TRANS` as a case over `sel` with explicit frame conditions (§4.3, §4.4, §10.1); Sync with `ASSIGN next(v) := case ... esac` (§4.5); the absorbing `halted` set by any step that would leave a declared domain, with `INVARSPEC !halted` emitted in addition (§10.2, §10.3); operation parameters as `IVAR`s; user specs printed with the same naming.
3. Expressions (`olExprToSmv.ts`): a wrapper over `frontend/src/model/simulation/bvToSmv.ts` that handles enumerations, string literals, `if then else` and implication and delegates the rest through its leaves hook. `bvToSmv.ts` must not be modified (R-OL-7).
4. Print for debugging (`olPrint.ts`): a read-only textual dump of an `OlProgram`. No parser.

## DOVE

Creates only, under `frontend/src/model/objectLayer/` (free, discovery D10):

- `olTypes.ts`, `olFlatten.ts`, `olToSmv.ts`, `olExprToSmv.ts`, `olPrint.ts`
- `__tests__/olToSmv.test.ts`, `__tests__/olFlatten.test.ts`
- `__tests__/fixtures/`: the four pilot programs of `docs/pilots/nuxmv-object-layer/` as `OlProgram` values (guards and bodies written as JjEL text and parsed in the fixture with the parser entry the discovery names in D1), plus their generated `.smv` as goldens. The goldens follow §10, so they differ from the pilot files (events, `halted`, bound as halting branch); that is expected.

Imports allowed: `frontend/src/model/simulation/` (for `bvToSmv` and types) and `frontend/src/jjel/`. Nothing from `codegen/`, `components/`, `redux/` or `joiner`. No existing file is modified: if one must be, stop and ask. No new dependency, no `package.json` change.

## COME

- Two-phase inside the session: a short Phase 1 that writes `docs/discovery/discovery_2026-11-27_object_layer_backend_slice1.md` (parser entry point, AST node kinds the wrapper must handle, the `SmvLeaves` contract, the name-mangling rule with its inverse, risks), then Phase 2 in cascade (RC-21/RC-25). Stop only for RC-26 items.
- Grep every new exported identifier before introducing it (`command grep`, CLAUDE.md §5).
- Tests: each rule of point 1 has a test that a mutation of it kills (CLAUDE.md §5, mutation-bench sub-rules); record the bench in the commit message.
- nuXmv check, by hand in the session, not in the suite: run `~/.local/bin/nuXmv` on each golden with `go; check_fsm; check_invar; check_ltlspec; quit` and record in the slice-1 report that every relation is total and that each property has the verdict of `docs/pilots/nuxmv-object-layer/README.md` (the Petri capacity case now through `halted`). A different verdict is a finding, not something to adjust silently.
- Gates: `npm run typecheck` exit 0, `npm run build`, `npm run test` on the new files, through `node scripts/run-quiet.mjs` (CLAUDE.md §0.1).

## Lane discipline

- No subagents, no background tasks. One probe run per tool call. Commit as soon as the gates are green.
- `git add <specific files>` only, and `git commit -- <paths>`.
- Commit message: `feat(object-layer): OL-Core IR and .smv back end on fixtures (P-2026-11-27-1630)`
- Log entry in `docs/log-inbox/object-layer.md` with the `log-entry` skill; flip `Status` in this file in the same docs-only commit (P13, RC-17).
- Final line of the last message: `Outcome: done | hard-stop | question | blocked`.
