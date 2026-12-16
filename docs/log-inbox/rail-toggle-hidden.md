## 2026-12-16 — fix(shell): rail collapse toggle hidden under the tree pane
**Prompt**: The button that closes the right sidebar is no longer visible, although it is present in the DOM; fix it.
**Files touched**: `frontend/src/components/editors/properties-with-tree-view.scss`, this entry
**Outcome**: ✅ completed
**Corregge**: 2026-11-20 22:50 (right rail toggle moved onto the rail)
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato (metamodel tab, Basic: toggle visible, collapse and reopen by click)
**Notes**: `.tree-view-panel-body` has z-index 100, effective because it is a flex item, so its stacking context (with the sticky Filter row inside) covered the toggle at 6. Toggle raised to 101. Before: elementFromPoint at its centre gave `.tree-search`; after, the chevron. Same cause leaves `.tree-view-panel-fade` (z-index 2) under the body: not touched.
**Prompt document name**: —
