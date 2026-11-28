# Probes: back to green on the trunk (syntax chip, abstract syntax, object diagram count)

Prompt-ID: P-2026-11-28-0140
Chat: C-2026-11-27-2037
Front: dcn
Lane: full (probe scripts only; no frontend/src file)
Status: eseguito 2026-11-28 · lane full · 21bdd75fa, d24f5cc03, 701be43a0, 1847e44e2 · drone 33 pass, UML 30 pass, BPMN 12/12 (EX checks need GV_SAVE)
Depends: P-2026-11-28-0100
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-28 01:34 «ok alle raccomandazioni»)

Worktree: `~/jjodel-w-fixcheck`, branch `fixture-check` (trunk `07b0d0640` + the two `pickViewpoint` commits + the
report of P-2026-11-28-0100). Check `pwd`, branch, `git log -5`, clean tree; otherwise `Outcome: blocked`. Probe ports
outside 3000, 3001, 3005, 3015.

## COSA

Report: `docs/discovery/discovery_2026-11-28_fixture_check_on_trunk.md`. In order:

1. **Confirm the UML cause first.** One run of `frontend/scripts/probe/uml-class-object-fixture.ts` that frames the
   objects (fit the viewport to the object level) before it counts them, as a throwaway edit. If OD-1, OD-2 and OD-4
   then pass, the cause is the off-screen culling of `36694dbfb` and the fix is in the probe (count after framing). If
   they still fail, stop with `Outcome: question`, the measure and `Recommended:`; do not touch `frontend/src`.
2. **Drone fixture, `:1100`.** Since R-MT-39 «Abstract syntax» is a heading of the syntax list. Return to abstract
   syntax by clicking the Structured notation (report Q-1), through a helper next to `pickViewpoint`.
3. **`check` with an `undefined` detail** (`uml-class-object-fixture.ts:58`, `:806`): never crash, report the check as
   failed with the detail `undefined`.
4. **The 13 probes on `.toolbar-viewpoint-trigger`** (report §): move each to the shared `pickViewpoint` of
   `bpmn-lanes-fixture.ts` or to the same locator (`.dock-tabpane-active button.syntax-chip:enabled`, options
   `.toolbar-viewpoint-menu__option`). Grep for any other removed selector of R-MT-39 in the same files and list it,
   fixing only the viewpoint picker.

**Acceptance**: `dcn-drone-fixture.ts` and `uml-class-object-fixture.ts` end with no failure except the EX checks that
need `GV_SAVE` (say which), `bpmn-lanes-fixture.ts` stays 12/12, `npm run typecheck:scripts` exit 0, and a grep finds
no `.toolbar-viewpoint-trigger` under `frontend/scripts/`. Run each of the other 12 probes once only if it finishes in
under 3 minutes; list the ones not run.

## DOVE

`frontend/scripts/probe/*.ts` and `frontend/scripts/smoke/*.ts` named in the report; `docs/log-inbox/dcn.md`; this
prompt. Nothing under `frontend/src`. Tracked assets the runs overwrite under `docs/discovery/assets/` are restored, not
committed.

## Discipline

Every reply opens with `[P-2026-11-28-0140 · session <id>]`; final line `Outcome: done | hard-stop | question |
blocked`. No subagents, no background tasks, one probe run per tool call. Never read a fixture whole: grep and windows
of at most 50 lines. `git add` of named files, `git commit -- <paths>`, no push, no merge. Commits:
`fix(probe): count objects after framing and survive an undefined detail (P-2026-11-28-0140)`,
`fix(probe): abstract syntax through the Structured notation (P-2026-11-28-0140)`,
`fix(probe): every viewpoint picker on the syntax chip (P-2026-11-28-0140)`. Log entry with the `log-entry` skill and
the `Status` flip in one docs-only commit. At the ceiling, commit what is green and write `handoff.md`.
