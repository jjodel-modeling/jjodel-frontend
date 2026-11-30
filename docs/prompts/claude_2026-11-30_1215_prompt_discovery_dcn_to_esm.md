# Prompt: discovery, the `dcn_to_esm` JjTL transformation on the drone (slice e)

Prompt-ID: P-2026-11-30-1215
Chat: C-2026-11-28-1305
Request: https://claude.ai/code/session_01DQt9R3MjKAEbFjm8saBcP6 (Alfonso, 2026-11-30 12:15: «si» to starting the discovery of slice (e) before the simulator variables land, reading them on their branch)
Lane: full (discovery, read-only)
Depends: P-2026-11-29-0853
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnesm`, branch `dcn-esm`, cut from `alfonso-frontend-jjtl` at `45952a49a` or
later. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read
`CLAUDE.md`, `frontend/src/jjtl/CLAUDE.md`, the last entries of `docs/claude-code-log.md` and `docs/log-inbox/dcn.md`
first.

No subagents, no background tasks. One probe or test run per tool call. No code change in this lane.

## Context

Goal of the front (Alfonso, 2026-11-28): for every DCN model with an object diagram, a JjTL transformation
`dcn_to_esm` generates an extended state machine model whose behaviour is step-for-step bisimilar to the DCN nucleus
in Interleave mode. Decisions R-DCN-45..53 in `docs/decisions.md`; foundations report
`docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md` (its §9 is the slice plan; this is row (e)).

On the trunk already:
- `frontend/src/jjel/transform/`: `printJjel`, `printAction`, `substitute`, `substituteAction`, `renameFree`,
  `readsOf`, `writesOf`, `weakestPrecondition` (slices a, c).
- `frontend/src/model/dcn/classificationSpace.ts`: satisfiable classifications of a viewpoint over finite domains
  (slice c'; the drone's `Mode` gives six).
- JjTL translates `Expression`/`Action` values along the trace, with the builtin `translate(term, map)` (slice b,
  `frontend/src/jjtl/SPEC.md` §5.5, §7.2; report `docs/discovery/discovery_2026-11-28_jjtl_expression_propagation.md`).
- R-SIM-149: role `halting` (`simHalting`) refuses the step and keeps the pre-step σ (merge `c0a5d7746`).

NOT on the trunk yet: R-SIM-148, variables as M1 objects with roles `variable`, `variableDomain`, `variableInitial`
and the helper `modelGlobals` (simulator lane P-2026-11-29-0858, commit `7a80de47d` and its children on the branch checked
out in `/Users/alfonso/jjodel-w-simvars`; read them with `git show 7a80de47d --stat` and `git show <sha>:<path>` from this worktree,
the object store is shared). Treat that API as provisional: name every place your design depends on it.

Decisions that fix the construction: one machine per (object, viewpoint) with one state per satisfiable
classification (R-DCN-47); a declared range on every slot an invariant reads is a precondition of `dcn_to_esm`, the
demo uses a ranged copy of the drone (R-DCN-48; today distance, speed and the three sensor readings lack ranges);
link navigations in invariants are folded against the object diagram before translation (R-DCN-49); label
synchronisation deferred (R-DCN-50); an object with no viewpoint gets a one-state machine with self-loops
(R-DCN-51); Interleave only (R-DCN-52); variables and halting go through the simulator roles (R-DCN-53, R-SIM-148/149).
A transition D to D' of an operation or monitor carries the guard `pre and wp(body, inv_D')` and the effect `body`,
both translated into the target vocabulary.

## Phase 1: discovery (read-only)

Answer with evidence (file:line, a quoted line, or a measured run); mark each finding read, measured or inferred.

1. **Where the computation lives.** `classificationSpace`, `weakestPrecondition` and the R-DCN-49 fold are TypeScript.
   A JjTL rule body is JjEL. Measure what JjTL can call today (`registerBuiltin`, executor.ts about 437; called rules
   as builtins, about 855). Propose two or three architectures, for example: (A) register DCN builtins for JjTL
   (`classifications(obj, vp)`, `wp(action, cond)`, `fold(expr, obj)`) so the whole transformation is a `.jjtl` file;
   (B) a TS pre-pass that computes an intermediate model and a thin `.jjtl` that maps it; (C) another. For each: files
   touched, whether it crosses the "JjTL only" boundary, how the trace stays meaningful for the oracle (f), cost.
   Recommend one. Alfonso asked for a JjTL transformation: an option that is not one must say so plainly.
2. **Target metamodel.** What the generated model conforms to: a dedicated ESM metamodel (DemoESM unchanged, R-SIM-148)
   with a `Variable` class bound to the `variable` role and a node class bound to `halting`. Say where such a
   metamodel exists today (fixtures, probes such as `frontend/scripts/probe/sim-dcn-esm-roles.ts`,
   `sim-dcn-halting.ts`), how its role bindings are stored (`simProfiles`, `ontoBindings`), and propose the metamodel
   for (e) with its classes and features.
3. **Source side.** Read `frontend/scripts/probe/dcn-drone-fixture.ts`: list every (object, viewpoint) pair, every
   operation and monitor with its pre, body and `redefines`, every invariant and the slots it reads. Measure
   `classificationSpace` on every viewpoint of the drone with the ranges the ranged copy would declare; propose the
   ranges.
4. **Machines.** For each pair, the states (classifications, plus `unclassified` and `ambiguous` as halting states
   where the viewpoint allows them), the initial state from the object diagram's values, and the transitions: count
   them on the drone. Say how `redefines` selects the body per class, how monitors on `dcn-tick` become events, and
   what the self-loop machines of R-DCN-51 hold.
5. **Terms.** For one transition per kind (operation, monitor, self-loop), write the source invariant, the wp, the
   folded and translated guard, and the translated effect, by running the existing functions in a throwaway test
   (delete it after; never staged). Check every printed term parses in the target mode.
6. **Variables.** Map every slot read or written to a target variable (name, domain text, initial value) in the
   R-SIM-148 format; say how a name is formed (object and feature) and whether `translate` keys or the trace give the
   image (report of slice b §5).
7. **Run.** How the generated model is run in the simulator (profile, roles to bind, `modelGlobals`), and what a
   probe would check: the model conforms, simulates, and one drone scenario gives the same classification sequence as
   the DCN nucleus (`frontend/scripts/probe/dcn-drone-run.ts`). This is a preview of (f), not (f).
8. **Blast radius and risks.** Files any implementation would touch; critical zone (`useJjomSync.ts`,
   `portDistribution.ts`, `netStep.ts`: rule 5) or not; dependencies on unmerged simulator code.
9. **Slice plan.** Ordered implementation slices for (e), each with files, tests, gate, and whether it must wait for
   R-SIM-148 on the trunk.

Write the report to `docs/discovery/discovery_2026-11-30_dcn_to_esm.md` (create `docs/discovery/` if missing; add
`_2` if the name is taken). Contents: goal, files read with full paths, findings 1-9, the recommended architecture,
risks, open questions for Alfonso. Commit only the report:
`docs(discovery): dcn_to_esm on the drone (P-2026-11-30-1215)`.

## Hard stop

After the report commit, stop. The final message gives the report path, the recommended architecture of point 1 in
three lines, the slice plan headline and the open questions. Phase 2 is a separate prompt from the project chat.

## Closing

Entry in `docs/log-inbox/dcn.md` in the format of `CLAUDE.md` §21.2, committed with the report or right after it,
by name. Do not merge, do not push.
