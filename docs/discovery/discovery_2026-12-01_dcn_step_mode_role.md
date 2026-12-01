# Discovery: the DCN step mode declared by the model, the `simDcnStep` role (C7, R-DCN-63)

- Prompt-ID: P-2026-12-01-0700 (`docs/prompts/` file of that ID), chat C-2026-11-30-2155
- Session: id not exposed to the agent
- Tree: `~/jjodel-w-dcnstepmodel`, branch `dcn-step-model`, HEAD `7bccaf220`
- Executor: Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Whoever uses it rereads the files.

## 0. Goal and hypotheses under test

Goal: confirm that option S1 of `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §3 fits the code: a dcn
role names an attribute of the root metaclass, the simulator reads it on the M1 root object, absent means Interleave.

- H1. `overlapping` and `complete` are dcn roles of kind `attribute`, read through `DcnStc` by `readDcnStep`. **Holds.**
- H2. A new dcn role reaches `DcnStc` through the catalog with no code beyond the row and the interface field. **Holds.**
- H3. The roles dialog lets a dcn attribute role bind an attribute of any metaclass, the root one included. **Holds.**
- H4. The DCN read view knows the M1 root object. **Falsified, without blocking**: it knows the objects and their
  metaclasses, not their container; the root is found in the bridge (see F4).
- H5. The bridge calls `dcnNucleus` without a policy. **Holds.**

## 1. Findings

F1 [read] The two flags are role ids of the dcn group, `attribute` kind, depending on `viewpoints`:
`frontend/src/model/simulation/roleCatalog.ts:251-258`
`overlapping: { group: 'dcn', key: 'simOverlapping', kind: 'attribute', dependsOn: ['viewpoints'], ...}`.
`DcnStc` carries them as optional strings, `frontend/src/model/simulation/dcn/dcnRoles.ts:35-36`
`readonly overlapping?: string; readonly complete?: string;`. They are read once per run,
`frontend/src/model/simulation/dcn/dcnStep.ts:130-134` (`flag(view, vp, feature, fallback)`: `v === true || v === 'true'`)
and `:143` `const f = { overlapping: flag(view, vp, stc.overlapping, false), complete: flag(view, vp, stc.complete, true) };`.

F2 [read] `dcnStcFromRoles` walks `ROLE_CATALOG` for `d.group === 'dcn'` and copies every non-empty string key into
`out[d.id]` (`dcnRoles.ts:49-67`); no per-role code. `simProfiles.ts:181`
`const DCN_ROLES: RoleId[] = ROLE_IDS.filter(r => roleDescriptor(r).group === 'dcn');` puts every dcn role in edit in
«Dynamic classification», and `simProfiles.ts:154` gives it `DCN_OFF` under the other shapes. The codec fills a role a
stored profile lacks from `LATE_ROLES`, `profileCodec.ts:58-63`; the first row covers a new dcn role under a non-dcn
shape, none covers it under the dcn shape: a stored dcn user profile needs one more row (codec line of the prompt).

F3 [read] The binding checker judges the owner of a feature only for the roles of `OWNER`,
`frontend/src/model/simulation/bindingCompat.ts:101-108`, which lists no dcn role. So any attribute of the metamodel is
a candidate of a dcn attribute role, an attribute of `Package` included: no contradiction with S1.

F4 [read] The DCN view is `dcnReadView`, `frontend/src/components/editor-v2/problems/dcnToProblems.ts:81-96`:
`objects`, `metaclassOf`, `referenceTargets`, `attributeValue`, `ownerOf`, `conformsTo`, `nameOf`; no container, no
root. Its objects come from `collectModelObjectIds`, `frontend/src/components/editor-v2/sim/simBridge.ts:156-170`,
which walks `father` up to the `DModel` and keeps lookup order, not tree order. So the root is found where `lookup` is
at hand: the bridge (`startDcnRun`, `simBridge.ts:855-873`), as the objects whose `father` is the model. Among them the
one whose metaclass conforms to the owner of the bound attribute (`view.ownerOf`, `view.conformsTo`) is the root of the
root metaclass. Plan: `readDcnStep` takes the roots as an optional argument, so its callers that pass none (tests,
`dcnCanvasState.test.ts`, probes) read over all objects, filtered by the same conformance.

F5 [read] The call path: `startDcnRun` (`simBridge.ts:855`) -> `dcnInputOf` (`dcnToProblems.ts:123-144`, STC, binding,
view) -> `compileDcn` -> `readDcnModel` -> `readDcnStep(input, model)` (`simBridge.ts:872`) ->
`dcnNucleus(stepModel, snapshot)` (`simBridge.ts:873`), whose third parameter defaults
`policy: DcnPolicy = 'interleave'` (`dcnStep.ts:248`). Sync is `candidates` answering `DCN_SYNC_SELECTOR` alone
(`dcnStep.ts:85`, `:120`).

F6 [read] The panel prints no policy: `grep -n -i "policy\|interleave\|sync" dcnPanelText.ts` gives only the Sync
selector label (`dcnPanelText.ts:120` `if (transitionId === DCN_SYNC_SELECTOR) return 'sync';`). The run policy is the
`Choices` row of `SimulationPanel.tsx:1157`. The one-line mode goes there, as the read-only row of `565a1523c` did.

F7 [measured] Collision: `command grep -rnw 'simDcnStep\|stepMode\|dcnStepMode' src scripts` (from `frontend/`) finds
only `p.stepMode` of `model/objectLayer/` (`olPrint.ts:106`, `olToSmv.ts:249`, `:346`, `fromCompiledNet.ts:428`), out
of scope; no `simDcnStep`. Positive control: the same grep without `-w` over `StepMode` returns the `DcnStepModel`
hits of `simDcnRuns.ts:13` and `dcnPanelText.ts:24`. Role id chosen: `dcnStep`, key `simDcnStep`.

F8 [read] Tests that pin the catalog will move with a new dcn row, by count, not by behaviour:
`roleCatalog.test.ts:209-237` (the dcn ids, `ROLE_IDS.slice(32)`, the key/kind table), `:23-30` (`NEW_KEYS`, the keys no
code quotes), `simRolesDraft.test.ts:118` («4 Required and 16 Optional»). They bind no step role; their update is a
count, and the prompt's «existing DCN tests stay green unchanged» holds for the run tests (`dcnStep`, `simBridge`).

## 2. Reuse from `565a1523c` (branch `dcn-step-mode`, R-DCN-33)

Kept: the bridge passing the mode to `dcnNucleus` (one line at `simBridge.ts:873`); the read-only M1 `Step mode` row
under Choices (`SimulationPanel.tsx`) and its `.sim-panel__step-mode-value` rule (`simulation-panel.scss`); the four
bridge tests (Sync tick has one candidate, Interleave two, a Sync Tick fires both monitors on σ, the run signature
folds the change) and the mutation-bench naming. Dropped: `DCN_STEP_MODE_KEY`, `dcnStepModeOf`, `encodeDcnStepMode`,
the M2 select, the `dcnNucleus` policy without default, the edit of `dcnCanvasState.test.ts`.

## 3. Risks

- R1. Nested packages: several objects conform to the root metaclass; the bridge's roots (father = model) keep the read
  on the outer one. Without roots (callers other than the bridge) the first in model order is read.
- R2. Run signature: the mode lives in an M1 slot, which the signature folds (R-SIM-34, `dcnToProblems.ts:146-150`), so
  a change of the slot interrupts the run; the role key is a `sim*` key. To verify by test.
- R3. `SimulationPanel.tsx` and `simulation-panel.scss` are not in the REFERENCES list; step 4 of the prompt names the
  place where the run policy is shown, which is that file. Reported as scope expansion.
- R4. R-DCN-52: `dcn_to_esm` stays Interleave-only; a model bound to Sync runs Sync in the simulator and not in the ESM
  route. Not in scope; recorded.

## 4. Files read

- `frontend/src/model/simulation/dcn/dcnStep.ts` (1-270)
- `frontend/src/model/simulation/dcn/dcnRoles.ts` (1-70)
- `frontend/src/model/simulation/roleCatalog.ts` (1-130, 200-320)
- `frontend/src/model/simulation/profileCodec.ts` (1-65)
- `frontend/src/model/simulation/simProfiles.ts` (125-205)
- `frontend/src/model/simulation/bindingCompat.ts` (1-120)
- `frontend/src/model/ontological/bindingReader.ts` (48-59)
- `frontend/src/model/simulation/objectSlots.ts` (20-37)
- `frontend/src/components/editor-v2/problems/dcnToProblems.ts` (81-144)
- `frontend/src/components/editor-v2/sim/simBridge.ts` (156-170, 820-900)
- `frontend/src/components/editor-v2/sim/__tests__/simBridge.test.ts` (69-94, 3165-3280)
- `frontend/src/model/simulation/__tests__/roleCatalog.test.ts` (15-58, 137-149, 201-240)
- `frontend/scripts/probe/dcn-drone-fixture.ts` (96-166, 330-345, 566-600, 1060-1085)
- `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §3; `git show 565a1523c`

## 5. Questions

None blocking. Phase 2 proceeds on the ratified option (R-DCN-63).
