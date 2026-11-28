# Prompt: discovery, generating an extended state machine from a DCN object diagram with JjTL

Prompt-ID: P-2026-11-28-1545
Chat: C-2026-11-28-1305
Request: https://claude.ai/code/session_01DQt9R3MjKAEbFjm8saBcP6 (Alfonso, 2026-11-28 13:05: for every DCN model with an object diagram, generate with a JjTL transformation an extended state machine with the same behaviour; 15:39: «decidi tu» on the three decisions below)
Lane: full (discovery, read-only)
Depends: none
Front: dcn
Status: eseguito 2026-11-28 · discovery · 8bf3aab0d (the HEAD measured; the report commit is its child) · log entry in docs/log-inbox/dcn.md

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`. Before anything else run `pwd` and
`git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md` and the last entries of
`docs/claude-code-log.md` first.

No subagents, no background tasks. One probe or test run per tool call.

## Context

The goal is a JjTL transformation `dcn_to_esm` that takes a DCN model (front `dcn`, spec
`docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md`, decisions R-DCN) with an object diagram and
produces an extended state machine whose behaviour is step-for-step bisimilar to the DCN nucleus in
Interleave mode. The construction decided in the project chat:

- one machine per pair (object, viewpoint); its states are the dynamic classes of the viewpoint, plus an
  explicit `unclassified` state; the initial state is computed from the invariants on the object diagram's
  values;
- the slots of the object become machine variables with finite domains;
- each operation or monitor of a dynamic class D becomes, for each class D' of the same viewpoint, a
  transition D to D' guarded by `pre and inv_D'[body]`: the target invariant with the action's parallel
  assignment substituted in (weakest precondition), so the guard is evaluated on the pre-state;
- a DCN step can move several machines at once (overlapping viewpoint `Mode`, `drain` writing battery and
  distance read by all four invariants); the chosen encoding is local transitions synchronised on a shared
  label, firing together in one parallel assignment.

Three decisions taken in the chat (Alfonso: «decidi tu»), recorded here so the report can test them:

1. Attributes of type `Expression` (and `Action`) become first-class values in JjTL: when a rule copies one,
   it is translated along the map that the trace of the execution induces, from source model elements to
   terms over the target model, with a static check of totality and type compatibility.
2. An explicit operator moves a post-state condition across an action into a pre-state guard.
3. The simulator nucleus learns label synchronisation; slots read by an invariant must declare a range.

This lane measures what exists and what each decision would cost. It changes nothing.

## COSA

A read-only discovery on four areas (JjTL, JjEL, the extended state machine target, the DCN and Petri
nuclei) plus a static measurement on the drone fixture, ending in a slice plan.

## DOVE

Read, do not modify:

- JjTL: `frontend/src/jjtl/` whole (`SPEC.md` §4, §5 and §7 in particular, the executor, the trace builder,
  implicit trace resolution, `astBridge`, helper and builtin registration) and
  `docs/jjtl/JJTL-DEVELOPMENT-PLAN.md`.
- JjEL: the parser, AST types, evaluator and any printer (AST to text); find them with a global search from
  the imports used by `frontend/src/jjtl/` and by `frontend/src/model/simulation/`. The concern
  `docs/spec/concern_languages.md`, section «Dynamic classification in JjEL».
- Types `Expression` and `Action` of the core (R-SIM-17, R-SIM-38..45 in `docs/decisions.md`) and every
  place that parses or validates them.
- Simulator: `frontend/src/model/simulation/` (the Petri nucleus, `simNucleus.ts`, the compiled net, guards
  and actions, state attribute declarations R-SIM-19, domains, fork and join compilation R-SIM-22 and
  R-SIM-31) and `frontend/src/model/simulation/dcn/` (`dcnCompile.ts`, `dcnStep.ts`, `dcnHandles.ts` and
  tests).
- Extended state machine target: the demo export `~/jjodel-demo-exports/scene_3_DemoESM.json` and any
  fixture or test that builds an extended state machine metamodel with a simulation STC.
- Drone fixture: `frontend/scripts/probe/dcn-drone-fixture.ts`, `dcn-drone-run.ts`, and the export
  `~/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel`.
- Decision rows R-DCN, R-SIM, R-OL and R-OI in `docs/decisions.md`; the object layer spec
  `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` §9.4 (DCN as a renaming of OL-Core).

Write only the discovery report and the log entry (see Closing). A throwaway script for question 6 may be
written under `/tmp` and run once; it is not committed.

## COME

Answer the following, each with file and line references.

1. **JjTL trace.** The structure of the trace model as implemented (not only as specified): what a link
   records, when it is created, how implicit resolution (`SPEC.md` §5.3) finds a target for a source
   element, and what happens on zero or several candidates. Is the trace available to the binding being
   evaluated, or only after pass 1?
2. **Expression-typed attributes in JjTL today.** What happens when a binding assigns a source attribute
   of type `Expression` or `Action`: is it copied as a string, parsed, rejected? Does JjTL know the core
   types at all? Where would decision 1 hook in: the binding executor, write-back (§9.2), or a post-pass
   over the trace?
3. **JjEL AST.** Entry points to parse an `Expression` and an `Action` to an AST; the node types for `self`,
   feature access `self.x`, navigation `self.a.b`, state access `.[x]`, `self.in(V::D)`, literals and
   operators; whether a printer exists that turns an AST back into text that parses to the same AST. Is
   there already a substitution or rename utility anywhere (for example in the DCN compiler, the object
   layer front end C, `bvToSmv.ts`, the code generator)? Where is the read/write analysis used by rule W6
   (R-DCN-23) computed, and can it be called on a single expression?
4. **Target metamodel.** Describe the extended state machine of DemoESM: metaclasses, how states,
   transitions, events, guards (`Expression`), actions (`Action`) and state variables are represented, and
   how a variable's finite domain (boolean, enum, range; R-SIM-19) is declared. Can it host the generated
   machine as is (one machine per object and viewpoint, an `unclassified` state, transitions without
   events fired by a label)? List what is missing.
5. **Nuclei.** In the Petri nucleus, can several local transitions that share a label be compiled into one
   transition of the compiled net (union of presets and postsets, conjunction of guards, union of actions
   checked for double assignment), the way fork and join already merge arcs (R-SIM-22)? If yes, decision 3
   needs no change to the step, only to compilation: say so plainly. If not, say what in the step would
   change and whether that is critical zone. In the DCN nucleus, list the step labels it produces (static
   invocation, redefinitions, monitor contributions on `dcn-tick`, Interleave and Sync), so that the
   generated machine can use the same labels and the oracle can compare traces.
6. **Drone measurement.** For the drone fixture, computed statically from its records (throwaway script):
   for every operation and monitor, the viewpoints whose invariants read a property it writes; the number
   of generated transitions under the label-local encoding and under a product encoding (fork and join over
   all combinations); and the slots read by an invariant that declare no range today (expected: distance,
   speed, power, vmax). Give the numbers in a table.
7. **Oracle.** What exists to compare two runs step by step (scenarios, traces, `dcn-drone-run.ts`, the
   object layer `oracle:smv`), and what is missing to compare a DCN run with a run of the generated machine.
8. **Hard cases.** For each, say how the current code would behave and what the transformation must do:
   navigation through links (`self.station.wind` style, Alert reading the sensors through singleton names
   or links), `self.in(V::D)` inside an invariant, an Integer slot without a range, a dormant slot read by
   an invariant, an overlapping viewpoint where two classes hold at once, `unclassified` and `ambiguous`
   outcomes of the nucleus.
9. **Slice plan.** Propose slices in order, each with files, tests, whether it is critical zone, and its
   gate. Expected shape, to confirm or correct: (a) JjEL substitution and printer as a pure module;
   (b) `Expression` propagation along the trace in JjTL with the static checks; (c) the weakest-precondition
   operator; (d) label synchronisation in the compiler of the Petri nucleus; (e) `dcn_to_esm` itself on the
   drone; (f) the trace oracle DCN versus generated machine.
10. **Decisions awaiting Alfonso.** Anything the report finds that contradicts the three decisions above or
    an existing R- row, and any choice that only he can make.

Do not propose renames or refactorings beyond what question 9 needs. Do not touch code, tests, fixtures,
`docs/decisions.md` or any spec.

## Hard stop

This is Phase 1 only. After the report is written and committed, stop. Phase 2 will be a new prompt after
the project chat has read the report.

## Closing

1. Save the report as `docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md`, in English. Minimum
   contents: objective, files read with full paths, answers to questions 1 to 10, risks, open questions,
   «Decisions taken (unattended)» and «Decisions awaiting Alfonso». Tables where the content is tabular
   (questions 4, 6 and 9).
2. Add the entry to `docs/claude-code-log.md` in the format of `CLAUDE.md` §21.2 (type `docs`, outcome,
   files touched: the report only).
3. Flip `Status:` of this prompt file to `eseguito <date> · discovery · <sha>`.
4. One commit with the three files, added by name, never `git add .`:
   `docs(dcn): discovery for the DCN to ESM transformation (P-2026-11-28-1545)`.
   Do not push.
5. End your last message with `Outcome: hard-stop`.
