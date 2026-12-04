# Discovery: the trace oracle for `dcn_to_esm` (slice f)

- Prompt-ID: P-2026-12-01-0710 (chat C-2026-12-01-0710), prompt `docs/prompts/claude_2026-12-01_0710_prompt_discovery_dcn_trace_oracle.md`
- Session: 14022fc7-05d1-43a7-a5c7-701b7bea8454, continued after a context ceiling (verified handoff, same task)
- Tree: `/Users/alfonso/jjodel-w-dcnoracle`, branch `dcn-oracle-disc`, HEAD `c865dbe59` (every measurement below ran on this HEAD)
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- Lane: discovery, read-only. Measurements ran in untracked throwaway files (`frontend/scripts/probe/_tmp_oracle.ts`,
  `_tmp_oracle_helpers.ts`, `_tmp_oracle_app.ts`), deleted before this commit; logs in `.agent-logs/oracle-*.log` and
  `~/.jjodel-lanes/P-2026-12-01-0710/probe-_tmp_oracle_app.log`.

This report is a set of hypotheses with evidence, not a reference. Whoever uses it rereads the real files.

## Goal

Replace the two weak checks of `frontend/scripts/probe/dcn-to-esm-probe.ts` (the structural conformance written in the
probe, about line 182, and the single Tick after Reset, about lines 385-404) with an oracle that runs the DCN nucleus and
the generated ESM side by side and compares, step by step, enabledness, outcomes, classifications and slot values, with
reportable evidence (counts, seeds, divergences with step and cause) for the paper's claim R-DCN-47/R-DCN-52.

## Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The oracle needs the JjTL trace model to relate the two models. | **Falsified** (measured): the generated model's own slots give every correspondence; the TraceModel cannot (names only, not unique, circular). |
| H2 | Scenario replay is broken at step 1 and must be fixed first. | **Falsified** (measured): already fixed on the trunk; a 60-step DCN recording replays `passed`. The oracle does not need replay anyway. |
| H3 | In Interleave mode the generated ESM is step-for-step bisimilar to the DCN nucleus on the ranged drone. | **Partly**. Falsified as the drone stands in the app: every sensor operation halts the DCN run with an action defect, the ESM fires (measured, real defect, F2b). Holds on 51,467 lockstep steps and on an exhaustive BFS of the sensor-free component once the enum literal is bound (measured). |
| H4 | `validateConformance` needs the store / L proxies. | **Falsified** (measured): it is duck-typed; a 25-line shim over the lookup runs it headlessly. |
| H5 | An exhaustive bounded check is affordable on the drone. | **Holds with a reduction** (measured + read): 142,974 states / 428,872 edges in 84 s for the sensor-free product; the sensor statuses are write-only (static check), 16 reachable combinations. |
| H6 | The crossing can feed the oracle today. | **Falsified** (measured): the planner reports 19 defects (16 `redefinition`, 3 `two-machines`); 100/100 walks diverge at step 1. |

## Files read (full paths)

- `/Users/alfonso/jjodel-w-dcnoracle/frontend/scripts/probe/dcn-to-esm-probe.ts` (helpers 52-174, 220-241, checks ~182, ~385-404)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/scripts/probe/dcn-drone-run.ts`
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/scripts/probe/dcn-drone-ranged-fixture.ts`
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/scripts/probe/dcn-drone-fixture.ts` (261-288, 940-965)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/scripts/probe/dcn-crossing-fixture.ts` (header 1-30)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/scripts/probe/dcn-crossing-probe.ts` (header 1-30)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/scripts/probe/dcn-snapshot.ts` (header 1-40)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/scripts/probe/generated-esm-fixture.ts` (14, 69, 122-128)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/scripts/probe/bpmn-lanes-fixture.ts` (201-207, `ev`)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/scripts/lane-run.mjs` (145, 1965-2024)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/scripts/tsconfig.json`
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/components/editor-v2/sim/simBridge.ts` (744-819, 856-913)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/components/editor-v2/sim/simScenarios.ts` (80-90)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/components/editor-v2/sim/SimulationPanel.tsx` (295-302, 623-656)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/model/simulation/dcn/dcnStep.ts` (109-122, 216-245, 378-394, 432-441)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/model/simulation/dcn/dcnHandles.ts` (53-100, 146-161, 199-288)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/model/simulation/dcn/dcnCompile.ts` (60-124)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/model/simulation/guardContext.ts` (124-162)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/model/simulation/netStep.ts` (276-279, 346-347)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/model/dcn/dcnToEsm.ts` (75-89)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/model/dcn/__tests__/dcnToEsm.test.ts` (imports 14-28)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/jjtl/executor/traceModel.ts` (1-36)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/jjscript/executor/commands/eval.ts` (88-337, 557-570)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/jjel/transform/substitute.ts` (190-224)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/jjel/index.ts`
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/model/conformance/ConformanceValidator.ts` (1-131, 533-561)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/model/conformance/useConformance.ts` (1-6)
- `/Users/alfonso/jjodel-w-dcnoracle/frontend/src/model/conformance/__tests__/ConformanceValidator.test.ts` (1-40)
- `/Users/alfonso/jjodel-w-dcnoracle/docs/decisions.md` (R-DCN-60..62, 8315-8323)
- `/Users/alfonso/jjodel-w-dcnoracle/docs/log-inbox/dcn.md` (1408-1414, the scripts/probe ticket)
- `/Users/alfonso/jjodel-w-dcnoracle/docs/discovery/discovery_2026-11-29_dcn_scenario_replay.md`, `discovery_2026-11-30_dcn_to_esm.md` (:199)

R-DCN-63..65 and R-OL-9..12 (lane P-2026-12-01-0650) are not on this branch (search of `docs/decisions.md` for
`R-DCN-6[0-5]`: hits 60, 61, 62 only); nothing here depends on them.

## Setup measured (E1)

Ranged drone (`loadRangedDrone`, export `~/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel`, lz-compressed), plan from
the e4 cache `~/.jjodel-lanes/agent-logs-archive/dcnesm4/e4plan.json` (10,711 bytes) in 1 ms; **live plan 8,848 ms**
(MODE=plan, this HEAD; the prompt's ~81 s and the e4 log's 18 s are both higher); JJTL run 22-138 ms; materialization
into a GeneratedESM scene 10-19 ms. Generated: 6 machines (`dji_Mode` 6 states, `wau1_Alert` 4, four sensor machines of 1
state with `viewpoint` null), 12 variables, 12 events. DCN alphabet 12 (`dcn-tick` + 11 invocations), no entry with
arguments. At Reset, classifications and all 12 slots are equal on both sides (Mode Charging, Alert Safe, battery 80, …).

## Findings

### 1. Scenarios that exist (read)

- `frontend/scripts/probe/dcn-drone-run.ts` is a Playwright probe of the panel (header: «Reset with a fixed seed, then:
  1-reset … 2-ready … 3-takeoff … 4-flying»; later rampUp until `speedLimit` hits, Play, Step back). Its steps are UI
  presses with DOM assertions; it cannot drive the ESM.
- `simScenarios.ts`: `ScenarioStep {event, selector, kind, inputs}`, `recordScenario` / `checkScenarioStep` /
  `replayScenario`, bound to the store (`getSimRun`, `pressInput`). Selectors are DCN transition ids, so a recorded DCN
  scenario maps to ESM through `Transition.dcnEntry` (finding 5), but `replayScenario` drives one model only.
- `dcn-crossing-probe.ts` (header): a Normal run, the ψ2 hit (`ns.switch, 6 ew.arrive, 20 ticks`), ψ3 runs, and a scenario
  round trip saved in the project during the probe; no scenario is stored in the exports.
- `dcn-to-esm-probe.ts`: one Tick after Reset on both nuclei.
- No fixture stores a scenario that drives both nuclei. Verdict: the oracle generates its own scenarios (seeded walks,
  BFS) and can accept a recorded DCN scenario as a third source, mapped through `dcnEntry`.

### 2. The replay stop at step 1 (measured)

Already fixed: fix A of `docs/discovery/discovery_2026-11-29_dcn_scenario_replay.md` landed in `b5a71b0d7`
(P-2026-11-29-0920). `simScenarios.ts:86-87`: «// The press's own candidates: a DCN run offers its folded invocation,
not the raw redefinitions (R-DCN-22).» / «const offered = runCandidates(run, …».
Measured (MODE=replay, ENUMFIX): 60 random presses through `pressInput` recorded (`kinds: ["fired"]`), replayed from
Reset: `{"kind":"passed","steps":60}`. An earlier run diverged at step 3 because the replay's Reset used a different
context builder from the recording: a harness mismatch, not a product bug. The oracle does not need replay: it drives
`run.nucleus.step` and `runCandidates` directly, from any configuration (needed for BFS).

### 3. Classification, DCN side (read + measured)

- `nucleus.classify(state)` → `DcnClassification {classes: instance → viewpoint → active[], halt}`
  (`dcnStep.ts:122`; `:244` «return { classes, halt: unclassified ?? ambiguous };»).
- Slots: `state.attrs.get(objectId).get(feature)`.
- Candidates: `runCandidates(run, cfg, guards)` (`simBridge.ts:910-913`) dispatches to `d.nucleus.candidates`, which folds
  redefinitions (R-DCN-22).
- Halting: after a fired step the nucleus classifies the new σ and, on a halt, returns the old σ (`dcnStep.ts:435-440`
  «const halt = classifyState(m, snapshot, out.next.state).halt; … next: { state: cfg.state, event: null }»).
- Step: `run.nucleus.step(cfg, selector, guards, actions, derived)`. Run built by `startDcnRun` (`simBridge.ts:856-904`),
  alphabet `dcn-tick` + static invocations not redefined.

### 4. Classification, ESM side (read + measured)

`startRun` Petri/state-machine path (`simBridge.ts:744-819`). Active state per machine = the marked State among the
machine's `states` (one marked per machine measured on every step of E3). Variables: `state.attrs.get(modelId)
.get('<object>_<feature>')` (modelGlobals, R-SIM-148). Halting: a post-marking on a Halting place halts and keeps σ
(`netStep.ts:347` «if (n !== 0 && net.halting.has(place)) return halted({ kind: 'halting', place });») — the same
keep-σ semantics as the DCN side. Enabled events/candidates: the same `runCandidates` over `run.alphabet`.

### 5. The trace as the bridge (measured)

- 64 links (Package→EsmModel 1, mkMachine 6, mkInitial 6, mkState 6, mkHalting 2, mkTransition 19, mkEvent 12,
  mkVariable 12). `traceModel.ts:10` «References use element NAMES (not IDs — Jjodel IDs are unreliable)».
- Target refs are not identifying: 8 distinct of 64 (`elementName` is the class name, «Transition», «State», …); source
  refs 14 distinct; the 11 Operation objects have 5 distinct names (injectFailure/reset on 4 sensors).
- `traceModel.ts:11` «Fully serializable to JSON (no circular refs, no functions)» is false at runtime: binding
  `targetValue`s hold live target objects, and `JSON.stringify` of the TraceModel throws «Converting circular
  structure» (measured).
- Live target objects carry `__sourceId`, `__createdBy`, `__nested`, `__placed`; materialization writes slots only, so
  neither `__sourceId` nor the TraceModel survive into the GeneratedESM lookup (measured: no `__sourceId` in it).
- What the generated slots give, without trace or planner (measured, `bridge()` of the prototype): State → (object,
  viewpoint, `classes`, Halting `reason`) through `Machine.object/viewpoint/states`; Variable → (object, feature) through
  `Variable.object/feature`; Transition → DCN entry id + event through `Transition.dcnEntry/event`; DCN input → ESM event
  through any transition's `dcnEntry`. Missing: the object **id** (only its name; resolved by name in the DCN model,
  unique for objects on both models measured), the redefinition link (none on the drone), the operation of an Event
  (only via a transition's `dcnEntry`). None of these is needed by the oracle.

### 6. Step correspondence (measured on a prototype)

Definition used by the prototype, and proposed for the module:

- Product state (σ_D, σ_E), both from Reset with the same seed (the oracle draws its own choices; the runs' RNG is not
  used).
- DCN steps at σ_D: ⋃ over `run.alphabet` of `runCandidates(...).candidates`, as (input, entry id). ESM steps at σ_E: the
  same, each keyed by its transition's `dcnEntry`.
- **Enabledness (the bisimulation condition)**: the sorted entry-id lists must be equal, and every DCN candidate must
  have exactly one ESM image. This covers both directions.
- A walk picks a DCN step with a seeded RNG (mulberry32, seed recorded) and takes its unique image; BFS takes every pair.
- After each pair: outcome kind equal; on halt, the reasons mapped (`unclassified`/`ambiguous` ↔ the Halting state's
  reason + object + viewpoint; `domain` by variable name; the DCN halt element is the object, the ESM's the model); on
  fire, classification per (object, viewpoint) equal (`_`-joined sorted classes vs the marked state's `classes`) and the
  12 slots equal.
- A divergence is `{seed, step, entry, kind: enabled | image | kind | halt | class | slot, dcn, esm}`; the walk stops at
  the first one.

Measured:
- **Without the enum binding**: 50/50 walks diverge at the first sensor operation: DCN halts `action-defect` «'self.status
  := SensorStatus.Fault': 'Fault' does not exist», ESM fires (`"Fault"`, R-DCN-60). See 6b.
- **With a harness-only binding of `SensorStatus` to `{OK, Fault, Calibrating}` (ENUMFIX)**: 200 walks (seeds
  1000..1199) × ≤500 steps: 51,467 steps, **0 divergences**, 198 halts (unclassified on dji 110; domain `dji_power` 64,
  `dji_distance` 23, `dji_speed` 1), 0 deadlocks, 12.1 s; 13 distinct entries taken.
- Positive controls (mutations of the materialized ESM): effect `+ 1` → `+ 2` on the charge monitor: 50/50 diverge,
  first «slot dji_battery: 81 vs 82» at the first charge step; guard `< 100` → `< 90`: 50/50 diverge, «enabled: dcn
  [...] esm [...]» at steps 75, 91, ….

#### 6b. The enum literal on the app path: a real DCN defect (measured)

Browser probe on the app (own Vite on port 3171), the drone export imported, then in the page:
`startRun(lookup, m.id, mm.id, pid, buildEvalContext, 4242)`, the exact call of `SimulationPanel.tsx:652`.
- `buildEvalContext` binds `SensorStatus` (it is an M1 object of the UML model, as are `OK`, `Fault`, `Calibrating`; the
  `enumerations` list holds only the metamodel's `VisibilityKind`, `AggregationKind`) — measured: top-level keys include
  `SensorStatus, OK, Fault, Calibrating`.
- At Reset 9 steps are enabled (`dcn-tick` + 8 sensor operations). Stepping each: tick fires; **all 8 sensor operations
  halt**: `{"kind":"action-defect", …, "detail":"'self.status := SensorStatus.Fault': 'Fault' does not exist"}` (and
  `'OK' does not exist` for `reset`).
- Cause (read): the DCN context is `snapshot.base.child({...named, self, event, model})` (`dcnHandles.ts:267`) over the
  frozen `buildEvalContext` record (`guardContext.ts:133-153`); the `SensorStatus` handle is an instance handle whose
  properties are its slots, not its literals, so `.Fault` is absent. `eval.ts:296-298` binds enumerations only as the
  `enumerations` list of the metamodel. The drone fixture only checked that the form parses (`dcn-drone-fixture.ts:957`
  «'enum literal by name': 'self.status := SensorStatus.Fault'»; `discovery_2026-11-30_dcn_to_esm.md:199`).
- The oracle found it: **as the drone stands, DCN and the generated ESM are not bisimilar**, because the DCN side
  cannot execute its own sensor operations. Minimal fixes: (a) model: write the bodies as string literals
  (`self.status := 'Fault'`), consistent with the slots' initial `'OK'` strings and R-DCN-60 — fixture + regenerated
  export, no core; (b) core: resolve `E.L` for a UML-level Enumeration instance in the DCN binding (`bindDcn`, or the
  snapshot) — a core change (rule 5, Alfonso).

### 7. `validateConformance` outside the store (read + measured)

`ConformanceValidator.ts:1-7` import L types with `import type` only; `:43-45` «Pure function … Read-only». The vitest
already feeds it plain objects (`ConformanceValidator.test.ts:8-13` «plain duck-typed objects cast `as any` suffice — no
real proxies»). `useConformance.ts:3` imports the joiner, but only the hook does. Measured: a shim of the GeneratedESM
lookup (classes with `allAttributes`/`allReferences`/`extendsChain`, objects with `instanceof` and feature shims holding
`values`, `value`, `__raw.values`, references resolved to object shims) → `status: "conformant"`, 0 violations, 3 ms,
64 objects, 9 classes. Control: `extendsChain` left empty → 20 `reference_target_type_mismatch` (CHECK 8 reads it at
`:560-561`); `nextState` of `t1` retargeted to the Event `tick` → 1 `reference_target_type_mismatch`. (A first control,
dropping a `nextState`, stayed conformant: `nextState` is `[0..1]`, `generated-esm-fixture.ts:14`; control invalid, not a
miss.) Smallest adapter: the shim, about 25 lines, in the probe or the oracle module; **no core change**.

### 8. Beyond fixed scenarios (measured + read)

BFS over the product keyed on σ_D, every candidate pair compared (ENUMFIX):
- full drone, cap 300 s: 131,625 states, 1,130,789 edges, 8,315 halting edges, depth 39, frontier 26,777, cut by time, 0
  divergences (~3.8k edges/s).
- sensor-free (the 8 sensor self-loops excluded): **exhausted**, 142,974 states, 428,872 edges, 40,499 halting edges,
  depth 137, 84 s, 0 divergences.
- Static check of the reduction (MODE=reads): `readsOf` plus a scan of every member/identifier name over the 7 DCN
  invariants, the 19 generated guards and the 3 coherence constraints (text): **0 reads of `status`** or of the literals;
  the places read are `distance`, `speed`, `battery`, `ownedSensors` and `model.[dji_distance|dji_speed|dji_battery]`.
  Positive control on the same scan: 15 expressions mention `battery`. Every DCN entry's precondition is `null` on the
  drone (13 entries), so there are no `pre` texts to scan.
- So the sensor statuses are write-only and commute with every other step. Only `injectFailure` (→ Fault) and `reset`
  (→ OK) write them, so **16** status vectors are reachable (2⁴), not 81 (3⁴, `Calibrating` is never written). The
  exhaustive sensor-free BFS covers the full product up to those 16 combinations; a full run would be about 2.29 M states
  and ~25 M edges, about 80 min at the measured 5.1k edges/s, with a memory risk from string keys (inferred).
- Recommendation for the paper: exhaustive BFS of the reduced product with the static reduction argument (stated and
  checked mechanically by the oracle each run), plus seeded random walks (200 × 500 steps, seeds listed) as the
  scalable measure, plus the mutation kill matrix as the oracle's own validation.

### 9. Models for the evaluation (measured + read)

- Ranged drone: usable today, with the enum literal fixed (6b). No redefinitions; Alert has no transitions, sensor
  values are never written (Alert is constant along every run: a weak spot for the evidence).
- Crossing (`dcn-crossing-objects.jjodel`): ranges declared (`timer [0..10]`, `queue [0..9]`, fixture header), string
  colours (`color := 'G'`), redefinitions (Green/Yellow redefine `switch`, `arrive`). Measured: live plan 11 ms; 9 vars,
  7 machines, but the ESM alphabet has only `breakDown`, `repair` ×2 and `tick`; the plan carries **19 defects**: 16
  `redefinition` («a redefinition is not planned yet») and 3 `two-machines` (`x1.toggleNight` moves x1, ns_Mode, ew_Mode;
  `ns.drive`, `ew.drive` move Aspect and Demand, R-DCN-50). Oracle: 100/100 walks diverge at step 1 (5 DCN steps with
  no image). The crossing feeds the oracle only after the planner covers redefinitions and multi-machine steps; the
  oracle should refuse to claim bisimilarity when `plan.defects` is non-empty and report the defects instead.
- Other DCN material: `~/jjodel-demo-exports/dcn/` holds only the drone and the crossing (listed); none in the repo.
- For a TOSEM-size corpus (inferred): tens of models in the covered fragment (ranged, object diagram, no redefinition
  or with the planner extended), varying viewpoints per class, objects, and coupling through navigation; most plausibly a
  parametric generator of DCN models plus a handful of hand-written ones from the dynamic-classification literature. No
  existing Jjodel material converts directly; DemoESM/DemoPetri are not DCN.

### 10. Where the oracle lives and cost (read + measured)

- `frontend/scripts/tsconfig.json` includes `smoke/**/*.ts` and `gates/**/*.ts` only: the ticket «no tsconfig covers
  `scripts/probe/`» holds (read). `src/model/dcn/__tests__/` is under the main typecheck and the vitest include.
- Recommended: a pure module `frontend/src/model/dcn/dcnOracle.ts` (takes two started runs and the generated lookup;
  builds the bridge; exposes `lockstep`, `walks`, `bfs`, a JSON report), a vitest on a small synthetic DCN/ESM pair in
  the style of `dcnToEsm.test.ts` (hand-built `DcnReadView`), and a probe `scripts/probe/dcn-oracle-probe.ts` for the
  drone that writes the paper's JSON. e5 (classification-sequence preview) can reuse `lockstep`/`dcnView`.
- Cost: planner 8.8 s live on the drone; the plan is plain JSON (10.7 KB): cache it keyed on the run signature, so
  scenarios never pay it. Per walk ~60 ms; BFS 84 s.

### 11. Blast radius and risks (read)

Files an implementation touches: new `src/model/dcn/dcnOracle.ts` and its test, new `scripts/probe/dcn-oracle-probe.ts`,
`scripts/probe/dcn-to-esm-probe.ts` (its two checks replaced), optionally `scripts/tsconfig.json` (probe coverage). No
critical-zone file (`useJjomSync.ts`, `portDistribution.ts`, `netStep.ts` untouched); no exported interface changed.
Core only if Alfonso picks fix (b) of 6b (`dcnHandles.ts` or `guardContext.ts`). Risks: the probes' `recordOf` context
differs from the app's `buildEvalContext` (it hid 6b for a whole slice) — the oracle must run with a builder equivalent
to the app's or say it does not; stale plan cache; object resolution by name (unique today, not guaranteed); BFS memory.

### 12. Slice plan

| Slice | Files | Tests / gate | Evidence for the paper |
|---|---|---|---|
| f0 | enum literal fix: (a) `dcn-drone-fixture.ts` bodies + regenerated exports, or (b) core binding | drone probe: 8 sensor ops fire in the app (browser), typecheck, build | the defect found by the oracle, before/after |
| f1 | `dcnOracle.ts` + vitest + `dcn-oracle-probe.ts`; `dcn-to-esm-probe.ts` uses it and the conformance shim | vitest, typecheck, probe JSON | walks: steps, seeds, halts by kind, 0 divergences |
| f2 | mutation bench in the probe (effect, guard, Halting state removed, event rewired, classes renamed) | kill matrix all killed | the oracle's sensitivity |
| f3 | exhaustive BFS with the reduction checked mechanically each run | probe JSON | states, edges, depth, seconds |
| f4 | crossing, after the planner covers redefinitions / R-DCN-50 | probe | second model; redefinition folding exercised |
| f5 | e5 preview reuses `lockstep` | — | — |
| side | `scripts/tsconfig.json` includes `probe/**/*.ts` | `typecheck:scripts` | — |

## Recommended oracle design

1. Two runs from the same Reset: DCN via `startRun` on the source model, ESM via `startRun` on the materialized
   GeneratedESM, both with the app's context builder (or an equivalent, declared).
2. A bridge read only off the generated model's slots (`Machine.object/viewpoint/states`, `State.classes/reason`,
   `Variable.object/feature`, `Transition.dcnEntry/event`); no TraceModel, no planner at check time.
3. Per product state: enabled DCN entries = enabled ESM `dcnEntry`s with a unique image; take one (walk, seeded) or all
   (BFS); compare kind, mapped halt reason, classifications per (object, viewpoint), all variables.
4. Refuse to certify when `plan.defects` is non-empty; report them.
5. Output a JSON report: model, plan signature, seeds, steps, halts by kind, divergences `{seed, step, entry, kind, dcn,
   esm}`, BFS numbers, the reduction check, the mutation matrix.

## Decisions taken (unattended)

- Drive both nuclei directly (`nucleus.step`, `runCandidates`), not through the store.
- Read the correspondence off the generated model's slots, not the TraceModel.
- Use the e4 plan cache for the drone measurements (planner unchanged since `5c4ad702b`, before the cache).
- Measure past the enum defect with a harness-only binding (ENUMFIX), reported as such everywhere it was used.
- Measure 6b in the real app (browser probe, own Vite) rather than infer it.

## Decisions awaiting Alfonso

1. Enum literal in DCN actions (6b): fix the model (string literals, as R-DCN-60) or the core binding (`E.L` on UML-level Enumeration instances)?
2. Oracle home: `src/model/dcn/dcnOracle.ts` + vitest + drone probe, as in finding 10?
3. Exhaustiveness claim: the reduced product with the mechanical write-only check, or also a full ~2.3 M-state run as an artifact?
4. Persist an object id (or `__sourceId`) into the generated model, or keep name resolution?
5. Crossing in the evaluation: schedule the planner extension (redefinitions, R-DCN-50 multi-machine steps) before f4?
6. Open the side slice that adds `scripts/probe/` to `typecheck:scripts`?
7. Commit a drone fixture into the repo so the paper's artifact does not depend on `~/jjodel-demo-exports`?
