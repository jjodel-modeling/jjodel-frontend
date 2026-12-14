# JjSem Fragments view: no `final` label on any wiring arc

Prompt-ID: P-2026-12-14-1805
Chat: C-2026-12-14-1317
Front: object-layer
Lane: full (short: discovery folded in, no hard stop before Phase 2)
Status: eseguito 2026-12-14 · lane object-layer · a1c1ff8c1, 7e832952a, 770c93fbc
Request: none (chat C-2026-12-14-1317 runs in a cloud session whose claude.ai URL is not known to it)
Authorization: Alfonso, chat C-2026-12-14-1317, 2026-12-14 18:00 («togliamo l'etichetta final»), after seeing that P-2026-12-14-1330 kept the `final` labels on wirings into positions (While `final(w.body) -> w`, the Program frame).
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-jjsem-final`, branch `jjsem-no-final-labels`, at `3e0b58fa2` (trunk, pushed) plus the commit that adds this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-14-1805 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane. No subagents. Long commands in the foreground through `node scripts/run-quiet.mjs`. No push, no merge. Time limit 45 minutes. Do not use port 3001 (Alfonso's dev server); probes use their own port, as P-2026-12-14-1655 did. Commit with `git add <files>`, never `git add .`.

## COSA

1. On a fragment card, every dashed wiring arc of attribute `final` carries no label, whatever it points to: into the unnamed final (already so since R-OPS-51), into a position (While: `final(w.body) -> w`), into `done` or a position of the Program frame. Catches and other attributes (`break`, `continue`, named exits, ordinary attribute links) keep their labels. The dash alone reads as "when the slot ends".
2. Fix R-OPS-50's text: the unnamed final is laid out at 20×20 (measured by P-2026-12-14-1330 and P-2026-12-14-1655), not 22×22. Correct the size where the code or its comment says 22 only if the code is wrong; otherwise correct the row.
3. A new row R-OPS-52 amending R-OPS-51 (scope widened to every `final` wiring), citing the Authorization. R-OPS-50's size fix is an erratum noted under the row, not a new decision.

## DOVE

`frontend/src/codegen/textual/ui/opsemFragLayout.ts` (where links get `lines: [{ text: \`${l.attr}${alt}\` … }]`, around line 244, and the R-OPS-51 condition added by `5a4311f13`), `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts` (pinned edge strings and card sizes that change), `docs/decisions.md`. The Model view draws `attr` links too (`OpsemGraphView.tsx`): read whether its `final` links carry a label; if they do, report it and leave it unchanged (this request names the Fragments view).

## COME

Read the R-OPS-51 condition first and widen it; keep the change minimal. Update the pinned tests in the same commit. Gates: typecheck, `opsemFragLayout.test.ts`, the opsem tests (the 5 known `requiredRepeats.test.ts` failures are pre-existing), build. Crop the `WHILE` card and the Program frame card of tiny3 after the change into `docs/discovery/crops/jjsem_nofinal_while.png` and `jjsem_nofinal_program.png`. Then the log inbox entry (`docs/log-inbox/object-layer.md`), the Status flip.

## RIFERIMENTI

R-OPS-14, R-OPS-50, R-OPS-51; P-2026-12-14-1330 (trims), P-2026-12-14-1655 (merge).
