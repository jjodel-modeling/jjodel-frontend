# Prompt: the trace oracle module for `dcn_to_esm` (slice f1)

Prompt-ID: P-2026-12-01-0926
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (Alfonso, 2026-12-01 09:14: «decidi tu in /lane auto» on the questions of the trace oracle discovery)
Status: da eseguire
Lane: full (implementation; the discovery is P-2026-12-01-0710)
Depends: P-2026-12-01-0710 (the drone probe gate also needs P-2026-12-01-0925 on the trunk)
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnoracle1`, branch `dcn-oracle-f1`, cut from `alfonso-frontend-jjtl` at the
commit that adds this prompt or later. Before anything else run `pwd` and `git branch --show-current`; if either
differs, stop and say so. Read `CLAUDE.md`, the last entries of `docs/claude-code-log.md` and `docs/log-inbox/dcn.md`,
R-DCN-66..68 in `docs/decisions.md`, and the whole of `docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md`: its
findings 3-10 and «Recommended oracle design» are the specification of this slice.

No subagents, no background tasks. One probe or test run per tool call. Commit as soon as the gates are green.

## COSA

The oracle of R-DCN-67, as a pure module. Given a started DCN run, a started run of the generated ESM and the
generated lookup, it:

1. builds the bridge from the generated model's own slots (`Machine.object/viewpoint`, `State.classes` and the halting
   `reason`, `Variable.object/feature`, `Transition.dcnEntry/event`), never from the JjTL `TraceModel`; objects are
   resolved by name and the oracle refuses to certify when a name is not unique or the plan reports defects;
2. compares at every configuration: enabled sets (each DCN candidate maps to exactly one ESM transition, and back),
   outcome kind, halt reason, classifications per (object, viewpoint), every variable;
3. offers `lockstep` (one step, given a DCN choice), `walks(seeds, maxSteps)` and `bfs(caps)`, driving both nuclei
   directly (`nucleus.step`, `runCandidates`), not through the store or `pressInput`;
4. for `bfs`, checks mechanically on every run the reduction of report §8 (no guard, pre, invariant or coherence
   constraint reads a slot the reduction drops) and says in the result whether it held;
5. returns a JSON-serialisable report: model, seeds, steps, halts by kind, states, edges, depth, seconds, and each
   divergence with its step, the DCN choice and the cause.

The DCN context must be the app's (`buildEvalContext`) or a builder declared equivalent in the report; never the
probes' `recordOf`, which hid the enum defect for a whole slice.

## DOVE

New: `frontend/src/model/dcn/dcnOracle.ts`, `frontend/src/model/dcn/__tests__/dcnOracle.test.ts`,
`frontend/scripts/probe/dcn-oracle-probe.ts`. Changed: `frontend/scripts/probe/dcn-to-esm-probe.ts` (its structural
conformance check and one-Tick comparison replaced by the conformance shim of report §7 calling the app's
`validateConformance`, and a short `walks` run). Nothing else; no change to `dcnHandles.ts` (slice f0 owns it), to the
planner, the `.jjtl`, the executor or any critical-zone file.

## COME

1. The module and the vitest on a small synthetic DCN/ESM pair built by hand in the style of `dcnToEsm.test.ts`: a
   bisimilar pair (0 divergences), and three broken copies of the ESM (effect changed, guard changed, a Halting state
   removed) that the oracle must each report with the right step and cause. Gates: the DCN vitest folder,
   `npm run typecheck`.
2. The drone probe. It needs slice f0 (P-2026-12-01-0925) on the trunk: check with
   `git log alfonso-frontend-jjtl --oneline --grep P-2026-12-01-0925`. If the merge of f0 is there, merge
   `alfonso-frontend-jjtl` into your branch and go on; if not, commit what you have and stop with
   `Outcome: question` saying you wait for f0. The probe plans the ranged drone once (cache the plan keyed on the run
   signature, plain JSON under `.agent-logs/`, never committed), runs 200 seeded walks (seeds 1000..1199, at most 500
   steps) and the reduced BFS, and writes its JSON report under `.agent-logs/`. Expected: 0 divergences with no
   harness binding of `SensorStatus`. Paste the counts in the final message.
3. `dcn-to-esm-probe.ts` with the new checks; run it once.

Commit by concern: `feat(dcn): trace oracle for dcn_to_esm (P-2026-12-01-0926)`, then
`test(dcn): drone oracle probe (P-2026-12-01-0926)`.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md`, R-DCN-47, R-DCN-52, R-DCN-60, R-DCN-66..68,
`frontend/src/model/conformance/ConformanceValidator.ts` (pure, 43-45),
`frontend/src/model/conformance/__tests__/ConformanceValidator.test.ts` (plain duck-typed objects).

## Hard stop

After the commits and green gates, stop. The final message gives the shas, gate results, the drone numbers (walks:
steps, halts by kind, divergences; BFS: states, edges, depth, seconds, reduction held), and an `Outcome:` line.

## Closing

Entry in `docs/log-inbox/dcn.md` in the format of `CLAUDE.md` §21.2, committed by name. Do not merge, do not push.
