# Discovery: the class-level concrete syntax of the DCN as a viewpoint («DCN class diagram»)

Prompt-ID: P-2026-11-27-2058 · Chat: C-2026-11-27-2037 · Front: dcn · Lane: discovery (read-only)
Session: 759a66b6 · Branch: `dcn-notation` at `8dbba62ff` · Date: 2026-11-27

## 0. Objective and verdict

Measure what the drone's class level draws today, map the draft notation
(`docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md` §3) onto the IR as it is, and plan the lanes. No view was
added to any fixture.

**Verdict.** The draft is expressible with today's IR, with one geometric gap and a handful of workarounds. A throwaway
viewpoint (73 views: `CLASS_VIEWS` plus 13 DCN views) built on the imported `dcn-drone.jjodel` validates clean
(`validateIR`, 0 errors, 0 warnings on 73 views), draws every DCN element of the model exactly once, and nests at two
levels: each dynamic class lies inside its viewpoint, each viewpoint inside its static class, at rest and after a
reload. The gap is that **a `partitions` container lays its partitions over its own rows**. The viewpoint partition
of `Drone` starts at the class's top edge, under its name and attribute rows (§3a). The draft's «rows, then
partitions» needs either a fixed header band on the static class, which is a workaround, or a small engine change
(§6).

Probe: `frontend/scripts/smoke/_tmp_dcn_classvp.ts` (gitignored, not committed), run with
`node frontend/scripts/lane-run.mjs probe ~/jjodel-w-dcn-notation <probe> --port 3147`, three runs. The log is
`~/.jjodel-lanes/P-2026-11-27-2058/probe-_tmp_dcn_classvp.log`, and every number below is from its last run unless
the text says otherwise. Run 1 failed on the stale viewpoint picker (§2.3). Run 2 failed IR validation because of a
probe bug: an `eq` helper with `path/value` in place of `left/right`. It was fixed in run 3.

## 1. Files read

- `/Users/alfonso/jjodel-w-dcn-notation/docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md` (whole, 77 lines)
- `/Users/alfonso/jjodel-w-dcn-notation/docs/spec/claude_spec_2026-10-10_ir_graphvertex_containment_addendum.md` §2, §7, §8, §9, §11, §12
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/scripts/probe/dcn-drone-fixture.ts` :1-58, :84-170, :593-629, :652-695, :1060-1109
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/scripts/probe/uml-class-object-fixture.ts` :1-50, :340-447
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/scripts/probe/bpmn-lanes-fixture.ts` :55-97, :184-235, :311-360
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/irTypes.ts` :14-200, :262-275, :548-700, :861-881
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/irResolveCore.ts` (grep: :60-70, :269, :322-338)
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/irPartitions.ts` (grep: :25-37, :78-97)
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/irValidate.ts` (grep: :343, :426, :482)
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/Toolbar.tsx` :1249-1345 (syntax chip, zoom)
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/EditorV2.tsx` :1830-1836 (`onlyRenderVisible`)

## 2. What is drawn today (Q1)

### 2.1 The model, counted on the import

Census of `dcn-drone.jjodel`, counted after import with `instanceof` resolved by name:

| Metaclass | Count | Draft §6 |
|---|---|---|
| StaticClass | 7 (Drone, WeatherAssessmentUnit, Sensor, Temp/Wind/Rain/HumiditySensor) | 7 ✓ |
| Enumeration | 1 (SensorStatus) | 1 ✓ |
| Viewpoint | 2: `Mode` in Drone, `Alert` in WeatherAssessmentUnit | 2 ✓ |
| DynamicClass | 7: Mode → Charging, Ready, Flying, Empty; Alert → Safe, Moderate, Adverse | 4 + 3 ✓ |
| CoherenceConstraint | 3 (speedLimit, lowBatteryPersistence, lowBatteryResponse) | 3 ✓ |
| Monitor 2, BoundedPersistence 1, BoundedResponse 1, Property 23, Operation 11, Generalization 4, Association 2, PrimitiveType 3, EnumerationLiteral 3, Package 1 | | |

`Mode` holds `isComplete = true` and `isOverlapping = true`, so the draft writes `{complete, overlapping}` for it.
`Alert` reads `{complete, disjoint}`. `Charging.$invariant.value` is a plain `string`
(`self.distance == 0 and self.speed == 0 and self.battery < 100`), so an `Expression` attribute reads as text through a
path.

### 2.2 The view it opens with

The export opens in **abstract syntax, notation Structured**, not in a viewpoint: the syntax chip reads `Structured`.
The default view draws every object as its own node, metaclass by metaclass, and draws containment as composition
edges. Run 1 measured this at the default zoom: 45 nodes (StaticClass 4, Viewpoint 2, DynamicClass 6, Property 11,
Operation 7, Monitor 2, Generalization 4, EnumerationLiteral 3, Enumeration 1, CoherenceConstraint 3,
BoundedPersistence 1) and 84 edges, all `react-flow__edge-composition`.

The count is partial. The canvas renders only the visible nodes (`EditorV2.tsx:1830-1836`, `onlyRenderVisible`), so
the 7 static classes show as 4. The run that zoomed out to 10% read 0 nodes. Answers to Q1:

- `Drone` is a 240-wide box on the object grid.
- `Mode` is a separate node.
- The four dynamic classes are separate nodes joined to `Mode` by composition edges.
- Nothing is nested, and nothing is hidden except by the viewport.

**Not measured:** a full census of the default view, which needs the viewport to cover the grid; and the crop. The
crop `~/.jjodel-lanes/P-2026-11-27-2058/crops/q1-class-level-as-opened-light.png` shows an empty part of the canvas,
because the viewport was off the nodes. That failure is the probe's, not the app's.

### 2.3 Finding on the harness

`pickViewpoint` in `bpmn-lanes-fixture.ts:331-336` clicks `.toolbar-viewpoint-trigger`, which R-MT-39 removed. Run 1
timed out on it after 30 s. The picker is now `button.syntax-chip` (`Toolbar.tsx:1285`), whose listbox options are
still `.toolbar-viewpoint-menu__option`. `dcn-drone-fixture.ts:1084` (O-7, O-8, RT-1) and
`uml-class-object-fixture.ts` both call it, so **both fixtures fail on the current trunk** at the viewpoint step. The
probe used a local `pickViewpoint` on the chip. The first implementation lane fixes the helper.

## 3. Mapping of the draft §3 onto the IR (Q2)

Measured on the throwaway viewpoint unless marked as read.

| Draft element | View kind and keys | Source | Verdict |
|---|---|---|---|
| `StaticClass` box, name, italic when abstract | `graphVertex`, `shape` `BOX`, `labels` top with `fontStyle` Conditional | `uml-class-object-fixture.ts:425-427`, `irTypes.ts:646-700` | expressible (measured) |
| `«singleton»` | a second `top` label `L('«singleton»')`, `visible` Conditional on `$isSingleton.value` | `irTypes.ts:138` | expressible, but the label sits under the name, not above it; see (a) |
| Attribute and operation rows | `fieldCompartments` `children`, filter as in `CLASS_VIEWS` | `uml-class-object-fixture.ts:428-429` | expressible (measured: Drone's 5 rows) |
| One partition per viewpoint, dashed | `containment.children: '$viewpoints.values'`, `layout {mode:'partitions', axis:'vertical', separator:'dashed'}` | `irTypes.ts:606-619` | expressible, with the **rows overlap** of (a) |
| `Viewpoint` band, name and property string | `graphVertex`, `layout {mode:'free', header:{side:'n', size:24}}`, labels `position:'header'` | `irTypes.ts:69-71, 611` | expressible, two labels; see (c) |
| Dynamic classes inside the viewpoint | `containment.children: '$classes.values'` | R-GV-1 | expressible (measured, two levels) |
| `DynamicClass` rounded, r = 8 | `vertex`, `shape {form:'rounded', cornerRadius:8}` | `irTypes.ts:247` | expressible (measured) |
| Creation dot | two views by predicate on `$isCreation.value` (D-b) | `irTypes.ts:266-274` | workaround; see (d) |
| `inv:` row, monospace | compartment `source {from:'attributes', exclude:['name','isCreation']}`, `rowFormat {segments:[literal 'inv: ', value], style:{fontFamily:'mono'}}` | `irTypes.ts:122, 164, 180, 190` | expressible (measured); long text: see (e) |
| Attributes, operations, monitors of a dynamic class | one `children` compartment over `Property`, `Operation`, `Monitor` | `irTypes.ts:180` | expressible in **one** compartment, not three; see (f) |
| Range `Integer [lo..hi]` | `row` view, priority 3, predicate `exists('$rangeMin.value')` | `irTypes.ts:861-881` | expressible (measured); see (f) |
| `{redefines}` | `row`, priority 3, predicate `exists('$redefines.value')` | same | expressible as a fallback; see (f) |
| `«monitor» name` | `row` template `[L('«monitor» '), P('$name.value')]` | same | expressible (measured: `«monitor» charge`, `«monitor» drain`) |
| `CoherenceConstraint` box and rows | `vertex`, two `top` labels, an `attributes` compartment for φ and a `children` compartment for ψ with `row` views on the two patterns | as above | expressible (measured); see (g) |
| Dashed `context` line, no heads | the reference edge | — | **not expressible as drawn**; see (g) |
| Enumeration, PrimitiveType, DataType, Generalization, Association | `CLASS_VIEWS` unchanged | `uml-class-object-fixture.ts:430-437` | expressible (measured: 1 Enumeration, 3 PrimitiveType drawn) |
| Hidden: Package, Parameter, Monitor and pattern nodes, instance level | `hidden()` views, priority 5, `visible:false` | `uml-class-object-fixture.ts:344-345, 441-442` | expressible (measured: no other node drawn) |

**(a) Rows and partitions in one node.** Both live in one node, and the partitions do not start below the rows.

- The containment does hold. `Drone` is drawn at (44, 60), 2992 × 576, and `Mode` at (44, 60), 2992 × 576: the one
  partition fills the whole container. `WeatherAssessmentUnit` and `Alert` are both (1560, 460), 4760 × 152.
- Partition geometry starts at the container's edge, minus a band and the padding (addendum §7.4;
  `irPartitions.ts:78-97`). The container's own content (`contentW`, `contentH`, `irPartitions.ts:37`) only sets a
  floor on its size, not where the region starts.
- So `Mode`'s 24 px header band sits on the top edge of `Drone`, over the name label, and the partition covers the
  attribute rows. The rows render at the class's top: the first three at 32, 50 and 68 flow px.
- Workaround: a header band on the static class view (`layout.header {side:'n', size:N}`) keeps the partitions below
  N px. N is fixed per view, not per instance: `Drone` (5 rows) and `WeatherAssessmentUnit` (0 rows) need different
  sizes, so one view per row count would be needed (D-b), which does not scale.
- The `«singleton»` keyword lands under the name because labels at `top` stack in declaration order. Declaring it first
  puts it above the name, as `keywordBox` does (`uml-class-object-fixture.ts:418-421`). The probe declared it first,
  but no drone class is a singleton, so the order was not measured.

**(b) Two levels of nesting.** Measured on the draft viewpoint:

- At rest and after a reload (the page reopened and the tab came back on `DCN class diagram (probe)` on its own), the
  boxes are identical and every child lies inside its parent at both levels.
- Example: `Flying` (60, 500, 349 × 120) and `Ready` (2460, 280, 560 × 83) lie inside `Mode` and `Drone`
  (44..3036 × 60..636).
- z-index: the static class −2000, the viewpoint −1999, the dynamic classes 0 (addendum §11.5).
- The children stayed where the default view's grid had put them, and the frames grew around them (R-GV-17).
  `Drone` is therefore 2992 wide and `WeatherAssessmentUnit` 4760.
- The two class boxes overlap each other (Drone spans y 60..636, WeatherAssessmentUnit y 460..612, with x ranges that
  cross). So do the `Alert` children: Safe from x 2160, Moderate from x 2460, Adverse from x 2760, each over 3200 wide.
  §6's «no two sibling boxes overlap» therefore **fails until the fixture lays the class level out** in this viewpoint
  (the layout is per viewpoint, R-LAY-14).
- **The drag was not measured.** At the 10% zoom the probe used, `Drone`'s screen box started at x = −475, off-screen,
  and the gesture missed it. Addendum §11.4 and §12 specify that a dragged container moves its descendants. Measuring
  it is the implementation probe's job (§7, L2).

**(c) Viewpoint band.** Two `header` labels in one band. The name is one label; the property string is a second label
holding one of four literals, each `visible` on a pair of `eq` conditions over `$isComplete.value` and
`$isOverlapping.value`. Measured: `Mode` reads `['Mode', '{complete, overlapping}']` and `Alert` reads
`['Alert', '{complete, disjoint}']`, both in a band `ir-header-band--n` 24 px high, 2990 and 4758 wide.

One label is not possible: `LabelSpec.source` is one `TextSource` with no template (`irTypes.ts:96-102, 135-137`).
Whether the two labels read on one line was not measured (no crop, §2.2).

**(d) Creation mark.** A literal inside the name label is **not expressible**: a label has no template and its text
source cannot be Conditional (`irTypes.ts:96`). There are three options:

1. A second `top` label `●`, with `visible` on `$isCreation.value`. It sits above or below the name, not inline.
2. Two `DynamicClass` views (D-b, as `operationRows` does), the creation one at priority 1. The only per-instance mark
   it can add inline is in a row, not in the name.
3. `shape.entry: 'dot'` (R-VP-22, `irTypes.ts:266-274`), the UML initial-pseudostate dot with an arrow into the box,
   drawn outside on the left. `entry` is scalar, so this too needs two views.

The probe built option 3. No drone dynamic class carried an entry mark in the DOM (the `[class*="entry"]` query
found none), and the probe did not read `isCreation` for any of them, so it is unknown whether any drone class is a
creation class. Option 3 is still unmeasured. It reads as «created in this class», the meaning of `isCreation`, and
needs no engine change.

**(e) Invariant row.**
- The font is `fontFamily: 'mono'`, which renders IBM Plex Mono.
- The whole expression is one row, 18 px high. `white-space` is `normal`, yet the row's `scrollWidth` equals its
  `offsetWidth`: there is **no wrap and no clip; the node grows sideways.**
- The `Alert` invariants are 415 characters in the `textContent` dump. They give `Safe` a width of 3220, `Moderate`
  3844 and `Adverse` 3204, with a height of 56.
- The text is in the DOM in full.
- The draft says «shown in full», and this meets it. It makes the `Alert` partition 4760 wide, though. Wrapping needs
  a width and `white-space: pre-wrap` on the row, which the IR does not have (`TextStyle`, `irTypes.ts:121-133`). That
  is an engine change, proposed in §6, or the draft accepts the width.

**(f) Rows of a dynamic class.**

- Only the first `children` compartment of a node renders (`uml-class-object-fixture.ts:24`, the UML fixture's
  fallback). Attributes, operations and monitors therefore share one compartment, in model order: measured
  `chargeRate…`, then `«monitor» charge`. The draft's order (invariant, attributes, operations, monitors) holds only
  for the invariant, which has its own `attributes` compartment.
- The empty-compartment rule was not checked separately. `Empty` draws only its `inv:` row, 56 high.
- Range row, measured: `chargeRate : Integer [0..10] = 1`. A range with no default renders a trailing ` = `
  (`battery : Integer [0..100] = ` came from the UML property row of a static class, measured). So two range views
  are needed, one with a default and one without.
- `{redefines}`: no drone operation has `redefines` set, so no row exercised it. The view replaces the whole
  operation row, so it has to repeat the visibility, parameter and return variants of `operationRows`, 8 × 3 × 2
  views, or accept `name(...) {redefines}`.

**(g) Coherence constraint.** The box and its rows are expressible and were measured:

- `speedLimit` reads `«coherence»`, `speedLimit`, `φ: self.speed <= self.vmax`.
- `lowBatteryPersistence` reads `ψ: persistence(self.battery < 20, 10)`.
- `lowBatteryResponse` reads `ψ: response(self.battery < 20, self.speed == 0, 15)`.
- A constraint with no `pointwise` shows `φ: —`. The φ compartment needs `visible` on `exists('$pointwise.value')`
  (`irTypes.ts:198`).

The `context` line is drawn today as a **reference edge**: 3 of the 9 edges, class `react-flow__edge-instanceRef`,
solid (`strokeDasharray: none`). The other 6 are the 4 generalizations and 2 associations, as object-as-edge. Addendum
§11.8 states that «an edge view cannot hide a reference edge», and the statechart fixture styles it clear for that
reason. No reference-edge style key was found in `irTypes.ts`, so a dashed line with no heads is not expressible
through views today (read, not grepped to exhaustion). The alternative is to keep the solid reference edge, which is
§7 point 5 of the draft and question Q-5 below.

**(h) Authoring (read, not measured).**
- `containment.membership` takes `none | forbid | reference | reparent` (`irTypes.ts:621-628`). `$viewpoints.values`
  and `$classes.values` are containment slots, so `reparent` would move a viewpoint between static classes, or a
  dynamic class between viewpoints, on a drop across a boundary, as BPMN's pool without lanes does
  (`bpmn-lanes-fixture.ts:66-67`). `forbid` refuses the drop. The probe used `forbid`.
- Creation inside a container: `membership.create {ownerKind, feature}` exists only for `reference` (`irTypes.ts:627`),
  so a `reparent` container offers no «new child here».
- A `DynamicClass` never enters the creation menu (R-DCN-10). Creating one inside a `Viewpoint` from the canvas
  therefore needs the rail or the tree. Whether the rail offers `Viewpoint` and `DynamicClass` at `ontoLevel: class`
  (R-OI-23) is open.

## 4. Reuse of the UML views (Q3)

- **`CLASS_VIEWS` is exported** (`uml-class-object-fixture.ts:424`, since `b2d299f1a`). The scene is guarded by
  `process.argv[1]` (`:950`), so an import does not run it. The import still has side effects at module load
  (`:40-45`): a URL check, a `mkdirSync` of `UML_OUT`, and `process.env.GV_OUT` set to its own folder.
- The probe imported it after its own `await import('./bpmn-lanes-fixture.ts')`, with `UML_OUT` pointed at `/tmp`. The
  BPMN module was already loaded with the probe's `GV_OUT`, and the 73 views were built with 0 bad. The drone fixture's
  header (`dcn-drone-fixture.ts:9-10`) says «that fixture exports no builder»; that is stale for `CLASS_VIEWS` and true
  of the scene.
- **Recommended:** import `CLASS_VIEWS`, and `OBJECT_VIEWS` for R-DCN-29's copy, through a dynamic import after the BPMN
  module, with `UML_OUT` set to the drone's output. Do not copy them a second time. Keeping one source means a fix to a
  UML row reaches both viewpoints.
- **Resolution.** Candidates are sorted by priority descending, then by specificity: exact 2, inherited 1, wildcard 0
  (`irResolveCore.ts:60-70, 332-338`). A `StaticClass` view therefore beats the inherited `Class` view at equal
  priority. The probe gave it priority 1 and the predicate `exists('$viewpoints.values[0]')`. The five static classes
  with no viewpoint (Sensor and the four sensors) fell through to the inherited `Class` view, a 240-wide box with its
  rows (measured). Plain `Class` objects keep the `Class` view. No `exclusive` change is needed: `buildViewpoint`
  writes `exclusive: true` on every view (`bpmn-lanes-fixture.ts:324`).

## 5. Other surfaces (Q4)

- **Syntax chip** (R-MT-39, R-MT-40): measured. The new viewpoint appears in the chip's list with no further change:
  `Structured, Simplified, Compact, Wireframe, ER, DCN class diagram (probe), DCN, Data manager`.
  - An entry `DCN` is already in the list, and the export does not explain it. It is either a viewpoint left in
    `dcn-drone.jjodel` or a tab-opening entry. Not read; the implementation lane names it.
  - After a reload the tab reopened on the probe viewpoint, as the per-tab storage of R-MT-40 says.
- **Level** (R-OI-19, R-OI-20): read, not measured. The viewpoint should declare `_state.ontoLevel: 'class'`. At
  `class` the canvas drops the instance surfaces (pane menu, «New instance», «Instances of»), and with a binding
  R-OI-23's «New ▸» menu takes their place. The drone fixture writes a binding (`dcn-drone-fixture.ts:15-17`).
  - The draft's hidden views cover the instance metaclasses, so no instance node is drawn either way. The measured
    viewpoint drew none.
- **Run card** (R-DCN-29): not measured. It is mounted by `SimNodeRunState` under an instance node during a run. The
  class level has no instance node and no run, so nothing should be drawn. The implementation probe asserts zero
  `SimNodeRunState` cards on this viewpoint.

## 6. Critical zone and core (Q5)

The fixture lanes touch no file of CLAUDE.md §3.1 or §3.2: only probe fixtures, the regenerated exports and a probe.
Three marks need an engine change, each a separate lane proposal outside the fixture lanes. All three are under
`viewpoint/ir/`, outside §3.1, and each is additive and optional (Rule 11).

1. **Partitions below the container's own content.**
   - What: a `ContainmentLayout` key, for example `content: 'above'`, making the partition region start under the
     container's measured content (`contentH`) instead of at its edge.
   - Where: `irPartitions.ts` `layoutPartitions` (:78), the input already carrying `container.contentH` (:37), and
     its key in `irTypes.ts`, `irCompile.ts` and `irValidate.ts`.
   - Without it, the static class view uses a fixed band (§3a).
2. **Row wrap.**
   - What: a `TextStyle` axis such as `wrap: true` with a `maxWidth` on a row view, so a long invariant wraps.
   - Where: `irTypes.ts` `TextStyle` (:121) and the row renderer.
   - Without it, the node grows sideways (§3e).
3. **Reference-edge style.**
   - What: a way for a viewpoint to style, or replace with its own, the edge of a reference feature (dashed, no
     terminations).
   - Without it, the `context` line stays a solid reference edge (§3g).

`VersionFixer` and the default view are not touched (Rule 14 does not apply).

## 7. Lane plan, decision rows, open questions (Q6)

**L1. Views in the drone fixture, with regenerated exports.**
- Files: `frontend/scripts/probe/dcn-drone-fixture.ts`, `frontend/scripts/probe/bpmn-lanes-fixture.ts` (the
  `pickViewpoint` fix of §2.3), `~/jjodel-demo-exports/dcn/dcn-drone.jjodel` and `dcn-drone-objects.jjodel`
  (regenerated, not in git).
- Content:
  - `DCN_CLASS_VIEWS` = the imported `CLASS_VIEWS` + the DCN views of §3, with the corrections in (a), (d), (f) and (g).
  - `_state.ontoLevel: 'class'`.
  - A class-level layout in that viewpoint: dynamic classes stacked inside their viewpoint, static classes on a grid
    wide enough for the widest frame.
  - The viewpoint active in `dcn-drone.jjodel`.
- Checks: `npm run typecheck`, `npm run check:scripts`, the fixture's existing checks (O-7, O-8 and RT-1 green again
  with the fixed picker).

**L2. Probe of draft §6.**
- File: a new `frontend/scripts/probe/dcn-class-viewpoint-probe.ts`.
- Asserts:
  - the census: each of the 20 DCN elements drawn once, no foreign node;
  - containment at both levels: at rest, after a drag of `Drone` with the viewport centred on it, and after a reload;
  - no overlap among siblings;
  - each invariant's full text in the DOM;
  - zero run cards.
- Crops in light theme, viewport fitted to the class level: Drone with Mode; WeatherAssessmentUnit with Alert; the
  coherence constraints.

**L3 (optional, after ratification).** The engine proposals of §6, each its own lane with a Layer Impact Report if it
reaches a §3.1 file. None is expected to.

**Decision rows to write.** They are unnumbered; the chat numbers them at ratification.

- (i) The class level of a DCN model has a viewpoint `DCN class diagram`, a superset of `UML class diagram` that
  imports `CLASS_VIEWS` instead of copying it, at `ontoLevel: class`.
- (ii) A viewpoint is a partition of its static class (`partitions`, vertical, dashed), with a header band holding the
  name and the property string as two labels.
- (iii) A dynamic class is a rounded vertex inside its viewpoint, with an `inv:` row in monospace, shown in full.
- (iv) The creation mark, per Q-3.
- (v) The coherence constraint and its `context` line, per Q-5.
- (vi) The rows-over-partitions gap is handled by a fixed band now, with the engine key of §6.1 as a separate lane.

**Open questions**

- Q-1 (draft §7.1), partition or free container. Partition is measured to nest, but over the rows (§3a). A free
  container (`frame: 'self'`) inside the class has the same problem.
  Recommended: partition, with a fixed header band on the static class now and the §6.1 engine key as a follow-up lane.
- Q-2 (draft §7.2), property string tokens.
  Recommended: both tokens always, as measured (`{complete, overlapping}` on `Mode`).
- Q-3 (draft §7.3), creation mark. An inline `●` in the name is not expressible.
  Recommended: `shape.entry: 'dot'` through two `DynamicClass` views, the UML initial dot outside the box, no engine change.
- Q-4 (draft §7.4), preconditions.
  Recommended: hidden, as proposed; `{redefines}` as `name(...) {redefines}` rather than 48 operation variants.
- Q-5 (draft §7.5 and the `context` line), plain rectangle. The dashed line with no heads is not expressible through
  views today.
  Recommended: plain rectangle and the solid reference edge for now, the reference-edge style of §6.3 as a separate lane.
- Q-6 (§3e), long invariants grow the node sideways (Moderate is 3844 wide).
  Recommended: accept full width in L1, and open the row-wrap key of §6.2 only if Alfonso finds the Alert partition
  unreadable in L2's crop.
- Q-7 (§5), the `DCN` entry already in the syntax list.
  Recommended: L1 names it and removes it from the export if it is a leftover viewpoint.
