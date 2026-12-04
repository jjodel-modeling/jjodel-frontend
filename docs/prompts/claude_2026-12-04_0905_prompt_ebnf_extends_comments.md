# EBNF to metamodel, lane a2: inheritance as comments in the printed EBNF (R-TXT-68, P3)

Prompt-ID: P-2026-12-04-0905
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-04 · lane full · 62c78ecf7
Lane: full (codegen/textual printer, dialect parser and their tests; no critical zone)
Depends: P-2026-12-04-0108 (merged, ba1c9ce23), P-2026-12-04-0147 (merged, 70aa49703)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-04 09:00: «ok alle raccomandazioni»)
Front: codegen

Worktree: `/Users/alfonso/jjodel-w-ebnfext`, branch `ebnf-extends-comments`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-0905 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. Run `uptime` before every test run and note the load; above 40, wait and retry rather than run.

## Context

Read first: R-TXT-68 in `docs/decisions.md`, spec `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` §4 (L3) and §5 (P3), the L3 section of `docs/discovery/discovery_2026-12-04_ebnf_import.md` (the 11 failing fixtures and why: single heir collapsed at `concreteGrammar.ts` about :404, choices printed only when used at about :763, abstract classes with no heirs). Lane a (`P-2026-12-04-0058`, `docs/log-inbox/codegen.md`) added the reference-type and bounds comments the same way; follow its pattern.

## COSA

1. **Printer** (`frontend/src/codegen/textual/concreteGrammar.ts`, `concreteGrammarEbnfSpans`): an object rule whose class has direct supertypes ends with `(* extends S1, S2 *)` after its `;`, supertypes in declaration order. Every abstract class with no choice rule in the printed text gets one comment-only line `(* abstract C extends S : f1 f2 *)` (the `extends` part only if it has supertypes, the `:` part only if it has own features, own features in R-TXT-1 order), placed after the object rules and before the choices. Text only: the parser's language, the printer of model text and every model text stay byte-identical; the literal spans of R-TXT-49 D1 do not move inside a literal.
2. **Dialect parser** (`frontend/src/codegen/textual/ebnfParse.ts`): parse the two new comment forms into structured attachments (on the rule; a comment-only line as a top-level item), so the inverse lane gets them as data.
3. **Tests**: update every test that compares printed EBNF text (the §A.2 fixture in `__tests__/textual.test.ts` and the others lane a touched); extend `__tests__/ebnfParse.test.ts` so the round trip still holds on every fixture and the new attachments are checked. Add one test per failure kind of the discovery (single heir, untyped superclass, abstract class without heirs) showing the comment that now carries the information.

## COME

Short discovery report first in `docs/discovery/discovery_2026-12-04_ebnf_extends_comments.md`, then implement without stopping. Edits, not rewrites. Gates: typecheck, `typecheck:scripts`, build, vitest of `codegen/textual/` and of `jjtl/` (rerun a timeout alone before calling it a regression), `check:scripts`, `check:addonly`, `check:docs`. In the log entry, paste the new §A.2 fixture text.

## Closure

Log entry in `docs/log-inbox/codegen.md`. No new decision row (R-TXT-68 covers this). `Outcome: done`.

## HARD STOP

`Outcome: question` with `Recommended:` if a model text or the accepted grammar would change, if a file outside `frontend/src/codegen/textual/` would change, or if more than eight files would change.

## NON FARE

No change to `parser.ts`'s language, `printer.ts` output, `package.json`, the vitest configuration, `lane-run.mjs` or the merge gate. No long dash anywhere except where the log format requires it.
