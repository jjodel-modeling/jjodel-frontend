# Canvas overlays drift in split view: discovery

Prompt-ID: P-2026-12-02-0953
Chat: C-2026-12-04-2354 (continues C-2026-12-02-0953; the 2026-12-02 draft never reached the repo, this is the rewrite)
Status: eseguito 2026-12-05 · lane canvas-overlays-split · 200fbf19f · verifica visiva passata 2026-12-05
Lane: discovery (read-only on product code; one report and probe files)
Request: https://claude.ai/code/session_01DQt9R4Lg6MpGH2fqMdkMxu (Alfonso, beta 3.2.0, `model_1` open in both panes of the split view)
Front: multi-tab
Coordinated with: P-2026-12-04-1809 (Split Right on every tab, discovery running in parallel in `~/jjodel-w-splitall`). Its slices land after the fix of this lane; do not touch split or group code beyond what the overlays need.

Worktree: `/Users/alfonso/jjodel-w-ovlsplit`, branch `canvas-overlays-split`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-02-0953 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit the report after each question answered. Run `uptime` before every test run or dev server; above 40, wait. Dev servers and probes on a port of the 30xx range other than 3000, 3001, 3003 (Alfonso's).

## Context

Symptom: with the editor split into two groups showing the same model, in the left pane (zoom 90%) the «Inspect node.[x]» switch drifts toward the middle of the screen; the «Simulation» and «Code» pills at the bottom of the canvas shift as well. In single view all three sit where they should. Read as one defect in a mechanism shared by the floating canvas overlays. Primary hypothesis: their position is computed against the editor area, the viewport (`window.innerWidth`) or an unscaled rect, instead of the pane (editor group) that hosts the canvas; the zoom of the pane may enter as a second factor.

Starting points (verify, do not assume): `frontend/src/components/editor-v2/sim/SimCanvasLayer.tsx` (the switch, label at about :101), `sim/SimulationPanel.tsx`, `EditorV2.tsx`, `EditorV2.scss` (the `position: fixed` blocks near :1311, :4296, :4312), `problems/NodeProblemOverlay.tsx` and `nodes/RendererInspector.tsx` (both clamp against `window.innerWidth`). Decisions R-MT-1 onward in `docs/decisions.md` for the editor groups, the 280 px minimum and the splitter.

## COSA

1. **Inventory.** Every element floating over a canvas (switches, pills, chips, popovers, problem overlays, minimap, zoom controls, toasts anchored to the canvas): file, how it is positioned (CSS absolute in which containing block, `fixed`, portal target, computed from which rect), and whether it is per pane or global.
2. **Reproduce.** A probe that opens one model in two groups, sets the left group to 90% zoom and records the bounding boxes of the three reported elements in both panes, in single view and after dragging the divider. Numbers, plus crops before any change.
3. **Root cause.** The mechanism they share (or the two or three mechanisms, if they do not share one), with the exact lines; say why the right pane is fine and the left one drifts. Confirm or refute the primary hypothesis, and the role of zoom.
4. **Fix design.** One change on the shared mechanism that anchors every canvas overlay to its own pane, with the list of files it touches, what else uses the same mechanism (regression surface), and how it composes with P-2026-12-04-1809 (textual tabs in split groups, more than two groups). Say whether any file is in the critical zone (`useJjomSync.ts`, `portDistribution.ts`, `canvasToJjom.ts`).
5. **Tests.** The unit or probe tests that would fail today and pass after the fix.

## COME

Read-only on product code. Probes in `docs/discovery/harness/probe_2026-12-02_canvas_overlays_*.test.ts`, run from `frontend/`; crops in `docs/discovery/harness/shots/`. Report `docs/discovery/discovery_2026-12-02_canvas_overlays_split_view.md` (discovery report rule of CLAUDE.md: objective, files read with full paths, findings, risks, open questions), opening with `## 0. Answer in brief`, then one section per question above, then questions for Alfonso each with `Recommended:`. Gates: `check:docs`.

## Closure

Log entry in `docs/log-inbox/multi-tab.md` (create it if missing, same format as the other inboxes), commit. `Outcome: hard-stop`. Phase 2 (the fix) comes as a separate GO from the project chat.

## NON FARE

No product code, no tests outside `docs/discovery/harness/`, no decision row, no installs, no changes to split or group behaviour. No long dash anywhere except where the log format requires it.
