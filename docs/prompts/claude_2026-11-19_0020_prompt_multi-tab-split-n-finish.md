# Multi-tab repeatable split, Phase 1 finish: measurements and report

Prompt-ID: P-2026-11-19-0020
Chat: C-2026-11-18-2337
Front: multi-tab
Status: da eseguire
Lane: full (discovery finish, read-only on source; one docs commit for the report)
Depends: P-2026-11-18-2337 (Phase 1 stopped at the context ceiling, RC-51; steps 1, 2, 3, 5, 6 done, step 4 and the report missing)
Worktree: ~/jjodel-w-mtsplitn, branch multi-tab-split-n, at this prompt's commit
Request: https://claude.ai/code/session_01DQt9R5BmL7gprPWEQuuqbP (Alfonso 2026-11-18 23:37 and 23:58, words in `~/.jjodel-lanes/P-2026-11-18-2337/request.md`)
Protocollo: docs/PROTOCOL.md — clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Before anything else run pwd, git branch --show-current, git log -1, git status --short: HEAD is this prompt's commit and the tree is clean, otherwise stop with Outcome: blocked. No subagents, no background tasks, no source edits. A dev server is allowed on a free port (lsof first; never 3000, 3001, 3003, 3061, 3062, 4700), stopped before exit. Every reply opens with [P-2026-11-19-0020 · session <id>]. Final line: Outcome: done | hard-stop | question | blocked. Summary lines only through node scripts/run-quiet.mjs; never cat a log. Keep context lean.

## COSA

Finish Phase 1 of `docs/prompts/claude_2026-11-18_2337_prompt_multi-tab-split-n.md`. Do not redo the reading: its findings are in `~/.jjodel-lanes/P-2026-11-18-2337/handoff.md` (and `handoff.diff`), and they stand. Read the parent prompt for the decisions D1..D7 and the report's required content, then the handoff.

## COME

1. Run step 4 of the parent prompt with the probe already prepared by the parent lane: `~/.jjodel-lanes/P-2026-11-18-2337/nperf.mjs` with the lane-folder `vite.config.ts` there, which lets the split hold up to four panes in memory without editing the tree. It has never run: fix it inside the lane folder if needed, never in the worktree. Measure mount time and re-render after one attribute edit with 1, 2, 3 and 4 panes on one mid-size model (name it, give its element count). At least three runs per configuration; report median and spread. If the probe cannot be made to work within a reasonable effort, say why and report what was measured, without estimating.
2. Write `docs/discovery/discovery_2026-11-18_multi_tab_split_n.md` from the handoff plus the numbers. Minimum content: goal, files read with full paths, findings (merge of the trunk: the two conflicts and their resolution; Navbar fix not landed; L4c status and the parent lane's view that it is not a prerequisite for this lane while D5 keeps every pane on the source model, marked as a question for Alfonso since the parent prompt called it a hard prerequisite; P-2026-11-09-1115; pane representation; persistence keyed by model, restore at the next opening of the model's tab; no textual pane on this branch, so D2's textual step and D7's text rules are L6h scope), the measurements, the Phase 2 file list with Rule 19, risks, a recommended order (merge of the trunk into this branch or of L6f into the trunk, then Phase 2), and the numbered open questions for Alfonso, each with a recommendation.
3. Commit the report alone with the pathspec (docs only), then hard stop.

HARD STOP. Wait for GO with Prompt-ID P-2026-11-18-2337 for Phase 2.
