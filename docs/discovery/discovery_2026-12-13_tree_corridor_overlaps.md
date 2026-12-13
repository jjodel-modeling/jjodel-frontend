# Discovery 2026-12-13: tree corridor overlaps, shared anchors, overlap audit

- Prompt-ID: P-2026-12-13-1345 (Phase 1, read-only)
- Prompt: `docs/prompts/claude_2026-12-13_1345_prompt_tree_corridor_overlaps.md`
- Session: ca54eb6b-682c-4b9f-a002-6f387f9c2043 (measurements), resumed after a context ceiling to write this report
- Tree: `~/jjodel-w-treecorr`, branch `tree-corridor-overlaps`, HEAD `50492c4c3` (clean; every measurement below was taken on this HEAD, with or without the reverted probe patch named per row)
- Executor model: Opus 5.5 (claude-opus-5-5)
- This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream re-reads the real files.

## 0. Answer in brief

1. **(a) holds.** The drawn inheritance tree (one bar, one trunk, branches from the children's handles) is not what the
   lane separation sees. `laneEdgesFromLayout` feeds every grouped inheritance edge to the lanes as its own raw
   Manhattan polyline, child handle to parent handle, and the lane shifts computed for those polylines are thrown away
   by `UnifiedEdge`. The lanes therefore separate references from inheritance horizontals that are never drawn, and the
   real bar and trunk are not occupants. Measured: `operand` 10.5 px from the Expr bar over 400 px, `left` 10.5 px over
   128 px, `then` 3.1 px from the Stmt bar over 297 px, `body` 13.4 px over 101 px.
2. **The 16 px gap from a bar is geometrically out of reach in a default tree gap.** A top-to-bottom reference between
   a child row and the parent's bottom must turn at least `MIN_APPROACH_RUN` = 24 from each end, and the bar sits at
   the middle of the gap. In Tiny's 62 px gap the allowed band is [178, 192] around a bar at 185: every such reference
   is within 7 px of the bar. 16 px on one side needs a gap of at least 80 px.
3. **(b) is not reproduced in the pure pipeline.** The distribution indexes inheritance and references separately and
   gives UnaryExpr's top two distinct slots (1/3 and 2/3). A fuzz of 2226 placements found 3 shared anchors, all with
   two boxes overlapping. A candidate app-side mechanism (unmeasured: the inheritance edge reaching `DynamicHandles`
   without an indexed `sourceHandle`, so both ends fall back to the side centre) needs a DOM read.
4. **There are others** («ce ne potrebbero essere altri»): the audit over every scene finds 325 collinear edge-edge
   pairs, almost all interior-interior, in the grids and the 30/40-node metamodels, plus 4 collinear pairs with a
   tree branch in the Petri scenes where a child sits above its parent. Shared anchors: 0 everywhere.
5. **No prototype variant reaches "nothing within 16 px of a tree segment".** The best one (`run8split`: tree
   segments as fixed occupants, approach floor 8 next to a tree, rungs skip fixed occupants) brings Tiny's near-tree
   pairs from 8 to 1 and removes the collinear runs on the bar, at the cost of 4 more edge-edge collinear pairs in
   `tiny` (1 to 5) and shorter approach runs next to a tree. Cost: about 1 ms on Tiny, no difference on grid40 within
   noise.
6. Recommended: real tree geometry as fixed lane occupants with the phantom inheritance polylines dropped, a reduced
   approach floor next to a tree segment, and the edge-edge collinear pile-up as a separate lane. Three questions in §8.

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|------------|---------|
| (a) | Tree geometry is neither a lane occupant nor an obstacle, so references run on or next to the bar | **Holds** (read + measured, §3.1) |
| (b) | A tree branch and another end on the same side get the same slot | **Falsified in the pure pipeline**; app-side candidate open (§3.3) |
| (c, added) | A 16 px clearance from the bar is attainable by lane shifts alone | **Falsified** for gaps under 80 px (§3.2) |
| (d, added) | The overlaps are confined to trees | **Falsified**: edge-edge collinear pairs dominate in large scenes (§4, §5) |

## 2. Files read

All under `frontend/src/components/editor-v2/`:
- `hooks/useTreeLayout.ts` 60-291
- `utils/edgeUtils.ts` 1-40, 190-205, 1449-1483, 1586-1760
- `utils/edgeLanes.ts` 100-522
- `EditorV2.tsx` 1523-1630
- `utils/portDistribution.ts` 300-449 (read only; critical zone, not to be touched without a go-ahead)
- `utils/handlePosition.ts` 140-184
- `components/DynamicHandles.tsx` 200-263 (path as found under `editor-v2/`)
- `hooks/useAutoAnchor.ts` 145-168
- `edges/UnifiedEdge.tsx` 463-467
- `docs/discovery/discovery_2026-12-11_avoid_above_cap.md` (the 1935 report), for its scenes

Probes (untracked, outside the repo): `~/.jjodel-lanes/P-2026-12-13-1345/probe/`
- `_tmp_tc_lib.ts`, `_tmp_tc_scenes.ts`, `_tmp_tc_petri.ts` (scenes of 2010, 2250, 1050, 1935 and the grids, copied
  from P-2026-12-11-1935), `_tmp_tc_tiny.ts` (Tiny scenes), `_tmp_tc_audit.ts` (render pipeline with tree geometry,
  plus the audit), `_tmp_tc_probe.test.ts`, `_tmp_tc_fuzz.test.ts`
- `temp_patch.diff`: the `edgeLanes.ts` knobs of the prototype variants, applied only for the probe and reverted
- Outputs: `cls.txt` (today, per scene, with collinear classes), `probe.txt`, `probe_shiftmax.txt`, `fuzz.txt`, `p8.txt`.
  The outputs of the `fixed`, `fixedDrop`, `run8`, `split`, `greedy`, `r8sg`, `r12sg` runs were overwritten; their
  numbers in §5 come from the session notes taken at the time of each run.

## 3. Findings

### 3.1 (a) The lanes see phantom inheritance polylines, not the drawn tree (read + measured)

Grouped inheritance edges enter the lanes as raw child-to-parent polylines, with no spread and no avoidance,
`utils/edgeLanes.ts:475-479`:

```ts
        const raw = parsePathPoints(computeManhattanPath(spOut.x, spOut.y, ss, tpOut.x, tpOut.y, ts));
        const spread = e.type === 'inheritance'
            ? raw
            : applyBundleSpread(raw, { x: (s.centerX + t.centerX) / 2, y: (s.centerY + t.centerY) / 2 });
        const routed = e.type === 'inheritance' ? spread : avoidNodeRects(spread, rects as any);
```

The drawn tree comes from a different function, `utils/edgeUtils.ts:1617` (`export function computeTreeConnectorPath(`),
called at `hooks/useTreeLayout.ts:198`:

```ts
        return computeTreeConnectorPath(targetX, targetY, branches, [], treeExcludeIds, { detour: { rects, parentId: target } });
```

with the bar at the middle of the gap, `utils/edgeUtils.ts:1645-1646`:

```ts
    const defaultBarY = notBelow.length === 0
        ? parentY + (closestChildY - parentY) / 2
```

and whatever shift the lanes compute for a grouped inheritance edge is discarded, `edges/UnifiedEdge.tsx:465`:

```ts
        if (isInheritance && isGrouped) return spreadPoints;
```

The lanes pass is fed at `EditorV2.tsx:1598` (`setLaneShifts(computeLaneShifts(laneEdgesFromLayout(`) with node rects
only; no tree segment reaches it (read of 1523-1630).

Measured on `50492c4c3`, audit `cls.txt` (y of the reference / y of the bar, overlap length):
- tinyExpr: `UnaryExpr.operand` 174.5/185.0 over 400 px; `BinaryExpr.left` 195.5/185.0 over 128 px.
- tinyStmt: `If.then` 226.9/230.0 over 297 px; `While.body` 243.4/230.0 over 101 px; plus `then`/`else` 13.1 px apart.
- tiny (14 nodes): 8 near-tree pairs, among them `If.then` 12 px above the Stmt bar over 324 px and `While.body`,
  `While.cond`, `If.cond` 12 px below it.

### 3.2 (c) The 16 px clearance cannot fit in a default gap (read + computed)

`utils/edgeUtils.ts:32`: `export const MIN_APPROACH_RUN = 24;`. The turn point of a Manhattan path,
`utils/edgeUtils.ts:200-202`:

```ts
    if (Math.abs(to - from) < 2 * MIN_APPROACH_RUN) return mid;
    if (offset >= TIGHT_JOG) return mid;
    return ascending ? from + MIN_APPROACH_RUN : from - MIN_APPROACH_RUN;
```

A top-to-bottom reference between the child row and the parent's bottom must keep its horizontal in
[parentBottom + 24, childTop - 24]. Tiny's Expr gap is 154..216 (62 px): the band is [178, 192], the bar at 185, so
every crossing reference lies within 7 px of the bar whatever the lanes do. A reference 16 px from the bar on one side
needs gap/2 >= 16 + 24, gap >= 80. When the bar sits at `childTop - 36` (the `notBelow` branch with
`TREE_BUS_DROP = 16`, `utils/edgeUtils.ts:1562`, 1647), the default turn at `childTop - 24` places every reference
leaving a child's top 12 px below the bar by construction: this is scene 3 (`body` at 240 against a bar at 230).

### 3.3 (b) Shared slot not reproduced in the pure pipeline (read + measured)

`utils/portDistribution.ts:318-322` handles inheritance fan-out on its own branch:

```ts
        if (edgeType === 'inheritance') {
            // Inheritance fan-out: all inheritance edges FROM same node+side share ONE port.
```

and handle ids are assigned per index at `:415`
(``const handleId = `${side}-${Math.min(index, MAX_HANDLES_PER_SIDE - 1)}`;``). With the inheritance stub and the
reference on UnaryExpr's top, `computeSidePositions` returns two slots, 1/3 and 2/3 (branch x 150, operand x 200 for a
100..250 box). Measured fuzz (`fuzz.txt`): 2226 placements, 3 shared anchors, all 3 with two boxes overlapping
(If over While or Skip), so not the reported scene.

Candidate app-side mechanism, **unmeasured**: `utils/handlePosition.ts:173` only counts edges with a truthy, indexed
handle:

```ts
        if (e.source === nodeId && e.sourceHandle && getBaseSide(e.sourceHandle) === side) {
```

If the inheritance edge reaches it with a falsy `sourceHandle`, the operand alone takes slot 0.5, and the branch falls
back to the side centre in `hooks/useTreeLayout.ts:177-181`:

```ts
            const anchor = treeBranchHandleAnchor(
                internals?.internals?.positionAbsolute,
                internals?.internals?.handleBounds?.source,
                edge.sourceHandle,
            ) ?? treeBranchAnchor(box, sourceSide);
```

Both would sit at the centre (x 175 for a 100..250 box, against the reported 174). Settling this needs a DOM read in
the app (RC-23): the `sourceHandle` of `inh.UnaryExpr` and of `operand`, and UnaryExpr's `handleBounds.source`.

## 4. Overlap audit (measured, `50492c4c3`, `cls.txt`)

Definitions (`_tmp_tc_audit.ts`). A tree counts as one group; pairs inside one group are skipped.
- `col` / `colT`: collinear pairs, |Δ| < 1.5 px and overlap > 6 px, edge-edge / edge-tree.
- `near` / `nearT`: 1.5 <= |Δ| < 16 and overlap >= 8. Pairs of two terminal segments are excluded from `near` only.
- `anchor`: endpoints of different groups within 1 px.
- `x` / `xT`: crossings, edge-edge / edge-tree.

| Scene | col | colT | near | nearT | anchor | x | xT |
|-------|----:|-----:|-----:|------:|-------:|--:|---:|
| tinyExpr | 0 | 0 | 0 | 2 | 0 | 0 | 3 |
| tinyStmt | 0 | 0 | 1 | 2 | 0 | 0 | 3 |
| tiny (14 nodes) | 1 | 0 | 3 | 8 | 0 | 12 | 13 |
| img1, img2, automaton, statemachine, petri, ass, ass2, ass3 | 0 | 0 | 0 | 0 | 0 | 0..2 | 0 |
| p8, p8sw | 0 | 1 | 0 | 3 | 0 | 0 | 1 |
| p12sw | 0 | 2 | 0 | 2 | 0 | 3 | 2 |
| x100 .. x300 (10 scenes) | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| grid10 | 9 | 0 | 6 | 0 | 0 | 62 | 0 |
| grid20 | 55 | 0 | 79 | 0 | 0 | 420 | 0 |
| mm30 | 22 | 0 | 11 | 0 | 0 | 119 | 0 |
| mm40 | 15 | 0 | 16 | 0 | 0 | 112 | 0 |
| grid40 | 223 | 0 | 170 | 0 | 0 | 1660 | 0 |
| **TOTAL** | **325** | **4** | **286** | **20** | **0** | **2392** | **23** |

Collinear edge-edge by segment class (T terminal, I interior): grid40 II 215 / TT 8; grid20 II 54 / TT 1; mm30 II 22;
mm40 II 13 / TT 2; grid10 II 8 / TT 1; tiny II 1 (`While.body`/`While.cond` at y 642 over 124 px).

p8/p8sw/p12sw: a child sits above its parent, so its branch runs 410 px down through its own box and is collinear with
`ArcPT.source`'s terminal at x 157.3 over 70 px (`p8.txt`).

## 5. Collinear pile-up, a separate finding (measured counts; cause read, not isolated)

The interior-interior collinear pairs (315 of 325) are not tree-related: every tree variant leaves them unchanged.
Two candidate causes in `utils/edgeLanes.ts`, neither measured in isolation:
1. The clamp of the shift to the approach contract, `utils/edgeLanes.ts:388-391`:

   ```ts
            // sporgenza d'approccio è un contratto. Un piolo bloccato può ritrovarsi
            // accanto al vicino, e quella coppia torna a contendersi il corridoio.
            const offset = Math.min(Math.max(raw, s.minOffset ?? -Infinity), s.maxOffset ?? Infinity);
   ```

   A clamped rung can land on its neighbour's line; the comment itself names the case.
2. Corridors are grouped once, on the original positions (`function corridors(segments: LaneSegment[])`,
   `:276`, consumed at `:313`), so two segments shifted into each other's way are never re-checked.

Measured hint: raising the shift cap (`__TC_SHIFTMAX` 48 or Infinity) cuts col 325 to 301 (grid10 9 to 1, grid40 223
to 219) but raises near 286 to 299, which points at the clamp for the small scenes and at something else (likely the
one-shot grouping) for grid40.

## 6. Prototype variants (measured, `temp_patch.diff` applied then reverted)

Columns: nearT on tinyExpr / tinyStmt / tiny; col on tiny; then TOTAL col / colT / nearT over all scenes.

| Variant | What it does | tinyExpr/tinyStmt/tiny nearT | tiny col | TOTAL col/colT/nearT |
|---------|--------------|------------------------------|---------:|----------------------|
| today | — | 2/2/8 | 1 | 325/4/20 |
| fixed | real tree segments as fixed occupants, phantom polylines kept | 2/2/8 | 4 | 329/4/20 |
| fixedDrop | as fixed, phantom polylines dropped | 2/4/11 | 5 | 329/8/28 (p8 colT 1 to 3) |
| run8 | approach floor 8 for a segment near a tree segment | 0/3/3 | — | 329/8/17 |
| split | rungs skip fixed occupants | 2/4/11 | — | nearT 28 |
| run8split | run8 + split | 0/3/1 | 5 | 329/8/14 |
| run12split | floor 12 + split | 0/3/2 | — | nearT 15 |
| greedy | greedy lane assignment | — | — | grid40 col 223 to 559, rejected |
| shiftMax 48 / Inf | shift cap raised | unchanged | — | 301/4/20; near 286 to 299 |

("—": not recorded in the surviving notes.) Scenes without a tree are identical in every tree variant.

Cost: the tree segments add about 1 ms on `tiny` (warm 2.5 ms, drag 4.6 ms today). grid40 render (distribution +
lanes) measured 9..16 ms warm and 10..17 ms per drag frame across these runs, ±30 % noise, no difference between
variants.

## 7. Recommended design and file list

1. **Real tree geometry as fixed lane occupants, phantom inheritance polylines dropped.** Needs a pure tree-geometry
   helper (bar, trunk, branches per parent) shared by `useTreeLayout` and the lanes pass, so both see the same
   segments. Files: `utils/edgeLanes.ts` (fixed occupants, drop grouped inheritance), `utils/edgeUtils.ts` (helper
   extracted from `computeTreeConnectorPath`), `EditorV2.tsx` (one argument at 1598), `hooks/useTreeLayout.ts` only
   if the helper extraction requires it.
2. **Reduced approach floor next to a tree segment** (8..12) and **rungs that skip fixed occupants** (`run8split` /
   `run12split`): the only combination that moves Tiny's nearT (8 to 1..2).
3. **Edge-edge collinear pile-up as a separate lane**, after measuring clamp vs one-shot grouping (§5).
4. (b): no code change until the DOM read; if the falsy-handle mechanism is confirmed, the fix sits in
   `handlePosition.ts` / `useTreeLayout.ts`, outside `portDistribution.ts`.

No file of CLAUDE.md §3.2 is in the list.

## 8. Risks

- Dropping the phantom polylines alone (`fixedDrop`) makes things worse (nearT 20 to 28, p8 colT 1 to 3): it must
  ship with the floor and the rung skip, not alone.
- A reduced approach floor shortens the visible stub of a reference next to a tree to 8 px; the arrowhead may sit
  close to the bend.
- In `run8split` the references squeezed off the bar pile up at the band edge: tiny col 1 to 5.
- The tree shape itself does not change (branch from the handle stays, P-2026-12-10-1610).
- The probe scenes are a reconstruction of Tiny from `~/Downloads/tiny.ebnf`, with references forced top-to-bottom as
  in the screenshots; the live layout may pick other sides.

## 9. Acceptance tests (for Phase 2)

1. tinyExpr, tinyStmt, tiny: colT = 0, anchor = 0; nearT pinned at the value the GO accepts (16 px is unreachable in
   a 62 px gap, §3.2).
2. No reference horizontal collinear with a bar or trunk over more than 6 px in any scene.
3. Earlier scenes (2010, 2250, 1050, 1935, x100..x300) not worse on any audit count; grid10..grid40 col and x not worse.
4. The audit as a test helper with pinned counts per scene.
5. grid40 warm and drag within the noise of today's numbers.

## 10. Questions

1. The 16 px clearance from a bar cannot be met in gaps under 80 px: accept a smaller floor next to a tree, or raise the default layout gap?
   Recommended: accept a floor of 8 next to a tree segment (`run8split`) and pin nearT, leave the layout gap as is.
2. (b) is not reproduced in the pure pipeline: run the DOM read in the app before any change for scene 1?
   Recommended: yes, read `sourceHandle` of `inh.UnaryExpr` and `operand` and UnaryExpr's `handleBounds.source` first; no code for (b) until then.
3. The edge-edge collinear pile-up (315 interior pairs): fold into Phase 2 or open a separate lane?
   Recommended: separate lane, starting with a measurement of the clamp (`edgeLanes.ts:390`) against the one-shot corridor grouping (`:276`).
