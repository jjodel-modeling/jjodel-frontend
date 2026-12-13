# Discovery 2026-12-13: a deterministic ASSIGN emission for OL programs without `sel` (impact note)

- Prompt-ID: P-2026-12-13-0146 (`docs/prompts/claude_2026-12-13_0146_prompt_ol_smv_deterministic_discovery.md`)
- Chat: C-2026-12-13-0108; lane-run, discovery, read-only plus measurements under `docs/discovery/`
- Tree: `~/jjodel-w-olsmvdet`, branch `ol-smv-deterministic-discovery`, HEAD at start `1690bdcd6`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream re-reads
  the real files. Numbers are **measured** in this phase unless tagged **read**.

## 1. Objective and verdict

The efficiency report (`docs/discovery/discovery_2026-12-13_jjsem_efficiency.md` §5.2 cause 1, §8 Q2) proposed that,
for a deterministic program, the back end emit `ASSIGN next(v) := case en_1 : e_1; ...; TRUE : v; esac` instead of
today's `IVAR sel` and relational `TRANS`. Its estimate was BDD variables down by about 4 and peak nodes to ≤ 1.1x on
small models. `olToSmv.ts` is shared by every OL front end, so the chat asked for this impact note before any code.

**Verdict: as specified, the proposal makes nuXmv slower, not faster, and no variant gives a robust gain.** On the
three programs the prompt names, the deterministic `ASSIGN` model (`det`) gives the same verdicts and the same
reachable sets (equal by hash), with 2 or 3 fewer BDD variables (the `sel` bits; `halted` stays). But BDD time is 1.65x
to 1.96x today's, peak nodes up to 1.55x, and IC3 time 2.42x on count1000 and 0.95x on gcd_255 (§7).

A second variant, `detr`, drops `halted` and guards every arm with its own range check. Its BDD structure is
**exactly** the hand model's: same peak nodes and BDD variables as the efficiency report's hand models, on all three
programs. Yet its times land on both sides of today's: BDD 1.22x, 1.36x and 0.89x, IC3 1.91x and 0.58x. Under the
heavy load of this session (§2), that is no gain.

So removing the scheduler does not pay. The efficiency report's 1.6x to 1.9x BDD gap against the hand models shrinks
here to 0.89x to 1.36x against a hand-structured model measured in the same session. That gap is not explained by
`sel` or `TRANS`, and it is not reproduced. Recommended: keep today's emission (Q1).

The emission can be added without changing anything else (§6), the other front ends are untouched under an opt-in
(§4), and there is one consequence the efficiency report did not foresee. The counterexample reader takes `sel` from
the trace's `Input` blocks. A model without the `IVAR` has no `Input` block, so the reader would return an **empty
scenario without any error** (§4.3).

## 2. Machine, load, method

- Apple M3, 8 cores, 24 GiB, macOS 26.2, node v23.3.0, nuXmv 2.2.0 (`~/.local/bin/nuXmv`).
- **Load: heavy.** `uptime` at bench start (02:18) 21.55 / 26.46 / 37.20; at its end (02:31) 8.94 / 11.09 / 21.57;
  around the two variant benches 8.56 to 4.61 (1-minute, 02:31 to 02:38). Other lanes were running. All timings are relative between the
  variants of one row, measured minutes apart; the absolute numbers are not comparable with the efficiency report's.
- Generation: `docs/discovery/bench_jjsem/build.mjs count1000 gcd_255_1_w255 gcd_1000_1_w1023` (the efficiency
  report's script, unchanged) writes today's `.smv` to `$TMPDIR/bench_jjsem/gen`. `docs/discovery/bench_ol_det/gen_det.mjs`
  copies each as `<id>.gen.smv` and rewrites it mechanically into the variants (it fails on any `TRANS` shape it does
  not recognise):
  - `det`: the design of §6 verbatim. `halted | halting` is the first arm of every `case`.
  - `deti`: the halt inside each arm, `en_a : (halt_a ? v : e_a)`, as today's `TRANS` branch has it.
  - `detn`: no `halted` and no halt checks, the hand-model shape. **nuXmv refuses it** (§7.2).
  - `detr`: no `halted`; each arm is `en_a & !halt_a : e_a`, so a write that would leave its range does not fire.
- nuXmv: `docs/discovery/bench_ol_det/nuxmv.mjs` is the efficiency report's `bench_jjsem/nuxmv.mjs` with the sides, the
  ids and the output file changed, plus a `reach` engine. Commands are the same: BDD `go; compute_reachable;
  print_reachable_states; check_invar; print_bdd_stats`, IC3 `go; build_boolean_model; check_invar_ic3`, `reach` `go;
  compute_reachable; print_reachable_states -v`. Each nuXmv call has a 120 s timeout (`spawnSync` `timeout`: the Mac
  has no `timeout` binary; that is the mechanism the script already used). Median of 3 wall times, one run above 30 s.
  Properties are the efficiency report's: one INVARSPEC that holds and one that fails, with `INVARSPEC !halted` removed.
- Reachable sets: the `reach` engine's `-v` output, one sorted `var=value` line per state, then sorted and hashed.
  **First run: the parser matched nothing.** nuXmv indents the `------- State n ------` header, and the regex was
  anchored at column 0, so every side hashed the empty string (`e3b0c442...` in `results/benchDet.txt`, column `set=0`).
  Fixed, then checked against a positive control: 8 states parsed out of a model with 8 reachable states. The hashes
  in §7 come from the rerun (`results/benchDetR.txt`).
- Reproduce, from the repo root: `node docs/discovery/bench_jjsem/build.mjs count1000 gcd_255_1_w255 gcd_1000_1_w1023 &&
  node docs/discovery/bench_ol_det/gen_det.mjs && node docs/discovery/bench_ol_det/nuxmv.mjs`. Variants:
  `SIDES=deti,detn,detr ENGINES=bdd,ic3 OUT=<name>.json node docs/discovery/bench_ol_det/nuxmv.mjs <ids>`.

## 3. Files read

Whole: `frontend/src/model/objectLayer/olToSmv.ts` (498 lines), `frontend/src/model/opsem/opsemSmv.ts` (14), the
efficiency report, `docs/discovery/bench_jjsem/nuxmv.mjs` and `build.mjs`. Windows: `opsemCompile.ts` 100-130, 236-250,
625-828; `olFlatten.ts` 101-115, 555-585; `olNucleus.ts` 105-125; `counterexample.ts` 40-130, 155-200;
`olSmvExport.ts` 14-19; `simBridge.ts` 2450-2472; `SimulationPanel.tsx` 1165-1192; `tiny.oracle.test.ts` 60-75, 326-338;
`docs/decisions.md` R-OL-18, R-OL-19 (8815-8823); spec §9.2 (214-240). Everything else was grepped (`file:line` below).
Not read: `olNucleus.ts` beyond 125, `fromDcnRun.ts`, `fromCompiledNet.ts`, `fromTlm.ts` (except grep), `olVerify.ts`
beyond its imports and the `exportOlSmv` call.

## 4. The emission map, front ends and oracles

### 4.1 Where each piece is produced (read)

| piece | olToSmv.ts | note |
|---|---|---|
| `sel` name, `idle` constant, instance constants | 293, 298, 309 | Interleave only |
| `any_enabled` | 296, 440 | `disj` of every `en_*` |
| `halt_<inst>` per instance | 318-347 (values, domain halts 328-329, `haltWhen` 333, A2 post-state 335-341, explicit `halt` 343), 346 (name), 441 (DEFINE) | Interleave; under Sync the same conditions become `halting` (348, 363-374, 442) |
| `en_<inst>` | 377-390, 438 | `ev` conjunct when the program has events |
| `IVAR sel` | 425 | `{<instances>, idle}` |
| `halted` VAR | 432 | always |
| `INIT ... & !halted` | 446 | always |
| `TRANS case sel = ...` with frame conditions | 448-465 | per branch `!halted & en & next(halted) = halt & next(v) = (halt ? v : e)`; frame at 458; `idle` 464-465 |
| Sync `ASSIGN` | 466-475 | `case halted [| halting] : v; en & G : e; ...; TRUE : v; esac`, `next(halted) := stop` |
| `INVARSPEC !halted` | 477 | always |
| W6 obligations | 478-484 | Sync only (`olFlatten.ts:565`) |

The Sync `ASSIGN` (466-475, built by `syncBranches` 350-362) already has the shape the proposal needs. Once at most
one operation is enabled, a Sync step and an Interleave step coincide.

### 4.2 Front ends and their oracles (read, grep)

| front end | entry | oracle(s) | what is pinned |
|---|---|---|---|
| Petri / compiled net | `fromCompiledNet.ts:481` | `smvOracle.test.ts` (+ `npm run oracle:smv`), `olToSmv.test.ts`, `fromCompiledNet.test.ts` | sha256 of each golden (`smvOracle.test.ts:328`); byte-equal goldens `fixtures/*.smv` (`olToSmv.test.ts:34`, `fromCompiledNet.test.ts:66`); text fragments with `sel` (`olToSmv.test.ts:83`, `fromCompiledNet.test.ts:214`) |
| DCN | `fromDcnRun.ts:741` | `fromDcnRun.test.ts`, `fromDcnRun.oracle.test.ts`, `.pipe.oracle`, `.bench.oracle` | byte goldens `fixtures/dcn/*.smv` (`fromDcnRun.test.ts:61`); sha256 per `.smv` (`fromDcnRun.oracle.test.ts:308`), reachable-set hash (364) |
| TLM | `fromTlm.ts` → `olToSmv` (`fromTlm.test.ts:32`) | `fromTlm.test.ts` | sha256 in `fixtures/nuxmv-oracle.json` (142-173) |
| JjSem | `opsemSmv.ts:13`; **in the app**, `olVerifyModel` → `exportOlSmv` → `olToSmv` (`olVerify.ts:57`, `olSmvExport.ts:15`), not `opsemToSmv` | `tiny.oracle.test.ts`, `tiny2.oracle.test.ts`, `opsemCompile.test.ts` | sha256 of 3 `.smv` + reachable hash in `opsem-oracle.json` (`tiny.oracle.test.ts:337`, 367); tiny2 verdicts only; `opsemCompile.test.ts:254,260` match the `INIT` and `terminated` lines, which the design keeps |
| all | `olNucleus.ts:113` | — | calls `olToSmv` only for its defects |

Under the default proposal (JjSem only, behind a fact the other front ends never set) every oracle of Petri, DCN and TLM
stays byte-identical, and so does every fixture under `objectLayer/__tests__/fixtures/`. **The only stored oracle to
rewrite is `opsem/__tests__/fixtures/tiny/opsem-oracle.json`** (3 sha256 for gcd.tiny, gcd_free.tiny, overflow.tiny).
Its reachable hashes should not move: `halted` and the state variables stay, and `sel` was an IVAR, which the `-v`
listing does not print. That is a prediction, checked in §7 on three other programs.

### 4.3 The counterexample reader reads `sel` from the trace's inputs (read, then probed)

`counterexample.ts:118-120`: `for (let i = 0; i < t.inputs.length; i++) { ... r.selectorOf(t.inputs[i].sel)`, and
`parseSmvTrace` fills `inputs` only from `-> Input:` blocks (`:76`, `:80`). A model without IVARs prints no `Input`
block, so `t.inputs.length === 0`, the loop never runs, and `olCounterexampleScenario` (`:165`) returns `ok` with **no
step**. `selectorOf`'s throw (`:182` «a step has no sel») is never reached. This is the path of the simulator's witness
replay for JjSem (`SimulationPanel.tsx:1187` → `simBridge.ts:2470`) and of the paste dialog (`simScenarios.ts:123`).

Probe (`count1000.det.smv` with `INVARSPEC count_i < 3`): nuXmv prints the state `DEFINE sel` in every `State`
block, delta-encoded (`sel = count_r2_t4`, then `count_r1_t8`, ...). `parseSmvTrace` keeps every `name = value`, so
`states[i].sel` names the instance that fires from state i. `olVerify.ts:106` calls it without a `keep` filter. Phase 2
therefore reads `states[i].sel` when the trace has no inputs, and iterates over `states.length - 1`.

### 4.4 ψ (R-OL-17), quiescence, halting

ψ is emitted only by the DCN front end (`fromDcnRun.ts:21`, `:713`, `:722`); JjSem emits none. Even so, the count is
unchanged under the design. ψ windows count committed configurations, i.e. state-to-state steps of the `.smv`. Under
determinism today's model and the `ASSIGN` model have the same successor for every state: one firing when one `en`
holds; the stutter when none holds (today the `idle` branch, `(halted | !any_enabled)`; in the design the `TRUE : v`
arms); the halting step with every variable kept and `halted` set (today `next(halted) = halt_a` with `(halt_a ? v : e)`;
in the design `halted | halting : v` and `next(halted) := halted | halting`); and the absorbing stutter after it. Same
Kripke structure on the state variables, so the same k-windows, and the halting step counted once, none after.

## 5. Determinism: what the compiler knows

**Read.** `compileOpsem` collects each rule instance's guard and effects in `dyn` (`opsemCompile.ts:634-650`, exported
as `OpsemCompileResult.dyn`, `:116`), then calls `nondeterminism` (`:662`, body `:767-803`). That check:

- groups the operations **by M1 object** (`byObject`, `:635`, `:650`) and compares only pairs **on the same object**
  (`:782-786`). Two instances on different positions are never compared;
- enumerates every valuation of the variables the two guards read (`:787-788`, `overlap` `:805-821`), over the whole
  domain (`pc` all literals, ranges all values), not over the reachable states;
- gives up above `OPSEM_ENUMERATION_BOUND` = 65536 valuations (`:243`, `:793-795`, warning `nondeterminism-undecided`);
- reports a **warning**, never an error (`:798`). A nondeterministic program still compiles with `ok: true`, and
  `stepMode` is always `interleave` (`:669`).

So the absence of the warning is **a sufficient condition, by exhaustive enumeration, but only within one object**.
It is stronger than reachable-state determinism within that object (every valuation, not only reachable ones), and it
says nothing across objects. In every Tiny program measured, each guard carries the conjunct `pc = <own position>`
(`en_gcd_r2_t6 := ((gcd_pc = s_t6) & ...)`), so cross-object pairs are disjoint. That is a property of how
`tiny.opsem` is written, not something the compiler checks.

**What a Phase 2 adds (design).** A global fact, `deterministic`, true when **every** pair of operations (all objects)
is proved disjoint:
1. syntactic first: both guards have a top-level conjunct `pc = <pos>` (`OpsemDyn` `bin '&'` spine with a
   `bin '='` of `{k:'pc'}` and `{k:'pos'}`, `opsemCompile.ts:27-35`) with different literals. That is disjoint, with no
   enumeration;
2. otherwise the existing `overlap` enumeration under the same bound;
3. one undecided or overlapping pair makes the fact false. That is never an error: the program keeps today's emission.

That is a proof over all valuations, hence a sufficient condition for «at most one enabled operation in every
reachable state», not a necessary one: guards that overlap only in unreachable states lose the optimisation and stay
correct. For Tiny the pairs are O(ops²): 253 for for4.tiny (23 ops), all decided by step 1.

**Passing it additively.** Two ways:
- (A) an optional `OlProgram.deterministic?: boolean` (`olTypes.ts:24`, optional property: rule 11), copied by
  `olFlatten` into an optional `OlFlatProgram.deterministic` (`olFlatten.ts:101-115`, and the return at `:611`), set by
  `compileOpsem` at `:666-683`. Every path reaches it: `olVerifyModel` spreads the program (`olVerify.ts:57`
  `{ ...program, properties }`), `exportOlSmv` and `opsemToSmv` pass it through, and R-OL-1 («the `.smv` is a
  function of the program alone») still holds.
- (B) an options argument `olToSmv(program, { deterministic })`. Smaller in `olTypes`, but the app's JjSem path does
  not go through `opsemSmv.ts` (§4.2). It would have to thread through `exportOlSmv`, `olVerifyModel` and
  `simBridge.olVerifyRequest` (`simBridge.ts:2419`, 2433), and R-OL-1 would then read «a function of the program and an
  option».

Recommended: (A).

## 6. The design (not code)

Precondition, checked in `olToSmv`: `stepMode = interleave`, `deterministic = true`, no events, no inputs, no
operation parameters (otherwise an `en` can read an `IVAR`). A program that sets the fact without meeting the
precondition is refused with a defect (`deterministic-inputs`), never silently printed the other way. Text, against
today's:

```
CONSTANTS <inst_1>, ..., <inst_n>, idle;      -- new: without the IVAR the instance constants have no declaration
VAR      <state vars>; halted : boolean;      -- unchanged
DEFINE   en_* ; any_enabled ; halt_* ; terminated     -- unchanged
         halting := (en_a & halt_a) | ...;    -- when some instance has a halting condition (Sync's name, olToSmv.ts:374)
         sel := case en_1 : inst_1; ...; en_n : inst_n; TRUE : idle; esac;   -- a state DEFINE, for the trace reader
INIT     unchanged
ASSIGN   next(v) := case halted | halting : v; en_a : e_a; ...; TRUE : v; esac;   -- one per state var, writers only
         next(v) := v;                          -- a variable no instance writes (e.g. gcd.tiny's free `even`)
         next(halted) := halted | halting;
INVARSPEC !halted; specs                        -- unchanged
```

- The namespace is unchanged: `sel` stays registered as `fixed` (`:293`), now naming a `DEFINE`. The instance
  constants keep their `instance` kind. `CONSTANTS` is needed because nuXmv refuses a symbolic constant that no type
  declares. The first probe failed exactly so: `"count_r1_t8" undefined in definition of sel`.
- Interleave quiescence (nothing enabled, not halted) is the `TRUE : v` arm, so the relation is total by construction,
  as under Sync. Termination (`pc = done`) is the same case.
- `haltUnless` (A2) keeps Interleave's per-instance post-state substitution (`:335-341`), folded into `halt_a`, so into
  `halting`. Sync's variant (`:363-373`) is not reused: under determinism they agree on the states, but the text would
  change for no gain.
- Writes with their own guard (`guarded`, `:204-207`) keep their `(G ? e : v)` value in the arm.
- Code reuse: the arms are `syncBranches` (`:350-362`) without the `w.guard` conjunct, and the `stop` arm is
  Sync's (`:467`).
- Opt-in: only JjSem sets the fact. Petri nets and DCN are not sequential: Interleave there means a real choice
  between enabled transitions, and the fact would be false. TLM programs run under Sync. Their emission, and so their
  oracles, stay as they are.
- Halt form: `det` above; the alternatives are `deti` (the halt inside the arm) and `detr` (no `halted`, admissible
  only where no write can leave its range and there is no `halt`, `haltWhen` or `haltUnless`). §7 measures all three,
  and none of them pays (Q1).

## 7. Measures

### 7.1 Table (measured; ratio = variant / gen, same row)

`gen` is today's emission. Verdicts are `TF` (holds, fails), as expected, on every run that finished. The
reachable-state count and diameter are equal on every BDD run, and the reachable **sets** of `gen` and `det` are equal
by hash on all three programs (`results/benchDetR.txt` lines 7-12: count1000 2002 `e2b38b87...`, gcd_255 764
`378708b1...`, gcd_1000 2999 `23ac9a17...`). `detr` has no `halted`, so its set is not hashed against `gen`; its count
and diameter are equal.

| program | variant | BDD ms | ratio | peak nodes | ratio | BDD vars | RSS MB | IC3 ms | ratio |
|---|---|---|---|---|---|---|---|---|---|
| count1000 | gen | 278 | 1 | 74606 | 1 | 29 | 35.6 | 10127 | 1 |
| | det | 476 | 1.71 | 70518 | 0.95 | 27 | 35.4 | 24500 | 2.42 |
| | deti | 536 | 1.93 | 70518 | 0.95 | 27 | 35.3 | 30148 | 2.98 |
| | detr | 338 | 1.22 | 57232 | 0.77 | 25 | 34.8 | 19312 | 1.91 |
| gcd_255_1_w255 | gen | 507 | 1 | 142058 | 1 | 44 | 36.9 | 8223 | 1 |
| | det | 994 | 1.96 | 195202 | 1.37 | 41 | 41.5 | 7810 | 0.95 |
| | deti | 974 | 1.92 | 285138 | 2.01 | 41 | 44.7 | 4835 | 0.59 |
| | detr | 691 | 1.36 | 131838 | 0.93 | 39 | 37.8 | 4773 | 0.58 |
| gcd_1000_1_w1023 | gen | 42842 | 1 | 1642354 | 1 | 52 | 95.1 | > 120 s | - |
| | det | 70606 | 1.65 | 2541714 | 1.55 | 49 | 155.4 | > 120 s | - |
| | deti | 97197 | 2.27 | 3982734 | 2.43 | 49 | 208.5 | not run | - |
| | detr | 38096 | 0.89 | 1603518 | 0.98 | 47 | 119.5 | not run | - |

`reach` engine (one run each, `print_reachable_states -v`): count1000 gen 122 ms, det 164; gcd_255 gen 435, det 1465;
gcd_1000 gen 31483, det 110168. In the first run the det side of gcd_1000 timed out at 120 s.

Against the efficiency report's hand models (its Table B, measured in another session under load 5 to 9; **read**):
the peak nodes and BDD variables of `detr` are those of the hand models, exactly on count1000 (57232, 25) and gcd_255
(131838, 39), and within 0.13 % on gcd_1000 (1603518 vs 1605562, 47).

### 7.2 What the variants say

- **Removing `sel` alone costs time.** `det` and `deti` have 2 to 3 fewer BDD variables and still run 1.65x to 2.27x
  slower in BDD, with up to 2.4x the peak nodes on gcd_1000. Where the halt test sits matters little in BDD: `det`
  (halt as the first arm) against `deti` (halt inside each arm). It matters in IC3 on gcd_255 (0.95 against 0.59), in
  the other direction on count1000. The `case` over the `halting` disjunction in every `next(v)` ties every variable
  to every halt condition. A hypothesis, not measured further: the relational `TRANS` lets nuXmv's clustering keep
  each branch's arithmetic apart.
- **`detn` does not load.** Without `halted` and without the range guard, nuXmv refuses the model before any check:
  `cannot assign value 1001 to variable count_i` (gcd: `-128`, `-512` to `gcd_a`). It checks an `ASSIGN`'s range over
  every state, reachable or not. In the `ASSIGN` form, the halt arm or a guard is not optional: it is what keeps the
  assignment in range. Any deterministic emission must keep it.
- **`detr` is the hand model's BDD, and still not a robust gain.** BDD 0.89x on the largest case, 1.22x and 1.36x on
  the others. IC3 0.58x on gcd_255, 1.91x on count1000. It also drops `halted`, which changes semantics on a program
  that can leave its range (overflow.tiny halts today; under `detr` the step would stutter). It is admissible only
  behind a static proof that no write leaves its range, the efficiency report's §5.2 cause 2.
- **Load.** The `gen` rows ran first, under the heaviest load (1-minute average 21.55 at 02:18). The variants ran
  later, under lighter load (8.56 to 4.61). A load drop favours the variants, so the slowdowns of `det` and `deti` are
  not a load artefact. The two `detr` gains (0.89x, 0.58x) are within what that drop can explain.

## 8. Risks (of a Phase 2, if one is wanted anyway)

1. **A wrong fact is a silent under-approximation.** With two operations enabled, the `case` takes the first, which
   drops behaviours (the same «first writer» effect as ticket #1111 under Sync). The fact must be set only on a proof
   (§5); a W6-style `INVARSPEC !(en_a & en_b)` per non-syntactic pair would make a wrong claim visible, at the cost
   of extra rows in `olVerify`'s plan.
2. **The witness reader returns an empty scenario without any error** on a model without `IVAR` (§4.3). It must change
   in the same commit as the emission.
3. **«Export to nuXmv…» changes for JjSem models.** Users who keep exported `.smv` files see a different text. The
   names header (`olSmvExport.ts:18`) keeps `sel` as `fixed`.
4. **Oracle churn**: `opsem-oracle.json` (3 sha256), `npm run` of the tiny oracle with nuXmv installed.
5. **The measured effect is negative or nil** (§7), so the change would add a second emission path to a critical
   shared back end for no verified gain.

## 9. Files a Phase 2 would touch (if Q1 goes against the recommendation)

`frontend/src/model/objectLayer/olTypes.ts` (optional `deterministic`), `olFlatten.ts` (carry it), `olToSmv.ts` (the
emission of §6), `counterexample.ts` (`traceSteps` reading `states[i].sel`), `frontend/src/model/opsem/opsemCompile.ts`
(the global check of §5), tests in `objectLayer/__tests__/olToSmv.test.ts`, `counterexample.test.ts`,
`opsem/__tests__/opsemCompile.test.ts`, and `opsem/__tests__/fixtures/tiny/opsem-oracle.json` regenerated. That is 9
files, over rule 19's 5, so a split: (a) the fact in the compiler, (b) the emission plus the reader. `olNucleus.ts` is
unchanged: it already runs the step the design prints.

## 10. Questions for Alfonso

1. Implement the deterministic emission? Measured: `det` 1.65x to 1.96x slower in BDD; `detr` equal to the hand
   model's BDD structure but no robust gain, and admissible only without `halted`.
   Recommended: no; close efficiency-report Q2 as measured-negative and keep today's emission; bench and report stay
   as the evidence.
2. Investigate the efficiency report's remaining BDD gap against the hand models (1.6x to 1.9x there, 0.89x to 1.36x
   here against a hand-structured `detr` in the same session)? Recommended: only within the idle rerun the efficiency
   report already owes (its Q3), adding `detr` as a third side; no separate lane.
3. Harden the witness reader now, independent of this design: refuse (rather than return empty) a trace of an
   Interleave program with more than one state and no `Input` block? Today's emission always has `IVAR sel`, so this
   cannot happen yet. Recommended: yes, as a low-priority ticket; a one-line guard in `traceSteps` with its test.
4. Keep the global determinism fact of §5 as a compiler output anyway (useful to the pc-indexed nucleus of
   P-2026-12-13-0145, which needs «at most one enabled» to stop at the first hit)? Recommended: decide inside that lane,
   not here; the syntactic `pc`-literal check of §5 is what it would reuse.
