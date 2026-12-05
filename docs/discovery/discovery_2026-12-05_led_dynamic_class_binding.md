# Discovery 2026-12-05: an LED bound to a dynamic class (P-2026-12-05-0035)

Lane `led-dynamic-class`, front simulator. R-DCN-70, R-DCN-71, R-SIM-151, R-DCN-7, R-DCN-2.

## Hypothesis being falsified

The prompt's constraint 1: a classification LED can be stored as an ordinary `expr` binding over
`o.in(V::D)` and evaluated by the code that already evaluates expression bindings, with changes
confined to `SimBoardEditor.tsx`, `simBoard.ts`, `simBridge.ts` and their tests.

## Verdict

**Falsified as scoped.** The accessor exists and evaluates, but the board's expression path does not
enable it, either when it checks a binding or when it reads one. Enabling it on the reading side
requires a change to `frontend/src/components/editor-v2/sim/simBoardFace.ts`, which is outside DOVE.
The lane stops here (prompt: "if the existing accessor cannot be used from a board binding, stop and
report why"; "If another file must change, stop and say which and why").

## Files read

- `frontend/src/components/editor-v2/sim/simBoard.ts`
- `frontend/src/components/editor-v2/sim/simBoardFace.ts` (lines 280-360)
- `frontend/src/components/editor-v2/sim/SimBoardEditor.tsx` (grep only)
- `frontend/src/components/editor-v2/sim/simDcnRuns.ts`
- `frontend/src/components/editor-v2/sim/simBridge.ts` (`dcnBoardEvents`, lines 859-872)
- `frontend/src/model/simulation/boardOutputs.ts`
- `frontend/src/model/simulation/subsetChecker.ts` (lines 325-351)
- `frontend/src/model/simulation/guardContext.ts` (`SimDcnBinding`, lines 85-97)
- `frontend/src/model/simulation/dcn/dcnHandles.ts` (lines 55-100, `bindDcn` at 231)
- `frontend/src/model/simulation/dcn/dcnStep.ts` (`DcnStepModel`, line 105)
- `frontend/src/jjel/__tests__/classificationAccess.test.ts`, `frontend/src/jjel/evaluator/evaluator.ts` (grep)

## Findings

### F1. How LED bindings are stored

`boardCodec.ts:102` `| { readonly kind: 'expr'; readonly text: string }`, and `:116` `led: ['marked', 'expr'],`.
The codec canonicalizes an `expr` binding to `{ kind, text }` (`boardCodec.ts:366`) and decodes only
those two fields (`:409`). A marker such as `source: 'class'` on the stored binding would be dropped
on save by the codec, which lives in `frontend/src/model/simulation/boardCodec.ts`: a second file
outside DOVE if the marker must persist. (Alternative without a codec change: the editor recognizes
the shape `<name>.in(<V>::<D>)` of the text and reopens the picker; this needs no stored marker.)

### F2. The check path rejects the accessor

`simBoard.ts:263` resolves an `expr` binding with
`compileOutput(b.text, { net: ctx.net, snapshot: ctx.snapshot, nameOf: ctx.nameOf })`, no options.
`boardOutputs.ts:99` `/** `options.dcn`: an output or a watch of the DCN nucleus, where `x.in(V::D)` is accepted`.
`subsetChecker.ts:335`
`if (!w.dcn) report(w, 'E-CALL', ...a classification has no translation here (R-DCN-7).`, an error,
so today such an LED is flagged on the board. This side is fixable inside DOVE (`simBoard.ts`).

### F3. The reading path does not bind the classification (outside DOVE)

`simBoardFace.ts:317`
`return evaluateOutput(compileOutput(text, { net: run.net, snapshot: run.snapshot, nameOf: ctx.nameOf }), run.snapshot, run.net, state);`
Two gaps on one line: `compileOutput` without `{ dcn: true }` returns the E-CALL defect of F2, and
`evaluateOutput` is called without its fifth argument. `boardOutputs.ts:227-229`:
`const ctx = snapshot.base.child(dcn ? { ...dcn.binding.named, ... } : { self, event: null, model: snapshot.model });`
and `if (dcn) ctx.classification = dcn.binding.classification;`. Without it, the evaluator throws
`classification is not bound here` (`evaluator.ts:1299`), and instance names such as `ns` are not
bound either (they come from `dcn.binding.named`). So even a plain `ns.[light]` LED does not read
by name on a DCN run today.

The binding is at hand without touching `src/model/simulation/dcn/`: `dcnRunOf(run.net)`
(`simDcnRuns.ts:52`) gives `DcnRunText.model: DcnStepModel`, whose `.model: DcnModel`
(`dcnStep.ts:106`) is what `bindDcn(model, state, snapshot)` takes (`dcnHandles.ts:231`), the way
`dcnCoherence.ts:204` already does it. The fix is about five lines in `readExpr`
(`simBoardFace.ts:315-318`): on a DCN run, compile with `{ dcn: true }` and pass
`{ binding: bindDcn(dcn.model.model, state, run.snapshot) }`.

### F4. How the editor knows a DCN model

`simBoard.ts:164-167`: when the roles make no STC, `boardContextOf` asks `dcnBoardEvents`
(`simBridge.ts:859`), which returns non-null only on a DCN model. That is the test the board uses to
offer `dcn-tick`. For the picker, `dcnBoardEvents` already builds `readDcnModel(...)`
(`simBridge.ts:869`), whose `instances: ReadonlyMap<string, DcnInstance>` (`dcnHandles.ts:90`)
carry `name` and `viewpoints: Map<viewpoint, Map<className, DcnDynamicClass>>` (`dcnHandles.ts:82`):
exactly the object then `V::D` list. Exposing it means adding an optional field to the returned
object, inside DOVE (`simBridge.ts`).

### F5. The nuXmv column for an expression binding

`simBoard.ts:572-574`: `case 'marked': case 'expr': return `DEFINE ${device.id} := ${bindingCaption(device, ctx)}`;`
never a dash. The DCN exporter (`frontend/src/model/dcn/dcnToEsm.ts`) inlines `self.in(V::D)` tests
(`:282`, `:521`) rather than naming one DEFINE per classification; the name it uses was not traced
in this discovery. The column can keep the expression wording.

## Dependencies and risks

- F3 needs `simBoardFace.ts`; F1 needs `boardCodec.ts` only if the marker must be stored.
- Neither change touches `src/model/simulation/dcn/` or the JjEL parser.
- Changing `readExpr` changes every expression LED, 7-segment and text display on a DCN run: they
  gain instance names and `.in(V::D)`. On a Petri run nothing changes (`dcnRunOf` is undefined).

## Open questions

1. Extend DOVE to `simBoardFace.ts` (`readExpr`, F3)? Without it the LED cannot light.
2. Marker: extend DOVE to `boardCodec.ts` for an optional `source: 'class'` (additive), or recognize
   the `<o>.in(<V>::<D>)` text shape in the editor and store no marker?
