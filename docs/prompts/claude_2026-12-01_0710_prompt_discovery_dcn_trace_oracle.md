# Prompt: discovery, the trace oracle for `dcn_to_esm` (slice f)

Prompt-ID: P-2026-12-01-0710
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (Alfonso, 2026-12-01 06:51: start slice (f), the trace oracle, from a discovery, then propose the slices)
Status: eseguito 2026-12-01, lane dcn-oracle-disc, report af43d17c1, log 537835927, merged 6ff3fc945 (P-2026-12-01-0915)
Lane: full (discovery, read-only)
Depends: P-2026-11-30-2318
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnoracle`, branch `dcn-oracle-disc`, cut from `alfonso-frontend-jjtl` at the commit
that adds this prompt or later. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop
and say so. Read `CLAUDE.md`, `frontend/src/jjtl/CLAUDE.md`, the last entries of `docs/claude-code-log.md` and
`docs/log-inbox/dcn.md` first.

No subagents, no background tasks. One probe or test run per tool call. No code change in this lane: throwaway
measurements go in an untracked file you delete before the commit.

## Context

`dcn_to_esm` is on the trunk (checkpoint `docs/sessioni/sessione_2026-11-30_dcn_esm_e4.md`, commit `57a90a54a`):
planner `frontend/src/model/dcn/dcnToEsm.ts`, adapter `frontend/src/model/dcn/dcnToEsmBuiltins.ts`, transformation
`frontend/scripts/probe/dcn_to_esm.jjtl`, probe `frontend/scripts/probe/dcn-to-esm-probe.ts`. On the ranged drone it
generates 6 machines, 64 elements and 64 trace links; guards and effects are translated by `translate` inside the
`.jjtl` (R-DCN-55, R-DCN-56). Decisions R-DCN-45..62 in `docs/decisions.md`; `unique` create-then-bind in
`frontend/src/jjtl/SPEC.md` §5.3. The claim of the front (R-DCN-47, R-DCN-52): in Interleave mode the generated
model is step-for-step bisimilar to the DCN nucleus.

Today the probe checks that claim weakly: a structural conformance check written in the probe (about line 182, because
the app's `validateConformance` reads L proxies) and one Tick after Reset on both nuclei (about lines 385-404).
Slice (f) replaces both with an oracle: run the DCN model and the generated ESM side by side over scenarios and
compare, step by step and through the trace, the classifications (and the slot values). It is the core of the
evaluation of the paper (SoSyM, or TOSEM with a corpus), so the evidence it produces must be reportable: counts,
seeds, divergences with their step and cause.

Parallel work on the same front: lane P-2026-12-01-0650 (chat C-2026-11-30-2155, DCN to the object layer) registers
R-OL-9..12 and R-DCN-63..65. Read them if they are on the trunk when you start; do not depend on them otherwise.

## Phase 1: discovery (read-only)

Answer with evidence (file:line, a quoted line, or a measured run); mark each finding read, measured or inferred.

1. **Scenarios that exist.** Inventory every scenario source usable on a DCN model: `frontend/scripts/probe/dcn-drone-run.ts`
   (its steps, events, inputs, selectors, what it asserts), the scenario model of
   `frontend/src/components/editor-v2/sim/simScenarios.ts` (`ScenarioStep`, `checkScenarioStep`, `ScenarioReplay`),
   scenarios stored in fixtures (`dcn-drone-fixture.ts`, the crossing example of
   `docs/spec/claude_spec_2026-11-28_dcn_traffic_light_example.md`), and any probe that drives a DCN run step by step.
   Say for each whether it can drive both nuclei.
2. **The replay stop at step 1.** Ticket «DCN scenario replay stops at step 1» (`simScenarios.ts` about line 86).
   Reproduce it on the drone with a throwaway run, find the root cause (read or measured, not inferred), and say
   whether the oracle needs it fixed or can drive the nuclei directly, as the probe does with `pressInput`.
3. **Reading the classification, DCN side.** Where the DCN nucleus exposes, after each step, the classification of
   every (object, viewpoint) pair (including `unclassified` and `ambiguous`), the slot values, the halting state, and
   the candidate set offered for the next step (`runCandidates`, the folded invocation of R-DCN-22). Name the
   functions and their inputs.
4. **Reading the classification, ESM side.** Same for the generated model: active state per machine, variable values
   (R-SIM-148 `modelGlobals`), halting, the enabled events and candidate transitions.
5. **The trace as the bridge.** How the 64 trace links are stored after `dcn_to_esm` runs (`frontend/src/jjtl/`
   trace model), whether they survive the materialization into GeneratedESM, and whether they give, without
   recomputing the planner: state to (object, viewpoint, classification); variable to (object, slot); event and
   transition to (object, operation or monitor, redefinition). List every correspondence the oracle needs that the
   trace does not give, and where it could come from (the planner result, the `.jjtl` rule names).
6. **Step correspondence.** A DCN step is a press (operation on an object, or `dcn-tick`) plus a selector among the
   candidates. Define how the oracle maps one DCN step to one ESM step through the trace (and back), how a Random
   choice is mapped so both runs take the same step, and what is compared at each step: classifications, slot values,
   halting, and the candidate sets under the mapping (equal enabledness is the bisimulation condition, not only equal
   states). Say what counts as a divergence and how it is reported.
7. **`validateConformance` outside the store.** Read `frontend/src/model/conformance/ConformanceValidator.ts` (export
   at about line 47) and `useConformance.ts`: what it needs (L proxies, the redux store, a headless store as other
   probes build), and measure whether a probe can call it on the generated model. If it cannot without touching
   the store layer, say what the smallest adapter is and whether it is a change to the core (that needs Alfonso).
8. **Beyond fixed scenarios.** With ranges declared (R-DCN-48) the state space is finite. Measure on the ranged drone
   the size of the reachable product (DCN configurations, or classification vectors times slot values) with a
   throwaway breadth-first exploration under a step and time cap, and say whether an exhaustive bounded check of the
   bisimulation (BFS over the product, every candidate pair compared) is affordable, next to seeded random walks.
   Give the numbers (states, edges, seconds) and recommend the mix for the paper.
9. **Models for the evaluation.** Which DCN models can feed the oracle today (ranged drone, crossing, others) and what
   each lacks (ranges, object diagram, scenarios). For a TOSEM-size corpus, say what kind of models would be needed
   and whether any existing Jjodel material could be converted; do not create models.
10. **Where the oracle lives and cost.** Options: a probe script, a vitest suite, a module under
   `frontend/src/model/dcn/` reusable by e5 (classification-sequence preview). Planner time is about 81 s on the drone
   (plan cache `e4plan.json` in the archived agent logs): say how the oracle avoids paying it per scenario. Address the
   ticket «no tsconfig covers `scripts/probe/`» if the choice depends on it.
11. **Blast radius and risks.** Files any implementation would touch; critical zone (`useJjomSync.ts`,
   `portDistribution.ts`, `netStep.ts`: rule 5) or not; changes to core or exported interfaces.
12. **Slice plan.** Ordered slices for (f), each with files, tests, gate, and the evidence it adds to the paper.

Write the report to `docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md` (create `docs/discovery/` if missing;
add `_2` if the name is taken). Contents: goal, files read with full paths, findings 1-12, the recommended oracle
design, risks, «Decisions taken (unattended)», «Decisions awaiting Alfonso». Commit only the report:
`docs(discovery): trace oracle for dcn_to_esm (P-2026-12-01-0710)`.

## Hard stop

After the report commit, stop. The final message gives the report path, the oracle design in five lines, the slice
plan headline and the questions for Alfonso. Phase 2 is a separate prompt from the project chat.

## Closing

Entry in `docs/log-inbox/dcn.md` in the format of `CLAUDE.md` §21.2, committed with the report or right after it, by
name. Do not merge, do not push.
