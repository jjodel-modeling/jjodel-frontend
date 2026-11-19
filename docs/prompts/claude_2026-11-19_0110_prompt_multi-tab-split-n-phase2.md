# Multi-tab repeatable split, Phase 2: N panes, per-pane viewpoint, persistence

Prompt-ID: P-2026-11-19-0110
Chat: C-2026-11-18-2337
Front: multi-tab
Status: da eseguire
Lane: full (implementation, Phase 2 of P-2026-11-18-2337)
Depends: P-2026-11-18-2337 and P-2026-11-19-0020 (discovery `docs/discovery/discovery_2026-11-18_multi_tab_split_n.md`, commit `f3c0f6d47`); P-2026-11-19-0104 (trunk merged into this branch, gates green)
Worktree: ~/jjodel-w-mtsplitn, branch multi-tab-split-n, at this prompt's commit
Request: https://claude.ai/code/session_01DQt9R5BmL7gprPWEQuuqbP (Alfonso 2026-11-18 23:37, 23:58; GO 2026-11-19 01:04 «procedi» on the chat's proposal below; words in `~/.jjodel-lanes/P-2026-11-18-2337/request.md`)
Protocollo: docs/PROTOCOL.md — clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Before anything else run pwd, git branch --show-current, git log -1, git status --short: HEAD is this prompt's commit and the tree is clean, otherwise stop with Outcome: blocked. No subagents, no background tasks. A dev server is allowed on a free port (lsof first; never 3000, 3001, 3003, 3061, 3062, 4700); leave it running at the hard stop for Alfonso's visual check and write its port and pid in the reply. Every reply opens with [P-2026-11-19-0110 · session <id>]. Final line: Outcome: done | hard-stop | question | blocked. Summary lines only through node scripts/run-quiet.mjs; never cat a log. Keep context lean: the reading is done, the report has it.

## COSA

Implement Phase 2 of `docs/prompts/claude_2026-11-18_2337_prompt_multi-tab-split-n.md` (decisions D1, D2, D4, D5, D6, D7) on graphical panes only, as amended by the GO below. Read the parent prompt, then §0, §4, §5, §7 and §10 of the discovery report. The file list of §7 is approved (Rule 19 satisfied by this GO); a file outside it needs a question.

### GO (Alfonso 2026-11-19 01:04)

- Q1..Q10 and Q12 as recommended in the report:
  - Q1: done by P-2026-11-19-0104.
  - Q2: L4c is not a prerequisite while D5 holds; it precedes L6g.
  - Q3: Abstract syntax is a D2 candidate, after the named viewpoints.
  - Q4: no textual pane in this lane (L6h).
  - Q5: persist by model (the bare tab); `~tabN` tabs stay in memory.
  - Q6: closing a tab keeps its persisted split.
  - Q7: the active pane is persisted as one index.
  - Q8: fallback viewpoint at read is Abstract syntax (R-MT-7).
  - Q9: restored widths below the minimum are clamped proportionally; no pane is dropped.
  - Q10: the editorPrefs/duplicated-project issue is filed as a ticket in the inbox, not fixed.
  - Q12: the edit latency (R3) is not traced here; it gets its own lane after this one.
- Q11, amended: D3 is replaced. On every split the panes of the tab are redistributed equally. Minimum pane width 280 px: the split icon is disabled, with a tooltip saying there is no room, when the tab's pane row width divided by (N + 1) is below 280 px. Expected at the measured widths: 4 panes at 1600, 3 at 1280. Dividers stay draggable; dragging respects the same minimum.
- Also, read-only: attribute the roughly 400 px missing from the pane row in split mode (report §6.4: one pane 1598 px, two panes 596 px each at 1600). Report what takes it and whether it is intended; do not change it in this lane unless it is a defect confined to a file of the §7 list, and then say so.
- No critical-zone edits. Record R-MT-28 in `docs/decisions.md` (status provisional until Alfonso's visual GO), citing R-MT-27 and the L6e discovery as amended: repeatable split, per-pane viewpoint, persistence by model, the 280 px rule.

## COME

Tests first where the logic is pure (pane list operations: insert right of source, close, redistribute, minimum width, persistence read/write with fallbacks and clamping). Then the UI. Minimal diff, no renames, no opportunistic refactoring, no new dependencies. Commits in English, conventional type, one line, pathspec only, code and docs in separate commits. Gates at the end: typecheck at baseline, vitest green, build ok, `npm run check:docs` from `frontend/`. Then measure acceptance items 2 to 6 of the parent prompt with a probe on the dev server at 1600 and 1280 (with the 280 px rule in item 3: 4 panes at 1600, 3 at 1280), crops saved in the lane folder.

HARD STOP for Alfonso's visual check on the running dev server. The log entry and the Status flip come after his GO.
