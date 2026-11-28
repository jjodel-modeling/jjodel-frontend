# Memo: evaluation requests for the conference paper on semantic type classes

- **Date**: 2026-11-27
- **From**: chat C-2026-11-27-1925 (Jjodel Development), https://claude.ai/code/session_01DQt9R4EocpAW69zEwue5e7
- **To**: the chat that owns the simulator front (R-SIM series)
- **Branch**: `alfonso-frontend-jjtl`, reference commit `8dbba62ff`
- **Nature**: request for measurements. It ratifies nothing and amends no R-SIM row. This chat issues no
  prompt, GO or ACK for the simulator: the lanes below are the owner's to write and launch.

## Context

Alfonso decided on 2026-11-27 to prepare a conference version (14 pages) of the paper on semantic type
classes, distilled from the journal draft in `~/jjodel-research/sosym-stc`. The plan is outside this
repository, in `~/jjodel-research/stc-papers/stc-ecmfa/PLAN.md`. Dates: abstract on 4 December 2026,
go or no-go on 8 December, submission on 11 December.

The paper claims the mechanism (role catalog, external binding, graded verdicts, profiles) and the
simulation STC with its system profiles. It does not claim agreement between simulator and nuXmv, and it
does not use the object layer.

The draft has an evaluation protocol and no measurement. Three measurements can only come from this
repository, plus one short list. **Needed on the trunk by Monday 7 December 2026.**

## Request 1: reference scenarios per system profile

For each of the eight system profiles (`petri`, `flowchart`, `stateMachine`, `extendedStateMachine`,
`dfa`, `nfa`, `moore`, `mealy`):

- one reference model taken from a textbook or a published paper, with the source recorded;
- scripted scenarios (inputs, then expected trace, outputs, acceptance or final configuration) replayed
  on the pure core under the test runner, without a browser.

Rules that make the result usable as evidence:

- Expected outcomes come from the source and are written before the first run. A scenario whose
  expectation was changed after a failure is reported as changed, with the reason.
- The four demo fixtures in `frontend/scripts/probe/fixtures/` (`scene_1_DemoPEST`, `scene_2_DemoPetri`,
  `scene_3_DemoESM`, `scene_4_DemoFlowB`) can be reused only where the model has a citable origin; a
  model written for the demonstration is not a reference model.
- Report also what was tried and could not be expressed, with the missing ingredient (time, non-local
  joins, colours, dynamic structure). A negative result is a result here.

Deliverable: a table with profile, model, source, number of scenarios, number of steps, pass or fail, in
the discovery report named below.

The `dynamicClassification` profile is outside the paper. Say only whether its nucleus is reachable from
`startRun` at the commit measured.

## Request 2: the three profile constraints

Measured at `8dbba62ff`: `ProfileConstraint` (`noEpsilon`, `deterministic`, `singleToken`) is declared in
`frontend/src/model/simulation/simProfiles.ts` (line 21) and attached to six system profiles (lines 188
to 208); `profileCodec.ts` serialises it. No other file under `frontend/src` outside `__tests__` mentions
any of the three; the only reader of `profile.constraints` is `simRolesDraft.ts` (line 339), which
copies it into the draft of the roles dialog. The documentation lane of 2026-10-20 reported the same.

The profiles table of the paper lists them as constraints on models. Read from the code, not run: under
the DFA profile a model with two transitions on the same event from one state would start, and the panel
would offer a nondeterministic choice instead of reporting a violation. A reviewer who tries it will see
it.

Asked of the owner:

1. Confirm or correct the measurement.
2. Say which of the two the trunk will show on 7 December: (a) violations reported as problems of the
   model, as R-SIM-49 planned, or (b) constraints declared and not checked. The paper prints whichever
   is true. Recommendation of this chat: (a) only if it is a small lane inside the existing problem
   register; otherwise (b), stated plainly. No engine change is worth rushing for a paper.

## Request 3: figures on what the mechanism factors out

Lines of code, non-blank and non-comment, tests excluded, in two columns:

- catalog-independent: binder, verdict rules, profile machinery, codecs, the roles dialog;
- specific to a catalog or an engine: role and profile data, net compilation and step, evaluators, the
  `dcn` folder.

The owner fixes the partition file by file and writes it in the report. A file that serves both sides is
counted as specific.

Also, as printed facts at the commit measured:

- number of roles, shapes and system profiles. Read at `8dbba62ff`: 48 role ids (28 before the `dcn`
  group), three shapes, nine system profiles. The draft says 28 roles, two shapes, eight profiles.
- test counts of `frontend/src/model/simulation/__tests__`, and mutation scores where a lane already
  measured them, each with its commit. Only figures measured or re-run; none estimated.

## Request 4: where the draft is stale

The draft follows R-SIM-7 to R-SIM-93 as read on 2026-09-28. A list of the later R-SIM rows that change
any of the following, one line each, is enough: the catalog table; the definition of candidate and step;
termination, deadlock and halting; the behaviour on a guard evaluation error; the profiles table;
multi-valued roles. Known candidates: R-SIM-90, R-SIM-144, the row reserved for guard evaluation errors,
the `nucleus` field of the run.

## Not asked

The applicability study (Alfonso binds metamodels imported from Ecore by hand), any text of the paper,
anything about nuXmv or the object layer, any change to ratified behaviour.

## Where the results go

One discovery report, `docs/discovery/discovery_<date>_stc_paper_evaluation.md`, with the four answers
and the commit they were measured at. The paper cites that report and that commit. Nothing in the paper
is written as a result before the report exists.

## Addendum, 2026-11-28: the source for request 1

Alfonso drew up the role catalog following a textbook: M. Kunze and M. Weske, *Behavioural Models: From
Modelling Finite Automata to Analysing Business Processes*, Springer, 2016
(doi:10.1007/978-3-319-44960-9). The reference models of request 1 come from that book, one per system
profile, from the section that introduces the formalism. The pairing below is a suggestion; adjust it where an
example of the book does not fit the profile:

| Profile | Section of the book |
|---|---|
| `dfa`, `nfa` | 3.1 Finite Automata |
| `moore`, `mealy` | 3.2 Automata with Output |
| `stateMachine` | 3.4 State Machines, triggers and guards only |
| `extendedStateMachine` | 3.3 Extended Automata, 3.4 State Machines |
| `petri` | 4.3 Petri Nets |
| `flowchart` | 5.1 Workflow Patterns |

The paper also sets the catalog against the book, section by section. Two additions to the deliverable
follow. For 5.1, try each of the eleven workflow patterns and say which the engine expresses; the draft
claims six (sequence, parallel split, synchronisation, exclusive choice, simple merge, deferred choice),
one in part (cancel case, through `activityFinal`) and four not (multi-choice, structured
synchronisation merge, structured discriminator, multiple instances), read from the index of the book
and not yet run. And report as not expressible, with the missing ingredient, what the book presents and
the catalog lacks: timed automata, time and variable triggers, submachines and composite states,
orthogonal regions and signals, interacting systems, reset arcs, coloured nets.

Alfonso has the book; the chat that wrote this memo had only its table of contents and index.

## Addendum, 2026-11-28 (later): target and dates changed

Alfonso decided not to submit to ECMFA 2027. The paper goes to SoSyM as a paper on the mechanism. The four
requests stand as written, with two changes: the date of 7 December no longer applies (no deadline is
attached now; Alfonso will set one), and the paper will also need the nuXmv translation of the object
layer reachable from the application and tested against the simulator on the same binding. That last
point is a request for the owner of the object-layer front, not for the simulator front; it is recorded
here so that both fronts see it.
