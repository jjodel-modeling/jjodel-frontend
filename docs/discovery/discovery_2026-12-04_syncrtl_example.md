# Discovery 2026-12-04: the gallery example «SyncRTL to SystemVerilog» (lane L1)

Prompt: P-2026-12-04-1905. Parent discovery: `discovery_2026-12-04_syncrtl_in_jjodel.md` §5 and §8 (lane L1).
Read-only phase, short by request: the gallery and example conventions, and where the build hooks in.

## 1. Conventions read

- **Two steps per example.** An example of the gallery is first a project file written by a build script through
  the app's own importers and export (`frontend/scripts/examples/build-codegen-examples.ts`: a fresh browser
  context, imports, `state` setter, File, «Download Project», saved under `frontend/public/examples/<x>/`), then
  `frontend/scripts/library/build-gallery.ts` stores that file with its own ids (`STORE`, line 355: the import a
  user runs renews every id), adds the hand-written viewpoint (`VIEWPOINTS`, `BUILD_VIEWPOINT`), opens each model,
  places vertices (`PLACES`) and downloads `frontend/public/library/gallery/<id>/<n>.jjodel`. The preview is
  `scripts/library/snap-gallery.ts`.
- **Catalog row.** `docs/library/catalog.json`, kind `galleryProject`, tier `example` (R-HWF-3), `version`,
  `versions[].sha256`, `level`, `concepts` from the closed vocabulary of `src/library/__tests__/gallery.test.ts`,
  `preview` `<id>/<n>.preview.png`, `source[0]` the built file. The public copy is `copy-catalog.mjs`.
- **Tests that pin the gallery.** `src/library/__tests__/gallery.test.ts` holds hardcoded tables (`EXPECTED`,
  `TIERS`, `CARDS`, `VIEWPOINTS`) and a describe «against its codegen example» that reads
  `public/examples/codegen/<id>.jjodel` and the default generator's `genTemplates`. A new row makes it red unless the
  tables gain the row and that describe is limited to the examples whose `source[0]` is under `examples/codegen/`:
  a forced edit of a test file outside the scope listed, reported as a scope expansion.

## 2. Where SyncRTL hooks in

- **Metamodel and models**: the project page's `.ecore` and `.xmi` inputs, as `build-gallery.ts` does for the
  templates (the q1 probe of the parent discovery: `arb3` 108 objects, `battery-alu` 119, both byte-identical on the
  four files through the node path).
- **Generator**: not `genTemplates` but `genGenerators` (R-GEN-31): `decodeGeneratorFile`, `planImport`,
  `applyImportPlan` (`src/codegen/ui/generatorTransfer.ts`), the Generators panel's import, page side.
- **Expressions as text** (R-EXP): `importExprBinding(mmId, doc)` (`src/utils/deriveViewpoint.ts:110`) writes a
  by-name binding on the metamodel; a viewpoint whose `_state.exprFold` is true hides the bound subexpressions, and a
  label `{from: 'expression', slot}` prints them (`irTypes.ts:102`, `exprFoldViews.ts`). The shipped Brief binding
  names classes SyncRTL lacks, so the example carries its own `syncrtl.binding.json`. `build-gallery.ts` gains an
  optional `state` on a viewpoint, passed to `DViewPoint.newVP`'s callback, to set `exprFold`.
- **Oracle in node**: the joiner does not load in node, so the record the templates read is built from the file's
  D-layer as `buildEvalContext` shapes it (class shells with `superTypes` and `instances`, enum literals as names),
  after the q1 probe's `recordFromLookup`; generators from `readGenerators(lookup, mmId)`.

## 3. Risk

Size (R-HWF-4, 300 KB): the parent estimate was 0.7 to 1 MB for three models; two models (227 objects) are
measured in the closing report. No product code change is planned.
