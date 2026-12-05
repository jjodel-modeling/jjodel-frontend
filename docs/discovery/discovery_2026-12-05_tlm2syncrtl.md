# Discovery: TLM to SyncRTL and refinement, lane L5 (plan before implementation)

Prompt: P-2026-12-05-0302 · Chat: C-2026-12-04-0035 · Session: 9023470c-65e6-499f-8315-c487fd89b95f ·
Tree: `/Users/alfonso/jjodel-w-tlm2rtl`, branch `tlm2syncrtl`, HEAD `565bc29c5` · Model: Opus 5.5.
A set of hypotheses with evidence, not a reference: whoever uses it downstream rereads the files.
The prompt asks for this report first and the implementation after it without a stop. It stops at §4: a HARD STOP
condition of the prompt holds, measured before any code was written.

## 1. Hypotheses under test

1. The TLM model of L4 carries every datum the realization template reads, so that TLM to SyncRTL can expand the
   template with no access to the Brief. Holds for the five arbiters, fails for the cores (§3, items 3 and 4).
2. The q5 oracle can be computed inside vitest without micron-proto at run time. Holds: `Brief2SyncRTL.jjtl` (328
   lines) runs on the trunk's executor (q5 probe, 21 of 21), and the SyncRTL metamodel is on the trunk
   (`frontend/public/examples/syncrtl/SyncRTL.ecore`, byte-identical to micron-proto's, `cmp`).
3. nuXmv verdicts of a SyncRTL model can be computed in vitest. Holds in principle: the gallery's
   `generator-syncrtl.json` has an `smv` entry run by `generateGenerator` (`codegen/examples/__tests__/syncrtl.test.ts:84-95`,
   byte-identical `.smv` for `arb3`).

## 2. Files read

- `docs/decisions.md` rows R-HWF-1, 2, 9, 10, 12, 14 (injected by lane-run).
- `docs/discovery/discovery_2026-12-04_tlm.md` §5, §6, §7; `docs/discovery/discovery_2026-12-05_brief2tlm.md` (whole).
- L4, read only: `tlm/TLM.ecore` (whole), `tlm/Brief2TLM.jjtl` (whole), `objectLayer/__tests__/fromTlm.test.ts` (whole),
  `tlm/fixtures/nuxmv-oracle.json` (sha256 fields only), `tlm/fixtures/arb3_rr_a1.xmi` (whole), `tlm/fixtures/rv_pf4.xmi`
  lines 1381-1500 and the outline of 923-1380 and 1626-1700.
- `docs/discovery/harness/probe_2026-12-04_syncrtl_q5_jjtl.test.ts` (outline) and its `.out.txt` tail.
- micron-proto, read only: `transformation/Brief2SyncRTL.jjtl` (whole), `out/` and `out/rv/` listings, `out/rv/perprop.csv`
  and `kind_all.csv` heads.

## 3. Findings

1. **`Brief2SyncRTL.jjtl` is a generic expander** (read, lines 290-328): the module is the realization template expanded
   in a context made of the Brief (`name`, `params`, `items`, `picks`, `requirements`) and its library (`items`,
   `sets`, `macros`, item `slots`), followed by the library's requirement patterns, one per requirement of the Brief
   (`patterns`, line 305), and the shared observers of the patterns with `kinds` (`observers`, line 314).
2. **Arbiters: the TLM carries what the template and the observers need** (read, `Brief2TLM.jjtl:189-216`). The
   requesters are `Requester` objects with their `priority` value; the policy is the `Arbiter` class's origin
   `Template:<name>`; each requirement is a property with origin `Requirement:<name>`, the bound in its formula
   (`cpu.[waited] <= 3`); ONE_AT_A_TIME is the guard of the requests. The arbiter templates read only `own` items and
   `IntProp priority` (`arb3_rr_a1.xmi:209-304`).
3. **Cores: the TLM carries no requirement** (read, `Brief2TLM.jjtl:332`: `if isCore(b) then []`; line 16: core
   requirements "speak of the realization ... no property at this level"). The 16 core Briefs carry
   `isa_conformance`, `no_hazard`, `in_order_retire`, and the `_p` Briefs also `progress` with a `bound` prop
   (`rv_pf4_p1.xmi:41-43`, `bound 1`).
4. **Measured: distinct core Briefs give the same TLM** (`nuxmv-oracle.json`, sha256 of the `.smv` of
   Brief2TLM, fromTlm, olToSmv): `rv_pf4` = `rv_pf4_p1`; `rv_ps4` = `rv_ps4_p1` = `rv_ps4_p2`; `rv_mc32` = `rv_mc32_p1`;
   `rv_pf32` = `rv_pf32_p1`. `Brief2SyncRTL.jjtl` gives them different SyncRTL: the q5 probe measures `rv_pf4_p1`
   at 37 properties and 15 registers against `rv_pf4`'s 36 and 14 (`probe_2026-12-04_syncrtl_q5_jjtl.out.txt`, tail),
   the `progress` pattern's monitor and property. A function of the TLM model and the realization template cannot map
   one input to two outputs: TLM to SyncRTL cannot reproduce both Briefs of any of these four groups, whatever its
   rules. The `name` of the Program differs, but deciding a requirement from a Brief's name is not a rule.
5. **The other core requirements are not derivable either.** `isa_conformance` and `no_hazard` are refinement
   obligations (TLM discovery §5, item 5) and could be generated for every core from its operations;
   `in_order_retire` and `progress` constrain the pipeline (retirement order, a bound on cycles between retirements)
   and have no TLM form in L4's model. All 16 core Briefs carry `in_order_retire`.
6. **Core verdicts on SyncRTL are per-property IC3 or k-induction runs in micron-proto** (`out/rv/perprop.csv`: 7 to
   13 s per property with IC3 on `rv_mc32`; `kind_all.csv`, 70 rows, two cases). The gate's 60 s rule would apply per
   Brief.

## 4. HARD STOP

The prompt stops with a question "if the composition cannot reproduce a kernel Brief without changing `TLM.ecore` or
`Brief2TLM.jjtl`". Finding 4 shows it cannot, for 4 groups covering 9 of the 16 core Briefs (and finding 5 makes the
`in_order_retire` property of all 16 underivable from the TLM). No code was written.

Options, for the chat:

- **A. L4 carries the core requirements into TLM** (a change to L4's files, in a lane of its own): an optional
  containment on `Program` (for instance `obligations`, each with name, kind, origin and an optional bound), filled by
  `Brief2TLM.jjtl` for every requirement the TLM satisfies by construction and the realization must keep. TLM to
  SyncRTL then generates `isa_conformance` and `no_hazard` as refinement observers from the operations, and
  `in_order_retire` and `progress` with the bound read in transactions and turned into cycles from the template's
  latency (R-HWF-10). The arbiters do not need it.
- **B. TLM to SyncRTL reads the Brief's requirement list as a third input**, beside the TLM model and the template. No
  change to L4's files; the second step reads the Brief, against R-HWF-1's split.
- **C. Amend the gate**: 5 arbiters in full; for the 16 cores, the design part (template expansion) identical and the
  `isa_conformance` and `no_hazard` observers generated, `in_order_retire` and `progress` recorded as not reproducible.

Recommended: A, because R-HWF-2 already makes the requirements the TLM's contract, and the arbiters show the bound in
transactions travelling through the TLM; B blurs the split the chain exists for.

## 5. Plan, once unblocked (rule split, observer shape, files, oracle)

- **Rule split.** `TLM2SyncRTL.jjtl`, `from TLM to SyncRTL`, entry `Program t -> Module`. Source roots: the TLM
  Program and the realization, that is the Brief's `realization` Template and the library's macros, sets, items and
  item slots (the SyncRTL building blocks of the template: decoders and datapath), with the library's `patterns` left
  out. The context of the expander is rebuilt from the TLM: `name` from the Program, `items` from the objects of the
  class with origin `Brief:<name>.items` (their values as props), `picks` from the origins `Item:<X>` of the
  operations with a decode, `xlen` from the width of `pc`, `nregs` from the `Reg` objects plus one. The 31 helpers
  and 34 `mk*` rules of the expander are kept verbatim; `patterns` and `observers` are replaced.
- **Observer shape, arbiters.** One shadow register per TLM state of every object (`tlm_<obj>_<state>`, reset from
  its init); per cycle, two stages of TLM operations fed by their bodies: the grants, events on the template's output
  ports (origin `Requester:<q>`), then the requests and withdraws, events on the input ports against the shadow's
  `pending`. The order of the stages is the template's latency: a registered grant (output driven by a register)
  answers the previous cycle's choice, so grants come first. Each requirement's property is the TLM formula over the
  shadow; a BOUNDED_WAIT bound B in grants also gives the cycle property `wait_q <= B + latency`. Refinement: a
  guard of a design operation is an obligation (`refines_grant_<q>`, plus at most one grant per cycle); a guard of
  an environment operation (the requests) is an ASSUME, which is how ONE_AT_A_TIME returns. Product check: the same
  obligations on `arb3_rr` and `arb3_fixed`, and a positive control with the other policy's TLM, which must fail.
- **Observer shape, cores.** The `reference`, `shadow`, `chk` macros of the library kept as a shape, their effect
  (`s_wen`, `r_rd`, `s_wdata`, `s_next`) taken from the TLM operation's body: operation parameters solved from the
  guard's equalities, `self.x<k>.[val]` and `self.[pc]` mapped through the template's `exposes` (`arch`, `pcx`).
- **Files.** `frontend/public/examples/syncrtl/tlm/TLM2SyncRTL.jjtl`; `.../tlm/refinement/` (the refinement map per
  family, and a generator of observers: a JjEL text to SyncRTL expression translator is needed, since TLM
  expressions are text; JjTL cannot parse them, so the translator is TypeScript under `objectLayer/`, a scope point
  for the chat); `.../tlm/fixtures/Brief2SyncRTL.jjtl` (verbatim copy, 15 KB, the oracle);
  `objectLayer/__tests__/tlm2syncrtl.test.ts`.
- **Oracle.** For each kernel Brief: Brief2SyncRTL on the Brief (the q5 path) gives SyncRTL R; Brief2TLM then
  TLM2SyncRTL gives C. Inputs, outputs, template registers and wires of C equal R's, field by field; the pattern
  registers, wires and properties of R are matched to C's observers by requirement origin, and their nuXmv verdicts
  (SyncRTL to SMV through `generator-syncrtl.json`, `check_invar` and `check_ltlspec`, 60 s per Brief) must agree.

## 6. Results (implementation, after the chat's answer)

- **Design.** `tlm2syncrtl.design.test.ts`: for the 21 kernel Briefs, Brief2TLM then TLM2SyncRTL gives the inputs,
  outputs, template registers and wires of Brief2SyncRTL, identical (commit `403e82bb1`).
- **Arbiters.** Five Briefs, five equal verdict tables; the product check's positive control (the round-robin TLM over
  the fixed-priority design) fails `refines_grant_cpu` and `refines_grant_dma` (commit `114ddf54a`).
- **Cores, observer shape as built.** The decoded input is latched at the `accept` expose; an instruction is the TLM
  operation whose decode matches the latch when `ex` is high, and `tlm_latch` checks that `ex` is `accept` one cycle
  late. Parameters are wires solved from the guard's equalities, in order. The register file has the reference,
  shadow, chk shape: one shadow `sh_val` for the free index `chk`; a TLM read of register k is `sh_val` when k is
  `chk`, else the design's `arch` expose with `chk` replaced by k, which `tlm_arch` (`arch == sh_val` for every `chk`)
  makes exact. `pc` has a full shadow (`sh_pc`, read by the `fetch` expose). DataPort assignments are the memory
  access of the cycle, checked against `<p>_we`, `<p>_addr`, `<p>_wdata`. Checks per obligation: ISA_CONFORMANCE
  `tlm_arch`, `tlm_pc`, `tlm_mem_<op>`; NO_HAZARD `tlm_arch`; IN_ORDER_RETIRE `tlm_retire` (`retire == ex`);
  PROGRESS a counter of cycles without `ex`, at most bound + 1. An instruction no operation decodes has no TLM step
  (the `no_halt` convention): `env_decoded` is an ASSUME.
- **A full shadow of the register file is out of reach.** On core_mc, `tlm_arch` over seven shadow registers ran over
  150 s with BDD and with IC3 alike; with the chk shape, k-induction finds no counterexample to bound 6 but IC3 still
  needs more than 60 s on most cores, since the inductive invariant relates the design's operand registers to the
  register file. Those properties are recorded as skipped, per property, as the prompt rules.
- **nuXmv for cores.** IC3 over SMT (`go_msat`, `check_invar_ic3`), one property per run, 60 s each; a requirement
  is compared only when none of its oracle properties, its checks or the refinement obligations was skipped.
- **Harness fix.** A property printed over several lines (an SMV `case`) broke the one-line verdict parser; verdicts
  are now read per `-- invariant ... is <v>` block. The arbiter verdicts were single-line and are unaffected.
- **Core results (P-2026-12-05-0532).** 12 cores recorded (commit `9585cbe13`): 18 requirements compared, all equal
  to the oracle; 21 skipped (`isa_conformance`, `no_hazard`: an observer or oracle property over 60 s). rv_mc32 and
  rv_pf32 have oracle verdicts only: SMV generation of the composed module fails (`smvModule` template, "Maximum call
  stack size exceeded"); rv_mc32_p1 and rv_pf32_p1 were not run.
- **Observer size.** `refinement/` is 1.3 MB committed (rv_* files 105 to 180 KB), 2.5 MB with the two rv_*32 files
  (619 and 628 KB, not committed). Driver: `sh_val`'s next state has one arm per (operation, register k) pair,
  `chk == k & rd == k -> res`, 24 x (N - 1) arms (72, 168, 744 for N = 4, 8, 32), 383 KB at N = 32; then the per-bit
  `Concat` of bitwise results (`tlm_and_res` 4.4 KB at 8 bits), 213 KB of wires at N = 32. Both mirror the TLM body,
  which assigns every `x_k.val` by `if rd == k then res else ...`.
- **Size, after the chat's answer (A and B, commit `7452761d9`).** A: an operation's register-file arms are generalised
  over `chk` (the read of k becomes `sh_val`, the constant k becomes `chk`), kept only when instantiating back gives
  every arm exactly; `sh_val` is then 14 KB of wires at 4, 8 and 32 registers, and the SMV crash on rv_mc32 and rv_pf32
  is gone. What still grows with the register count is the operand reads (wires 61, 85, 225 KB at N = 4, 8, 32). B:
  observers are no longer stored under `public/`; the oracle keeps `<brief>.observers` {sha256, bytes} (1.9 MB
  generated over the 16 cores, none stored). All 16 cores recorded: 23 requirements compared, all equal; 30 skipped.
