# Discovery: `dcn-tick` on a board Clock, Phase 1 (P-2026-12-04-1945)

- Prompt-ID: P-2026-12-04-1945 (`docs/prompts/`, commit `14facd929`)
- Chat: C-2026-11-30-2155
- Tree: `~/jjodel-w-dcntickclock`, branch `dcn-tick-clock`, HEAD `14facd929`
- Executor: Claude Opus 5.5
- This report is a set of hypotheses with evidence, not a reference: read the files again downstream.

All claims are **read** on HEAD `14facd929` unless tagged otherwise; nothing was run in this phase.

## Goal

Confirm on the trunk the three findings of `docs/discovery/discovery_2026-12-04_dcn_empty_tick.md` §Q3 that the
prompt builds on, locate the panel's DCN test, the board binding's storage and stale display, and the nuXmv column;
compare with the unmerged commit `369249219` (branch `dcn-clock-monitors`) to decide what to port.

## Hypotheses

- H1. The board editor's «Fires event» lists only what `boardContextOf` returns, and on a DCN model that is the
  empty context. **Holds.**
- H2. `clockEnables` is structural only, so a bound Clock on a DCN run would press empty ticks. **Holds.**
- H3. The board's Button greys by the structural set too, while the panel's DCN inputs grey by `dcnInputOff`. **Holds.**
- H4. `369249219` offers the Tick before Reset (so no "only after Reset" fallback is needed). **Holds**, through a
  compile of the DCN model in the editor (`dcnBoardEvents`), which the trunk can do: `dcnInputOf` and `compileDcn`
  are the ones the problems overlay and `startDcnRun` already call.
- H5. A stale `dcn-tick` binding shows `(missing)` with no new code. **Holds**: `dcn-tick` is not a lookup id.

## Files read

- `frontend/src/components/editor-v2/sim/simBoard.ts` (1-210, 476-580)
- `frontend/src/components/editor-v2/sim/simBoardClock.ts` (1-100)
- `frontend/src/components/editor-v2/sim/simBridge.ts` (740-930)
- `frontend/src/components/editor-v2/sim/SimBoardEditor.tsx` (138-142, 248, 405-411, 560-566)
- `frontend/src/components/editor-v2/sim/simBoardDevices.tsx` (535-543)
- `frontend/src/components/editor-v2/sim/simBoardFace.ts` (63-72, 177-183)
- `frontend/src/components/editor-v2/sim/SimulationPanel.tsx` (455, 560-610, 1320-1335, 1462-1475)
- `frontend/src/components/editor-v2/sim/simNucleus.ts` (20-55), `simDcnRuns.ts:52`
- `frontend/src/model/simulation/dcn/dcnCompile.ts:51`, `dcnPanelText.ts:31-32, 121, 141`
- `frontend/src/model/dcn/dcnOracle.ts:234`, `frontend/src/model/objectLayer/fromDcnRun.ts:649`
- `frontend/src/components/editor-v2/sim/__tests__/simBridge.test.ts` (3200-3260, 3339-3450),
  `simBoardClock.test.ts` (test list), `simBoard.test.ts` (test list)
- `git show 369249219` (SimulationPanel, simBoard, simBoardClock, simBridge, simBridge.test hunks)

## Findings

F1 (H1). `simBoard.ts:161-162`: `const stc = netStcFromRoles(bag);` / `if (!stc) return null;`. The editor turns
`null` into the empty context, `SimBoardEditor.tsx:248`: `return boardContextOf(lookup, modelId, ...) ?? emptyContext(modelId);`,
whose `events: []` (`:140`). The event select then reads `SimBoardEditor.tsx:410`:
`{choices.length === 0 ? 'None in this model' : 'Choose…'}`. The card uses the same function before Reset,
`simBoardDevices.tsx:542`: `return current ? boardContextOfRun(current, now, configModelId) : boardContextOf(now, modelId, configModelId);`.
After Reset `boardContextOfRun` lists `run.alphabet`, `dcn-tick` included, but labels it with `objectLabel(lookup, id, ...)`
(`simBoard.ts:177`), not the panel's «Tick».

F2 (H2). `simBoardClock.ts:90-91`:
`return panelInputs(runStatus(run), nucleusOf(run).structuralInputs(run.config.state)).events.has(event);`.
The DCN nucleus delegates the structural test to `netStep` (`dcnStep.ts:462`: `structuralInputs: state => structuralInputs(net, state)`),
over a placeless net, so the test is true whenever the run is Running; the earlier discovery measured it true in 2038
empty-tick states (not re-measured here).

F3 (H3). `SimulationPanel.tsx:1470`: `inputs={{ status, eventsOn: view.inputs.events, noCandidate: view.noCandidate, asks: view.asks }}`;
the board face reads it at `simBoardFace.ts:180`: `const on = v.eventsOn.has(event);`. The panel's own DCN inputs read
`SimulationPanel.tsx:1324`: `const on = view.status === 'Running' && !view.dcnOff.has(id);`, with `dcnOff` filled from
`dcnInputOff` at `:583-586`.

F4. How the panel knows a run is DCN: on the run, `dcnRunOf(run.net)` (`simDcnRuns.ts:52`, registered by
`startDcnRun`, `simBridge.ts:879`); in the panel, `const dcnEngine = modelEngine === 'dcn';` (`SimulationPanel.tsx:455`).
`startRun` takes the DCN branch only when the Petri roles make no STC, `simBridge.ts:754`:
`if (!stc) return (dcnStcFromRoles(bag) ? startDcnRun(...) : null)`. `dcnInputOff` is `simBridge.ts:923-930`; for the
tick its words are `'no monitor of an active class contributes'` (`dcnPanelText.ts:141`).

F5. The panel's Tick label: `DCN_TICK_LABEL = 'Tick'` (`dcnPanelText.ts:32`), returned by `dcnCandidateLabel` for
`DCN_TICK_EVENT` (`:121`); the event id is `'dcn-tick'` (`dcnCompile.ts:51`).

F6 (H5). A binding stores the event id (`{ kind: 'event', event: id }`, `SimBoardEditor.tsx:565`). A stored id not in
the context's events shows `(missing)` in the select (`SimBoardEditor.tsx:411`) and in the caption
(`simBoard.ts:481`: `?? (ctx.exists(id) ? ctx.nameOf(id) : '(missing)')`); `exists` is `!!lookup[id]`, false for
`dcn-tick`, so the device is flagged `'The event no longer exists.'` (`simBoard.ts:189`).

F7. nuXmv column: `nuxmvOf`, `simBoard.ts:529-561`. A bound Clock reads `` `event = ${eventCaption(ctx, b.event)}` ``
(`:541`), the wording of every event input; an unbound device reads `'—'` (`:532`), which is what a DCN Clock shows
today because no event can be chosen. With the context fixed the row reads `event = Tick`: an input of the
environment, the Clock itself not exported. The exporters name the tick `tick` (`dcnOracle.ts:234`) and `dcn_tick`
(`fromDcnRun.ts:649`); the column names the board's label, as it does for every event, so no special case is needed.

F8 (H4). `369249219` hunks and their trunk status:
- `simBridge.ts`: `dcnAlphabet(compiled, stepModel)` shared by `startDcnRun` and a new `dcnBoardEvents(lookup, modelId, configModelId)`.
  The trunk's `readDcnStep` takes a third argument, the roots (R-DCN-63, `simBridge.ts:873-874`), so the port passes them.
- `simBoard.ts`: the DCN fallback in `boardContextOf`, and `candidateLabel` for a DCN run in `boardContextOfRun`. Ports as is.
- `simBoardClock.ts`: `clockEnables` adds `!dcnRunOf(run.net) || dcnInputOff(run, event, {}) === null`. Ports as is.
- Not in the commit: the board's Button (F3). New in this lane.
- Out of this lane: Monitors section, `NetContribution`, `dcnMonitorsView`, scss.

F9. Tests: the trunk's `simBridge.test.ts` keeps the DCN helpers the old tests used (`DCN_BAG` `:3220`, `dcnLookup`
`:3243`, `dcnStarted` `:3259`, `D_monitors` `:3200`); the R-SIM-136 microwave numbers are pinned at
`simBoardClock.test.ts:571` and stay untouched.

## Dependencies and risks

- `boardContextOf` on a DCN model compiles it (`compileDcn`, `readDcnModel`, `readDcnStep`) each time the editor's or
  the card's memo recomputes; the problems overlay already pays this per validation. Petri path unchanged: the DCN
  branch runs only where `boardContextOf` returned `null`.
- The editor context lists the run's alphabet (tick first, then the invocations), as the run context does after Reset,
  so a binding made before Reset resolves the same after it. This offers the invocations on the board too.
- `clockEnables` changes only when `dcnRunOf(run.net)` is set; Petri, ESM and microwave runs never register there.

## Open questions

None blocking: no finding contradicts the plan, so Phase 2 proceeds (prompt, Phase 1).
