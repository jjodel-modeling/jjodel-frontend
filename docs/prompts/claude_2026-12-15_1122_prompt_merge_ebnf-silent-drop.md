# Prompt: merge ebnf-silent-drop into alfonso-frontend-jjtl, renumbering R-TXT-120..126

Prompt-ID: P-2026-12-15-1122
Chat: C-2026-12-14-1317
Front: codegen
Lane: full (merge; three conflicts measured and a register number collision)
Status: eseguito 2026-12-15 · lane full · ee111a4b4 · verifica visiva non applicabile · log entry in docs/log-inbox/codegen.md
Request: none (chat C-2026-12-14-1317 runs in a cloud session whose claude.ai URL is not known to it)
Authorization: Alfonso, chat C-2026-12-14-1317, 2026-12-15 10:23 («ok alle raccomandazioni in /lane auto»), which ratified R-TXT-121 and the rows of the discovery P-2026-12-14-1850, and the standing plan of that /lane auto to merge them.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-15-1122 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground through `node scripts/run-quiet.mjs`. No push. Do not use port 3001.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `44a8d4ca8`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## Context

The branch `ebnf-silent-drop` (tip `d8dcdb31f`, P-2026-12-15-1025, forked at `154422bbf`) registers R-TXT-120..126 (EBNF default names, ratified 2026-12-15 10:23) and closes the silent drop of unbound non-terminals (`3bc72215d`, R-TXT-121 of the branch). Meanwhile the trunk took a different R-TXT-120 (P-2026-12-14-1858, «the record search prints each draft once», ratified in `a4b2a5a9f`) and changed `ebnfDiagnostics.test.ts` (`487a80142`, «reads each EBNF text once») and `docs/log-inbox/codegen.md`. The two R-TXT-120 are different decisions: the trunk's keeps its number.

## COSA

1. `git merge --no-ff d8dcdb31f`, in the shape of the last merge commit on the trunk (read its body first). Measured beforehand with `git merge-tree`: conflicts in `docs/decisions.md`, `docs/log-inbox/codegen.md` and `frontend/src/codegen/textual/__tests__/ebnfDiagnostics.test.ts`.
2. **Renumber the branch's rows** by one: its R-TXT-120..126 become R-TXT-121..127 (120→121, 121→122, 122→123, 123→124, 124→125, 125→126, 126→127), keeping the trunk's R-TXT-120 untouched. Fix every reference to the branch's numbers in what the merge brings: the rows' own cross-references, the code comments and test names of `3bc72215d` (R-TXT-121 of the branch becomes R-TXT-122), the branch's log inbox entry, and the prompt `docs/prompts/claude_2026-12-15_1025_prompt_ebnf_silent_drop_and_rows.md` (add one line under its Status saying the rows were renumbered at merge by P-2026-12-15-1122; do not rewrite the rest). Say in the merge body which numbers moved. Check with `parseRows` of `scripts/gates/docs-digest.ts` that the register parses, and that R-TXT-120..127 each appear exactly once.
3. **Resolve the test conflict** by keeping both sides: the trunk's «reads each EBNF text once» structure, with the branch's new cases (bare non-terminal, `{X}` bare, group binding, choice rule still fine, Apply refused, Tiny B `unbound-rule` list) adapted to it. **Resolve the log inbox** by keeping both entries.
4. Close P-2026-12-15-1025's Status line too, which its lane left at `da eseguire`: set it to eseguito with the code sha `3bc72215d`.
5. Gates on the merged tree: typecheck, `src/codegen/textual` tests and opsem tests (rerun timeouts with `--maxWorkers=3`, as the branch did), build. The 5 known `requiredRepeats.test.ts` failures are pre-existing: check they are the same 5. Any other failure, or a conflict outside the three named, is a stop with `Outcome: question` and a `Recommended:` line.
6. Commit the merge; then a docs commit with this prompt's log entry and Status flip.

## RIFERIMENTI

P-2026-12-15-1025 (the branch), P-2026-12-14-1850 (discovery), P-2026-12-14-1858 and `a4b2a5a9f` (the trunk's R-TXT-120), P-2026-12-14-1855 (a merge with a register conflict, same procedure).
