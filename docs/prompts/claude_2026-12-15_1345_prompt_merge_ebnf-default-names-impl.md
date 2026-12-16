# Prompt: merge ebnf-default-names-impl into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-15-1345
Chat: C-2026-12-14-1317
Front: codegen
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-15 · lane full · 0e58f6d94 · verifica visiva non applicabile · log entry in docs/log-inbox/codegen.md
Request: none (chat C-2026-12-14-1317 runs in a cloud session whose claude.ai URL is not known to it)
Authorization: Alfonso, chat C-2026-12-14-1317, 2026-12-15 10:23 («ok alle raccomandazioni in /lane auto»), ratifying R-TXT-121..127 and the standing plan of that /lane auto to merge them.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-15-1345 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground through `node scripts/run-quiet.mjs`. No push. Do not use port 3001.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `b2e8d01f9`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `ebnf-default-names-impl` into the trunk with one merge commit, `--no-ff`, of the explicit sha `9282af9b4`, in the shape of `ee111a4b4` (read its body first). The branch forked at `b2e8d01f9` and carries the prompt of P-2026-12-15-1235 and `939c1cdee` (R-TXT-121, group binding read on input), `c06ab5336` (R-TXT-125, plural table), `12afcc9a4` (R-TXT-123, default feature names), `59376a5a3` (R-TXT-124, shorter print), `9282af9b4` (log and Status). Measured with `git merge-tree`: no conflict. Gates on the merged tree: typecheck, `src/codegen/textual` and `src/model/opsem` tests (rerun timeouts with `--maxWorkers=3`), build; the 5 known `requiredRepeats.test.ts` failures with the ticket's values are pre-existing. Check with `parseRows` of `frontend/scripts/gates/docs-digest.ts` that the register parses. Any other failure is a stop with `Outcome: question` and a `Recommended:` line. Then a docs commit with this prompt's log entry and Status flip.

## RIFERIMENTI

P-2026-12-15-1235 (the branch), P-2026-12-15-1122 (previous merge), R-TXT-121..125.
