# EBNF to metamodel, lane a: typed references and multiplicities as comments in the printed EBNF (R-TXT-61, R-TXT-62)

Prompt-ID: P-2026-12-04-0058
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-04 · lane full · 77abfa893
Lane: full (codegen/textual printer and its tests; no critical zone)
Depends: b0d8c7ae6 (spec and R-TXT-60..63 on the trunk)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-04 00:54: «fallo adesso e procedi in /lane auto»)
Front: codegen

Worktree: `/Users/alfonso/jjodel-w-ebnfprint`, branch `ebnf-forward-comments`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-0058 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. Run `uptime` before every test run and note the load; above 40, wait and retry rather than run.

## Context

Read `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` §4 and §5 and the rows R-TXT-60 to R-TXT-63 of `docs/decisions.md` first. The printed EBNF (`frontend/src/codegen/textual/concreteGrammar.ts`, `nodeText` and `concreteGrammarEbnfSpans`) loses two things the future import needs: the target type of a cross reference (`xref` prints `REF` only, though the node holds `type`) and the bounds of a feature (every feature prints optional, R-TXT-5; `TextFeature` in `metamodel.ts` holds `many` but no bounds; `annotations.ts` `ElementIds` carries `lower`, R-TXT-21 (4)).

## COSA

1. **P1.** After the item of every assignment whose item is a `REF`, print a comment with the reference's declared type: `main=REF (* Sys *)`. For a `list` node, the comment comes once, after the list's closing token: `("[" [peers+=REF {"," peers+=REF}] "]") (* Part *)`.
2. **P2.** When a feature's bounds differ from those its printed form implies (0..1 for a single value under `[ ]`, 0..* for a repetition or a list), add its bounds to the same place: `(* 1 *)`, `(* 1..* *)`, `(* 0..3 *)`; with P1, one comment `(* Sys 1 *)`. Bounds come from the metamodel's data: reuse the path that already reads `lower` (`ElementIds`, `syntaxRecord.ts`); for an upper bound other than 1 and unbounded, find where the D-layer holds it. Adding optional fields to `TextFeature` or to a grammar node is allowed (additive); changing or removing existing fields is not.
3. Update the EBNF fixture of the addendum §A.2 in `__tests__/textual.test.ts` and every other test that compares printed EBNF text. The literal spans of R-TXT-49 D1 must not move inside a literal: comments hold no literals, check `ebnfLiterals.test.ts`.
4. The grammar the parser accepts, the printer of model text and every model text stay byte-identical: prove it with the existing printer and parser tests, unchanged.

## COME

Discovery report first, short, in `docs/discovery/discovery_2026-12-04_ebnf_forward_comments.md` (where the bounds live, which nodes carry a REF, which tests print EBNF), then implement without stopping. Edits, not rewrites. Gates: typecheck, `typecheck:scripts`, build, vitest of `codegen/textual/` and of `jjtl/` (rerun a timeout alone before calling it a regression), `check:scripts`, `check:addonly`, `check:docs`. In the log entry, paste the new §A.2 fixture text and one example of each comment form.

## Closure

Log entry in `docs/log-inbox/codegen.md`, Status flip. No new decision row (R-TXT-61 and R-TXT-62 cover this). `Outcome: done`.

## HARD STOP

`Outcome: question` with `Recommended:` if the bounds can be reached only by changing files outside `frontend/src/codegen/textual/`, if a model text or the accepted grammar would change, or if more than eight files would change.

## NON FARE

No change to the parser's language, to `printer.ts` output, to `package.json`, the vitest configuration, `lane-run.mjs` or the merge gate. No long dash in any new string or comment.
