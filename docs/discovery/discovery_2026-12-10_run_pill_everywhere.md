# Discovery — run pill in every tab, derivations to the navigator (S4), Phase 1

- Prompt-ID: P-2026-12-10-1731 (`docs/prompts/claude_2026-12-10_1731_prompt_run_pill_everywhere.md`)
- Chat: C-2026-12-10-1315
- Session: 10932382-7ca3-41b1-87ee-38b1f5fe83d9 (Phase 1 started there; this file is written after a context-ceiling continuation of the same task)
- Tree: `~/jjodel-w-runpill`, branch `run-pill-everywhere`, HEAD `31db68ff6` (merge language-navigator-ui into alfonso-frontend-jjtl, P-2026-12-10-1906), tree clean at preflight
- Executor model: Anthropic Claude Opus 5.5
- This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream rereads the real files.

All line numbers are **read** at `31db68ff6` unless marked **measured**. Nothing was executed in the app in this phase.

## 0. Preflight note

The discovery the prompt cites, `12f539668`, is **not an ancestor of HEAD**: it lives only on branch `language-navigator-discovery`. It was read with `git show 12f539668:docs/discovery/discovery_2026-12-10_language_navigator_run_pill.md`. Its §C1..C5 are checked below against the current tree, not trusted from that commit.

## 1. Hypotheses under test

| # | Hypothesis (from discovery §C1..C5 and the prompt) | Verdict |
|---|---|---|
| H1 (§C1) | The pill is mounted only in the graphical editor, next to the Code pill, gated by `simPillVisible` | holds, lines moved |
| H2 (§C2) | The placement is canvas-specific (palette offset, right rail inset); a Text-tab placement needs its own rule | holds |
| H3 (§C3) | Run/Debug/Verify mode and open state are shared per model; auto clocks run on the lead pill only | holds (S2 on trunk) |
| H4 (§C4) | The Text tab already observes the run (`useSimVersion`, `getSimOlText`), and the mount/unmount lifecycle hazard is closed | holds |
| H5 (§C5) | «Export to nuXmv…» and the nuXmv fallback text live in the pill and can move out; Export needs no run | holds |
| H6 (prompt §4) | The stale second pill can be fixed without amending R-SIM-36 | partly: no amendment needed by my reading, confirmation asked (Q1) |
| H7 (new) | Mounting the pill in the Text tab is free of side effects on the tab itself | **falsified**: see R1 |

## 2. Goal

Confirm §C1..C5 at `31db68ff6`, design the Text-tab placement, the M2-face move, the derivation moves (Export, Code pill), the stale-pill fix, list every file Phase 2 would touch, and put the open decisions to Alfonso.

## 3. Files read (full paths from repo root)

- `frontend/src/components/editor-v2/EditorV2.tsx` (mount sites, gates, `CodegenSlot`)
- `frontend/src/components/editor-v2/sim/SimulationPanel.tsx`
- `frontend/src/components/editor-v2/sim/simRunState.ts`
- `frontend/src/components/editor-v2/sim/simBridge.ts`
- `frontend/src/components/editor-v2/sim/nuxmvClient.ts`
- `frontend/src/components/editor-v2/sim/SimVerifyList.tsx`
- `frontend/src/components/editor-v2/sim/simulation-panel.scss`
- `frontend/src/codegen/textual/ui/TextualTab.tsx`, `TextualTab.scss`
- `frontend/src/codegen/textual/ui/openTextualTab.tsx`
- `frontend/src/codegen/setting.ts`, `frontend/src/codegen/ui/openTemplateEditor.ts`
- `frontend/src/pages/components/LeftBar.tsx` (generator opening, lines 386-391)
- S3: `frontend/src/components/abstract/tabs/languageOfTab.ts`, `frontend/src/components/abstract/tabs/languageNavigate.ts`, `frontend/src/components/editor-v2/LanguageChip.tsx`, `frontend/src/pages/components/Navbar.tsx` (listener)
- `frontend/scripts/gates/check-codegen-lazy.ts`
- `docs/decisions.md` (R-LN-5, R-LN-7, R-GEN-45, R-SIM-36), `docs/PROTOCOL.md`, `docs/log-inbox/sim-run-ownership.md`
- Not read (gaps, see §7): `SimInspector`/`SimBoard` placement in a non-canvas host, the body of `openTemplateEditor`, `SimRolesModal` beyond its call from the M2 face, `TEXT_EDITOR_OPTIONS` (minimap), whether `--jj-canvas-right-inset` (set on `body`) overlays text tabs.

## 4. Findings

### 4.1 §C1/§C2 — mount sites and placement (H1, H2)

- `EditorV2.tsx:5835` — `{modelid && simPill && <SimulationPanel modelid={modelid} isModelMode={isModelMode} />}`
- `EditorV2.tsx:736` — `const simPill = useSelector((state: any) => !!modelid && simPillVisible(!!state.advanced, state.idlookup ?? {}, modelid, isModelMode));`
- `EditorV2.tsx:5837` — `{CODEGEN_BUILD && modelid && codePill && !isConsumerMode() && <CodegenSlot modelid={modelid} isMetamodel={!isModelMode} ...`; gate `codePill` at `:740`; `CodegenSlot` defined `:487-550`.
- `EditorV2.tsx:470` — `const CodePanel = CODEGEN_BUILD ? React.lazy(() => import('../../codegen/ui/CodePanel')) : null;`
- M2 face: `SimulationPanel.tsx:1554` — `{!isModelMode ? (` opens the «Simulation roles» face (`:1554-1621`: Profile + Apply, «Configure…» → `SimRolesModal`).
- Placement: `SimulationPanel.tsx:1401` `useLayoutEffect(() => {` (`simPanelPlace`, `:1401-1422`) reads `--jj-canvas-right-inset` and the host class `editor-v2--off-palette`. SCSS `simulation-panel.scss:45-80`: `.sim-panel` absolute, left 280, bottom 16, z 850; `.editor-v2--off-palette > &` left 16; `&--closed` bottom 24; `&--over-palette`.

Verdict: H1, H2 hold. Metamodel canvases today **do** show a pill (the M2 face), which R-LN-7 removes.

### 4.2 §C3 — shared mode and lead clocks (H3)

- `SimulationPanel.tsx:426` — `const panelUi = useSimPanelUi(modelid);` (mode/open per model, S2).
- Auto clocks only on the lead pill: effect at `SimulationPanel.tsx:690-695`.

### 4.3 §C4 — Text tab observes the run (H4)

- `TextualTab.tsx:1151` — `const version = useSimVersion();`
- `TextualTab.tsx:1539` — `const run = getSimOlText(modelId);`
- Lifecycle: `simRunState.ts:627` — `export function simMountPanel(modelId: string): number {` (with `simUnmountPanel`, `:627-656`); the panel calls them at `SimulationPanel.tsx:587-596`.
- Monaco host: `.textual-tab__editor` (position relative, `TextualTab.scss:817-821`) inside the `TextNavigator` children (`TextualTab.tsx:2452-2459`), in the text layer that is `visibility:hidden` in EBNF/Syntax/Semantics modes (it stays mounted).

### 4.4 §C5 — Export, fallback, missing semantics (H5)

- Menu: `SimulationPanel.tsx:1498` — `{/* D4 (P-2026-12-05-0615): the menu of an OL run, «Export to nuXmv…» and «Load counterexample…». */}` (`:1498-1530`, shown only for `isModelMode && rolesComplete && olRun`).
- `SimulationPanel.tsx:962` — `const onExportSmv = useCallback((): void => {` (`:962-969`); `olSmvOfRun` `:949-959` uses the module-private helpers `loadOlDeps` `:186-207`, `loadOlSmvExport` `:210-214`, `downloadText` `:241-250`, `projectIdOfUser` `:391-397`.
- `nuxmvClient.ts:15` — `export const NUXMV_FALLBACK = 'The nuXmv bridge is not running: start it with npm run nuxmv:bridge, or use Export to nuXmv… and Load counterexample….';`
- Verify fallback, `SimVerifyList.tsx:86-87` — `<button type="button" className="sim-panel__hint-action" onClick={onExport}>Export to nuXmv…</button>` / `... onClick={onLoad}>Load counterexample…</button>`
- `simBridge.ts:948` — `export function olRunProgram(` (`:948-953`) compiles from the lookup and needs no run, so Export from the navigator can work without a run.
- Missing semantics today: Reset refuses, `simBridge.ts:898` — `: 'The metamodel has no semantics: open the Semantics mode.' };`. Opsem is always `rolesComplete` (`SimulationPanel.tsx:608`), so the verbs are not disabled up front.

### 4.5 Stale second pill (S2 ticket, H6)

- `SimulationPanel.tsx:641` — `const run = isModelMode ? getSimRun(modelid) : undefined;` read in render, with the comment at `:640` `// triggers (tick) and the ones connect triggers; never on the version.`
- The view memo, `SimulationPanel.tsx:701` — `// action, never in the render body and never on the version (report §3.4).`; deps at `:780` — `}, [isModelMode, rolesComplete, dcnEngine, modelid, tick, mountKey, prefsVersion, events, ...]);`
- Every commit/Reset/step-back replaces the record object (`simRunState.ts:375` `runs.set(modelId, run);`, also `:475, 479, 484, 512`); `simClear` deletes it. The version is global, `simRunState.ts:154` `function bump(): void {`.
- Cause (read): pill B is not re-rendered by A's action (its `tick` is local), and even when it re-renders for another reason its memo does not see the new record.
- R-SIM-36 (`docs/decisions.md:1879-1885`): «La versione ... sale su Reset, su ogni commit `fired` o `halted`, su Stop o interruzione di un run esistente; non sale su scarto, quiescenza e selettore rifiutato ... Lo stato del pannello e la riga «Last step» non dipendono dalla versione: si aggiornano anche quando la versione non sale.»
- Proposed fix: `useSimRun(modelId)` in `simRunState.ts` = `useSyncExternalStore(subscribe, () => runs.get(modelId))`, re-rendering only when **this** model's record identity changes at a bump; `liveRun` added to the view memo deps. The acting pill keeps its `tick` path unchanged; other pills gain a refresh on the record. Reading: this adds a subscriber, it does not make panel state depend on the version, so R-SIM-36 holds without amendment. Limit: discard and quiescence in pill A do not bump, so B's step count catches up at the next bump. Confirmation asked (Q1, Q2).

### 4.6 New findings

- **R1 (falsifies H7)**: starting an OL run calls `SimulationPanel.tsx:851` — `void import('../../../codegen/textual/ui/openTextualTab').then(t => { t.openTextualTabBeside(modelid); });`. With the Text tab alone and active, `besideGroupAction` (`openTextualTab.tsx:192`, `:192-198`) returns `split` → `dockMove` of the Text tab → remount → its pill unmounts → if it is the only pill of the model, the run is cleared (S2 R2). Design: skip that call when the host is `text`.
- **R2 (S2 F6)**: every pill of a model answers the Text tab's reach query (`SimulationPanel.tsx:1269` `// The Text tab's reach query (JjodelEvents.SIM_REACH_QUERY): this model's panel opens on Debug and asks it.`, `:1269-1280`). With a pill in the Text tab, two nuXmv checks would run. Design: only the lead pill answers.
- **R3**: gate `frontend/scripts/gates/check-codegen-lazy.ts` clause 3 requires `codegen/ui/CodePanel.tsx` to stay a dynamic-import target. Keep the `React.lazy` const at `EditorV2.tsx:470` and the `CodegenSlot` function (`// TODO: cleanup`, rule 9); run the gate in Phase 2.
- Generators listable in the shell: `codegen/setting.ts:142` — `export function generatorEntries(lookup: Readonly<Record<string, any>>, metamodelId: string): GeneratorEntry[] {` (eager residue, allowed). Opener `codegen/ui/openTemplateEditor.ts:61` `export function openTemplateEditor(` with `(mmId, name, null, generatorId, modelId?)`; `LeftBar.tsx:386-391` does the same lazily. With no generator stored, the old Code pill opened the default generator.
- S3 navigator: `languageOfTab.ts` (entries metamodel/ebnf/syntax/semantics, `TabLanguage.modelId`), `languageNavigate.ts` (`LanguageNavigateDetail.entry` required, `LanguageRoute` union), `LanguageChip.tsx` (rows dispatch `LANGUAGE_NAVIGATE`), listener `Navbar.tsx:779-787` → lazy `openTextualTab.openLanguageNavigate` (`openTextualTab.tsx:768-781`). The Semantics entry opens `LanguageTextTab` (`TextualTab.tsx:2976-3060`) on `definedOn`, mode semantics.

### 4.7 Identifier collisions (measured this phase, `31db68ff6`)

`command grep -rl -F <id> .` from `frontend/src`, one run per identifier:

- Positive control `LANGUAGE_NAVIGATE`: **4 files**.
- `LANGUAGE_OUTPUT`, `language-output`, `simSmvExport`, `useSimRun`, `sim-panel--text`, `languageOutputRows`, `languageOutputRoute`, `openLanguageOutput`, `LanguageOutputDetail`, `exportModelSmv`, `modelSmv`: **0 files** each.
- SCSS modifier: `command grep -c -e '&--text' -e '&--closed'` on `components/editor-v2/sim/simulation-panel.scss` returns 1 (the `&--closed` control); `&--text` alone returns no line.

All proposed new identifiers are free.

## 5. Design for Phase 2 (on GO)

1. `SimulationPanel.tsx`: optional prop `host?: 'canvas' | 'text' | 'roles'` (default `canvas`; rule 11, optional only). `text` → class `sim-panel--text`, placement as off-palette, no `SimCanvasLayer`, no `openTextualTabBeside` (R1). `roles` → the M2 face only. The ⋮ menu keeps «Load counterexample…» only. View memo + `useSimRun` (4.5). Lead-only reach query (R2). Opsem with empty `textSemantics` on the configured metamodel: Run/Debug/Verify disabled, title and body hint «The language has no semantics: open Semantics in the language menu.» (never hidden). `olSmvOfRun` calls the shared `modelSmv`.
2. `simRunState.ts`: `useSimRun`.
3. New `sim/simSmvExport.ts`: `loadOlDeps`, `loadOlSmvExport`, `downloadText`, `projectIdOfUser` moved verbatim from the panel (the panel imports them), plus `modelSmv(modelId)` and `exportModelSmv(modelId)`.
4. `nuxmvClient.ts:15`: the text points at the language menu for Export and the pill for Load.
5. `SimVerifyList.tsx`: Export button out of the fallback (prop kept, `// TODO: cleanup`).
6. `simulation-panel.scss`: `&--text` (left 16, bottom 16, inside the Monaco host; no palette, no minimap to avoid).
7. `EditorV2.tsx`: `SimulationPanel` only when `isModelMode`; `CodegenSlot` mount removed (function, `codePill`, lazy const kept, `// TODO: cleanup`; R3).
8. `TextualTab.tsx`: pill in the model Text tab (gate `simPillVisible(advanced, lookup, modelId, true)`), `host="text"`, inside the `TextNavigator` children next to the Monaco host; roles panel in the `LanguageTextTab` Semantics layer (same gate on the metamodel), `host="roles"`.
9. `languageNavigate.ts`: `LanguageOutputDetail`, `languageOutputRows`, `languageOutputRoute` (pure).
10. Its test.
11. `LanguageChip.tsx` and 12. `LanguageChip.scss`: «Output» group — one row per generator (hidden in consumer mode, R-GEN-23; a default row when none is stored), «Export to nuXmv…» when the profile is opsem, disabled with the reason when the tab has no model or the language has no JjSem text.
13. `events/registry.ts`: `LANGUAGE_OUTPUT = 'jjodel:language-output'`.
14. `Navbar.tsx`: listener → lazy `openTextualTab.openLanguageOutput`.
15. `openTextualTab.tsx`: `openLanguageOutput` (generator → `openTemplateEditor`; export → `simSmvExport` + toast via `components/Toast/toastDispatch`).
16. `sim/__tests__/simRunState.test.ts`: `useSimRun` identity semantics, if the hook is testable in the bench; otherwise the subscribe/snapshot pair.

Plus, in a docs-only commit: log inbox entry, Status line flip.

Not touched: `CodePanel.tsx`, `languageOfTab.ts`, every file of CLAUDE.md §3.1. No §3.2 trigger file, so no Layer Impact Report is owed. 16 files > 5: rule 19 needs explicit confirmation at GO.

## 6. Dependencies and risks

- R1 (above): without the `host==='text'` guard, Debug from a lone Text tab clears its own run.
- R2: duplicate nuXmv reach checks.
- R3: the codegen-lazy gate fails if the lazy `CodePanel` const is removed.
- The four helpers move module (Q7): a declared move, not a refactor; the panel keeps the same behaviour through imports.
- Inspector/board cards in the Text host are unmeasured (Q9): they may overlap Monaco.
- `--jj-canvas-right-inset` on `body`: whether the right rail covers text tabs is unmeasured; the `text` placement uses left/bottom only, so it does not depend on it.
- Smoke owed in Phase 2: Tiny model, graphical and textual tabs split, Debug from the Text tab observed on the canvas, Reset in one pill seen in the other; metamodel canvas without pill; Export to nuXmv from the navigator.

## 7. Questions

1. R-SIM-36: non-acting pills refresh on the model's record via `useSimRun`, with no amendment — confirm? Recommended: yes, no amendment.
2. Per-pill lines (Last step, run warning, defects, play note) in pill B after A acts: keep per pill or clear? Recommended: keep; only the view follows the run.
3. Navigator outputs: new event `LANGUAGE_OUTPUT`, or widen `LANGUAGE_NAVIGATE`/`LanguageRoute`? Recommended: new event (rule 11).
4. «Never hidden»: keep the R-SIM-99 gate (Advanced + simEnabled) and disable the verbs inside it? Recommended: yes.
5. Roles host: a card at the bottom left of the `LanguageTextTab` Semantics layer, or a bar button? Recommended: the card.
6. Verify fallback Export button: remove (prop kept), or keep it as a navigator dispatch? Recommended: remove.
7. The four helpers: move verbatim to `simSmvExport.ts`, or duplicate? Recommended: move verbatim.
8. «Edit semantics…» in `SimRolesModal`: unchanged, ticket for later? Recommended: unchanged, ticket.
9. Inspector/board cards in the Text host: allowed and measured in the smoke, or hidden? Recommended: allowed, measured in the smoke.
10. Rule 19: 16 files listed in §5 — confirm the list? Recommended: confirm.
