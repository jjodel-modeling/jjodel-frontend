# Discovery 2026-12-01 — the DCN binding resolves enumeration literals (slice f0)

- Prompt-ID: P-2026-12-01-0925, `docs/prompts/claude_2026-12-01_0925_prompt_dcn_enum_literals.md`
- Session: `3d5ad8a1-4076-4be4-9f45-6cb43164a635` (Claude Code, unattended lane), chat C-2026-12-01-0710
- Tree: `/Users/alfonso/jjodel-w-dcnenum`, branch `dcn-enum-literal`, HEAD `f9853bdfb`
- Executor model: Opus 5.5 (`claude-opus-5-5`)
- Decisions: R-DCN-66 (the fix), R-DCN-60 (the ESM side's string literals)

This report is a set of hypotheses with evidence, not a reference: whoever uses it downstream rereads the files.
Phase 1 ran read-only; every claim below is **read** (no run in this phase). The measurement of the defect is the
red-before run of the Phase 2 test, reported in the log entry.

## Goal

Confirm on the code the cause of finding 6b of `docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md` (every
sensor operation of the drone halts with «'Fault' does not exist»), locate where the DCN handles are built, how a
UML Enumeration and its literals are represented in the model the run reads, and plan the R-DCN-66 fix inside the
DCN binding.

## Hypotheses under test

1. H1 — The DCN context gets `SensorStatus` from the snapshot's globals, not from the DCN binding, so `.Fault` is a
   property of an M1 instance handle and is absent. **Holds** (F1, F2).
2. H2 — Every DCN evaluation (invariant, precondition, body, monitor, coherence, board output) receives the names of
   the DCN binding through one field, so one change in `bindDcn` reaches them all. **Holds** (F3).
3. H3 — The model the run reads already says which objects are enumerations and what their literals are, without
   `guardContext.ts` or `eval.ts`. **Holds** (F4, F5).
4. H4 — The fix fits in `frontend/src/model/dcn/` as the prompt's DOVE states. **Falsified as worded, holds in
   substance**: `dcnHandles.ts` is `frontend/src/model/simulation/dcn/dcnHandles.ts`, not under `src/model/dcn/` (F0).
5. H5 — An unknown literal can be a defect naming both the enumeration and the literal on every path from inside the
   binding. **Partly** (F7).

## Files read (full paths)

- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/model/simulation/dcn/dcnHandles.ts` (whole, 288 lines)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/model/simulation/guardContext.ts` (60-229)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/model/simulation/dcn/dcnStep.ts` (175-200, 255-383)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/model/simulation/dcn/dcnCompile.ts` (50-80, grep of `literals`)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/model/simulation/dcn/dcnCoherence.ts` (200-217)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/model/dcn/dcnBareNames.ts` (1-60)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/model/dcn/dcnToEsm.ts` (183-217, 262-300)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/components/editor-v2/problems/dcnToProblems.ts` (50-144)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/components/editor-v2/sim/simBridge.ts` (830-880)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/jjel/evaluator/evaluator.ts` (201-204, 600-640, 700-770, 1374-1400)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/jjel/evaluator/context.ts` (67-70, 180-215)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/model/jjelTriState.ts` (48-61)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/model/simulation/guardEvaluator.ts` (95-115), `actionEvaluator.ts` (130-150)
- `/Users/alfonso/jjodel-w-dcnenum/frontend/src/jjscript/executor/commands/eval.ts` (285-305)
- Tests: `frontend/src/model/dcn/__tests__/dcnToEsm.test.ts` (1-279), `frontend/src/model/simulation/dcn/__tests__/dcnStep.test.ts` (1-40, 81-112, 215-272), `dcnBareNames.test.ts` (285-357)
- `docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md` (141-270), `docs/decisions.md` R-DCN-66, R-DCN-60

## Findings

### F0. Where the DCN binding lives (read)

`git ls-files | grep dcnHandles` gives `src/model/simulation/dcn/dcnHandles.ts` and its test only; `src/model/dcn/`
holds `classificationSpace.ts`, `dcnBareNames.ts`, `dcnToEsm.ts`, `dcnToEsmBuiltins.ts`, `dcnWellFormedness.ts`.
The prompt's line references match this file exactly (`bindDcn` 203, the named record 227-238, the context at 267),
so the referent is unambiguous; the directory in DOVE is a slip of the prompt (and of R-DCN-66's «confined to
`frontend/src/model/dcn/`»). The prompt also puts «every non-DCN simulator path» out of scope, which reads the DCN
simulator path (`src/model/simulation/dcn/`) as in. Planned: touch `src/model/simulation/dcn/dcnHandles.ts` only, put
the test under `src/model/dcn/__tests__/` as asked, and report the directory as a scope note (Rule 1b form).

### F1. The DCN context is the snapshot's base plus the binding's names (read)

`dcnHandles.ts:267`: «`const ctx = snapshot.base.child({ ...named, self: handles.get(id)!, event: null, model: snapshot.model });`»
`named` holds DCN instances only, `dcnHandles.ts:229-236`: «`for (const info of model.instances.values()) { … named[info.name] = handles.get(info.id)!;`».
`model.instances` is filled from `compiled.slots` (`dcnHandles.ts:169`), i.e. the instances of static classes; an
Enumeration is none of them. So `SensorStatus` falls through to `snapshot.base`, the frozen record of
`buildEvalContext` (`guardContext.ts:133-153`, «`const base = new EvaluationContext(record);`»).

### F2. Member access on that handle (read)

`evaluator.ts:735`: «`if (!isBlockedMember(obj, property) && property in obj) {`»; otherwise, with diagnostics on,
`evaluator.ts:759-763` pushes «`kind: 'property-not-found', identifier: property, suggestion,`». The handle of an M1
object carries its slots, not its literals (6b of the oracle report, measured there in the app), so
`SensorStatus.Fault` is a `property-not-found` on `Fault`, which `dcnStep.ts:196` turns into «`'${absent.identifier}' does not exist`»
and `dcnStep.ts:358` into «`` detail: `'${c.source}': ${out}` ``» — the exact message of 6b.
`eval.ts:296-298` binds only the metamodel's enumerations as a list: «`variables['enumerations'] = enums.map(…)`»,
not the model's UML Enumerations by name.

### F3. One field reaches every DCN evaluation (read)

`SimDcnBinding.named` (`guardContext.ts:87-88`: «`/** Instance name to its handle: bound below self, event and model. */ readonly named`»)
is spread by: `guardContext.ts:202` (preconditions, bodies, monitors via `buildGuardContext`), `dcnHandles.ts:267`
(invariants), `boardOutputs.ts:227` (outputs), `dcnStep.ts:284` (`siteBinding`, which copies it and adds the
arguments), `dcnCoherence.ts:204-206` (coherence, through `buildGuardContext`), `dcnToEsm.ts:280` (the planner's
σ0 navigation). Adding the enumerations to `named` in `bindDcn` therefore reaches them all with no other file.
`dcnToEsm.ts:277` only evaluates expressions whose free names are instances («`if ([...free].some(n => n !== 'self' && n !== 'model' && !instanceNames.has(n))) return null;`»), so the planner is unaffected.

### F4. How an Enumeration and its literals are represented (read)

`dcnCompile.ts:61-66`: «`export interface DcnFeatures { … /** An enumeration to its literals. */ readonly literals?: string;`»,
part of `DcnCompileInput` (`dcnCompile.ts:71-77`), which `readDcnModel` already takes. On the app path it is the M2
feature `Enumeration.ownedLiterals`: `dcnToProblems.ts:58` «`literals: 'Enumeration.ownedLiterals',`» and
`dcnToProblems.ts:140` «`literals: byName.get(FEATURE_NAMES.literals),`»; `simBridge.ts:861` passes it through
«`features: found.features`». A literal is an `EnumerationLiteral` object whose name is the value: `dcnCompile.ts:189-192`
«`view.referenceTargets(type, features.literals).map(l => view.nameOf(l))` … `{ kind: 'enum', domain: { kind: 'enum', literals } }`»,
and the slots store that name: `dcnCompile.ts:204` «`typeof raw === 'string' && t.domain?.kind === 'enum' && t.domain.literals.includes(raw) ? raw : undefined`».

### F5. The ESM side already reads the same set (read)

`dcnToEsm.ts:205-216` `enumerationsOf`: «`for (const id of input.view.objects()) { const ls = input.view.referenceTargets(id, literals); … if (ls.length === 0 || name === undefined) continue; out.set(name, …nameOf(l)…)`»
and `dcnToEsm.ts:195-196` rewrites «`X.L`» to «`{ type: 'Literal', value: v.property, dataType: 'EString' }`» (R-DCN-60).
Reading the enumerations with the same rule in the binding makes the two sides agree on which `E.L` resolve.

### F6. Names are bound only when unique (read)

`dcnBareNames.ts:39-50` `dcnElementNames`: «`/** The names of the objects of view that no other object shares. */`»,
the names `buildEvalContext` binds (header, `dcnBareNames.ts:16-17`). A bare `SensorStatus` survives qualification
as an element (test `dcnBareNames.test.ts:299-301` «`an enumeration and its literal by name stay elements`»).

### F7. An unknown literal and its message (read)

With the enumeration bound to a frozen record of its literals, `E.X` for an unknown `X` stays a `property-not-found`
(F2), so it stays a defect, with a Levenshtein suggestion over the literal names (`evaluator.ts:757-758`). The
message names the enumeration only where the path quotes the source: the action path does (`dcnStep.ts:358`,
«`'self.status := SensorStatus.Bogus': 'Bogus' does not exist`»); a precondition goes through `guardEvaluator.ts:105-109`
(«`'${out.warning.identifier}' does not exist`», no source) and an invariant through `dcnHandles.ts:271`
(«`the invariant reads '${absent.identifier}', which does not exist`»). Naming the enumeration on those two paths
from inside the binding would need a JS Proxy that throws on unknown keys; it would also fire on `isEqual`
(`evaluator.ts:1394-1397` walks `Object.keys`) and on any internal probe of the record, so it is not planned. Naming
it there cleanly needs a static check in `dcnStep.ts` (`qualifiedGuard`) — outside the declared file.

## Planned diff (Phase 2)

`frontend/src/model/simulation/dcn/dcnHandles.ts`:
- `DcnModel` gains an optional `enumerations?: ReadonlyMap<string, Readonly<Record<string, string>>>` (Rule 11: an
  optional property only): enumeration name to a frozen record literal name → literal name.
- `readDcnModel` fills it once per run: every object of the view with at least one target through
  `features.literals` (the `enumerationsOf` rule of `dcnToEsm.ts`), whose name is unique in the model
  (`dcnElementNames`, the rule `buildEvalContext` binds names by); literals without a name are skipped.
- `bindDcn` adds each enumeration to `named` after the instances, unless the name is already bound or shared there
  (an instance keeps its name, as today).
- The module header and the `SimDcnBinding.named` reader note: names now also bind enumerations.

Test `frontend/src/model/dcn/__tests__/dcnEnumLiterals.test.ts` (new): a small DCN model (a `Lamp` with an
enumeration-typed `status`, a viewpoint whose invariants compare it with a literal, operations assigning literals,
a precondition comparing one, an unknown literal in a body, a precondition and an invariant); and the ranged drone
copied from `dcnToEsm.test.ts` (snapshot handles shaped as the app's: an `Object` handle per M1 object, the names
at the top), where after Reset each of the 8 sensor operations fires, `status` reads `'Fault'` after
`injectFailure` and `'OK'` after `reset`. Red before the fix, green after.

## Dependencies and risks

- R1 — `E` inside a DCN expression now binds the record of its literals, not the M1 handle of the Enumeration
  object: `SensorStatus.name` or another slot read of the Enumeration object, which resolved before in the app, is
  absent after. No DCN model in the repo or in `~/jjodel-demo-exports/dcn/` reads one (the drone and the crossing are
  the only DCN material, oracle report §9); it is the reading R-DCN-66 asks for. Outside DCN nothing changes.
- R2 — A literal named like a slot of the record would collide: the record holds only literals, so none.
- R3 — The probe `scripts/probe/dcn-to-esm-probe.ts` uses its own `recordOf` context (an `Object` handle per object):
  the fix acts in the binding, so the probe sees it too; it must stay green.
- R4 — Scope: the file is outside the directory DOVE names (F0). Reported, not silently expanded.

## Questions

1. Should a precondition and an invariant name the enumeration in an unknown-literal defect too (a static check in
   `dcnStep.ts` `qualifiedGuard` and in `readDcnModel`'s invariant parsing), or is the literal plus suggestion enough?
2. Should W1 (`dcnWellFormedness.ts`) report an unknown literal statically, so the editor shows it before a run?
