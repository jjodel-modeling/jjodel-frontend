# Layer Impact Report, before the diff: the inline editor of an `omitSelf` row opens without `self.` (P-2026-11-30-1350)

Written by lane P-2026-11-30-1350 (chat C-2026-11-27-2037, session 74ccf44e-d3f4-4d41-a281-6df5a4867d52) on
2026-11-30, on branch `dcn-inv-edit` at `c96fabbf0`, before any code. The lane touches
`frontend/src/components/editor-v2/viewpoint/ir/`, which CLAUDE.md §3.1 lists in the critical zone; Alfonso gave the
go-ahead on 2026-11-30 at 13:24 («procedi con A»). It continues `inv-self` (`b4918115c`, report
`claude_2026-11-29_layer_impact_row_omit_self.md`) under R-DCN-54 (`722113ef6`).

## Files

Code, under `viewpoint/ir/` (critical zone):
- `omitSelf.ts`: a new pure check, `omitSelfKeepsMeaning(stored)`, next to `omitSelfText`; `valuePieceText` seeds the
  edit with the shown text when the piece declares `omitSelf` and the check holds, with the stored text otherwise; a
  new pure `rowEditCommitText(stored, seed, typed)`, what a row edit commits.
- `IRNodeContent.tsx`: the row edit remembers the text it opened on (`editingRow.seed`, local state); `commitRowEdit`
  writes `rowEditCommitText(...)` through the same `syncUpdateFeatureValue` call. Escape: measured first; changed only
  if it is found to write.
- `irTypes.ts`: the doc comment of `omitSelf` on `FieldSegment` (comment only; the type does not change).
- `__tests__/irOmitSelf.test.ts`: the one assertion that pins `valuePieceText().edit` to the stored text.
- new `__tests__/omitSelfMeaning.test.ts` (the check, mutation bench) and `__tests__/irOmitSelfEdit.test.ts`
  (IRNodeContent driven in Chromium: double click, save, Escape).

Outside it: `frontend/scripts/probe/dcn-drone-fixture.ts` and `dcn-crossing-fixture.ts` (`omitSelf: true` on the φ
value piece), `dcn-class-viewpoint-probe.ts` and `dcn-crossing-probe.ts` (K-12, K-13).

Not touched: `canvasToJjom.ts` (prompt), every other §3.1 file, `irValidate.ts` (the key and its validation do not
change), `VersionFixer`, the JjEL parser and transform modules (imported, not edited), `dcnBareNames.ts` (imported).

## Who reads what

- `omitSelf` (key): `irTypes.ts` (type), `irValidate.ts` (boolean or absent), `IRNodeContent.tsx` (two sites: the
  shown text, and the R-STR-6 ladder skipped), the two fixtures (the `inv:` piece), the two probes, the test bench.
  Measured with `grep -rn -c omitSelf src scripts` (positive control: the counts above, 9 files).
- `valuePieceText`: `IRNodeContent.tsx:935` only, plus `irOmitSelf.test.ts`. `.shown` paints, `.edit` seeds the input
  at `:997`. No other reader; `omitSelfText` has none outside `omitSelf.ts` and the test.
- The new names `omitSelfKeepsMeaning` and `rowEditCommitText` are free (grep over `src`, `scripts`, `docs`: none).

## The check

`omitSelfKeepsMeaning(stored)`: true when `omitSelfText(stored) === stored`; otherwise both texts must parse with
`parseExpressionStrict` (the parse of the DCN funnels, `dcnHandles.ts:150`), and the two trees, each qualified by
`qualifyBareNames` (R-DCN-54's own walker, with its binder tracking) in the scope `features` = the names whose `self.`
was dropped, `bound` = none, `builtins` = `DCN_BUILTINS`, must be equal up to source locations. Through the walker this
refuses: a dropped name bound by an enclosing lambda, `forall` or `exists` (the bare name stays the variable); a
reserved root or read-only attribute (`event`, `model`, `marked`, ...); a builtin; a name under a binder that rebinds
`self`; a dropped name that is a keyword (`self.in(x)` gives `in(x)`, which does not parse); and any other place where
the stripped text means another tree. A `self.` inside a string literal is never dropped (`omitSelfText`). No class
scope: a dropped name is taken as a feature, since `self.<name>` names one.

## Save and Escape

The editor writes what the user typed: no `self.` is put back (R-DCN-54 decision 4). One case is kept as today: an
input committed with the text it opened on (Enter or blur with no edit) writes the stored text, so a double click
followed by a click elsewhere changes no byte and does not mark the project modified (the dirty rule of
`commitRowEdit`, `IRNodeContent.tsx:432-438`); otherwise opening the row would rewrite `self.battery == 0` as
`battery == 0`, a canonicalization on commit that R-DCN-54 rules out. Escape writes nothing.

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
  - What changes: the text the inline input of a field-compartment row opens on, when its value piece declares
    `omitSelf: true` and the check holds: the shown text (`battery == 0`), not the stored one. What a commit writes:
    the typed text, or the stored text when the input was left as it opened.
  - What does NOT change: the painted text (P-2026-11-29-0850); every piece without the key (seed, commit, markup);
    the stored value until the user types; the write call (`syncUpdateFeatureValue(vertexId, name, value)`, the same
    TRANSACTION in canvasToJjom.ts); the dirty rule (a real change only); the reference select, the ghost slot, the
    label edit, forms (R-FRM-1) and row views, which do not read value pieces.
  - Cross-layer interaction: two JjEL parses and two qualify walks of the row text, in valuePieceText, which runs
    while rendering a row; only for a piece with the key whose text holds a `self.` (the inv and φ rows of the DCN
    class diagram), the cost measured in the test bench and reported. No store read, no subscription.
  - Side-effect safety vs other layers: no sync file, no DVertex.new or DVoidEdge.new2/new3, no TRANSACTION of its
    own, no VersionFixer, no jsxString. The text a user types without `self.` reaches the model as typed, which
    R-DCN-54 already qualifies at every parse (simulator, W1, exports).

Persistence:
  - None. A row edited without `self.` stores the bare text, valid since 722113ef6; on a tip before it, that text
    reads the M1 element of that name (the ticket of P-2026-11-29-1400).

Render paths:
  - Changes: the `inv:` rows (already `omitSelf`) and the φ rows of the «DCN class diagram» in the two fixtures (new
    key on the φ piece). The ψ rows print through row-view templates (`P('$condition.value')`, a TextSource path, not
    a value piece): left as they are, they keep `self.`.
  - Unchanged: every other row of every viewpoint; the default view; UML and BPMN exports.

Smoke-test scenarios potentially affected:
  - Drone, class diagram: double click on Empty's `inv:` row opens `battery == 0`; Escape writes nothing; Enter with
    no edit leaves `self.battery == 0`; the φ row reads `φ: speed <= vmax`.
  - Drone and crossing, object export: an invariant edited in the input without `self.`, saved, reloaded: stored as
    typed, the run equal press by press to the `self.` form.
  - A row whose text the check refuses opens on the stored text.
  - dcn-class-viewpoint-probe and dcn-crossing-probe, every other check; drone fixture 40/0, crossing 34/0.
```

Known limits: an operation argument that shadows a slot is not seen (`bound` is empty; no `omitSelf` row shows a
`pre`); the check does not know the class, so `self.<name>` of a name that is no feature is stripped as if it were one
(both forms are then an error in Problems).
