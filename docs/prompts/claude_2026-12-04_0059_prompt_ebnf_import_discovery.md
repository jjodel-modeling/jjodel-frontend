# EBNF to metamodel, lane b: discovery for the import (dialect parser, inverse mapping, round trip)

Prompt-ID: P-2026-12-04-0059
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-04 · lane ebnf-import · 8d63d6b51
Lane: discovery (read-only; one report and one probe file, no product code)
Depends: b0d8c7ae6 (spec and R-TXT-60..63 on the trunk)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-04 00:54: «fallo adesso e procedi in /lane auto»)
Front: codegen

Worktree: `/Users/alfonso/jjodel-w-ebnfimport`, branch `ebnf-import`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-0059 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Run `uptime` before every test run and note the load; above 40, wait and retry rather than run.

## Context

Spec `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` (all of it) and rows R-TXT-60 to R-TXT-63 of `docs/decisions.md`. A parallel lane (P-2026-12-04-0058, branch `ebnf-forward-comments`) adds the comments of R-TXT-61 and R-TXT-62 to the printed EBNF; do not touch `concreteGrammar.ts`, and assume those comments in the design.

## COSA

Answer, with measurements where a number is possible:

1. **Parser.** The grammar of the dialect of spec §2 in the repo's own terms. Can the existing tokenizer or parser machinery of `codegen/textual/` (`parser.ts`, `firstSetsOf`) be reused for it, or is a small recursive-descent parser over the dialect cleaner? Where would it live, which files, which AST (mirror of `GrammarNode`)?
2. **Mapping.** Walk spec §6.3 row by row against `concreteGrammar.ts`, `baseGrammar.ts`, `annotations.ts`, `style.ts` and `syntaxRecord.ts`: for each row, the code that produces that shape in the forward direction and whether its inverse is unique. List every shape the forward direction can print that the table misses.
3. **Style recognition (§6.2).** Over the catalog, can two styles explain the same grammar? Give a case or show why not.
4. **Losses.** Confirm or correct the table of spec §4 against the code. For L3, a probe: on every metamodel fixture of `codegen/textual/__tests__/` with inheritance, apply the pull-up rule of §6.4 by hand or in the probe and count how often it gives the original hierarchy.
5. **Round trip.** How to write A1 and A2 as property tests with the existing fixtures; whether a generator of metamodels already exists in the tests.
6. **Building the metamodel.** Which existing path creates a metamodel with classes, features, enumerations and a syntax record as one undo step (look at the Ecore/XMI import and `writeTextualSyntax` in `openTextualTab.tsx`); what the import command needs from it.
7. **Plan.** Lanes for Phase 2 with disjoint file sets, in order, each with its gates.

## COME

Read-only on product code. A probe, if any, goes in `docs/discovery/harness/probe_2026-12-04_ebnf_import.test.ts` and runs from there. The report is `docs/discovery/discovery_2026-12-04_ebnf_import.md`, mandatory, with: objective, files read with full paths, findings per question, risks, questions for Alfonso each with a `Recommended:` answer. Gates: `check:docs`.

## Closure

Log entry in `docs/log-inbox/codegen.md`, Status flip, commit of the report, the probe and the entry. `Outcome: hard-stop` (Phase 2 needs the chat).

## NON FARE

No product code, no change to tests outside `docs/discovery/harness/`, no decision row. No long dash anywhere.
