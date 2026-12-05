# Discovery 2026-12-05 — run an operational-semantics language in the panel (lane L2)

Prompt P-2026-12-05-0426, chat C-2026-12-05-0140. Phase 1, read only. Parent report
`docs/discovery/discovery_2026-12-05_opsem_simulator.md` (§3.2, §3.3, §3.6 items 3-4, §4 L2, §5 R4-R5);
every `Recommended:` of it is adopted (prompt note). Worktree `jjodel-w-opsempanel`, branch `sim-opsem-panel`,
head `6984dda8f`.

## 1. Where Reset stops today

- `components/editor-v2/sim/simBridge.ts:751` — `startRun` refuses an `opsem` profile:
  `if (raw && storedProfile(raw).profile.shape === 'opsem') return { kind: 'refused', reason: 'Operational semantics runs are not available yet.' };`
- `SimulationPanel.tsx:454` `const rolesComplete = modelEngine !== null;` — the run controls never show for opsem;
  `:1125-1126` prints the same sentence as a hint. `modelOpsem` is mapped at `:1652`
  (`storedProfile(rawState).profile.shape === 'opsem'`). `RunEngine = 'petri' | 'dcn'` at `simRoleStatus.ts:188`.
- `resetRun` `SimulationPanel.tsx:624-679` is synchronous and returns the refusal text; the scenario replay calls it.

## 2. How DCN wires its nucleus and readers (the twin to copy)

- `startDcnRun` `simBridge.ts:891-940`: builds the nucleus, `registerDcnRun(net, {...})` (`simDcnRuns.ts:47`, a
  `WeakMap` by net), returns a `SimRun` whose `nucleus`, `guards`, `actions` are the nucleus's.
- Readers that dispatch on the net: `runCandidates` `:946` (`dcnRunOf(run.net)`), `candidateLabel` `:1119`,
  `markingChips` `:1271`, the canvas card `getSimDcnNode` (`simRunState.ts`).
- `runStatus` `:1624` calls `netRunStatus` (`netStep.ts:361`), whose `terminated(net, …)` reads `net.final`; the OL
  net has `final: null` (`olNucleus.ts:302`), so without a branch an OL run that ends is Deadlock, never Terminated.

## 3. The OL nucleus and the compiler

- `olNucleus(program, { choose, modelId })` `model/objectLayer/olNucleus.ts:112` → `{ ok, nucleus } | { ok:false, defects }`.
  `OlNucleus` (`:68-80`) has `net`, `guards`, `actions`, `instances`, `inputs`, `candidates`, `terminated` (`:310`,
  R-OL-21). σ keyed by OL object name (`gcd`) and attribute (`pc`, `a`, `b`, `even`). A free variable is asked
  through `choose(OlFreeVariable{object, attribute, type, domain})` (`:254-255`) synchronously while building σ0.
- `compileOpsem(text, mm, objects)` `model/opsem/opsemCompile.ts:206` → `{ ok, program, trace, free, diagnostics }`.
  `OpsemTrace` `:94-103`: `positions` (pc literal → M1 id, `done` → null, preorder), `vars` (OL attribute → M1 id and
  state name), `operations` (OL operation → rule, M1 id, line, col).
- `opsemModel.ts:6` imports values from `codegen/textual/metamodel`: the compiler is in the codegen-lazy perimeter
  (`frontend/scripts/gates/check-codegen-lazy.ts`). `simBridge.ts` must import it as types only.

## 4. How the M1 objects of a model reach `compileOpsem`

`compileOpsem` wants a `TextMetamodel` and `TextObject[]`. The textual path builds both from the eval context:
`codegen/textual/ui/TextualTab.tsx:161` `textInputOf(globals, lookup)` → `{ metamodel, objects }`, with
`globals = buildEvalContext(evalContextFor(lookup, modelId, ''), { extentModelId: modelId })` (`:268`). The opsem core
offers no other adapter. `TextObject.id` is the D id (`metamodel.ts:77-82`), so `OpsemTrace.positions` map to lookup ids.

The codegen modules load behind `CODEGEN_BUILD` (`Toolbar.tsx:158`
`const CODEGEN_BUILD: boolean = import.meta.env.VITE_CODEGEN === 'true';`, dynamic import at `:439`).

## 5. The semantics key

R-OPS-10 (`docs/decisions.md:8815`): «stored as an annotation of the metamodel beside the syntax record, keyed like
it», not built. The syntax key is `TEXTUAL_SYNTAX_KEY = 'textSyntax'` (`components/editor-v2/dataManagerOption.ts:84`).
No writer exists (L4). Search `command grep -rln textSemantics frontend/src docs` returned nothing; the positive
control `TEXTUAL_SYNTAX_KEY` in `dataManagerOption.ts` was found by the same family of searches.

## 6. The panel pieces

- Watch section `SimulationPanel.tsx:1266-1281` (`watchRows` `simBridge.ts:1234`, default pins are globals of the
  model element; OL attributes sit on the element `gcd`, so the default shows none). Marking section `:1283-1288`.
  Events `:1291` only when `eventRole` (never for opsem: no roles).
- `SimInputDialog` title is fixed (`Input`/`Inputs`); rows are `InputRow` (`simInputs.ts:27`), values `InputValue`.
- The draws: `uniform(seed, i)` and `seededRng(seed, from)` (`model/simulation/simRandom.ts:25,34`); no helper draws a
  value of a domain today.
- The Clock (`simBoardClock.ts`) presses through the panel's `press`; it never calls Reset, so it cannot block on a
  Reset dialog. The scenario replay calls `resetRun` (`SimulationPanel.tsx:743`).

## 7. Files (Phase 2)

1. `components/editor-v2/sim/simBridge.ts` — `startRun` dispatch on `opsem` to `startOlRun` (deps injected),
   OL branches in `runCandidates`, `runStatus`, `candidateLabel`; the semantics key in `runSignature`.
2. `components/editor-v2/sim/simOlRuns.ts` (new) — `OlRunText` registry by net, the key constant, the At chip,
   the Watch rows, the seeded draw of an initial value, the initial-values rows.
3. `components/editor-v2/sim/SimulationPanel.tsx` — opsem shows the controls, Reset loads the deps
   (`CODEGEN_BUILD` dynamic import), Ask opens «Initial values», At chip and Watch rows, no Events.
4. `components/editor-v2/sim/SimInputDialog.tsx` — optional `title` prop (additive).
5. `components/editor-v2/sim/__tests__/simOlRun.test.ts` (new).

Not touched: `netStep.ts`, `simDcnRuns.ts`, the Petri and DCN paths, `simRunState.ts`, `simLabels.ts` (not needed).

## 8. Risks

- R1. The compiler pulled into the main chunk breaks the codegen-lazy gate: types only in `simBridge.ts`.
- R2. `netRunStatus` reads Deadlock at the end of an OL run: OL branch in `runStatus`, `netStep.ts` untouched.
- R3. A free variable under Ask needs a dialog before σ0 exists: the panel asks first (`olFreeInitials`), then starts.
- R4. Draws for initials share the run's stream: they consume indices `0..k-1` and the run starts at `draws: k`.

## 9. Questions

1. Key of the semantics text. Recommended: `textSemantics` on the metamodel's `_state`, a constant in `simOlRuns.ts`
   until L4 writes it; part of `runSignature` so an edit interrupts the run.
2. Codegen gate. Recommended: load `compileOpsem`, `textInputOf` and `olNucleus` through one `CODEGEN_BUILD`
   dynamic import in the panel; a non-codegen build refuses Reset with a line.
3. Objects. Recommended: `textInputOf(globals, lookup)` injected into the bridge, so the bridge stays node-testable
   with the Tiny fixture.
4. Step-0 initials. Recommended: kept on the `OlRunText` record and shown in the Reset line's title; `SimTraceStep`
   unchanged. Replay and the Clock draw (Random) until L6 records `initial` in a scenario.
5. Dialog. Recommended: optional `title` on `SimInputDialog`, «Initial values», press and action «Reset».

(All five approved in chat C-2026-12-05-0140, 04:39.)
