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
  exposes and the template's decoders go to TLM to SyncRTL. Not clean: the 31 `mk*` rules and the generic machinery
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
