
# Section: chat C-2026-11-08-1855 (front multi-tab, split view L6c..L6f, 2026-11-08 18:43 to 2026-11-09 09:40)

Written 2026-11-09 at about 09:40 (Rome), at the context ceiling. Replaces only this section. Session https://claude.ai/code/session_01DQt9R3ryTKXDLzoripnbo6.

## State

- On the trunk: L6b, L6c, L6d (merge `5a9887622`, P-2026-11-08-2223, closure `b23eae219`). One Instances palette for a split following the active pane; tabs named `<model> · <viewpoint>` when two show one model; per-canvas fit with zoom floor 0.05 in a split; auto layout writes under its tab's layout key; visible 6 px divider with grip; no cyan mark; inactive pane runs no command, first click only activates. Alfonso's visual GO 2026-11-08 21:55.
- Branch `multi-tab-l6f` (worktree `~/jjodel-w-mtl6f`, tip `fda948034`), NOT merged: the split lives inside the tab (`splitTabs.ts`, `SplitStage.tsx` as content of every model and metamodel tab), split icon left of the toolbar toggles, cross per pane (in the toolbar until L6g), automatic second viewpoint, split restored on tab switch (memory only), rail filter follows the active pane; two canvases on one metamodel measured working. Gates green (580 vitest), l6f 33/33 at 1600 and 1280. Alfonso's visual GO 2026-11-09 09:36 on localhost:3062.
- Dev server for that GO: vite on 3062 from `~/jjodel-w-mtl6f/frontend`, pid in `~/.jjodel-lanes/P-2026-11-08-2350/chat-server.pid`; stop it before retiring the worktree. Old worktree `~/jjodel-w-mtl6b` (merged) still serves Alfonso's 3061.
- No lane of this chat running, no scheduled check pending.

## Decisions

- Alfonso: one palette for the split (18:49); visible divider with handle, no cyan line, inactive pane's commands disabled (20:39); the split icon toggles, the right pane opens on a different viewpoint automatically, the textual syntax selectable among viewpoints (21:34, 21:47). Recorded as R-MT-27 (provisional) by P-2026-11-08-2350.
- Chat, delegated: order of the automatic viewpoint (another graphical, then textual, then same); textual pane read-only when inactive, palette collapsed when it is active, diagram updated only on a parsing text; Q1..Q9 of `docs/discovery/discovery_2026-11-08_l6e_split_toggle.md` as recommended (split not persisted across reloads; L4c before L6g; tab id stays when the left pane changes model).

## Next (in order)

1. Merge `multi-tab-l6f` into the trunk (GO given).
2. Small lane on `Navbar.tsx`: at 1280 with two tabs a click on a squeezed tab's name lands on `.appbar-tab__close` and closes it (ticket filed by P-2026-11-08-2350; recommended before the L6 series ends).
3. L4c (critical zone `syncState.ts`, go-ahead by R-MT-26): sync registries keyed by model, so unmounting the last tab of model N stops clearing model M. No prompt yet; discovery first.
4. L6g: pane header with viewpoint and model selectors, drop from the app bar, one app bar entry per split tab. Then L6h (textual pane), L6i (Open beside and the 1730 view as shortcuts; leftovers: right minimap covering nodes, left fit at about 10% zoom, single-tab toolbar overlap at 1280 up to 29 px, layout writes without tab key in `EditorV2.tsx`).

## Lessons

- Every implementation lane of this front hit the 200k context ceiling (1855, 2235): cut Phase 2 into lanes of at most four commits and give verification its own continuation lane.
- Launching under load: the Mac swung between 4 and 270 within minutes because of other chats' lanes; launch thresholds need a short wait, not a fixed retry count.
