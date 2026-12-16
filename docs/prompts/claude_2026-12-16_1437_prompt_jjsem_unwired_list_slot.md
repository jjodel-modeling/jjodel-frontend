# Prompt for Claude Code: JjSem, an arc into a list slot not wired yet keeps its card editable

Prompt-ID: P-2026-12-16-1437
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-16 · lane object-layer · 4d105f758
Lane: full (short: one cause known, discovery folded in, no hard stop before the code)
Front: object-layer
Depends: P-2026-12-16-1318 (To complete list, R-OPS-61 and 62, merged by P-2026-12-16-1359)
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-16 14:33 («Si», to the chat's proposal: the card stays editable, the arc goes to the first element of the list, the missing wiring stays in the list; unattended, merge and push when the checks are green).
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-jjsemlist`, branch `jjsem-unwired-list`, cut from `alfonso-frontend-jjtl` at `3334db0e1`; this prompt is the branch's first commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -1` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-16-1437 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Port 3001 is Alfonso's. Time limit 45 minutes. Commit the code as soon as the gates are green, before the probe. Grep and read windows of `OpsemGraphView.tsx`, `opsemFragLayout.ts` and its test, never the whole file. In a handoff the headings are exact (`## Decisions taken`, nothing after it).

## COSA

On a card under construction, an arc into a list slot that has no wiring yet turns the whole card read-only with an error: `initial -> p.body` on `Program`, `b -> b.stmts` on `Block`. The To complete list puts `initial` and the step before the slots, so whoever follows it in order runs into this.

After this lane such a card is read and stays editable. The arc is drawn to the `first` place of the list; the branch for the empty list is not drawn, because where it goes is what the missing wiring will say; the list still shows `final(p.body) -> ...`. Once the wiring is written the card is drawn exactly as today, both branches.

## Evidence (read by the chat on `3334db0e1`; confirm by a failing test first)

`opsemFragments.ts`, `read`, `targetEnds`, case `'slot'`: for a list slot, `const w = wiring.get(feature)`; with no `w`, `empty` is `[]` and the line `problems.push(... passes through to a target that is itself a list or none: not read yet)` makes the card `notRead`. `fragment-unwired` reports the same gap already, and the view tolerates it (`UNDER_CONSTRUCTION`). The Program case was met in the app by P-2026-12-16-1318; the Block case was only read.

## COME

- Separate the two cases that share the message. No wiring at all (`w` undefined): return the non-empty branch alone, no problem. A wiring whose target is itself a list, or a cycle: the problem stays, word for word.
- Check what else refuses the same text before the drawing (`target` in `opsemDesugar.ts`, the rule numbers of the origin map for the step of `Block`). If a second cause keeps the card read-only, fix it only inside the files of DOVE; otherwise `Outcome: question`.
- Without `tolerate` nothing changes: `fragment-unwired` keeps the fragment unread there, and an incomplete semantics still does not compile.
- The same arc can be a branch of a test, a wiring of another slot, or a catch: all go through `targetEnds`. Cover a test branch too.

## DOVE

`frontend/src/model/opsem/opsemFragments.ts`, its test, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, and `opsemFragLayout.ts` only if the layout or the addresses need it. `docs/decisions.md`, the log inbox, this prompt's Status. No critical-zone file.

## Acceptance

1. After Create fragments on tiny3 with `Stmt`: `initial -> p.body` on `Program`, written from the card, leaves the card `editable`, with the arc to `first` and only `final(p.body) -> ...` in the list. Same for `b -> b.stmts` on `Block`, with `final(b.stmts) -> ...`.
2. The arc just written can be selected, retargeted and deleted from the card.
3. Completing tiny3 from its cards in the order of the To complete lists gives, card by card, no read-only state, and at the end the same program as `tiny3.frag.opsem` with its fragments in metamodel order.
4. Every complete fixture: same nodes, edges, links and layout as before, same program.
5. A wiring whose target is another list still gives today's message.
6. One mutation, red then reverted: the problem pushed again with no wiring.

Gates: typecheck, the tests under `src/model/opsem` and `src/codegen/textual` (known reds: 5 of `requiredRepeats`; `cascade`, `ebnfDelta` and `lowerBound` time out under load, rerun them alone), build. Probe on a port of your own: Program and Block in the order of their lists; crops `docs/discovery/crops/jjsem_unwired_program.png` and `jjsem_unwired_block.png`, each taken after the first arc.

Register the choice in `docs/decisions.md` from the first free R-OPS number (the chat read R-OPS-62 as the last). The header holds exactly `(2026-12-16, provisional, unattended, evidence: <measured|read|inferred>, verified: <agent|none|probe>, reversible: trunk).`; veto, request and Prompt-ID go in the text after it. Then run `scripts/gates/__tests__/decisionsQuery.test.ts` and `docsDigest.test.ts`.

Closure: log entry in `docs/log-inbox/object-layer.md`, which also closes the ticket left by P-2026-12-16-1318, and Status flip, in one docs commit. Code commit: `fix(jjsem): keep a card editable when an arc enters a list slot not wired yet`.

## RIFERIMENTI

R-OPS-27, 41, 57, 59, 61, 62 in `docs/decisions.md`; the ticket in the log entry of P-2026-12-16-1318.
