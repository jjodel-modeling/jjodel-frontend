# Prompt for Claude Code: EBNF dialect, the suffix `_` means a choice rule and only that

Prompt-ID: P-2026-12-11-1845
Chat: C-2026-12-10-2336
Status: eseguito 2026-12-11 · lane full · 85788406f (discovery), 47312ad63 (code) · R-TXT-116 registered · no quick fix (the EBNF language has no code-action provider), ticket in docs/log-inbox/codegen.md · log entry in docs/log-inbox/codegen.md
Lane: full (more than 3 files)
Front: codegen
Depends: P-2026-12-11-0030 (rename identity on an EBNF Apply, merged as 950af50ae)
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (Alfonso's words kept locally by lane-run)

## COSA

Make the trailing underscore of a rule name mean one thing in Jjodel's EBNF dialect. Decision of Alfonso, 2026-12-11 18:42 («confermo»), to register as R-TXT-116 (check that the number is free):

- U1. A rule whose name ends in `_` must be a choice rule: its body holds only references to other rules (an alternation of rules, one rule, or nothing). Any other rule with that suffix is an error.
- U2. A rule whose body is an alternation of two or more rule references, and nothing else, must be named with the suffix. `Stmt ::= Assign | If | While ;` is an error; the message says what to write: rename the rule to `Stmt_` and use `Stmt_` where a statement can appear.

Both are well-formedness errors with line and column, reported with the other EBNF problems; they block the import, the Apply and the save of a draft as the existing errors do. The grammar of the dialect itself does not change.

What the suffix does not mean: that the class is abstract. `X_ ::= X | Y | Z` beside an object rule `X ::= ...` stays legal and gives a concrete class with concrete heirs (`baseGrammar.ts` emits that form). Do not tie the check to abstractness.

Why now. Today `ebnfInverse.ts` (about line 212) classifies a rule as a choice only when the name ends in `_` and the body is rule references only; every other rule is an object rule. So `Foo_ ::= 'foo' x=INT` silently becomes a class named `Foo_`, and what `Stmt ::= Assign | If | While` becomes has not been measured. The Tiny grammar «as Alfonso typed it» in `__tests__/ebnfDiagnostics.test.ts` (TINY_A) uses the form without the suffix for `Type` and `Stmt`.

Measure first, then change:

1. What the inverse produces today for (a) an object-shaped rule with the suffix, (b) an alternation of rule references without it (TINY_A with its postfix stars fixed, and a two-rule minimal grammar), (c) a single reference without it (`A ::= B ;`, an alias). Metamodel and issues for each.
2. That no grammar the forward printer emits can violate U1 or U2: every fixture under `frontend/src/model/opsem/__tests__/fixtures/` and the seeds of the `ebnfInverse` A1/A2 tests (seed 133 is a known red on the trunk: report whether it is related, do not fix it here).

Out of U2 on purpose: the `Model` rule; expression rules and the levels of a precedence cascade; an alternation that mixes quoted literals or assignments with rule references; a rule made only of quoted literals (an enumeration); the single-reference alias of point (c), which you measure and report with a `Recommended:` and leave as it is.

## DOVE

List the touched files before editing (more than three). Expected, confirm in your first read:

1. The place where EBNF problems are produced for the import and the EBNF tab (`frontend/src/codegen/textual/ebnfParse.ts` or `ebnfInverse.ts`; pick the one whose issues already block import and Apply, and say why): the two checks, with distinct codes.
2. `frontend/src/codegen/textual/ebnfInverse.ts`: the classification no longer lets an object-shaped rule with the suffix through.
3. `frontend/src/codegen/textual/__tests__/ebnfDiagnostics.test.ts`: TINY_A and TINY_B now also report U2 on `Type` and `Stmt`; new cases for U1, for the legal concrete-with-heirs form, and for each exclusion above.
4. One test that every forward-printed fixture passes both checks.
5. If the EBNF tab already registers a Monaco code-action provider for its language, a quick fix for U2 (rename the head and every use of the name as a reference); if it registers none, do not add the machinery: the message carries the fix, and you open a ticket.

Docs: `docs/discovery/discovery_2026-12-11_ebnf_choice_suffix.md` (the measures of points 1 and 2; opens with `## 0. Answer in brief`; goal, files read with line ranges, findings, questions with `Recommended:`), `docs/decisions.md` (R-TXT-116), the log entry in the inbox the `log-entry` skill names, the Status of this prompt, the user docs page of the EBNF dialect if one exists in this repo (one sentence on the suffix).

Row header format, exactly (free text inside the parentheses breaks `docs-digest`): `- **R-TXT-116** (2026-12-11, ratified by Alfonso 2026-12-11 18:42 «confermo», registered by P-2026-12-11-1845, evidence: measured, verified: agent, reversible: trunk).` Run `scripts/gates/__tests__/docsDigest.test.ts` and `decisionsQuery.test.ts` after writing it.

Out of scope: `ebnfDelta.ts`, `ebnfAnchors.ts`, `openTextualTab.tsx` beyond what blocking an Apply on an error already does; `baseGrammar.ts` and `concreteGrammar.ts` (if the forward printer can emit a violating form, stop with a question and a `Recommended:`, do not change the printer here); `frontend/src/model/opsem/`; every critical-zone file. No migration of EBNF texts stored in projects: a stored text that violates the rule shows the error when its tab opens.

## COME

- Read first: `CLAUDE.md`, the log, `docs/decisions.md` R-TXT-62, R-TXT-68, R-TXT-83, R-TXT-97, the files above. Verify every new identifier with a global grep before introducing it.
- Order: (1) the measures and the report, committed alone; (2) the red tests, then the checks, commit `feat(textual): the suffix _ of an EBNF rule means a choice rule (P-2026-12-11-1845)`; (3) one docs commit.
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build, `npm run test` on `src/codegen/textual` and `src/model/opsem`. Reds already on the trunk: `ebnfInverse` on seed 133, `dataManagerPicker`, `dcnToEsm`; `cascade`, `ebnfDelta`, `lowerBound` time out in a whole-suite run and pass alone (`ebnfDelta` alone takes 90 s); `check:codegen-lazy` on `ebnfDrafts.ts`; `check:docs` B and E. Note them, do not fix them.
- No subagents, no background tasks; `git add <files>`; seal a handoff before the context ceiling, with the headings `## Decisions taken` and `## Evidence` exactly (no suffix).
- Final line: `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`frontend/src/codegen/textual/ebnfInverse.ts` (rule kinds, about lines 200 to 215, and the abstract set, about 498 to 514); `frontend/src/codegen/textual/baseGrammar.ts` (the choice of an abstract class or of a concrete class with concrete heirs); `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md`; `docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md`.
