# Prompt for Claude Code: discovery, a required part of the EBNF dialect is written without brackets

Prompt-ID: P-2026-12-13-0106
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (Phase 1 discovery, read-only)
Front: codegen
Depends: P-2026-12-12-0035 (EBNF alias suffix, merged)
Request: Alfonso, 2026-12-13 about 01:00 (his words kept locally by lane-run)

## COSA

Alfonso read the EBNF of Tiny (`frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.ebnf`, the rules `If`, `While`, `Assign`, `Decl`) and found it complicated and not standard. His point, in his words: per me 1 statement e Stmt, almeno uno e Stmt {Stmt} e cosi via; and, on a required part printed in brackets with the comment `(* 1 *)`: ma allora perche non si tolgono le quadre ?

Today the dialect prints a required feature in an optional position and corrects it with a bounds comment (R-TXT-62): the form `[kw f=X (* 1 *)]`, where `kw` stands for a quoted literal. The brackets say 0..1, the comment says 1. The brackets are there because the printer of a model must be able to print an incomplete model (R-TXT-5); since R-TXT-97 the parser already reports a missing part of lower bound 1 as an error, so the brackets no longer buy a text that reads back clean.

The decision of Alfonso, to be registered in Phase 2: the form of the right-hand side says the multiplicity, as in standard EBNF.

| Bounds | Written |
|---|---|
| exactly one | `f=X` (no brackets, no comment) |
| zero or one | `[f=X]` |
| zero or more | `{f+=X}` |
| one or more | `f+=X {f+=X}` |

A bounds comment stays only where the form cannot say the bounds.

This discovery measures what that change touches and plans the slices. Phase 2 follows tonight without Alfonso (he delegated it: prepara la discovery e poi procedi all'implementazione con /lane auto, portala a termine): the chat adopts your recommendations as provisional rows, he keeps a veto. So each recommendation must be one precise choice, and each slice must be closed by a test.

Answer these questions, each claim tagged as read, measured or worked:

1. **Where the brackets come from.** The forward path from the metamodel and the syntax record to the EBNF text: which code decides that a position is printed optional, and in which positions a lower bound of one or more is already visible in the form (the import spec names call, strict, primary, required-name and groupBy positions). Count, over the forward-printed fixtures and the seeds of the inverse tests, how many assignments carry a bounds comment, split by case: `[... (* 1 *)]`, `{... (* 1..* *)}`, other bounds, operands of expression rules (R-TXT-69).
2. **What reads the brackets**, measured on small texts in both forms (with brackets and comment, and without brackets):
   - the inverse (`ebnfInverse.ts`, the table `IMPLIED`): the bounds each form gives; in particular whether `f+=X {f+=X}` and `f+=X {kw f+=X}` (a separator) give 1..* today, and whether one feature assigned in two places sums or not;
   - the parser of a model text (`parser.ts`, `requiredPart`, R-TXT-97): the error and the recovery when the required part is missing, in both forms;
   - the printer of a model (`printer.ts`) on an incomplete model (the feature not set), in both forms: what it prints, whether it throws, whether the literals of the part are printed alone;
   - the LL(1) check, in both forms, on the Tiny grammars;
   - the delta of an Apply (`ebnfDelta.ts`): a stored text in the old form re-applied unchanged must stay an empty delta; the same language rewritten in the new form must be an empty delta on the metamodel too. Say what else changes (the syntax record, the grammar of the model text).
3. **Which grammar the model text uses.** After an import of a hand-written EBNF, is the grammar that parses and prints the models derived again from the metamodel and the syntax record, or from the EBNF text as written? This decides whether dropping the brackets changes the behaviour on models or only the printed EBNF.
4. **The round trip.** The properties A1 and A2 of the inverse tests (print, read back, same metamodel; the known red on seed 133 is not this lane's): do they hold with the new form, for every bound the form can say? List the cases where the form cannot say the bounds and a comment must stay (for example 2..5, a feature assigned in several alternatives, operands), and the exact comment for each.
5. **Stored texts.** Projects hold the last applied EBNF text in the old form. Both forms must be read forever, with no migration: confirm it by measure, and say what a project sees the first time its text is printed again (only the printed text changes, or the metamodel too).
6. **The incomplete model (R-TXT-5).** With a required part printed without brackets, what should the printer of a model do when the feature is not set? Measure what the code does today once the grammar has no brackets, then recommend one behaviour (for example: omit the part with its literals, exactly as today, so the text reads back with the same error of R-TXT-97). R-TXT-5 says the printer prints an incomplete model: say whether that still holds and how.
7. **The design.** The exact rule of the printer for each position kind: a single required feature; a required feature led or closed by literals (the `If` of tiny3: the condition in parentheses, the keyword before a branch); a group with several features of mixed bounds; a repetition with lower bound 1, with and without a separator; a derived name; a groupBy; an operand. For each: the old text, the new text, the bounds the inverse reads from the new text.
8. **Blast radius.** The files that hold the old form: fixtures (also the opsem ones: `tiny2.ebnf`, `tiny3.ebnf`, `tiny4.ebnf`), seeds, tests with literal EBNF, the spec `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md`, user docs in this repo if any. Count files and lines. Say which are regenerated by a script and which are edited by hand.
9. **Slices for Phase 2.** Each under ten files, in order, each with the test that closes it and three mutations to try. The first slice must be the smallest one that changes what Alfonso sees: the printed EBNF of a language with required parts. Name the rows the change amends (R-TXT-5, R-TXT-62, R-TXT-97; check for others) and write the text of the new row or rows, to be registered by the first slice with the next free R-TXT number.
10. **Adjacent, one paragraph each, a recommendation and no slice unless it is trivial:** the comment `(* extends S *)` is redundant when a choice rule already lists the class: print it only when no choice rule says it? And the reference `f=REF (* T *)` carries the type of the reference in a comment: is there a form closer to the standard that the parser of the dialect could take without ambiguity with the optional brackets?
11. **Risks and questions for Alfonso**, each question with one `Recommended:`.

## DOVE

Read only. Starting points (confirm; list every file read with path and line ranges): `frontend/src/codegen/textual/baseGrammar.ts`, `concreteGrammar.ts` (`nodeText`), `ebnfInverse.ts` (`IMPLIED`, the bounds of a seen feature), `ebnfParse.ts`, `ebnfImport.ts`, `ebnfDelta.ts`, `parser.ts` (`requiredPart`), `printer.ts`, `syntaxRecord.ts`, the tests `frontend/src/codegen/textual/__tests__/ebnfInverse.test.ts`, `lowerBound.test.ts`, `ebnfDelta.test.ts`, `ebnfDiagnostics.test.ts` and their fixtures, `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` (sections on losses L2 and L3 and on P1, P2, P3), `docs/decisions.md` rows R-TXT-5, R-TXT-62, R-TXT-65, R-TXT-68, R-TXT-69, R-TXT-93, R-TXT-97, R-TXT-99, R-TXT-116, R-TXT-117.

`concreteGrammar.ts`, `ebnfInverse.ts` and `parser.ts` are over 1100 lines each: do not read them whole. Grep for the names above and read windows of 40 to 60 lines.

Write exactly one file: `docs/discovery/discovery_2026-12-13_ebnf_required_parts.md`. It opens with `## 0. Answer in brief`, tags every claim as read, measured or worked, and carries the table of question 7 in full.

## COME

- Read `CLAUDE.md` and the last entries of `docs/claude-code-log.md` first.
- Write the report as you go: commit its skeleton with section 0 empty after the first reading, then commit after each question answered (`git add` of the report only). A report in commits survives the context ceiling.
- Measures: scratch test files or scripts that are not committed; say where they were. Run single test files, never the whole suite, never `ebnfDelta.test.ts` whole (it times out under load): pick the cases you need with `-t`.
- No subagents, no background tasks. No edits outside the report, the log entry and the Status line. Delete nothing of the product.
- Log entry through the inbox of the log-entry skill. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Final commit subject of the report: `docs(discovery): required parts of the EBNF dialect without brackets (P-2026-12-13-0106)`. Hard stop after it: Phase 2 runs from new prompts of the chat.
- Seal a handoff before the context ceiling, with the headings `## Decisions taken` and `## Evidence` exactly (no suffix), saying which questions are answered in the committed report.
- Final line: `Outcome: done | hard-stop | question | blocked`.

## Report

Open with `[P-2026-12-13-0106 . session <id>]`. Then, short: the answer in brief of the report, the answer to question 3 in one line, the table of question 7 as a compact list, the slices with their file counts, the questions with a `Recommended:` each, the commit shas.

## RIFERIMENTI

- `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md`
- `docs/decisions.md` rows R-TXT-5, R-TXT-62, R-TXT-68, R-TXT-69, R-TXT-97, R-TXT-99, R-TXT-116, R-TXT-117
- `docs/prompts/claude_2026-12-11_1845_prompt_ebnf_choice_suffix.md` and `claude_2026-12-12_0035_prompt_ebnf_alias_suffix.md` (the last two changes to the dialect)
- `frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.ebnf` (the text Alfonso read)
