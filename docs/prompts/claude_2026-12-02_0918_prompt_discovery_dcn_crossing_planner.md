# Prompt: discovery, the crossing through `dcn_to_esm` (redefinitions and two-machine steps in the planner)

Prompt-ID: P-2026-12-02-0918
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (Alfonso, 2026-12-02 09:13: «affronta la discovery [...] tutto in /lane auto»)
Status: ritirato 2026-12-02 · duplicate of P-2026-12-02-0925 (chat C-2026-12-01-2232), never launched
Lane: discovery (read-only, probes allowed)
Depends: P-2026-12-01-2318 (oracle complete on the drone, merged 3f815904b)
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcncross`, branch `dcn-crossing-disc`, created from the trunk at the commit of this
prompt. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read
`CLAUDE.md`, R-DCN-45..68 in `docs/decisions.md`, §5.3 of `frontend/src/jjtl/SPEC.md`, and §9 and §12 of
`docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md`. Read `docs/sessioni/sessione_2026-11-29_dcn_crossing.md`.

No subagents. One probe at a time, in the foreground, each command under 10 minutes. No code changes outside the
discovery report and this prompt's Status.

## COSA

The oracle certifies `dcn_to_esm` on the ranged drone (walks, reduced BFS, full product, mutation score 331/331). The
second model, the crossing (`dcn-crossing-objects.jjodel`, fixture `frontend/scripts/probe/dcn-crossing-fixture.ts`),
cannot enter the evaluation: its plan carries 19 defects. 16 are `redefinition` («a redefinition is not planned yet»:
Green and Yellow redefine `switch` and `arrive`). 3 are `two-machines`: `x1.toggleNight` moves x1, ns_Mode and ew_Mode;
`ns.drive` and `ew.drive` move Aspect and Demand. R-DCN-50 deferred label synchronisation until a model needs it;
R-DCN-68 sent the question to this discovery.

Answer, with evidence:

1. Redefinitions. How the DCN nucleus resolves a redefined operation at run time (which body fires for an object in a
   given classification), and how the planner `dcnToEsm.ts` would have to fold redefinitions into ESM transitions so that
   the oracle's one-to-one correspondence of enabled sets holds. Options with cost and risk; one recommendation.
2. Two-machine steps. What the ESM side offers today for one step that moves several machines (synchronised labels,
   product machine, a composite transition, or none), what R-DCN-47 and R-DCN-50 assume, and what the oracle
   (`src/model/dcn/dcnOracle.ts`) would need to compare such a step. Options with cost and risk; one recommendation,
   including whether R-DCN-50 should be amended (that is Alfonso's call: write it as a question).
3. The remaining crossing traits the oracle has not met on the drone: declared ranges with string colours
   (`color := 'G'`), `timer`/`queue` ranges, a fixture header. Do any of them break the bridge or the reduction?
4. Size: measure the live plan and, with the defects as they are, the reachable state count of the DCN side alone
   (reduced BFS if the full one exceeds 10 minutes). This tells whether the crossing's full product is feasible.
5. Slice plan for f4 (crossing through the oracle): files, tests, gates, what the paper gains (a second model with
   redefinitions exercised), and the order of the slices.

## DOVE

Read: `frontend/src/model/dcn/**`, `frontend/src/model/simulation/dcn/**`, the planner and its tests
(`dcnToEsm.ts`), `frontend/src/jjtl/` where the `dcn_to_esm` transformation lives, the crossing fixture and probe,
`frontend/scripts/probe/dcn-oracle-probe.ts`. Write only the report and this prompt's Status.

## COME

1. Read the files above; run `dcn-crossing-probe.ts` and the oracle probe on the crossing if it accepts a model switch
   (if it does not, say so; do not add one).
2. Save the report as `docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md` (goal, files read with full paths,
   findings with evidence kind, options, recommendations, risks, questions for Alfonso). The hard stop is not complete
   until the report is written.
3. Commit the report and the Status flip by path in a `docs:` commit, with the trailers.

## Hard stop

After the commit, stop. The final message lists the recommendations, the questions for Alfonso with a recommended
answer each, the sha and an `Outcome:` line. Do not merge, do not push.
