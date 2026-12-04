# Discovery: how the DCN step treats an empty tick today (part A of the dcn-tick ratification)

- Prompt-ID: P-2026-12-04-1550 · prompt `docs/prompts/claude_2026-12-04_1550_prompt_dcn_empty_tick_discovery.md` (committed in `c35614870`) · chat C-2026-11-30-2155 · front `dcn`
- Session: lane session of P-2026-12-04-1550 (the id is not visible to the executor)
- Tree: `~/jjodel-w-dcnemptytick`, branch `dcn-empty-tick-disc`, HEAD `c35614870`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference: whoever uses it downstream rereads the real files.

## Goal

Alfonso ratified part A of `docs/ratifiche/claude_2026-12-04_memo_proposta_dcn_tick_clock_class_predicates.md`
(one global `dcn-tick`, bindable to a board Clock; an empty tick is not a step; the manual Tick is on only when some
contribution is enabled; nothing enabled is a deadlock; `dcn_to_esm` and the oracle under the same rule). Find what the
code does today and what each piece would take.

## Hypotheses under test (and verdicts)

- H1. Pressing `dcn-tick` with no enabled monitor makes a step. **Partly.** The nucleus answers a `discard` with σ
  unchanged under Interleave and Sync (measured); the bridge records it as a trace entry (measured, trace +1). It is a
  step in the engine and the trace, not a fired step.
- H2. `dcn-tick` is always counted as enabled, so a DCN run never deadlocks. **Falsified.** Run status evaluates the
  tick's guards; with every guard false a net of guarded transitions is `Deadlock` (measured). The drone and the crossing
  never deadlock for another reason: they have static operations with no precondition (8 of 13, 5 of 25 transitions).
- H3. The manual Tick is on when no monitor is enabled. **Falsified.** It is off in every empty-tick configuration
  measured (261 on the drone, 1777 on the crossing), since `69d4a4da7` (P-2026-11-08-1606).
- H4. A board Clock can press `dcn-tick` today and honours R-SIM-136. **Falsified on both counts.** The board editor
  offers no event at all for a DCN model; and `clockEnables` is structural, so for a DCN run it is true in every
  empty-tick configuration (measured): a Clock would press each empty tick as a discard step.
- H5. `dcn_to_esm` emits self-loops for an empty tick. **Falsified.** The planner emits a transition only for a
  contribution present in the from-state; the self-loops it emits are R-DCN-51's (operations of an object with no
  viewpoint), not ticks. The memo's «R-DCN-53» is R-DCN-51.
- H6. The oracle digests of the drone change under the new rule. **Falsified.** The oracle walks only enabled entries,
  so an empty tick is never a step on either side; walks and bridge digests are byte-identical to the trunk (measured).

## Files read (full paths, repo-relative)

- `docs/ratifiche/claude_2026-12-04_memo_proposta_dcn_tick_clock_class_predicates.md` (whole)
- `frontend/src/model/simulation/dcn/dcnStep.ts` (whole), `frontend/src/model/simulation/dcn/dcnCompile.ts` (whole)
- `frontend/src/model/simulation/netStep.ts` lines 70-390
- `frontend/src/model/simulation/dcn/dcnPanelText.ts` lines 120-193
- `frontend/src/components/editor-v2/sim/simBridge.ts` lines 745-756, 850-930, 1355-1414, 1510-1607, 1640-1719
- `frontend/src/components/editor-v2/sim/SimulationPanel.tsx` lines 560-609, and greps for `dcnOff`
- `frontend/src/components/editor-v2/sim/simBoardClock.ts` lines 80-100
- `frontend/src/components/editor-v2/sim/simBoard.ts` lines 140-219; `SimBoardEditor.tsx` lines 125-164, 236-250
- `frontend/src/model/dcn/dcnToEsm.ts` lines 1-84, 690-806; `frontend/src/model/dcn/dcnOracle.ts` lines 1-80, 495-694
- `frontend/src/model/objectLayer/olToSmv.ts` lines 8-30 and greps; `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` §9.4 (lines 278-295) and line 77
- `docs/decisions.md`: R-DCN-51, R-DCN-52, R-DCN-59, R-DCN-67, R-OL-3 (and the rows injected in the prompt)
- `frontend/scripts/probe/dcn-oracle-probe.ts` header, `dcn-to-esm-probe.ts` lines 20-60 and 225-252, `dcn-drone-ranged-fixture.ts` lines 42-70
- `docs/log-inbox/dcn.md` lines 105-170

## Measurements (this phase, on HEAD `c35614870`)

Scratch probes under `frontend/scripts/smoke/_tmp_*` (gitignored), deleted before closure. Exports:
`~/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel` and `dcn-crossing-objects.jjodel`, runs started through
`startRun` with the probes' `recordOf` stand-in of buildEvalContext, 20 seeds (1000..1019), ≤ 300 random steps each over
all enabled candidates. At each configuration with no `dcn-tick` candidate: the panel's `dcnInputOff`, the Clock's
`clockEnables`, a Sync nucleus `dcnNucleus(model, snapshot, 'sync')` stepped directly, then `pressInput` of the Tick with
no selector. Run: `npx --no-install tsx scripts/smoke/_tmp_dcn_empty_tick.ts`, exit 0. Output (verbatim, trimmed to the
counters):

```
MEAS drone alphabet 12 (tick true), entries 13, ticks 2
 "status:Running": 4818, "empty-tick configs": 261,
 "empty-tick: manual Tick OFF": 261, "empty-tick: clockEnables true": 261,
 "empty-tick: sync candidates 0": 261, "empty-tick: sync step discard (σ same object)": 261,
 "empty-tick: press discard, trace +1, σ same": 261, "end:max": 5, "end:halted": 15
MEAS drone example {"step":138,"lastStep":"Tick: discarded, no contribution accepted it","status":"Running","off":"no monitor of an active class contributes","clock":true}
MEAS crossing alphabet 10 (tick true), entries 25, ticks 4
 "status:Running": 6000, "empty-tick configs": 1777,
 "empty-tick: manual Tick OFF": 1777, "empty-tick: clockEnables true": 1777,
 "empty-tick: sync candidates 0": 1777, "empty-tick: sync step discard (σ same object)": 1777,
 "empty-tick: press discard, trace +1, σ same": 1777, "end:max": 20
```

No configuration with nothing enabled was reached (no `nothing-enabled` counter appeared). Deadlock control
(`_tmp_dcn_deadlock_ctl.ts`, exit 0): `runStatus` of the started run with every guard forced `false`, on the run's net
and on the net restricted to its guarded transitions:

```
MEAS dcn-drone-objects guarded-only net, all guards false: Deadlock; unguarded ticks 0; unguarded ids 5,6,7,8,9,10,11,12
MEAS dcn-drone-objects status live Running; all guards false Running; tick structural true; unguarded transitions 8/13
MEAS dcn-crossing-objects guarded-only net, all guards false: Deadlock; unguarded ticks 0; unguarded ids 0,3,4,15,16
MEAS dcn-crossing-objects status live Running; all guards false Running; tick structural true; unguarded transitions 5/25
```

Oracle: `node scripts/run-quiet.mjs oracle-test -- npx vitest run src/model/dcn/__tests__/dcnOracle.test.ts
src/model/simulation/dcn/__tests__/dcnStep.test.ts`: 2 files, 47 tests passed. Drone probe
`ORACLE_PARTS=walks npx --no-install tsx scripts/probe/dcn-oracle-probe.ts`, exit 0, `ALL GREEN`:
`walks 200, steps 53601, deadlocks 0, divergences 0`, certified. Digests (sha256 of the report part without `seconds`,
first 16 hex, the recipe that reproduces the logged ones): walks `d51de60da9205865`, bridge `5a5c7955967c1f83`, both
equal to the trunk values in `docs/log-inbox/dcn.md` (P-2026-12-02-1000). The BFS (540 s cap) was not re-run; the
crossing oracle was not run (its plan has defects, the oracle skips it, P-2026-12-02-1000).

## Findings

### Q1. The DCN step on an empty tick

F1 (read). Every tick is triggered by the one event, `dcnCompile.ts:330`: `triggers: kind === 'tick' ? [DCN_TICK_EVENT] : [id],`;
a monitor always carries a class to be active, so its transition is always guarded, `dcnStep.ts:252`:
`const guarded = e !== undefined && (e.guard.precondition !== null || e.guard.classifiedAs !== null);`.

F2 (read + measured). No candidate and no selector is a discard, `netStep.ts:292-296`:
`: { kind: 'discard', next: { state: cfg.state, event: null }, label };`. Sync takes the same path, `dcnStep.ts:398`:
`if (cs.candidates.length === 0 || selector === null) return netStep(net, cfg, selector, g, a, derived);`.
Measured: discard with σ the same object under Sync (nucleus) and under Interleave (bridge), 261 + 1777 times.

F3 (measured). The bridge commits the discard as a trace entry: `trace +1` at every empty-tick press, Last step
`Tick: discarded, no contribution accepted it` (`dcnPanelText.ts:174-175`). This is R-SIM-16's totality: «un evento che
non abilita nessun arco produce uno scarto a stato invariato». The engine needs no change for the ratified rule: the
rule is one of the interface (who may press), as R-SIM-16 and R-SIM-136 already put it.

F4 (read). Sync is not wired into the app: `simBridge.ts:873` `const nucleus = dcnNucleus(stepModel, snapshot);` (the
policy defaults to `'interleave'`, `dcnStep.ts:248`), and `dcnRoles.ts` has no step-mode role (grep `mode|policy` on the
file: only coherence comments; positive control: the same grep hits line 74). R-DCN-63 is ratified but not implemented;
Sync is measured on the nucleus only, as the object-layer spec already notes (line 333, «until it lands, Sync parity is
measured on the bench only»).

### Q2. Deadlock and the manual Tick

F5 (read + measured). Status evaluates guards over ε and the alphabet, `netStep.ts:368-371`:
`if (candidates(net, { state: cfg.state, event }, guards).candidates.length > 0) return 'Running';` … `return 'Deadlock';`,
called by `runStatus`, `simBridge.ts:1587-1591`. `dcn-tick` is in the alphabet only when a tick exists
(`simBridge.ts:894`) and counts only when a monitor's guard holds. So «no enabled invocation and no enabled monitor is a
deadlock» already holds. Measured: the guarded-only nets with every guard false are `Deadlock`; the full nets stay
`Running` only through their unguarded static operations (drone 8/13, crossing 5/25). No DCN test pins a DCN `Deadlock`:
`grep -c Deadlock` over `model/simulation/dcn/__tests__/*.ts` is 0 for all 8 files (positive control: the same grep on
`simBridge.test.ts` hits, e.g. line 491).

F6 (read + measured). The manual Tick follows the rule already. `SimulationPanel.tsx:579-586` fills `dcnOff` from
`dcnInputOff` (`simBridge.ts:921-928`, nucleus candidates), and `SimulationPanel.tsx:1316`:
`const on = view.status === 'Running' && !view.dcnOff.has(id);`. Title `no monitor of an active class contributes`
(`dcnPanelText.ts:141`). Measured off in all 2038 empty-tick configurations, on in all 8780 others.

F7 (read). The board's Button does not follow it: the board receives the structural set,
`SimulationPanel.tsx:1462` `inputs={{ status, eventsOn: view.inputs.events, … }}`, `view.inputs` being
`panelInputs(status, structuralInputs(r.net, r.config.state))` (line 561), where a tick with an empty preset is always in.

### Q3. The Clock (simulator front: files and lines only, no edit proposed)

F8 (read). The comment at `dcnCompile.ts:50` («the Clock's press, R-SIM-122») is an intention: the board editor cannot
bind `dcn-tick`. `SimBoardEditor.tsx:248`
`return boardContextOf(lookup, modelId, …) ?? emptyContext(modelId);`, and `boardContextOf` returns `null` on a DCN
model, `simBoard.ts:161-162` `const stc = netStcFromRoles(bag); if (!stc) return null;` (a DCN run is chosen exactly when
`netStcFromRoles` is null, `simBridge.ts:752-754`). The empty context has `events: []` (`SimBoardEditor.tsx:140`), so the
Event choice of a Clock lists nothing. While a run exists, the live board reads the run's alphabet,
`simBoard.ts:177` `run.alphabet.map(id => ({ id, label: objectLabel(lookup, id, stc?.eventIdentifier) }))`, which
does contain `dcn-tick`; its label goes through `objectLabel` of a non-element id, not `DCN_TICK_LABEL` (read, not
measured).

F9 (read + measured). R-SIM-136 is implemented by `clockEnables`, `simBoardClock.ts:90-91`:
`return panelInputs(runStatus(run), nucleusOf(run).structuralInputs(run.config.state)).events.has(event);`, structural by
design («Its guards are not read», line 87). On a DCN run the class test is a guard, so `clockEnables` is true in all
2038 measured empty-tick configurations: a bound Clock would press each one, a discard and a trace entry, and the face
would count it as a tick, not `idle`. The DCN path does not honour R-SIM-136's «a tick that enables nothing is not a
step»; the panel's own button rule for DCN (F6) is the admissibility test R-SIM-16's cross-reference of 2026-11-29
already records.

### Q4. The oracle and `dcn_to_esm`

F10 (read). No empty-tick self-loop in the plan: `dcnToEsm.ts:730-731`
`const active = a.contributions.filter(c => c.className === null || from.classes.includes(c.className)); if (active.length === 0) continue;`.
A monitor C → C transition exists only when the monitor is present in C and the guard is satisfiable: it is a fired
step on both sides. The self-loops of the plan are R-DCN-51's, `dcnToEsm.ts:12-13`: «one single-state machine per
object with no viewpoint whose operations are self-loops (R-DCN-51)»; `docs/decisions.md:8284-8286`: «An object with no
viewpoint gets a one-state machine whose operations are self-loops … the self-loops keep the two traces the same
length». These are operations, not ticks, and stay under the new rule. The memo's R-DCN-53 is the generated variables
and halting row, not this one. The tick is offered per enabled monitor, R-DCN-59 (`decisions.md:8324-8325`).

F11 (read + measured). The oracle compares enabled entries only: `dcnOracle.ts:503`
`for (const input of dcnInputs) for (const c of dcnCandidates(pair.dcn, input).candidates) dcnSteps.push(…)`, and a walk
ends on no candidate, `dcnOracle.ts:657` `if (choice === null) return end(n, 'deadlock');`. A discard is never chosen,
so the oracle already compares under «an empty tick is not a step». Digests unchanged (Measurements).

### Q5. Export

F12 (read). Object-layer route: §9.4 maps a monitor to «an operation triggered by the `dcn-tick` event (R-OL-3), gated
by `invariant_D`, with no precondition» (spec line 286). The tick is a value of `IVAR ev`; an empty tick is `sel = idle`,
`olToSmv.ts:387` `const idle = [\`(${HALTED} | !any_enabled)\`, …` with `any_enabled` the disjunction of the per-event
`en_*` (line 364): a stutter that keeps every variable, required for a total relation. That is the Kripke image of
«not a step», and ψ already counts fired steps only (R-OL-12). An optional environment restriction
(`ev = dcn_tick -> some tick enabled`, the cooperative environment of R-SIM-16) would remove even the stutter; nothing
requires it. No DCN front end exists in `model/objectLayer/` yet: `grep -rli dcn frontend/src/model/objectLayer` exit 1,
positive control `grep -rli interleave` hits `olToSmv.ts`, `olPrint.ts`, `fromCompiledNet.ts`.

F13 (read). ESM route: the generated machine's `tick` is an ordinary event; a hand press of it with no enabled
transition is a discard (R-SIM-16), and its `.smv` through front end C uses the same `idle`. The tick stays an input;
the Clock is not exported (R-SIM-122 (3)). Nothing else is needed in either export.

## Risks

- R1. Changing `clockEnables` to the DCN admissibility test touches R-SIM-136's text («the test is structural»): it needs
  an R-SIM precision for DCN runs, by the simulator front.
- R2. Old scenarios and traces contain empty-tick discards pressed before `69d4a4da7`; the engine keeps them replayable
  (discard stays total), so no migration is needed as long as the engine is not changed.
- R3. Making the engine refuse an empty tick (`inadmissible` instead of `discard`) would break R-SIM-16's totality, the
  existing tests `dcnStep.test.ts:288` and `:316` («the next tick is a discard»), and the scenario replay. Not recommended.
- R4. Sync (F4) is unwired: any statement about Sync in the app is today a statement about the bench only.

## Plan (Q6), corrected by the code

The expected shape (1)..(4) is too big on the dcn side: lane (1) is mostly done and (2) needs no change.

1. **dcn, small (tests only, ~1 file, ~60 lines).** Pin the rule as it stands: a DCN run whose only transitions are
   guarded reaches `Deadlock` when nothing is enabled (a fixture in `simBridge.test.ts` or `dcnStep.test.ts`), the
   manual Tick off on an empty tick (exists: `simBridge.test.ts` `dcnInputOff` block, ~3352-3418), and the empty-tick
   press a discard (exists). Optionally a row precising R-DCN for A3 as «an interface rule, the engine stays total».
2. **dcn, none.** `dcn_to_esm` and the oracle already comply (F10, F11); record it in the ratification row, R-DCN-51
   unchanged.
3. **dcn, separate.** R-DCN-63 wiring (step-mode role in `dcnRoles.ts`, policy into `dcnNucleus` at
   `simBridge.ts:873`): not part A, but the prompt's «Sync after R-DCN-63» presumes it. Size: medium, 3-4 files.
4. **dcn, separate discovery.** Memo part C (predicate names: JjEL parse, `dcnHandles.ts`, well-formedness).
5. **simulator front, small-medium (3 files).** (a) `simBoardClock.ts:90`: for a DCN run, the tick test is the
   nucleus admissibility the panel uses (`dcnInputOff(run, event) === null`), with an R-SIM precision of R-SIM-136;
   (b) the board Button's `eventsOn` (`SimulationPanel.tsx:1462`) minus `dcnOff`, the same rule; (c) the editor context
   for a DCN model (`simBoard.ts:158-170`, `SimBoardEditor.tsx:248`): `boardContextOf` builds a context from the DCN
   compile (alphabet `dcn-tick` + invocations, label `DCN_TICK_LABEL`), so a Clock can be bound before Reset. The LED
   classification source (memo B) is a separate lane after part C.

## Questions for Alfonso

1. The engine stays total (an empty tick pressed by any means is a discard step, R-SIM-16) and the rule lives in the
   interface (panel, board Button, Clock)? Recommended: yes, it is what the panel already does and what R-SIM-136 says.
2. Lane (1) as a tests-only lane, folded into the ratification row of part A rather than a lane of its own? Recommended: fold it, ~60 lines of tests.
3. The R-DCN-63 wiring before or after the board lane? Recommended: after; part A does not depend on Sync (both policies discard alike, measured).
4. The board-side work (5a-5c) goes to the simulator front's owner chat C-2026-10-10-1620 as one lane? Recommended: yes, one lane, with the R-SIM-136 precision ratified first.
5. The object-layer export keeps the `idle` stutter for an empty tick, with no environment restriction on `ev`? Recommended: yes, the stutter is required for totality and ψ already counts fired steps.
