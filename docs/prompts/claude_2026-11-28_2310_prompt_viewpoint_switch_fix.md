# Prompt: positions of the new viewpoint before the first paint at a switch (option A)

Prompt-ID: P-2026-11-28-2310
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 23:07: «Ok A», explicit go-ahead for the critical zone)
Front: dcn
Lane: full (critical zone: `useJjomSync.ts`)
Status: eseguito 2026-11-29 · lane full · a31aafe67 · verifica visiva passata 2026-11-29

Worktree: `/Users/alfonso/jjodel-w-vpswitch`, branch `vp-switch`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-vpswitch` on `vp-switch`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-2310 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task. No push.

**Critical zone.** `frontend/src/components/editor-v2/sync/useJjomSync.ts` (or wherever it lives: find it, do not assume) is in CLAUDE.md §3.1. Alfonso gave the go-ahead at 23:07 for option A of the discovery `docs/discovery/discovery_2026-11-28_viewpoint_switch_stale_children.md` (commit `554785830`). Read that report first; it is the COSA's evidence. Touch only the files option A needs; if the fix needs a file outside the sync layer and the probe, stop and report before editing it.

## COSA

**Step 1, before any code: Layer Impact Report.** Write `docs/ratifiche/claude_2026-11-28_layer_impact_viewpoint_switch_positions.md` in the shape of `docs/ratifiche/claude_2026-11-28_layer_impact_partition_first_frame.md`: the function(s) you will change with file and line, the layers touched, the render paths that change (a viewpoint switch where stored positions differ) and those that must not (reload/init path at `:1298`, drag, undo, multi-tab, R-GV-19..R-GV-23, simulation overlays), and the risks you see (double application of positions, a flush that now runs synchronously in a render or layout effect, loops with the containment layout). Commit it alone. Then continue.

**Step 2, the fix (option A).** On a viewpoint switch, the node positions of the new viewpoint reach React Flow before the first paint, instead of through the deferred `scheduleFlush` (`useJjomSync.ts:1597` in the discovery). The init path (`:1298`) already does this: align the switch path with it, with the smallest change. The deferred flush stays for the cases that need it (bursts of model edits); only the viewpoint-switch case is applied before paint. Nodes outside layout containers are covered by the same change: their one-frame jump goes away too.

**Step 3, the probe.** Extend `frontend/scripts/probe/partition-first-frame.ts` with switch cases, each starting from a named, settled viewpoint: DCN «DCN class diagram» → Structured and back; BPMN «Plain (probe)» → BPMN; Statechart «plain» → Statechart (UML). For each: the first painted frame after the switch has every tracked node at its settled box (≤ 1 px), and containers at their settled size. Acceptance: all pass with the fix; with the fix reverted in a throwaway local change (never committed) the DCN cases fail. Report both outputs.

**Step 4, non-regression.** Drone fixture 40/0 (with `GV_SAVE` pointed at `/tmp`, never at `~/jjodel-demo-exports`), `dcn-class-viewpoint-probe.ts` 14/0, BPMN 12/12, and the reload scene of `partition-first-frame.ts` unchanged.

**Step 5, crops for Alfonso** under `~/.jjodel-lanes/P-2026-11-28-2310/crops/`: the first frame after the DCN switch, with and without the fix, side by side or as two files.

Dev servers of your own on free 30xx ports other than 3000, 3001, 3003, 3005, one at a time. Check `uptime` before browser runs; above 40, wait. If you approach the context ceiling, write the handoff in `~/.jjodel-lanes/P-2026-11-28-2310/handoff.md` (sections exactly `## Task`, `## Scope`, `## Decisions taken`, `## Evidence`, `## Current diff`, `## Remaining checks`) and stop before it.

## Gates

typecheck, typecheck:scripts, full vitest (the same 3 files red at import as on the trunk are known), hook tests, build, check:docs, check:agents, check:scripts, check:addonly.

## Hard stop

Commits, each with its own `git add <files>`: the Layer Impact Report (step 1); the fix; the probe; then the log entry in `docs/log-inbox/dcn.md`. Stop with `Outcome: hard-stop` and a report: shas, the diff of the fix explained in a few lines, the probe outputs with and without the fix, non-regression results, crop paths, gate table. Wait for the GO: the Status flip comes after Alfonso's visual check, and the merge into the trunk is a separate lane.

## RIFERIMENTI

`docs/discovery/discovery_2026-11-28_viewpoint_switch_stale_children.md`; `docs/ratifiche/claude_2026-11-28_layer_impact_partition_first_frame.md`; `docs/decisions.md` R-GV-6, R-GV-17, R-GV-19..R-GV-23; CLAUDE.md §3.1; `frontend/scripts/probe/partition-first-frame.ts`.
