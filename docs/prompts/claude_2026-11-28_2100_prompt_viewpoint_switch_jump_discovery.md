# Prompt: discovery of the stale-children frame at a viewpoint switch

Prompt-ID: P-2026-11-28-2100
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 20:17: «decidi tu»; the chat chose a read-only discovery before any fix)
Front: dcn
Lane: discovery (read-only, critical zone)
Status: eseguito 2026-11-29 · lane discovery · 554785830

Worktree: `/Users/alfonso/jjodel-w-vpswitch`, branch `vp-switch`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-vpswitch` on `vp-switch`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-2100 · session <id>]` and ends with an `Outcome:` line (P16). Run tests in the foreground. No push.

**Critical zone, read-only.** The cause is almost certainly under `frontend/src/components/editor-v2/viewpoint/ir/` (CLAUDE.md §3.1). This lane changes no tracked file except the discovery report and its log entry. Throwaway instrumentation goes in gitignored files or is discarded before the commit; say what you added and that you removed it.

## COSA

The ticket from P-2026-11-28-1726 (log entry in `docs/log-inbox/dcn.md`): on the drone (`~/jjodel-demo-exports/dcn/dcn-drone.jjodel`), switching from the viewpoint «DCN class diagram» to the abstract syntax in the Structured notation paints Drone at 1265×977 around children still at the positions of the previous viewpoint (Charging at 76,182.5) at t ≈ 985.7 ms, and about 230 ms later Drone settles at 2992×576. The same happens with and without R-GV-21: R-GV-21 reads the children's DOM boxes before paint, but here the children's boxes themselves are stale.

Answer with measurements:

1. **What is stale.** In the first frame after the switch, which values are carried over from the previous viewpoint: the children's positions (store, React Flow `position`), their sizes (`measured`, DOM box), the container's size, or several of these? Name the file and line where each value comes from.
2. **Why it is stale.** Trace the switch: which state changes first (viewpoint id, node list, positions, layout), which effect or memo recomputes the partition layout, and in which commit or frame it runs relative to the first paint. Compare with the reload path, where R-GV-21 already gives a correct first frame.
3. **Who else is affected.** Does the same frame appear when switching between other pairs of viewpoints with `layout` containers (BPMN lanes, UML), or only when leaving «DCN class diagram»? Measure at least BPMN and one UML case with the existing fixtures.
4. **Fix options.** At most three, each with the files it touches, the layers it touches (for the Layer Impact Report), its risk to the render paths R-GV-19..R-GV-23 rely on, and how a probe would prove it (the probe `frontend/scripts/probe/partition-first-frame.ts` now starts from a named, settled viewpoint and can be extended to start from «DCN class diagram»). End with a single `Recommended:`.

Use dev servers of your own on free 30xx ports other than 3000, 3001, 3003, 3005, one at a time, stopped at the end. Check `uptime` before each browser run; above 40, wait.

## Discovery report (mandatory)

Save it as `docs/discovery/discovery_2026-11-28_viewpoint_switch_stale_children.md`. Minimum content: goal, files read with full paths, findings for points 1 to 4 with file and line, dependencies and risks, questions for Alfonso. Commit it (`git add` of that file only), then this prompt's log entry in `docs/log-inbox/dcn.md` in a second commit. Then stop with `Outcome: hard-stop`. The hard stop is not complete until the report is committed.

## RIFERIMENTI

`docs/decisions.md` R-GV-19..R-GV-23; `docs/ratifiche/claude_2026-11-28_layer_impact_partition_first_frame.md`; `docs/discovery/discovery_2026-11-28_ir_partition_first_frame_fix.md`; `frontend/scripts/probe/partition-first-frame.ts`; the 1726 log entry and ticket.
