# Discovery: running an operational-semantics language in the simulator (D2 Variable, Tiny on the text)

- Prompt-ID: P-2026-12-05-0216, prompt `docs/prompts/claude_2026-12-05_0216_prompt_opsem_simulator_discovery.md`
- Chat: C-2026-12-05-0140. **Ownership note**: the simulator front (R-SIM) has an owner chat; Alfonso suspended that rule for tonight (2026-12-05 02:07) and assigned this work to chat C-2026-12-05-0140.
- Session: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
- Tree: worktree `~/jjodel-w-opsemsim`, branch `opsem-sim-discovery`, HEAD `6984db422`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- Lane: discovery, read-only. No code was run in this phase: every claim below is **read** (source or docs at HEAD `6984db422`), none is measured.
- This report is a set of hypotheses with evidence, not a reference. Whoever uses it downstream re-reads the real files.

## 0. Objective

Decide how the Simulation panel runs a language whose semantics is given by the operational rules of P-2026-12-05-0215 (static `entry`/`next`, structural `eval`, guarded rules, compiled to `OlProgram`), on a model the user writes as text, so that the Phase 2 lanes can be written without guessing. Tiny and its program `gcd` are the reference case.

State of the parallel lane at the time of reading: branch `ol-semantics-rules` (worktree `~/jjodel-w-olsem`) holds only its prompt (HEAD `615897f9b docs: prompt 2026-12-05_0215`); its memo is not written. This report reads the 0215 prompt and states, in §8, what it assumes of 0215's output.

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | D2 (Variable role) is still to be built in the simulator. | **Falsified, partly.** R-SIM-148 already ships the roles `variable`, `variableDomain`, `variableInitial` (§3.1). What is missing: an absent initial (D3a, R-OL-20), and Tiny's domain is structural, not a text slot. |
| H2 | The panel runs DCN through the OL nucleus, so an adapter OL step → run state exists. | **Falsified.** The panel runs DCN through `dcnNucleus`, a `SimNucleus` over a placeless `CompiledNet` stepped by the shared `netStep.step`. The only OL-Core interpreter is a ~80-line helper inside a test. The OL path goes the other way: run → `OlProgram` → `.smv` (§3.2). |
| H3 | Path (b), compiling the rules into STC role bindings, can run Tiny. | **Falsified as stated** (control has no arcs to bind; memo reason 1). A variant, compiling to a `CompiledNet` directly, is possible but duplicates the 0215 compiler (§3.2). |
| H4 | The textual tab already has what it needs to highlight the current statement. | **Holds, partly.** The carried spans (`ObjectSpan`) and the decoration plumbing of the canvas-selection highlight exist; a run-state subscription and a pc/value reader do not (§3.4). |
| H5 | A nuXmv counterexample can already be turned into a scenario. | **Holds, partly.** A converter `stepsOf` exists, in a test, for front end C of the Petri nucleus; a text-trace parser exists in a node script. Neither is in `src/` production code, and a scenario cannot hold initial values (§3.5). |

## 2. Files read

- `docs/ratifiche/claude_2026-12-05_memo_textual_languages_olcore.md` (whole, 128 lines)
- `docs/ratifiche/claude_2026-12-05_memo_olcore_textual_answers.md` (grep, lines 12, 14, 22)
- `~/jjodel-w-olsem/docs/prompts/claude_2026-12-05_0215_prompt_operational_semantics_rules.md` (whole)
- `docs/decisions.md`: R-SIM-138..141 (2701-2704), R-SIM-148..151 (2739-2752), R-OL-20..24 (8746-8765); R-SIM-19, R-SIM-94, R-SIM-108, R-SIM-137 as injected in the prompt
- `docs/claude-code-log.md` lines 348-358 (P-2026-11-29-0858)
- `frontend/src/model/simulation/variableDomain.ts` (whole)
- `frontend/src/model/simulation/netTypes.ts` lines 25-154, 205-300, 336-402
- `frontend/src/model/simulation/simProfiles.ts` lines 1-40 (header), 19-224 (grep), 180-216
- `frontend/src/model/simulation/roleCatalog.ts` (grep: 33, 43, 52, 192-203)
- `frontend/src/model/simulation/profileCodec.ts` (grep: 6-65)
- `frontend/src/model/simulation/netCompile.ts` (grep: 466-493)
- `frontend/src/model/simulation/netStep.ts` (grep: export lines)
- `frontend/src/model/simulation/scenarioCodec.ts` lines 1-70
- `frontend/src/model/simulation/dcn/dcnStep.ts` lines 1-41, 126-134; `dcn/dcnCompile.ts` lines 1-45
- `frontend/src/model/objectLayer/*.ts` headers (lines 1-25 each); `olTypes.ts` lines 12-171; `olFlatten.ts` lines 49-128, 532-533; `olToSmv.ts` lines 47-60
- `frontend/src/model/objectLayer/__tests__/smvOracle.test.ts` lines 1-40, 140-229, 252-329 (outline of the rest by grep)
- `frontend/src/components/editor-v2/sim/simNucleus.ts` (whole), `simDcnRuns.ts` (whole)
- `frontend/src/components/editor-v2/sim/simBridge.ts` lines 730-960
- `frontend/src/components/editor-v2/sim/simRunState.ts` lines 72-131, 255-315 (exports by grep)
- `frontend/src/components/editor-v2/sim/SimulationPanel.tsx` lines 1-40 (header)
- `frontend/src/components/editor-v2/sim/SimRolesModal.tsx` lines 105-139
- `frontend/src/codegen/textual/printer.ts` lines 15-45; `selectionSync.ts` lines 1-40 and exports
- `frontend/src/codegen/textual/ui/TextualTab.tsx` lines 1040-1075, 1340-1389 (grep for decorations and subscriptions); `ui/openTextualTab.tsx` lines 1-30
- `frontend/scripts/oracle/smv-nuxmv.mjs` (grep: 93-111)

Not read: the spec files `docs/spec/claude_spec_2026-09-13_computational_model.md`, `claude_spec_2026-11-06_dcn_metamodel_simulation.md`, `claude_spec_2026-11-27_nuxmv_object_layer.md` (cited through the source headers that quote them).

## 3. Findings per question

### 3.1 Q1. D2, the Variable role

**What exists (read).** R-SIM-148 (`docs/decisions.md:2740`): «The class role `variable` (`simVariable`), with `variableDomain` and `variableInitial`, reads each instance of the bound metaclass as a model global». The reader is one helper:

- `frontend/src/model/simulation/variableDomain.ts:162` `export function modelGlobals(lookup: Lookup, modelId: string, configRaw: Record<string, unknown> | undefined): DecodedStateAttributes {`
- it feeds the Petri run at `frontend/src/components/editor-v2/sim/simBridge.ts:764` `const modelDeclarations = modelGlobals(lookup, modelId, raw);`
- the profiles that enable it: `simProfiles.ts:173` `const VARIABLES: RoleId[] = ['variable', 'variableDomain', 'variableInitial'];` in Flowchart / Activity (`:187`) and Extended state machine.

The engine already holds state per M1 instance: `netTypes.ts:65` `readonly instance?: string;` («The M1 id of the one instance that carries the attribute ... (the DCN nucleus, R-DCN-3)»), and σ is keyed by element id: `netTypes.ts:121-122` `/** Element id (the model id for a global) → attribute → value. */ readonly attrs: ReadonlyMap<string, ReadonlyMap<string, SimValue>>;`. The out-of-domain halt is there: `netTypes.ts:372` `| { readonly kind: 'domain'; readonly element: string; readonly attr: string; readonly value: SimValue }` (D3b).

**What is missing against memo D2 and D3a.**

1. An absent initial is a defect, not «unconstrained»: `variableDomain.ts:146` `if (text.trim() === '') return defect('initial', 'no initial');` and the compiler requires one: `netCompile.ts:478-479` `} else if ((decl.initial === undefined) === (decl.equation === undefined)) { defect('exclusive', decl.equation === undefined ? 'no initial or equation' : 'initial and equation');`. R-OL-20 (`decisions.md:8747`) ratified «A state attribute without an initial value starts unconstrained (D3a) ... the simulator resolves it through the Choices policy», so the Petri engine path would need: a declaration shape with no initial, a choice at Reset (Ask: a dialog; Random: a seeded draw, R-SIM-100), and the drawn values in the trace and in scenarios. That reaches `netCompile.ts`, `netStep.ts` (σ0), `simBridge.ts` Reset and `scenarioCodec.ts`.
2. The domain is a text slot (`boolean`, `m..n`, `{A, B}`, `variableDomain.ts:51`); Tiny's domain is structural (`Var.type` contains a `BoolType` or a `RangeType` with `lo`, `hi`, `init`). No role reads a domain from a contained object.
3. Variables are globals keyed by name on the model element (`variableDomain.ts:150` `return { name, metaclass: null, space: 'semantic', domain: parsed.domain, initial, variable: id };`), so two variables of one name in two scopes collide (`twice`). Harmless for Tiny (one program), a limit in general.
4. nuXmv: front end C exports globals as state of the model's object (`fromCompiledNet.ts:8-10` «a stored semantic attribute is a state attribute of its element's object (the model element for a global)»), so a `variable` global should reach the `.smv` with no new code; the log of P-2026-11-29-0858 says «the `.smv` side (S5) not in this lane». Not measured here.

**Consequence of R-OL-22.** `decisions.md:8755-8757`: «The simulator executes OL-Core through a third nucleus that interprets `OlProgram` ... D2 (role Variable) stays decided, its motivation narrowed to diagrammatic languages with declared variables.» With the recommendation of §3.2, the operational-semantics path does **not** go through the Variable role at all: the rules declare the state (`state Var v : domain(v.type) init v.type.init`), 0215 compiles it into `OlStateVar`s, and the OL nucleus holds it. D2 on the Petri path is then only items 1 and 2 above, for diagrammatic languages.

**Risks for the existing profiles** (if items 1 and 2 are done on the Petri path): Petri, State machine, DFA/NFA, Moore/Mealy do not enable `variable` (R-SIM-148 «`edit` in Flowchart / Activity and Extended state machine, `off` elsewhere») and are untouched as long as «no initial» stays a defect for metaclass and bag declarations and becomes legal only for `variable` instances. DCN has its own σ0 (`dcnCompile.ts:28-31` «else the least value of the domain with an `initial` defect») and is untouched. The STC paper freeze (`decisions.md:2745`, «32 roles, 2 shapes and 8 system profiles») is touched only by a new role; item 1 needs none, item 2 would need one (`variableType`, a reference to a domain object), which moves the count.

Recommended: do not extend D2 for the opsem path; it runs on the OL nucleus (§3.2). Schedule D2's remaining items (absent initial with a Reset choice, then a structural domain) as a later, separate simulator lane for diagrammatic languages, after the OL nucleus has fixed how a Reset choice is asked, recorded and replayed, so the two share one mechanism.

### 3.2 Q2. Path (a), the OL nucleus, against path (b), STC roles

**How the panel runs DCN today (read).** `simBridge.ts:755` `if (!stc) return (dcnStcFromRoles(bag) ? startDcnRun(lookup, modelId, configModelId, projectId, build, seed) : null)`; `startDcnRun` builds `const nucleus = dcnNucleus(stepModel, snapshot, stepModel.policy);` (`:908`) and a record with `net: nucleus.net`, `nucleus`, `guards: nucleus.guards`, `actions: nucleus.actions` (`:918-935`). The nucleus contract is `simNucleus.ts:19-28`:

```
export interface SimNucleus {
    readonly initial: SimState;
    step(cfg: NetConfiguration, selector: string | null, guards: GuardOracle, actions: ActionOracle, derived?: DerivedOracle): StepOutcome;
    structuralInputs(state: SimState): { epsilon: boolean; events: ReadonlySet<string> };
    terminated(state: SimState): boolean;
}
```

and `DcnNucleus extends SimNucleus` adds `net`, `guards`, `actions`, `candidates`, `classify` (`dcnStep.ts:126-134`). The DCN net is placeless: `dcnCompile.ts:3-6` «a `CompiledNet` with no places: a guarded command is a Petri transition with an empty preset and postset, run by the shared `step`». The panel's readers dispatch to DCN twins through a registry keyed by the net: `simDcnRuns.ts:44` `const dcnRuns = new WeakMap<object, DcnRunText>();`, read by `runCandidates` (`simBridge.ts:944-947`) and the canvas card `getSimDcnNode` (`simRunState.ts:296`).

**Is there an adapter OL step → run state? No.** The `objectLayer/` module is a back end: front ends (`fromCompiledNet.ts`, `fromDcnRun.ts`, `fromTlm.ts`) build an `OlProgram`, `olFlatten.ts` resolves it, `olToSmv.ts` prints it. The only OL-Core interpreter is in a test: `smvOracle.test.ts:252` `// ── the pilots: an OL-Core interpreter over the flat program ──` and `:305` `function olStep(p: OlFlatProgram, s: Vals, inputs: Vals): Vals {` (about 80 lines, values as nuXmv text keyed by smv names). Search: `grep -rl -E "olStep|olNucleus|OlNucleus|stepOl"` over `frontend/src` returned `model/objectLayer/__tests__/smvOracle.test.ts` and `jjform/neighborhood.ts` (an unrelated match), which is also the positive control that the search ran.

**Path (a): a third nucleus over `OlFlatProgram`** (what R-OL-22 already ratified, subject to this owner's agreement).

- Code: `olNucleus.ts` (pure, `model/simulation/ol/` or `model/objectLayer/`): σ0 from `OlStateVar.initial` (absent: the Reset choice), enabledness from `OlFlatOperation.pre`, the parallel write from `writes` with the domain check, `haltWhen`, `haltUnless`, Interleave/Sync as the test's `olStep`, `terminatedWhen` (R-OL-21) for Terminated; a placeless `CompiledNet` synthesized for the panel's readers (one transition per operation instance, `origin` the M1 element, `declared` per instance); an `OlRunText` registry as `simDcnRuns.ts`; `startOlRun` in the bridge. Estimate 350-450 lines of source, 400-600 of tests. JjEL evaluation of the resolved expressions reuses `JjelEvaluator` with the leaves bound, as `olEval` does (`smvOracle.test.ts:273-277`).
- Parity risk: low by construction. The panel and the `.smv` read one `OlFlatProgram`; the existing oracle style (reachable set of the nucleus against `print_reachable_states`, counterexample replayed on the nucleus) moves from the test helper to the production nucleus, and the test helper can be replaced by it.
- What the user sees: the same panel (Step, Play, Choices, step back, slider, watches, scenarios, coverage by transition), with the position shown as a chip «At: <statement>» and the variables as Watch rows; a `Halted` line for out-of-domain (`domain` reason) and for the OL halts (needs a new `HaltReason` member, see §6 R4).

**Path (b): the rules compiled into the STC roles (Guard, Action, Variable).**

- As stated it does not run Tiny: the control-flow shape needs arcs (`simArc`, edges) between nodes, and Tiny has none (memo §2 reason 1); a guard is one JjEL text per metaclass with `self`, while `eval` unrolls per M1 tree. `eval` could be written as derived attributes per expression metaclass (R-SIM-73, recursion on M ordered per R-SIM-74), but control cannot.
- Variant (b′): compile the rules straight to a control-flow `CompiledNet` (statements as places, `pc` as the single token, one transition per rule instance, generated guard and action texts) and let `netStep` run it, `fromCompiledNet` export it. Costs a second compiler of the same rules beside 0215's, and the identity of the panel with 0215's `.smv` becomes a parity to test, not a construction. Gains: marking-based canvas highlight, the Configuration chips and coverage work with no twin. Estimate 500-700 lines plus a parity bench.

Recommended: (a), the third nucleus over `OlFlatProgram`, as R-OL-22 says; agreed here for the simulator front on Alfonso's delegation of tonight. Reason: one compiled object feeds the panel and nuXmv, which is the point of D1 and D4; (b′) would rebuild what 0215 builds.

### 3.3 Q3. A profile «Operational semantics»; static errors

**Where it fits (read).** Shapes are a closed union: `simProfiles.ts:19` `export type ProfileShape = 'controlFlow' | 'petri' | 'dcn';`; the DCN profile is one row `simProfiles.ts:213` `{ id: 'dynamicClassification', name: 'Dynamic classification', shape: 'dcn', active: DCN_ROLES },`; the first open of «Simulation roles» offers one card per shape, `SimRolesModal.tsx:115-126` (`KINDS`, «Control flow», «Petri net», «Dynamic classification»); the codec lists the shapes `profileCodec.ts:32` `const SHAPES: readonly string[] = ['controlFlow', 'petri', 'dcn'] satisfies ProfileShape[];`. The run picks the nucleus by role completeness (`simBridge.ts:754-755`, Petri first, then DCN).

**Proposal.** A fourth shape `opsem` with one system profile «Operational semantics» and **no role**: the closure is empty, every role of the other shapes is `off` with the reason «Defined by the operational semantics», as `DCN_OFF` does (`simProfiles.ts:135`). The metamodel's semantics text lives where 0215 puts it (an annotation key of the metamodel's `_state`, beside `textSyntax`). `startRun` dispatch order: the stored profile is `opsem` → `startOlRun`; otherwise as today. Choosing by the stored profile, not by the presence of the semantics text, keeps the choice explicit and reversible (a metamodel may carry rules and roles while the author tries both).

**«Simulation roles» modal.** A fourth card in `KINDS`: «Operational semantics», icon `bi-code-square`, description «Rules over the language's constructs, written as text.», preset `operationalSemantics`. Selected, the modal shows no role table, one line «This profile binds no roles: the semantics is the text of the Semantics mode.» and a button «Edit semantics…» that opens it.

**Static errors.** The 0215 checker gives located errors. Three places, one source:
- the Semantics editor: Monaco markers at the located range (errors red; overlapping guards on one class are «nondeterminism», a warning, per the 0215 prompt);
- the M2 face of the panel: the profile summary line reads «Operational semantics · 3 errors» with a link to the editor;
- the M1 face: Reset refuses, with the existing refused path (`simBridge.ts:756` `{ kind: 'refused', reason: 'The simulation roles are incomplete.' }`), reason «The semantics has 3 errors: open the Semantics mode.» Warnings do not refuse; they go to the panel line as `runWarnings`.

Recommended: shape `opsem` + system profile «Operational semantics» with zero roles, chosen explicitly; static errors refuse Reset with a count and a link, markers in the editor. This sits outside the STC paper count, as the `dcn` group does (`decisions.md:2745`).

### 3.4 Q4. Running on the text

**What exists (read).**
- Carried spans per object: `printer.ts:25-29` `export interface ObjectSpan { readonly id: string; readonly start: number; readonly end: number; }`; ids are the model's object ids (`selectionSync.ts` header: «a caret moved by the user selects, on the canvas, the innermost object whose carried span holds it»).
- Canvas → text highlight: `selectionSync.ts:99` `export function selectedSpans(spans: readonly ObjectSpan[], elementIds: readonly string[]): ObjectSpan[]` and its painter `TextualTab.tsx:1352` `const paintCanvasSelection = (reveal: boolean): void => {`, which sets a decoration collection with `className: 'textual-tab__canvas-selected'` (`:1371`) and reveals with `editor.revealRangeInCenterIfOutsideViewport` (`:1376`).
- Text beside canvas: `openTextualTab.tsx` header «opened while the model's canvas is shown, the tab docks in a split to the right of the canvas's panel». The Simulation panel is floating inside EditorV2 (`SimulationPanel.tsx` header «mounted by EditorV2 inside the editor»), so canvas + panel on the left and text on the right is already a layout.
- Run-state readers: `simRunState.ts` exports `getSimRun`, `getSimView`, `useSimVersion` (`:251`, `:495`, `:565`); the canvas readers read «the step it shows» through an internal `shown(modelId, r)` (`:265`).

**What is missing.**
1. A reader «the configuration the run of `modelId` shows» exported from `simRunState.ts` (the internal `shown` made public, or `getSimShownConfig(modelId)`), so the text follows the slider and step back as the canvas does (R-SIM-106).
2. An OL-run reader (in the `OlRunText` registry): position = the M1 id of the statement `pc` names; values = per variable M1 id, its value. Needs the 0215 compiler to return the name → M1 id side table (§8 A2).
3. In `TextualTab.tsx`: a subscription to the sim version while the model has a run (`useSimVersion`), a second decoration collection: the current statement's span with a class `textual-tab__sim-current` (whole-line background plus a glyph-margin arrow), and per variable an inline `after` decoration at the end of its declaration span, `= 12`, emphasized when the last step wrote it. Revealed on each step only when outside the viewport.
4. Styles in `TextualTab.scss` with tokens from `styles/tokens/` (rule 28).

The text is not editable during a run in a useful sense: an edit changes the model, which moves `runSignature` and interrupts the run (R-SIM-13, as any model edit). No change needed.

Recommended: canvas + panel left, Text tab right (the existing split); the Text tab paints the current statement and the variable values from the shown configuration, read-only, following step back and the slider.

### 3.5 Q5. D4, a counterexample as a replayable scenario

**What the scenario machinery accepts (read).** `scenarioCodec.ts:61-67`:

```
export interface ScenarioStep {
    readonly event: string | null;
    readonly selector: string | null;
    readonly kind: ScenarioStepKind;
    readonly inputs?: readonly ScenarioInput[];
}
```

A scenario is «a named sequence of inputs from Reset» (`scenarioCodec.ts` header; R-SIM-139 `decisions.md:2702`), elements by id, stored in the model bag key `runScenarios`. Step back pops a configuration (R-SIM-138), replay is from Reset.

**What already converts a counterexample.** For front end C of the Petri nucleus, `smvOracle.test.ts:208-221` `/** A counterexample as a scenario: the steps up to the first halted state; later steps stutter. */ function stepsOf(ex: Example, t: Trace): ScenarioStep[]`, mapping `sel` through the name table (`olToSmv.ts:51` `| { readonly kind: 'instance'; readonly object: string; readonly operation: string }`) to a transition id, `ev` to an event, the halt flag to `kind`. The text-trace parser is in a node script: `frontend/scripts/oracle/smv-nuxmv.mjs:93` `function parseTrace(lines, start, vars, ivars) {` (handles `-> State:`, `-> Input:`, `-- Loop starts here`).

**Shape a counterexample must be converted to.** `ScenarioRecord` with:
1. `steps`: per nuXmv input, `selector` = the OL net's transition id of the instance `sel` names (`idle` → `null`, `kind: 'quiescence'`), `event` from `ev`, `kind` `halted` when the next state has `halted = TRUE`, cut at the first halted state, as `stepsOf`.
2. **new, additive**: `initial?: readonly ScenarioInput[]`, the values of the unconstrained variables in state 1 of the trace (D3a). Without it a counterexample that depends on initial values (memo §7: `a > 0, b = 0`) cannot be replayed. Replay gives them to the Reset choice instead of asking or drawing.
3. **new, additive, display only**: `loop?: number`, the step where nuXmv's lasso starts; the timeline marks it, replay ignores it.
4. `expect`: the negated property is not needed; the scenario's name says which property it refutes.

The OL net's transition ids must be stable across recompilation (scenarios name them), as DCN ids are (`dcnCompile.ts:17-20` «a hash of the kind, the instance, ...: They depend on those M1 ids only»).

Where the counterexample comes from: nothing in the UI runs nuXmv or exports `.smv` (search: `command grep -rl -E "olToSmv|compiledNetToSmv"` over `frontend/src` lists only `model/objectLayer/` files, which is also the control that the search ran). The browser cannot run the local binary. So D4 needs, in order: an «Export to nuXmv» action (download the `.smv` of the run's `OlProgram`, with the name table kept for the session or embedded as a comment header), then «Load counterexample…» (paste or file: nuXmv's text trace), parsed by a port of `parseTrace` to `src/`.

Recommended: convert to `ScenarioRecord` with the two additive fields `initial` and `loop`; port `parseTrace` and `stepsOf` from test/script into a pure `model/objectLayer/counterexample.ts`; the user loads a pasted nuXmv trace, it lands as a named scenario positioned at step 0, navigated with the slider and step back.

### 3.6 Q6. UI choices (delegated tonight)

1. **Where the semantics is edited.** The Text tab of a model already has modes for the language, not the model: `TextualTab.tsx:1043` `type TextualMode = 'text' | 'ebnf' | 'syntax';` and `:1067-1072` (Text, EBNF, Syntax). A fourth mode «Semantics» (icon `bi-diagram-3` or `bi-code-square`), Monaco with the 0215 language's tokens, writing the metamodel's semantics key with one `set_state` (one undo step), as Syntax does through `writeTextualSyntax`.
   Recommended: a «Semantics» mode of the Text tab beside EBNF and Syntax, shown only where the record can be written (as `writeSyntax` gates Syntax), not a new tab: the language's three texts stay in one place and the program is one click away.
2. **Problems list.** Monaco markers in the Semantics mode; under the editor, a compact list «N errors, M warnings», each line clickable to its range, the same list the panel counts.
   Recommended: markers plus a clickable list under the editor; no entry in the canvas problems registry (the rules are not canvas elements).
3. **Panel layout for an opsem run.** Same floating panel. Above the transport: «At» (one chip: the current statement, by its text excerpt or kind and index, e.g. `while #1`), «Watch» (the variables, pinned by default for an opsem run: there is no marking), no «Events» row (Tiny has none). Status line as today; Terminated when `terminatedWhen` holds (R-OL-21).
   Recommended: «At» chip + variables pinned in Watch; no other new section.
4. **Reset with unconstrained variables (D3a).** Choices = Ask: the existing input dialog (`SimInputDialog.tsx`, R-SIM-88) opened at Reset, titled «Initial values», one row per unconstrained variable with its domain; Choices = Random: a seeded draw (R-SIM-100), shown in the trace as step 0's inputs.
   Recommended: reuse the input dialog at Reset under Ask, a seeded draw under Random; the values go into the trace and into a saved scenario's `initial`.
5. **Export and counterexample.** In the M1 face menu: «Export to nuXmv…» and «Load counterexample…», after the D4 lane.
   Recommended: both under the panel's existing overflow menu, not in the transport row.
6. **The canvas.** A Tiny model on the canvas shows statements as nodes; the OL run marks the current statement's node through an `OlRunText` reader, as `getSimDcnNode` does for DCN.
   Recommended: highlight the current statement node on the canvas too, in the same lane as the text highlight, as a twin of the DCN card reader.

## 4. Plan of Phase 2 lanes

| # | Lane | Perimeter and files | Critical zone | Size | Depends |
|---|---|---|---|---|---|
| L0 | R-OL-20 and R-OL-21 in the OL back end | `olTypes.ts` (optional `initial`, `terminatedWhen`), `olFlatten.ts` (`no-initial` removed for state attributes), `olToSmv.ts` (no `init`, `DEFINE terminated`) | no | S (150 + tests) | object-layer front, already ordered by R-OL-23 |
| L1 | OL nucleus, pure | new `olNucleus.ts` + tests: `SimNucleus` over `OlFlatProgram`, placeless net synthesis with stable ids, candidates, halts, terminated, σ0 with a chooser callback for absent initials; the `smvOracle.test.ts` helper switched to it | no | M (400 src + 500 tests) | L0, 0215 merged |
| L2 | Bridge and panel for an opsem run | `simBridge.ts` (`startOlRun`, dispatch on the `opsem` profile), new `simOlRuns.ts` registry, `simRunState.ts` (shown-config reader), `simLabels.ts`/`SimulationPanel.tsx` (At chip, pinned variables), `SimInputDialog.tsx` reuse at Reset, `netTypes.ts` (`HaltReason` member for OL halts) | no (sim is outside §3.1) but more than 5 files: RC-11 pause list in the prompt | M-L (600 + tests) | L1 |
| L3 | Profile «Operational semantics» | `simProfiles.ts`, `profileCodec.ts`, `roleCatalog.ts` only if a group is needed, `SimRolesModal.tsx` (card, no-role body), count pins in tests | no | S-M | can run beside L1 (disjoint files) |
| L4 | Semantics mode in the Text tab | `TextualTab.tsx` (mode, Monaco, markers, list), the write helper beside `writeTextualSyntax` | no | M | 0215 merged (parser, checker, storage key) |
| L5 | Running on the text and canvas | `TextualTab.tsx` (+ `.scss`, tokens), `simRunState.ts` reader, canvas twin reader | no | S-M | L2; after L4 on the same file |
| L6 | D4: export and counterexample | new `counterexample.ts` (parser + converter), `scenarioCodec.ts` (`initial`, `loop`, additive), `simScenarios.ts` (replay feeding `initial` to the Reset chooser), panel menu | no | M | L2 |
| L7 | D2 rest for diagrammatic languages (optional) | `variableDomain.ts`, `netCompile.ts`, `netStep.ts`, `simBridge.ts` Reset | no, but `netStep.ts` is the step of every profile (rule 5) | M | L2 (shares the Reset chooser) |

Order: L0 → L1 → (L2 ∥ L3) → L4 → L5 → L6; L7 last and only on request.

## 5. Risks

- **R1. 0215 output shape.** This plan assumes 0215 returns, beside the `OlProgram`, a side table from OL names (objects, enum literals of `pc`, operation instances) to M1 ids, and that its object and operation names are stable for an unchanged model. Without it, the text highlight, the canvas card and scenario ids cannot be built. See A1-A3 in §8.
- **R2. Two OL interpreters.** If L1 lands while the test helper `olStep` stays, the two can drift. L1 must replace the helper's body by the nucleus.
- **R3. Identity of the OL nucleus with `olToSmv`.** «Identity by construction» holds only if the nucleus reads the same `OlFlatProgram` and implements the same step as the back end prints (`idle` only when nothing is enabled, halt keeps every variable). The oracle suite must run on the nucleus, not on a copy.
- **R4. Exported unions.** OL halts (`halt`, `haltWhen`, `haltUnless`) need a `HaltReason` member and the shape a `ProfileShape` member: both are exported types, changed by addition only, as DCN did for `unclassified` and `ambiguous`; rule 11 speaks of interfaces, the chat should say yes explicitly.
- **R5. Reset choice.** Asking initial values at Reset is new: today Reset never asks. Play, the Clock and scenario replay call Reset paths that must not block on a dialog under Random or replay.
- **R6. `TextualTab.tsx` is 2657 lines and hot** (§2.5 active area: Tree/Textual); L4 and L5 both touch it and must be serial.
- **R7. Unmeasured.** No claim here was run. In particular «a `variable` global reaches the `.smv` through `fromCompiledNet`» (§3.1 item 4) is read, not measured.

## 6. Open questions

1. Is path (a), the third nucleus of R-OL-22, agreed for the simulator front? Recommended: yes, L1 as planned.
2. Should the operational-semantics run be chosen by an explicit profile `opsem` or by the presence of the semantics text? Recommended: explicit profile, zero roles.
3. Is D2's remaining work (absent initial, structural domain) needed for Tiny? Recommended: no; schedule L7 only for diagrammatic languages, after L2.
4. Where is the semantics edited? Recommended: a «Semantics» mode of the Text tab beside EBNF and Syntax.
5. How does Reset resolve an unconstrained variable? Recommended: the input dialog under Ask, a seeded draw under Random, values recorded in the trace and in scenarios (`initial`).
6. Which `ScenarioRecord` additions for D4? Recommended: optional `initial` and `loop`, additive, no VersionFixer step.
7. Do `HaltReason` and `ProfileShape` get new members? Recommended: yes, by addition, as DCN did.
8. Does the current statement show on the canvas too? Recommended: yes, in L5, as a twin of the DCN card reader.

## 7. Recommendations, in one line each

- Q1: Recommended: no D2 change for the opsem path; L7 later for diagrammatic languages.
- Q2: Recommended: path (a), a third nucleus over `OlFlatProgram`.
- Q3: Recommended: shape `opsem`, profile «Operational semantics», zero roles; static errors refuse Reset with a count and a link.
- Q4: Recommended: canvas + panel left, Text tab right; current statement and values painted from the shown configuration.
- Q5: Recommended: `ScenarioRecord` + optional `initial` and `loop`; parser and converter ported to `model/objectLayer/counterexample.ts`.
- Q6: Recommended: «Semantics» mode in the Text tab, markers + list, «At» chip + pinned variables, Reset dialog for initial values, export and load in the overflow menu.

## 8. What this plan asks of P-2026-12-05-0215 (to be checked against its memo when it lands)

- A1. The compiled result carries `objectOf: name → M1 id` for every `OlObject`, and `positionOf: pc literal → M1 id` (or `done`).
- A2. Each operation instance is traceable to the rule and the M1 element it was generated for (the statement), so a candidate is labelled «while #1: cond true» and the canvas and text can mark it.
- A3. Names are a function of M1 ids and rule positions only, so they do not move when another element is added (scenario ids, R-SIM-139).
- A4. The semantics text is stored in one key of the metamodel's `_state`, written with one `set_state`, as `textSyntax` is.
- A5. Static checking is callable without compiling (the Semantics mode lints while typing).
