# Multi-tab, lane L6f: the split lives inside the tab (S1, S4 without the app bar, S7a)

Prompt-ID: P-2026-11-08-2235
Chat: C-2026-11-08-1855
Front: multi-tab
Status: eseguito 2026-11-09 · lane full · 75b406fb0, chiusa da P-2026-11-08-2350 (d2bd7a930) · verifica visiva da fare (crops in ~/.jjodel-lanes/P-2026-11-08-2350/)
Lane: full (new files in components/abstract/tabs and editor-v2; TabDataMaker, DockManager, Toolbar, EditorSwitch, EditorV2; no critical zone)
Depends: P-2026-11-08-2200 (discovery `docs/discovery/discovery_2026-11-08_l6e_split_toggle.md`, read it first: its «Design, the whole», S1, S2, S4, S7(a) and «Dependencies and risks» are the design of this lane); multi-tab-l6b merged on the trunk by P-2026-11-08-2223
Worktree: ~/jjodel-w-mtl6f, branch multi-tab-l6f, at this prompt's commit (node_modules by the P14 symlink, removed at the end)
Request: https://claude.ai/code/session_01DQt9R3ryTKXDLzoripnbo6 (Alfonso 2026-11-08 21:34 and 21:47; words in the lane's request.md)
Protocollo: docs/PROTOCOL.md — clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Before anything else run pwd, git branch --show-current, git log -1, git status --short: HEAD is this prompt's commit and the tree is clean, otherwise stop with Outcome: blocked. No subagents, no background tasks. A dev server is allowed on a free port (lsof first; never 3000, 3001, 3003, 3061, 4700), stopped before exit, restarted after every source edit (second DockManager instance trap). Every reply opens with [P-2026-11-08-2235 · session <id>]. Final line: Outcome: done | hard-stop | question | blocked. Every question carries `Recommended: <one line>`. Summary lines only through node scripts/run-quiet.mjs; never cat a log; one probe run per tool call; `uptime` before each probe run, wait while the 1-minute load is above 40. Probes only in `~/.jjodel-lanes/P-2026-11-08-2235/`, copied from `~/.jjodel-lanes/P-2026-11-08-2045/`. CSS classes are internal API; grep before any new class, event or file name. Context: EditorV2.tsx is 5500 lines, read only the windows the discovery cites; commit as soon as each item's gates are green; if the context runs short, commit and stop with a handoff in the lane folder.

## Decisions (R-MT-27, the discovery's open questions decided as recommended by the chat, Alfonso delegated them)

Q1 an inactive text pane: a press without movement activates at mouseup, a drag selects and leaves it inactive (for L6h). Q2 the tab id stays when the left pane changes model; the title follows the left pane (L6g). Q3 the 1730 view is «Open beside» on another model, no separate command; E9 stays (L6i). Q4 «a textual syntax exists» is the picker's rule (L6g, L6h). Q5 L4c runs immediately before L6g; L7 and L8 after the L6 series. Q6 a held text that later parses after a diagram edit stays `stale` (L6h). Q7 the split is not persisted across reloads in this round. Q8 the left fit criterion stays «all nodes in view», ratio reviewed at the app with a measured number (L6i). Q9 the viewpoint picker keeps its cyan accent.

## COSA

(1) `splitTabs.ts` and `SplitStage.tsx` as the discovery designs them; `SplitStage` becomes the content of every model and metamodel tab (`TabDataMaker.tsx`), rendering one pane, the left canvas never remounted by a toggle (panes keyed by `key`). With one pane every model and metamodel tab must look and behave exactly as today. Unit tests for `splitTabs` rules. One commit.
(2) S1: the split icon at the left of the toolbar, before the commands fieldset (`Toolbar.tsx` ~:852) so F3 does not disable it; click opens the second pane, click again closes keeping the active pane; a cross on each pane closes that pane; two panes at most. The divider is `SplitStage`'s own with L6d's look (6 px, grip, cyan on hover and drag, 8 px hit area). F3 and the single palette of L6c keep working through `DockManager.refreshCanvasSplit` reading `.dock-tabpane-active .split-stage` and the active pane from `splitTabs`. One or two commits.
(3) S2 at its simplest: `nextPaneContent` in `canvasSplit.ts` (another named viewpoint, then abstract syntax, then the same; the textual step waits for L6h), on the viewpoint list helper shared with `Toolbar.tsx` ~:313. A metamodel opens the same abstract syntax; measure two canvases on one metamodel first and record what happens. One commit.
(4) S4 without the app bar, and S7(a): switching to another tab and back restores panes, contents, ratio and the active pane (in memory, Q7); the rail filter follows the active pane's viewpoint. One commit.
(5) Gates: typecheck (print its exit status), build, check:docs; vitest on the touched files, the new tests, `canvasSplit.test.ts` and the five L6 test files.
(6) App check, demo project, at 1600 and 1280 px, two runs each: a single tab unchanged against the L6d numbers; click the icon on «Apartment» (Control wiring): two panes, right pane on another viewpoint and active, one palette, divider 6 ±1 px with grip; the left canvas element is the same DOM node before and after the toggle (no remount); click the icon again: one pane, the active one kept; cross on the left pane: the right one stays; switch to another tab and back: panes, viewpoints, ratio, active pane restored; the rail filter shows the active pane's viewpoint; F3 holds on the inactive pane; once on a metamodel; the Refactoring split unchanged.
(7) At most three light-theme crops (`CROPS=1`): the split at 1600, the split at 1280, a single tab. Closure, one docs commit: a short note `docs/discovery/discovery_2026-11-08_l6f_split_in_tab.md` with the tables and what the metamodel run showed; a log entry in `docs/log-inbox/multi-tab.md`; R-MT-27 recorded as provisional where the front's R- rows live; the Status flip. Exit with Outcome: hard-stop (visual check due).

## DOVE

The files the discovery names for S1, S2, S4, S7(a): `components/abstract/tabs/splitTabs.ts` (new), `SplitStage.tsx` (new, where the discovery puts it), `TabDataMaker.tsx`, `DockManager.tsx`, `hooks/useCanvasSplit.ts`, `canvasSplit.ts` and its test, `Toolbar.tsx`, `EditorSwitch.tsx`, `EditorSwitch.scss`, `EditorV2.tsx`, `EditorV2.scss`, the rail filter's file, the note, the inbox, the R- rows file, this prompt.

## HARD STOP

After (7). Any file outside DOVE, any critical-zone file, or an exported interface changed in a non-optional way is a stop with Outcome: question and a `Recommended:` line. No push, no merge.
