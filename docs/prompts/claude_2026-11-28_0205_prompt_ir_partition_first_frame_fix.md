# IR: the first painted frame of a partitions container is its settled size

Prompt-ID: P-2026-11-28-0205
Chat: C-2026-11-27-2037
Front: dcn
Lane: full (critical zone: `viewpoint/ir/`, CLAUDE.md §3.1; go-ahead by Alfonso 2026-11-28 01:34; Layer Impact Report required)
Status: eseguito (196c782f5, gate 23f6a58b0, note docs/discovery/discovery_2026-11-28_ir_partition_first_frame_fix.md)
Depends: P-2026-11-28-0110
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-28 01:34 «ok alle raccomandazioni»: the child-size reading, with go-ahead and report)

Worktree: `~/jjodel-w-partfix`, branch `partition-fix`: the trunk at `02c931451` (R-GV-19 and R-GV-20 merged) plus the
report of P-2026-11-28-0110. Check `pwd`, branch, `git log -4`, clean tree; otherwise `Outcome: blocked`. Probe ports
outside 3000, 3001, 3005, 3015. Throwaway probes `frontend/scripts/smoke/_tmp_dcn_*.ts` are in the tree, gitignored.

## COSA

Report: `docs/discovery/discovery_2026-11-28_partition_first_frame_size.md`. A `partitions` container is painted at a
first size and settles 200 to 600 ms later (drone: 2960×664 or 2616×516, then 2992×576), with or without R-GV-19,
because the layout reads the children's `measured` size from React Flow, which is not there yet on the first pass.

**What it must become.** Each child of a layout container reads its own size right after it renders and before paint,
as `irContainerContent.ts` already does for the container's own content (R-GV-19), and the layout pass uses that
reading in place of `measured`. The recommended answers of the report are adopted: this fix (not hiding the
container); the children's pop-in at reload only as a ticket; the frame sampler committed under
`frontend/scripts/probe/` as the gate; the 24 px of the keyed reload not explained beforehand; the stale size across a
viewpoint switch not chased.

**Acceptance** (one sentence): on the drone class level, at a viewpoint switch and at a real reload after a save, the
boxes of `Drone`, `Mode`, `WeatherAssessmentUnit` and `Alert` in the first frame where each is painted equal their
boxes one second later (within 0.5 px), no child sticks out of its container in any frame, `bpmn-lanes-fixture.ts`
stays 12/12 with the same boxes, and with no container on the canvas nothing reads anything.

## COME

- **First step, before any other code**: a probe that proves a child's reading lands before paint (same frame as its
  first paint). If it does not, stop with `Outcome: question` and `Recommended:`.
- **Layer Impact Report** in the format of CLAUDE.md §3.2, written in the lane's discovery note and in the final
  message, before Phase 2 code. Phase 1 note: `docs/discovery/discovery_2026-11-28_ir_partition_first_frame_fix.md`
  (files with `file:line`, the reading's lifecycle, risks), committed alone.
- **Tests**: the three of the report in `irContainerLayout.test.ts` (an unmeasured child, a stale `measured`, no reading
  at all leaves the output unchanged) and the 0.5 px threshold; each killed by a mutation, bench in the commit message.
- **Gate probe**: a reduced frame sampler committed as `frontend/scripts/probe/partition-first-frame.ts` (grep the name
  first), asserting the acceptance. Crops in `~/.jjodel-lanes/P-2026-11-28-0205/crops/`: `1-switch-first-frame`,
  `2-reload-first-frame`.
- **Decision row**: the next free R-GV row, provisional, unattended, register grammar of its neighbours.
- **Gates** through `node scripts/run-quiet.mjs`: typecheck, typecheck:scripts, vitest on `viewpoint/ir` and the hooks
  folder, build, check:docs.
- **DOVE**: the four files of the report (`irContainerContent.ts` or a new file next to it, `IRNodeContent.tsx`,
  `irContainment.ts`, `useIRContainment.ts`), their tests, the new probe, the addendum
  `docs/spec/claude_spec_2026-10-10_ir_graphvertex_containment_addendum.md` (one section at the end),
  `docs/decisions.md`, `docs/log-inbox/dcn.md`, this prompt. No sync file (`useJjomSync.ts`, `syncState.ts`,
  `canvasToJjom.ts`), no D-layer write, no `VersionFixer`. Anything else: ask first.
- **Context**: lanes in this folder hit the 200k ceiling in 10 to 25 minutes. Offset and limit, never `irCompile.ts`,
  `irTypes.ts` or `EditorV2.tsx` whole; commit code as soon as gates are green; at the ceiling the handoff with the six
  headings and `Outcome: hard-stop`.

## Lane discipline

Every reply opens with `[P-2026-11-28-0205 · session <id>]`. No subagents, no background tasks, one probe run per tool
call. `git add` of named files, `git commit -- <paths>`, no push, no merge. Commits:
`docs(dcn): discovery note and layer impact for the partition first frame (P-2026-11-28-0205)`,
`fix(ir): containers lay out from children read before paint (P-2026-11-28-0205)`,
`test(probe): partition first-frame gate (P-2026-11-28-0205)`. Log entry with the `log-entry` skill and the `Status` flip
in one docs-only commit. Final line `Outcome: done | hard-stop | question | blocked`.
