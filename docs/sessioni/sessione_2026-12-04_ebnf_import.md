# Session 2026-12-04, chat C-2026-12-04-0035: EBNF to metamodel import

## State at end of session

Front `codegen`, new topic: importing a metamodel and its textual syntax record from an EBNF in the dialect the textual front prints. Spec `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` in force (R-TXT-60..63 ratified by Alfonso, R-TXT-64..67 provisional, unattended). On the trunk: P1/P2 comments in the printed EBNF (lane a), the import discovery, the dialect parser `frontend/src/codegen/textual/ebnfParse.ts` (lane c1), trunk at 36138ae68. Not pushed. The inverse itself (lane c2) and the command (lane d) are not started.

## Decisions

- R-TXT-60 (ratified, 00:52 «decidi tu»): the inverse is an import, not a grammar editor; acceptance A1 `forward(inverse(G)) = G` up to spaces, A2 round trip on metamodels up to declared losses, A3 report outside the image.
- R-TXT-61, R-TXT-62 (ratified): reference type and bounds as EBNF comments; text only, model text and accepted grammar unchanged (R-TXT-5 stands).
- R-TXT-63 (ratified): inheritance loss accepted in the first slice with prefix pull-up, measured before deciding more; literal case loss accepted; «Import from EBNF» command on an empty metamodel.
- R-TXT-64..67 (provisional): duplicate rule names refused (forward guard as a ticket); spec corrections from the discovery (multi-line expression rules, unescaped literals refused, `f?=` row dropped, `roots` default, losses L6..L14); style recognition by minimum description, unprinted style parameters as loss L8; build path JjScript M2 through `applyAsOneStep` plus `writeTextualSyntax` in one undo group.

## Lanes

| Prompt-ID | Lane | Outcome | Commits |
|---|---|---|---|
| P-2026-12-04-0058 | a, P1/P2 comments | done, merged | 77abfa893, merge ba1c9ce23 (P-2026-12-04-0108), closure 274e2bcb9 |
| P-2026-12-04-0059 | b, discovery | hard-stop after a context-ceiling handoff and fresh resume | report 8d63d6b51, merge bfc204eb6 (P-2026-12-04-0119), closure 3187a3f85 |
| P-2026-12-04-0125 | c1, dialect parser | done, merged | 8672d4aa8, merge 70aa49703 (P-2026-12-04-0147), closure 36138ae68 |

## Findings worth keeping

- Lane a prints bounds only where the caller passes the metamodel lookup: the Text tab does, `textualView` and `metamodelGrammar` do not. `baseGrammar.ts` gained an optional `nameBounds`.
- Discovery: §6.4 pull-up is never wrong, but 11 of 20 fixtures lose part of the hierarchy, always a superclass with no choice rule in the text (single heir, untyped, or no heirs). A `(* C extends S *)` comment (P3) would close all of them.
- Two catalog styles can print the same EBNF; string and comment syntax never appear in it.
- Parser c1: a literal like `a" "b` prints as two valid literals, so only an escaping printer can close risk R1 (forward-guard ticket of R-TXT-64). The parser also refuses `?=` and rules named like terminals.

## Open questions for Alfonso

1. Open P3 `(* C extends S *)` now, as lane a2 on the forward printer before lane c2? Recommended: yes. Reopens R-TXT-63.
2. Delete the untracked vitest cache `docs/discovery/harness/node_modules/` in `~/jjodel-w-ebnfimport`? Recommended: yes.

## Next steps

1. On Alfonso's answer to question 1: lane a2 (if yes), then lane c2 `ebnfInverse.ts` with A1/A2 property tests and a seeded metamodel generator, then lane d (command, JjScript emission, undo group, browser smoke).
2. Add the spec row to `claude/spec_attive.md` in the Project Knowledge and this chat's section to `sessione_CORRENTE.md`.
3. Open the forward-guard ticket of R-TXT-64 (duplicate rule names, literal escaping).
