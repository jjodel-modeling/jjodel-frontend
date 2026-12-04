# IR: a partitions container changes size for 200 to 330 ms after its first frame (discovery)

Prompt-ID: P-2026-11-28-0110
Chat: C-2026-11-27-2037
Front: dcn
Lane: discovery (read-only; one report; throwaway probe runs allowed, never committed)
Status: eseguito (55d22df4d, report docs/discovery/discovery_2026-11-28_partition_first_frame_size.md)
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-28 00:55 «ok alle raccomandazioni»: a separate lane, R-GV-19 unchanged)

Worktree: `~/jjodel-w-partsize`, branch `partition-size` at `963ba0413` (tip of `dcn-notation`). Check `pwd`, branch,
`git log -2`, clean tree; otherwise `Outcome: blocked`. Probe ports outside 3000, 3001, 3005, 3015.

## COSA

Measured by P-2026-11-27-2340 (logs `~/.jjodel-lanes/P-2026-11-27-2340/probe-frames-key.log`, `probe-frames-nokey.log`):
on the drone class level, the box of `Drone` (a `partitions` container) and of its partition `Mode` change size after
the first frame, with or without the key `content: 'above'`, while the children never move.

| Case | First frame | Settled | Time |
|---|---|---|---|
| viewpoint switch, key | 2960×664 | 2992×576 | 256 ms, one step between |
| reload, key | 2616×516 | 2992×576 | 202 ms |
| viewpoint switch, no key | 2960×664 | 2992×576 | 321 to 364 ms |
| reload, no key | 2592×516 | 2992×576 | 334 ms |

During the reload case `Ready` sticks out 360 px past the right edge of `Mode` for about 200 ms. The lane's guess, not
checked: the first layout pass sizes the partitions before React Flow has measured the children, although the
children's boxes are final in that first frame.

Questions: (1) where the first pass reads the children's sizes (`irContainment.ts`, `irPartitions.ts` `cover`,
`useIRContainment.ts`, React Flow `measured`), with `file:line`, and why the first pass and the settled one differ by
these amounts; (2) whether a BPMN pool (`bpmn-lanes-fixture.ts`) shows the same jump (measure it with the frame
sampler of `frontend/scripts/smoke/_tmp_dcn_content_frames.ts`, copied, not committed); (3) the smallest fix that
makes the first painted frame the settled one, or hides the container until it is, with the files it touches and
whether any is in the critical zone (CLAUDE.md §3.1); (4) the tests that would pin it.

## Output

`docs/discovery/discovery_2026-11-28_partition_first_frame_size.md` (objective, files read, findings with `file:line`,
measures, the fix proposal with risks, a lane plan, open questions with `Recommended:`). One `docs:` commit with the
report only; log entry in `docs/log-inbox/dcn.md` and the `Status` flip in one docs-only commit. No push, no merge.

## HARD STOP

After the report commits, `Outcome: done`, clean tree. No source file changes.

## Discipline

Every reply opens with `[P-2026-11-28-0110 · session <id>]`; final line `Outcome: done | hard-stop | question |
blocked`. No subagents, no background tasks; one probe run per tool call. Never `irCompile.ts`, `irTypes.ts`,
`EditorV2.tsx` or a fixture whole: grep and windows of at most 50 lines. Time limit 60 minutes. At the ceiling,
`handoff.md` and `Outcome: hard-stop`.
