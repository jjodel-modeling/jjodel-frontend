# Discovery 2026-12-10: inheritance tree branch anchor, branch through a sibling, tie on the partner centre

- Prompt-ID: P-2026-12-10-1610, `docs/prompts/claude_2026-12-10_1610_prompt_tree_branch_anchor.md`, Phase 1 (read-only)
- Session: `9ec8993e-7201-4d15-88c6-c31b659be1ee`
- Tree: `~/jjodel-w-treeanchor`, branch `tree-branch-anchor`, HEAD `d70419913`
- Executor: Anthropic Claude Opus 5.5 (session banner)
- This report is a set of hypotheses with evidence, not a reference. Whoever uses it re-reads the real files.

## 0. Answer in brief

1. **Item 1, branch start (holds).** The StateMachine branch starts at the centre of its top side, (275.5, 1011); the dot of its inheritance handle is at (344.75, 1011). The centre is deliberate: `a207f1bbe` (2026-08-27) replaced the handle with the centre on Alfonso's explicit request of that day. Fix (a) reads the handle back from React Flow's `internals.handleBounds`, which is the measure that also places the dot and the edge's own `sourceX`. Cost: a map lookup and a `find` per child. Measured on the fixture: overlap with `transition` goes from 414 px to 0.
2. **Item 1, branch through Transition (holds; fix (b) as proposed falsified).** The branch crosses Transition's rect for 66 px, its full height. Fix (a) alone leaves it at 66 px, because x = 344.75 is still inside 83..360. Fix (b) as proposed also leaves it at 66 px, for two reasons. Transition is a member of the tree, so `treeExcludeIds` excludes it. And `computeTreeConnectorPath` uses the obstacles only to move the bar's y (`findClearBarY`); it never reroutes a branch. What works, prototyped as (b'): a per-branch detour that counts siblings as obstacles. The branch goes up from the handle to a jog line, sideways to the first clear column, then up to the bar. Measured: 0 px inside Transition, 0 overlap, the result deterministic, the look orthogonal.
3. **Item 2, State/StateMachine crossing (hypothesis holds).** Both endpoints on State.top have the same partner, so `byGeometry` ties and the order falls to the edge-id comparison. Measured with the two id orders: one gives 0 crossings, the other gives 1, the crossing in the screenshot. The proposed tie-break orders the two ends by where they meet the partner: the midpoint of the partner side they use, projected on the axis of this side. It gives 0 crossings in both id orders. It is a real patch of `computeSidePositions`, run and reverted. That patch leaves 15 of 16 routing test files green. It fails 3 assertions in `approachSideSwitch.test.ts`, and all 3 pin exact crossing counts that the patch lowers: 1 → 0, 1 → 0 and 1213 → 1204. Under the prompt's rule, those 3 values are a question for the GO (Q1).
4. **Cost.** Tree geometry, median of 21 runs × 200 calls: fixture 1.0 → 5.1 µs, 10 children 3.1 → 16 µs, 40 nodes 3.0 → 24.7 µs per call (cold 5.2 → 160.8 µs). The prototype computes the connector twice. A native Phase 2 implementation computes it once.
5. **Phase 2 file list: 6 files, over Rule 19.** The list is in §6. None of them is in CLAUDE.md §3.2. `portDistribution.ts` and `approachSideSwitch.ts` stay untouched, and so does the side choice.

## 1. Hypotheses under test

| # | Hypothesis (from the prompt) | Verdict |
|---|---|---|
| H1 | The branch starts at the side centre (`treeBranchAnchor`), not at the distributed handle | holds (read + measured) |
| H2 | The blue dot is the handle of the inheritance edge, placed by `computeSidePositions` | holds (read + measured: 3/4 of the side with 3 endpoints = 344.75) |
| H3 | Passing `obstacleRects` (with `treeExcludeIds`) makes the branch go around Transition | **falsified** (read + measured: 66 px inside both before and after) |
| H4 | Starting at the handle removes the overlap with `transition` | holds (measured: 414 → 0 px) |
| H5 | On State.top the two endpoints tie on the partner centre and the tie-break is unrelated to geometry | holds (measured: the result flips with the id order) |
| H6 | Breaking the tie by the partner-side midpoint removes the crossing without changing existing tests | partly: crossing 1 → 0 (measured), 3 pinned counts in `approachSideSwitch.test.ts` change, all lower |

## 2. Files read (full paths)

- `/Users/alfonso/jjodel-w-treeanchor/frontend/src/components/editor-v2/hooks/useTreeLayout.ts` (whole, 253 lines)
- `/Users/alfonso/jjodel-w-treeanchor/frontend/src/components/editor-v2/utils/edgeUtils.ts` lines 9-14, 136-150, 540-563, 1355-1720, 2210-2232, 2405-2445
- `/Users/alfonso/jjodel-w-treeanchor/frontend/src/components/editor-v2/utils/handlePosition.ts` (whole, 339 lines)
- `/Users/alfonso/jjodel-w-treeanchor/frontend/src/components/editor-v2/components/DynamicHandles.tsx` lines 236-275, 325-384
- `/Users/alfonso/jjodel-w-treeanchor/frontend/src/components/editor-v2/utils/approachSideSwitch.ts` lines 36-66, 120-175
- `/Users/alfonso/jjodel-w-treeanchor/frontend/src/components/editor-v2/edges/UnifiedEdge.tsx` lines 440-474
- `/Users/alfonso/jjodel-w-treeanchor/frontend/src/components/editor-v2/utils/__tests__/treeConnector.test.ts` lines 1-40 and the `it(` index
- `/Users/alfonso/jjodel-w-treeanchor/frontend/src/components/editor-v2/utils/__tests__/approachSideSwitch.test.ts` lines 112-136
- `/Users/alfonso/jjodel-w-treeanchor/frontend/node_modules/@xyflow/react/dist/esm/index.mjs` lines 3313-3334 (`updateNodeInternals`), `@xyflow/system/dist/esm/index.mjs` lines 1370-1387, 1420-1438 (React Flow 12.10.2, system 0.0.76)
- `docs/claude-code-log-archive.md:39129-39130` (the 2026-08-27 entry), `git show 45a83df9a` (useTreeLayout hunk)

## 3. Findings

### 3.1 Where the branch starts (H1), read

`useTreeLayout.ts:155-157`:
> `const anchor = treeBranchAnchor(box, sourceSide);`
> `branches.push({ childX: anchor.x, childY: anchor.y, childBottom: box.y + box.height, edgeId: edge.id });`

`edgeUtils.ts:1422-1426`:
> `x: box.x + box.width / 2,`
> `y: side === 'top' ? box.y : box.y + box.height,`

The centre is a decision, not an accident. `docs/claude-code-log-archive.md:39129` (the 2026-08-27 prompt):
> «(2) Il ramo verticale di ogni sottoclasse deve partire dal centro del lato superiore del box (`nodeX + nodeWidth/2`, `nodeY`) ...»

and `:39130` says «`computeHandlePositionForNode` non serve piu'» (commit `a207f1bbe`, «anchor branches on child centres»). Today's request reverses that decision (Q2). Its header comments were not updated: `handlePosition.ts:5-9`, `:143-147` and `:300-310` still say that useTreeLayout lands the branch on the handle through `computeHandlePositionForNode`. A `command grep -rn` over `frontend/src` finds no caller of that function in useTreeLayout; its only production caller is `edgeLanes.ts:363,367`. Positive control: the same command finds `treeBranchAnchor` at `edgeUtils.ts:1422`.

### 3.2 The dot and how to read it cheaply (H2), read

`DynamicHandles.tsx:250-259` places every handle of a side with the shared helpers:
> `map.set(side, computeSidePositions(computeSideEndpoints(edges, nodeId, side), nodePositions));`

`computeSidePositions` (`handlePosition.ts:291-292`) gives each endpoint a uniform slot:
> `ordered.forEach((e, k) => result.set(key(e), (k + 1) / (N + 1)));`

React Flow then measures the drawn handle with `updateNodeInternals`, called from `DynamicHandles.tsx:376-381` after a double rAF. It draws every edge from that measure, `@xyflow/system` `getEdgePosition` (index.mjs:1370-1372):
> `const sourceHandleBounds = sourceNode.internals.handleBounds || toHandleBounds(sourceNode.handles);`

and `getHandlePosition` (index.mjs:1421-1430), top side:
> `const x = (handle?.x ?? 0) + node.internals.positionAbsolute.x;` … `case Position.Top: return { x: x + width / 2, y };`

Reading the anchor therefore costs one lookup: `lookup.get(edge.source).internals.handleBounds?.source`, then a `find` by `edge.sourceHandle`, then the same formula. This is the same number that places the dot and that React Flow hands the edge as `sourceX`. The primary edge already receives it as `sourceX`/`sourceY` (`useTreeLayout.ts:64-65`) but only for itself.

Reactivity caveat, read at index.mjs:3319-3327: `updateNodeInternals` ends with
> `// we always want to trigger useStore calls whenever updateNodeInternals is called` / `set({});`

and changes `s.nodes` only when dimensions change. The tree memo is keyed on `allNodes` (`useTreeLayout.ts:77-79, 163`), so a slot redistribution that moves a sibling's handle without resizing it would leave the branch stale. Phase 2 needs a `useStore` selector that returns a string key of the group's handle anchors. It runs only for grouped inheritance edges, the same gate as `allNodes` today.

### 3.3 `computeTreeConnectorPath` and the obstacles (H3), read and measured

The obstacles reach only the bar search. `edgeUtils.ts:1552-1556`:
> `const barY = findClearBarY(defaultBarY, parentX, parentY, sorted, barLeftX, barRightX, closestChildY, obstacleRects, excludeIds);`

Branches are always straight verticals. `edgeUtils.ts:1607-1609`:
> `? \`M ${child.childX} ${child.childY} L ${child.childX} ${barY} L ${barJoinX} ${barY}\``
> `: \`M ${child.childX} ${child.childY} L ${child.childX} ${barY}\``

Members are skipped. `edgeUtils.ts:1646`: `if (excludeIds.has(obs.id)) continue;`, and `treeExcludeIds` holds the parent and every child (`useTreeLayout.ts:109-117`). Transition is a child of the same tree, so passing the rects cannot see it. Even a non-member obstacle on a branch only moves `barY` inside `[parentY + 15, closestChildY - 15]` (`edgeUtils.ts:1700-1716`), and no bar height takes a vertical out of a box it spans. Measured: (a)+(b) as proposed gives a geometry identical to (a), 66 px inside Transition.

The empty list is an accident of history. `git show 45a83df9a` (2026-03-10, a 168-file commit) replaced `computeTreeConnectorPath(targetX, targetY, branches, nodeRects, treeExcludeIds)` with `[]` when it removed `useObstacleGrid()`. `findClearBarY` has been dormant ever since.

Off-centre starts (measured, (a) without detour) leave the existing logic intact. The bar spans the landing xs, `sorted` reorders by `childX`, and the trunk lands on a bar end when the parent sits outside the span. On the fixture the trunk is `M 457.5 369.5 L 461.5 369.5 L 461.5 208`, so `junction` is null and the elbow is 4 px, exactly as today.

With a detour (prototype (b')), the branch sub-path becomes `[[344.8,1011],[344.8,804],[368,804],[368,369.5]]`: the handle, a jog at mid-height between the child and the blocker, the first clear column (blocker edge + 8 px), then the bar. The registry takes it as it takes any sub-path, through `parsePathSubPaths` → `registerEdgePath(\`${edgeId}__tree_${idx}\`, …)` (`useTreeLayout.ts:183-189`). Line hops come from `getEdgeCrossings` on the same points (`:233`). `treeBusCornerRadius` (`edgeUtils.ts:1462-1470`) rounds every corner of a sub-path of 3 or more points, clamped to half its shortest segment: the two detour corners get 4 px, and the T on the bar is an endpoint, so it stays square. Invariant 3 of the doc comment (`edgeUtils.ts:1493-1496`, «Only the two ends of the bar are elbows») has to name the detour corners. The hit-test route (`edgeUtils.ts:1613`) has to carry the detour points.

The existing avoider is not the right tool. `avoidNodeRects` (`edgeUtils.ts:2441-2442`) on the same branch gives a U with 4 corners, `[[344.8,1011],[344.8,987],[369,987],[369,393.5],[344.8,393.5],[344.8,369.5]]`, and returns its input unchanged above `AVOID_MAX_RECTS = 10` (`edgeUtils.ts:2194`). UnifiedEdge also skips it on purpose for grouped inheritance, at `UnifiedEdge.tsx:465`: `if (isInheritance && isGrouped) return spreadPoints;`.

### 3.4 Reproduction, scene 1 (measured on `d70419913`, probe of this phase)

Boxes from the screenshot: MgaObject (323, 50, 277×158), Transition (83, 531, 277×66), StateMachine (137, 1011, 277×66). Handles come from `computeSidePositions` on the edge set. The screenshot's dot at x ≈ 345 needs 3 endpoints on StateMachine.top, the inheritance at 3/4 and `transition` at 2/4. The fixture therefore adds an assumed third reference whose partner is Transition. Without it (N=2) the dot sits at 321.7 and `transition` at 229.3, and today's branch does not overlap `transition`. The `transition` route (`computeManhattanPath`) snaps straight at x = 271.6, from y 1011 to 597. Overlap counts parallel runs within 6 px.

| Variant | SM branch start | Overlap with `transition` | Inside Transition |
|---|---|---|---|
| today | (275.5, 1011) | 414 px | 66 px |
| (a) handle | (344.75, 1011) | 0 | 66 px |
| (a)+(b) as proposed | (344.75, 1011) | 0 | 66 px |
| (a)+`avoidNodeRects` | (344.75, 1011) | 0 | 0 (U, 4 corners) |
| (a)+(b') detour | (344.75, 1011) | 0 | 0 |

The (a)+(b') sub-paths are identical when the input order is reversed (determinism).

### 3.5 Reproduction, scene 2 (measured)

StateMachine (0, 0, 134×66) above-left, State (60, 300, 180×66). Edges: `state`, StateMachine.bottom → State.top, and `stateMachine`, State.top → StateMachine.right. Routes come from `computeManhattanPath`; crossings are perpendicular interior intersections.

| Edge ids | Today: slots on State.top (state / stateMachine) | Today: crossings | Prototype: slots | Prototype: crossings |
|---|---|---|---|---|
| `e_state`, `e_stateMachine` | 120 / 180 | 0 | 120 / 180 | 0 |
| `e_z_state`, `e_a_stateMachine` | 180 / 120 | **1** | 120 / 180 | 0 |

In the crossing case, today's `stateMachine` route is `[[120,300],[120,166.5],[158,166.5],[158,33],[134,33]]`: up, right to a corridor at 158, up, into the right side. That is the shape in the screenshot. The tie is at `handlePosition.ts:277-278`:
> `if (ca !== undefined && cb !== undefined && ca !== cb) return ca - cb;`
> `return byPairStable(a, b);`

and `byPairStable` (`:250-251`) compares edge ids. The approach key does not apply to a direct route, `approachSideSwitch.ts:143-145`:
> `return r.blocked && r.routed && r.routed.length >= 3 ? r.routed : undefined;`

The prototype was a temporary patch of `byGeometry`, reverted with `git checkout` after the run (`git status` clean apart from the untracked probe). It runs only on a tie of `coordOf`. It reads the partner side from `endpointRoutes` (`handlePosition.ts:140`), which every `computeSideEndpoints` array carries, and projects the partner box from `nodePositions`. On a horizontal side, a left or right end counts as the partner's left or right edge and a top or bottom end as its centre; on a vertical side, the same with y. The result scored 0 crossings in both id orders (lines above), through the real `computeSidePositions`.

Facing-sides alignment is kept: two edges between the same facing sides project to the same partner-side midpoint, so they still fall to the pair-stable id. The partner's handle was not used, on purpose: it depends on the partner side's own order, and the two orders would then depend on each other.

### 3.6 Effect on existing tests (measured)

- Item 1: `command grep -n "computeTreeConnectorPath("` over `treeConnector.test.ts` and `edgeUtils.test.ts` lists 31 calls, a complete list under the `head -n 40` cap, and none passes `obstacleRects`. No test file imports `useTreeLayout`: the same grep finds it only in comments of `edgeUtils.test.ts:11` and `handlePosition.test.ts:27`. Positive control: the same grep finds `computeTreeConnectorPath` in `treeConnector.test.ts`. A detour that runs only when rects are passed leaves the 40-odd tree tests unchanged by construction. `treeBranchAnchor` stays as the fallback, so its 5 tests at `treeConnector.test.ts:145-180` stay valid.
- Item 2, patched `computeSidePositions`: run on 16 files, namely handlePosition, edgeLanes, approachSideSwitch, portDistribution, edgeUtils, edgeRouting, nodeAvoidance, useAutoAnchor, useAutoAnchorSubscription, treeConnector, dynamicHandlesOwnEdges, arcGeometry, unmeasuredNodes, bundleSpread, irEdgeEndsRender and irElkPorts. Result: 256 passed, 3 failed, all 3 in `approachSideSwitch.test.ts`:
  - `:124-128` table rows `[140, 1, 1]` and `[170, 3, 1]`: `expect(total).toBe(expected)` gets 0 for both (`toBeLessThanOrEqual(today)` holds);
  - `:135` `expect(render(g40.edges, g40.pos).total).toBe(1213)` gets 1204.
  Each is an exact pin that the patch beats. No assertion gets worse. Log: `.agent-logs/probe-tie-20261210-163541.log` (gitignored).

### 3.7 Cost (measured, step 5)

Per call, median of 21 runs × 200 calls, in vitest on the Mac. "today" is `computeTreeConnectorPath` on centre anchors with `[]`; "prototype" is handle anchors from a Map plus (b'), which calls the connector twice.

| Scene | today | prototype | cold today / prototype | detoured branches |
|---|---|---|---|---|
| fixture (2 children) | 1.0 µs | 5.1 µs | 26.8 / 23.5 µs | 1 |
| 10 children, 2 rows | 3.1 µs | 16 µs | 29.6 / 39.8 µs | 5 |
| 40 nodes (1 + 10 + 29) | 3.0 µs | 24.7 µs | 5.2 / 160.8 µs | 5 |

The bench leaves out the React Flow `handleBounds` read and the reactivity selector, because the probe has no store. Phase 2 benches them in the hook-free helper.

## 4. Design for Phase 2 (pending the GO)

1. `edgeUtils.ts`. A pure helper turns `positionAbsolute`, `handleBounds.source` and a handle id into the anchor, with React Flow's formula for top and bottom; the centre (`treeBranchAnchor`) stays as the fallback. `TreeBranch` gets an optional `childId` (Rule 11: optional only). In `computeTreeConnectorPath`, each branch that rises to the bar (`childY > barY`) and whose vertical hits a rect is detoured. The rect must be neither its own child nor an excluded non-child, and siblings count. The detour takes a jog at mid-height between the child and the lowest blocker, and the nearer clear column at blocker edge ± 8 px. With no clear column the branch stays straight, as today. The bar spans landing xs, as now. The hit-test path carries the detour. `barY` is computed from the real child ys.
2. `useTreeLayout.ts`. The anchor comes from the handle with the centre as fallback, and `childId` is passed. The obstacle rects come from `allNodes` (`getNodeRect`, filtered with `occupiesCanvas`, as `UnifiedEdge.tsx:467-470`) instead of `[]`. A `useStore` selector returns the handle-anchor key of the group as a reactivity source (§3.2).
3. `handlePosition.ts`. The tie-break of §3.5. The stale header comments of §3.1 are corrected where they describe useTreeLayout.
4. Tests, all new files: `treeBranchAnchorHandle.test.ts` for item 1 and `partnerSideTieBreak.test.ts` for item 2. They cover acceptance points 1-3 and 5, and the 0-crossings case of item 2 in both id orders.
5. Untouched: `portDistribution.ts`, `approachSideSwitch.ts`, side choice, `DynamicHandles.tsx`, `UnifiedEdge.tsx`, VersionFixer.

Files: `edgeUtils.ts`, `useTreeLayout.ts`, `handlePosition.ts`, the 2 new tests, plus `approachSideSwitch.test.ts` if Q1 is accepted. That makes 6, over Rule 19, so the GO confirms the list.

## 5. Risks

- Passing rects also wakes `findClearBarY`, dormant since 2026-03-10. A non-member node across the bar or the trunk now moves the bar inside its range; when no position is clear, the bar falls back to today's value after the full search, which is the cold 160 µs above. Q3.
- Handle anchors move one double-rAF after a redistribution, the same lag the edges themselves have. Without the selector, they move only on the next node change.
- Item 2 changes the drawn slot of every tie where the two ends meet the partner on different sides, in every view that uses `computeSidePositions` (DynamicHandles, edgeLanes). Grid 40: 9 fewer crossings, and no measured case gets worse.
- Branch detours add corners to the tree, so the orthogonal look holds but the «only bar ends are elbows» rule becomes «bar ends and detour corners».
- The scene-1 fixture assumes a third endpoint on StateMachine.top (§3.4). The real model was not opened in this phase.

## 6. Acceptance tests (Phase 2)

1. The StateMachine branch starts at the handle anchor (344.75, 1011) given `handleBounds`, and at the centre with none.
2. Overlap within 6 px with `transition` = 0.
3. Length of the tree inside Transition's rect = 0.
4. Existing tree and routing tests pass unmodified, except the 3 pins of Q1 if accepted.
5. Determinism: the same geometry under reversed branch and edge order.
6. Item 2: 0 crossings between `state` and `stateMachine` for both id orders.

## 7. Questions

1. Item 2 lowers three exact pins in `approachSideSwitch.test.ts` (`:124-128` rows x=140 and x=170, 1 → 0; `:135`, 1213 → 1204): may Phase 2 update those three values, and nothing else in that file? Recommended: yes, tightening them to the new counts, since the patch beats every one of them and makes no case worse.
2. The centre anchor was Alfonso's explicit request of 2026-08-27 (`a207f1bbe`): does today's request replace it for every tree, or only when the handle is off-centre because references share the side? Recommended: every tree. With the side to itself, the inheritance gets 1/2, so a lone branch still starts at the centre.
3. Should the rects also drive the dormant `findClearBarY`, or only the branch detours? Recommended: only the detours, through an explicit option, which leaves the bar exactly as verified today. Waking the bar search can be its own lane.
4. Confirm the 6-file list of §4 (Rule 19). Recommended: confirm.
