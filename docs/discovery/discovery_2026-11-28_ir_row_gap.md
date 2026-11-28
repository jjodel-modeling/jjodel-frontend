# Discovery 2026-11-28 — IR: a row whose segments run together (`gap`)

- Prompt-ID: P-2026-11-28-1250 (`claude_2026-11-28_1250_prompt_ir_row_gap.md`, chat C-2026-11-27-2037, front dcn)
- Session: dc559ae4-b0a5-4a40-af9f-08fbf56bce28
- Tree: `~/jjodel-w-rowgap`, branch `row-gap`, HEAD `dc2718905` (trunk `93951f7fb` plus the prompt commit)
- Executor model: Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Whoever uses it downstream re-reads the files.

## 1. Hypotheses under test

1. H1 — the 4 px between the pieces of a row is a CSS flex `gap` on `.ir-row`, and nothing in the IR sets it. **Holds** (read, §3.1).
2. H2 — the ψ rows and the range rows of the drone are row views (children compartments), not slot rows. **Holds** (read, §3.2).
3. H3 — setting the gap to 0 is enough to read `[0..100]`. **Falsified** (read, §3.3): a flex item drops the leading and
   trailing spaces of its own text, so the literals `' : '`, `' ['`, `', '` lose their spaces too; the row must also keep
   the white space of its spans.
4. H4 — the `textContent` of those rows already equals the target strings today. **Holds** (read, §3.4): `textContent`
   joins the spans with no separator, and the probe of P-2026-11-28-0810 says as much (`dcn-class-viewpoint-probe.ts:372`).
   The acceptance therefore needs a measure that sees the rendering, not only `textContent`.
5. H5 — the name `gap` is free on the row format and on a row view. **Holds** (read, §3.5).

## 2. Files read (windows)

- `frontend/src/components/editor-v2/viewpoint/ir/irStyle.ts` lines 50-60, 296-320
- `frontend/src/components/editor-v2/viewpoint/ir/irTypes.ts` lines 125-140, 186-200, 866-900, 976-1005, 1122-1136
- `frontend/src/components/editor-v2/viewpoint/ir/irCompile.ts` lines 340-368, 612-630, 922-950
- `frontend/src/components/editor-v2/viewpoint/ir/irValidate.ts` lines 252-268, grep of the row branch (274-275)
- `frontend/src/components/editor-v2/viewpoint/ir/IRRow.tsx` whole (50 lines)
- `frontend/src/components/editor-v2/viewpoint/ir/IRNodeContent.tsx` lines 885-935, grep of the row sites (845-905)
- `frontend/src/components/editor-v2/viewpoint/ir/__tests__/irRowWrap.test.ts` whole (206 lines), the bench to mirror
- `frontend/scripts/probe/dcn-drone-fixture.ts` grep window 608-711
- `frontend/scripts/probe/dcn-class-viewpoint-probe.ts` lines 1-120, 244-429

## 3. Findings

### 3.1 The 4 px (read)

`irStyle.ts:55`: `.ir-node-content .ir-compartment .ir-row { font-size: inherit; line-height: 1.4; display: flex; gap: 4px; min-width: 0; }`
and `irStyle.ts:56`: `.ir-node-content .ir-compartment .ir-row > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`.
A row that wraps (R-GV-20) is drawn in inline flow instead, its gap a margin: `irStyle.ts:314`:
`.ir-node-content .ir-compartment .ir-row--wrap > span + span { margin-left: 4px; }`.

### 3.2 The rows (read)

`dcn-drone-fixture.ts:707`: the ψ compartment is `source: { from: 'children', filter: kind('TrajectoryPattern') }`;
`:708-711` the two row views, e.g. `template: [L('ψ: persistence('), P('$condition.value'), L(', '), P('$k.value'), L(')')]`.
`:672`: `const rangeHead = [P('$name.value'), L(' : '), P('$type.value.$name.value'), L(' ['), P('$rangeMin.value'), L('..'), P('$rangeMax.value'), L(']')];`,
used by the row views at `:694-700`. Both families render through `IRRow.tsx:42-45`, one `<span>` per template segment.
Slot rows (rowFormat segments of an attributes / references compartment) render at `IRNodeContent.tsx:901-930`.

### 3.3 The spaces of the literals (read, CSS)

Each span of a flex row is a flex item, so its text is laid out in a line box of its own, and `white-space: nowrap`
(`irStyle.ts:56`) removes the spaces at the start and the end of a line. `' : '` paints `:`, and the 4 px gaps stand
in for the spaces: the crop of P-2026-11-28-0810 reads `Integer [ 0 .. 100 ]`, the literal `' ['` drawn as `[` between
two gaps. With the gap at 0 and nothing else, the range row would paint `battery:Integer[0..100]`. The option must also
make the spans keep their spaces (`white-space: pre`, which keeps `nowrap`'s single line).

### 3.4 What `textContent` says (read)

`dcn-class-viewpoint-probe.ts:371-372`: `meas('psi rows (textContent, spans joined with no separator; the 4 px between spans is not in the text)', psi);`.
So the acceptance strings hold for `textContent` before the change; the probe must assert, on top of `textContent`,
what paints: the spans' `innerText` (which applies the white-space processing) joined, and no horizontal space between
consecutive spans (the computed `column-gap`, and the boxes).

### 3.5 The name (read; search with positive control)

`command grep -rnw 'gap' --include='*.ts' --include='*.tsx' ir authoring` under `viewpoint/` (tests excluded), exit 0:
the only hits are `useChipOverflow.ts:42-78` (a local variable reading the form grid's computed gap) and
`formAutoLayout.ts:356` (`'--ir-form-row-gap': \`${d.rowGap}px\``, the form layout's vertical gap). No `gap` key in
`irTypes.ts`, `irCompile.ts`, `irValidate.ts`. The same search found `useChipOverflow.ts`, so it reached the directory.
`rowGap` already names the form grid's vertical gap, so the compiled field gets another name (`segmentGap`).

## 4. Design proposed for Phase 2

- `irTypes.ts`: `rowFormat.gap?: number` (FieldCompartmentSpec) and `RowViewIR.gap?: number`, px, additive, no
  irVersion bump, no migration. Absent = 4 px, the bytes of today.
- `irCompile.ts`: `CompiledView.segmentGap` and `CompiledRowView.segmentGap`, kept when a finite number >= 0, dropped
  otherwise (permissive as `wrap`); an exported reader `segmentGap(...)`.
- `irValidate.ts`: refuses a `gap` that is not a finite number >= 0, on both surfaces.
- Render: the row view's own gap wins over the host compartment's (as `wrap`, R-GV-20). A row with a gap carries the
  class `ir-row--gap` and an inline `gap: <n>px`; a new CSS text node after `ROW_WRAP_CSS` sets `white-space: pre` on
  its spans, scoped `:not(.ir-row--wrap)`. `IRRow.tsx` takes the host's gap as a prop, as it takes `wrapMaxWidth`.
- Out of this lane (open): a row that both wraps and declares a gap keeps the 4 px margin of `irStyle.ts:314`; the
  inline-flow margin is per span and wants its own rule. No authoring surface.
- Fixture: `gap: 0` on the two ψ row views and the range row views, the literals written with their spaces.

## 5. Layer Impact Report (CLAUDE.md §3.2)

```
LAYER IMPACT REPORT

Layers touched:
  [ ] D-layer (Redux raw data)
  [ ] L-layer (computed proxies)
  [ ] JjOM (model entities)
  [x] Canvas v2-flow (ReactFlow nodes/edges) — IR node content only
  [ ] Canvas classic
  [ ] Sync layer (useJjomSync hooks)
  [x] Persistence (VersionFixer / jsxString) — only in that the IR view JSON may carry one more optional key

Canvas v2-flow (viewpoint/ir/):
  - What changes: a row whose view declares `gap` renders with an inline flex gap and spans that keep their spaces.
  - What does NOT change: every row without the key (class, style and markup byte-identical; digests pinned in the
    tests); node measure (useContentSize, irContainerContent) untouched, it reads the new widths; edges, handles, sync.
  - Cross-layer interaction: none; the compiled view is read by IRNodeContent / IRRow only.
  - Side-effect safety: a node carrying such rows gets narrower, its size measured as today.
Persistence:
  - What changes: a persisted IR view may hold `gap`; an older build ignores the unknown key (renders 4 px).
  - What does NOT change: no VersionFixer step, no jsxString, no DV.tsx / defaultViewTemplate.ts (Rule 14 not triggered).

Smoke-test scenarios potentially affected:
  - DCN class viewpoint: the four target rows (probe K-10), the coherence nodes narrower.
  - UML class / object fixture and BPMN lanes (12/12): no row changes (render fingerprints before / after).
  - open an existing project -> views render; save -> reopen (probe R-1).
```

## 6. Questions

1. Q1 — the name `gap` on the row format and the row view, and 4 px when absent: confirm (decision row provisional, R-GV-23; R-GV-21 is taken on another branch, `c7401612c`).
2. Q2 — a wrapping row with a gap: leave at 4 px for now (proposed), or a later lane.

## Addendum 2026-11-28 — Phase 2, measured

Engine `d4a603cf4`, fixture and probe `08188dc54`. Render fingerprints (`.ir-row` per node: textContent, the spans'
innerText joined with `|`, computed `column-gap`, width; node sizes), taken with a gitignored probe on the export as
opened, light theme, before on `f9f96b135` and after on `08188dc54`:

| export | rows | before rows# | after rows# |
|---|---|---|---|
| dcn-drone.jjodel (regenerated) | 45 | `462091894a306a30` | `0ac9afe394604b18` |
| dcn-drone-objects.jjodel (regenerated) | 21 | `0fa84632a436a6e2` | `0fa84632a436a6e2` |
| uml-class-object.jjodel | 13 | `5ae727f223a7fd63` | `5ae727f223a7fd63` |
| gv-bpmn.jjodel (bpmn-lanes-fixture GV_SAVE) | 0 | `d454582c20b71799` | `d454582c20b71799` |
| gv-hull.jjodel (idem) | 0 | `7a10ef02a008bf16` | `7a10ef02a008bf16` |

The BPMN scenes draw no `.ir-row`; there the fingerprint is the node sizes. The drone class level differs in five rows
and two node widths, nothing else:

- `lowBatteryPersistence`: `ψ: persistence(|self.battery < 20|,|10|)` 4px, 297 px -> `ψ: persistence(|self.battery < 20|, |10|)` 0px, 289 px; node 317 -> 309 px wide.
- `lowBatteryResponse`: `ψ: response(|self.battery < 20|,|self.speed == 0|,|15|)` 4px, 406 px -> `ψ: response(|self.battery < 20|, |self.speed == 0|, |15|)` 0px, 398 px; node 426 -> 418 px.
- `Charging`: `+|chargeRate|:|Integer|[|0|..|10|]|=|1` -> `+ |chargeRate| : |Integer| [|0|..|10|]| = |1`, 0px.
- `Drone`: `+|battery|:|Integer|[|0|..|100|]` -> `+ |battery| : |Integer| [|0|..|100|]`, 0px.
- `HumiditySensor`: `+|relative|:|Integer|[|0|..|100|]` -> `+ |relative| : |Integer| [|0|..|100|]`, 0px (a range row too, the same row view).

The before column confirms H3 as measured: the spans' innerText had dropped the literals' spaces (`+|battery|:`).
