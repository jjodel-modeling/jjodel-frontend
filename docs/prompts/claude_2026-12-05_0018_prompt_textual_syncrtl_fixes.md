# Textual notation: SyncRTL read-back defects and forward guards

Prompt-ID: P-2026-12-05-0018
Chat: C-2026-12-04-0035
Status: da eseguire
Lane: full, two-phase without a stop between phases (discovery report first, then the fixes); no critical zone
Depends: P-2026-12-04-1748 (SyncRTL discovery, §6), P-2026-12-04-2039 (SyncRTL example on the trunk)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-05 00:16 «si» to a parallel lane on R-HWF-8 and the R-TXT-64 forward guard)
Front: codegen

Worktree: `/Users/alfonso/jjodel-w-txtfix`, branch `textual-syncrtl-fixes`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-05-0018 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Run `uptime` before every test run; above 40, wait.

Context budget: lanes of this period hit the context ceiling within minutes. Read files by line range, keep tool output short, never print a whole model, and commit each step as soon as its gates are green.

## Context

Rows R-HWF-8, R-TXT-60 and R-TXT-64 of `docs/decisions.md` (`npm run decisions -- R-HWF-8 R-TXT-64`); §6 of `docs/discovery/discovery_2026-12-04_syncrtl_in_jjodel.md` and its probe `docs/discovery/harness/probe_2026-12-04_syncrtl_q4_textual.test.ts` with its `.out.txt` (the measured read-back changes); the SyncRTL example now on the trunk under `frontend/public/examples/syncrtl/` (metamodel and the models `arb3`, `battery-alu`). Code under `frontend/src/codegen/textual/`: `concreteGrammar.ts`, `baseGrammar.ts`, `parser.ts`, `printer.ts`, `textReprint.ts`, `styleCheck.ts`, and their tests.

## COSA

1. **Defect 1 (R-HWF-8).** Reading back the print of a SyncRTL model with a case statement returns the case's `else` as an extra arm. Find the root cause (grammar, printer or parser) and fix it there.
2. **Defect 2 (R-HWF-8).** A keyword class whose concrete syntax ends in an expression swallows what follows on read-back. Root cause and fix.
3. **Grammar check.** Both defects passed the grammar check with no issue. If the check can detect the ambiguity that causes them, add the detection, as an issue located on the rule.
4. **Forward guards (R-TXT-64).** The forward printer refuses, with a located issue, a metamodel whose concrete grammar would have two rules of one name (a class named `Model`, a class `X_` beside an abstract `X`, a class and an enumeration of one name), and escapes or refuses literals that the EBNF dialect cannot carry unescaped (R-TXT-60 §2). Refuse or escape: pick the one that keeps `forward(inverse(G)) = G` (A1) true and say why in the report.
5. **Tests.** The q4 measure as a regression test in `frontend/src/codegen/textual/__tests__/`: print then read back `arb3` and `battery-alu` with the best record and compare the models, now equal; one test per guard of item 4; the existing EBNF tests (`ebnfParse`, `ebnfInverse`, 23 fixtures, 200 seeds) stay green.

## COME

Discovery report first, `docs/discovery/discovery_2026-12-05_textual_syncrtl_fixes.md` (root cause of each defect with `file:line`, plan, file list), committed; then implement without stopping. Gates: `typecheck`, `build`, vitest of `src/codegen/`, `check:scripts`, `check:addonly`, `check:docs`.

## Closure

Log entry in `docs/log-inbox/codegen.md`. One provisional decision row only if item 4 needed a choice between refuse and escape. `Outcome: hard-stop`.

## HARD STOP

`Outcome: question` with `Recommended:` if a fix changes the printed text of an existing gallery example or codegen example, if a fix needs a change outside `frontend/src/codegen/textual/`, or if A1 cannot hold with a guard.

## NON FARE

No change to the SyncRTL example files, `frontend/src/model/objectLayer/`, the gallery, `package.json`, the vitest configuration, `lane-run.mjs` or the merge gate. No new dependency. No long dash anywhere except where the log format requires it.
