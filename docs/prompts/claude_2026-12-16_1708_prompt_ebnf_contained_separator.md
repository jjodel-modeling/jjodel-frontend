# Prompt for Claude Code: EBNF, a list of contained objects with a separator between them

Prompt-ID: P-2026-12-16-1708
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-16 · lane full (Phase 2) · 69d1f8e94 · verifica visiva non applicabile · log entry in docs/log-inbox/codegen.md
Lane: full (two-phase: the dialect, the syntax record, parser and printer)
Front: codegen
Depends: P-2026-12-13-0608 (one or more by the form, R-TXT-118 and 119, merged)
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-16 17:02 («si», to the chat's proposal of two lanes, this one first: the separator, which brings `else` and ordinary Pascal texts; unattended, merge and push when the checks are green). The shape is the chat's, with his veto.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-ebnfsep`, branch `ebnf-contained-separator`, cut from `alfonso-frontend-jjtl` at `3c1917233`; this prompt is the branch's first commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -1` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-16-1708 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Port 3001 is Alfonso's. Time limit 45 minutes for Phase 1 and 90 for Phase 2. `ebnfInverse.ts`, `parser.ts` and `concreteGrammar.ts` are long: grep and read windows. Commit subjects at most 72 characters without the `(P-...)` suffix. In a handoff the headings are exact (`## Decisions taken`, nothing after it). Lane P-2026-12-16-1709 runs beside this one and owns `src/model/opsem` and `src/model/objectLayer`: do not touch them.

## COSA

A grammar can say that the objects of a containment are separated by a token, as in every language with `;` between statements:

```
Compound ::= "begin" stmts+=Stmt_ {";" stmts+=Stmt_} "end" ;
Repeat   ::= "repeat" stmts+=Stmt_ {";" stmts+=Stmt_} "until" cond=Expr_ ;
```

The text is accepted with no issue, the model parses and prints with the separator between two objects and not after the last one, and an optional `else` after a statement reads as in Pascal.

## Evidence (measured by the chat on `3c1917233` with `inverseEbnf` and `forwardEbnf`)

- The two rules above, in a grammar otherwise accepted: `roundtrip`, «no record of the catalog styles prints this text»; the forward print of the nearest record is `"begin" Stmt_ {Stmt_} ";" "end"`. `"begin" {stmts+=Stmt_} "end"` is accepted.
- The separator of a list (`style.list.separator`, `ebnfInverse.ts` near 1403) exists for lists of values and references. Whether a block of contained objects can carry one was not read.
- The grammar that the prototype had to write instead is `frontend/src/model/opsem/__tests__/fixtures/pascal0/pascal0.ebnf` on branch `jjsem-pascal0` (`git show jjsem-pascal0:<path>`): a `;` at the end of each statement, a separate `Block`, no `else`.
- A choice takes the first alternative that can start on the token (`parser.ts`, `objectRule`, `alts.find(can)`), and a name can start `Assign`. So with `Assign` listed first, `for`, `if` and `while` read as variable names. The order follows the class rules. Found by the chat: with `Assign` last the programs parse.

## Phase 1: discovery, read-only

Report in `docs/discovery/discovery_2026-12-16_ebnf_contained_separator.md` (goal, files read with full paths, findings, dependencies and risks, open questions), committed. Answer:

- **Q1.** Where the separator of a contained list lives in the syntax record, and what it means for the catalog styles. A record that exists today must keep its bytes and its print.
- **Q2.** The forms to accept: one or more, zero or more as `[f+=X {";" f+=X}]`, and the separator of a list that is the last part before a closing token. Is an optional separator before the closing token (`; end`) in Pascal's sense an empty statement? Recommend: not accepted by the grammar, reported as an ordinary syntax error, unless it costs nothing.
- **Q3.** Parser and printer: LL(1) decision on the separator, recovery when it is missing or doubled, the layout (one object per line, the separator at the end of the line).
- **Q4.** `"if" cond=Expr_ "then" then=Stmt_ ["else" else=Stmt_]` nested in itself: which `if` takes the `else`; whether the LL(1) check refuses the grammar or warns. Pascal gives it to the nearest one.
- **Q5.** Keywords against names: a keyword of the grammar that can start a sibling alternative should win over a name whatever the order of the rules. Is it a small change in the choice, or a lane of its own? What would it do to existing texts with a variable called as a keyword?
- **Q6.** Cost: the record search of `inverseEbnf` is already slow on this grammar (2 to 4 s); measure it before, and estimate it after.

Close with the file list of Phase 2 (at most ten; otherwise slices) and one `Recommended:` per question. **Hard stop**: `Outcome: hard-stop`. Phase 2 runs in a new session after the chat's GO.

## Phase 2: acceptance, after the GO

1. This grammar is accepted with no issue, round trip included: the one of the prototype with `body=Compound "."`, the two rules above, no `;` inside the statements, and the `else` of Q4.
2. An ordinary Pascal text parses, prints and parses again to the same model, with `else` after a compound and after a simple statement, and nested `if`.
3. Every grammar and every stored text of the tests keeps record, print and model byte for byte.
4. A missing separator gives one error on its place, and the statements after it are read.
5. Two mutations, red then reverted.

Gates: typecheck, the tests under `src/codegen/textual` (known reds: 5 of `requiredRepeats`; `cascade`, `ebnfDelta`, `lowerBound`, `ebnfDiagnostics` time out under load, rerun them alone) and `src/model/opsem`, build. Decisions in `docs/decisions.md` from the first free R-TXT number; the header of a provisional row holds exactly `(2026-12-16, provisional, unattended, evidence: <measured|read|inferred>, verified: <agent|none|probe>, reversible: trunk).`, everything else in the text after it; then run `scripts/gates/__tests__/decisionsQuery.test.ts` and `docsDigest.test.ts`. Log entry in the inbox of the front and Status flip in one docs commit.
