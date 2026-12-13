# Discovery 2026-12-13: how efficient is a language specified with JjSem

- Prompt-ID: P-2026-12-13-0115 (`docs/prompts/claude_2026-12-13_0115_prompt_jjsem_efficiency_discovery.md`)
- Session: bdf04e86 (chat C-2026-12-13-0108, lane-run unattended)
- Tree: `~/jjodel-w-jjsembench`, branch `jjsem-efficiency-discovery`, HEAD at start `ce18e25ef`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream re-reads
  the real files. Every number below was **measured** in this phase on `ce18e25ef` unless tagged **read**.

## 1. Objective and hypotheses

The only evidence about JjSem was correctness (`tiny.oracle.test.ts`). This phase measures its cost on two axes: A,
execution of Tiny programs compiled from JjSem on the OL nucleus against the hand-written reference interpreter of the
oracle test; B, nuXmv on the `.smv` of `opsemToSmv` against a hand `.smv` of the same programs.

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The nucleus dispatches on the program counter | **falsified**: it evaluates the guard of every operation, twice per step (§3.1) |
| H2 | An `eval` declaration spreads sub-expression evaluation over intermediate positions (micro-steps) | **falsified**: `eval` is unrolled at compile time into one expression; one source statement = one nucleus step in Tiny form 1 (§3.2) |
| H3 | Execution overhead is dominated by micro-steps | **falsified**: there are none in form 1; tiny4 adds one step per `Block` entry, 1.5 to 15 % (§4.3) |
| H4 | Execution overhead is dominated by JjEL interpretation and the guard scan | **holds** (§5.1) |
| H5 | The generated `.smv` costs nuXmv much more than a hand model | **falsified**: BDD 0.6x to 1.9x the hand time, same reachable sets, peak nodes 1.0x to 2.0x, same verdicts; IC3 0.7x to 1.4x (§4.4) |

## 2. Machine, load, method

- Apple M3, 8 cores, 24 GiB, macOS 26.2, node v23.3.0, nuXmv 2.2.0 (`~/.local/bin/nuXmv`).
- Load average (`uptime`): before bench A (first full run, 01:14) 5.87 / 7.60 / 7.01, after it 8.69; the bench A run
  reported here (second full run, adds the production split) ended at 01:16 with 7.17 / 7.73 / 7.17, which is also the
  reading before bench B; after bench B (01:25) 4.87 / 6.06 / 6.54. Other lanes were running: the machine was loaded.
  The two bench A runs differ by up to ~30 % in absolute time; the ratios moved by less (e.g. production/reference
  count1000 14.1 then 15.4).
- Bench A: `docs/discovery/bench_jjsem/build.mjs` slices the nucleus driver (`toJjel` .. `nucleusSuccessors`) and the
  reference interpreter (`tinyReference`) out of `tiny.oracle.test.ts` **verbatim**, between fixed markers, bundles
  `bench.ts` with the esbuild of `frontend/node_modules`, runs it with node. Each measure: one warm-up (two calls),
  then median of 5 samples, each sample repeating the call until it lasts at least 20 ms (ms per call reported).
  Compile phases measured separately. Every executor's final state is checked equal to the reference's, and the step
  counts of all executors equal, or the bench throws.
- Bench B: `docs/discovery/bench_jjsem/nuxmv.mjs`, nuXmv under `/usr/bin/time -l` (max RSS; `print_usage` prints
  "Usage statistics not available" on this build), 120 s timeout, median of 3 wall times (one run above 30 s). BDD:
  `go; compute_reachable; print_reachable_states; check_invar; print_bdd_stats`. IC3: `go; build_boolean_model;
  check_invar_ic3` (IC3 was available for every invariant; no BMC fallback needed).
- Raw output: `docs/discovery/bench_jjsem/results/benchA.txt`, `benchA.json`, `benchB.txt`.

Reproduce, from the repo root: `node docs/discovery/bench_jjsem/build.mjs && node docs/discovery/bench_jjsem/hand/gen_hand.mjs && node docs/discovery/bench_jjsem/nuxmv.mjs`.

## 3. Files read and what they say

Files read (windows only where stated): `frontend/src/model/opsem/__tests__/tiny.oracle.test.ts` (whole, 438 lines),
`tinyFixture.ts` (whole), `frontend/src/model/objectLayer/olNucleus.ts` 40-430, `frontend/src/model/opsem/opsemSmv.ts`
(whole), `frontend/src/model/opsem/opsemCompile.ts` 20-69, 93-124, 185-216, 398-419 and the export outline,
`frontend/src/model/objectLayer/olToSmv.ts` 420-469, `olFlatten.ts` export outline, the fixtures `tiny/tiny.opsem`,
`tiny/tiny.ebnf`, `tiny/*.tiny`, `tiny/memo7.smv`, `tiny4/tiny4.opsem`, `tiny4/tiny4.ebnf`, `tiny4/for4.tiny`,
`tiny3/loop3.tiny`, `tiny2/gcd2.tiny`, `opsemDesugar.test.ts` 614-653 (how tiny4 is loaded),
`docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md` §7 (213-226). Not read: `opsemDesugar.ts`,
`olSmvExport.ts`, the memo of D1 to D5, the nuXmv spec, the fragment-form discovery; `olFlatten.ts` and
`olToSmv.ts` only in the windows above.

### 3.1 The nucleus scans every guard, twice per step (read, then measured)

`olNucleus.ts:325-334`, the candidate selection:

> `/** The enabled instances of `cfg`, in program order, with every guard asked. */` ...
> `for (const op of p.operations) { if (!accepts(op, cfg.event)) continue; const outcome = g(idOf(op), cfg.event, access);`

`candidates()` calls it (`olNucleus.ts:340` `const { ids, evaluated } = enabled(cfg, g);`) and `step()` calls it
again (`olNucleus.ts:349` `const { ids, evaluated } = terminal ? { ids: [], evaluated: [] } : enabled(cfg, g);`).
Both also call `terminated()` (`olNucleus.ts:339`, `348`), which evaluates `terminatedWhen` first
(`olNucleus.ts:313`). No index by `pc` exists in the file (whole function body read, 112-429). The oracle's driver
does the same scan (`tiny.oracle.test.ts:133` `const ops = p.operations.filter(op => enabled(op, s));`). The
simulator reaches `olNucleus` through `components/editor-v2/sim/simBridge.ts:855` (read: `/** `olNucleus`
(model/objectLayer/olNucleus.ts). */`), so this is the production path.

Each evaluation builds a fresh context and registers the bit-vector constructors (`olNucleus.ts:166-168`
`const context = new EvaluationContext(ctx); registerBitVectorConstructors(context); return EVALUATOR.evaluate(b.ast, context);`).
The AST rebinding is cached per expression (`olNucleus.ts:128-131`, a `WeakMap`); the oracle's driver rebinds on
every call (`tiny.oracle.test.ts:95-98` `bindLeaves(e, s, bindings)` then `new JjelEvaluator()`).

### 3.2 `eval` is atomic (read, then measured)

`opsemCompile.ts:401-415`: `eval(x)` selects the equation of `x`'s class and evaluates its body at compile time,
memoised per object (`const key = `eval|${arg.id}`; const memo = this.evalMemo.get(key); if (memo) return memo;`).
The result is an `OpsemDyn` expression inlined in the guard or the effect; memo §7 (read, line 221-223): "For `gcd`,
`eval` of the `while` condition gives `not (self.[a] == self.[b])`". The generated `.smv` confirms it:
`en_gcd_r2_t6 := ((gcd_pc = s_t6) & !(gcd_a = gcd_b));` (generated `gcd_12_8_w15.smv`). No intermediate position:
`pcValues` equals the number of statements plus `done` in every program (§4.1).

### 3.3 The shape of the generated `.smv` (read)

`olToSmv.ts:425` `ivars.push(`sel : {${[...p.operations.map(instanceName), 'idle'].join(', ')}};`)`, `:432`
`lines.push(`  ${HALTED} : boolean;`)`, `:449-465` a relational `TRANS` as a `case` over `sel` with explicit frame
conditions (`:458` `if (!w) { parts.push(`next(${name}) = ${name}`); continue; }`) and an `idle` case. The hand
models use `ASSIGN` per variable (memo §7 style), no `sel`, no `halted`.

## 4. Results

### 4.1 Workload and structural counts (measured)

Dialect: Tiny form 1 (`tiny/tiny.ebnf`, `tiny/tiny.opsem`) for every program the reference interpreter runs (it
knows only Skip, While, If, Assign: `tiny.oracle.test.ts:229-243`); tiny4 (`tiny4.ebnf`, `tiny4.opsem`, the richest,
with Block, For, Break, Continue) for the nested-loop variants and `for4.tiny`, JjSem side only. Integer domain:
not a parameter of the language; each `var` declares its own range `lo..hi` (`tiny.ebnf` `RangeType ::= [lo=INT]
[".." hi=INT] ["=" init=INT]`). B is measured at widths 0..15, 0..255, 0..1023 for gcd and 0..10/100/1000 for count.

Programs: `countN` = `i := 0; while (i < N) i := i + 1`, N in {10, 100, 1000}; `gcd_a_b_wH` = gcd.tiny without the
unused `even`, initial values a, b over `0..H`; `gcd.tiny` verbatim (with the free `even`); `nest_NxM` = while i < N
{ j := 0; while j < M j := j + 1; i := i + 1 }, in form 1 and in tiny4 (`.t4while`), and as two nested `for`
(`.t4for`, inner body `set i := i`); `for4.tiny` verbatim.

| program | objects | pc values | flat ops | `.smv` state bits + `sel` bits | `.smv` lines | steps | source stmts executed | steps per class |
|---|---|---|---|---|---|---|---|---|
| count10 | 11 | 3 | 3 | 7 + 2 | 48 | 21 | 21 | While 11, Assign 10 |
| count100 | 11 | 3 | 3 | 10 + 2 | 48 | 201 | 201 | While 101, Assign 100 |
| count1000 | 11 | 3 | 3 | 13 + 2 | 48 | 2001 | 2001 | While 1001, Assign 1000 |
| gcd.tiny | 24 | 5 | 6 | 13 + 3 | 89 | 7 | 7 | While 3, If 2, Assign 2 |
| gcd_12_8_w15 | 22 | 5 | 6 | 12 + 3 | 81 | 7 | 7 | While 3, If 2, Assign 2 |
| gcd_15_1_w15 | 22 | 5 | 6 | 12 + 3 | 81 | 43 | 43 | While 15, If 14, Assign 14 |
| gcd_240_18_w255 | 22 | 5 | 6 | 20 + 3 | 81 | 46 | 46 | While 16, If 15, Assign 15 |
| gcd_255_1_w255 | 22 | 5 | 6 | 20 + 3 | 81 | 763 | 763 | While 255, If 254, Assign 254 |
| gcd_1000_1_w1023 | 22 | 5 | 6 | 24 + 3 | 81 | 2998 | 2998 | While 1000, If 999, Assign 999 |
| nest_10x10 | 23 | 6 | 7 | 12 + 3 | 90 | 241 | 241 | While 121, Assign 120 |
| nest_30x30 | 23 | 6 | 7 | 14 + 3 | 90 | 1921 | 1921 | While 961, Assign 960 |
| nest_10x10.t4while | 26 | 7 | 8 | 12 + 4 | 99 | 251 | 241 | While 121, Block 10, Assign 120 |
| nest_30x30.t4while | 26 | 7 | 8 | 14 + 4 | 99 | 1951 | 1921 | While 961, Block 30, Assign 960 |
| nest_10x10.t4for | 29 | 8 | 9 | 12 + 4 | 109 | 342 | 342 | For 121, Assign 221 |
| nest_30x30.t4for | 29 | 8 | 9 | 14 + 4 | 109 | 2822 | 2822 | For 961, Assign 1861 |
| for4.tiny | 51 | 19 | 23 | 10 + 5 | 234 | 23 | 20 | Assign 9, If 5, For 3, Block 3, While 1, Break 1, Continue 1 |

Micro-steps per source statement: Tiny form 1, one Assign = 1 step, one test (While, If) = 1 step, one loop iteration
= 2 steps (test + body statements); the reference interpreter takes exactly the same steps (the oracle asserts equal
successors, and the bench asserts equal step counts). tiny4: a `Block` costs one extra step on entry (`rule Block k:
pc = k -> pc := entry(k.stmts)`); `For` costs nothing beyond its init, test and step, which are statements. Flat ops
= rules instantiated at their positions (Assign 1, While/If/For 2, Block/Break/Continue 1).

### 4.2 Table A: execution (measured, medians; stmts/s = source statements executed per second)

Executors: **reference** = `tinyReference` of the oracle (hand-written, dispatch on `pc`); **production** =
`olNucleus` (`candidates` + `step`, as the simulator drives it); **driver** = the oracle's nucleus driver
(`nucleusSuccessors`); **dispatch** = the driver's `enabled`/`fire` restricted to the operations at the current
`pc` (fix estimate, bench only); **dyn** = dispatch on `pc` with the compiler's own `opsemDynEval` tree-walker over
the same compiled guards and effects instead of JjEL (fix estimate, bench only).

| program | reference ms | production ms | driver ms | dispatch ms | dyn ms | reference stmts/s | production stmts/s | production / reference | driver / reference | dyn / reference |
|---|---|---|---|---|---|---|---|---|---|---|
| count10 | 0.01 | 0.19 | 0.78 | 0.35 | 0.01 | 2.22 M | 113 k | 19.6 | 82.2 | 0.63 |
| count100 | 0.07 | 1.29 | 5.20 | 2.44 | 0.02 | 2.82 M | 156 k | 18.1 | 73.0 | 0.32 |
| count1000 | 0.74 | 11.38 | 42.58 | 26.57 | 0.24 | 2.71 M | 176 k | 15.4 | 57.7 | 0.33 |
| gcd_15_1_w15 | 0.02 | 0.47 | 1.76 | 0.60 | 0.01 | 1.83 M | 91 k | 20.1 | 75.0 | 0.32 |
| gcd_240_18_w255 | 0.02 | 0.36 | 1.54 | 0.54 | 0.01 | 1.97 M | 129 k | 15.2 | 65.7 | 0.29 |
| gcd_255_1_w255 | 0.39 | 7.89 | 28.37 | 10.10 | 0.12 | 1.97 M | 97 k | 20.4 | 73.1 | 0.32 |
| gcd_1000_1_w1023 | 1.45 | 25.87 | 102.18 | 41.37 | 0.49 | 2.07 M | 116 k | 17.9 | 70.6 | 0.34 |
| nest_10x10 | 0.10 | 2.21 | 12.59 | 3.27 | 0.03 | 2.31 M | 109 k | 21.2 | 120.7 | 0.31 |
| nest_30x30 | 0.94 | 15.95 | 91.43 | 23.13 | 0.23 | 2.05 M | 120 k | 17.0 | 97.5 | 0.24 |
| nest_30x30.t4while | - | 19.62 | 83.56 | 21.00 | 0.22 | - | 98 k | - | - | - |
| nest_30x30.t4for | - | 28.34 | 121.92 | 25.88 | 0.30 | - | 100 k | - | - | - |
| for4.tiny | - | 0.54 | 3.04 | 0.28 | 0.00 | - | 37 k | - | - | - |

The ratios are per source statement and per step alike (form 1 has no micro-steps). Summary: the production nucleus
runs a JjSem Tiny program **15x to 21x slower** than the hand-written reference interpreter, the oracle driver 58x to
121x; the same compiled semantics run by a pc-dispatching tree-walker is **1.6x to 4x faster** than the reference.

Production split (µs, one call on the initial configuration): `candidates()` 2.1 (count, 3 ops), 3.6 to 4.3 (gcd, 6
ops), 4.9 to 6.1 (nest, 7 ops), 10.9 (for4, 23 ops); `step()` 2.7 to 3.1, 4.0 to 5.2, 4.7 to 4.8, 11.6; one guard
alone 0.25 to 0.64. A step is `candidates` + `step` ≈ two full guard scans plus the effects; the effects and the state
copy are the remainder, ≤ ~1 µs.

Compile time (constant in N): parse 0.06 to 0.35 ms, `compileOpsem` 0.24 to 1.10 ms (fragment form `tiny4.frag.opsem`,
which goes through the desugarer: 0.53 to 0.94 ms, same order as the core), `olFlatten` ≤ 0.02 ms, `opsemToSmv` ≤ 0.11
ms. Amortised after ~100 to 200 production steps.

### 4.3 Micro-steps (measured)

Form 1: 0 extra steps. tiny4: `nest_30x30.t4while` 1951 steps for 1921 statements (+1.6 %), `nest_10x10.t4while` +4.1
%, `for4.tiny` 23 for 20 (+15 %, three `Block` entries in a 20-statement run). The `Block` step is a property of
`tiny4.opsem`'s `rule Block`, not of JjSem: a semantics where `entry(Block k) = entry(k.stmts)` would remove it.

### 4.4 Table B: verification (measured; ratio = JjSem / hand)

Both sides carry the same two INVARSPECs: count, `count_pc = done -> count_i = N` (holds) and `count_i < N` (fails);
gcd, `gcd_pc = done -> (gcd_a = g & gcd_b = g)` with g the gcd (holds) and `!(gcd_pc = done)` (fails). The
generated model's own `INVARSPEC !halted` is removed for these runs. **Verdicts agree on every run** (true, false on
both sides); reachable-state counts and diameters agree on every BDD run.

| program | reach / diam | BDD ms JjSem | BDD ms hand | ratio | peak nodes JjSem | peak nodes hand | ratio | BDD vars J/H | RSS MB J/H | IC3 ms JjSem | IC3 ms hand | ratio |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| count10 | 22 / 22 | 64 | 59 | 1.08 | 2044 | 1022 | 2.00 | 17 / 13 | 31.1 / 31.0 | 80 | 80 | 1.00 |
| count100 | 202 / 202 | 64 | 87 | 0.74 | 9198 | 6132 | 1.50 | 23 / 19 | 31.5 / 31.3 | 318 | 335 | 0.95 |
| count1000 | 2002 / 2002 | 291 | 155 | 1.88 | 74606 | 57232 | 1.30 | 29 / 25 | 35.5 / 34.4 | 11989 | 17534 | 0.68 |
| gcd_12_8_w15 | 8 / 8 | 88 | 85 | 1.04 | 4088 | 3066 | 1.33 | 28 / 23 | 31.4 / 31.1 | 147 | 124 | 1.19 |
| gcd_15_1_w15 | 44 / 44 | 76 | 67 | 1.13 | 5110 | 4088 | 1.25 | 28 / 23 | 31.4 / 31.1 | 155 | 109 | 1.42 |
| gcd_240_18_w255 | 47 / 47 | 292 | 506 | 0.58 | 104244 | 102200 | 1.02 | 44 / 39 | 35.1 / 36.5 | 1572 | 1875 | 0.84 |
| gcd_255_1_w255 | 764 / 764 | 395 | 462 | 0.85 | 142058 | 131838 | 1.08 | 44 / 39 | 36.8 / 37.7 | 8555 | 8026 | 1.07 |
| gcd_1000_1_w1023 | 2999 / 2999 | 35125 | 22483 | 1.56 | 1642354 | 1605562 | 1.02 | 52 / 47 | 85.2 / 118.0 | > 120 s | > 120 s | - |

JjSem side only (its `INVARSPEC !halted`, true everywhere): nest_10x10 BDD 70 ms / IC3 155 ms, nest_30x30 96 / 148,
nest_10x10.t4while 63 / 155, nest_10x10.t4for 72 / 133, for4.tiny 54 / 85, gcd.tiny 60 / 72 (reach 16 = 2 x 8: the
free `even` doubles the reachable set).

Below ~100 ms the times are nuXmv start-up (an empty-ish model costs ~55 ms here); the ratios there are noise. The
signal is in count1000 and gcd_1000: BDD 1.6x to 1.9x, IC3 0.68x (count1000) and 1.07x (gcd_255; gcd_1000 times out on both sides). Peak nodes converge to 1.0x as the data
dominate (the `a - b` arithmetic over 10-bit ranges), and stay ≤ 2x on the smallest models where the `sel` and
`halted` bits weigh most.

## 5. Where the overhead comes from

### 5.1 Axis A, causes ranked by measured effect

1. **JjEL interpretation of guards and effects (≈ 50x).** dispatch → dyn changes only the evaluator (JjEL to
   `opsemDynEval` on the same compiled expressions): count1000 26.57 → 0.24 ms (110x), gcd_1000 41.37 → 0.49 (84x),
   nest_30x30 23.13 → 0.23 (100x). In production one guard costs 0.25 to 0.64 µs (`olNucleus.ts:158-169`: a fresh
   `EvaluationContext` plus `registerBitVectorConstructors` per evaluation, then the generic AST walk). Against the
   cached-binding production path the gain is lower, but it is the first cost.
   Fix: compile each guard and effect once to a closure (or evaluate `OpsemDyn`/the flat expression with a small
   specialised walker) inside `olNucleus`, keeping JjEL as the oracle. Files: `frontend/src/model/objectLayer/olNucleus.ts`
   (and a new pure module for the closure compiler under `objectLayer/`). Estimate: production 15-21x → about 1-3x the
   reference (dyn measures 0.24-0.63x without domain checks, halts and the `SimState` maps).
2. **Guard scan, twice per step (scales with program size).** Production evaluates `2 x (ops + 1)` predicates per step
   (§3.1). The cost grows with the program, not the run: µs per production step 5.7 (3 ops), 8.6 (6 ops), 8.3 (7 ops),
   23.5 (for4, 23 ops). With the same evaluator, driver → dispatch saves 1.6x (count, 3 ops), 2.5x (gcd, 6 ops), 4.0x
   (nest_30x30, 7 ops), 11x (for4, 23 ops); dispatch evaluates 1.3 to 1.7 guards per step instead of all of them.
   Fix: index the operations by the `pc` literal their guard requires (the compiler knows it: `OpsemTrace.operations`
   gives the M1 id of each operation's position), evaluate only that bucket, and let `step()` reuse the enabled set of
   `candidates()` for the same configuration. Files: `olNucleus.ts` (index and memo), possibly `olFlatten.ts` or
   `opsemCompile.ts` to carry the `pc` literal per operation instead of re-deriving it. Estimate: 2x from removing the
   double scan alone; for a program of P statements the step becomes O(1) instead of O(P), so 4-10x on programs the
   size of for4 and growing with size.
3. **State copy and access objects (≤ ~1 µs per step, ~15 %).** `olNucleus.ts:393-398` copies the outer `Map` and the
   written object's `Map` per step, and `stateAccess` is built twice (`:366`, `:400`). Fix only after 1 and 2; same
   file. Estimate ≤ 1.2x.
4. **Micro-steps: none in form 1; `Block` entry in tiny4 (+1.6 % to +15 % steps).** A property of `tiny4.opsem`, not of
   the compiler. Fix in the semantics text (`entry(Block k)` jumping to the first statement), not in code; or a
   compiler pass that collapses positions whose only rule is an unguarded `pc := X` (files: `opsemCompile.ts`).
   Estimate ≤ 1.15x, and it would change the positions the simulator shows, which may be wanted.

The oracle's driver adds a fifth cause the production path does not have: `bindLeaves` rebuilds the AST on every
evaluation (`tiny.oracle.test.ts:95-98`); driver/production = 3.7x to 5.7x. It is a test driver; no fix proposed.

### 5.2 Axis B, causes ranked

1. **`IVAR sel` and the relational `TRANS` (BDD vars +4 to +5, peak nodes up to 2x on small models).** `sel` adds
   ceil(log2(ops + 1)) input bits (2 to 5 here) to every image computation; the `case` over `sel` is one relational
   cluster with explicit frame conditions. A sequential program needs no scheduler: every state enables at most one
   operation. Fix: when the compiler proves determinism (it already checks nondeterminism over `dyn`, the
   `OpsemCompileResult.dyn` comment) emit `ASSIGN next(v) := case en_op1 : e1; ...; TRUE : v; esac` without `sel`.
   Files: `olToSmv.ts` (a deterministic Interleave emission), `opsemSmv.ts` (pass the fact). Estimate: BDD vars to
   the hand count (≈ -4), peak nodes to ≤ 1.1x on small models; the large-model time gap (1.6x to 1.9x) is the part
   most likely to move, not measured.
2. **`halted` and the `halt_*` range checks (+1 state bit, +2 BDD vars).** Needed for programs that can leave their
   range (overflow.tiny); dead in count and gcd. Fix: drop `halted` when no write can leave its range (a static
   interval check), files `olToSmv.ts`. Estimate small, ≤ 1.1x.
3. **Unused free variables (2x reachable states).** gcd.tiny's `even` is never written and doubles the reachable set
   (16 vs 8). A program-level fact, not a JjSem cost; a cone-of-influence pass or nuXmv's own COI would remove it.

What the numbers do not show: IC3 is not slower on the generated model (0.68x to 1.42x, the large cases 0.68x and
1.07x), and both sides time out on gcd_1000 at 120 s: the difficulty is the program (a 2999-step diameter), not the
encoding.

## 6. Threats to validity

- **Load.** Load average 5 to 9 on 8 cores during both benches (other lanes running). Absolute times moved up to 30 %
  between two bench A runs; ratios moved less. A rerun on an idle machine is owed before any figure goes in print.
- **Warm-up and JIT.** One warm-up of two calls, then 5 samples of ≥ 20 ms; V8 tiering is not controlled
  (`--no-opt` not used). The sub-ms programs (count10, gcd_12_8) are repeated thousands of times per sample: their
  numbers measure a hot loop, not a cold first run.
- **The reference is not optimised either.** `tinyReference` walks `TextObject`s through `Map`s and spreads a `Vals`
  record of strings per step; dyn beats it 1.6x to 4x. "15x to 21x slower than hand-written" means slower than this
  interpreter, not than a tuned one. A tuned hand interpreter would widen the gap.
- **dyn and dispatch are estimates, not implementations.** They skip domain checks, halting and `SimState`; they only
  show where the time is.
- **B's hand models are one author's.** Written in memo §7's style with branch conditions on the arithmetic cases;
  a different hand encoding (e.g. one `TRANS` per statement) would move the hand side. The hand models also omit
  `halted`, which the generated side needs for overflow semantics: the comparison charges JjSem for a feature the hand
  model does not offer.
- **Bench B timings near 60 ms are start-up.** Only count1000 and the w255/w1023 gcd rows carry signal.
- **Files outside the TypeScript project.** `bench.ts` is bundled by esbuild, which does not type-check; the IDE flags
  it (no tsconfig covers `docs/`). It is a measurement script, not code of the app.

## 7. For the paper

The numbers allow us to claim that specifying Tiny in JjSem costs nothing at verification time beyond a constant
factor: on the same programs and properties, nuXmv gives the same verdicts and the same reachable sets on the
generated model, within 0.6x to 1.9x of a hand-written model's BDD time and 0.7x to 1.4x of its IC3 time. They also
allow us to claim that the compilation itself does not introduce micro-steps (`eval` is unrolled at compile time, one
source statement is one transition) and that the execution overhead of today's simulator, 15x to 21x against a
hand-written interpreter, is an artefact of the generic nucleus (JjEL interpretation and a guard scan), not of the
semantics, since the same compiled rules run 1.6x to 4x faster than the reference when dispatched on the program
counter. They do not allow any claim beyond Tiny-sized programs (at most 51 objects, 23 operations), on an idle machine,
or against an optimised hand interpreter or a tool that also generates code (K, PLT Redex, Rascal).

## 8. Questions for Alfonso

1. Implement the two execution fixes (pc-indexed guards with one scan per step; compiled closures instead of JjEL in
   `olNucleus`) as one lane on the object-layer front? Recommended: yes, pc-index first (smaller, keeps JjEL, gain
   grows with program size), closures second with the oracle as the guard.
2. Emit a deterministic `ASSIGN` model without `sel` when the compiler proves determinism? Recommended: yes, behind the
   existing nondeterminism check, and measure count1000 and gcd_1000 again; it touches `olToSmv.ts`, shared with the
   other OL front ends, so a Layer-style impact note first.
3. Rerun both benches on an idle machine before the paper uses any figure? Recommended: yes, same scripts, overnight,
   with `uptime` below 1.
4. Add a tuned hand interpreter (closures over a flat AST) as a second baseline, so the paper compares against the
   best hand code and not only the oracle's? Recommended: yes, small, in the bench only, not in `src/`.
5. Should tiny4's `Block` step stay (it is visible in the simulator) or should `entry(Block)` skip it? Recommended:
   keep it in the fixture; it is a choice of the language designer, and the report states its cost.

## Follow-up P-2026-12-13-0145: pc-indexed guards, one scan per step

What changed (`frontend/src/model/objectLayer/olNucleus.ts`, question 1, first half): a guard whose leftmost conjunct is
`v == 'lit'`, `v` an enum state variable, and that reads only state, is known false wherever `v` holds another string
(`and` short-circuits on its left operand). The designated `v` is the one most guards test that way, the `pc` of a JjSem
program; the other instances are residual and always asked. A skipped guard is recorded `false` in `evaluated`, so
candidates, labels and traces are unchanged. `step` reuses the scan of the `candidates` call on the same σ, event and
guard oracle. Option `positionIndex: false` turns the index off (tests compare). No enum position (Petri, DCN front
ends): the index is empty. Tests: `olNucleus.pcIndex.test.ts`, seeded 200-step walks equal with and without the index,
7 mutants of index and memo all killed.

Bench A, production nucleus, µs per step (production ms / steps; same scripts, `build.mjs count1000 gcd_1000_1_w1023
nest_30x30 for4.tiny`). Pair 2 ran back to back on the swapped file, so it is the comparable one.

| program | steps | pair 1 before | pair 1 after | pair 2 before | pair 2 after | pair 2 speedup |
|---|---|---|---|---|---|---|
| count1000 (3 ops) | 2001 | 5.17 | 3.02 | 5.57 | 2.39 | 2.3x |
| gcd_1000_1_w1023 (6 ops) | 2998 | 7.94 | 4.83 | 9.90 | 2.96 | 3.3x |
| nest_30x30 (7 ops) | 1921 | 8.79 | 2.94 | 11.83 | 3.01 | 3.9x |
| for4.tiny (23 ops) | 23 | 24.3 | 3.48 | 23.5 | 2.17 | 10.8x |

Load average (`uptime`, start and end of each run): pair 1 before 53.10 then 42.53, after 20.15 then 22.01; pair 2
before 17.94 then 16.27, after 16.27 then 13.52. Not idle (other lanes), so question 3 still stands. The cost per step
no longer grows with the program: 2.2 to 3.0 µs from 3 to 23 operations, against 5.6 to 23.5 before. Production over
reference in pair 2: count1000 15.5 to 4.4, gcd_1000 19.4 to 4.1, nest_30x30 25.5 to 5.4 (the reference times moved by
up to 50 % between runs; the ratios are indicative). The bench's split `cand` / `step` (one call repeated on σ0) now
hits the memo and reads 0.03 to 0.09 and 0.8 to 1.4 µs: it measures the cache, not a scan. Raw output kept outside
the repo in `.agent-logs/benchA-{before,after,before2,after2}.txt`; `results/` not overwritten.

## Follow-up P-2026-12-13-0310: guards and effects compiled once to closures

What changed (`frontend/src/model/objectLayer/olCompileExpr.ts`, wired in `olNucleus.ts`; question 1, second half):
each bound `pre`, write guard and right-hand side is compiled once per nucleus to a closure over its leaf values. The
closure calls the evaluator's own `applyBinaryOperator`, `isTruthy`, `callMethod`, `getProperty` and the registered
`bits`/`sbits`, so bit-vector width, wrap and defects are the evaluator's; the only inlined cases are two numbers (or two
primitives of one type for `==`/`!=`, two booleans for `and`/`or`). The leaves are still read all and in order before
any operator, so an absent input is the same defect. A node outside the subset keeps JjEL for that expression;
`OlNucleus.compiled` reports `{ expressions, fallbacks }`. Option `compiledExpressions: false` runs JjEL alone, the
oracle. Tests: `olNucleus.compiled.test.ts`, seeded 300-step walks compiled against interpreted over Tiny tiny..tiny4,
the pilots, the two lecture examples and the DCN pipe and bench, equal at every step; 5 of 6 mutants killed, the sixth
equivalent.

Bench A, production nucleus, µs per step (production ms / steps; `build.mjs count1000 gcd_1000_1_w1023 nest_30x30
for4.tiny`). "Before" is `olNucleus.ts` at `45c47349f` (pc index, interpreted expressions), swapped in for the run;
"after" is `24170b768`. The four runs went back to back: before, after, before, after.

| program | steps | pair 1 before | pair 1 after | pair 2 before | pair 2 after | pair 2 speedup | fallbacks |
|---|---|---|---|---|---|---|---|
| count1000 (3 ops) | 2001 | 3.65 | 1.91 | 2.75 | 1.61 | 1.7x | 0 of 8 |
| gcd_1000_1_w1023 (6 ops) | 2998 | 4.00 | 1.72 | 2.92 | 1.48 | 2.0x | 0 of 15 |
| nest_30x30 (7 ops) | 1921 | 3.49 | 2.09 | 2.97 | 1.54 | 1.9x | 0 of 18 |
| for4.tiny (23 ops) | 23 | 3.48 | 2.61 | 3.04 | 2.17 | 1.4x | 0 of 56 |

for4.tiny runs 23 steps in about 0.06 ms, at the bench's 0.01 ms resolution: its row is indicative only. One guard
evaluation alone (the bench's `guard` column) went from 0.37 to 1.00 µs to 0.08 to 0.28 µs, 3.5x to 6x: the 50x to
100x of §5.1 was measured on the evaluator alone, while the nucleus's guard still goes through the oracle and
`stateAccess` reads, which the closure does not remove. A step is no longer dominated by evaluation: what remains is
the step's own work (the σ′ maps, the label, the candidate set). Production over reference interpreter (ms over ms):
pair 1 count1000 5.1 to 3.5, gcd_1000 4.7 to 1.9, nest_30x30 3.8 to 3.1; pair 2 6.6 to 3.5, 4.5 to 2.3, 5.1 to 2.9
(for4 has no reference run). Load average (`uptime`): pair 1 before 45.62 then 36.20, after 36.20 then 30.74; pair 2
before 30.74 then 25.52, after 25.52 then 21.89. Not idle, so question 3 still stands. Raw output outside the repo in
`.agent-logs/benchA-0310-{before,after,before2,after2}.txt`; the fallback counts came from a one-line print added to
`bench.ts` for the run and reverted, so `bench.ts` and `results/` are unchanged.
