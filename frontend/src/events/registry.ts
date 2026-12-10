/**
 * Centralized event registry for all custom DOM events in Jjodel.
 * Import from here instead of using hardcoded strings.
 */

// ─── UI & Navigation ────────────────────────────────────────────
export const JjodelEvents = {
  // UI Navigation
  ACTIVE_TAB: 'jjodel:active-tab',
  // Ask the host of the IR authoring bar (ViewData) to activate one of its tabs.
  // detail: { viewId: string; tab: IRTabId }. Distinct from ACTIVE_TAB, which is the
  // dock's own bar (Dock emits, StatusBar and Navbar listen).
  IR_AUTHORING_TAB: 'jjodel:ir-authoring-tab',
  EDITOR_TYPE_CHANGE: 'jjodel:editor-type-change',
  TOGGLE_TREE_VIEW: 'jjodel:toggle-tree-view',
  TOGGLE_SINGLETONS: 'jjodel:toggle-singletons',
  TOGGLE_EDGE_LABELS: 'jjodel:toggle-edge-labels',
  TOGGLE_BACKGROUND: 'jjodel:toggle-background',
  TOGGLE_GRID: 'jjodel:toggle-grid',
  TOGGLE_MINIMAP: 'jjodel:toggle-minimap',
  TOGGLE_HIGHLIGHT_MODE: 'jjodel:toggle-highlight-mode',
  // Canvas
  CANVAS_ELEMENT_SELECTED: 'jjodel:canvas-element-selected',
  SELECT_NODE: 'jjodel:selectNode',
  PROPAGATE_VIEW_SIZE: 'jjodel:propagate-view-size',
  SELECT_VIEW_IN_WORKBENCH: 'jjodel:selectViewInWorkbench',
  POLYMETRIC_NODE_SELECTED: 'jjodel:polymetric-node-selected',
  CHILD_CONTEXT_MENU: 'jjodel:child-context-menu',
  CLASSIC_NODE_MOUNTED: 'jjodel:classic-node-mounted',
  CLASSIC_NODE_UNMOUNTED: 'jjodel:classic-node-unmounted',
  // Viewpoint
  OPEN_VIEWPOINT_EDITOR: 'jjodel:openViewpointEditor',
  CLOSE_VIEWPOINT_EDITOR: 'jjodel:closeViewpointEditor',
  VIEWPOINT_EDITOR_STATE: 'jjodel:viewpoint-editor-state',
  VIEW_CREATED: 'jjodel:viewCreated',
  // Panels
  HELP_OPEN: 'jjodel:help-open',
  EXPLAIN_OPEN: 'jjodel:explain-open',
  OPEN_POLYMETRIC: 'jjodel:open-polymetric',
  OPEN_MEGAMODEL: 'jjodel:openMegamodel',
  MEGAMODEL_OPEN_ARTIFACT: 'jjodel:megamodel:open-artifact',
  PROPERTIES_PIN_VIEW: 'jjodel:properties-pin-view',
  // Expand the Properties zone of the rail when it is collapsed. Distinct from
  // PROPERTIES_PIN_VIEW, which expands as a side effect but also *pins* the panel on a
  // view (and toggles the pin off when the same view comes back). Navigation entries that
  // just need the panel on screen dispatch this one and leave the pin alone.
  PROPERTIES_SHOW: 'jjodel:properties-show',
  // R-VAL. L'esito di un giro di validazione definita dall'utente, dal comando alla
  // superficie che lo mostra. detail: ValidationRunResult & { modelId, modelName } | null.
  // `null` significa «non ho potuto guardare», che non e' «va tutto bene»: la superficie
  // deve distinguerli.
  VALIDATION_RESULTS: 'jjodel:validation-results',
  // R-VAL. Apre l'ambiente di authoring delle regole su un metamodello.
  // detail: { metamodelId: string; metamodelName?: string }.
  VALIDATION_RULES_OPEN: 'jjodel:validation-rules-open',
  // Slice D (P-2026-09-30-0255). Opens the «Derive viewpoint» dialog on a metamodel.
  // detail: { metamodelId: string }.
  DERIVE_VIEWPOINT_OPEN: 'jjodel:derive-viewpoint-open',
  // Project
  NEW_PROJECT: 'jjodel:new-project',
  CREATE_MODEL: 'jjodel:createModel',
  // P-2026-10-19-1618. Opens the New model dialog of the open project.
  // detail (optional): { metamodelId?: string } preselects that metamodel.
  OPEN_NEW_MODEL_DIALOG: 'jjodel:open-new-model-dialog',
  CREATE_VIEWPOINT: 'jjodel:createViewpoint',
  SHARE_PROJECT: 'jjodel:shareProject',
  // SAVE2. Il progetto e' stato persistito. detail: { timestamp: number|null }.
  // Emesso da `common/libraries/lastSaved.ts` per il salvataggio esplicito E per
  // quello silenzioso: l'autosave non notifica piu' l'utente, quindi l'indicatore
  // di «ultimo salvataggio» e' l'unico posto in cui resta leggibile.
  PROJECT_SAVED: 'jjodel:project-saved',
  // stateInitializer changed ProjectsApi.isLoading or ProjectsApi.loadError, which live outside
  // the store; the project page re-renders on it (P-2026-09-25-0030). No detail.
  PROJECT_OPEN_CHANGED: 'jjodel:project-open-changed',
  OPEN_TRANSFORMATION: 'jjodel:openTransformation',
  TRANSFORMATIONS: 'jjodel:transformations',
  OPEN_NEW_TRANSFORMATION_DIALOG: 'jjodel:open-new-transformation-dialog',
  // Export
  EXPORT_CANVAS: 'jjodel:export-canvas',
  // Layout
  LAYOUT_MODE_CHANGE: 'jjodel:layout-mode-change',
  // Notifications
  TOAST: 'jjodel:toast',
  TOAST_PREFS_CHANGED: 'jjodel:toast-prefs-changed',
  // P-2026-11-08-2340 (R-NT-3). The "Show tips" preference changed in this tab (noticesStore.ts).
  TIPS_PREFS_CHANGED: 'jjodel:tips-prefs-changed',
  // P-2026-11-08-2340. Help menu, opens the list of every tip (TipsBrowserModal.tsx).
  TIPS_BROWSER_OPEN: 'jjodel:tips-browser-open',
  // P-2026-10-10-1825 (R-GEN-2). The experimental code generation setting changed in this tab
  // (codegen/setting.ts). detail: { enabled: boolean }.
  EXPERIMENTAL_CODEGEN_CHANGED: 'jjodel:experimental-codegen-changed',
  HISTORY_CHANGED: 'jjodel:history-changed',
  GUARD_VIOLATION: 'jjodel:guard-violation',
  NOTIFICATIONS_POPOVER_TOGGLE: 'jjodel:notifications-popover-toggle',
  JODIE_PREFILL_AND_OPEN: 'jjodel:jodie-prefill-and-open',
  // Status
  JJTL_STATUSBAR: 'jjodel:jjtl-statusbar',
  // Activity
  ACTIVITY_LOGGED: 'jjodel:activity-logged',
  // Import summary modal (post-import feedback for .ecore / .xmi)
  IMPORT_SUMMARY_SHOW: 'jjodel:import-summary-show',
  // Symbol editor modal (D15): launch only; closing is local state of the modal
  SYMBOL_EDITOR_OPEN: 'jjodel:symbol-editor-open',
  // P-2026-10-24-0155 (R-JJD-3). React Flow's selected nodes changed in an EditorV2 canvas, at most
  // once per animation frame and only when the list differs. detail: CanvasSelectionDetail
  // { modelId, nodeIds, elementIds } (components/editor-v2/utils/canvasSelection.ts), in selection order.
  CANVAS_SELECTION_CHANGED: 'jjodel:canvas-selection-changed',
  // P-2026-10-24-0225 (R-JJD-2). Plan an M1 script and show its ghost preview on the canvas of the
  // model. detail: ScriptPreviewRequest { script, modelId } (components/editor-v2/preview/scriptPreviewStore.ts);
  // an empty script clears the preview.
  SCRIPT_PREVIEW_REQUEST: 'jjodel:script-preview-request',
  // P-2026-11-08-0027 (R-TXT-55 F6, F12). A model span clicked in a generator tab: the Text tab of the model, when
  // open, reveals and highlights the line of the element (its feature's item when there is one) without moving the
  // caret. detail: { modelId: string; elementId: string; featureName?: string }.
  TEXTUAL_REVEAL: 'jjodel:textual-reveal',
  // P-2026-12-05-0229 (R-SIM-152, provisional). «Edit semantics…» of the «Simulation roles» dialog with the profile
  // Operational semantics: open the Semantics mode of the metamodel. detail: { metamodelId: string }. No listener yet.
  OPEN_SEMANTICS: 'jjodel:open-semantics',
  // P-2026-12-07-0030 (lane L-B of the run/debug/verify report §5). A reach query from the Text tab: «can the program
  // be at this statement with this condition?». The simulation panel of the model switches to Debug, asks nuXmv, and
  // replays the witness, or says the statement is unreachable. detail: { modelId: string; at: string (the statement's
  // M1 id); condition: string | null }. No sender yet.
  SIM_REACH_QUERY: 'jjodel:sim-reach-query',
  // P-2026-12-10-1500 (R-LN-1, slice S1). An entry of the language navigator chosen: open the artifact, or run its
  // creation action when missing (components/abstract/tabs/languageOfTab.ts). detail: { metamodelId: string;
  // entry: 'metamodel' | 'ebnf' | 'syntax' | 'semantics'; create?: 'derive-ebnf' | 'new-syntax' | 'new-jjsem';
  // fromTabId?: string; beside?: boolean }. Sender: the language chip (LanguageChip.tsx); listener: Navbar.tsx
  // (P-2026-12-10-1730).
  LANGUAGE_NAVIGATE: 'jjodel:language-navigate',
  // P-2026-12-10-1731 (S4, R-GEN-45). An output of the language chosen in the navigator's Output group: a generator's
  // tab, or the nuXmv export of the tab's model (components/abstract/tabs/languageNavigate.ts `LanguageOutputDetail`).
  // detail: { metamodelId: string; output: 'generator' | 'export-smv'; generatorId?: string; modelId?: string;
  // fromTabId?: string }. Sender: the language chip (LanguageChip.tsx); listener: Navbar.tsx.
  LANGUAGE_OUTPUT: 'jjodel:language-output',
} as const;

// ─── JjScript ───────────────────────────────────────────────────
export const JjScriptEvents = {
  EXECUTING: 'jjscript:executing',
  EXECUTION_START: 'jjscript:execution-start',
  EXECUTION_END: 'jjscript:execution-end',
  EXECUTION_PAUSED: 'jjscript:execution-paused',
  EXECUTED: 'jjscript:executed',
  METAMODEL_CREATED: 'jjscript:metamodel-created',
  ELEMENT_MODIFIED: 'jjscript:element-modified',
} as const;

// ─── AI providers ───────────────────────────────────────────────
export const AIEvents = {
  PROVIDER_CHANGED: 'ai-provider-changed',
  SETTINGS_CHANGED: 'ai-settings-changed',
  PROMPT_CHANGED: 'prompt-changed',
  /** A provider's live model catalog was fetched and merged into `AI[provider].versions`. detail: { provider } */
  MODELS_UPDATED: 'ai-models-updated',
} as const;

// ─── Jjodie chat agent ─────────────────────────────────────────
export const JjodieEvents = {
  METAMODEL_UPDATED: 'jjodie:metamodel-updated',
  OPEN: 'jodie:open',
  CONSOLE_MODE_CHANGE: 'jodie:console-mode-change',
} as const;

// ─── EnvGen (environment generation) ────────────────────────────
export const EnvGenEvents = {
  CONFIG_CHANGED: 'envgen-config-changed',
  OPEN_WIZARD: 'envgen-open-wizard',
  /** #157 R5 — the consumer's left column picks a type for the Configurator page. detail: { typeId } */
  CONFIGURATOR_SELECT_TYPE: 'envgen-configurator-select-type',
  /** #157 R5 — the Configurator page says which type is on screen, for the column. detail: { typeId } */
  CONFIGURATOR_TYPE_CHANGED: 'envgen-configurator-type-changed',
  /** #168 J1 — the Configurator page says what is on screen, for Jodie. detail: { typeId, instanceId, modelId }
   *  (`ConsumerSelection`), or null when the page unmounts; the last one is also kept by
   *  `getConsumerSelection()` (components/environment/consumerJodieContext.ts). */
  CONFIGURATOR_SELECTION_CHANGED: 'envgen-configurator-selection-changed',
  /** #168 J4 — show an element in the Configurator page: its row, or the row of its nearest
   *  top-level ancestor drilled down to it (`configuratorTargetOf`, components/Jodie/consumerProposalModel.ts).
   *  Sent by Jodie's proposal after «Apply». detail: { instanceId } */
  CONFIGURATOR_SELECT_INSTANCE: 'envgen-configurator-select-instance',
} as const;

// ─── Avatar ─────────────────────────────────────────────────────
export const AvatarEvents = {
  CONFIG_CHANGE: 'avatar-config-change',
} as const;

// ─── Uncategorized / cross-cutting ──────────────────────────────
export const SystemEvents = {
  INTERFACE_MODE_CHANGE: 'interfaceModeChange',
  JJTL_EXECUTION_RESULT: 'jjtl-execution-result',
  /** STEP 6c ended: nested objects created and those not placed (NestedMaterializationReport). */
  JJTL_NESTED_MATERIALIZED: 'jjtl-nested-materialized',
  TREEVIEW_SCROLL: 'treeview:scroll-to-element',
} as const;

// ─── Type helpers ───────────────────────────────────────────────
export type JjodelEventName = typeof JjodelEvents[keyof typeof JjodelEvents];
export type JjScriptEventName = typeof JjScriptEvents[keyof typeof JjScriptEvents];
export type AIEventName = typeof AIEvents[keyof typeof AIEvents];
export type JjodieEventName = typeof JjodieEvents[keyof typeof JjodieEvents];
export type EnvGenEventName = typeof EnvGenEvents[keyof typeof EnvGenEvents];
export type AvatarEventName = typeof AvatarEvents[keyof typeof AvatarEvents];
export type SystemEventName = typeof SystemEvents[keyof typeof SystemEvents];
