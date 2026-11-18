# Multi-tab: repeatable split, per-pane syntax, persistence

Prompt-ID: P-2026-11-18-2337
Chat: C-2026-11-18-2337
Front: multi-tab
Status: da eseguire
Lane: full (discovery, read-only on source; one docs commit for the report)
Depends: P-2026-11-08-2235 and P-2026-11-08-2350 (L6f, visual GO 2026-11-09 09:36, branch `multi-tab-l6f` NOT merged into the trunk; the trunk is 432 commits ahead of it)
Worktree: ~/jjodel-w-mtsplitn, branch multi-tab-split-n, created from the tip of `multi-tab-l6f` (50a82ba9a), at this prompt's commit
Request: https://claude.ai/code/session_01DQt9R5BmL7gprPWEQuuqbP (Alfonso 2026-11-18 23:37, words in `~/.jjodel-lanes/P-2026-11-18-2337/request.md`)
Protocollo: docs/PROTOCOL.md — clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Before anything else run pwd, git branch --show-current, git log -1, git status --short: HEAD is this prompt's commit and the tree is clean, otherwise stop with Outcome: blocked. No subagents, no background tasks, no source edits in this phase. A dev server is allowed on a free port for the measurements (lsof first; never 3000, 3001, 3003, 3061, 3062, 4700), stopped before exit. Every reply opens with [P-2026-11-18-2337 · session <id>]. Final line: Outcome: done | hard-stop | question | blocked. Summary lines only through node scripts/run-quiet.mjs; never cat a log. Keep context lean: grep and read the regions you need, not whole files.

Why this base: the split inside the tab exists only on `multi-tab-l6f`. This discovery reads that code. Phase 2 must not start on a base 432 commits behind the trunk: step 2 below measures what merging the trunk into this branch (or `multi-tab-l6f` into the trunk) costs, and the report recommends the order.

## COSA

Alfonso has redefined tab and split behaviour (chat 2026-11-18 23:37). The target is:

1. Opening an artifact (model or metamodel) opens it in a tab exactly as today. No change.
2. A split icon divides the screen. The new canvas loads the model that is in the canvas where the icon was clicked, at the moment of the click.
3. The split icon can be clicked any number of times. Each click adds one more pane, built as in point 2. The split is no longer a two-pane toggle.
4. The syntax (viewpoint) chosen for each pane is persistent: it survives switching tabs, closing and reopening the split, and reloading the page.

This changes what L6f shipped. L6f made the split a two-pane toggle living inside the tab, with the split state kept in memory only (Q-decisions of `docs/discovery/discovery_2026-11-08_l6e_split_toggle.md`). Points 3 and 4 supersede the toggle semantics and the "split not persisted across reloads" choice. Record this as R-MT-28 in `docs/decisions.md` in Phase 2, citing R-MT-27 and the L6e discovery as amended.

### Decisions taken in chat (Alfonso may overturn them at the hard stop)

- D1. The split icon sits on every pane, left of its toolbar, as today. Clicking it splits that pane: the new pane is inserted immediately to its right and becomes the active pane.
- D2. The new pane shows the same model as the source pane. Its viewpoint follows the R-MT-27 order, extended to N panes: the first graphical viewpoint of that model not already shown in this tab's split; then the textual syntax if it exists and is not already shown; otherwise the source pane's viewpoint (shared layout, as ratified on 2026-11-06).
- D3. Panes are laid out in one horizontal row. A new pane takes half of the source pane's width; the others keep theirs. Every divider is draggable with the L6d grip. Minimum pane width 360 px: when splitting would push the source pane below 2 x 360 px, the icon is disabled with a tooltip saying there is no room.
- D4. Each pane has a close cross (already there from L6f). Closing the second-last pane returns the tab to a single canvas. The leftmost pane can be closed too; the tab keeps its id (L6e Q-decision) and takes the name of the new leftmost pane.
- D5. Each pane has a viewpoint selector (the viewpoint half of L6g). The model selector of L6g is out of scope: a pane's model is fixed at split time.
- D6. Persistence is a user preference, not project content. It goes to `localStorage`, keyed by user and project, not into the project file: no dirty flag, no VersionFixer entry, nothing sent to collaborators. Persisted per tab: the ordered list of panes, each with model id, viewpoint id and width fraction. On reload, a pane whose model or viewpoint no longer exists falls back silently to the model's default viewpoint; a pane whose model is gone is dropped. Phase 1 must check how this relates to the existing `jjodel.editorPrefs.${modelid}` key and to the R-LAY-10 single source of truth of the active viewpoint, and propose one storage shape.
- D7. All ratified multi-tab rules still hold for N panes: one Instances palette per tab following the active pane; active pane from last pointerdown/focus; the inactive panes run no command and the first click only activates; drops rejected on inactive panes; selection shared per model element; simulator run owned by the model; a textual pane is read-only when inactive and collapses the palette when active; tab name `<model> · <viewpoint>` when two tabs show one model.

## DOVE

Read first, do not assume: `splitTabs.ts`, `SplitStage.tsx`, the toolbar hosting the split icon, the dock manager integration, `syncState.ts` (critical zone, read only in Phase 1), `lastViewpoint.ts` and `activateViewpoint`, the editorPrefs code. Locate them with a global search on the trunk; paths may have moved since L6f.

## COME

### Phase 1: discovery (read-only)

1. Read `CLAUDE.md`, `docs/PROTOCOL.md`, the active `docs/claude-code-log.md`, the R-MT rows of `docs/decisions.md`, the L6e discovery report.
2. Base and prerequisites. Run `git merge-tree --write-tree alfonso-frontend-jjtl HEAD` (read-only) and list the conflicting files, flagging those touched by L6f and any critical-zone file; then the typecheck cannot be run on the merged tree, so say what the conflicts imply rather than guessing. Check on the trunk: did the `Navbar.tsx` fix (squeezed tab closing at 1280) land? Did L4c land, that is, are the sync registries in `syncState.ts` keyed by model, so that unmounting one canvas does not clear another? Lane P-2026-11-09-1115 (rail in a split pane) is on the trunk: say how it relates to L6f. With N canvases on one model L4c is a hard prerequisite: if it is missing, say so in the report and recommend where it goes in the order; do not stop the discovery for it.
3. Map how `SplitStage` represents panes today (fixed pair or list) and what changes to make it an ordered list of N.
4. Measure the cost of N mounted `EditorV2` instances on one model: mount time and re-render on a single attribute edit with 2, 3 and 4 panes, on a mid-size model of your choice (name it). Report numbers, do not estimate.
5. Propose the persistence shape for D6 and the migration from the in-memory L6f state.
6. List every file Phase 2 would touch, marking the critical-zone ones, with a Layer Impact Report for any of them.

Save the report in `docs/discovery/` as `discovery_2026-11-18_multi_tab_split_n.md` (suffix `_2` if the name exists). Minimum content: goal, files read with full paths, findings, the measurements of step 4, risks and dependencies, open questions for Alfonso. The hard stop is not reached until the report is written and committed (docs only, pathspec).

HARD STOP. Wait for GO with this Prompt-ID.

### Phase 2: implementation (only after GO)

Scoped to the files listed in the report and approved in the GO. Minimal diff, no renames, no opportunistic refactoring, no new dependencies. Any change to `syncState.ts` or other critical-zone files needs the explicit go-ahead of the GO. Commits in English, conventional type, one line, pathspec only, code and docs in separate commits.

## Acceptance (visual, Alfonso on the lane's dev server, light theme, at 1600 and 1280)

1. Opening a model and a metamodel gives two tabs, as today.
2. In the model tab, the split icon gives two panes on the same model, the new one on another viewpoint and active.
3. Clicking the split icon of either pane again gives three panes, the new one to the right of the clicked pane; at 1280 the icon disables when there is no room.
4. Changing the viewpoint of pane 2 from its selector, switching tab and back, then reloading: the same panes, in the same order, with the same viewpoints and widths.
5. Closing the panes one by one down to one canvas: no blank canvas, no lost elements in the remaining panes, no console errors.
6. Editing an element in one pane updates it in every pane on that model; selection is shared.

Gates: typecheck at baseline, vitest green, build ok, `npm run check:docs` from `frontend/`.

## RIFERIMENTI

R-MT-1..R-MT-27 in `docs/decisions.md`; `docs/discovery/discovery_2026-11-08_l6e_split_toggle.md`; lanes L6b..L6f; R-LAY-10; `docs/claude-code-log.md` entry at the end, after Alfonso's visual confirmation.
