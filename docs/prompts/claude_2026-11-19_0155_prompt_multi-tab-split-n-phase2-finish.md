# Multi-tab repeatable split, Phase 2 finish: middle-pane CSS, build, commits

Prompt-ID: P-2026-11-19-0155
Chat: C-2026-11-18-2337
Front: multi-tab
Status: da eseguire
Lane: full (Phase 2 finish of P-2026-11-19-0110, stopped at the context ceiling, RC-51)
Depends: P-2026-11-19-0110 (Phase 2 written, uncommitted, typecheck and vitest green, probe 22/22 at 1600 and 1280; handoff in `~/.jjodel-lanes/P-2026-11-19-0110/handoff.md`)
Worktree: ~/jjodel-w-mtsplitn, branch multi-tab-split-n, at this prompt's commit, with the uncommitted Phase 2 diff of P-2026-11-19-0110 in the tree
Request: https://claude.ai/code/session_01DQt9R5BmL7gprPWEQuuqbP (words in `~/.jjodel-lanes/P-2026-11-19-0110/request.md`; chat answer to its question 2026-11-19 01:55)
Protocollo: docs/PROTOCOL.md — clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Before anything else run pwd, git branch --show-current, git log -1, git status --short. HEAD is this prompt's commit. The tree is NOT clean by design: it must carry exactly the ten files of P-2026-11-19-0110 (DockManager.tsx, SplitStage.tsx, splitPersistence.ts and its test, splitTabs.ts and its test, EditorV2.tsx, Toolbar.tsx, canvasSplit.ts and its test). Check that `git diff HEAD` matches `~/.jjodel-lanes/P-2026-11-19-0110/handoff.diff` (same files, same stat); anything else: stop with Outcome: blocked. No subagents, no background tasks. The dev server of P-2026-11-19-0110 is running on 3790 (pid 17136) from this worktree for Alfonso's visual check: leave it running, do not restart it, do not start another on 3790. Every reply opens with [P-2026-11-19-0155 · session <id>]. Final line: Outcome: done | hard-stop | question | blocked. Summary lines only through node scripts/run-quiet.mjs; never cat a log. Keep context lean: read the handoff, not the code you do not touch.

## COSA

1. Answer to the parent lane's question: yes. In `frontend/src/components/editor-v2/EditorV2.scss` change only the two `.split-stage__pane` selectors at about lines 1241 and 4663 from `:first-child` to `:not(:last-child)`, so that every pane without the rail under it (all but the last) drops the rail cell and keeps its minimap. This file is added to the approved list for this change only. No other edit to it.
2. Re-run the parent probe `~/.jjodel-lanes/P-2026-11-19-0110/accept.mjs` against 3790 at 1600 and 1280 after the change, plus one check the parent recorded as failing: with 4 panes at 1600 and 3 at 1280, the viewpoint picker of every middle pane is fully visible, opens on the first click, and its minimap is inside the pane. Save the new JSON and crops in this lane folder.
3. Run the remaining steps of the parent handoff: build, the code commit (the ten files plus `EditorV2.scss`, pathspec), then a separate docs commit with R-MT-28 (provisional until Alfonso's visual GO) and the Q10 ticket in the multi-tab inbox, then `npm run check:docs` from `frontend/`. R-MT-28 must also say that the selection highlight shows only in the clicked pane (shared highlight is R-MT-2, lane L7, not on this branch) and that each split pane reserves the rail column by L6f design.

Gates: typecheck at baseline, vitest green (the three known import failures excepted), build ok, check:docs green.

HARD STOP for Alfonso's visual check on http://localhost:3790. The log entry and the Status flips come after his GO.
