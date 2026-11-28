# Discovery: DCN viewpoints outside their static class, the `hollowTriangleBar` end (Phase 1)

- Prompt-ID: P-2026-11-28-0810, `docs/prompts/claude_2026-11-28_0810_prompt_dcn_viewpoints_outside.md`
- Session: 7e59af54-1def-4b93-93d3-c6db9f97b538
- Tree: `~/jjodel-w-dcnviews`, branch `dcn-views`, HEAD `29390dd68`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Every claim is **read** (no run in
  this phase) on HEAD `29390dd68`, unless marked otherwise.

## 1. Objective

Find, before code, (a) where a new end glyph `hollowTriangleBar` goes and what it touches; (b) how the IR draws the
edge from a viewpoint to the static class that owns it; (c) what the two small marks of the crops (range row without
`+`, ψ rows with spaces) need.

## 2. Hypotheses under test

1. **H1** — the new end can be drawn from the glyph table of `edgeEndGlyphs.ts` alone, with no change to
   `UnifiedEdge.tsx`. **Holds** (§3.1).
2. **H2** — the viewpoint edge is the composition edge `StaticClass.viewpoints` decorated by a reference-as-edge view,
   not the `container` endpoint and not a channel edge. **Holds on read**, to be measured in Phase 2 (§3.2).
3. **H3** — both small marks are fixture fixes. **Partly**: the `+` is; the ψ spacing is not (§3.3).

## 3. Findings

### 3.1 The glyph (H1)

- Absence: `grep -rn "hollowTriangleBar" src scripts` from `frontend/` returned nothing; the positive control through
  the same command, `hollowTriangle`, returned 8 files.
- The glyph table draws any end it holds, through one generic path. `UnifiedEdge.tsx:187-188`:
  `const irSourceGlyph = isIREdge ? endGlyphOf(irSourceTermination) : null;` and `UnifiedEdge.tsx:1021`:
  `const markerEnd = isIREdge ? (irTargetGlyph ? \`url(#${markerIREndTargetId})\` : irMarkerUrl(irTargetTermination))`;
  the trim reads `glyph.back` (`UnifiedEdge.tsx:749`). So a new table entry is drawn with no edit to `UnifiedEdge.tsx`.
- The table's primitives are `stem`, `bar`, `crow`, `cross`, `circle` (`edgeEndGlyphs.ts:26-36`); no triangle. The
  line work is one path, and `EditorV2.scss:3079-3080` gives it `fill: none` (`.ir-end-glyph { fill: none;`). A
  closed triangle in the line work is therefore hollow, and the line never runs under it because it stops at `back`
  (`edgeEndGlyphs.ts:11-12`). Plan: one new part kind `{ kind: 'triangle'; x }` (base at `x`, apex at the tip,
  base ±`half`), drawn by `glyphPathD` as `M x -h L 0 0 L x h Z`.
- Geometry chosen: triangle 12 long, base ±6 (as wide as the ER bars, `half: 6`); bar at x = -16, ±6, parallel to
  the base and as wide; a stem from the bar to the base; `back: 16`, so the line ends on the bar. A bar laid exactly on
  the base would draw the generalization triangle again, which R-DCN-44 excludes ("distinct from generalization"); the
  4 px gap is the one free number of the glyph, reversible in one entry. `back` 16 is under the 20 that fits the 24 px
  Manhattan stub (`edgeEndGlyphs.ts:9-10`).
- Vocabulary: `EdgeTermination` union (`irTypes.ts:714-...`) and `VALID_TERMINATIONS` (`irValidate.ts:65-68`, "an end
  added to the type without being added here fails to compile"). The picker is `TERMINATION_OPTION_GROUPS`
  (`edgeEndGlyphs.ts:118-127`), the new option next to `{ value: 'hollowTriangle', label: 'Hollow triangle' }`.
- Tests pinned to the vocabulary: `irValidate.test.ts:644` asserts the exact key order of `VALID_TERMINATIONS`;
  `edgeEndGlyphs.test.ts:24` lists the old ends. Both are extended, not rewritten.

### 3.2 The viewpoint edge (H2)

- `irTypes.ts:768-770`: "reference-as-edge: styles the RF edges derived from M1 references. `metaclasses` = metaclass of
  the SOURCE object; `reference` restricts to a named reference". The decoration pass (`irEdgeViews.ts:235`) takes
  `e.type !== 'instanceRef' && e.type !== 'composition'` out and styles the rest by the source object's view.
- `StaticClass.viewpoints` is a containment reference (`dcn-drone-fixture.ts:136`:
  `['StaticClass', 'viewpoints', 'Viewpoint', true, true, 0, -1]`), so its edge runs static class (source) → viewpoint
  (target), and the static class end is the **source** end. View:
  `{ kind: 'edge', metaclasses: ['StaticClass'], reference: 'viewpoints', edge: { line: { style: 'solid', width: 1 },
  terminations: { sourceEnd: 'hollowTriangleBar', targetEnd: 'none' } } }`.
- Today that edge is hidden by the static class's `edges: 'hide'` (`dcn-drone-fixture.ts:679`; R-GV-18 hides the edges
  to what a container encloses). Once `StaticClass` falls back to the UML `Class` view, which has no containment, the
  edge is no longer enclosed and is drawn. The `classes` edges of each viewpoint stay hidden by the viewpoint's own
  `edges: 'hide'`.
- Not chosen: the `container` endpoint (`irTypes.ts:764`) belongs to object-as-edge, where the object
  itself becomes the edge and its node is hidden; a viewpoint must stay a node. A channel edge (R-GV-4) exists only
  between a container and its children, and the static class is no longer a container.
- Label: `irEdgeViews.ts:49-50` "undefined when the view declares none (leave the edge's own label)". Whether the
  composition edge carries a visible label of its own is measured in Phase 2; the probe asserts none is shown.

### 3.3 The two marks (H3)

- Range row: `dcn-drone-fixture.ts:671` `const rangeHead = [P('$name.value'), L(' : '), ...` has no visibility
  segment, while the UML row writes it first (`uml-class-object-fixture.ts:352`:
  ``const head = (sym: string) => [L(`${sym} `), P('$name.value'), ...``). Fixture fix: one range row per visibility,
  as `propertyRows` does.
- ψ rows: each template segment is its own `<span>` (`IRRow.tsx:42-44`), and the row puts 4 px between spans in both
  of its modes: `irStyle.ts:55` `.ir-row { ... display: flex; gap: 4px; ...}` and, wrapped,
  `irStyle.ts:314` `.ir-row--wrap > span + span { margin-left: 4px; }`. A literal `persistence(` followed by the
  condition therefore always shows a gap, and so does `, ` after it. The fixture has no lever: `TextStyle`
  (`irTypes.ts:121-137`) has no spacing axis but `letterSpacing`, a `PathExpr` cannot concatenate
  (`pathExpr.ts:25` forbids `()` and every operator), and `{ from: 'expression' }` prints a metamodel expression
  binding (R-EXP-2), not a template. Removing the gap needs an engine key under `viewpoint/ir/` (a row option that
  joins its segments with no gap), which this prompt does not authorize. Not done here; question 1.

## 4. Layout plan (item 3)

Row 1: `Mode` | `Drone` | `WeatherAssessmentUnit` | `Alert`, each viewpoint beside its class, its edge horizontal to
the class's near side. Coherence constraints in one row below `Drone`, inside the column between `Mode` and `WAU`, so
their `context` edges rise straight into `Drone` with nothing in between. `Sensor` below `WAU`, its four subclasses in
a row below it; enumeration and primitive types in a bottom row on the left. K-8 decides; the plan is iterated on the
measured routes.

## 5. Layer Impact Report (CLAUDE.md §3.2)

```
LAYER IMPACT REPORT

Layers touched:
  [ ] D-layer (Redux raw data)
  [ ] L-layer (computed proxies)
  [ ] JjOM (model entities)
  [x] Canvas v2-flow (ReactFlow nodes/edges)
  [ ] Canvas classic
  [ ] Sync layer (useJjomSync hooks)
  [x] Persistence (VersionFixer / jsxString)  -- persisted IR vocabulary only, no migration

Canvas v2-flow:
  - What changes: a new EdgeTermination value with its glyph-table entry (a new part kind, drawn in the existing
    single line-work path); a new option in the Ends select.
  - What does NOT change: UnifiedEdge.tsx, the seven ends of before and their markers, the seven slice-E glyphs
    (their parts and the path they draw), edge routing, trimming (reads `back` generically), irEdgeViews.
  - Cross-layer interaction: none; the end reaches the edge through the existing irSourceTermination /
    irTargetTermination data.
  - Side-effect safety: an edge that does not use the new end draws byte for byte as before.
Persistence:
  - What changes: the IR vocabulary accepts one more end (R-B9, additive). Saved views without it are untouched.
  - What does NOT change: VersionFixer, jsxString, the default view (rule 14 not triggered).
  - Cross-layer interaction: a view saved with the new end opened by an older build draws no marker
    (`irValidate.ts:62-63`, render permissive).

Smoke-test scenarios potentially affected:
  - edgeEndGlyphs / irValidate / irEdgeEndsRender unit tests;
  - UML Generalization (hollowTriangle) unchanged in the drone and BPMN fixtures;
  - drone fixture class level: two viewpoint edges with the new end.
```

## 6. Risks

- R1: the composition edge may be lifted or hidden by another pass once the static class is not a container; measured
  in Phase 2 by counting one edge per viewpoint with the new end.
- R2: the Manhattan router may bend through a neighbour box; K-8 samples every drawn path.
- R3: D-1 and R-1 of the probe drag `Drone` and expect its descendants to follow; with the viewpoints outside they
  follow the viewpoint instead. Adapted to drag `Mode`.

## 7. Questions

1. The ψ rows can read `persistence(self.battery < 20, 10)` only through an engine key (a row that joins its segments
   with no gap, under `viewpoint/ir/`, its own R-GV row): open it as its own lane?
