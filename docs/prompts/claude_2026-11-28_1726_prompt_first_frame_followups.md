# Prompt: first-frame probe from a known viewpoint, repair of the 0110 log entry

Prompt-ID: P-2026-11-28-1726
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 17:25, after his visual check of the partition fix on 3001)
Front: dcn
Lane: fast (scripts and docs only)
Status: eseguito 2026-11-28 · lane fast · b33f3029c

Worktree: `/Users/alfonso/jjodel-w-fftickets`, branch `ff-tickets`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-fftickets` on `ff-tickets`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-1726 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task. No push. No file under `frontend/src/` changes.

## COSA

Two follow-ups of the partition first-frame fix (R-GV-21, merged as `e90b69b41`, closure `da2355756`).

1. **`frontend/scripts/probe/partition-first-frame.ts` starts from a known viewpoint.** Its switch scene fails on the trunk because `~/jjodel-demo-exports/dcn/dcn-drone.jjodel` was regenerated at 13:10 and now opens on a canvas of 23 nodes, 7 read, where the probe expects 52 nodes, none read; the frame it takes as the first after the switch is the frame before it (report of P-2026-11-28-1505). Make the probe select, before the switch, a viewpoint it names explicitly (the one the export opens on today, measured, not assumed), wait until that viewpoint has settled, and only then switch to the viewpoint under test and take the first frame. The node counts the probe expects come from what it reads after it has set the starting viewpoint, not from constants tied to one export. Use the pickers of `frontend/scripts/probe/bpmn-lanes-fixture.ts` (`pickViewpoint`, `.dock-tabpane-active button.syntax-chip:enabled`) rather than new selectors; grep before you introduce a new exported name. The reload scene keeps its current check (Drone at 2992×576 from its first painted frame). Acceptance: the probe passes on the trunk (both scenes), and it fails on the switch scene when R-GV-21 is reverted in a throwaway local change that you discard (say how you reverted it and show the failing output; never commit the revert).
2. **Repair of the `P-2026-11-28-0110` entry in `docs/log-inbox/dcn.md`.** Commit `69f37ce14` spliced the end of the `P-2026-11-28-0105` entry (its last fields and its two tickets) into the 0110 entry. Since the merge `e90b69b41` the full 0105 entry is in the file, so those lines now appear twice. Remove from the 0110 entry only the lines that belong to 0105, so that 0110 holds exactly its own fields. Show the removed lines in the report next to their copy in the 0105 entry. Commit this alone, with the trailer `Log-Repair: 69f37ce14` (P1), so that `check:addonly` counts it as exempt.

## Gates

typecheck:scripts, check:docs, check:agents, check:scripts, check:addonly, and the probe itself on a dev server of your own on a free 30xx port other than 3000, 3001, 3003, 3005 (one server at a time, stopped at the end). Full vitest is not needed: no file under `frontend/src/` changes.

## Hard stop

Commits, each with its own `git add <files>`: the probe; the log repair. Append this prompt's log entry to `docs/log-inbox/dcn.md` in a third commit (after the repair, never in the same commit). Then stop with `Outcome: hard-stop` and a report: shas, the probe output on the trunk and with R-GV-21 reverted, the removed log lines, the gate table. Wait for the GO; the merge into the trunk is a separate lane.

## RIFERIMENTI

`docs/decisions.md` R-GV-21; `docs/ratifiche/claude_2026-11-28_layer_impact_partition_first_frame.md`; `docs/prompts/claude_2026-11-28_1505_prompt_partition-fix_trunk-into.md` and its lane report; P1 (`Log-Repair` trailer); P16.
