## 2026-12-15 — fix(#243): identity slot seeded with the instance name at creation
**Prompt**: Retrieve issue #243, analyze and fix: an M1 instance created with the default name (canvas) or without an explicit `name` (JjScript) shows the name on the canvas only; sidebar and data manager show the `name` attribute empty.
**Files touched**: `frontend/src/model/logicWrapper/LModelElement.tsx`, this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato (Library template, DObject.new from the console: see Notes)
**Notes**: Cause: `LObject._forceConformity` minted the `name : EString` slot empty; only `set_name` ever filled it, and the readers that skip the initialName fallback saw `[]`. Now the identity slot is born `[data.name]`, isMirage false. Measured: Member auto -> `["Member_0"]`, Writer 'Alice' -> `["Alice"]`, Book (no name attr) unchanged; rename and slot edit still sync both ways. Typecheck 0, build ok, vitest 17284 pass (on staging f56bea988); 6 files red are the 3 known window imports + 3 needing Chromium.
**Prompt document name**: —
