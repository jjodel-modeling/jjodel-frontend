# Prompt for Claude Code: JjSem, a fragment card lists everything that is left to complete

Prompt-ID: P-2026-12-16-1318
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-16 · lane object-layer · 717fda848, 7e3e10c3a
Lane: full (short: discovery folded in, no hard stop before the code)
Front: object-layer
Depends: P-2026-12-16-1112 (Create fragments, R-OPS-55..60, merged by P-2026-12-16-1238)
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-16 13:16 («si», to the chat's proposal: report the missing initial arc, show on the card all that is left to complete; unattended, with merge and push when the checks are green). The shape below is the chat's, with his veto.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-jjsemtodo`, branch `jjsem-card-todo`, cut from `alfonso-frontend-jjtl` at `ee6293245`; this prompt is the branch's first commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -1` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-16-1318 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Port 3001 is Alfonso's. Time limit 60 minutes. Commit the code as soon as the gates are green, before the probe. `OpsemGraphView.tsx`, `opsemFragLayout.ts` and its test are long: grep and read windows, never the whole file. In a handoff use the headings exactly as `lane-run` wants them (`## Decisions taken`, with nothing after it).

## COSA

1. **Missing initial arc.** When the text has a short `start F f` and the fragment of `F` is written with no `initial` item, the desugarer reports it on the head of that fragment: code `fragment-no-initial`, an error tolerated by `UNDER_CONSTRUCTION`, message in the shape of its neighbours (`the frame p of Program has no initial arc: write 'initial -> ...'`). Not reported on a frame the run does not start in, on a long `start F f = e`, or when there is no `start` at all (the idle bar says that already, R-OPS-58).
2. **The whole list on the card.** A card under construction shows everything it misses, not only its first error. Each entry is the line to write, short and in the monospace font: `initial -> ...`, `w -> ...`, `final(w.body) -> ...`. Order: initial, step, then the slots in the order of the class. The full message of an entry is its title and its accessible name. A card with a real error (mode `error`) keeps its one error line as it is.

Out of scope: clicking an entry to start the operation, the Problems panel, the Model view, the idle bar, any change to what compiles apart from point 1.

## Evidence (read by the chat on `ee6293245`; confirm, do not trust)

- `opsemDesugar.ts`, end of `fragment(f)`: `fragment-unwired` per slot, then `fragment-no-step` (R-OPS-59). `initialSeen` is there already. Grep of the folder finds no report of a missing `initial`.
- `opsemFragLayout.ts:949` `opsemFragCardMode` returns `{ kind: 'editable', error: errs[0].message }`: only the first error leaves it.
- `OpsemGraphView.tsx:481` `errorText` draws that one line; `.scss` about line 622, `&__error`: one line, cut with dots, taking no width of its own.
- The crop `docs/discovery/crops/jjsem_scaffold_created.png` shows the two faults: `Program` with no word on its initial arc, `While` naming `w.body` and not the missing step.

## COME

- Do not parse messages to build the entries. Add an optional member to the diagnostic (for example `todo?: string`), set by the three reports, and an optional `todo` list on the `editable` card mode beside `error`, which stays as it is for its readers. Grep every name before adding it.
- The entries wrap inside the width of the card; the card does not get wider because of them. The cards of a complete semantics do not change by a pixel: check the layout tests.
- The tone is that of a thing to do, not of a fault: a short label `To complete` in the secondary text colour, the entries with the tokens the file uses already. Light theme only.
- The Problems panel keeps the full messages, so `fragment-no-initial` appears there too.
- Register from the first free R-OPS number (R-OPS-60 is the last the chat read). The header of a provisional row holds exactly `(2026-12-16, provisional, unattended, evidence: <measured|read|inferred>, verified: <agent|none|probe>, reversible: trunk).` and nothing else; request, veto and Prompt-ID go in the text after it. Run `scripts/gates/__tests__/decisionsQuery.test.ts` and `docsDigest.test.ts` after writing the rows: the previous merge stopped on them.

## DOVE

`frontend/src/model/opsem/opsemDesugar.ts`, `opsemTypes.ts` (or where `OpsemDiagnostic` is declared), `frontend/src/codegen/textual/ui/opsemFragLayout.ts`, `OpsemGraphView.tsx`, `OpsemGraphView.scss`, their test files, `docs/decisions.md`, the log inbox, this prompt's Status. No critical-zone file. Anything else: `Outcome: question`.

## Acceptance

1. Every `.opsem` fixture gives no new diagnostic and compiles to the same program.
2. After Create fragments on tiny3 with `Stmt`: `Program` lists `initial -> ...` and `final(p.body) -> ...`; `While` lists `w -> ...` and `final(w.body) -> ...`; `If` lists `i -> ...`, `final(i.then) -> ...`, `final(i.else) -> ...`; `Break` lists `b -> ...`.
3. Each entry goes away when the card operation that satisfies it is applied, and the line goes away with the last one.
4. A frame not named by `start`, and a long `start`, raise no `fragment-no-initial`.
5. Two mutations, red then reverted: the condition on `start` removed; only the first entry kept.

Gates: typecheck, the tests under `src/model/opsem` and `src/codegen/textual` (known reds on the trunk: 5 of `requiredRepeats`; `cascade` and `ebnfDelta` time out under load, rerun them alone), the two register tests, build. Probe on a port of your own with crops `docs/discovery/crops/jjsem_todo_created.png` (all the cards after Create fragments) and `jjsem_todo_while_partial.png` (`While` with one entry left).

Closure: log entry in `docs/log-inbox/object-layer.md` and Status flip in one docs commit. Code commit: `feat(jjsem): list on a fragment card all that is left to complete`.

## RIFERIMENTI

R-OPS-39, 41, 55 to 60 in `docs/decisions.md`; `docs/discovery/discovery_2026-12-16_jjsem_fragment_scaffold.md` F2, F6, F9 (the discovery this lane rests on; what it adds goes in the log entry, under Notes).
