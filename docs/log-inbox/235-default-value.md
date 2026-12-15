# log-inbox — lane «235-default-value»

Entries written by the 235-default-value lane while sessions share this tree (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---

## 2026-12-15 — feat(#235): type-aware default value control
**Prompt**: Change the default value form: select for enum attributes, number input for numeric types, toggle for booleans, text for the other types.
**Files touched**: `frontend/src/components/editors/Info.tsx`, `frontend/src/model/defaultValueSeed.ts`, `frontend/src/model/__tests__/defaultValueSeed.test.ts`, this inbox
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato (Library clone: enum select to DIGITAL, boolean toggle not set/true/false, EDouble 9.99 with step any, EInt 7 with step 1 and clear to empty; addObject seeds false, 9.99, DIGITAL)
**Notes**: New pure defaultValueKind(typeName, isEnum) drives both the form control and convertDefaultLiteral, so they cannot drift. Every control still stores the literal as a string. Numbers use the joiner Input type=number (ui/NumberInput is integer-only and cannot be cleared). Enum select has a (none) entry to clear. Typecheck 0, build ok, seed tests 12/12.
**Prompt document name**: —

## 2026-12-15 — feat(#235): attribute default values in the metamodel editor
**Prompt**: Retrieve issue #235 and fix it, plan before editing: a default value per attribute in the M2 editor; when its option is on, new instances start with it, otherwise the slot stays empty; `name` cannot have one. User chose a per-attribute toggle and to cover the canvas drop path too.
**Files touched**: `frontend/src/model/defaultValueSeed.ts` (new, pure), `frontend/src/model/__tests__/defaultValueSeed.test.ts` (new), `frontend/src/model/logicWrapper/LModelElement.tsx`, `frontend/src/components/editor-v2/sync/canvasToJjom.ts`, `frontend/src/components/editors/Info.tsx`, this inbox
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: produced
**Smoke visivo**: passato (Library clone: inspector section, addObject issue=42, canvas drop city=Trento with drop coords kept, toggle off leaves slot empty, name shows the not-allowed hint)
**Notes**: Optional DAttribute.useDefaultValue (absent=false, no VersionFixer); value is the existing defaultValueLiteral. Seeded in addObject's deferred TRANSACTION and, after both creators, in syncCreateObject (value writes only, rule 12). Bench: dropping each of the 3 guards fails its test. Typecheck 0, build ok, vitest 17283 pass; 6 files red = 3 known window + 3 Playwright Chromium missing. Flag not exported to Ecore. 6 files over threshold, approved by user.
**Prompt document name**: —
