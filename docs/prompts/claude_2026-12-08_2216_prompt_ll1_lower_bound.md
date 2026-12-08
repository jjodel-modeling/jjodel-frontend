# Textual: honour the lower bound `(* 1 *)` in the LL(1) check and in the parser

Prompt-ID: P-2026-12-08-2216
Chat: C-2026-12-05-2352
Front: codegen
Lane: full (single session: short read, tests first, fix)
Status: eseguito 2026-12-08 · lane ll1-lower-bound · 681b2ba2a · verifica visiva passata 2026-12-08 (chat, RC-23)
Depends: none
Request: Alfonso, chat C-2026-12-05-2352, 2026-12-08 22:15 (kept locally in request.md)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-ll1min`, branch `ll1-lower-bound`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-08-2216 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. One probe run per tool call. Commit as soon as the gates are green. Probe port 3019.
No push, no merge. Time limit 75 minutes. Read large files by sections (grep first). If the context ceiling approaches,
write the handoff with exactly the six plain headings (`## Task`, `## Scope`, `## Decisions taken`, `## Evidence`,
`## Current diff`, `## Remaining checks`). Do not write the closure commit before the chat's visual GO.

## WHAT

In the Jjodel EBNF dialect a feature of multiplicity 1 is printed inside square brackets with its lower bound in a
comment (R-TXT-62), e.g. `["else" else=Stmt_ (* 1 *)]`, `[target=REF (* Decl 1 *)]`. The LL(1) check of the Text tab
reads the brackets and ignores the bound, so it treats required parts as optional. On Tiny form 2
(`frontend/src/model/opsem/__tests__/fixtures/tiny2/tiny2.ebnf`) this gives two warnings:

- «the keyword of If.else: not LL(1): "else" can both start the optional part and follow it»
- «the positional (no keyword) of Assign.target: not LL(1): ID can both start the optional part and follow it»

Make the LL(1) check, and the parser where it decides whether to try an optional part, treat a bracketed part whose
feature has lower bound 1 as required. Expected: no warning on `tiny2.ebnf`; form 1 `tiny.ebnf` loses its
`Assign.target` warning for the same reason; a part with lower bound 0 keeps today's behaviour and its warnings;
printed text unchanged (A1 still holds on the 23 fixtures and the 200 seeds); a text missing a required part now gets
a parse error at that part instead of a partial object, with a message that names the feature.

Out of scope: reserving keywords (a separate choice), the free EBNF notation, changes to the dialect or to the printer.

## HOW

Find where the LL(1) check builds FIRST/FOLLOW for optional parts and where the parser enters them (grep `not LL(1)`,
`can both start the optional part`), and where the lower bound of R-TXT-62 is read into the syntax record. Tests first,
red before the code: the two warnings gone on `tiny2.ebnf`, the form 1 warning gone, a lower-bound-0 case still warned,
a missing required part reported as an error, A1 on the fixtures and seeds. Probe on 3019: import `tiny2.ebnf`, open a
model with `gcd2.tiny`, crop of the Text tab header with no warnings, and of a broken text (`set := 3`) with the new
error. Gates: typecheck, build, vitest (expected reds: NAV2 mock, dcnToEsm timeout under load; name any other),
`check:codegen-lazy`, `check:addonly`. Then hard stop; log entry in `docs/log-inbox/codegen.md`, provisional R-TXT row
(header only date, provisional, unattended, evidence, verified, reversible) and Status flip go in one closure commit
after the chat's GO.

## REFERENCES

R-TXT-62, R-TXT-72..83, `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md`, P-2026-12-06-1940.
