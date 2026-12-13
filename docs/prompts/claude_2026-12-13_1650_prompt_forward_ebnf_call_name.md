# Prompt for Claude Code: forwardEbnf drops the class name in a call layout with a name keyword

Prompt-ID: P-2026-12-13-1650
Chat: C-2026-12-13-0108
Status: da eseguire
Lane: full (diagnosis, then the fix; hard stop if the fix needs a decision of the EBNF front)
Front: codegen
Request: Alfonso, chat C-2026-12-13-0108, 2026-12-13 16:45 («si» to a separate codegen lane for the printer defect found by P-2026-12-13-1300)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-ebnfcallname`, branch `forward-ebnf-call-name`, cut from `alfonso-frontend-jjtl` at the commit that
adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are
as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-1650 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. Grep, never read a file over 600 lines
whole. No push, no merge, no browser. Run single test files, never the whole suite. Do not touch
`~/jjodel-w-seededcorpus`: it holds uncommitted work of P-2026-12-13-1300, which resumes after this lane.

## COSA

P-2026-12-13-1300 (`docs/discovery/discovery_2026-12-13_seeded_corpus.md`, the blocker section and §3) found that a
class whose only feature is its name, with `layout: 'call'` and a name keyword, prints `A ::= "A" "(" ")" ;`: the name
feature is lost. The old corpus never produced this combination; the new seeded corpus does in seeds 115 and 135. It
is not one of the declared losses L1..L15 of `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` §4, so it
is a defect of the forward printer (`forwardEbnf`, grep for it under `frontend/src/codegen/textual/`), not of the test.

1. Reproduce with a minimal metamodel in a unit test (one class, the name feature only, call layout, a name keyword):
   today's output and the expected one. The expected print must keep the name and round-trip through `inverseEbnf`
   (A1 of R-TXT-60: `forward(inverse(G)) = G` for every G the forward direction prints).
2. Find the cause (file:line) and fix it with the smallest change. Check the neighbouring layouts (call without a name
   keyword, call with more features, the other layouts with a name keyword) keep their prints: run
   `ebnfInverse.test.ts`, `requiredParts.test.ts`, `requiredRepeats.test.ts` and the EBNF print tests alone, before and
   after, and compare.
3. If the right print is not obvious from the existing rules (R-TXT rows in `docs/decisions.md`, the spec), hard stop
   with the options and a `Recommended:` line instead of choosing.

## DOVE

The printer module that holds `forwardEbnf` and the test file next to its existing tests; nothing else.

## COME

Commits with `git add <file>`: the test that fails first (`test(codegen):`), the fix (`fix(codegen):`), the report
`docs/discovery/discovery_2026-12-13_forward_ebnf_call_name.md` (short), the log entry at the end of
`docs/log-inbox/codegen.md`, the Status flip. `npx tsc --noEmit` clean. Hard stop after it.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-13_seeded_corpus.md`, R-TXT-60, R-TXT-118, the EBNF import spec §4 (losses L1..L15).
