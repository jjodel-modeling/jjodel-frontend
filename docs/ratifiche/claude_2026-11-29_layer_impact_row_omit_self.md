# Layer Impact Report, before the diff: `omitSelf` on the value piece of an IR row (P-2026-11-29-0850)

Written by lane P-2026-11-29-0850 (chat C-2026-11-27-2037, session e7800ceb-a11a-4758-8796-2df251327cc9) on
2026-11-29, on branch `inv-self` at `8a8dbf130`, before any code. The lane touches
`frontend/src/components/editor-v2/viewpoint/ir/`, which CLAUDE.md §3.1 lists in the critical zone; Alfonso gave the
go-ahead at 08:54 (option A of `docs/discovery/discovery_2026-11-29_dcn_inv_without_self.md`, the flag named
`omitSelf`, optional, on the value piece of an IR row, used for now only on the `inv:` rows of the DCN class diagram).

Files planned under `viewpoint/ir/`: `irTypes.ts` (one optional key on `FieldSegment` `value`), a new pure module
`omitSelf.ts` (the text rule and the shown/edit pair of a value piece), `IRNodeContent.tsx` (the value case reads the
pair: the shown text from it, the inline edit seeded from the stored text as today), `irValidate.ts` (refuses a
non-boolean), a new `__tests__/irOmitSelf.test.ts`. Outside it: the two DCN fixtures and their two probes under
`frontend/scripts/probe/`. No §3.1 sync file, no D-layer write path, no `VersionFixer`, no `EditorV2.tsx`, no authoring
form (the segment editor keeps unknown keys of a value piece, `applyValueEditable` spreads the segment).

```
LAYER IMPACT REPORT

Layers touched:
  [ ] D-layer (Redux raw data)
  [ ] L-layer (computed proxies)
  [ ] JjOM (model entities)
  [x] Canvas v2-flow (ReactFlow nodes/edges)
  [ ] Canvas classic
  [ ] Sync layer (useJjomSync hooks)
  [ ] Persistence (VersionFixer / jsxString)

Canvas v2-flow:
  - What changes: a field-compartment row whose value piece declares `omitSelf: true` paints the slot text with every
    `self.` that is followed by an identifier character removed, outside '...' and "..." string literals
    (`self.battery == 0` -> `battery == 0`). The text of the span only: its class, its double click and the
    reference-select branch stay as they are.
  - What does NOT change: the stored value; the inline edit, which opens on the stored text (`self.` kept) and writes
    what the user typed through syncUpdateFeatureValue as today; a value piece without the key, which renders the
    bytes it rendered (markup digests measured on the tip before the edit); `renderRowValue` (the R-STR-6 ladder),
    which still wins over the text when it paints; forms (R-FRM-1), which do not read row segments; labels, edge
    labels and row views (`TextSource`, not `FieldSegment`).
  - Cross-layer interaction: none new. The value is the same `row.value` read through the ReadCtx; the rule is a pure
    string function with no store, no JjEL parse and no subscription.
  - Side-effect safety vs other layers: no sync file (useJjomSync.ts, syncState.ts, canvasToJjom.ts), no DVertex.new
    or DVoidEdge.new2/new3, no TRANSACTION, no VersionFixer. The edit path writes only on commit, the stored text it
    was seeded from when unchanged; the simulator, W1..W6 and the exports read the stored text, which keeps `self.`.

Persistence:
  - The key is additive and optional on the persisted IR (`viewsIR`): no irVersion bump, no migration. A viewpoint
    saved with it and opened on a tip without it paints `self.` again (the unknown key is ignored by the render).

Render paths:
  - Changes: the `inv:` rows of the DCN class diagram in the two fixtures (`dcn-drone-fixture.ts`,
    `dcn-crossing-fixture.ts`), the only views that set the key.
  - Unchanged: every other row of every viewpoint; the default view; UML and BPMN exports.

Smoke-test scenarios potentially affected:
  - DCN class diagram, drone: `Empty` reads `inv: battery == 0`, no `inv:` row contains `self.`; a double click opens
    the input on `self.battery == 0`, Enter leaves the stored text as it was.
  - DCN class diagram, crossing: `Red` reads `inv: color == 'R'`, no `inv:` row contains `self.`.
  - The other checks of dcn-class-viewpoint-probe (14) and dcn-crossing-probe (30 of 31, the known replay failure).
  - A row without the key: markup digests unchanged (unit test).
```

Known limits: the rule is textual, not a JjEL rewrite (a `self.` inside a string literal stays, an escaped quote inside
a literal is honoured; `self` with no dot, `myself.x` and `self .x` stay); the key has no authoring surface.
