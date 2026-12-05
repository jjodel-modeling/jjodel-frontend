# Discovery — D4 in the panel: «Export to nuXmv…», «Load counterexample…», replay with initial values (lane L6b)

- Prompt-ID: P-2026-12-05-0615 (`docs/prompts/claude_2026-12-05_0615_prompt_opsem_d4_panel.md`)
- Chat: C-2026-12-05-0140
- Tree: `/Users/alfonso/jjodel-w-opsemd4`, branch `sim-opsem-d4`, HEAD `0abc39be0`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference: whoever uses it downstream reads the real files again.

## 1. Goal

Find where the two menu items, the load dialog, the replay with `initial` and the loop marker go, and what each one
can reuse, so Phase 2 touches as few files as possible.

## 2. Files read

- `frontend/src/components/editor-v2/sim/SimulationPanel.tsx` (windows 160-189, 660-859, 995-1130, 1290-1550)
- `frontend/src/components/editor-v2/sim/simBridge.ts` (windows 730-940, 1704-1708)
- `frontend/src/components/editor-v2/sim/simOlRuns.ts` (whole)
- `frontend/src/components/editor-v2/sim/simScenarios.ts` (whole)
- `frontend/src/components/editor-v2/sim/SimInspector.tsx` (window 325-430)
- `frontend/src/components/editor-v2/sim/SimTimeline.tsx` (whole)
- `frontend/src/components/editor-v2/sim/SimInputDialog.tsx` (whole)
- `frontend/src/components/editor-v2/sim/simulation-panel.scss` (window 1260-1350)
- `frontend/src/model/objectLayer/counterexample.ts`, `olSmvExport.ts` (whole); `olNucleus.ts` (68-84); `olToSmv.ts` (51-64, 490-498)
- `frontend/src/model/objectLayer/__tests__/counterexample.test.ts` (1-175), `fixtures/counterexample/gcd_free.cex.txt` (1-40 of 39 lines: whole)
- `frontend/src/components/editor-v2/sim/__tests__/simOlRun.test.ts` (1-45 of 207)
- `frontend/scripts/gates/check-codegen-lazy.ts` (grep of its constants)

## 3. Hypotheses and verdicts

H1. *The M1 face already has an overflow menu where the two items can go.* **Falsified** (measured, HEAD `0abc39be0`).
`command grep -c "three-dots" SimulationPanel.tsx` prints `0` with exit 1; the positive control `command grep -c
"bi-toggles"` on the same file prints `1`. The header holds the board toggle, the inspector toggle and Collapse only
(`SimulationPanel.tsx:1079-1114`): «`<div className="sim-panel__header">`». A menu has to be made: a `bi-three-dots-vertical`
header button, shown only while the model has an OL run, opening a two-item dropdown.

H2. *The Reset chooser does not take recorded initial values yet; simBridge must learn it.* **Falsified** (read).
`startOlRun` already reads `ol.initials` (`simBridge.ts:908-913`): «`const chosen = given.find(x => x.element === v.object && x.attr === v.attribute);`»
and the panel's `resetRun` already passes an array through (`SimulationPanel.tsx:708-709`):
«`deps ? { deps, ...(Array.isArray(initials) ? { initials } : {}) } : undefined`». What draws on replay is the call
`resetRun()` without arguments in `onReplayScenario` (`SimulationPanel.tsx:806`): «`const refused = resetRun();`».
Replay with `initial` is one argument there: `resetRun(scenario.initial ?? undefined)`. `ScenarioInput` and
`InputValue` are structurally compatible (`scenarioCodec.ts:60-64`, `simBridge.ts:1704-1708`).

H3. *The run keeps the `OlProgram` an export needs.* **Falsified** (read). `OlRunText` holds `nucleus`, `trace`,
`classOf`, `initial` (`simOlRuns.ts:25-33`); `nucleus.program` is the flat program (`olNucleus.ts:69`: «`readonly program: OlFlatProgram;`»),
while `exportOlSmv` takes the `OlProgram` (`olSmvExport.ts:14`). Two ways: store it on `OlRunText` (an optional field,
but `simOlRuns.ts` is outside DOVE), or compile it again in the bridge through the private `compileOl`
(`simBridge.ts:863`). The semantics text and the model are in the run signature (R-SIM-153), so a live run's program
is the one a recompilation gives.

H4. *`counterexample.ts` and `olSmvExport.ts` must be imported lazily.* **Partly** (read). The gate checks only
`src/codegen/` (`check-codegen-lazy.ts:49`: «`const CODEGEN = 'src/codegen/';`»). `counterexample.ts` has no runtime
import (its header, lines 18-20), so a static import costs nothing. `olSmvExport.ts` pulls `olToSmv` and its
translators; L2 loads the OL nucleus by dynamic import (`SimulationPanel.tsx:173-177`), so the export follows that
pattern.

H5. *A scenario recorded from an OL run replays.* **Falsified for free variables** (read). `recordScenario` keeps the
steps only (`simScenarios.ts:57-64`), and the panel's save writes `{ name, steps }`
(`SimInspector.tsx:426`): «`writeScenarios([...stored.scenarios, { name: newScenarioName(...), steps: recording.steps }]);`».
Replay then draws the free variables with a fresh seed (`SimulationPanel.tsx:806`, `simBridge.ts:739-741`), so a
saved gcd_free run diverges at step 1 for most draws. This is L2's behaviour, not D4's, but «replay with `initial`»
fixes it for free if the recording carries the run's `initial` (Q3).

H6. *The timeline can show a marker without moving anything.* **Holds** (read). `SimTimelineRow` is a flex row of the
range and «Continue from here» (`SimTimeline.tsx:98-129`); the thumb's stops run from 6 px to the width less 6 px
(`simulation-panel.scss:1267`: «`which run from half a thumb (6 px) to the width less half a thumb`»). A marker at
`calc(6px + (100% - 12px) * loop / live)` in a relative wrapper of the range, rendered only when a loop is shown,
leaves the committed row as it is.

## 4. The pieces, with file:line

- Menu mount: the header, `SimulationPanel.tsx:1082-1105`, beside the two toggles, under `isModelMode && rolesComplete`.
- Scenario write: `scenariosPatch(raw, list)` then `lmodel.state = patch` (`SimInspector.tsx:331-336`); the panel
  already has `modelScenariosRaw` (`SimulationPanel.tsx:1730`).
- Conversion: `parseCounterexample(text)` then `olCounterexampleScenario(name, trace, target, names)`
  (`counterexample.ts:92`, `:165`); `target` is `{ program: nucleus.program, instances: nucleus.instances, net: { modelId } }`,
  all on the live nucleus; `names` from `exportOlSmv(program).names`. Both return messages, never throw
  (`counterexample.ts:217-219`).
- Name: `parseCounterexample` returns `property` (`counterexample.ts:98`); for the fixture it is
  `F (gcd_pc = done & gcd_a = gcd_b)` (`counterexample.test.ts:33`).
- Replay: `onReplayScenario`, `SimulationPanel.tsx:802-814`; the loop marker is set after it.
- Dialog shell: `SimInputDialog.tsx:105-152` (portal, `sim-roles-modal` classes). The name `SimCounterexampleDialog`
  is unused: `command grep -rl "SimCounterexampleDialog\|sim-cex-dialog" src` prints nothing; positive control
  `command grep -rl "SimInputDialog"` prints two files.
- Fixture: `gcd_free.cex.txt`, loop at state 1.1 (configuration 0), three `sel` inputs; the expected scenario is pinned
  at `counterexample.test.ts:146-151` (initial `a = 1, b = 0, even = false`, `loop: 0`).

## 5. Plan of Phase 2 (files)

1. `sim/simScenarios.ts`: `recordScenario` carries the OL run's `initial`; pure `counterexampleScenarioName(property, taken)`
   and `scenarioFromCounterexample(text, ol, modelId, names, taken)` (paste → scenario or message, never a throw).
2. `sim/simBridge.ts`: `olRunProgram(...)`, the `OlProgram` of the run Reset would start, through `compileOl`.
3. `sim/SimCounterexampleDialog.tsx` + `.scss` (new): paste area, file picker, error line, Load.
4. `sim/SimulationPanel.tsx`: the header menu (OL run only), Export (lazy `olSmvExport`, download `<model>.smv`), Load
   (dialog, scenario write), replay with `scenario.initial`, the loop mark passed to the timeline.
5. `sim/SimTimeline.tsx` + `simulation-panel.scss`: optional `loop` prop, the marker.
6. `sim/SimInspector.tsx`: one line, the save writes `initial` (Q3).
7. Tests: `sim/__tests__/simCounterexample.test.ts` (new); `simTimeline.test.ts` for the marker.

More than five files (Rule 19): listed here; the owner delegated the UI choices for tonight (prompt note).

## 6. Risks

- R1. Recompiling the program for the names could disagree with the live nucleus if compilation were not
  deterministic; mitigated by checking the instances through `olCounterexampleScenario` (an unknown instance is a
  message), and by the run signature.
- R2. A replay of a counterexample whose `initial` names a variable the model no longer has: `startOlRun` ignores it
  and draws (simBridge.ts:912-913), the replay then diverges with its reason. Acceptable.
- R3. The menu adds one header button; under the 288 px panel the header has room (three icons today).

## 7. Questions

1. Where do the items go, there being no overflow menu? Recommended: a `⋮` header button, shown only while the model has an OL run, with a two-item dropdown.
2. Program for export and names: store on `OlRunText` or recompile? Recommended: recompile in `simBridge.ts` (`olRunProgram`), keeping `simOlRuns.ts` untouched.
3. Should a recorded OL scenario carry the run's `initial`? Recommended: yes, `recordScenario` plus one line in `SimInspector.tsx`, reported as out of DOVE.
4. Scenario name: the property text as nuXmv prints it, deduplicated with ` 2`, ` 3`; else «Counterexample N». Recommended: that.
5. Export refusal (a Sync program, a defect of the back end): where is it said? Recommended: a hint line under the header, until the next Reset.
6. Loop marker lifetime: from the replay to the next Reset or Stop, shown while `loop <= live`. Recommended: that.
