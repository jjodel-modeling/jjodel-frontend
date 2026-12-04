# Discovery: Transaction-Level Modeling between the Brief and SyncRTL (lane L3)

Prompt: P-2026-12-04-1906 · Chat: C-2026-12-04-0035 · Front: hw-notation · Branch: `tlm-discovery` from `528cdcd07`
Decisions read: R-HWF-1 to R-HWF-8, R-OL-1 to R-OL-12 (`docs/decisions.md`).

## 0. Answer in brief

- **Vocabulary (Q1).** TLM needs thirteen concepts. Nine map onto OL-Core one to one (program, component class and
  object, state attribute, frozen parameter, reference, operation with guard and parallel assignment, operation
  parameter, environment input, property, halt). TLM can therefore be an OL-Core profile: a transaction is an
  operation with a marker and an initiator, a decode is a guard with a mask and match, a port is a component with a
  role. Two concepts are genuine extensions: indexed state (register file, memory: G1) and an origin trace (G6).
  Four further gaps are in OL-Core's expressions and back end, not in TLM: variable shifts (G2), bitwise `and`/`or`/`xor`
  as methods (G3), local definitions (G4), past-time operator and assumptions in properties (G5).
- **Two cases (Q2), measured.** `arb3_rr`: 2 classes, 4 objects, 6 operation instances, 8 state variables; nuXmv on the
  TLM model gives the same verdicts as the SyncRTL of micron-proto for both `arb3_rr` and `arb3_fixed`. `rv_pf4`:
  3 classes, 5 objects, 32 operation instances, 7 state variables, 2 inputs; nuXmv 9 to 11 s; the Brief gives decode
  of 32 of 32 operations directly (mask and match), effects of 31 of 32 come from the library and were written by
  hand because the library's slots read names of the realization template, not parameters.
- **Main finding.** The arbitration policy decides which requirements hold (priority holds only with fixed priority,
  bounded wait only with round robin, measured on the TLM model), so it is "what", and belongs to TLM; R-HWF-1 lists
  policy under "how". What is "how" for the arbiter is the registered grant (one cycle) and the cycle unit of the bound.
- **Split (Q3).** Library semantics, picks and the requirement intent go to Brief to TLM; the realization template, its
  exposes and the template's decoders go to TLM to SyncRTL. Not clean: the 34 `mk*` rules and the generic machinery
  are needed on both sides; the requirement patterns are written over cycle-level signals; the library's slots read
  template names; the `reference` macro with `shadow`/`chk` is already the refinement map, not a translation.
- **Checks (Q4).** TLM against the Brief: works today through `olToSmv` and nuXmv (both cases). TLM against Sail or
  Unicorn: missing (no OlProgram executor, `rv_cosim.py` is 32-bit only, `sail_riscv_sim` not installed). SyncRTL
  against TLM: measured for `arb3_rr`, exhaustive over 24 input states, grant choice and `last` update agree 24 of 24
  (control: a fixed-priority TLM agrees 18 of 24); for cores the shape exists as the `isa_conformance_*` patterns.
  SystemVerilog against SyncRTL: existing arbiter testbenches and Verilator, none for cores.
- **Plan (Q5).** L4 Brief to TLM (TLM profile, `Brief2TLM.jjtl`, gate: verdicts of the 21 kernel Briefs), L5 TLM to
  SyncRTL with refinement observers (gate: q5 oracle 21 of 21 through the composition), disjoint file sets, L5 after
  L4's metamodel freezes. Six questions for Alfonso in §9.

## 1. Objective

Measure the TLM vocabulary of R-HWF-1 and R-HWF-2 on `arb3_rr` and `rv_pf4` before any metamodel file is committed
(R-HWF-6): what the classes are, how much of OL-Core they reuse, how `Brief2SyncRTL.jjtl` splits, which tool checks
each link, and the lanes that follow. Read-only on product code.

## 2. Files read and probes

Trunk (this tree):
- `frontend/src/model/objectLayer/olTypes.ts` (OL-Core IR, whole), `olToSmv.ts`, `olExprToSmv.ts`, `bvToSmv.ts`
  (literal shifts only, lines 11 and 212 to 232).
- `docs/decisions.md` rows R-HWF-1 to R-HWF-8, R-OL-1 to R-OL-12;
  `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` §9.2 and §9.4;
  `docs/discovery/discovery_2026-12-04_syncrtl_in_jjodel.md` §7, §8 and its q5 probe.
- No OL-Core metamodel file exists on this tree (R-OL-9): `git ls-files` under `frontend/src/model/objectLayer/` lists
  only the TypeScript IR and its back ends (positive control: the same listing shows `olTypes.ts`).

micron-proto (`/Users/alfonso/Downloads/micron-proto`, read only):
- `metamodels/Brief.ecore`, `transformation/Brief2SyncRTL.jjtl` (328 lines), `models/kernel/arb3_rr.xmi`,
  `models/kernel/rv_pf4.xmi` and the kernel library, `docs/brief-kernel.md`.
- `out/arb3_rr.rtl`, `out/arb3_rr.nuxmv.md`, `out/arb3_fixed.nuxmv.md`, `out/tb_arb3*.sv`, `out/tb_*_nuxmv.sv`.
- `tools/rv_cosim.py`, `spec/`.

Probes (in `docs/discovery/harness/`, run from `frontend/` through `run-quiet`, nuXmv 2.2.0 at
`/Users/alfonso/.local/bin/nuXmv`, scratch under `$TMPDIR/tlm_probe_2026-12-04/`):
- `probe_2026-12-04_tlm_q2_cases.test.ts` and `.out.txt`: the two TLM models written by hand as `OlProgram` data,
  counted, translated by the trunk's `olToSmv`, checked by nuXmv.
- `probe_2026-12-04_tlm_q4_refinement.test.ts` and `.out.txt`: `arb3_rr`, TLM grant choice against the SyncRTL `sel_*`
  wires and `last` update read from `out/arb3_rr.rtl`, exhaustive, with a positive control.

## 3. Q1: vocabulary

TLM is untimed (R-HWF-1): a run is a sequence of operations, one per step. In OL-Core that is step mode `interleave`
(one enabled operation instance fires per step), which is what both probes use.

| # | TLM concept | Features | OL-Core today | Profile or extension |
|---|---|---|---|---|
| 1 | System | name, components, inputs, properties | `OlProgram` | has it |
| 2 | Component (class and instance) | name, state, parameters, links, operations | `OlClass`, `OlObject` | has it |
| 3 | Architectural state | name, type (boolean, enum, range, word w) , initial value | `OlAttribute` with `isFrozen: false`, `defaultValue`, `OlValue` | has it |
| 4 | Parameter (configuration) | xlen, nregs, priority index | `OlAttribute` with `isFrozen: true` | has it |
| 5 | Link | arbiter to requesters, hart to registers and port | `OlReference` (always frozen) | has it |
| 6 | Operation | guard, parallel assignment, parameters | `OlOperation.pre`, `body` (one parallel assignment), `params` | has it |
| 7 | Transaction | initiator, target, payload, one atomic step | an `OlOperation` of the target that writes the initiator through a reference (probe: `grant_cpu` clears `cpu.pending`) | profile: marker plus initiator reference |
| 8 | Decode | instruction input, mask, match | a guard of slice comparisons over an `OlInput` | profile: mask and match as attributes of the operation |
| 9 | Port | role (data memory), kind, address, data | a component with state (`DataPort{kind, addr, data}`) | profile: role marker |
| 10 | Environment input | instruction word, load data | `OlInput` | has it |
| 11 | Property | invariant, LTL, CTL from the Brief | `OlSpec` with `OlFormula` | has it, without past time and assumptions (G5) |
| 12 | Exception, halt | trap on misaligned target and similar | `haltWhen`, `halt` | has it |
| 13 | Indexed state | register file, memory, read and write at a computed index | none: unrolled into objects, `if` chains to read, guarded writes | extension (G1) |
| 14 | Origin | trace to the Brief element | none (SyncRTL has `origin`) | extension (G6) |

Gaps measured or read, with the case that hit them:

- **G1, no array type.** `rv_pf4`'s register file is three `Reg` objects; every read of `rs1` is an `if` chain over the
  index, every write a guarded assignment per register. It scales linearly in registers times operations.
- **G2, literal shift amounts only.** `bvToSmv.ts:11, 212-232`. SLL, SRL, SRA by a register amount are unrolled into a
  case on the amount.
- **G3, `x.and(y)`, `.or`, `.xor` do not parse** (they are keywords; ticket P-2026-10-20-2331). AND, OR, XOR and their
  immediate forms are written bit by bit.
- **G4, no local definitions.** Operand expressions are repeated in every operation: `rv_pf4` gives 420 lines and
  59937 bytes of SMV for 32 operations.
- **G5, no past-time operator `Y` and no `ASSUME`.** `NO_SPURIOUS_GRANT` (`grant -> Y(req)`) cannot be stated; at TLM it
  becomes structural (the grant's guard requires `pending`). There is no way to assume the environment holds a request
  until granted (see Q4).
- **G6, no origin attribute.** Nothing records which Brief requirement or library item an operation or property came
  from.

Two requirements are structural at TLM rather than properties: `MUTEX` (one operation per step grants one requester)
and `NO_SPURIOUS_GRANT` (grant guarded by pending). For cores, all three Brief requirements (`ISA_CONFORMANCE`,
`NO_HAZARD`, `IN_ORDER_RETIRE`) compare a microarchitecture with the ISA: on the TLM model they are vacuous, since the
TLM model is the ISA. They are refinement checks (Q4). The TLM model of a core is checked against Sail or Unicorn
instead.

Reading: TLM is OL-Core in `interleave` mode plus a profile (items 7, 8, 9 as markers) plus two extensions (13, 14).
G2 to G5 are OL-Core gaps that any OL front end meets; closing them belongs to the OL front, not to hw-notation.

## 4. Q2: the two cases, measured

Both models are `OlProgram` values in the q2 probe, built from the Brief XMI where the Brief has the data and by hand
where it does not. Counts and verdicts from `probe_2026-12-04_tlm_q2_cases.out.txt`.

### 4.1 arb3_rr

Model: `Requester{pending: boolean, waited: range 0..7; op request}` (the environment raises `pending`),
`Arbiter{refs cpu, dma, io; last: range 0..2 init 2; prio_violated: boolean; ops grant_cpu, grant_dma, grant_io}`.
A grant clears the requester's `pending` and `waited`, sets `last`, increments `waited` of every other pending
requester, and sets `prio_violated` when a higher-priority requester was pending. The policy is the grant's guard.

| Measure | Value |
|---|---|
| classes, objects | 2, 4 |
| operations, operation instances | 4, 6 |
| state variables, inputs, properties | 8, 0, 4 |
| `olToSmv` | ok, 119 lines |

nuXmv verdicts, three policies over the same model:

| Invariant | round robin | fixed priority | no policy |
|---|---|---|---|
| `!halted` | true | false (`waited` overflows 7) | false |
| `cpu_waited <= 2` | true | true | false |
| `dma_waited <= 2` | true | false | false |
| `io_waited <= 2` | true | false | false |
| `!arb_prio_violated` | false | true | false |

These are the SyncRTL verdicts of micron-proto: `out/arb3_rr.nuxmv.md` (priority fails, bounded waits hold) and
`out/arb3_fixed.nuxmv.md` (priority holds, bounded wait of dma and io fail). The free policy fails all, so the
verdicts are not vacuous. Counterexamples start with `cpu_request` then `arb_grant_cpu` or `dma_request`.

Two findings:
- **The policy is functional.** Which requirements hold depends on the policy and on nothing cycle-level. A Brief that
  asks for `PRIORITY` and `BOUNDED_WAIT` together is unsatisfiable for three requesters under either policy, and the
  TLM model already says so, before any register exists. R-HWF-1 puts policy under "how"; the measurement puts it
  under "what". What remains "how" is the registered grant (one cycle of latency) and the encoding of `last`.
- **The bound changes unit.** The Brief's `bound 3` counts cycles (`wait_q <= 3` in the SyncRTL monitor). At TLM the
  bound counts grants to others while pending: 2 for three requesters under round robin. Brief to TLM has to convert
  the unit (it depends on the latency that TLM to SyncRTL chooses), or the Brief has to state the bound in grants.

What the Brief gives directly: requester names and priority order, the six requirements and their kinds, the bounds,
the template `ROUND_ROBIN`. What the transformation adds: the `pending` and `waited` state, the request operation, the
grant guard from the policy, the `prio_violated` monitor, the unit conversion of the bound. The kernel library is not
involved.

### 4.2 rv_pf4

Model: `Reg x1..x3{val: word 4}` (x0 is the constant 0), `DataPort{kind: enum none/load/store, addr: word 4,
data: word 4}`, `Hart{refs x1, x2, x3, dm; pc: word 4; 32 operations}`; inputs `instr: word 32`, `ldata: word 4`.
Each operation's guard is the decode of its mask and match on `instr`; its body is a parallel assignment to `pc`, the
destination register and the port. No `haltWhen`: a misaligned target is left to the invariant below.

| Measure | Value |
|---|---|
| classes, objects | 3, 5 |
| operations, operation instances | 32, 32 |
| state variables, inputs, properties | 7, 2, 2 |
| `olToSmv` | ok, 420 lines, 59937 bytes, 32 enabledness definitions |
| nuXmv | 9.1 s on the last run (10.5 s on the first), transition relation total |

| Invariant | Verdict |
|---|---|
| `!halted` | true |
| `hart_pc[1:0] = 0` | false: counterexample's first step `sel = hart_jal`, `instr = 2097391`, a JAL with immediate bit 1 set. The model has no exceptions; `rv_cosim.py` stops a run on a misaligned pc, so TLM needs `haltWhen` on JAL, JALR and taken branches to match that convention |
| port `kind` in {none, load, store} | true |

Where each part came from:

| Part | Source | Count |
|---|---|---|
| parameters xlen 4, nregs 4 | Brief | 2 |
| which operations exist | Brief picks | 32 |
| decode (mask and match) | library item, read through the Brief | 32 of 32 |
| sets `writers`, `uses_rs1`, `uses_rs2`, `branches`, `jumps` | library | 24, 28, 17, 6, 2 |
| effect: result, branch condition, store | library slots `result`, `cond`, `mem`, rewritten by hand | 31 of 32 |
| immediates lowered to xlen 4 | by hand | all |
| requirements, template | Brief: `ISA_CONFORMANCE`, `NO_HAZARD`, `IN_ORDER_RETIRE`, `PIPE3_FORWARD` | 3, 1 |

The library slots are not closed over the operation's parameters. They read free names that belong to the realization
template or to the observation contract (q2 probe, line 35 of the output):
`dmem_we` 32, `b` 4, `ir` 3, `a` 2, `dmem_addr` 2, `r_imm_i` 1, `r_imm_s` 1, `dmem_rdata` 1, `dmem_wdata` 1, and the
immediate macros `{im}i` 6, `{im}lui` 1, `{im}auipc` 1. SLL's result reads the pipeline register `b`, not the
operand; LW's `mem` slot reads `a`. A Brief to TLM transformation cannot take the effects from today's library as they
are: either the library gets a second, template-free form of each slot, or Brief to TLM substitutes the template names
with architectural ones (a renaming of 12 names, read but not measured as complete).

Template registers of `PIPE3_FORWARD`: `pc ex_v ir ex_pc a b wb_v wb_rd wb_data rf`. None of them is architectural
except `pc` and `rf`; this is the microarchitecture that TLM leaves out.

## 5. Q3: split of `Brief2SyncRTL.jjtl`

Measured on the file: 328 lines, 31 helpers, 34 rules `mk*` (one per SyncRTL class), one entry rule
`Brief b -> Module`. The rules carry no hardware knowledge. They are a generic expander: `lows` walks a list of
SyncRTL-shaped nodes taken from the library and from the realization template, resolves `ForEach` over the picked
items, `Use` over the library's macros and item slots, and copies every node into the output with one `mk*` rule.
The knowledge is in the data. So the split is first a split of the data (library and requirement intent to Brief to
TLM; realization template to TLM to SyncRTL) and only then a split of the rules.

| Group (lines) | Elements | Brief to TLM | TLM to SyncRTL | Splits cleanly |
|---|---|---|---|---|
| context: `bind val look subst` (24-35) | 4 | yes | yes | no: generic, needed on both sides |
| integers: `ev idiv evo` (37-54) | 3 | yes (xlen, nregs) | yes (widths) | no: generic |
| accessors: `lib brief item prop text` (57-64) | 5 | library, Brief | Brief, realization | no: generic |
| selection: `test picked words order candidates chosen` (67-95) | 6 | yes: picks select the operations | yes: the template iterates over the picked items to build its decoder | no: same machinery, different data |
| use: `slots macro withArgs` (98-107) | 3 | the library item's slots (effect) | the realization item's slots (decoder) | no: `slots` merges both lists in one helper (lines 98-100); the split cuts it in two |
| dispatch: `lows lowArg one low` (110-163) | 4 | yes | yes | no: generic |
| expression rules `mkRef` to `mkSra` (166-259) | 27 | needed with a TLM target (OL-Core expression) | needed with the SyncRTL target | no: duplicated, not split |
| temporal rules `mkGlobally mkNext mkPrev` (178-180) | 3 | `G`, `X` map to `OlFormula`; `Prev` has no target (G5) | yes | partly |
| structure: `mkPort mkRegister mkWire mkProperty` (260-287) | 4 | `Port` to an input or a port component; `Register` only for architectural state (`pc`, `rf`); `Wire` has no TLM target (G4); `Property` to `OlSpec` | yes | partly |
| `top` (290) | 1 | the Brief and its parameters | binds `realization` | yes: the realization binding moves |
| `exposed` (299) | 1 | no | yes: `exposes` is the abstraction function | yes: goes to TLM to SyncRTL, as the refinement map |
| `part patterns wanted observers` (302-316) | 4 | which requirement kinds the Brief asks for | the pattern bodies, written over the observables | no |
| entry `Brief b -> Module` (320-328) | 1 | becomes `Brief b -> TLM` | becomes `TLM t, Realization m -> Module` | yes |

The microarchitecture as a parameter (R-HWF-1) already exists: it is `b.realization`, a reference of the Brief to a
template. The split moves it from the Brief to the second transformation's argument list.

Rules and data that do not split cleanly:

1. **The 34 `mk*` rules and 22 of the 31 helpers** (context, integers, accessors, selection, dispatch) are needed on
   both sides. Brief to TLM needs the same expander
   with a different target metamodel. Either the expander is written twice, or Brief to TLM emits SyncRTL-shaped
   expressions and a mapping SyncRTL expression to OL-Core expression follows.
2. **`slots`** returns the library item's slots and the realization item's slots as one list. In the split the first
   half feeds TLM (effects) and the second the template (decoders).
3. **Library slots read template names** (Q2: 12 free names such as `a`, `b`, `ir`, `dmem_*`). An effect slot cannot be
   lowered to TLM without a renaming to architectural names, or a second slot.
4. **Requirement patterns** are written over the observation contract: `req_q`, `grant_q`, `ex`, `pcx`, `wen`, `rd`,
   `wdata`, `dmem_*`, all cycle-level. Today they can only live in TLM to SyncRTL. Brief to TLM needs a TLM form of
   each pattern (arbiters: Q2 shows they are small; cores: vacuous, see Q1).
5. **The `reference` macro (library, `rv_pf4.xmi:923`), `shadow` (`:1381`) and `chk` (`:1422`)** used by the
   `ISA_CONFORMANCE` and `NO_HAZARD` patterns are not a translation: they are the refinement map from the pipeline to
   the ISA, with the ISA's effect taken from the library. After the split the reference effect should come from the
   TLM operation, and these become generated refinement observers (Q4, L5).
6. **The arbitration policy** sits in the realization (`template ROUND_ROBIN`, wires `sel_*`), but Q2 shows it decides
   the requirements. Brief to TLM needs it, so the template name alone no longer belongs only to the second step.

## 6. Q4: checks of R-HWF-2

| Link | Check | Tool today | State | Missing |
|---|---|---|---|---|
| TLM against the Brief | requirements as invariants and LTL on the TLM model | `olToSmv` and nuXmv | works: both cases measured (§4) | Brief to TLM to generate the model and the properties; G5 (past time, assumptions); the bound's unit. The Jjodel simulator runs `CompiledNet` and DCN, not `OlProgram`: there is no OL interpreter in TypeScript |
| TLM against the ISA (cores) | step by step comparison with an independent semantics | `tools/rv_cosim.py` (Unicorn and Sail, 32 registers plus pc plus stores after each retired instruction, which is one TLM step) | cannot run on TLM | an executor of TLM models; a 32-bit TLM model (`rv_pf32`, not `rv_pf4`: the tool is 32-bit only); `sail_riscv_sim` not installed; Homebrew `python3` has a broken `pyexpat` (prior discovery §9) |
| SyncRTL against TLM | refinement: state to registers, operation to cycles | arbiter: q4 probe; cores: the `isa_conformance_*`, `_undecoded`, `_pc`, `no_hazard` patterns over the library's `reference` | arbiter measured on one step; cores present in shape | observers generated from the TLM model; a product check in nuXmv over traces; an environment convention for a level request |
| SystemVerilog against SyncRTL | simulation | `out/tb_arb3*.sv`, `out/tb_*_nuxmv.sv` (nuXmv traces replayed), Verilator at `/opt/homebrew/bin/verilator` | exists for arbiters | no testbench for cores |

### 6.1 Refinement relation for arb3_rr (measured, one step)

- **State.** TLM `pending(q)` to SyncRTL `req_q` in the cycle of the choice; TLM `last` to SyncRTL `last` (same
  encoding, reset 2); TLM `waited(q)` has no register: the SyncRTL monitor `wait_q` counts cycles, not grants.
- **Operation.** One TLM `grant_q` is one cycle in which `sel_q` holds; the output `grant_q` rises one cycle later
  (`grant_q_r next sel_q`). One TLM `request` is a rising `req_q`.
- **Measured** (`probe_2026-12-04_tlm_q4_refinement.out.txt`): for all 24 states (3 request bits by `last` in 0..2) the
  SyncRTL selects at most one requester, the TLM guards leave no choice, the selected requester is the same 24 of 24
  times, and the next `last` agrees 24 of 24. Positive control: the fixed-priority TLM guard agrees in only 18 of 24, so
  the comparison has signal.
- **Not covered.** This is one step of a simulation relation over the combinational choice, not the trace relation.
  The SyncRTL `req` is a level that may drop without a grant; TLM `pending` is held until granted. Either TLM gets a
  `withdraw` operation or the SyncRTL side assumes that a request is held until granted. The full check is a product
  model in nuXmv (L5).

### 6.2 Refinement relation for rv_pf4 (read)

- **State.** From the template's `exposes`: architectural register `i` is
  `wb_v & wb_rd == i ? wb_data : rf[i]` (the write-back forward), checked on one symbolic register `chk` (frozen, any
  value) instead of all of them; the TLM `pc` relates to the pipeline's `ex_pc` (`pcx`) at retirement.
- **Operation.** `PIPE3_FORWARD`: accepted at cycle t, in EX at t+1 (retirement, `ex = ex_v`), written to `rf` at t+2.
  One TLM operation is the cycle in which `ex_v` holds with that instruction in `ir`. A taken branch or jump flushes
  the instruction fetched behind it, so one TLM step is one EX cycle plus bubbles (count read, not measured).
- **Today's check.** `isa_conformance_<op>`: when `ex` and the instruction is `op`, `wen`, `rd`, `wdata` and the memory
  port equal the library's `reference` effect evaluated on the shadow state (`sh_pc`, `sh_val`). With TLM, the
  reference effect is the TLM operation's body; the observer shape stays.

## 7. Q5: plan

Both lanes write under the example's home of R-HWF-5 (`frontend/public/examples/syncrtl/`), in a `tlm/` folder of
their own, plus one bridge file each on the trunk. Paths are proposals: L1 (the example) has not landed on this tree
and the lanes must discover them again (P2).

### L4: Brief to TLM (front hw-notation)

- **Scope.** The TLM metamodel (the profile of §3: OL-Core concepts plus transaction, decode, port markers, indexed
  state, origin), `Brief.ecore` (R-HWF-7 lets it ship with this lane), `Brief2TLM.jjtl`, template-free effect slots for
  the kernel library (question C), a bridge TLM to `OlProgram` in TypeScript.
- **Files.** `frontend/public/examples/syncrtl/tlm/TLM.*`, `.../tlm/Brief.ecore`, `.../tlm/Brief2TLM.jjtl`,
  `.../tlm/library-tlm.*`; `frontend/src/model/objectLayer/fromTlm.ts` (beside `fromCompiledNet.ts`, `fromDcnRun.ts`)
  and its test `frontend/src/model/objectLayer/__tests__/fromTlm.test.ts`.
- **Gates.** On the 21 kernel Briefs: Brief to TLM runs; the bridge and `olToSmv` accept every model; nuXmv verdicts of
  the arbiter Briefs equal the SyncRTL verdicts of micron-proto `out/*.nuxmv.md` (the q2 probe as the oracle); cores:
  decode for every pick and `!halted`. `typecheck`, `build`, `test` on the touched area, `check:docs`.
- **Not in scope.** TLM to SyncRTL, refinement, cosimulation, OL-Core gaps G2 to G5 (worked around as in the probes).

### L5: TLM to SyncRTL and refinement (front hw-notation, after L4's metamodel is frozen)

- **Scope.** `TLM2SyncRTL.jjtl` with the realization template as its parameter; requirement patterns moved to it;
  refinement observers generated from the TLM model (the `reference`, `shadow`, `chk` shape fed by the TLM operation's
  body); for the arbiter, a product check TLM against SyncRTL in nuXmv.
- **Files.** `frontend/public/examples/syncrtl/tlm/TLM2SyncRTL.jjtl`, `.../tlm/refinement/*`, the lane's tests under
  `frontend/src/model/objectLayer/__tests__/tlm2syncrtl*.test.ts`. No file of L4 is written, they are read only.
- **Gates.** The q5 oracle of `discovery_2026-12-04_syncrtl_in_jjodel.md`: for 21 of 21 kernel Briefs, Brief to TLM then
  TLM to SyncRTL yields the SyncRTL that `Brief2SyncRTL.jjtl` yields, except the properties replaced by generated
  observers, which must give the same nuXmv verdicts; `arb3_rr` product refinement holds; `typecheck`, `build`, `test`.

### Later, not planned here

- **L6, cosimulation of TLM** against Unicorn (and Sail once installed) on `rv_pf32`: needs an executor of TLM models,
  which does not exist (no OL interpreter in TypeScript). An install of `sail_riscv_sim` is outside any lane (no
  installs).
- **OL front tickets** for G1 (indexed state), G2 (variable shifts), G4 (local definitions), G5 (past time,
  assumptions); G3 is ticket P-2026-10-20-2331 already.

## 8. Risks

- The two TLM models were written by hand. Brief to TLM may produce a different structure; the counts of §4 measure the
  vocabulary, not the transformation.
- The q4 check is one step over the combinational choice. Latency, the `waited` counters and the level request are not
  covered; the trace relation needs the product model of L5.
- `rv_pf4`'s effects are hand-written and checked only by three invariants. At xlen 4 no independent semantics exists
  (`rv_cosim.py` is 32-bit), so an error in an effect would go unseen until L6.
- Scale is not measured: 32 operations at xlen 4 give 60 KB of SMV and 9 to 11 s of nuXmv. At xlen 32, with operands
  repeated in every operation (G4) and the register file unrolled (G1), `rv_pf32` may not be checkable by BDD.
- R-OL-9's OL-Core metamodel is not on this tree; a profile in the strict sense needs it (question D).
- `docs/discovery/harness/node_modules/` appeared untracked during the probe runs (vitest cache from `--root`); it is
  not committed.

## 9. Questions for Alfonso

**A. Is the arbitration policy part of TLM?** Measured (§4.1): round robin satisfies bounded wait and fails priority,
fixed priority the reverse, on the TLM model with no clock. R-HWF-1 puts policy under "how".
Recommended: yes, policy goes in TLM, and R-HWF-1's "how" reads latency, encoding and pipeline.

**B. In which unit does the Brief state a bound?** Today cycles (`bound 3`, monitor `wait_q <= 3`); at TLM the same
requirement is 2 grants for three requesters.
Recommended: the Brief states the bound in transactions; the cycle bound becomes a property that TLM to SyncRTL derives
from the template's latency.

**C. How does the library give TLM its effects?** 31 of 32 effects read template names today (§4.2).
Recommended: a second, template-free slot per library item over architectural names, read by Brief to TLM; the current
slots stay for the template.

**D. Is the TLM metamodel a profile of R-OL-9's OL-Core metamodel, which is not on the trunk yet?**
Recommended: a small TLM metamodel of its own with a TypeScript bridge to `OlProgram` (as `fromCompiledNet.ts`), so L4
does not wait for R-OL-9; it becomes a profile when R-OL-9 lands.

**E. Indexed state: OL-Core or TLM only?**
Recommended: OL-Core, an indexed state type unrolled by `olToSmv`, as a lane of the OL front; TLM uses it.

**F. A request that drops without a grant: TLM `withdraw` or a SyncRTL assumption?**
Recommended: a `withdraw` operation at TLM, so no new SyncRTL construct is needed and the bounded wait is stated over
requests still pending.
