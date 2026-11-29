# Discovery — the stale-children frame at a viewpoint switch

- Prompt-ID: P-2026-11-28-2100 (prompt in chat C-2026-11-27-2037; ticket of P-2026-11-28-1726 in `docs/log-inbox/dcn.md`)
- Sessions: 8029de30-3923-44fc-868b-85daffa83ab1 (measurements), continued after its context ceiling by a second `lane-run` session (analysis of the statechart run, report)
- Tree: `/Users/alfonso/jjodel-w-vpswitch`, branch `vp-switch`, HEAD `955a3b63c`; every measurement below ran on that HEAD with no tracked change
- Executor: Opus 5.5 (`claude-opus-5-5`)
- Lane: discovery, read-only, critical zone

This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream re-reads the real files.

## Goal

Explain, with measurements, the frame in which a layout container (Drone, on the drone fixture) is painted around children still at the previous viewpoint's positions after a viewpoint switch, say who else is affected, and propose at most three fixes with one recommendation.

## Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | In the first frame the children's sizes are stale (R-GV-21 reads stale DOM boxes) | **Falsified** (measured): sizes are already the new viewpoint's, in the DOM and in the child-size registry |
| H2 | In the first frame the children's positions are stale | **Holds** (measured): React Flow `position` still carries the old layout key's record |
| H3 | The container's size is carried over from the previous viewpoint | **Falsified** (measured): it is recomputed in the new viewpoint, from the stale positions |
| H4 | The stale frame is specific to leaving «DCN class diagram» | **Falsified** (measured): it appears on every switch where a child of a layout container has a different record under the two layout keys (DCN both directions, BPMN, Statechart) |
| H5 | The rekey patch of `useJjomSync` lands after the first paint of the new viewpoint | **Holds** (measured): its flush rAF is scheduled inside the click task and runs after the painted commit |

## Files read

- `/Users/alfonso/jjodel-w-vpswitch/frontend/src/components/editor-v2/hooks/useJjomSync.ts`
- `/Users/alfonso/jjodel-w-vpswitch/frontend/src/components/editor-v2/sync/vertexSnapshot.ts`
- `/Users/alfonso/jjodel-w-vpswitch/frontend/src/components/editor-v2/EditorV2.tsx` (windows around the lines cited)
- `/Users/alfonso/jjodel-w-vpswitch/frontend/src/components/editor-v2/Toolbar.tsx` (403-431)
- `/Users/alfonso/jjodel-w-vpswitch/frontend/src/components/abstract/tabs/EditorSwitch.tsx` (159, 269)
- `/Users/alfonso/jjodel-w-vpswitch/frontend/src/components/editor-v2/viewpoint/ir/useIRContainment.ts` (110, 189-298)
- `/Users/alfonso/jjodel-w-vpswitch/frontend/src/components/editor-v2/viewpoint/ir/irContainment.ts` (600-770)
- `/Users/alfonso/jjodel-w-vpswitch/frontend/src/components/editor-v2/viewpoint/ir/irContainerContent.ts` (144-161)
- `/Users/alfonso/jjodel-w-vpswitch/frontend/scripts/probe/partition-first-frame.ts` (32-93, the DCN views)
- `/Users/alfonso/jjodel-w-vpswitch/docs/decisions.md` (R-GV-19..R-GV-23)
- `/Users/alfonso/jjodel-w-vpswitch/docs/ratifiche/claude_2026-11-28_layer_impact_partition_first_frame.md`
- `/Users/alfonso/jjodel-w-vpswitch/docs/discovery/discovery_2026-11-28_ir_partition_first_frame_fix.md`
- `/Users/alfonso/jjodel-w-vpswitch/docs/log-inbox/dcn.md` (the 1726 entry and ticket)

## Method (measured)

A throwaway probe (gitignored `frontend/scripts/smoke/_tmp_vpswitch*.ts`, run through `lane-run probe` on port 3149, one run at a time, vite stopped by lane-run; deleted before this commit, `git status --short --ignored | grep _tmp` empty afterwards) drove the real app in a browser and recorded, from the click on the viewpoint picker:

- a rAF sampler of the DOM box of every vertex by id (one sample per painted frame);
- a subscription to the React Flow store (per-node `position`, `measured`);
- a subscription to Redux `state.viewpoint`;
- a MutationObserver on the canvas, a long-task observer;
- a `requestAnimationFrame` wrapper that tags each callback with its scheduling stack (`jjomSync` when scheduled from `useJjomSync`, `EditorV2` otherwise);
- the child-size registry (`childSizeOf`) at each frame.

Fixtures: `~/jjodel-demo-exports/dcn/dcn-drone.jjodel`, `gv-bpmn.jjodel`, `gv-statechart.jjodel`. «DCN class diagram (probe)», BPMN «Plain (probe)» and Statechart «plain» are exclusive viewpoints the probe created for the run; the BPMN and Statechart ones received shifted records (+400,+300) under their own key via `syncPositionBatchToJjom` so the two keys differ. Times are `performance.now()` ms of the page.

## Findings

### 1. What is stale (measured)

DCN, «DCN class diagram» → «DCN class diagram (probe)». Records exist only under the start key (Charging 76,182.5; seed of the target 1560,280).

- Click task t 765–968: one long task of 203 ms. Inside it, the RF store updates at 851.7 (Drone relaid out, children at old positions, Charging `measured` 500×120 = the old viewpoint's) and at 921.7 (Drone 60,16 after the R-GV-19 content). Commit at 967.8.
- First painted frame after the switch, t 978.8 (run 2; 969.9 in run 1): Drone 60,15.5 **1265×977**, Mode 1265×850; children at the **old key's positions** (Charging 76,182.5) but at the **new sizes** in the DOM and in the registry (552×101, 560×83, 349×120, 209×56).
- RF store at 1048.4: children at the new positions (seed), `measured` new. Frame 1168.4 (run 1: 1133.9): Drone 44,60 **2992×576**, settled. The stale frame is visible for about 165–190 ms.

So, per value:

| Value | Stale in frame 1? | Where it comes from |
|---|---|---|
| Child RF `position` | **yes**, old key's record | `rfNodeCache` of `useJjomSync`, patched only in the deferred flush: `useJjomSync.ts:1434-1435` `? rekeyedNode(cached, elementSnapshots.get(id), layoutKey) : null;` queued and pushed by `scheduleFlush()` at `useJjomSync.ts:1597`, whose body runs in `requestAnimationFrame` at `useJjomSync.ts:325` |
| Child size used by the layout | no | registry first, `irContainment.ts:603-604` `const r = read?.(n.id);` / `if (r) return { w: r.w, h: r.h };`, filled before paint by `useChildSizeReading` (`irContainerContent.ts:146-149`, `publishChildSize(vertexId, { w: el.offsetWidth, h: el.offsetHeight })`) — R-GV-21 |
| Child RF `measured` | yes (old viewpoint's) | React Flow store, but unused while the registry has a value (`irContainment.ts:606`, fallback only) |
| Container size | recomputed, wrong | derived in `applyContainerLayout` from the stale positions: `irContainment.ts:751` `return o ? { x: n.position.x + o.x, y: n.position.y + o.y } : n.position;` and `nodeBox` `irContainment.ts:763-765` |

The ticket's "children's boxes are stale" is half right: their boxes are at stale **positions**, with fresh **sizes**.

### 2. Why it is stale (measured + read)

Order of events at a switch from the toolbar picker:

1. `Toolbar.tsx:423` `activateViewpoint(vpId || null);` and `Toolbar.tsx:426` `onTabViewpointChangeRef.current?.(vpId || null);` → `EditorSwitch.tsx:269` `onViewpointChange={setTabViewpointId}` → the tab's `viewpointId` prop of EditorV2 changes. The canvas follows the **tab** viewpoint: Redux `state.viewpoint` changed only later (measured t 1350–1430 on DCN), after the stale frame.
2. In the same render, `useJjomSync` selects the new key: `useJjomSync.ts:1179-1180` `const layoutKeyIn = (state: DState): string => viewpointId === undefined` / `? getLayoutKeyOf(state) : getLayoutKeyFor(state, viewpointId);`, `elementSnapshots` under it (`:1181-1182`), `layoutKey` (`:1186`).
3. Also in that render, `useIRContainment` (`EditorV2.tsx:1820` `const irContainment = useIRContainment(stableNodes, stableEdges, viewpointId);`) recomputes its decoration memo (`useIRContainment.ts:189`) for the new viewpoint, calling `applyContainerLayout(outNodes, model, state.idlookup, ...getLayoutKeyFor(state...` (`useIRContainment.ts:245`) on `stableNodes`, i.e. on the `nodes` state of `useNodesState` (`EditorV2.tsx:522`), which still holds the old positions. The result reaches `<ReactFlow nodes={rfNodes}>` (`EditorV2.tsx:1903`, `:5341`) and is committed at 967.8, painted at 978.8.
4. The incremental sync effect is a `useEffect` (`useJjomSync.ts:1319` `useEffect(() => {`), so it runs after that commit; it detects the key-only change and builds `rekeyedNode` (`useJjomSync.ts:1434-1435`, `sync/vertexSnapshot.ts:283` `export function rekeyedNode<N extends { type?: string }>(cached: N, vertex: any, layoutKey: string): N {`), but it does not call `setNodes`: it queues a patch and calls `scheduleFlush()` (`:1597`). The comment above the push explains the deferral: `useJjomSync.ts:1532-1534` "Instead of replacing ALL nodes (which triggers re-measurement / of every node → dimension changes → infinite loop), we patch / only what actually changed."
5. The flush rAF was measured scheduled at 863 (inside the click task) and run at 978.9, i.e. in the frame **after** the one that painted the stale layout. Its `setNodes` (`useJjomSync.ts:330` `setNodes(prev => nodeFns.reduce((acc, fn) => fn(acc), prev));`) triggers a second render; the decoration memo recomputes with the right positions; settled frame at 1168.4.

Reload path, for comparison (read + measured in P-2026-11-28-1726): the init effect `useJjomSync.ts:1237` builds every node under the current key and calls `setNodes(rfNodesToSet);` directly (`useJjomSync.ts:1298`), with no rAF and no previous positions, so the first decoration runs on the right positions and R-GV-21 supplies the sizes: first frame correct.

The cause is therefore not in `viewpoint/ir/`: the IR layout does the right computation on the positions it is given, one frame too early. The deferral lives in the sync layer.

### 3. Who else is affected (measured)

| Switch | Records differ between keys? | Stale frame | Settle | jjomSync rAF scheduled → ran |
|---|---|---|---|---|
| DCN «DCN class diagram» → «… (probe)» | yes | t 978.8: Drone 1265×977 around old positions | 1168.4 (≈190 ms) | 863 → 978.9 |
| DCN abstract «Structured» → «… (probe)» | no records under either key | none (f0 → settled) | — | none |
| DCN abstract → «DCN class diagram» | yes | t 1249.5: Mode 44,240 2932×396, Drone 2460,60 200×129, children at seed | 1429.7 (180 ms) | 1016.1 → 1249.9 |
| DCN «… (probe)» → «DCN class diagram» | yes | t 989.4 | 1115.5 (126 ms) | 876.5 → 989.6 |
| BPMN abstract → BPMN | no | none | — | none |
| BPMN «Plain (probe)» → BPMN | yes (+400,+300) | t 863.7: Shop 956×616 (settled 900×360), Sales 926×436, tasks at 700,460 / 900,640 | 914.2 (50.5 ms) | 795.1 → 863.9 |
| Statechart abstract «Structured» → Statechart | no | none (f0 → settled f48 t 978.8 directly) | — | none (only EditorV2 rAFs) |
| Statechart «plain» → Statechart | yes (Idle, Paused, Fetch, Compute +400,+300) | t 911.4: Active 1056×572 (settled 656×272), Running 792×400 (settled 392×120), children at old positions | 961.8 (50.4 ms) | 830.1 → 911.6 |

Conclusion: any switch between two layout keys under which a child of a layout container has different records. Not specific to «DCN class diagram». The duration scales with the cost of the second render (DCN ≈130–190 ms, BPMN and Statechart ≈50 ms). Every vertex whose record differs paints one frame late; the container only makes it visible as a wrong box. Plain vertices outside containers follow the same code path, so they jump one frame late as well (inferred from the code path; not measured separately).

### 4. Fix options

**A. Commit the rekey before paint, in `useJjomSync.ts`.** When the incremental pass is a layout-key change (`prevLayoutKeyRef.current !== layoutKey`), apply the rekey patch in the same commit: run that branch in a `useLayoutEffect` keyed on `layoutKey`, or call `setNodes` synchronously instead of `scheduleFlush()` for that pass only.
- Files: `frontend/src/components/editor-v2/hooks/useJjomSync.ts`.
- Layers: sync layer, canvas v2-flow (Layer Impact Report mandatory, §3.2).
- Fixes: every node on every canvas, IR or not.
- Risk: the rAF coalescing guards against re-measurement loops (`useJjomSync.ts:1532-1534`); the synchronous path runs once per switch, not per measurement, so the loop is not re-opened, but this must be proved. R-GV-19..R-GV-23: the decoration memo runs again in the same task, now with the right positions; the R-GV-21 readings are unaffected.
- Probe: extend `partition-first-frame.ts` with a scene starting from «DCN class diagram» (exact label match: `hasText` matches both «DCN class diagram» and «DCN class diagram (probe)») asserting first painted frame = settled frame ±0.5 px, plus a BPMN «Plain» shifted-record scene; mutation check: revert the fix, both scenes must fail.

**B. Render-time projection in `EditorV2.tsx`.** While the tab's key differs from the key `useJjomSync`'s nodes were built under (exposed by the hook), map the vertices through `rekeyedNode` before `stableNodes`.
- Files: `EditorV2.tsx`, `useJjomSync.ts` (expose the key, read-only).
- Layers: canvas v2-flow; sync read-only.
- Risk: RF nodes differ from the `nodes` state during the window (a drag starting in it reads one and writes the other); another branch in a 5700-line file.
- Probe: same as A.

**C. In `irContainment.ts` only.** At rest, a layout child takes its position from `recOf(layoutKey)` (`irContainment.ts:704`) when it differs from `n.position`, and is patched.
- Files: `frontend/src/components/editor-v2/viewpoint/ir/irContainment.ts`.
- Layers: canvas v2-flow.
- Risk: fixes containers only; contradicts the R-GV-6 / R-GV-17 rule "from where its node is now" (drop before the record write, ELK, anti-bounce). Least scope, worst semantics.
- Probe: same as A, containers only.

Recommended: A — the stale value is produced by the sync layer's rAF deferral, and only A removes it at its source for every canvas.

## Dependencies and risks

- Option A is critical-zone work on `useJjomSync.ts` (Rule 12 does not apply: no creator is wrapped in a TRANSACTION; the change is the timing of a `setNodes`).
- The canvas follows the tab viewpoint, not `state.viewpoint`; a fix keyed on Redux would fire too late (measured 1350–1430 on DCN).
- The run-to-run jitter of the frame times is about ±10 ms (DCN runs 1 and 2); the verdicts do not depend on it.
- Not measured: a switch through the Redux root viewpoint rather than the toolbar picker; nodes outside containers in isolation.

## Throwaway instrumentation

Added and removed in this lane: `frontend/scripts/smoke/_tmp_vpswitch.ts`, `_tmp_vpswitch_views.ts`, `_tmp_vpswitch_all.ts` (probe), `_tmp_lane_vite_3149.config.ts` (lane-run's), all gitignored, deleted before this commit; `/tmp/vs2100/analyze.mjs` outside the tree. Results stay in `~/.jjodel-lanes/P-2026-11-28-2100/`. Port 3149 free at the end (`lsof -iTCP:3149` empty).

## Questions for Alfonso

1. Open a full critical-zone lane on `useJjomSync.ts` for option A?
2. Is the one-frame jump of vertices outside layout containers in the scope of the same fix?
3. Extend `partition-first-frame.ts` with the switch scenes, or write a new probe?
