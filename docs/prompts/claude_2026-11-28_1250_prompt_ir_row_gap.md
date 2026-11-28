# IR: a row whose segments run together, for the DCN ψ rows and range rows

Prompt-ID: P-2026-11-28-1250
Chat: C-2026-11-27-2037
Front: dcn
Lane: full (one additive row option under `viewpoint/ir/`, critical zone, CLAUDE.md §3.1: go-ahead by Alfonso 2026-11-28 10:31; Layer Impact Report required)
Status: eseguito 2026-11-28 · lane full · d4a603cf4, 08188dc54, 8985824f1, 4ea12b77b · probe 14/0, drone 40/0, BPMN 12/12
Depends: P-2026-11-28-0810
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-28 10:31 «Si» to a separate lane after the dcn-views merge)

Worktree: `~/jjodel-w-rowgap`, branch `row-gap`, from the trunk at `93951f7fb` (dcn-views merged). Check `pwd`, branch,
`git log -2`, clean tree; otherwise `Outcome: blocked`. Probe ports outside 3000, 3001, 3005, 3015.

## COSA

**Now** (measured by P-2026-11-28-0810, crop `~/.jjodel-lanes/P-2026-11-28-0810/crops/3-coherence.png`): the engine puts
4 px between the pieces of a row (`frontend/src/components/editor-v2/viewpoint/ir/irStyle.ts:55`, `:314`), so the
ψ rows of the drone read `persistence( self.battery < 20 , 10 )` and the range rows `Integer [ 0 .. 100 ]`.

**Must become**: an additive, optional row option (proposed `gap?: number`, px, on the row format and on a row
view's template; grep the name first) that sets the space between the segments of that row; absent = today's 4 px,
to the pixel. Used in `frontend/scripts/probe/dcn-drone-fixture.ts` with `gap: 0` on the ψ rows and the range rows,
writing the needed spaces as literals, so they read `ψ: persistence(self.battery < 20, 10)`,
`ψ: response(self.battery < 20, self.speed == 0, 15)`, `+ battery : Integer [0..100]`,
`+ chargeRate : Integer [0..10] = 1`.

**Acceptance** (one sentence): in the DOM of the class viewpoint the `textContent` of those four rows equals the
strings above, with no other row of any fixture changing (render fingerprints of the drone, UML and BPMN fixtures
equal before and after, except those rows), and `dcn-class-viewpoint-probe.ts` asserts the strings.

## COME

Phase 1 note `docs/discovery/discovery_2026-11-28_ir_row_gap.md` with the Layer Impact Report (CLAUDE.md §3.2),
committed alone; then Phase 2. Tests on the compiled option and on the rendered gap, each killed by a mutation, bench
in the commit message. Decision row: next free R-GV row, provisional. Gates through `node scripts/run-quiet.mjs`:
typecheck, typecheck:scripts, vitest on `viewpoint/ir`, build, check:scripts, check:docs; drone fixture with
`GV_SAVE=~/jjodel-demo-exports/dcn` (exports regenerated), the class viewpoint probe, `bpmn-lanes-fixture.ts` 12/12.
Crop `~/.jjodel-lanes/P-2026-11-28-1250/crops/1-coherence-and-ranges.png`, light theme. Log entry with the `log-entry`
skill; add to it a ticket: the app on 3001 writes `exec-*.png` into `frontend/src/generated_images/`, which no
`.gitignore` rule covers (moved out of the trunk at 12:33 to `~/jjodel-untracked-2026-11-28/`).

## Discipline

Every reply opens with `[P-2026-11-28-1250 · session <id>]`; final line `Outcome: done | hard-stop | question |
blocked`. No subagents, no background tasks, one probe run per tool call; never read `irStyle.ts`, `irTypes.ts`,
`irCompile.ts` or a fixture whole. `git add` of named files, `git commit -- <paths>`, no push, no merge. Assets
overwritten under `docs/discovery/assets/` restored, not committed. At the ceiling, `handoff.md` with the six headings
and `Outcome: hard-stop`.
