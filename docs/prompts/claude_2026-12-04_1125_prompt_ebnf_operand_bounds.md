# EBNF to metamodel, lane a3: operand bounds in the operator comment, and closing U1/U2 in the inverse (R-TXT-69)

Prompt-ID: P-2026-12-04-1125
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-04 · lane full · 36f561cd4
Lane: full (codegen/textual printer, dialect parser, inverse and their tests; no critical zone, no UI)
Depends: P-2026-12-04-0925 (lane c2, branch ebnf-inverse, not merged: this lane builds on it and the merge carries both)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-04 11:20: «ok alle raccomandazioni»)
Front: codegen

Worktree: `/Users/alfonso/jjodel-w-ebnfops`, branch `ebnf-operand-bounds`, created from the tip of `ebnf-inverse` with the trunk's docs merged in, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1125 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. Run `uptime` before every test run and note the load; above 40, wait and retry rather than run.

## Context

Read R-TXT-69 in `docs/decisions.md` and the lane c2 entry in `docs/log-inbox/codegen.md` (U1, U2, `FIXTURE_LOSSES`). Do not re-read the whole spec or the earlier discovery reports. Lane a (`P-2026-12-04-0058`) added the bounds comment to assignments; the operator comment is printed by `exprAlternatives` in `frontend/src/codegen/textual/concreteGrammar.ts`.

## COSA

1. **Printer**: the operator comment of an expression alternative appends, for every operand whose declared bounds differ from those its form implies, `, <operand> <bounds>` in operand order: `(* And, binary, left, precedence 2, lhs 0..1 *)`. Same bounds notation as R-TXT-62, same source of bounds (the lookup lane a used; no lookup, no operand bounds). Text only: model text and the accepted grammar stay byte-identical.
2. **Parser** (`ebnfParse.ts`): read the new operand entries into the operator attachment.
3. **Inverse** (`ebnfInverse.ts`): set the operands' bounds from them.
4. **Tests**: in `__tests__/ebnfInverse.test.ts` remove U1 from the normalizer and from `FIXTURE_LOSSES`; rename U2 to L15 (spec §4); A1 and A2 must pass on every fixture and seed with U1 gone. Extend the seeded generator so that some seeds draw operator classes (binary, prefix and n-ary, with optional and required operands), so that L15 and the operand bounds are exercised by seeds too; keep at least 200 seeds. Update every test that compares printed EBNF text, and add one printer test per operator fixity with a non-default operand bound.

## COME

Short discovery report first in `docs/discovery/discovery_2026-12-04_ebnf_operand_bounds.md` (where operand bounds live, which fixtures change), then implement without stopping. Edits, not rewrites. Gates: typecheck, `typecheck:scripts`, build, vitest of `codegen/textual/` and of `jjtl/` (rerun a timeout alone before calling it a regression), `check:scripts`, `check:addonly`, `check:docs`. In the log entry: A1 and A2 counts on fixtures and seeds, how many seeds draw operators, and one example of the new operator comment.

## Closure

Log entry in `docs/log-inbox/codegen.md`. No decision row. `Outcome: done`.

## HARD STOP

`Outcome: question` with `Recommended:` if A2 shows any difference outside L1..L15, if a model text or the accepted grammar would change, or if a file outside `frontend/src/codegen/textual/` would change.

## NON FARE

No UI, no change to `parser.ts`'s language, `printer.ts` output, `package.json`, the vitest configuration, `lane-run.mjs` or the merge gate. No long dash anywhere except where the log format requires it.
