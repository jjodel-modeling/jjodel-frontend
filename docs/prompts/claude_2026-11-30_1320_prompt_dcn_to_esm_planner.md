# Prompt: the dcn_to_esm planner, a pure module (slice e1)

Prompt-ID: P-2026-11-30-1320
Chat: C-2026-11-28-1305
Request: https://claude.ai/code/session_01DQt9R3MjKAEbFjm8saBcP6 (Alfonso, 2026-11-30 13:16: «ok alle raccomandazioni procedi in /lane auto», on the eight open questions of the dcn_to_esm discovery)
Lane: full
Depends: P-2026-11-30-1215
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnesm`, branch `dcn-esm` (it holds the discovery report `f2274c4d2` and its log
entry `f414c0b43`). Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say
so. Read `CLAUDE.md`, the last entries of `docs/log-inbox/dcn.md`, and the report
`docs/discovery/discovery_2026-11-30_dcn_to_esm.md` in full (its §4, §5, §6 and §9 row e1 are the specification of
this lane).

No subagents, no background tasks. One test run per tool call. Commit as soon as the gates are green.

## Decisions (Alfonso, 2026-11-30 13:16, on the report's open questions)

Record them as R-DCN rows in `docs/decisions.md` after R-DCN-53, in the header shape of their neighbours (no nested
parentheses in the header; ratified by Alfonso 2026-11-30 13:16 «ok alle raccomandazioni», evidence: measured or read
as the report says, verified: none, reversible: branch). Check first that the numbers are free; take the next free
ones if not.

1. Architecture A': a pure TS planner exposed to JjTL through optional host builtins; the `.jjtl` creates every
   target element. The host-builtin option on `JjtlExecutor` is approved (built by the sibling lane P-2026-11-30-1321).
2. **Amends the report's §1 last paragraph.** The planner returns guards and effects in the SOURCE vocabulary
   (`self.battery`, `self.speed := 1`), with `pre and wp(body, inv_C')` already composed and R-DCN-49 navigations
   already folded to `self.<feature>` places of the right object. Translation into the target vocabulary is done by
   the `.jjtl` with one `translate(term, map)` per binding (slice b), so the trace records it. The planner also
   returns, per machine, the substitution map (`'self.battery'` to `'model.[dji_battery]'`, and so on) that the
   `.jjtl` hands to `translate`.
3. One root `EsmModel` holding machines, events and variables.
4. `power` is kept as a variable, domain `-1..15`.
5. One ESM model with interleaved machines, one transition per step, `tick` offered to every enabled monitor as a
   separate candidate.
6. Enum values are string literals (`"Fault"`) in effects.
7. `vmax` and the `speedLimit` verdict stay out of (e).
8. Ranges for the ranged drone copy: distance 0..100, speed 0..15, wind 0..30, temperature -20..50, rain 0..10.

## COSA

`frontend/src/model/dcn/dcnToEsm.ts` and `frontend/src/model/dcn/__tests__/dcnToEsm.test.ts`: the planner of the
report's §4, with:
- input: the DCN model read the way the nucleus reads it (`readDcnModel`, `compileDcn`; reuse, do not copy), plus the
  declared ranges; output: a plain data plan, no store writes: machines (object, viewpoint), states (sorted class
  names, `halting` with reason `unclassified` or `ambiguous`), the initial state, transitions (from, to, event name,
  DCN entry id, guard and effect as source-vocabulary texts printed with `printJjel`/`printAction`), variables (name,
  object, feature, domain text, initial value) and the per-machine `translate` map of decision 2;
- the real R-DCN-49 fold through `bindDcn` on σ0, replacing the report's regex stand-in; a navigation that is not
  single-valued at σ0 is a defect;
- defects, not throws, for the R-DCN-48 precondition (a slot read by an invariant without a range) and the R-DCN-50
  case (one step moving two machines);
- R-DCN-51 self-loop machines for objects with no viewpoint.

Tests: the report's §4 table (states, initial, transitions kept and pruned per machine on the drone) and §5 terms as
assertions, on a ranged copy built in the test (do not edit `dcn-drone-fixture.ts` in this lane); every guard
strict-parses and every effect parses; translating each guard with its map gives the report's §5 target text; a
mutation bench: drop the prune and the counts change, drop a halting state and a test fails. Keep the 200 000
valuation cap of `classificationSpace`; if a test runs over 30 s, say so in the log entry.

Files: the two above and `docs/decisions.md`, `docs/log-inbox/dcn.md`. No others. Not critical zone. Does not need
R-SIM-148.

## Gates

`npm run typecheck`; the new test file; the tests of `frontend/src/model/dcn/` and `frontend/src/jjel/transform/`
once; `npm run check:docs`; `npm run build` once before the last commit.

## Closing

Entry in `docs/log-inbox/dcn.md` (format of `CLAUDE.md` §21.2) with the measured table. Commits by name:
`docs(decisions): R-DCN rows for dcn_to_esm (P-2026-11-30-1320)`, `feat(dcn): dcn_to_esm planner (P-2026-11-30-1320)`,
then the log entry. Do not merge, do not push. Final message: the table, the defects found on the plain drone, the
R-DCN numbers used.
