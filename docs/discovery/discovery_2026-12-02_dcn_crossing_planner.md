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
