# Prompt: merge jjsem-no-final-labels into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-14-1855
Chat: C-2026-12-14-1317
Front: object-layer
Lane: full (merge; one conflict measured, in docs/decisions.md)
Status: da eseguire
Request: none (chat C-2026-12-14-1317 runs in a cloud session whose claude.ai URL is not known to it)
Authorization: Alfonso, chat C-2026-12-14-1317, 2026-12-14 18:52 («si», to the merge of jjsem-no-final-labels).
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-14-1855 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground through `node scripts/run-quiet.mjs`, never as a background task. No push. Do not use port 3001.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `1d8a7c194`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-no-final-labels` into the trunk with one merge commit, `--no-ff`, of the explicit sha `285ecede3`, in the shape of `4b729662c` (the last JjSem merge commit on `alfonso-frontend-jjtl`; read its body first). The branch forked at `3e0b58fa2` and carries: the prompt of P-2026-12-14-1805; `3158ec961`, a cherry-pick of the trunk's `1d8a7c194` (R-OPS-48..51 headers without nested parentheses); `a1c1ff8c1` no `final` label on any wiring arc; `f760a5ce0` R-OPS-52 and the R-OPS-50 erratum, crops; `efe9338a1` log and Status; `7e832952a` wiring arcs solid on fragment cards; `770c93fbc` effects of a step as a pill on the arc; `0a9a6f582` R-OPS-53, R-OPS-54, crops; `285ecede3` second log entry and Status.

## COME

1. `git merge --no-ff 285ecede3`. Measured beforehand with `git merge-tree`: one conflict, `docs/decisions.md`. Both sides carry the same header fix (`1d8a7c194` and its cherry-pick `3158ec961`); the branch adds the R-OPS-50 erratum and R-OPS-52..54 next to those rows. Resolve by taking the branch's text for R-OPS-48..54 and keeping every trunk row outside that range untouched; then check with `parseRows` of `scripts/gates/docs-digest.ts` that the register parses (as `lane-run` reads it). Any other conflict is a stop with `Outcome: question` and a `Recommended:` line.
2. Gates on the merged tree: typecheck, `opsemFragLayout.test.ts`, the opsem tests, build. The 5 known failures of `requiredRepeats.test.ts` are pre-existing: check they are the same 5, and report.
3. Commit the merge with the body in the shape of `4b729662c`; then a docs commit with the log entry and the Status flip of this prompt.
4. Crop the `Assign` and `WHILE` cards of tiny3 in the Fragments view on the merged tree (`docs/discovery/crops/jjsem_effects_assign_merged.png`, `jjsem_nofinal_while_merged.png`), with vite on a port of your own in a temporary worktree as P-2026-12-14-1655 did.

## RIFERIMENTI

P-2026-12-14-1805 (the branch), P-2026-12-14-1655 (previous merge), R-OPS-48..54.
