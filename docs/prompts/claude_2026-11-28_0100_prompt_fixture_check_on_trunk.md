# Probes: do the drone and UML fixtures fail on the trunk too? (picker fix only)

Prompt-ID: P-2026-11-28-0100
Chat: C-2026-11-27-2037
Front: dcn
Lane: discovery (read-only; one report; fixture runs allowed, nothing fixed)
Status: eseguito 2026-11-28 · lane fixture-check · d8fbacd51
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-28 00:55 «ok alle raccomandazioni»)

Worktree: `~/jjodel-w-fixcheck`, branch `fixture-check`: the trunk at `07b0d0640` plus two cherry-picked probe-only
commits from `dcn-notation` (`f99a43139`, `a72ec05c6`: `pickViewpoint` clicks `.dock-tabpane-active
button.syntax-chip:enabled`, because R-MT-39 removed `.toolbar-viewpoint-trigger`). Check `pwd`, branch, `git log -4`,
clean tree; otherwise `Outcome: blocked`. Probe ports outside 3000, 3001, 3005, 3015.

## COSA

On `dcn-notation` (which adds the IR key `content: 'above'`, R-GV-19, used by no existing view) the two fixtures got
past the viewpoint step and then failed (lane P-2026-11-27-2340):

- `frontend/scripts/probe/dcn-drone-fixture.ts`: 30 pass; EX-1, EX-2 fail as expected without `GV_SAVE`; O-8 passes,
  then a timeout at `:1100`, `pickViewpoint(page, 'Abstract syntax')` finds no such option.
- `frontend/scripts/probe/uml-class-object-fixture.ts`: class-diagram checks pass; the object diagram draws no node
  (OD-1, OD-2, OD-4 fail); crash at `:806`, `check` receives `undefined`.

Question: do the same failures happen here, on the trunk with only the picker fix? Run each fixture once (one run per
tool call, as `lane-run probe`), then compare check by check with the list above. For each failure that also happens
here, find the first trunk commit that introduced it only if a `git log` on the files it touches makes it obvious
(at most 15 minutes); otherwise say «predates, cause not found». Name the 13 probe files that still use
`.toolbar-viewpoint-trigger` (grep), nothing more.

## Output

`docs/discovery/discovery_2026-11-28_fixture_check_on_trunk.md`: the two run tables (check, here, on dcn-notation), the
verdict per failure (predates the branch, or comes from it), the 13 files, findings with `file:line`, open questions
with `Recommended:`. One `docs:` commit with the report only. Log entry in `docs/log-inbox/dcn.md` and the `Status`
flip in one docs-only commit. No push, no merge, no fix.

## Discipline

Every reply opens with `[P-2026-11-28-0100 · session <id>]`; final line `Outcome: done | hard-stop | question |
blocked`. No subagents, no background tasks. Never read a fixture whole: grep and windows of at most 50 lines. Time
limit 45 minutes.
