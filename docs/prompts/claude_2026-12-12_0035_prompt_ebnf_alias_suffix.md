# Prompt for Claude Code: EBNF dialect, aliases and expression rules take the suffix `_` too

Prompt-ID: P-2026-12-12-0035
Chat: C-2026-12-10-2336
Status: eseguito 2026-12-12 · lane fast · e117a7afe (code) · R-TXT-117 registered (provisional, unattended) · V2 measured in docs/discovery/discovery_2026-12-11_ebnf_choice_suffix.md §7 · log entry in docs/log-inbox/codegen.md
Lane: fast
Front: codegen
Depends: P-2026-12-11-1845 (R-TXT-116, merged as 0936e3172)
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (Alfonso's words kept locally by lane-run)

## COSA

Close the two cases P-2026-12-11-1845 left open in its discovery (`docs/discovery/discovery_2026-12-11_ebnf_choice_suffix.md`, §6). Both give a wrong metamodel today without an error. Decided by the chat on Alfonso's delegation («decidi tu», 2026-12-12 00:30); register as R-TXT-117 (check that the number is free), provisional and unattended, Alfonso keeps a veto.

- V1. A rule whose body is one rule reference and nothing else (`A ::= B ;`), named without the suffix, is an error. It is a choice of one rule, so by R-TXT-116 it is spelled `A_`. The message says so: rename `A` to `A_` and use `A_` where it is referenced. Measured by 1845: today it gives an empty concrete class `A` that `B` does not extend.
- V2. An expression rule (the multi-line form that the inverse reads as a precedence cascade or an expression rule) whose name lacks the suffix is an error. 1845 read in the code that such a rule gets its class name with the last letter cut off, and did not run it: measure it first (one case, the class names that come out), then add the check.

Same conventions as R-TXT-116: errors of the inverse with line and column on the rule head, blocking import, Apply and draft save; the `Model` rule is exempt; nothing the forward printer emits may trip them (extend the test of 1845 that runs every forward-printed fixture).

A known cost, to state in the row and in the report: published grammars are full of alias rules, and under V1 each of them must be renamed before Jjodel accepts the text. That limits the «identical to the standard» goal of the text-as-master amendment (R-TXT-74 keeps alias nonterminals). Say in the closing report how the two rows read together, with a `Recommended:` if they conflict.

## DOVE

1. `frontend/src/codegen/textual/ebnfInverse.ts`: the two checks beside those of R-TXT-116. Reuse the code `choice-unsuffixed` for V1 if the message can carry the difference, else a new code; a new code for V2.
2. `frontend/src/codegen/textual/__tests__/ebnfDiagnostics.test.ts`: the cases, red first; each exemption; the forward-printed fixtures.

Docs: append the V2 measure to `docs/discovery/discovery_2026-12-11_ebnf_choice_suffix.md` as a dated section (do not rewrite the rest); `docs/decisions.md` (R-TXT-117); the log entry in the inbox the `log-entry` skill names; the Status of this prompt.

Row header format, exactly: `- **R-TXT-117** (2026-12-12, provisional, unattended, evidence: measured, verified: agent, reversible: trunk).` Who decided and on whose delegation goes after the closing parenthesis. Run `scripts/gates/__tests__/docsDigest.test.ts` and `decisionsQuery.test.ts` after writing it.

Out of scope: every other file of `frontend/src/codegen/textual/`, `frontend/src/model/opsem/`, the forward printer, a quick fix (the ticket of 1845 covers it), every critical-zone file.

## COME

- Read `CLAUDE.md`, the log, R-TXT-116 and the discovery of 1845 first.
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build, `npm run test` on `src/codegen/textual` and `src/model/opsem`. Reds already on the trunk: `ebnfInverse` on seed 133, `dataManagerPicker`, `dcnToEsm`; `cascade`, `ebnfDelta`, `lowerBound` time out in a whole-suite run under load and pass alone (`ebnfDelta` alone takes 90 s): run `ebnfDelta` once alone with a long timeout instead of rerunning the suite. `check:docs` B and E.
- No subagents, no background tasks. One code commit, `feat(textual): alias and expression rules of an EBNF take the suffix _ (P-2026-12-12-0035)`, then the docs. Seal a handoff before the context ceiling, with the headings `## Decisions taken` and `## Evidence` exactly.
- Final line: `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-11_ebnf_choice_suffix.md`; `docs/decisions.md` R-TXT-74, R-TXT-83, R-TXT-116; `docs/prompts/claude_2026-12-11_1845_prompt_ebnf_choice_suffix.md`.
