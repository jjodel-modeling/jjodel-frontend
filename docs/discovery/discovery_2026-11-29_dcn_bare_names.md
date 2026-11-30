# Discovery — bare slot names in expressions attached to a DCN class

- **Prompt-ID**: P-2026-11-29-1400 (chat C-2026-11-27-2037), Phase 1 read-only
- **Prompt file**: `docs/prompts/claude_2026-11-29_1400_prompt_dcn_bare_names_discovery.md` (committed in `26170a2d5`)
- **Session**: `dced1b73-e4a9-4929-839e-d8cffc3e093c`
- **Tree**: `/Users/alfonso/jjodel-w-barenames`, branch `dcn-bare-names`, HEAD `26170a2d5`
- **Executor model**: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it re-reads the real files.

Tags: **measured** = a run in this phase on `26170a2d5` (the throwaway bench of §1.3, deleted after the run, never staged); **read** = read in a file in this phase; **read (explorer)** = reported by a read-only `explorer` subagent of this session, with the lines I re-checked marked ✔.

## Objective

Measure, without choosing, what it would take for the text of an expression attached to a DCN dynamic class (`inv`, `pre`, `post`, monitor bodies, φ/ψ, redefinitions) to omit `self.`, resolved through the class scope. Two shapes: **R** (evaluate as `with self do <body>`) and **P** (rewrite bare feature names to `self.<name>` in the AST at parse time, an unresolved name being a validation error).

## Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | A bare `battery == 0` evaluates to `null == 0`, false, with no error (the prompt's context) | **Partly falsified.** False with no error in the simulator's guard and invariant paths, but not because `battery` is undefined: it binds to the M1 *Property element* named `battery` (§1.3 rows C1, C2). Where no element names are bound it is undefined, and the paths that collect diagnostics report it (C3 warns, C4 defect). |
| H2 | Under R, `with` properties win over variables bound by `forall`/`exists`/lambdas (step 2 before step 4) | **Falsified as implemented.** `with` pushes a child scope (`evaluator.ts:1214`), a quantifier pushes another one inside it (`evaluator.ts:1185`, `:1202`), the innermost wins (`context.ts:469`). Measured: `with self do (exists battery in [5] such that battery == 5)` is `true` (C1). SPEC §6.1 lists the order, the code applies lexical scoping. What `with` does hide is everything bound *outside* it: roots, instance names, operation arguments. |
| H3 | Under R, builtins still hide a slot of the same name | **Holds in general, nearly vacuous in the simulator.** Builtins are checked before scopes (`evaluator.ts:387`), but the simulator's base context registers only `bits`, `sbits` (`guardContext.ts:152-154`). Measured: `now` in a guard is absent (C1). |
| H4 | The transform layer works on `self.x` terms | **Holds, and fails silently on the alternatives.** Measured: `wp(self.battery := self.battery - 1, battery == 0)` returns `battery == 0` unchanged, with no error. The same holds for the `with self do` form (C6). |
| H5 | Today a parse-time rewrite would change nothing in the two examples | **Holds.** Every stored expression of both fixtures has `self` (or a bound lambda variable, or an enum name) as its head (§3). |

## Files read (full paths)

- `/Users/alfonso/jjodel-w-barenames/frontend/src/jjel/SPEC.md` §5.2–§5.10, §6.1–§6.4, §8.4
- `/Users/alfonso/jjodel-w-barenames/frontend/src/jjel/evaluator/evaluator.ts` (180–290, 375–440, 1205–1245)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/jjel/evaluator/context.ts` (460–584)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/jjel/evaluator/modelContext.ts` (whole)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/jjel/transform/substitute.ts` (1–70), `wp.ts` (whole), `index.ts` (grep)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/model/simulation/guardContext.ts` (1–200)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/model/simulation/guardEvaluator.ts` (61–80)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/model/simulation/subsetChecker.ts` (312–321, grep)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/model/simulation/dcn/dcnHandles.ts` (180–278)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/model/simulation/dcn/dcnStep.ts` (255–270, 294, 305)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/model/simulation/dcn/__tests__/dcnHandles.test.ts` (1–282)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/model/dcn/classificationSpace.ts` (40–280)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/model/dcn/dcnWellFormedness.ts` (120–178)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/jjscript/executor/commands/eval.ts` (355–414)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/jjtl/executor/executor.ts` (1605–1625, 3078–3127, 3735–3741, 3890–3935)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/components/editor-v2/sim/simBridge.ts` (852–880)
- `/Users/alfonso/jjodel-w-barenames/frontend/src/components/editor-v2/viewpoint/ir/omitSelf.ts` (19–20, 52–54), `IRNodeContent.tsx` (935), `/Users/alfonso/jjodel-w-barenames/frontend/src/components/editor-v2/sync/canvasToJjom.ts` (1622–1626)
- `/Users/alfonso/jjodel-w-barenames/frontend/scripts/probe/dcn-drone-fixture.ts` (166–172, 274, 664), `dcn-crossing-fixture.ts` (202, 253)
- Through explorers: both fixtures in full, `dcnCompile.ts`, `dcnCoherence.ts`, `actionEvaluator.ts`, `roleCatalog.ts`, `irTypes.ts`, `irValidate.ts`, `dcnToProblems.ts`, `jjel/types/tokens.ts`, `jjel/stateReserved.ts`, `jjel/lexer/lexer.ts`

## 1. Where these bodies are parsed and evaluated

### 1.1 Identifier resolution as implemented (read)

`evaluator.ts:380-394`:

> `if (ctx.shadowedBuiltins?.has(expr.name) && ctx.has(expr.name)) {` … `if (ctx.hasBuiltin(expr.name)) {` … `if (ctx.has(expr.name)) {`

followed by silent `null`, with a warning only when `ctx.diagnostics` is set (`:396-439`). There is no separate "with" or "implicit source" step in the function. Both are ordinary scopes:

- `with`: `evaluator.ts:1214-1219`, `const childCtx = ctx.child();` … `if (!key.startsWith('__')) childCtx.set(key, val);`
- quantifiers: `evaluator.ts:1185`, `:1202`, `ctx.child({ [expr.variable]: item })`
- lookup: `context.ts:469`, `for (let i = this.scopes.length - 1; i >= 0; i--) {`, innermost first.

The real order is: helper-parameter shadow, builtins, then lexical scopes innermost to outermost, then `null`. SPEC §6.1's numbered list does not describe this.

### 1.2 The DCN paths

| Text | Parse | Evaluate | Context | `self` |
|---|---|---|---|---|
| `inv` | `dcnHandles.ts:144` ✔ `parseExpressionStrict(source)` (no subset check) | `dcnHandles.ts:259` `evaluateWithDiagnostics` | `dcnHandles.ts:257` ✔ `snapshot.base.child({ ...named, self: handles.get(id)!, event: null, model: snapshot.model })` | the frozen σ handle of `bindDcn` (`dcnHandles.ts:197-214`) |
| `pre` | `dcnStep.ts:294` ✔ `compileGuard(entry.guard.precondition, { dcn: true })` (subset checked) | `evaluateGuard` (`dcnStep.ts:298`, explorer) | `buildGuardContext(...)` with `siteBinding` (`dcnStep.ts:258-268` ✔): operation arguments added to `named` as bare names | σ handle |
| operation and monitor bodies (actions) | `dcnStep.ts:305` ✔ `compileActions(..., { dcn: true })` → `parseAction` | `evaluateAction` (`dcnStep.ts:182-192`, explorer) | same as `pre` | σ handle |
| redefinitions | no text of their own: `Operation.redefines` is a reference; the redefining op's `pre` and body compile like any other and fuse into one step (R-DCN-22; `dcnStep.ts:352-373`, explorer) | | | |
| φ pointwise, ψ condition/trigger/response | `dcnCoherence.ts:145` ✔ `compileGuard(source, { dcn: true })` | `evaluateGuard` (`dcnCoherence.ts:193`, explorer) | `buildGuardContext` with `bindDcn`, no state hook | σ handle of the constraint's instance |
| W1 well-formedness (Problems) | `dcnWellFormedness.ts:165` (`parseExpressionStrict`), `:170` (`parseAction`, `{ dcn: true }`) | none: collects reads on `self` (`:125-160`) | n/a | syntactic only |
| classification space (dcn_to_esm foundation) | AST from the caller | `classificationSpace.ts:270` `evaluateGuard` | `classificationSpace.ts:256-259` plain roots, `self` carries only the places `readsOf` found | a synthetic record |
| JjTL `Expression`/`Action` terms (R-DCN-45) | `executor.ts:3737` ✔ `parseExpressionStrict`, `:3740` ✔ `parseAction(text, { dcn: true })` | none: `substitute` / `renameFree` / print / re-parse (`executor.ts:3890-3935`) | n/a | `self` must have an image (`:3895-3900`) |
| JS code generator, exporters, Jodie | no DCN path (explorer: grep of `parseExpression`, `parseAction`, `JjelEvaluator`, `invariant|dcn` in `codegen/`, `services/export`, `components/Jodie` empty; **no positive control run**, so this absence is unproven) | | | |

There is no `post` anywhere: the metamodel holds `Operation.pre` and `Operation.body` only (`dcn-drone-fixture.ts:167` ✔ `['Operation', 'pre', 'Expression', 0, 1, null], ['Operation', 'body', 'Action', 0, -1, null]`). The role catalog has no postcondition role (explorer, `dcnRoles.ts:31`).

**Read**: `guardContext.ts:167-168`, *"Features are not flattened into bare names: a guard reaches them through `self.f` only."* The base context does hold every **unique M1 element name** of the model, because `buildEvalContext` binds them (`eval.ts:377-378` ✔ `if (a.length === 1) { if (!(nm in variables)) variables[nm] = allInstancesJjel[a[0]];`). Names shared by two or more elements are left unbound and recorded as ambiguous (`:379-406`). The live run builds that record over the DCN model itself (`simBridge.ts:863` ✔ `build(evalContextFor(lookup, modelId, projectId), { extentModelId: modelId })`). In a DCN model the classes, their Properties and the instances are all M1 elements of one model, so a slot name is in general **also the name of a Property element**. The bench harness (`dcnHandles.test.ts:210-215`) does the same, but it binds every name with *last wins* and does not leave duplicates unbound. The live behaviour for a duplicated name (`speed`, `unit`, `status` in the drone) is therefore *inferred* from `eval.ts`, not measured.

### 1.3 Throwaway check (measured)

Bench: a vitest file built from the builders of `dcnHandles.test.ts:1-269` (in-file drone model, `compileDcn` → `readDcnModel` → `bindDcn`), with σ = initial and `dji.battery = 0`, so `dji` is in `Mode::Empty`. Run once with `node scripts/run-quiet.mjs barenames -- npx vitest run …`, exit 0. Then deleted, and `git status --short` was empty. The rows were copied to `/tmp/barenames-P-2026-11-29-1400.txt`.

| Ctx | Path it stands for | Text | Result |
|---|---|---|---|
| C1 | guard context (`pre`, action values, φ/ψ): `buildGuardContext` + `bindDcn` | `self.battery == 0` | `true`; guard `true` |
| C1 | | `battery == 0` | **`false`, no warning**; guard `false` |
| C1 | | `battery` | `<Object p_Drone_battery Property>`; guard defect `non-boolean` |
| C1 | | `speed` | `<Object p_WindSensor_speed Property>` (harness last-wins; live: unbound, ambiguous) |
| C1 | | `with self do battery == 0` | value `true`; **guard compile defect `E-WITH`** |
| C1 | | `with self do (exists battery in [5] such that battery == 5)` | value `true` (the bound variable wins); `E-WITH` |
| C1 | | `with self do name` | `"dji"`: the handle's own `id`, `name`, `classifier` become bare names |
| C1 | | `now` | `null` + `undefined-identifier`; guard defect `'now' does not exist` |
| C2 | invariant, `isIn(dji, Mode::Empty)` with Empty's `inv` replaced | `self.battery == 0` | `true` |
| C2 | | `battery == 0` | **`false`, no throw** (the absence check at `dcnHandles.ts:260-261` does not fire: the name is bound) |
| C2 | | `with self do battery == 0` | `true` (no subset check on this path) |
| C3 | plain evaluator, only `{ self }` (Console/Jodie shape) | `self.battery == 0` / `battery == 0` / `with self do battery == 0` | `true` / `false` + `undefined-identifier` / `true` |
| C4 | `classificationSpace`, domain `self.battery ∈ 0..100` | `self.battery == 0` | space `[[Empty],[0]], [[],[1]]` |
| C4 | | `battery == 0` | defect `absent-identifier: 'battery' does not exist` |
| C4 | | `with self do battery == 0` | **same defect**: `readsOf` finds no place under `with`, so `self` gets no slot |
| C5 | action parse, `parseAction(…, { dcn: true })` and `compileActions` | `self.battery := self.battery - 1` | ok |
| C5 | | `battery := battery - 1` | parse error `The target of an action must end in '.[attribute]' or in '.feature'` (`parser.ts:165`) |
| C5 | | `self.battery := battery - 1` | ok (the value side is free; it would read the Property element at run time) |
| C6 | `weakestPrecondition([self.battery := self.battery - 1], cond)` | `self.battery == 0` | `self.battery - 1 == 0` |
| C6 | | `battery == 0` | **`battery == 0`, unchanged, no error** |
| C6 | | `with self do battery == 0` | **`with self do battery == 0`, unchanged, no error** |

The prompt asked for `battery == 0` on the drone's `Empty` in every context reachable from a unit-test harness. C1–C6 cover every simulator and transform path in §1.2. W1 and JjTL `translate` were read, not run (§1.4).

### 1.4 What a bare name means on the two non-evaluating paths (read)

- **W1** collects only `MemberAccess` on `self` (`dcnWellFormedness.ts:130-132` ✔ `if (isSelf(e.object, shadowed)) out.reads.push(e.property);`). A bare `battery` is not a read, so it drops out of W1's facts. A `with` body is walked (`:152`), but its reads are not on `self`, so they drop out too.
- **JjTL translate (R-DCN-45)**: a free name is renamed as the name of a *source model element* along the trace (`executor.ts:3902-3905` ✔ `if (!sourceNames.has(n)) return undefined; const image = this.imageNameOf(n, sourceNames, targetNames);`). A bare `battery` would be translated as the Property element `battery`, not as the slot `self.battery`. The same holds inside `with self do`, where the substitution module documents that bare names are not places (`substitute.ts:12-15` ✔ *"A slot read through an implicit receiver (a bare `f`, or a name of the context of `with ... do`) is not a place here"*).

## 2. Who stores and reads the text

- **Metamodel** (read, `dcn-drone-fixture.ts:166-172` ✔): `DynamicClass.invariant : Expression [1..1]`, `Operation.pre : Expression [0..1]`, `Operation.body : Action [0..*]`, `Monitor.body : Action [0..*]`, `CoherenceConstraint.pointwise : Expression [0..1]`, `BoundedPersistence.condition : Expression [1..1]`, and `BoundedResponse.trigger`/`.response : Expression` (explorer, `:172`). There is no DCN metamodel under `src/`: it is built by the probe fixtures, and roles bind it through `roleCatalog.ts` (explorer). The texts are primitive slot strings.
- **Display**: only the `inv:` row uses `omitSelf` (`dcn-drone-fixture.ts:664` ✔ `{ kind: 'value', omitSelf: true }`; crossing copy `dcn-crossing-fixture.ts:613`, explorer). φ uses a `value` segment without it. ψ rows print `$condition.value`, `$trigger.value` and `$response.value`. `pre` and the bodies are not drawn on the class diagram: they stay in the Properties panel (explorer, `docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md:36`).
- **omitSelf** is display only: `omitSelf.ts:52-54` ✔ `return { shown: segment?.omitSelf === true ? omitSelfText(stored) : stored, edit: stored };`. The algorithm is a character scanner that skips string literals and removes `self.` only after a non-identifier, non-`.` character and before an identifier character (explorer, `omitSelf.ts:19-43`).
- **Inline editor**: it opens on `text.edit`, the stored text (`IRNodeContent.tsx:935` ✔ `const text = valuePieceText(seg, row.value);`; the edit wiring is at `:991-995`, explorer). It commits through `syncUpdateFeatureValue` → `canvasToJjom.ts:1622-1626` ✔ `TRANSACTION(\`EditorV2 set ${featureName}\`, () => { … featureProxy.value = newValue;`. That is a critical-zone file, and the write is an L-proxy assignment of the raw user text.
- **Other readers**: the sim inspector prints *watch* texts for coherence hits (`simBridge.ts:1852`, `:1957`; `SimInspector.tsx:434-557`, explorer). Problems messages name elements and do not quote the text (`dcnWellFormedness.ts:234`, `dcnToProblems.ts:178`, explorer).

Consequence for either shape: once a user types `battery == 0` in the inline editor, that text is what is stored. Nothing on the write path normalizes it. With P, the stored text can stay bare (normalized at every parse) or be rewritten to canonical on commit. The second puts a rewrite into `canvasToJjom.ts` (critical zone, §3.1) and makes the editor's round trip lossy.

## 3. Collisions in the two examples (read (explorer), counts over the full fixture tables)

| | Drone | Crossing |
|---|---|---|
| Stored expressions | 27 (11 boolean: 7 inv, 4 φ/ψ; 16 action lines) | 34 (20 boolean: 6 inv, 8 pre, 6 φ/ψ; 14 action lines) |
| Distinct slot names in scope | 14: `distance speed power battery vmax WAU chargeRate ownedSensors value unit status intensity presence relative` | 9: `color timer queue fault intersection opposite night ns ew` |
| vs builtins (12: `now today date datetime parseDate String Number Boolean Array range bits sbits`; simulator: `bits sbits`) | 0 | 0 |
| vs reserved (`self event model node marked tokens`, `stateReserved.ts:16,20`) | 0 | 0 |
| vs keywords (`tokens.ts:109-128`, lowercased lookup) | 0 | 0 |
| vs a variable bound in the same expression | 0 (the only binder is the lambda `s` of the Alert invariants) | 0 (no binder) |
| vs a unique M1 element name (the Property itself; inferred from `eval.ts:377-378`, not measured live) | 11 bound (`speed`, `unit`, `status` are shared by several Properties, so unbound and ambiguous) | 9 (each a single Property; `Intersection` differs by case) |
| Stored expressions with a bare head | 0. The exceptions are `SensorStatus.Fault` (an enum name), the lambda `s`, and the Alert `chapter` form's singleton instance names `Temp`, `Wind`, `Rain`, `Humidity`, which are not slots | 0 |
| Operation parameters | none declared in either fixture | none |

The last element-name row is the collision the prompt did not list, and it is the one that matters. Today a bare slot name in a DCN guard or invariant does not fall through to `null`: it reads the Property element of the same name (C1, C2).

**Navigation** (what P would do): in `self.opposite.color` (`dcn-crossing-fixture.ts:202` ✔), `self.ns.color` and `self.ew.color` (`:253` ✔), `self.intersection.night`, and `self.ownedSensors.first(s => …).speed`, the head is already `self` and every tail is a member name after a dot, which P never touches. Under P, a user's `opposite.color` would become `self.opposite.color`, since only the head identifier is a candidate. The lambda `s` is bound, so it is never rewritten. `SensorStatus` is not a feature of the class, so it would stay as written and resolve as today, as an element name. `self.in(Mode::Flashing)` is a parser form (`ClassificationTest`), not identifiers, and is untouched.

## 4. Precedent for scoped bare-name resolution (read)

- **JjTL implicit source** is R in spirit, not P. `createInstanceContext` (`executor.ts:3088-3108` ✔) binds `source`, `self` and `it`, then flattens every proxy key and every `$attr.value` into the same scope (`extractAttributeValues`, `modelContext.ts:29`, whose comment reads *"Attribute values OVERRIDE existing context entries"*). It is a runtime flattening into one scope, keyed on L-proxy `$` keys. It cannot be reused on a frozen σ handle, which has no `$` keys, and it has the same shadowing of `self` by a feature named `self` (keys written after the roots, `:3089-3103`).
- **Helper parameter shadowing** (`executor.ts:1621-1622` ✔ `childCtx.shadowedBuiltins = shadowed;`) is the one mechanism that lets a bound name beat a builtin. P would not need it.
- **AST-level `self`-aware walkers** already exist and respect binders: `readsOf` / `substitute` / `renameFree` (`jjel/transform/substitute.ts`), W1's `collect` (`dcnWellFormedness.ts:125-160`, which tracks `shadowed` for lambda and quantifier variables named `self`), and the subset checker's binder tracking (`subsetChecker.ts:312-315`, `checkBinder` / `within`). A P rewriter is one more walker of this family. The binder handling is the part to reuse. The scope (the feature set of the class) is not computed by any of them.
- **Codegen templates** refuse `with` outright, reusing the subset checker (`codegen/engine/templates.ts:161`, grep: `checkGuardSubset(expr).filter(d => d.code === 'E-WITH')`). There is no scoped bare-name resolution there.

## 5. Cost sketch (read; no recommendation required)

### R: `with self do <body>`

Files: `subsetChecker.ts` (lift `E-WITH` for the wrapper, which today rejects it, C1), `dcnStep.ts` / `dcnCoherence.ts` / `dcnHandles.ts` (wrap at the parse sites), `classificationSpace.ts` (C4 defect), `jjel/transform/substitute.ts` and `wp.ts` (C6 silent wrong wp), `dcnWellFormedness.ts` (W1 loses the reads), and the JjTL translate (`executor.ts:3890-3935`, which renames bare names as elements). Action targets cannot be covered by R at all (C5: the parser refuses a bare target).

Semantics measured against R:
- (a) inside the body every name bound *outside* it is hidden by a slot of the same name: `event`, `model`, instance names, operation arguments (`siteBinding`). That is the very reason `E-WITH` exists (`subsetChecker.ts:319` ✔ *"which can rebind the roots"*).
- (b) the handle's bookkeeping keys `id`, `name` and `classifier` become bare names (C1 `with self do name`).
- (c) quantifier variables do win (H2 falsified), so the prompt's first listed cost does not apply.

None of these files is in CLAUDE.md §3.1. `codegen` and `problems/` are untouched.

**The measurements make R clearly wrong for this codebase.** The transform layer gives a silent wrong result on it (C6). The classification space defects on it (C4). The guard compiler rejects it (C1). Actions are out of its reach (C5). And the R-DCN-45 translation would rename its names as model elements (§1.4). Making R work means teaching each of those five consumers what `with self` means, which is P's rewrite done five times, at the consumers instead of at the parse.

### P: parse-time rewrite to `self.<name>`

- **One new pure walker** (e.g. under `jjel/transform/` or `model/dcn/`), say `qualifyBareNames(ast, scope)`. The `scope` gives the feature names of the class (own, inherited, the static class's, and the dormant dynamic-class attributes in the `featureClosure` sense), the bound arguments, and the reserved roots. It returns the rewritten AST and the unresolved names.
- **Call sites**, five parse funnels:
  - `dcnHandles.ts:144` (inv)
  - `dcnStep.ts:294` and `:305` (pre and bodies)
  - `dcnCoherence.ts:145` (φ/ψ)
  - `dcnWellFormedness.ts:165` and `:170` (W1, which is where the new "resolves to nothing" error would be raised)
  - `executor.ts:3737` and `:3740` (JjTL terms, before `translate`)

  If `classificationSpace`'s callers already pass ASTs from these funnels, it needs no change.
- **Parser**: `parseAction` in `{ dcn: true }` mode must accept a bare identifier target (`parser.ts:165` and around), producing `SlotTarget` on `self`. That is a JjEL parser change: a new optional option, not a new type.
- **Scope source**: the per-class feature set exists in `dcnCompile` (`compiled.slots` is per instance). W1 runs without σ, so it needs the per-class closure from the read view, which is probably available through `DcnReadView` + `OntoBinding.featureSources` (not verified).
- **Interfaces**: only optional properties (`SubsetOptions`, `JjelActionParseOptions`, the W1 input), so Rule 11 is satisfiable.
- **Critical zone**: none of the funnels is in §3.1. It is touched only if the stored text is canonicalized on commit (`canvasToJjom.ts`), or if `omitSelf` (`viewpoint/ir/`) is retired or extended to the other rows. Neither is required by P itself.
- **Precedence to decide**: a bare name that is both a slot and a bound name (argument, quantifier variable, root) stays bound (OCL). A bare name that is both a slot and a unique M1 element name becomes the slot, which changes today's C1/C2 result from `false` to `true`. That is the whole point, and it needs a ratified rule.

### Tests that pin today's behaviour (grep counts, `command grep -c`)

- `subsetChecker.test.ts`: 3 `E-WITH`
- `codegen/target/js/__tests__/printer.test.ts`: 1 `E-WITH`
- `dcnHandles.test.ts`: 2 and `dcnStep.test.ts`: 1 `does not exist` / `absent-identifier`
- `guardEvaluator.test.ts`: 5
- `jjel/transform/__tests__/substitute.test.ts:90-91`: substitution under `with` (refusal with a free name)
- `substituteAction.test.ts:80`: *"renames bare names and state-access roots"*

P breaks none of these by construction if the rewrite is opt-in (DCN funnels only). R breaks the `E-WITH` ones. Not run: whether any dcn test asserts a bare name reading an element.

### Impact on the dcn_to_esm slices (C-2026-11-28-1305)

R-DCN-45's post-pass parses terms at `executor.ts:3737` and `:3740`, and today treats a free name as a source-element name (§1.4). Under P, the qualification has to run before `translate`, otherwise a user's bare `battery` is translated as the Property element. That puts one call in the JjTL executor, the other chat's lane area, so the two need ordering. The classification space and `wp` are unaffected under P, because they keep seeing `self.f`.

## Risks

1. **Silent wrong answers today.** A user who already types a bare slot name in a guard, `pre` or invariant gets `false` (a Property element compared with a number) with no warning (C1, C2). This holds independently of P or R.
2. Live behaviour for a slot name shared by several elements (`speed`) is inferred, not measured: the harness binds last-wins.
3. The P scope for W1 (no σ) has to come from the read view. If it differs from `compiled.slots`, W1 and the run could disagree on what a name resolves to.
4. Under P, an editor that stores bare text makes every consumer of the raw string (exporters, JjTL copies, the sim inspector's watch text) see non-canonical text, unless each goes through the funnel.
5. The JjTL `translate` funnel is shared with the other dcn chat (ordering, merge conflicts in `executor.ts`).
6. SPEC §6.1 describes an order the evaluator does not implement (H2). A design argued from §6.1 starts from a wrong premise.

## Open questions for Alfonso

1. Should a bare name that is both a slot of the class and a unique M1 element name (the Property `battery`) read the slot? Under P that is the proposed rule, and it changes today's C1/C2 `false` into `true`.
2. Do arguments, quantifier and lambda variables, and the roots `self`/`event`/`model` beat a slot of the same name (OCL order)?
3. Should the stored text stay as the user typed it (normalized at each parse), or be canonicalized to `self.x` on commit (critical zone `canvasToJjom.ts`)?
4. Should `omitSelf` extend to φ/ψ rows and the Properties-panel fields, or stay on `inv:` only?
5. Should the "resolves to nothing" error live in W1 (Problems), at run time, or in both?
6. Should bare action targets (`battery := battery - 1`) be in scope? They need a JjEL parser option.
7. `post` does not exist in the DCN metamodel. Is it planned, or is it out of this topic?
8. Should the ordering with C-2026-11-28-1305 (qualification before R-DCN-45 `translate`) be settled by the two chats or by a decision row?
9. Should SPEC §6.1 be corrected to the implemented lexical order (helper shadow, builtins, scopes innermost first, `null`), as a separate doc lane?
