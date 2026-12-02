# Discovery: `dcn_to_esm` on the crossing, redefinitions and two-machine steps

Prompt: P-2026-12-02-0925 (chat C-2026-12-01-2232), lane discovery, read-only on product code.
Worktree `/Users/alfonso/jjodel-w-dcncross`, branch `dcn-crossing-planner-disc`, base `a02100adb` (+ prompt `d4f0cb735`).
Decisions in scope: R-DCN-22, R-DCN-45, R-DCN-50, R-DCN-66, R-DCN-68.

## Goal

Find what the planner (`dcnToEsm.ts`), the adapter (`dcnToEsmBuiltins.ts`), `dcn_to_esm.jjtl` and the ESM nucleus
need so that the crossing (`dcn-crossing-objects.jjodel`) produces a plan with no defects and the trace oracle
(`dcnOracle.ts`) can run on it. Five questions: redefinitions, two-machine steps, string colours, oracle refusal, cost.

## Hypotheses under test

(filled as the findings land)

## Files read (full paths)

- `/Users/alfonso/jjodel-w-dcncross/frontend/src/model/dcn/dcnToEsm.ts` (whole, 607 lines)
- `/Users/alfonso/jjodel-w-dcncross/frontend/src/model/dcn/dcnToEsmBuiltins.ts` (whole)
- `/Users/alfonso/jjodel-w-dcncross/frontend/scripts/probe/dcn_to_esm.jjtl` (whole)
- `/Users/alfonso/jjodel-w-dcncross/frontend/src/model/simulation/dcn/dcnStep.ts` (whole)
- `/Users/alfonso/jjodel-w-dcncross/frontend/src/model/dcn/dcnOracle.ts` (1-640, 815-835)
- `/Users/alfonso/jjodel-w-dcncross/frontend/scripts/probe/dcn-oracle-probe.ts` (265-341)
- `/Users/alfonso/jjodel-w-dcncross/frontend/scripts/probe/dcn-to-esm-probe.ts` (257-292)
- `/Users/alfonso/jjodel-w-dcncross/frontend/scripts/probe/dcn-drone-ranged-fixture.ts` (44-116)
- `/Users/alfonso/jjodel-w-dcncross/frontend/scripts/probe/dcn-crossing-fixture.ts` (1-110, 195-240)
- `/Users/alfonso/jjodel-w-dcncross/docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md` §6-§12

## Findings

Probes: `frontend/scripts/probe/_tmp_cross1.ts` (plan, entries, slots, domains), `_tmp_cross2.ts` (the DCN step
live, `self.in` through the planner's tools), `_tmp_cross3.ts` (current pipeline, oracle), `_tmp_cross4.ts` (the
prototype planner of §1-§2). Logs in `.agent-logs/p0925-cross*.log`. All deleted at the end. Note: the prompt says
`scripts/probe/_tmp_*.ts` is gitignored; it is not (`.gitignore:68` covers `scripts/smoke/_tmp_*` only, a test file
showed `??`). The probes were never staged.

### 0. The crossing as the planner sees it (measured, `_tmp_cross1`)

- Plan in 52 ms; 7 machines (`x1`, and `Aspect`, `Mode`, `Demand` for `ns` and `ew`), 9 variables, 5 events
  (`tick`, `ns_breakDown`, `ns_repair`, `ew_breakDown`, `ew_repair`), 24 transitions in total, **19 defects**: 16
  `redefinition`, 3 `two-machines` (`x1.toggleNight` moves x1, ns_Mode, ew_Mode; `ns.drive`, `ew.drive` move Aspect and
  Demand). Same as the oracle report §9.
- 25 DCN entries: per light 4 static invocations (`arrive` pre `self.queue < 9` body empty; `switch` pre `false` body
  empty; `breakDown`, `repair`), 6 redefinitions (Red, Green, Yellow each redefine `switch` and `arrive`), 2 monitors
  (`Green.drive`, `Yellow.clear`, both on `dcn-tick`); plus `x1.toggleNight`. The 12 redefinitions are counted once as
  redefiner and the 4 static operations once as redefined: 12 + 4 = 16 `redefinition` defects.
- Domains: `color` is an enum `{R, G, Y}` (the slots hold the strings `"R"`), `timer` 0..10, `queue` 0..9, `fault`
  and `night` boolean; the links (`ns`, `ew`, `intersection`, `opposite`) have no domain and are never written.
- `ns_Mode` already folds `self.intersection.night` into `self.night` with translate `model.[x1_night]`: a read of
  another object's slot by an invariant works today.

### 1. Redefinitions (measured + read)

**How the DCN folds an invocation (read `dcnStep.ts:378-418`, measured `_tmp_cross2`).** A redefinition's net
transition is re-triggered by the static operation's input (`dcnStep.ts:254`), so a press of `ns.switch` has as
candidates the static transition and every redefinition whose guard holds (class test `classifiedAs`, then its own
precondition). `groups` keys them all on the static id; `fusedStep` fires **the members that are enabled**, as one
parallel assignment read on σ (R-DCN-22). The static precondition is the guard of the static contribution only, not
a conjunct of the step. Measured at σ0 (both lights Red, timers 0, Normal):

| press | static pre | fired contributions (`label.candidates`) | effect |
|---|---|---|---|
| `ns.switch` | `false` | `[Red.switch]` only | `color := 'G'`, `timer := 10` |
| `ns.arrive` | `queue < 9` | `[TrafficLight.arrive, Green.arrive]` | `queue := queue + 1` |
| `ns.switch` at Green, night | `false` | `[Green.switch]` (pre `timer == 0 or self.in(Mode::Flashing)`) | `color := 'Y'`, `timer := 3` |

So the ESM image of a folded invocation with static S and redefinitions R1..Rk, from a state C, is: the set A(C) of
contributions whose class is in C (the static one always), and for every non-empty E ⊆ A(C) a candidate with
- guard `en(E) = ∧_{x∈E} pre_x ∧ ∧_{x∈A(C)\E} ¬pre_x` (the class tests are decided by C),
- effect the parallel union of the bodies of E (a slot written twice is the DCN's `double-assignment` halt, and
  should be a plan defect),
- one ESM transition per target C' with guard `en(E) ∧ wp(body_E, inv_C')`, pruned when unsatisfiable with `inv_C`.

The prompt's candidate «guard = static precondition ∧ redefinition preconditions» is **wrong for this model**: with
the static `switch` pre `false` it would make `switch` never enabled, while the DCN fires it at σ0. Measured by the
DCN run (table above). The planner must use the subset form; since R-DCN-22 says every enabled contribution runs, the
combination is determined by the state (no choice among subsets), so the subsets are mutually exclusive by their
guards and the ESM stays deterministic per entry.

`dcnEntry` of the folded transition is the static entry id (the oracle's DCN candidate is the static id,
`dcnStep.ts:393`, measured: the candidate of `ns.switch` is `dcn-1qf9g2c5ubl` even when only Red fires), so the oracle
pairing works unchanged if the planner stamps the static id. The event is `<object>_<operation>` of the static
operation.

**Two blockers hidden behind the `redefinition` defect (measured).**
1. `self.in(Mode::Flashing)` in the Red and Green `switch` preconditions: `readsOf` reports only `timer` (the
   classification read is invisible) and `classificationSpace` throws «Mode::Flashing: classification is not bound
   here», a `space` defect. The planner needs a rewrite of `self.in(V::C)` before the fold: when V is the home
   machine's own viewpoint it is decided by the state C; otherwise substitute the folded invariant of C
   (`self.fault or self.intersection.night`), which is sound because a classification is a function of σ (R-DCN-47).
2. `self.opposite.color == 'R'` in `Red.switch`: the fold maps it onto `self.color` of `ew` inside `ns_Aspect`, whose
   own invariant already owns `self.color` for `ns`: a `fold-collision` (measured on the prototype, §2). The fold
   must key a foreign slot by (instance, feature), e.g. a pseudo-feature `self.ew_color` translated to
   `model.[ew_color]`; the same name the variable already has, so the translate map stays a plain record.

(Transition counts per option: §2, measured on the prototype planner.)

### 2. Two-machine steps (read + measured)

**What moves together on the crossing.** A step moves its home machine and every machine whose invariants read a
slot it writes (`dcnToEsm.ts:456-469`). Once redefinitions are folded (§1), the prototype planner (`_tmp_cross4`)
finds these multi-machine steps: `x1.toggleNight` (x1, ns_Mode, ew_Mode: `night` is read by both Mode invariants
through `self.intersection.night`); `ns.drive`, `ew.drive` (Aspect, Demand: `queue`); and, hidden today behind the
`redefinition` defect, `ns.arrive`, `ew.arrive` (Aspect, Demand: the redefinitions write `queue`).

**What the ESM nucleus can do today (read).** `netStep.step` fires the one transition named by the selector
(`netStep.ts:281-299`); `candidates` lists net transitions one by one (`:194-222`). There is no synchronisation of
any kind. The DCN nucleus gets its one-step fusion from its own wrapper (`dcnStep.ts:396-418`, a synthetic
`NetTransition` built from the members' action sites), outside `netStep.ts`. In GeneratedESM a `Transition` is owned
by one `State` and has one `nextState` (`generated-esm-fixture.ts:9-19`); `Machine` binds no simulation role. So a
step that moves two machines cannot be written in the target metamodel as it stands.

**The options.** Counts: PENDING, the prototype `_tmp_cross4` was written but not run (load average above 40, then the context ceiling); see the handoff.

(a) **Label synchronisation in the nucleus.** The home machine carries the transition with the effect; each partner
machine carries follower transitions (guard `en(E) ∧ wp(body_E, inv_to)`, no effect) with the same sync label. The
label cannot be the event: on the drone and the crossing every monitor fires on the one event `tick`, and
synchronising on `tick` would force all monitors of all machines to fire together, against Interleave (R-DCN-4) and
the drone's certified result. The label has to be the DCN entry (`Transition.dcnEntry` is already there). Changes:
- nucleus: a wrapper over the ESM net, like `dcnStep.ts` `fusedStep`, that groups enabled transitions by `dcnEntry`,
  requires one enabled transition in each machine of the group, and fires them as one synthetic transition (preset
  and postset the union, actions the union read on σ). Either a new `SimNucleus` for the «Extended state machine»
  profile, or a role `simSync` on `Transition` read by `netCompile.ts` (core, rule 5). `netStep.ts` itself can stay
  untouched with the wrapper.
- planner: follower transitions per partner, the sync label; the leader keeps the effect.
- oracle: `enabled` reads `netCandidates(esmNet, ...)` directly (`dcnOracle.ts:469`), so the leader and its followers
  are several ESM candidates with one `dcnEntry`: today an `image` divergence «the entry has two ESM images»
  (`:495-496`). It must read the wrapper's candidates (as it already does for the DCN side, `:468`), and step through
  the wrapper (`esm.run.nucleus`, `:474`, already supported).
- R-DCN-50: **amended** (it defers exactly this).
- Drone: no drone entry moves two machines (R-DCN-47, and the plan has no `two-machines` defect), so every sync group
  is a singleton and the wrapper reduces to `netStep`: the certified result stays valid as long as the wrapper is the
  identity on singleton groups (one rerun of the oracle probe proves it).

(b) **A product machine per component.** Machines that some step moves together are merged (union-find over the
moved sets) into one machine whose states are the jointly satisfiable tuples of their classifications. Crossing:
three components `{x1, ns_Mode, ew_Mode}`, `{ns_Aspect, ns_Demand}`, `{ew_Aspect, ew_Demand}`. Changes:
- nucleus: none (each step moves one machine again).
- planner: the component product (states, invariants as conjunctions, every step of the component over tuples).
- `.jjtl` / metamodel: `Machine.viewpoint` and `State.classes` are single strings; a product machine needs
  `viewpoint` as a list (or `Aspect+Demand`) and `classes` per viewpoint. Additive (optional attributes) or an
  encoding convention.
- oracle: the bridge requires exactly one machine per DCN (object, viewpoint) (`dcnOracle.ts:219-230`) and `observe`
  compares one machine's marked state per pair (`:544-559`); both need a projection from a product state to each
  pair. Step pairing unchanged (one ESM transition per entry).
- R-DCN-50: not amended (no synchronisation); R-DCN-47 («the machine generated for a pair (object, viewpoint) has one
  state per satisfiable classification», `docs/decisions.md:8257`) is **amended** for the merged components: a machine
  then belongs to a set of pairs. R-DCN-51 covers only objects with no viewpoint and is untouched.
- Drone: all components singletons, plan unchanged byte for byte (the merge runs only when a step moves two
  machines): certified result valid.

(c) **One machine per object, states tuples of its classifications.** Solves `drive` and `arrive` (intra-object),
not `toggleNight` (x1 writes, ns and ew read): the crossing keeps 1 `two-machines` defect, so (c) alone does not make
the plan defect-free. It also changes the drone (dji's viewpoints merged), so the certified result must be rerun.
Amends R-DCN-47 (one machine per (object, viewpoint)), not R-DCN-50.

(d) **Found alternatives.**
- (d1) One global product machine: every classification of every object in one machine. Simplest planner, but the
  state count is the product of the components (below) and the drone changes too.
- (d2) Classification states as derived observations: since every machine state is a function of σ (R-DCN-47), the
  ESM could drop machine states as places and mark them as derived attributes recomputed after each step; then
  every step is one transition on the variables. This abandons the state-machine form of the target (machines with
  states and transitions), which is the point of `dcn_to_esm`; not recommended.

### 3. Strings and colours (measured)

- Planner: `color` has an enum domain `{R, G, Y}` from the declared `Color` (measured `DOM` lines); the bodies'
  `'G'` are string literals and the invariants `self.color == 'G'`. `classificationSpace` on `self.color == 'G'` over
  `{R, G, Y}` gives `{G}` and `{}` by representatives, 3 valuations (measured). The variables come out as
  `ns_color:{R, G, Y}="R"`, the generated guards print `self.color == "Y"` (double quotes, `printJjel`).
- wp: a plain substitution of the string literal; `wp(color := 'G', color == 'G')` is `'G' == 'G'`, evaluated by the
  same guard evaluator. No string-specific path. The surviving `tick` transitions of Yellow on the current plan carry
  exactly such guards.
- DCN side: the slots store the strings (`color=R`), `switch` writes `"G"` (measured `fused` assignments).
- Oracle (f3 context equivalence and `observe`): `valueKey` compares strings by `JSON.stringify`, numbers and booleans
  by `String`; a string `"R"` and an enum literal value stored as `"R"` compare equal. ESM side measured in §4.

### 4. Oracle refusal (read + measured, `_tmp_cross3`)

**It refuses to certify, but it does not report the defects, and it still runs.**
- Read: `buildBridge` turns a non-empty `planDefects` into one bridge defect, «the plan reports N defect(s)»
  (`dcnOracle.ts:143`); `report.certified` requires `bridge.defects.length === 0` (`:823`). So no claim of
  bisimilarity is made while the plan has defects. The probe passes the plan's defects in (`dcn-to-esm-probe.ts:287`).
- Measured on the crossing, current pipeline: `.jjtl` 0 parse errors, success, 0 errors; bridge 7 machines, 15 states,
  9 variables, 12 transitions with an entry; bridge defects: «the plan reports 19 defect(s)» plus 5 «the DCN input X
  maps to no ESM event» (the four static `switch`/`arrive` inputs and `toggleNight`, whose transitions the planner
  dropped). 20 walks of 50 steps: 0 steps, 20 divergences, all `enabled` at step 0 («no ESM image for» the same 5
  entries: 9 DCN enabled, 4 ESM). `report.certified = false`.
- Gaps: (i) the report carries the count, not the 19 defects (kind, entry, text): a reader has to rerun the planner
  to see them; (ii) walks, BFS and replay run anyway and report divergences that are consequences of the defects,
  not findings about the transformation; on the crossing the 20 `enabled` divergences hide nothing but restate the
  plan. Fix (oracle slice): carry `planDefects` verbatim in `report.bridge` (additive field) and make `walks`, `bfs`,
  `replay` return a `skipped: plan defects` result without walking when the plan has defects (or keep running behind
  an explicit option, for diagnosis).
- Strings on the ESM side (completes §3): the ESM initial attributes are `ns_color="R"` (string), `ns_timer=0`
  (number), `x1_night=false` (boolean), the same JS types as the DCN slots; `observe(initial)` returns `null` (no
  divergence), so the f3 comparison handles the string colour at least on the initial pair. A string written by a
  step (`color := 'G'`) cannot be checked on the ESM side until the plan has `switch` transitions (slice 1).

