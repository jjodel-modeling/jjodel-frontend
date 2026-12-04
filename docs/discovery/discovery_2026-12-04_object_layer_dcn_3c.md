# Discovery: object layer slice 3c, the Sync step mode in the DCN front end C

Prompt: P-2026-12-04-1858 (`docs/prompts/claude_2026-12-04_1858_prompt_object_layer_dcn_3c.md`, commit `4389bc373`),
chat C-2026-12-04-1527. Session id not exposed to the agent. Tree `ol-dcn-3c` (worktree `jjodel-w-oldcn3c`), HEAD
`4389bc373`. Executor: Claude Opus 5.5 (`claude-opus-5-5`). Phase 1 of a two-phase run in cascade (RC-21/RC-25).
This report is a set of hypotheses with evidence, not a reference: read the files again downstream.

## 1. Objective

Make `frontend/src/model/objectLayer/fromDcnRun.ts` emit the step mode the model declares (R-DCN-63, the `simDcnStep`
role), so that the `.smv` and `dcnNucleus` run the same mode, and prove nuXmv parity with the nucleus under Sync:
reachable set, `INVARSPEC !halted`, φ and ψ, a step where two contributions of one tick fire together, and one Sync
property expected false, each counterexample replayed on the nucleus. Closes «the Sync path of the oracle has never run».

## 2. Hypotheses under test

1. The simulator and the front end can read the same mode with no new code on the simulator side. **Holds, read**: the
   mode is already a field of the `DcnStepModel` the front end receives (§3, F1).
2. The back end prints a DCN program under Sync with no change. **Holds, measured** (§4): `olToSmv` prints the Sync
   `ASSIGN`, the A2 halts gated by the enabledness, and the W6 obligations as `LTLSPEC G`, and nuXmv reads the text.
3. Under Sync the back end's step equals the nucleus step for every DCN program the front end emits. **Falsified,
   measured** (§4): two operations of one object, enabled by one event, writing one slot, halt `double-assignment` in
   the nucleus and fire first-writer-wins in the `.smv`. The fix is in the front end, through `haltWhen` (A1,
   R-OL-11 names this case), not in the back end.
4. A small fixture where two viewpoints tick together fits a full search of the nucleus. **Holds, measured**: 60
   states, 165 steps, 24 ms under Sync.
5. The drone can serve as the Sync test model. **Falsified, read**: its two monitors `charge` and `drain` are both in
   viewpoint Mode and exclusive (`drone_reduced.smv:17` `en_dji_charge := ev = dcn_tick & (((dji_distance = 0) &
   (dji_speed = 0)) & …` against `:21` `en_dji_drain := ev = dcn_tick & ((dji_battery > 0) & (dji_speed > 0));`), so
   no tick fires two viewpoints together.

## 3. Findings

F1 [read] The simulator reads the mode once per run: `frontend/src/model/simulation/dcn/dcnStep.ts:152`
`export function readDcnStepMode(view: DcnReadView, feature: string | undefined, roots?: readonly string[]): DcnPolicy {`,
`sync` in any case or `true` gives Sync (`:167-168`), and `readDcnStep` records it, `:201`
`return { model, flags, redefines, bareNames, policy: readDcnStepMode(view, stc.dcnStep, roots) };`. The bridge passes it
to the nucleus: `frontend/src/components/editor-v2/sim/simBridge.ts:874-875`
`const stepModel = readDcnStep(input, model, roots);` / `const nucleus = dcnNucleus(stepModel, snapshot, stepModel.policy);`.
Front end C takes the same `DcnStepModel` (`fromDcnRun.ts:670`
`export function fromDcnRun(m: DcnStepModel, snapshot: SimSnapshot, …`), so reading `m.policy` is the same value by
construction; absent reads Interleave (`dcnStep.ts:116-117`).

F2 [read] Front end C ignores it today: `fromDcnRun.ts:635` `stepMode: 'interleave',` and the module comment `:29`
`Refused: Sync, arguments.` (no refusal in code: the mode is silently Interleave). `command grep -n policy` over
`src/model/objectLayer/*.ts` returns nothing; positive control `command grep -c stepMode fromDcnRun.ts` = 1.

F3 [read] Sync in the nucleus: `dcnStep.ts:417` `const key = policy === 'sync' ? DCN_SYNC_SELECTOR : m.redefines.get(c.transition) ?? c.transition;`
groups every candidate of the configuration's one event into one fused transition (`:441-451`), run by `netStep` as one
parallel assignment; a second write of one slot halts, `netStep.ts:317`
`if (written.has(key)) return halted({ kind: 'double-assignment', element: a.element, attr: a.attr });`, σ kept.

F4 [read] Sync in the back end: `olToSmv.ts:455-462` (`next(v) := case halted | halting : v; en_a : …; TRUE : v; esac`),
first enabled writer wins (`:344-355`); per-operation halts gated by enabledness, `:342`
`const syncHalts = interleave ? [] : p.operations.flatMap(op => (halts.get(op) ?? []).map(h => \`(${enabledName(op)} & ${h})\`));`,
`haltWhen` among them (`:327`); A2 gated by the disjunction of enabledness (`:357-366`, R-OL-13). Obligations come from
`olFlatten.ts:562-582` (same object: one obligation per pair of writers; different objects: `w6` defect) and print as
`LTLSPEC G` when the program has events (`olToSmv.ts:469-471`), which every DCN program has.

F5 [read] Events: one event for every monitor (`dcn_tick`), one per invocation (`call_<obj>_<op>`)
(`fromDcnRun.ts:594`). So under Sync only monitors of one instance can fire together; invocations fire alone, with their
redefinitions already fused (3b). Every DCN write targets `self` (3a/3b refusals stand), so W6 across objects cannot
arise and every Sync pair is within one object.

## 4. Measurements

Fixture `__tests__/fixtures/dcn/pipeDcn.ts` (new, Phase 1 scratch, committed in Phase 2): `pipe` with `s0, s1, s2` on
0..3 from 0; static `feed` (`s0 < 3`, `s0 := s0 + 1`) and `drop` (`s0 := 0`); viewpoint Front (exclusive) `Open`,
monitor `shift1` `s1 := s0`; viewpoint Back (overlapping) `Idle` (`s1 == 0`) `clear` `s2 := 0`, `Busy` (`s1 > 0`)
`shift2` `s2 := s1`, `High` (`s1 == 3 and s0 == 0`) `cap` `s2 := 0`; root `sys` with `System.step` bound by
`simDcnStep`; coherence φ `self.s2 <= self.s1`, response `s1 == 3` → `s2 == 3`, k = 1. Scratch probe
`scripts/probe/_tmp_pipe_probe.ts` (untracked), HEAD `4389bc373`, load ~8:

- `readDcnStep` on the fixture: `'sync'`, `'SYNC '`, `true` give `sync`; `'interleave'` and unset give `interleave`.
- Nucleus, full search over the three events: Sync 60 states, 4 halting, 165 steps, 24 ms; Interleave 64 states, 0
  halting, 244 steps, 20 ms. Sync from `0|0|0` on the tick fires `[shift1, clear]` in one step; from `2|1|0`, `shift1`
  and `shift2` give `2|2|1` (two viewpoints, one parallel assignment read on σ).
- The program of today with `stepMode` forced to `sync`, through `olToSmv` and nuXmv 2.2.0: 64 reachable states,
  `INVARSPEC !halted` **true**, φ false, ψ false, obligations `feed/drop`, `clear/shift2`, `clear/cap` true and
  `shift2/cap` **false**. The nucleus halts `double-assignment pipe.s2` on the four σ with `s1 = 3, s0 = 0` (one per value of `s2`),
  where `shift2` and `cap` are both enabled; the `.smv` fires both and the `case` order gives `shift2`'s value. Parity fails exactly
  there.

## 5. Plan for Phase 2

1. `stepMode: this.m.policy ?? 'interleave'`.
2. Under Sync only: for each pair of operations of one object with the same event that write a common slot, add
   `wA ∧ wB` to the `haltWhen` of the first (in program order), where `w` is the guard under which the operation writes
   that slot: its `pre` for a plain operation, the disjunction of the writing contributions' guards for a fused one. With
   the shared event, `en_A ∧ wB` ⇔ `en_A ∧ en_B`. A `haltWhen` folding to `TRUE` becomes `halt: true`, as 3b does; a
   comment names the pair. Interleave untouched: drone, bench and Petri goldens byte-identical.
3. Oracle `fromDcnRun.pipe.oracle.test.ts` with `fixtures/dcn/dcn-pipe-oracle.json` and golden `pipe.smv`
   (`OL_WRITE_PIPE_ORACLE=1`): reachable set by hash against the Sync search; `!halted`, the `shift2/cap` obligation, φ
   and ψ with counterexamples replayed (a Sync replay steps `DCN_SYNC_SELECTOR` on `ev` alone, a step with no candidate
   is the stutter); ψ's first window checked against `coherenceHits` as in 3a; witness
   `G !(pipe_s0 = 2 & pipe_s1 = 1 & pipe_s2 = 0 & X (pipe_s1 = 2 & pipe_s2 = 1 & !halted))` (false: one step moves two
   stages), replayed, label candidates `shift1` and `shift2`. The same witness on the Interleave program (`step` unset)
   is expected true, recorded in the oracle.
4. Unit tests `fromDcnRun.sync.test.ts`, programs built inside each `it`, one per rule, with a mutation bench.

## 6. Risks

- The obligation `shift2/cap` stays false on the fixture: it reports the same defect as the halt. That is R-OL-1 («a
  failed obligation is a defect») and the DCN double write is a model defect; the fixture keeps it on purpose.
- A `haltWhen` on the first operation of a pair halts the whole Sync step (`halted | halting` keeps every variable), as
  the nucleus keeps σ; the reason (`double-assignment` vs `domain`) is not in the `.smv`, as in 3b.
- R-DCN-52: `dcn_to_esm` stays Interleave-only; not in scope.

## 7. Files read

- `docs/discovery/discovery_2026-12-04_object_layer_dcn_3b.md` whole; `discovery_2026-12-01_dcn_step_mode_role.md`
  whole; the R- rows injected in the prompt (R-DCN-63, R-OL-1, -11, -12, -13, -17, -18, R-DCN-22, -23, -4).
- `frontend/src/model/simulation/dcn/dcnStep.ts:20-204, 283-467`; `netStep.ts:300-325`; `dcn/dcnRoles.ts:111-162`;
  `roleCatalog.ts:258-300`; `components/editor-v2/sim/simBridge.ts:874-875` (grep).
- `frontend/src/model/objectLayer/fromDcnRun.ts:1-170, 400-688`; `olToSmv.ts:1-50, 260-486`; `olFlatten.ts:555-584`.
- `__tests__/fromDcnRun.bench.oracle.test.ts` whole; `fromDcnRun.oracle.test.ts:1-40, 180-369`;
  `fixtures/dcn/benchDcn.ts` whole; `droneDcn.ts` whole; `drone_reduced.smv:1-29`.

## 8. Questions

1. Test model. Recommended: the pipe fixture only; the drone has no two-viewpoint tick (hypothesis 5).
2. Sync double write of two operations. Recommended: front-end `haltWhen` on the first of the pair (plan §5.2); no
   back-end change, so no stop.
3. Witness on Interleave. Recommended: record its verdict (expected true) in the same oracle, from the program with
   `step` unset, as evidence that the mode reaches the `.smv`.
4. Provisional row. Recommended: one R-OL row, «under Sync front end C halts a double write of two operations of one
   object on one event through `haltWhen`», marked provisional, unattended.
