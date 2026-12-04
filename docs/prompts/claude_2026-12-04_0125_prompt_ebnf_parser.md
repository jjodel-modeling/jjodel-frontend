# EBNF to metamodel, lane c1: a parser for the printed EBNF dialect

Prompt-ID: P-2026-12-04-0125
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-04 · lane full · 8672d4aa8
Lane: full (one new module and its tests in codegen/textual; no critical zone)
Depends: P-2026-12-04-0108 (merged, ba1c9ce23), P-2026-12-04-0119 (discovery merged)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-04 00:54: «fallo adesso e procedi in /lane auto»)
Front: codegen

Worktree: `/Users/alfonso/jjodel-w-ebnfparse`, branch `ebnf-parser`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-0125 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. Run `uptime` before every test run and note the load; above 40, wait and retry rather than run.

## Context

Read first: `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` §2 (as amended by R-TXT-65), rows R-TXT-60 to R-TXT-67 of `docs/decisions.md`, and `docs/discovery/discovery_2026-12-04_ebnf_import.md` Q1 and Risks. The dialect is exactly what `concreteGrammarEbnfSpans` in `frontend/src/codegen/textual/concreteGrammar.ts` prints, now including the reference-type and bounds comments of R-TXT-61 and R-TXT-62.

## COSA

1. New module `frontend/src/codegen/textual/ebnfParse.ts`: a small recursive-descent parser from the dialect's text to an AST that mirrors the `GrammarNode` shapes (seq, opt, star, alt, kw/p as quoted literal, tok, REF, rule reference, assign with `=` and `+=`, the list shape, rules `Name ::= body ;` including the multi-line expression rules). Every node keeps its source span. Comments in the fixed vocabulary (operator comments, call form, `else name = <pattern>`, the type and bounds comments of R-TXT-61/62) are parsed into structured attachments on the node they follow; any other comment is kept as text and ignored. Pure, no dispatch, no imports from UI.
2. Errors are values, never throws: a list of located issues (line, column, message). Refused per R-TXT-64 and R-TXT-65: a duplicate rule name, a quoted literal that cannot be delimited, a comment payload containing `*)`.
3. Tests `frontend/src/codegen/textual/__tests__/ebnfParse.test.ts`: every grammar the existing textual fixtures print (the §A.2 fixture, GARAGE, the expression fixtures with operators and call forms, a list of references with bounds, a name pattern) parses with no issue, and a printer of the AST back to text (test-only helper is fine) reproduces the input up to runs of spaces. Negative tests for each refusal with its location.

## COME

Short discovery report first in `docs/discovery/discovery_2026-12-04_ebnf_parser.md` (the printed shapes, measured by printing the fixtures; the AST type), then implement without stopping. New files only; no edit to existing product files. Gates: typecheck, `typecheck:scripts`, build, vitest of `codegen/textual/` (rerun a timeout alone before calling it a regression), `check:scripts`, `check:addonly`, `check:docs`.

## Closure

Log entry in `docs/log-inbox/codegen.md`. No decision row. `Outcome: done`.

## HARD STOP

`Outcome: question` with `Recommended:` if a printed shape cannot be parsed without changing the forward printer, or if an existing product file would need to change.

## NON FARE

No change to `concreteGrammar.ts`, `parser.ts`, `printer.ts`, `package.json`, the vitest configuration, `lane-run.mjs` or the merge gate. No long dash anywhere.
