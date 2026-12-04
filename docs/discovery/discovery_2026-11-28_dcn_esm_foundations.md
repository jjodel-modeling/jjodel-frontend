# Discovery — generating an extended state machine from a DCN object diagram with JjTL

- Prompt-ID: P-2026-11-28-1545 (`docs/prompts/claude_2026-11-28_1545_prompt_discovery_dcn_esm.md`), chat C-2026-11-28-1305
- Session: c8d7de79-10c8-459e-8c81-7696392f5456 (continued after a context ceiling, handoff verified)
- Tree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, HEAD `8bf3aab0d` (clean)
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- Phase 1, read-only. This report is a set of hypotheses with evidence, not a reference: whoever uses it re-reads
  the real files.

Tags: **measured** = run in this phase on HEAD `8bf3aab0d` or on the export as it sits on disk today; **read** = from
a file. Reads from the first context window of the session are cited by `file:line` as recorded in the verified
handoff; the quotes below were re-read in the second window where marked «re-read».

## 0. Objective

Measure what exists for a JjTL transformation `dcn_to_esm` (DCN model with an object diagram to an extended state
machine bisimilar step for step to the DCN nucleus in Interleave mode), test the construction and the three
decisions taken in the chat, and propose a slice plan. Nothing in the code, tests, fixtures, `docs/decisions.md` or
the specs is changed.

## Hypotheses under test

| # | Hypothesis (from the prompt) | Verdict |
|---|---|---|
| H1 | One machine per (object, viewpoint), states = dynamic classes + `unclassified` | **Partly falsified**: false for an overlapping viewpoint (Mode); §8.5 |
| H2 | Slots become machine variables with finite domains | **Partly**: 5 invariant-read slots of the drone have no range; JjTL cannot emit variable declarations today; §4, §6 |
| H3 | Transition D to D' guarded by `pre and wp(inv_D')` | **Holds as a construction**; needs substitution + printer that do not exist; §3 |
| H4 | A DCN step can move several machines; sync on a shared label | **Holds in general, not on the drone**: every drone action moves one machine under the class-state encoding; §6 |
| H5 | Decision 3 needs only a compile change in the Petri nucleus | **Holds only for the product encoding**; the label-local encoding needs a step change (or a nucleus wrapper); §5 |
| H6 | Slots read by an invariant without range: distance, speed, power, vmax | **Falsified**: distance, speed (Drone), value, speed, intensity (sensors); power and vmax are read by no invariant; §6 |
| H7 | Expression attributes can travel through JjTL bindings | **Falsified today**: copied verbatim as strings; §2 |

## Files read (full paths)

- `/Users/alfonso/jjodel-release/frontend/src/jjtl/SPEC.md` (§5.1-5.3 at 535-806, §9)
- `/Users/alfonso/jjodel-release/frontend/src/jjtl/executor/traceModel.ts`
- `/Users/alfonso/jjodel-release/frontend/src/jjtl/executor/executor.ts` (windows 334-341, 735-892, 970, 1636-1730,
  1823-1841, 1848-1893, 1952-1957, 3516-3522, 4025, 4147-4319, 4877)
- `/Users/alfonso/jjodel-release/frontend/src/components/project/jjtlSourceValues.ts`
- `/Users/alfonso/jjodel-release/frontend/src/jjel/parser/parser.ts` (1186, 1258), `.../jjel/parser/index.ts`
- `/Users/alfonso/jjodel-release/frontend/src/jjel/types/ast.ts`
- `/Users/alfonso/jjodel-release/frontend/src/model/objectLayer/olPrint.ts`, `olFlatten.ts` (208-264), `olFold.ts`,
  `__tests__/smvOracle.test.ts` (header)
- `/Users/alfonso/jjodel-release/frontend/src/codegen/target/js/printer.ts` (header)
- `/Users/alfonso/jjodel-release/frontend/src/codegen/oracle/oracle.ts` (1-40, 56-68, 154-165, exports),
  `.../codegen/oracle/observe.ts` (exports)
- `/Users/alfonso/jjodel-release/frontend/src/model/dcn/dcnWellFormedness.ts` (1-180)
- `/Users/alfonso/jjodel-release/frontend/src/model/simulation/netCompile.ts` (306-375)
- `/Users/alfonso/jjodel-release/frontend/src/model/simulation/netStep.ts` (77-90, 135-158, 192-220, 274-343)
- `/Users/alfonso/jjodel-release/frontend/src/model/simulation/simProfiles.ts` (191-193)
- `/Users/alfonso/jjodel-release/frontend/src/model/simulation/scenarioCodec.ts` (1-30)
- `/Users/alfonso/jjodel-release/frontend/src/model/simulation/dcn/dcnCompile.ts` (51, 267-338),
  `.../dcn/dcnStep.ts` (78, 196-233, 352-396, exports)
- `/Users/alfonso/jjodel-release/frontend/src/components/editor-v2/sim/simNucleus.ts`
- `/Users/alfonso/jjodel-release/frontend/scripts/probe/dcn-drone-fixture.ts` (245-286, 963, 1227-1253),
  `dcn-drone-run.ts` (1-40), `codegen-oracle.ts` (1-25), `sim-verif-bench.ts` (149-152, 187)
- `/Users/alfonso/jjodel-release/frontend/package.json` (115-120)
- `/Users/alfonso/jjodel-release/docs/decisions.md` (R-DCN-6..14 at 7945-7976, R-DCN-22 at 8000)
- `~/jjodel-demo-exports/scene_3_DemoESM.json`, `~/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel` (decoded, measured)

Not read in this phase (named so the gap is visible): `docs/jjtl/JJTL-DEVELOPMENT-PLAN.md`,
`docs/spec/concern_languages.md` «Dynamic classification in JjEL», `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md`
§9.4, the R-OL and R-OI rows. Nothing below rests on them; Phase 2 should read §9.4 before slice (e).

## 1. JjTL trace

- **read** Data: `jjtl/executor/traceModel.ts:28-109`: `TraceElementRef {modelName, elementName, className}`,
  `TraceLink {rule, sourceElement, targetElements[], bindings: BindingTrace[], invertible}`, `BindingTrace
  {sourceAttribute, targetAttribute, expression?, sourceValue, targetValue, invertible, inverseExpression?, userProvided?}`.
  The builder's `resolve`/`resolveAll` look up by `elementName`, first match (183-223).
- **read** The resolution index is not the TraceModel: `executor.ts:334-341` `TargetEntry {source, target, rule,
  targetClass, environment}` in `context.targetsBySourceName`, keyed by source name and by id
  (`registerTargetsBySourceName` 1823-1841); plus `context.trace: Map<source, target|target[]>` (1952-1957).
- **read** When: two passes, `execute` 735-892. Pass 1 `pass1CreateTargets` 1636-1730 evaluates the guard, creates,
  `addLink`s and registers, for every mapping; pass 2 `pass2BindAttributes` 1848-1893. Every binding therefore sees
  the whole trace of matched rules; a `where` guard (pass 1) does not. Called and lazy rules create on demand (SPEC §5.3.3).
- **read** Implicit resolution `resolveValue` 4147-4242: an object with a className goes through `rulesBySourceType`;
  zero rules: the source object is bound and a warning raised; more than one rule with no expected target: throws
  Ambiguous; no trace entry: throws Unresolved (the source was filtered by `where`). `{__ref}` goes to
  `resolveRefById` 4263-4319: zero entries gives `null` plus a warning (fail open), several entries of one rule the
  first plus a warning, several rules a throw. `traceEntries` 4249 filters by environment key (R-JTG-6).

## 2. Expression-typed attributes in JjTL today

- **measured (search)** JjTL does not know the core types: `command grep -rn "'Expression'\|EExpression" frontend/src/jjtl`
  hits only `components/GrammarDiagram/types.ts:129` (a grammar rule name). Positive control, same tool, same
  pattern on `frontend/src`: hits `api/data.ts`, `redux/VersionFixer.tsx`, `services/export/EcoreService.ts`.
- **read, re-read** A source Expression or Action slot arrives as a string (`jjtlSourceValues.ts`, SPEC §9.1) and
  `executor.ts:4160`: «`if (t === 'string') return value;`». It is copied verbatim, not parsed, not rejected, not
  translated; write-back writes it as a string (SPEC §9.2). A copied invariant keeps naming `self.battery`, which
  in the target means nothing.
- Hook for decision 1, three candidates:
  (a) the binding executor, `resolveBinding` (3516) where the target feature type is known (`resolveTargetFeature`
  970, `featureTypeOf` 3522): the only place that knows «the target wants an Expression»;
  (b) write-back: too late, it is Jjodel-agnostic by design (SPEC §9.2 enum-as-string is its precedent);
  (c) a post-pass over the trace after pass 2, the shape of `settleContainment` (852, 4025): a term may name an
  element whose target only a later rule creates.
  **Recommendation**: (a) parses and records a deferred term typed by the target feature, (c) resolves the deferred
  terms over the complete trace and runs the totality and type checks. This is unattended decision U3.

## 3. JjEL AST

- **read** Entry points `jjel/parser/parser.ts`: `parseExpressionStrict` 1186 (the Expression type parse, R-SIM-41),
  `parseAction(source, {dcn})` 1258 (action mode; `dcn` admits `<expr>.<feature> := e`, R-DCN-12); re-exported at
  `jjel/parser/index.ts:5`.
- **read** Nodes `jjel/types/ast.ts`: `Literal` 57, `Identifier` 71 (`self` is `Identifier` named `self`), `Binary`
  94 (operators 83-89), `Unary` 109, `MemberAccess` 123 (`self.x`; `self.a.b` nests), `NullSafeMemberAccess` 134,
  `MethodCall` 148 (`first(s => ...)`), `FunctionCall` 174, `IfThenElse` 189, `Implies` 230, `Lambda` 245, `ForAll`
  263, `Exists` 279, `IndexAccess` 309, `StateAccess` 325 (`.[x]`), `ClassificationTest` 342 (`self.in(V::D)`,
  R-DCN-7). Action: `JjelAction {target: StateAccessExpr | SlotTarget, value}` 432, `SlotTarget` 420. One action is
  one assignment; a body is a list of texts (the drone's `rampUp` body is two texts, measured below).
- **read** Printer: none round-trips. `model/objectLayer/olPrint.ts:2-8` states that nothing parses its output back;
  `codegen/target/js/printer.ts` prints JavaScript; `executor.ts:4877 astToSource` prints JjTL.
- **read** Substitution: no general utility. Closest: `olFlatten.ts:208-264 resolve(w, env, e)` rewrites `self`,
  bound variables, parameters and frozen references into `OlLeaf` nodes (JjelExpression to JjelExpression);
  `olFold.ts` folds constants. Full walkers over the node kinds exist in `subsetChecker.ts`, `bvToSmv.ts`,
  `dcnWellFormedness.ts`, `olFold`, `olFlatten`, `olExprToSmv`, the codegen printer and the evaluator.
- **read, re-read** W6 read/write analysis: `model/dcn/dcnWellFormedness.ts:125` «`function collect(e: JjelExpression
  | null | undefined, out: { reads: string[]; tests: Test[] }, shadowed = false): void {`» (reads on `self` and class
  tests, lambda shadowing handled at 148-150) and `:162` «`function factsOf(site: Site): { facts: Facts; write: string
  | null } | null {`» (the write is the `SlotTarget` attribute on `self`, 175). Both are **module-private**; only
  `checkDcnWellFormedness` (180) is exported. Callable on one expression only after an export, and it judges only
  `self` receivers (header 28: «A receiver other than `self` is not typed, so its reads and writes are not judged»):
  the Alert invariants, which read through `self.ownedSensors.first(...)`, record only the read `ownedSensors`.

## 4. Target metamodel (DemoESM)

**measured** (decoded `scene_3_DemoESM.json`):

| Metaclass | Features | Role for the generated machine |
|---|---|---|
| State | `entry: Action[0..*]`, `transitions: Transition[0..*]` (composition) | one per dynamic class (or classification, §8.5) |
| Initial extends State | — | the initial classification |
| Terminal extends State | — | candidate for `unclassified` (but see below) |
| Transition | `guard: Expression[0..1]`, `effect: Action[0..*]`, `nextState: State[0..1]`, `event: Event[0..1]` | D to D', guard = `pre and wp(inv_D')` |
| Event | `name: EString` | the shared label |
| Expression, Action | primitive classes | text slots |

No `exit` on State, no Machine or Variable metaclass, and **zero** `sim*` keys in the export: the STC and the
variables are added by the bench, `frontend/scripts/probe/sim-verif-bench.ts:149-152` (globals in the model bag,
`coins` range 0..3, derived `paid`) with preset `extendedStateMachine` (187). Profile `simProfiles.ts:191-193`:
shape controlFlow, roles events, guard, terminal, action, entry, exit, stateAttributes; constraint `singleToken`
declared and enforced nowhere (search: only `profileCodec.ts:27` and `simProfiles.ts`).

What is missing to host the generated machine as is:

| # | Missing | Why |
|---|---|---|
| M1 | Variable declarations | variables are STC state-attribute records in a bag (R-SIM-19, R-SIM-67, R-SIM-94), JjTL writes M1 objects only |
| M2 | Machine scoping | several Initial instances in one model are several tokens of one net; nothing groups states by machine |
| M3 | Label synchronisation | §5 |
| M4 | A halting `unclassified` | `netStep.ts:77-90` (re-read): «`if (!final.has(place)) return false;`» — terminated only when every marked place is final; one machine in Terminal does not stop the run. An activity final does (82, R-SIM-53), but no ESM role maps to it (read; open question Q4) |
| M5 | Labels as data | events are M1 Event instances (R-SIM-12, R-SIM-16): the transformation must create one Event per DCN label |
| M6 | Overlap | a single-token machine cannot hold two classes; §8.5 |

## 5. Nuclei

- **read** Petri compile `netCompile.ts`: `make` 306-314 builds `NetTransition {preset, postset, triggers,
  guardSites, actionSites}`; fork and join fuse edges at 333-375 (union of presets and postsets, triggers of the in
  edge for a fork 361, of the out edge for a join 368, union for both 373); the guard sites of the fused edges are
  conjoined at step time (`netStep.ts:144-152`) and the action sites united (152-158).
- **read, re-read** Double assignment is a step-time check: `netStep.ts:310` «`if (written.has(key)) return halted({
  kind: 'double-assignment', element: a.element, attr: a.attr });`», domain at 312-313.
- **Finding (H5)**: compile-time fusion yields synchronisation only for the **product** encoding, one fused
  transition per combination of local transitions. For the **label-local** encoding the step must choose, per
  participating machine, its enabled local transition and fuse them: a step change, not a compile change. The
  precedent exists outside `netStep.ts`: `dcnStep.ts:352` (re-read) «`const fusedStep = (cfg: NetConfiguration,
  selector: string | null, g: GuardOracle, a: ActionOracle, ...`» fuses candidates at step time and runs the shared
  step. So label-local decision 3 = a nucleus wrapper like `dcnNucleus` (`dcnStep.ts:227`), or a change to
  `netStep.ts`. Neither file is in the §3.1 critical-zone table; `netStep.ts` is shared by every simulated profile,
  so a change there is a core change (rule 5).
- **read** DCN labels (`dcnCompile.ts`): transition id `dcn-<cyrb53(kind, instance, viewpoint, element)>` (310); an
  invocation is triggered by its own id, a monitor by `DCN_TICK_EVENT = 'dcn-tick'` (51, 330); a redefinition is
  re-triggered by the redefined operation's id (`dcnStep.ts:233`); Sync offers one candidate `DCN_SYNC_SELECTOR =
  'dcn-sync'` (`dcnStep.ts:78`, compile 338) whose label lists the real candidates; Interleave fires one
  contribution per step, redefinitions fused with their invocation (R-DCN-22). The `NetLabel` carries event,
  selector, candidates, evaluated, consumed, produced, assignments (`dcnStep.ts:358`, re-read).
- **read** After firing, `classifyState` (196-224) halts `unclassified` (complete viewpoint with no class, or an
  invariant that throws) and then `ambiguous` (non-overlapping with more than one class); a halt keeps σ (393-396).
- **read, re-read** σ: one attribute per feature of the closure, dormant included (267-307); `dcnCompile.ts:287`
  «`unexportable.push({ element: instance, attr: name, feature, reason: t.kind === 'integer' ? 'unbounded-integer'
  : 'no-domain' });`».

## 6. Drone measurement

**measured** by a throwaway script, `/tmp/dcnesm/q6.mjs`, run once on `~/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel`
(LZ UTF-16 decode of `state`, then the M1 objects of model `drone`, instance of `DCN`). Reads are taken by regex:
`self.<f>` on the owner and `first(... '<K>').<f>` as a read of singleton class K; writes are `self.<f> :=`. Not
committed. Stored Alert form, measured: «`self.ownedSensors.first(s => s.classifier.name == 'WindSensor').speed <= 8
and ...`» (navigation through a link and a lambda, not singleton names).

Machines: (dji, Mode) overlapping, complete, 4 classes; (wau1, Alert) non-overlapping, complete, 3 classes. The four
sensor objects have no viewpoint.

| Action | Kind | Owner | Writes | Invariants reading a write | class-state local | class-state product | bool-per-class local | bool-per-class product |
|---|---|---|---|---|---|---|---|---|
| charge | monitor | Mode::Charging | battery | Charging, Ready, Flying, Empty | 5 | 5 | 8 | 16 |
| takeOff | op | Mode::Ready | speed | Charging, Ready, Flying | 5 | 5 | 6 | 8 |
| rampUp | op | Mode::Flying | speed, power | Charging, Ready, Flying | 5 | 5 | 6 | 8 |
| rampDown | op | Mode::Flying | speed, power | Charging, Ready, Flying | 5 | 5 | 6 | 8 |
| drain | monitor | Mode::Flying | battery, distance | Charging, Ready, Flying, Empty (distance: Charging, Ready) | 5 | 5 | 8 | 16 |
| injectFailure, reset ×4 sensors | static op | Temp/Wind/Rain/HumiditySensor | status | none | 0 | 0 | 0 | 0 |
| **Total (13 actions)** | | | | | **25** | **25** | **34** | **56** |

Counting rules: class-state = the prompt's encoding, owner machine |V|+1 targets from D; a non-owner affected
machine |V'|×(|V'|+1); product = product over affected machines. Bool-per-class = one two-state machine per class
(the encoding an overlapping viewpoint needs, §8.5), 2 targets per affected class machine, source-agnostic.

- Under the class-state encoding **no drone action moves two machines**: Alert reads only sensor slots and nothing
  but the sensors' `status` writes a sensor slot; product = local. The «drain moves several machines» case only
  appears if Mode is split per class: then drain moves 4 machines (16 product transitions against 8 local).
- Alert has **zero** transitions: its state is constant from the initial values (wind 3, temp 20, humidity 45, rain
  0: Safe).
- The 8 sensor operations change σ (`status`) and move no machine: the ESM needs a carrier for them (a self-loop
  or an environment machine) or the traces differ in length.
- Invariant-read slots and ranges:

| Slot | Type | Range | Read by |
|---|---|---|---|
| Drone.distance | Integer | **none** | Charging, Ready |
| Drone.speed | Integer | **none** | Charging, Ready, Flying |
| Drone.battery | Integer | 0..100 | all four Mode classes |
| WindSensor.speed | Integer | **none** | Safe, Moderate, Adverse |
| TempSensor.value | Integer | **none** | Safe, Moderate, Adverse |
| HumiditySensor.relative | Integer | 0..100 | Safe, Moderate, Adverse |
| RainSensor.intensity | Integer | **none** | Safe, Moderate, Adverse |

`power` and `vmax` are read by no invariant (vmax by the coherence constraint `speedLimit` «`self.speed <=
self.vmax`»); the prompt's expected list is corrected to the five bold rows. `chargeRate` (dormant, Charging, 0..10,
default 1) is read and written by nothing.

## 7. Oracle

- **read** What exists: the codegen oracle `codegen/oracle/oracle.ts` replays a scenario (R-SIM-139,
  `scenarioCodec.ts`) on the simulator core and on a generated program, compares per step `kind` and an
  observation (`compareTraces` 154; `TraceStep` 56-66; `observeSim`, `observe.ts:39`: marking without zeros,
  semantic attributes, derived values), and reports the first divergence. `oracle:smv` (`package.json:117`) is the
  object-layer replay against nuXmv (`smvOracle.test.ts`), which reuses `simulate`. `dcn-drone-run.ts` is a browser
  probe with Tick presses and one MEAS line per step, not a comparator.
- **measured** The drone export holds no `runScenarios` key (0 occurrences; control `simInvariant` 1).
- Missing for DCN versus the generated ESM:
  1. a DCN-side `simulate`: `oracle.ts` replays on `netStep.step` over `compileModelRun`, not on `dcnNucleus`;
  2. a label map, DCN transition id (`dcn-<hash>`, `dcn-tick`, `dcn-sync`) to ESM Event and selector, emitted by the
     transformation from its trace;
  3. an observation map, σ (instance, feature) to ESM variable, and classification to marked states (with the
     §8.5 encoding);
  4. halt equivalence: DCN `unclassified`/`ambiguous` against an ESM halt (M4);
  5. a drone scenario.

## 8. Hard cases

1. **Navigation through links** (Alert's `self.ownedSensors.first(s => s.classifier.name == 'K').f`). Today: W1/W6
   do not judge the receiver (header 28); the DCN nucleus evaluates it on handles. The transformation must fold the
   frozen link and the `first` lambda to the object (`wind`) at generation time, as `olFlatten.resolve` does for
   frozen references, and replace the access with the variable of that object. Needs: links frozen in the object
   diagram (no action writes `ownedSensors`, measured) and a check that fails when a link is written.
2. **`self.in(V::D)` inside an invariant**: becomes a test on another machine's marked state; ESM guards have no
   JjEL form for «state S of machine M is marked» today (read: R-SIM-18 `.[x]` reads attributes, not places). Either
   a boolean variable per class kept in step by the generated actions, or a new accessor (question Q3).
3. **Integer slot without a range**: DCN simulates it, R-DCN-6 «Unbounded `Integer` attributes are simulated but not
   exported» (`docs/decisions.md:7946`); the ESM (Petri nucleus) needs a domain for a semantic attribute. `distance`
   grows by `speed` at each `drain`, unbounded in the DCN run: any declared range is eventually exceeded and the ESM
   halts with `domain` (`netStep.ts:313`) where DCN continues.
4. **Dormant slot read by an invariant**: σ holds dormant slots (`dcnCompile.ts:267-307`); the variable exists for
   the whole run with its default. Not exercised by the drone (chargeRate is read by nothing).
5. **Overlapping viewpoint**: derived by hand from the measured invariants (not run, no solver), the satisfiable classifications of Mode are
   {Charging}, {Ready}, {Flying}, {Empty}, {Charging, Empty} (distance 0, speed 0, battery 0) and none (e.g.
   distance 5, speed 0, battery 50): **6 states**, not 4+1. A state per satisfiable subset (computed by the
   transformation: needs a satisfiability check over finite domains) or one boolean machine per class (the 34/56
   columns of §6).
6. **`unclassified` and `ambiguous`**: both halt DCN and keep σ. The ESM must halt in the same step: M4. `ambiguous`
   cannot arise for Alert by construction only if the generated guards are exact; the transformation should emit it
   as a halting state too, or prove disjointness.

## 9. Slice plan

| Slice | Content | Files | Tests | Critical zone | Gate |
|---|---|---|---|---|---|
| (a) | JjEL printer (AST to text, round-trip) and substitution `subst(e, map)` as a pure module; export `collect`/`factsOf` reads/writes | new `jjel/print/` (or `jjel/transform/`), `model/dcn/dcnWellFormedness.ts` (export only) | round-trip parse(print(parse(t))) over every fixture text; mutation bench on subst | no | typecheck, test |
| (b) | Expression propagation along the trace in JjTL: typed deferred term at bind time, post-pass after pass 2, totality and type checks | `jjtl/executor/executor.ts`, `jjtl/SPEC.md` §5/§9 | unit tests on a two-rule fixture, a dangling reference rejected | no (JjTL, active area) | typecheck, test, jjtl suite |
| (c) | Weakest-precondition operator `wp(action list, cond)` over (a), parallel assignment | new pure module next to (a) | drone: wp(drain, inv_Empty) = `self.battery - 1 == 0` | no | test |
| (c') | **new**: overlap encoding and classification enumeration (subset states or per-class machines) | pure module in `model/dcn/` | Mode gives 6 classifications | no | test |
| (d) | Label synchronisation: product encoding at compile (`netCompile.ts`) or label-local in a nucleus wrapper | `model/simulation/netCompile.ts` or a new `syncStep.ts` beside `dcnStep.ts` | fused guard/actions, double assignment | no by §3.1, but core (rule 5) | typecheck, full test, Petri smoke |
| (d') | **new**: variable declarations and machine scoping for the generated model (bag write or Variable metaclass) | `simProfiles.ts`, state-attributes codec, a JjTL write-back for bag keys | ESM with 2 machines simulates | no; R-SIM rows | test, ESM bench |
| (e) | `dcn_to_esm` on the drone | new `.jjtl` + fixture/probe | generated model conforms, simulates | no | probe |
| (f) | Trace oracle DCN versus ESM: DCN `simulate`, label and observation maps from the trace | `codegen/oracle/` sibling or `model/dcn/` | drone scenario, a seeded mutation caught | no | test, probe |

Order: (a), (c), (c'), (b), (d'), (d), (e), (f). (c') and (d') are additions to the expected shape. (d) is
needed only if some model has a step moving two machines; the drone has none under the subset encoding, so (d)
can follow (e).

## 10. Decisions awaiting Alfonso

See the closing sections.

## Risks

- R1: product encoding grows exponentially in the number of machines a step moves (drone per-class: 16 for one
  step); label-local needs a core step change or a third nucleus.
- R2: unbounded counters (`distance`) make any finite ESM diverge from DCN after finitely many steps (§8.3).
- R3: classification enumeration needs a satisfiability check; regex reads (as in the throwaway script) are not a
  substitute: slice (a) must expose the real walker.
- R4: Expression terms naming elements of the source (sensor singletons by `classifier.name` string) are not
  references; trace translation cannot see them (§8.1): they must be folded, not translated.
- R5: the sensor operations move no machine; without a carrier the ESM trace is shorter than the DCN trace.

## Open questions

1. Is the target allowed to change DemoESM (Variable, Machine metaclasses), or must it be the demo metamodel unchanged?
2. Overlap: one state per satisfiable classification, or one boolean machine per dynamic class?
3. `self.in(V::D)` in a generated guard: a boolean variable per class, or a new JjEL accessor on marked states?
4. Which role makes `unclassified` halt the run: an activity-final role for ESM, or a new halt rule?
5. Unbounded slots: refuse the transformation, require a range on the source (amend R-DCN-6), or emit a range with
   a declared overflow halt that the oracle treats as equal to DCN «unexportable»?
6. Static operations that move no machine (sensor ops): self-loops on an environment machine, or out of scope?
7. Sync mode: in scope for bisimulation, or Interleave only as the prompt says?

## Decisions taken (unattended)

- U1: the log entry goes to the front's inbox `docs/log-inbox/dcn.md` (P13: the active log is touched only at batch
  close), not to `docs/claude-code-log.md` as the prompt says; reported in the entry's Notes.
- U2: transition counts use the two encodings defined in §6 (class-state as the prompt's construction, and
  bool-per-class) with the counting rules stated there; the drone's reads were taken by regex on the stored texts.
- U3: decision 1 is located as bind-time typed term + post-pass resolution (§2), not write-back.
- U4: the expected list of unranged slots is corrected by measurement (§6), not kept.
- U5: the four unread documents named under «Files read» were left for Phase 2; no answer rests on them.

## Decisions awaiting Alfonso

- A1 (contradicts H1 and the chat's construction): Mode is overlapping; «states = classes» cannot represent
  {Charging, Empty}. Choose the overlap encoding (open question 2). Recommended: one state per satisfiable
  classification, computed by the transformation, so a machine stays single-token.
- A2 (decision 3 against R-DCN-6): «slots read by an invariant must declare a range» makes the drone fixture
  ill-formed (5 slots) and contradicts R-DCN-6, which simulates unbounded Integers. Amend R-DCN-6, or make the range
  a precondition of `dcn_to_esm` only. Recommended: precondition of the transformation, R-DCN-6 unchanged.
- A3 (decision 3 against H5): «only compilation» holds only for the product encoding. Choose product (compile,
  `netCompile.ts`) or label-local (a step wrapper). Recommended: defer (d); the drone does not need it.
- A4 (decision 1 scope): navigation by `classifier.name` strings and frozen links is not a trace translation;
  decide that such terms are folded against the object diagram at generation time (and that a written link is
  rejected).
- A5: variables of the generated machine need a carrier JjTL can write (open question 1 and slice d'); this touches
  R-SIM-19/R-SIM-94.
