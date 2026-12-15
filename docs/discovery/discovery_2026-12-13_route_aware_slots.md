# Discovery — route-aware slot order: crossings at the node after auto-layout

- Prompt-ID: P-2026-12-13-2327, Phase 1 (read-only, prototype uncommitted)
- Prompt file: `docs/prompts/claude_2026-12-13_2327_*`
- Sessions: 561ce07b-c7e4-4328-b2c1-a143b14e62a2 (steps 1-4, stopped at the context ceiling), 6a1d028a-9ba6-4f9a-847c-5fc72d9dba34 (continuation, 2026-12-14)
- Tree: `~/jjodel-w-routeslot`, branch `route-aware-slots`, HEAD `1a5f4e242`
- Executor model: Opus 5.5 (claude-opus-5-5)
- This report is a set of hypotheses with evidence, not a definitive reference. Every count below was measured on HEAD `1a5f4e242` plus the uncommitted prototype described in §5.

## 1. Goal

Alfonso's crops of Tiny after the toolbar Auto layout show edges that cross at a node where swapping the two slots on that side would remove the crossing. Measure these "node crossings", test the chat's hypothesis on their cause, design and prototype the smallest fix, and measure it on the probe scenes and the 40-node grid.

## 2. Hypotheses under test

1. **H1** — Slot order on a side follows the partner node's position (approach key or partner centre), while the drawn path's first turn goes the other way after auto-layout: the slot is chosen for one direction and the line leaves in the other. **Holds** for the one reproduced case (§4.2).
2. **H2** — `nodeLocalSideSwaps` (P-2026-12-10-2250) should already catch these. **Falsified**: it never trades slots on the same side, and it is not reached above the 10-node cap (§4.3).
3. **H3** — Cases 1 (Program bottom, `vars`/`body`) and 3 (If `then`/`else` to Stmt) reproduce on a Tiny metamodel built from the repo fixtures. **Falsified on the fixtures tried** (§4.1): they depend on Alfonso's own Tiny project layout.
4. **H4** — A post-routing swap pass removes node crossings without regressing any grid count. **Holds offline** with the post-lane variant and the near-parallel guard (§5); **not measured on the page**.

## 3. Files read (full paths)

- `frontend/src/components/editor-v2/utils/handlePosition.ts` (`computeSidePositions`, line 222 in the prototype tree)
- `frontend/src/components/editor-v2/utils/approachSideSwitch.ts` (geometry cap, `nodeLocalSideSwaps`, `distributeWithApproachSwitch`)
- `frontend/src/components/editor-v2/utils/edgeLanes.ts` (`laneEdgesFromLayout`, `computeLaneShifts`, `setLaneShifts`)
- `frontend/src/components/editor-v2/utils/edgeUtils.ts` (`avoidNodeRects`, A* avoidance)
- `frontend/src/components/editor-v2/components/DynamicHandles.tsx` (`sidePositionsBySide` memo)
- `frontend/src/components/editor-v2/EditorV2.tsx` (`applyDistribution`)
- `frontend/src/components/editor-v2/utils/__tests__/overlapAudit.ts` (audit scenes, `render`)
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/tiny2.ebnf` (source of the `tiny2ebnf` scene)
- `frontend/scripts/probe/_tmp_elk_routes_after_layout.ts` (P-2026-12-13-2021 probe, model for the new one)

## 4. Findings

### 4.1 Measurement on the page (measured, port 3095, toolbar Auto layout, warm)

Probe: `frontend/scripts/probe/_tmp_route_slots.ts` (gitignored). Snapshots and logs in `~/.jjodel-lanes/P-2026-12-13-2327/`. Positive control: `/tmp/rs-scripts/xlist.mjs` lists every crossing with its nearest node; it lists the tiny2 Decl crossing that the counter reports.

Columns: nodeX (24 px band, same node and side) / x (edge-edge crossings) / xT (crossings with inheritance trees) / onTree / nearTree / col / body.

| scene | n / e | nodeX | x | xT | onTree | nearTree | col | body |
|---|---|---|---|---|---|---|---|---|
| tinyExpr | | 0 | 1 | 3 | 0 | 0 | 0 | 0 |
| tinyStmt | | 0 | 0 | 3 | 0 | 0 | 0 | 0 |
| tiny | | 0 | 0 | 5 | 2 | 0 | 0 | 0 |
| tiny2 (hand-made form 2) | | 0 | 3 | 7 | 0 | 0 | 0 | 0 |
| tiny2ebnf (EBNF-derived) | 15 / 26 | 0 | 2 | 7 | 0 | 0 | 0 | 0 |
| fsm | | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| petri | | 0 | 5 | 3 | 0 | 0 | 0 | 0 |

grid40 cannot be read on the page: the canvas is virtualised (7-12 nodes rendered); it is measured offline only.

- **Case 2 reproduced** twice: on tiny2 and on tiny2ebnf. On Decl top, `init` (Decl→Expr) sits at slot x 461 and `var` (VarRef→Decl) at x 415 (tiny2); partner centres Expr 550, VarRef 446, so the slots follow the partners. `init` exits left (x 367, round the other nodes into Expr's left side) and crosses `var` **28 px** above Decl (xlist: `Decl->Expr X VarRef->Decl at 403,1052 nearest Decl 28.0px` on tiny2ebnf). It falls outside the prompt's 24 px band, hence nodeX 0; it is caught by the segment gate (crossing on segment 1 or 2 from the shared end on both paths, the `SWAP_SEGS = 2` rule, `approachSideSwitch.ts:317`). A swap removes it (§5).
- **Case 1 not reproduced**: on tiny2 and tiny2ebnf Program's `body` leaves from its right side; no Program crossing is listed.
- **Case 3 not reproduced**: the only If crossing is `If->Stmt X Stmt/tree_3`, 99 px from Stmt, not near a shared side. Cases 1 and 3 depend on the layout of Alfonso's own Tiny.
- The tiny2ebnf import failed in session 1 (no canvas) because abstract classes came after their subclasses in the generated ecore; with abstract classes first it imports (15 nodes, 26 edges).

### 4.2 Why the slot follows the partner (read + measured)

- Above the cap, geometry is off: `approachSideSwitch.ts:42` `const MAX_OBSTACLES = 10;` and `approachSideSwitch.ts:100-101` `g = nodes.size > MAX_OBSTACLES` / `? NO_GEOMETRY`. With `NO_GEOMETRY` the approach run and coordinate are undefined, and `computeSidePositions` orders the slots by the partner centre. Tiny full (14-16 nodes) is above the cap, yet its drawn path is still A*-avoided (`avoidNodeRects`) and lane-shifted, so the first turn is decided after, and independently of, the slot order.
- The drawn path is fixed in `EditorV2.applyDistribution` (`EditorV2.tsx:1524`) and then by `setLaneShifts(computeLaneShifts(laneEdgesFromLayout(` (`EditorV2.tsx:1599`). Slot order is computed before either and never sees them.

### 4.3 Why `nodeLocalSideSwaps` did not fire (read)

- It trades sides, never slots: `approachSideSwitch.ts:371` `if (sides.get(a.id)![endA] === sides.get(b.id)![endB] || pinned(a, endA) || pinned(b, endB)) continue;`. Every node crossing here is between two edges on the same side.
- It is not reached above the cap: `approachSideSwitch.ts:422` `if (!nodePositions || !approachEnabled(nodePositions)) return first;`.
- It reads side-centre routes, not the drawn polylines.

### 4.4 A swap that changes no handle id does not redraw (read)

`DynamicHandles.tsx:263` `}, [edgeTopologyKey, nodeId]);` closes the `sidePositionsBySide` memo (`DynamicHandles.tsx:243`). A slot swap leaves the topology key unchanged, so the dots would not move without a revision counter in the deps.

## 5. Prototype (uncommitted) and before/after

- `frontend/src/components/editor-v2/utils/routeSlotSwaps.ts` (new): reads the drawn polylines, finds same-side pairs crossing within 2 segments of the shared node, registers their slot swaps, rebuilds once, and keeps the batch only when the scene score improves; otherwise tries up to 4 pairs one at a time under the same guard.
- `frontend/src/components/editor-v2/utils/handlePosition.ts` (+25): module registry `setSlotSwaps` / `slotSwapsRevision` (lines 145, 150), applied by `computeSidePositions` after ordering.
- Guard (final): keep when `col` does not rise, `near` (parallel segments 1.5 ≤ d < 16 px sharing > 6 px) does not rise, and `x + col` strictly drops. Session 1 had no `near` term: grid10 near went 6 → 8. With it, grid10 is untouched.
- Rejected: per-pair scoring alone (grid40 col 223 → 233/234, a swap moves other edges' lanes); reading `laneEdgesFromLayout` output (pre-lane) instead of the post-lane polylines (finds 0 pairs on grid20 and regresses grid40, below).

Offline replay (`frontend/src/components/editor-v2/utils/__tests__/_tmp_routeSlotsReplay.test.ts`, uncommitted; page scenes rebuilt from the page snapshots, audit scenes through `overlapAudit.render`). Measured 2026-12-14, `replay3_post.json` / `replay3_pre.json`.

Columns: nodeXseg / x / col / near (before ⇒ after). onTree, nearTree, anchor and body are unchanged in every scene; the 24 px nodeX is 0 everywhere, before and after.

| scene | post-lane (adopted) | pairs | pass ms | pre-lane (rejected) |
|---|---|---|---|---|
| page:tiny2 | 1/3/0/0 ⇒ 0/2/0/0 | 1 | 8.6 | same |
| page:tiny2ebnf | 1/2/0/0 ⇒ 0/1/0/0 | 1 | 18.3 | same |
| page:petri | 1/6/0/1 ⇒ 0/5/0/0 | 1 | 6.5 | unchanged |
| page:tiny, tinyExpr, tinyStmt | unchanged | 0 | ≤ 5 | unchanged |
| audit:tiny | 1/12/1/6 ⇒ 0/11/1/6 | 1 | 9.1 | same |
| audit:automaton | 1/2/0/0 ⇒ 0/1/0/0 | 1 | 2.7 | same |
| audit:p12sw | 1/3/0/0 ⇒ 1/2/0/0 | 1 | 14.2 | same |
| audit:grid10 | 1/62/9/6 ⇒ unchanged | 0 | 27.7 | unchanged |
| audit:grid20 | 14/420/55/79 ⇒ 12/417/55/79 | 3 | 72.1 | unchanged (0 pairs) |
| audit:mm30 | 6/119/22/11 ⇒ 4/114/22/11 | 4 | 66.9 | 5/117/22/9 |
| audit:mm40 | 5/112/15/16 ⇒ 2/109/14/16 | 4 | 87.9 | unchanged |
| audit:grid40 | 25/1660/223/170 ⇒ 23/1653/223/170 | 4 | 198.4 | **24/1659/224/171 (regresses col and near)** |

No count rises in any scene with the post-lane variant. Every other audit scene is unchanged.

## 6. Costs

- Page, baseline only (Auto layout settle / long tasks, ms): tiny cold 522/0, warm 63/0; tiny2 cold 768/114, warm 319/0; tiny2ebnf cold 1096/130, warm 120/55; grid40 cold 1729/145, warm 1081/739. Drag frame p50 16.7 ms everywhere, max 17.7-66.9.
- Pass, offline: 2-18 ms on Tiny-size scenes; grid20 72 ms, mm40 88 ms, grid40 198 ms in this run (43 ms on grid40 in session 1's run without the near term: one rebuild more per single trial, plus run-to-run variance). Every offline rebuild redoes the distribution, which the app would not.
- **Owed in Phase 2**: the page measurement with the pass wired in (cold, warm, drag frame), as decided in the chat at 2026-12-14 00:03.

## 7. Proposal (Phase 2)

Wire the post-lane pass into `EditorV2.applyDistribution` after `computeLaneShifts` and before `setLaneShifts`, bounded to one batch plus at most 4 single trials, guard as in §5. The rebuild there reuses the routed paths, not the distribution.

Files Phase 2 would touch (five, the Rule 19 limit; none in CLAUDE.md §3.2, no `portDistribution.ts`):

1. `frontend/src/components/editor-v2/utils/routeSlotSwaps.ts` (new; drop the `RS_NOCOL` experiment switch)
2. `frontend/src/components/editor-v2/utils/handlePosition.ts` (swap registry and its application in `computeSidePositions`)
3. `frontend/src/components/editor-v2/components/DynamicHandles.tsx` (`slotSwapsRevision()` in the `sidePositionsBySide` deps, §4.4)
4. `frontend/src/components/editor-v2/EditorV2.tsx` (call site)
5. a vitest under `frontend/src/components/editor-v2/utils/__tests__/` on the case 2 fixture (fails today, passes after)

Cheaper alternative considered: feeding the first-turn direction back into the approach key. It needs the drawn path before the slots are placed, which is circular (the path depends on the slot), and above the 10-node cap the approach key is not computed at all. Rejected.

## 8. Risks

- Cost on big scenes: up to 6 rebuilds per Auto layout; grid40 offline 198 ms. If the page number is too high, a node-count cap (as `MAX_OBSTACLES` does) is the fallback.
- The registry is module state keyed by edge id and side: stale entries after edits must be cleared on every distribution (the pass calls `setSlotSwaps([])` first).
- A swap can move other edges' lanes; the scene-wide guard is what prevents regressions, so it must stay scene-wide, not per pair.
- Cases 1 and 3 are unmeasured: the fix is shown to work on case 2 only.

## 9. Questions for Alfonso

1. Node crossing definition: keep the segment gate (crossing on segment 1 or 2 from the shared end), since the 24 px band misses the one reproduced case at 28 px?
2. Can the project file of your Tiny (or the layout of the three crops) be shared, so cases 1 and 3 can be measured?
3. GO for the five-file Phase 2 scope of §7, `DynamicHandles.tsx` included?

```findings
{"id":"P-2026-12-13-2327#F1","hypothesis":"Above 10 sized nodes approach geometry is off, so slots follow the partner centre","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/utils/approachSideSwitch.ts","blob":"bc1f1dcda0dcf279831ad7e33bca899b58de7d51","lines":"42"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/approachSideSwitch.ts","blob":"bc1f1dcda0dcf279831ad7e33bca899b58de7d51"}],"quote":"const MAX_OBSTACLES = 10;"}
{"id":"P-2026-12-13-2327#F2","hypothesis":"nodeLocalSideSwaps never swaps two edges on the same side","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/utils/approachSideSwitch.ts","blob":"bc1f1dcda0dcf279831ad7e33bca899b58de7d51","lines":"371"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/approachSideSwitch.ts","blob":"bc1f1dcda0dcf279831ad7e33bca899b58de7d51"}],"quote":"if (sides.get(a.id)![endA] === sides.get(b.id)![endB] || pinned(a, endA) || pinned(b, endB)) continue;"}
{"id":"P-2026-12-13-2327#F3","hypothesis":"The side-switch pass returns early above the cap","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/utils/approachSideSwitch.ts","blob":"bc1f1dcda0dcf279831ad7e33bca899b58de7d51","lines":"422"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/approachSideSwitch.ts","blob":"bc1f1dcda0dcf279831ad7e33bca899b58de7d51"}],"quote":"if (!nodePositions || !approachEnabled(nodePositions)) return first;"}
{"id":"P-2026-12-13-2327#F4","hypothesis":"A slot swap that keeps handle ids does not recompute the dots in DynamicHandles","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/components/DynamicHandles.tsx","blob":"96a45a6fa4e56851e5d972a99d5c8b1e0a4991f7","lines":"263"}],"depends_on":[{"path":"frontend/src/components/editor-v2/components/DynamicHandles.tsx","blob":"96a45a6fa4e56851e5d972a99d5c8b1e0a4991f7"}],"quote":"}, [edgeTopologyKey, nodeId]);"}
{"id":"P-2026-12-13-2327#F5","hypothesis":"Lane shifts are set after the slot order, in applyDistribution, so slot order cannot see the drawn path","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"592d65abb6ab0b699e26fd32703cf1159f9e5cec","lines":"1599"}],"depends_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"592d65abb6ab0b699e26fd32703cf1159f9e5cec"},{"path":"frontend/src/components/editor-v2/utils/edgeLanes.ts","blob":"48d7ec6152d96d2d1ebee2deafc399d0a0c87ae8"}],"quote":"setLaneShifts(computeLaneShifts(laneEdgesFromLayout("}
```
