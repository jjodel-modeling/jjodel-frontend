# Prompt: merge jjsem-fragment-trims into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-14-1655
Chat: C-2026-12-14-1317
Front: object-layer
Lane: full (merge; one conflict measured, in docs/decisions.md)
Status: da eseguire
Request: none (chat C-2026-12-14-1317 runs in a cloud session whose claude.ai URL is not known to it)
Authorization: Alfonso, chat C-2026-12-14-1317, 2026-12-14 16:50 («fai il merge»).
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-14-1655 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground through `node scripts/run-quiet.mjs`, never as a background task. No push.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `e941b6620`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-fragment-trims` into the trunk with one merge commit, `--no-ff`, of the explicit sha `821abca83`, in the shape of `e941b6620` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `d7941c8a4`. The branch carries 9 commits on top of the base: the prompt and discovery of P-2026-12-14-1330, three feature commits (`fbea5e823` arrow to the test and dashed pill, `9e6f29f17` rule lines out of the card, `5a4311f13` no `final` caption and label), `4647256dd` R-OPS-48..51, crops, log inbox entry, Status flip.

Since the base the trunk took `jjsem-drop-marker-ids` (P-2026-12-14-1315, merged by P-2026-12-14-1403), which removed unused marker-id helpers in `opsemFragLayout.ts` and added an R-OPS-47 note.

## COME

1. `git merge --no-ff 821abca83`. Measured beforehand with `git merge-tree`: one conflict, `docs/decisions.md`; `opsemFragLayout.ts` and its test auto-merge. Resolve `docs/decisions.md` by keeping both sides: the trunk's R-OPS-47 note and the branch's R-OPS-48..51, in number order. If R-OPS-48..51 collide with numbers the trunk already uses, renumber the branch's rows to the next free numbers and fix every reference to them in the branch's files (prompt, discovery, log inbox), saying so in the merge body. Any other conflict, or an auto-merge that leaves `opsemArcMarkerEnd` or another removed helper referenced, is a stop with `Outcome: question` and a `Recommended:` line.
2. Gates on the merged tree: typecheck, `opsemFragLayout.test.ts`, the opsem tests that passed on both sides, build. The known failures of `requiredRepeats.test.ts` (5/37, pre-existing at `0e246a49a`, ticket in `docs/log-inbox/jjsem-fragment-trims.md`) are not caused by this merge: check they are the same 5, and report.
3. Commit the merge with the body in the shape of `e941b6620`; then a docs commit with the log entry and the Status flip of this prompt.
4. Crop the `IF i` card of tiny3 in the Fragments view on the merged tree (`docs/discovery/crops/jjsem_trims_if_merged.png`).

## RIFERIMENTI

P-2026-12-14-1330 (the branch), P-2026-12-14-1315 and P-2026-12-14-1403 (marker-id helpers removed), R-OPS-47..51.
