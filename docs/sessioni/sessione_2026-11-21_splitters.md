# Session 2026-11-19/21: uniform vertical splitters and the rail toggle

Chat C-2026-11-19-2200 (session https://claude.ai/code/session_01DQt9R6xGnqUtiRzRQbr61k), 2026-11-19 18:20 to
2026-11-21 13:55 (Rome). Front maintenance (the shell-ui front closed on 2026-10-23), plus one multi-tab lane taken
over from chat C-2026-11-20-2250.

## State at the end

- Trunk `alfonso-frontend-jjtl` at `a5a9a5d65`, pushed by Alfonso (in sync with `origin`).
- Merged: `ui-vsplit` (`c7e40d3b9`, rollback tag `pre-ui-vsplit`) and `shell-rail-toggle` (`731d88276`, rollback tag
  `pre-shell-rail-toggle`). Worktrees `~/jjodel-w-vsplit` and `~/jjodel-w-railtoggle` removed, branches deleted by
  Alfonso. Chat dev servers 3006 and 3008 stopped.

## Decisions

- Alfonso 2026-11-19 18:20: all vertical resizers slicker, slimmer and uniform. D-UI-17 (provisional, unattended):
  one SCSS contract, `frontend/src/styles/components/_vsplit.scss`, for every vertical pane splitter: 8px transparent
  hit strip, 1px slate-300 resting line, 2px slate-400 line after 150ms of hover, 2px accent line while dragging,
  `col-resize` on strip and body. Amended twice after Alfonso's looks on 2026-11-20: a centred knob (6x28 capsule,
  surface fill, slate-300 border, soft shadow, 36px on hover), all knobs at one height (the editor area's centre below
  the tab strips), centred on the seam everywhere through `overflow: clip` plus `overflow-clip-margin` on the four
  panes that clipped it (Safari keeps the knob inside the strip).
- Measured exceptions: docked Jjodie with the rail open shows the knob 4 of 6px (raising the handle above the rail
  stole the clicks of the rail tree's context menu, 209 of 228 sampled points); the plain rc-dock divider beside the
  rail body shows 4 of 6px; JjTL knobs sit 104px lower (resizable bottom panel).
- Q1..Q4 of the splitter discovery adopted as recommended; Q5 (deleting dead CSS: `.editor-split-divider`,
  `.editor-split__divider`, MTM `.separator`, `.tree-view-panel-resize-handle`, `style_ap.scss`) left open for Alfonso.
- Alfonso 2026-11-21 01:22 and 09:06: the rail toggle leaves every canvas bar and lives on the rail; collapsed, no strip,
  only the floating reopen button at the same spot, the rightmost canvas bar keeping 31px for it
  (`--jj-rail-reopen-width`).

## Bug found and fixed

Split Right with one tab per group hid every dock divider (canvases could not be resized). Root cause: a 2024 rule in
`DockManagerStyles.scss` (summary maximized when it was the only tab) that never fired while group 1 held the summary
plus a model; since R-MT-34 (dashboard full screen, no tab) it fired at once. Fix `eca23597e`: `.dock-divider` removed
from that rule. Found by the splitter probe after the trunk was merged into `ui-vsplit`.

## Lanes and commits

| Lane | Prompt-ID | Main commits | Result |
|---|---|---|---|
| Vertical splitters | P-2026-11-19-2200 | `cd279111b` (discovery), `5d81fd6c6`, `4d9d27a22`, `21644454a` (knob), `e21898763` (D-UI-17 header) | probe `vsplit-uniform.ts` 435/435; eight context ceilings, each continued by handoff |
| Probe after trunk | P-2026-11-21-0155 | `5fe23fba6`, `eca23597e`, `1234fa65e` | 3 probe drifts fixed, 1 real regression fixed (above) |
| Merge splitters | P-2026-11-21-0235 | `c7e40d3b9`, `b8572fb74` | direct, all gates green |
| Rail toggle | P-2026-11-20-2250 | `49c159ed8`, `9e1233cbc` (no strip) | measured at 1600 and 1280, one and two panes |
| Merge rail toggle | P-2026-11-21-0951 | `731d88276`, `a5a9a5d65` | direct, all gates green |

## Open items

1. Dead splitter CSS (Q5 above): delete in a separate lane on Alfonso's yes.
2. Rail tree context menus render inside the rail (z-index 9999 stuck at the rail's 900): portal them to
   `document.body`; then the docked-Jjodie knob can be whole. Ticket in the maintenance log inbox.
3. Not measured by the rail toggle lane: a generator tab beside the canvas, layouts without the rail, docked Jjodie.
4. Vitest reports 3 files red at import on the trunk, unchanged by these merges; not investigated.

## Lessons

- A UI prompt asking for a probe, a mixin and twelve sites is too big for one lane: it hit the context ceiling eight
  times. Split such work in the prompt (contract plus shared component first, bespoke sites second).
- Never answer a lane's question by resuming the same session: it restarts near the ceiling and stops within a minute.
  Write the answer into `handoff.md`, run `lane-run handoff`, then `resume --fresh`.
- Handoff headings must be exactly the six names (`Task`, `Scope`, `Decisions taken`, `Evidence`, `Current diff`,
  `Remaining checks`), and a new decision row must use the register's header grammar, or `lane-run` refuses to start.
- Naming `VersionFixer.tsx` in a prompt, even to exclude it, forces the heavy tier at xhigh effort.
- Before claiming a Prompt-ID, check `~/.jjodel-lanes/` and `docs/prompts/`: P-2026-11-19-1830 was already taken.
- After a trunk merge into a branch, rerun the branch probe before merging back: the trunk's own UI changes made it
  find a real regression.
