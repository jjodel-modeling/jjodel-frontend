# Discovery: run ownership, a model's run ends with its last pill (S2)

- Prompt-ID: P-2026-12-10-1501 (`docs/prompts/` file added by `0fc3a20ff`), chat C-2026-12-10-1315
- Session: 19949de5-987f-4423-82d5-41980900ae8c
- Tree: `~/jjodel-w-runown`, branch `sim-run-ownership`, HEAD `0fc3a20ff`, clean at start
- Executor: Anthropic Claude Opus 5.5
- Phase 1, read-only. This report is a set of hypotheses with evidence, not a reference: whoever uses it re-reads the files.

## 0. Goal

Implement slice S2 of `discovery_2026-12-10_language_navigator_run_pill.md` §8 (`12f539668`) under R-LN-5: a per-model mount count so a model's run is cleared only when the last `SimulationPanel` of that model unmounts (or on explicit Stop/Reset as today); the Run/Debug/Verify mode and the open state kept per model.

## 1. Hypotheses under test

1. **H1** — Every mounted panel clears its model's run on unmount (discovery §C4). **Holds** (read, at `0fc3a20ff`): `SimulationPanel.tsx:573` `useEffect(() => () => { simSetPending(modelid, null); simClear(modelid); }, [modelid]);` and `simRunState.ts:596-601` `simClear` deletes `views` and `runs` unconditionally.
2. **H2** — `runs`, `views`, `pendings`, `policies` all die with the clear (prompt, What 1). **Partly falsified** (read): `simClear` drops `views` and `runs` (`simRunState.ts:597-599`); the panel's cleanup drops `pendings` through `simSetPending(modelid, null)` (`SimulationPanel.tsx:573`); **`policies` is never cleared**: `simRunState.ts:36-40` «kept across Reset, Stop, a clear and a model switch, since no run primitive touches it». S2 leaves policies as they are.
3. **H3** — `rdv`, `open`, inspector and board flags are local per instance. **Holds** (read): `SimulationPanel.tsx:423` `const [open, setOpen] = useState(false);`, `:453` `const [rdv, setRdv] = useState<RdvMode>('run');`, `:490` `inspectorOpen`, `:493` `boardOpen`.
4. **H4** — A run can only exist while at least one panel of its model is mounted, so a count reaching zero is a sound clear point. **Holds** (read): the only `simReset(` outside tests is `SimulationPanel.tsx:818` (`command grep -r -n 'simReset(' frontend/src`, 1 hit; control: the same grep finds the definition, filtered out). `startRun` is also called by `simCheckToProblems.ts:174` and `SimBoardEditor.tsx:270`, which do not install a run (no `simReset` there, same grep).
5. **H5** — React StrictMode double-mounts the panel. **Falsified** (read): `frontend/src/index.tsx:88` `createRoot(rootElement).render(` with no `StrictMode`; `command grep -r -l StrictMode frontend/src` → 4 files, none a wrapper (`ProjectEditor.tsx:1443` is a comment, the others are a comment, a spec and `ErrorPortal.tsx`; control: the same grep finds `index.tsx` for `createRoot`). The API is still written to survive it (§5, R1).

## 2. Files read (full paths)

- `/Users/alfonso/jjodel-w-runown/CLAUDE.md`, `/Users/alfonso/jjodel-w-runown/frontend/src/components/editor-v2/CLAUDE.md`
- `/Users/alfonso/jjodel-w-runown/docs/PROTOCOL.md` P1-P9
- discovery `docs/discovery/discovery_2026-12-10_language_navigator_run_pill.md` via `git show 12f539668:…`, §5 C1-C5, §6, §7, §8
- `/Users/alfonso/jjodel-w-runown/docs/log-inbox/simulation.md` (top entries)
- `/Users/alfonso/jjodel-w-runown/frontend/src/components/editor-v2/sim/simRunState.ts` (whole, 639 lines)
- `/Users/alfonso/jjodel-w-runown/frontend/src/components/editor-v2/sim/SimulationPanel.tsx` windows `:400-718`, `:775-812`, `:985-996`, `:1196-1253`, `:1320-1454`, `:2040-2056` (not whole: 2253 lines)
- `/Users/alfonso/jjodel-w-runown/frontend/src/components/editor-v2/sim/simRoleStatus.ts` `:300-335`
- `/Users/alfonso/jjodel-w-runown/frontend/src/components/editor-v2/sim/simViewerPrefs.ts` `:1-132`
- `/Users/alfonso/jjodel-w-runown/frontend/src/components/editor-v2/sim/simBoardClock.ts` by grep (`:36-38`, `:118-123`, `:161-166`, `:231-239`)
- `/Users/alfonso/jjodel-w-runown/frontend/src/index.tsx` by grep

## 3. Findings

### F1. The clear on unmount (read)

`SimulationPanel.tsx:568-573`: «R-SIM-5: the run-state is per model. Clearing on modelid change and on unmount keeps the flags from surviving into another model of the session. R-SIM-13: the cleanup captures the modelid of its own render, so it clears that model's run only.» The intent is restated at `simRoleStatus.ts:318-319` «Read once, at the mount site in EditorV2.tsx, so unmounting clears a run (the panel's cleanup, `simClear`).»

### F2. Readers of the run state and what they assume (read; importers by `command grep -r -l -E 'from .*simRunState' frontend/src`, 22 non-test files)

| Reader | Reads | Assumes the clear on unmount? |
|---|---|---|
| `SimulationPanel.tsx` | run, view, pending, policy | Yes, it is the clearer (`:573`). Its `simClear` calls at `:625` (signature change), `:784`, `:808` (refused start), `:993` (Stop) stay. |
| `SimCanvasLayer.tsx` | run, view | No: rendered by each panel (`SimulationPanel.tsx:1368`), unmounts with it. |
| `SimInspector.tsx`, `simBoardDevices.tsx`, `SimTimeline.tsx`, `SimBoardEditor.tsx` | run, view | No: children or dialogs of the panel. |
| `ObjectNode.tsx`, `SimNodeRunState.tsx`, `simCanvasState.ts`, `simCoverage.ts` | union over `runs` by object id | No: a run surviving in another tab is shown there, which is the goal. |
| `EditorV2.tsx:1926-1927` | `getSimRun(modelid)?.alphabet` | No. |
| `codegen/textual/ui/TextualTab.tsx` (`:1150`, `:1538-1539`, discovery §C4) | `getSimOlText`, read-only while an OL run lives | Indirectly: the Text tab has no pill, so with only a Text tab left the last pill is gone and the run is cleared, as today. |
| `viewpoint/ir/useIRContainment.ts`, `irResolve.ts`, `useIRFormView.ts`, `irReadCtxLproxy.ts` (§3.1 files) | union readers | No code assumption; what they show when a tab closes changes (smoke item, not an edit). |
| `simBridge.ts`, `simScenarios.ts`, `simSnapshotWrite.ts`, `simBoard.ts`, `simBoardFace.ts`, `simBoardClock.ts` | run via the panel's calls | No. |

Only the panel and the `simRoleStatus.ts:318-319` comment carry the assumption.

### F3. The panel does not follow the version for its own lines (read)

`SimulationPanel.tsx:671-674` «computed here, once per panel action, never in the render body and never on the version (report §3.4)»; the `view` memo's deps at `:751` are `[isModelMode, rolesComplete, dcnEngine, modelid, tick, prefsVersion, …]`. So when panel A steps the run, panel B of the same model re-reads it only on its own next render. Pre-existing (R-SIM-36), not a clear issue; see Q2.

### F4. Clocks are per panel instance (read)

`SimulationPanel.tsx:649-667`: each panel creates its own `createClocks` and arms the auto clocks when `open` and a run is Running: `if (!open) clocks.stopAll('panel'); else clocks.arm?.(…)` on `[run, open]`. `simBoardClock.ts:36-38` «A Clock with `autoStart` … switches itself on: `arm`, on the first time it sees a run Running, once per run». Two open panels of one model therefore run two clock sets that press the same run. Today that needs the user to open both; with `open` shared (What 2) opening one opens both, so the double tick becomes the default on two tabs with an auto clock. See Q1.

### F5. A per-model module store already exists for viewer choices (read)

`simViewerPrefs.ts:9-14` «Module singleton per model … Lost on reload; kept across Reset, Stop, an interruption, a model switch and the panel's unmount». Its lifetime is the session, not the run. Putting `open`/`rdv` there would make a reopened tab show the last mode and an open panel, which today starts closed on Run: a change of committed behaviour for the single-tab case (rule 3). So `open`/`rdv` go in `simRunState.ts`, cleared with the count at zero.

### F6. Two panels of one model both answer the reach query (read)

`SimulationPanel.tsx:1240-1252`: every opsem panel whose `modelid` matches handles `SIM_REACH_QUERY` and calls `askReach`, so two mounted panels send two nuXmv checks. Pre-existing, not touched by S2; noted for S4.

### F7. Inspector and board flags (read)

`inspectorOpen` and `boardOpen` (`:490`, `:493`) share one slot and drive `simSetView(modelid, null)` on close (`:1329-1348`). They stay local: the card is drawn beside its own panel, and lifting them would open an inspector in every tab. Consequence handled in the API: a non-last panel that unmounts with its inspector or board open returns the view to live, as closing them does (R-SIM-106 «no past step is left on the canvas unsaid», `:1328`).

## 4. API (TypeScript, in `simRunState.ts`)

```ts
/** R-LN-5: the mode of the panel's switch (SimulationPanel.tsx RDV_MODES). */
export type SimRdvMode = 'run' | 'debug' | 'verify';

/** R-LN-5: what every pill of one model shows alike. */
export interface SimPanelUi {
    readonly open: boolean;
    readonly rdv: SimRdvMode;
}
export const DEFAULT_SIM_PANEL_UI: SimPanelUi = { open: false, rdv: 'run' };

/** Mounted pills per model, as tokens in mount order: the count is the length, the lead the first. */
const mounts = new Map<string, number[]>();
const panelUis = new Map<string, SimPanelUi>();
// own channel: uiVersion, uiListeners, bumpUi() — never the 'mark' channel

/** A pill of `modelId` mounted; returns its token. Bumps the ui channel (the lead can change). */
export function simMountPanel(modelId: string): number;

/**
 * A pill unmounted. At zero: the model's open choice list, its view and its run go (simSetPending(null), simClear),
 * and its panel ui; the policy stays (R-SIM-101). An unknown token changes nothing. Returns the pills left.
 */
export function simUnmountPanel(modelId: string, token: number): number;

export function getSimPanelMounts(modelId: string): number;
/** True when `token` is the oldest mounted pill of `modelId` (Q1). */
export function isSimPanelLead(modelId: string, token: number): boolean;
export function getSimPanelUi(modelId: string): SimPanelUi;
/** What the change does not name is kept; one bump of the ui channel when something changed. */
export function setSimPanelUi(modelId: string, change: Partial<SimPanelUi>): SimPanelUi;
export function useSimPanelUi(modelId: string): SimPanelUi; // useSyncExternalStore on the ui channel
```

`__resetSimRunsForTests` also clears `mounts`, `panelUis` and the ui version.

Panel side (`SimulationPanel.tsx`), point edits:
- `:423` and `:453`: `open`/`setOpen` and `rdv`/`setRdv` read and write `useSimPanelUi(modelid)` / `setSimPanelUi`; the names stay (no rename), the local `type RdvMode` (`:216`) stays and is structurally the same union.
- `:573`: the cleanup becomes `simMountPanel` in the effect body and, in the cleanup, `simUnmountPanel(modelid, token)`; before it, when this panel's own choice list or inspector/board is open (refs), `simSetPending(modelid, null)` / `simSetView(modelid, null)`. The `[modelid]` deps keep the `modelid` change behaviour: unregister from the old model, register on the new.
- `:662-667` (only if Q1 = a): the arm effect reads `isSimPanelLead` and adds it to its deps; a non-lead panel stops its clocks.
- `simRoleStatus.ts:318-319`: the comment says «unmounting the last pill clears a run».

## 5. Risks

- **R1 StrictMode.** Not used (H5). Were it used, the effect's double run on a first mount would go 1 → 0 → 1 and clear at 0; harmless because a run cannot exist before a pill of its model is mounted (H4). A second pill mounting under StrictMode goes 2 → 1 → 2 and clears nothing. The token API (not a bare counter) keeps an unbalanced unmount from decrementing another pill's slot.
- **R2 Re-parenting.** A dock operation that unmounts and remounts `EditorV2` (moving the only tab between panes) goes through zero and clears the run, as today. Not measured; synchronous clear kept (no timer), so the behaviour of the single-tab case is unchanged.
- **R3 modelid change.** Today `open`/`rdv` carry over when a mounted panel switches model; per model, the new model shows its own (default closed, Run). That is R-LN-5's rule; flagged because it is visible.
- **R4 Stale lines in the second panel** (F3) and **double reach query** (F6): pre-existing, out of S2 unless Q2 says otherwise.
- **R5 IR viewpoint** (`viewpoint/ir/`, §3.1): read-only consumers, not edited; in the smoke list (prompt What 4).
- No §3.2 trigger file is touched; no Layer Impact Report required.

## 6. File list for Phase 2

1. `frontend/src/components/editor-v2/sim/simRunState.ts` — mount tokens, panel ui, channel, test reset.
2. `frontend/src/components/editor-v2/sim/SimulationPanel.tsx` — `:423`, `:453`, `:573`, and `:662-667` if Q1 = a.
3. `frontend/src/components/editor-v2/sim/__tests__/simRunState.test.ts` — the tests of What 3 (module level, no render), plus the lead hand-off if Q1 = a.
4. `frontend/src/components/editor-v2/sim/simRoleStatus.ts` — the comment at `:318-319` only.
5. `docs/log-inbox/sim-run-ownership.md` — the log entry (new inbox, named after the branch).

## 7. Questions

1. Clocks with `open` shared (F4): (a) only the lead pill (oldest mounted) of a model arms and runs the auto clocks, hand-off on its unmount; (b) leave per-panel clocks and ticket the double tick. Recommended: (a).
2. The second pill's status lines follow the other pill's steps only on its own next render (F3): fix in S2 (the panel subscribes to the `'mark'` version, against R-SIM-36's choice) or ticket for S4? Recommended: ticket for S4.
3. `open`/`rdv` cleared with the run when the last pill goes (F5), so a reopened tab starts closed on Run as today? Recommended: yes.
