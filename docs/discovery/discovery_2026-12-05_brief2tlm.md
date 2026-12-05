# Discovery: Brief to TLM, lane L4 (plan before implementation)

Prompt: P-2026-12-05-0006 · Chat: C-2026-12-04-0035 · Session: 96df3314-8f65-4157-9698-beb57995fb04 ·
Tree: `/Users/alfonso/jjodel-w-brief2tlm`, branch `brief2tlm`, HEAD `4ae0d95ac` · Model: Opus 5.5.
A set of hypotheses with evidence, not a reference: whoever uses it downstream rereads the files.
The prompt asks for this report first and the implementation after it without a stop.

## 1. Hypotheses under test

1. The kernel Briefs carry everything Brief to TLM needs, without a change to `Brief.ecore`. Read: holds for both
   families (§3).
2. The trunk can run a `.jjtl` over a kernel Brief inside vitest. Read: holds, the q5 probe of P-2026-12-04-1906's
   sibling discovery does it with the joiner mocked (§3, item 4).
3. The oracle of the arbiter verdicts exists for all five arbiter Briefs. Read: partly. `out/*.nuxmv.md` covers
   `arbiter3` (as `arb3`), `arb3_fixed`, `arb3_rr`; the two `_a1` Briefs have their verdicts in
   `out/assume/*_a1.nuxmv.log` instead (§3, item 3).

## 2. Files read

- `docs/decisions.md` rows R-HWF-1 to R-HWF-14 (through `npm run decisions`).
- `docs/discovery/discovery_2026-12-04_tlm.md` §0, §3, §4, §5, §7, §8, §9.
- `docs/discovery/harness/probe_2026-12-04_tlm_q2_cases.test.ts` (whole, 370 lines).
- `docs/discovery/harness/probe_2026-12-04_syncrtl_q5_jjtl.test.ts` lines 19-118, 180-251, 274-323; its `.out.txt` tail.
- `frontend/src/model/objectLayer/olTypes.ts` (whole); `frontend/src/model/simulation/bvToSmv.ts` lines 143-144, 150-240.
- `frontend/src/jjtl/SPEC.md` §3.1, §5.5, §7.4; `frontend/src/jjtl/executor/executor.ts` lines 995-1046, 5424-5433.
- `frontend/src/model/objectLayer/__tests__/fromDcnRun.oracle.test.ts` lines 1-30, 103-108.
- micron-proto, read only: `metamodels/Brief.ecore` (class outline), `transformation/Brief2SyncRTL.jjtl` (whole, 328
  lines), `docs/brief-kernel.md` (whole), the heads of the 21 `models/kernel/*.xmi`, the library items, sets and
  ONE_AT_A_TIME pattern of `rv_pf4.xmi` and `arb3_rr_a1.xmi`, `out/arb3*.nuxmv.md` (verdict sections),
  `out/arb3_rr.rtl` lines 14-27, `out/assume/run_nuxmv.sh`, `out/assume/*_a1.nuxmv.log` (verdict lines).
- `fromCompiledNet.ts` was not read in full: only its place beside `fromDcnRun.ts` (directory listing).

## 3. Findings

1. **21 Briefs, two families** (read, heads of the XMI). Five arbiters (`arbiter3` FIXED, `arb3_fixed`, `arb3_fixed_a1`
   FIXED, `arb3_rr`, `arb3_rr_a1` ROUND_ROBIN; library `arbitration` with 0 items, the requesters are the Brief's own
   items with prop `priority`) and 16 cores (library `rv32i`, 32 items, xlen and nregs 4, 8 or 32, 10 or 32 picks,
   templates MULTICYCLE, PIPE3_STALL, PIPE3_FORWARD; requirements ISA_CONFORMANCE, NO_HAZARD, IN_ORDER_RETIRE, and
   PROGRESS on the `_p` Briefs).
2. **Bounds in the Briefs** (read, `out/arb3_rr.rtl:25`): `invar bounded_wait_cpu = wait_cpu <= 3`. The kernel Briefs
   state `bound 3`, written in cycles. R-HWF-10 reads a Brief's bound in transactions; the Briefs are not changed, so
   Brief to TLM reads 3 as three grants to others. The tight TLM bound for three requesters is 2 (q2 probe); 3 gives
   the same verdicts, see the risks.
3. **Verdict oracles** (read). `out/arb3.nuxmv.md:7-9`: mutex, no_spurious_grant, priority hold (Brief `arbiter3`, named
   `arb3`). `out/arb3_rr.nuxmv.md:9`: `- priority (Requirement:priority): FAILS`, bounded waits hold.
   `out/arb3_fixed.nuxmv.md:12-13`: `bounded_wait_dma` and `bounded_wait_io` FAIL, the rest holds.
   `out/assume/run_nuxmv.sh:3`: `every property true on arb3_fixed_a1 and arb3_rr_a1`, confirmed by the verdict lines
   of both logs (all six requirements `is true`).
4. **Running JjTL in a test** (read, q5 probe lines 91-94, 312): `execute(ast, flat, classes)` with the joiner mocked;
   the source is a flat list of `{ id, className, ... , __ref }` records; `SPEC.md` §7.4: `data` is the whole source
   array, so a second root (the TLM library) handed in the same list is reachable by `data.filter(...)`.
   `executor.ts:1013-1037` reads a target metamodel as plain `{ name, allAttributes, allReferences, extends }`.
5. **The SMV back end** (read, `bvToSmv.ts:143-144`): word `and`/`or` are refused (`a.type.kind === 'boolean'` only),
   and the methods `.and()` do not parse (G3); `sext`, `trunc`, `slice`, `concat`, `asSigned` exist; shift amounts
   are literals (G2). Both are worked around as in the q2 probe.
6. **Library slots read template names** (discovery §4.2), confirmed by the item list: `ADD ... FENCE` (32 items, LW and
   SW the only memory operations).

## 4. Plan and file list

| # | File | What |
|---|---|---|
| 1 | `frontend/public/examples/syncrtl/tlm/TLM.ecore` | the metamodel of §3 of the TLM discovery: Program, ComponentClass (with `role`, the port marker), ComponentObject, State, Param (frozen), Reference, Operation (guard, parallel `Assign`s, `params`, `halt`, `haltWhen`), Transaction marker (initiator), Decode marker (input, mask, match), Input, Property; `origin` on every named element. Expressions are JjEL text (`EString`): OL-Core's expressions are JjEL, and the bridge parses them |
| 2 | `.../tlm/Brief.ecore` | verbatim copy (R-HWF-7) |
| 3 | `.../tlm/library-tlm.xmi` | format: a `Library` model conforming to `Brief.ecore` itself (no new metamodel), named `rv32i.tlm`: the same 32 item names, each with `texts` keyed `tlm.*` holding JjEL text over architectural names in `{...}` (`{rs1}`, `{rs2}`, `{pc}`, `{imm_i}`, ...), plus an item `@operands` defining those names over the instruction word; the operators OL-Core cannot take (variable shift, bitwise word operators) are named by `tlm.result.op` with operands `tlm.result.a` and `.b`, and lowered by Brief to TLM generically. The arbitration library has no items, so no TLM slot |
| 4 | `.../tlm/Brief2TLM.jjtl` | entry rule `Brief b -> Program`; arbiters: request, withdraw (R-HWF-14) and grant transactions per requester, the policy from the realization's name as the grant guard (R-HWF-9), one property per requirement with bounds in grants (R-HWF-10), ONE_AT_A_TIME as a guard of the request (no ASSUME in OL-Core, G5); cores: registers unrolled (R-HWF-13), one operation per pick with its Decode marker from mask and match and its effect from the TLM slots |
| 5 | `frontend/src/model/objectLayer/fromTlm.ts` | TLM model (plain object tree) to `OlProgram`, `interleave`; decode to slice comparisons; defects instead of throws |
| 6 | `frontend/src/model/objectLayer/__tests__/fromTlm.test.ts` | unit cases of the bridge, and the 21-Brief gate: Brief to TLM, bridge, `olToSmv`; nuXmv verdicts kept in an oracle written with `TLM_WRITE_ORACLE=1` (as `fromDcnRun.oracle.test.ts` does), checked by sha256 of each `.smv` |
| 7 | `.../tlm/fixtures/` | the 21 Brief XMI (verbatim), the three `out/*.nuxmv.md` (verbatim), `expected-verdicts.json` (the five arbiter Briefs, transcribed with their source), `nuxmv-oracle.json` (written by the test) |

## 5. Risks

- The fixtures are about 2.6 MB (16 core Briefs of 147 to 158 KB each) under `public/`, so they ship with the build.
- Bound 3 read in grants is looser than the measured TLM bound 2: the verdicts are equal, the property is weaker.
- Arbitration knowledge (the three transactions, the policy guard, the requirement kinds) sits in `Brief2TLM.jjtl`,
  not in a library: the arbitration library has no items to carry a slot.
- Core requirements are not properties at TLM (TLM is the ISA, discovery §3); the gate for cores is decode and
  `!halted`. At xlen 32 the nuXmv run may exceed 60 s (G1, G4): recorded and skipped, as the prompt asks.

## 6. Questions

None blocking. 1. Whether the arbitration transactions should move to a library of their own is left for L5's review.
