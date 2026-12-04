# log-inbox — lane «metamodel-layout-key»

Entries written by the metamodel-layout-key lane while sessions share this tree (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---

## 2026-12-01 — fix(editor-v2): metamodel layout no longer follows a model tab's viewpoint
**Prompt**: Explain why changing the viewpoint in the model editor breaks node layout in metamodel canvases, then fix it here.
**Files touched**: `frontend/src/components/abstract/tabs/EditorSwitch.tsx`, `frontend/src/components/abstract/tabs/__tests__/editorSwitchSecondTab.test.ts`, `frontend/src/components/abstract/tabs/MetamodelTab.tsx`, `frontend/src/components/editor-v2/EditorV2.tsx` (8b04481af, on staging); this inbox (docs commit)
**Outcome**: ✅ completed
**Corregge**: 2026-11-19 21:25 (R-MT-31: metamodel tab viewpoint, root pass-through)
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: produced
**Smoke visivo**: passato (Library clone, root on the exclusive Library viewpoint; positions read from DOM and store)
**Notes**: metamodelTabViewpoint passed the root viewpoint to metamodel tabs; an exclusive one became the M2 layout key. The lazy drag-end write passed no key and used the root too. Probe: M2 drag lands under __abstract__; M2 nodes unchanged across model vp, abstract, vp; model drag still under its vp. Out of scope: EditorV2.tsx was not in the proposed fix. Tests: 6 files red, 3 known window + 3 need Chromium.
**Prompt document name**: —

**Ticket** (R-MT-31 in `docs/decisions.md` still says the root passes through to a metamodel tab, layout key included; it needs an amendment in a docs lane. M2 vertices dragged before this fix may hold a stray `layoutByViewpoint[<viewpoint>]` record: never read now, left in place.)
