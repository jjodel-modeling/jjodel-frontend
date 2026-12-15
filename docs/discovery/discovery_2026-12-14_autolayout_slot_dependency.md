# Discovery — why a second Auto layout depends on the slots of the first

- Prompt-ID: P-2026-12-14-0952 (read-only, hard stop)
- Prompt file: `docs/prompts/claude_2026-12-14_0952_prompt_autolayout_slot_dependency.md`
- Session: 01DQt9R3GEAraubdGddMBf8k
- Tree: `~/jjodel-w-routeslot`, branch `route-aware-slots`, HEAD `b53a64545` (273764965 + the prompt commit)
- Executor model: Opus 5.5 (claude-opus-5-5)
- This report is a set of hypotheses with evidence, not a definitive reference. Every measurement was taken on HEAD `b53a64545`, dev server from this worktree on port 3095, load average 2.5-9.7 (below 20) during all runs.

## 1. Goal

On petri (plain metamodel), the second toolbar Auto layout gives positions about 16 px apart with the route-aware slot pass on or off, and with the pass on one edge (PetriNet→Transition, x 505) runs 3 px inside ArcTP (right border 508). Find what the Auto layout reads that the slot state can change, confirm it on the page, explain the body 0 → 1, and propose the smallest fix.

## 2. Hypotheses under test, with verdicts

| # | Hypothesis | Verdict |
|---|------------|---------|
| H1 | ELK's input contains slot-derived data (ports, `sourceHandle`/`targetHandle`) | **falsified** (read + measured): `buildElkGraph` reads no handle; node sizes and edges are identical between the two clicks |
| H2 | ELK's input differs between click 1 and click 2 only through the edge labels, which are attributed to edges by the drawn paths | **holds** (measured): in every mode the graph without labels is byte-identical across clicks; with labels dropped the two clicks give the same positions |
| H3 | The swap registry is stale at the start of the layout and feeds the layout | **falsified** (measured): clearing it right before click 2 (`reg0`) gives exactly the `on` result, labels included |
| H4 | The body 0 → 1 comes from the new positions alone (router avoidance margin) | **falsified** (measured): the `on` positions routed with the pass off give body 0 (clearance 9 px); the `off` positions routed with the pass on give body 1 |
| H5 | The body comes from lane shifts computed on positions that are not the ones drawn | **holds** (measured): after click 2 the pass's lane model is the click-1 geometry; its shift `{segmentIndex 2, offset -12}` lands on a different segment of the new route |
| H6 | The dependency exists without the route-aware pass | **holds** (measured, and in the P-2026-12-13-2327 snapshots): with the pass off, click 2 also differs from click 1 (Arc 176 → 192, ArcPT 304 → 320, ArcTP 304 → 312) |

## 3. Files read (full paths)

- `/Users/alfonso/jjodel-w-routeslot/frontend/src/components/editor-v2/EditorV2.tsx` (lines 561-600, 893-899, 1525-1630, 4479-4691)
- `/Users/alfonso/jjodel-w-routeslot/frontend/src/components/editor-v2/utils/elkLayout.ts` (lines 300-500, plus the grep below)
- `/Users/alfonso/jjodel-w-routeslot/frontend/src/components/editor-v2/utils/autoLayoutEdges.ts` (lines 37-80)
- `/Users/alfonso/jjodel-w-routeslot/frontend/src/components/editor-v2/utils/handlePosition.ts` (lines 130-180, 340-389)
- `/Users/alfonso/jjodel-w-routeslot/frontend/src/components/editor-v2/utils/routeSlotSwaps.ts` (lines 1-60, 165-182)
- `/Users/alfonso/jjodel-w-routeslot/frontend/src/components/editor-v2/utils/edgeLanes.ts` (lines 590-615)
- `/Users/alfonso/jjodel-w-routeslot/frontend/src/components/editor-v2/components/DynamicHandles.tsx` (lines 200-265)
- `/Users/alfonso/jjodel-w-routeslot/frontend/src/components/editor-v2/edges/UnifiedEdge.tsx` (lines 482-490, 1338-1396)
- `/Users/alfonso/jjodel/frontend/node_modules/@xyflow/react/dist/esm/index.mjs` (via the worktree's symlink; v12.10.2, lines 887-977: `useQueue`, node and edge queue handlers)
- `/Users/alfonso/jjodel-w-routeslot/frontend/scripts/probe/_tmp_route_slots.ts` (whole) and the P-2026-12-13-2327 snapshots `~/.jjodel-lanes/P-2026-12-13-2327/{base,after,base2,after2}_petri_{cold,warm}.json`

## 4. Findings

### 4.1 What the toolbar Auto layout reads (step 1)

The full branch of `handleAutoLayout` gives `computeContainedAutoLayout` the nodes, the edges and four callbacks (`EditorV2.tsx:4575-4579`). Each input against the slot state:

| Input | Where | Slot-sensitive? |
|-------|-------|-----------------|
| Edge labels (centre, source end, target end), measured on the DOM and attributed to the **nearest drawn path** | `EditorV2.tsx:4522-4567` | **Yes** — the drawn paths depend on the slots and the lane shifts |
| Node sizes, `n.measured ?? n.width`, default 180x120 | `elkLayout.ts:313-316` | No (measured: identical across clicks in every mode) |
| Outside labels of vertices | `EditorV2.tsx:4570`, `measureOutsideLabels` | No (node-local) |
| Edge id, source, target, type, IR junction sides | `elkLayout.ts:458-468`, `junctionEnds` `elkLayout.ts:340-344` | No |
| `sourceHandle` / `targetHandle` as ports | — | Not read: the grep of `elkLayout.ts` for `sourceHandle\|targetHandle\|ports\|...` returned only size and position lines (positive control: the same command matched `width`/`height`/`position` at 40 lines, under its 50-line cap) |
| Pinned ends | `autoLayoutEdges.ts:43-46`, after ELK | No (Auto layout writes `mode: 'auto'`) |
| Swap registry | `handlePosition.ts:147-153`, rewritten by every `applyDistribution` (`routeSlotSwaps.ts:180-181`); not cleared by `handleAutoLayout` | Not an ELK input; see 4.3 |
| `applyDistribution` | runs inside the layout, `EditorV2.tsx:4617`, on stale positions | Not an ELK input; it is the cause of the body (4.4) |

The label attribution, verbatim (`EditorV2.tsx:4550-4563`):

> `const sameText = isCentre ? paths.filter(p => textOfEdge.get(p.id) === text) : [];`
> `for (const { id, pts } of sameText.length ? sameText : paths) {`
> `const kind: ElkLabelInput['kind'] = isCentre ? 'center' : atStart ? 'source' : 'target';`
> `if (list.some(l => l.kind === kind)) return;`

An end label (cardinality or role) carries no edge id; it goes to whichever drawn path passes nearest, at whichever end of it is nearer, and a second label of the same kind on the same edge is dropped.

### 4.2 On the page (step 2) — measured

Probe `frontend/scripts/probe/_tmp_autolayout_dep.ts` (gitignored), analysis `_tmp_autolayout_dep_an.mjs`; snapshots and `analysis.txt` in `~/.jjodel-lanes/P-2026-12-14-0952/`. Petri imported fresh per mode, two toolbar clicks, ELK's graph captured inside `buildElkGraph` on the page. Modes: `on` (as committed), `off` (pass disabled), `reg0` (registry cleared before click 2), `onoff` / `offon` (pass switched between the clicks), `lbl0` (ELK given no edge labels).

Node positions (y of Place/Transition, Token, and Arc/ArcPT/ArcTP):

| Mode | Click 1 | Click 2 | ELK input click 1 vs 2 |
|------|---------|---------|------------------------|
| on | 536, 744, 176/304/304 | **520, 728**, 176/304/304 | labels differ, rest identical |
| off | 536, 744, 176/304/304 | 536, 744, **192/320/312** | labels differ, rest identical |
| reg0 | as on | as on (same labels as on) | labels differ, rest identical |
| lbl0 | (other layout) | identical to click 1 | identical |

`on` was run four times and `off` three times (four probe runs; `off` was not in the last one): same click-2 positions each time. Click 1 is the same in on and off (the labels read from the initial grid drawing are the same); click 2 differs because the labels read from the click-1 drawing differ.

Label attribution, `on`, edges named by their ends (`analysis.txt` lines 10-11):

- click 1: `PetriNet->ArcTP[center=arcTP]` (its `0..*` missing), `ArcPT->Place[source=0..*, center=source, target=0..1]` (a source label it does not have), `ArcTP->Transition[center=source]`, `ArcTP->Place[center=target]` (both `0..1` missing)
- click 2: `PetriNet->ArcTP[center=arcTP, target=0..*]`, `ArcPT->Place[center=source, target=0..1]`, `ArcTP->Transition[center=source, target=0..1]`, `ArcTP->Place[center=target]`

The metamodel has nine target-end cardinalities and no source-end label; neither click gives ELK that set. The mis-attribution is not specific to the pass: with the pass off, click 2 gives `PetriNet->Transition` a source `0..*` and `ArcTP->Place` its `0..1`.

### 4.3 The swap registry is not the channel — measured

`reg0` calls `setSlotSwaps([])` (revision 7 → 8) right before click 2 and yields the same labels, positions and body as `on`. The registry is rebuilt by the `applyDistribution` that the layout itself runs (`EditorV2.tsx:4617`), and it does not reach ELK.

### 4.4 The body 0 → 1 (step 3) — measured

PetriNet→Transition and ArcTP (right border 508), click 2:

| Mode | Positions | Pass | Drawn path | Body |
|------|-----------|------|------------|------|
| onoff | of `on` | off | `376,112 376,295 517,295 517,550 564,550` | 0 (clearance 9) |
| on | of `on` | on | `376,112 376,295 505,295 505,550 564,550` | **1** (-3) |
| off | of `off` | off | `404,112 404,261 517,261 517,566 564,566` | 0 (clearance 9) |
| offon | of `off` | on | `404,112 404,261 505,261 505,566 564,566` | **1** (-3) |

The positions are not the cause, and the router's avoidance is not either: at both position sets the routed vertical sits at 517, and something moves it 12 px left. That is the lane shift. The pass's own lane model, captured on the page at the last `laneShiftsWithSlotSwaps` call (`on`, after click 2):

```
lane base   376,112 376,136 311,136 311,527 540,527 540,566 564,566
lane drawn  376,112 376,136 299,136 299,527 540,527 540,566 564,566
shifts      [{"segmentIndex":2,"offset":-12}]
page        376,112 376,295 505,295 505,550 564,550
```

The lane model is the **click-1** geometry (Transition still at y 536, its end at 566; it equals the click-1 page path). The shift was computed for segment 2 of that path (the vertical at x 311, pushed to 299) and `UnifiedEdge` applies it by index to the new route, whose segment 2 is the vertical at 517 (`UnifiedEdge.tsx:488`, `return applyLaneShifts(routedPoints, getLaneShifts(id));`). The bound of P-2026-12-11-1935 holds for the geometry it was computed on and cannot hold for another one.

Why the click-1 geometry: `applyDistribution` reads `getNodes()` (`EditorV2.tsx:1526`), which is `getFlowNodes()`, the React Flow store (`EditorV2.tsx:898`). The canvas is controlled (`useNodesState`, `EditorV2.tsx:561`), so `setNodes(placed)` (`EditorV2.tsx:4585`) reaches the store only after React renders the new `nodes` prop, while the updater `setEdges(eds => applyDistribution(applyAutoLayoutSides(eds, edgePlan)))` (`EditorV2.tsx:4617`) runs before that. The sides are right (they come from `placedRects`), but the slot order, the route-aware swaps and the lane shifts are all computed on the pre-layout positions. (Read; the mechanism is consistent with every measurement here but the React scheduling was not traced step by step.)

At click 1 the lane model matched the page (`on_1`: lane drawn = page path): some later `applyDistribution` ran on the new positions. At click 2 none did. Which event triggers that rerun at click 1 (probably a side change) was **not traced**.

Without the pass the same stale run happens: in `onoff` the stale lane model had no shift on this edge, so nothing showed. The pass makes it visible because its swap changes the lane assignment of the stale geometry.

### 4.5 A second stale state: the drawn handles — measured

In `onoff`, after click 2 the registry is empty, yet Transition's source is drawn at x 376 (the click-1 swap). Selecting PetriNet (a re-render, nothing moves) moves it to 404, the natural order at those positions. `DynamicHandles` recomputes its slots only when it renders and `edgeTopologyKey` or `slotSwapsRevision()` changed (`DynamicHandles.tsx:264`, `}, [edgeTopologyKey, nodeId, slotSwapsRevision()]);`), and it reads node positions imperatively at that moment (`DynamicHandles.tsx:251-252`). So after click 2 the drawn handles, the swap registry and the lane registry can each describe a different geometry.

## 5. Proposal (step 4)

**Fix A — distribution on the placed nodes (this branch, before the merge).** Let `applyDistribution` take the node list as an optional second argument and, in `handleAutoLayout` (both branches, `EditorV2.tsx:4617` and `:4668`), pass `placed` / `layoutedNodes` instead of letting it read the store. One file, `EditorV2.tsx`. Effect: the slot order, the swaps and the lane shifts of the layout are computed on the positions that are drawn; the stale `{segmentIndex, offset}` pair cannot land on another route. It removes the body 0 → 1 if 4.4 is right; it does not make click 2 equal click 1 (that is fix B). Belongs before the merge: the pass turns an old latent bug into a visible body crossing on petri.

**Fix B — labels by identity, not by proximity (separate lane, pre-existing).** Put `data-edge-id` and `data-edge-end="source|target"` on the end-label elements (`UnifiedEdge.tsx:1356`, `:1371`, `:1388`) and the edge id on the centre label, and read them in `handleAutoLayout` (`EditorV2.tsx:4542-4566`) instead of the nearest-path search; keep the geometric search only as a fallback for an element without the attributes. Two files, `UnifiedEdge.tsx` and `EditorV2.tsx`. Effect: ELK's input depends on the model and the measured label sizes, not on the previous drawing; it also gives ELK the right labels (4.2 shows it misses three and invents one on click 1). It changes every Auto layout result on scenes with end labels, so the pinned audit counts of P-2026-12-13-2327 and P-2026-12-13-2021 will move. Not required for the merge: the dependency predates the pass (H6).

**Not proposed:** clearing the swap registry at the start of `handleAutoLayout` (measured useless, 4.3); passing ports to ELK (none are passed).

**Optional, with A:** the slot-swap guard in `routeSlotSwaps.ts` counts crossings, collinear overlaps and near-parallels, not node-body intrusions; a swap that creates a body crossing on a fresh geometry would still be accepted. No case measured once A is in.

## 6. Risks

- Fix A changes the timing of a write path that also feeds `DynamicHandles` and `UnifiedEdge`; the click-1 rerun that currently repairs the state (4.4, untraced) may then become redundant or run twice. Measure with the probe after the change: `on` body 0 on both clicks, lane model equal to the page path after each click.
- Fix A alone does not refresh the drawn handles (4.5) if no node re-renders after the swap revision changes; at a layout every moved node re-renders, but a node that did not move keeps its memo.
- Fix B moves Auto layout output on every scene with end labels; pinned counts must be re-measured, not re-pinned blindly.
- The probe patches modules through `page.route` (string replacement on Vite output); each patch reports its match count (`elk: 1, rs: 1, hp: 1`, captures `[true,true,true]`) — a future rename makes it silently inert unless those counters are checked.

## 7. Questions for Alfonso

1. Fix A in this branch before the merge, as a Phase 2 of this prompt or a new one?
2. Fix B as a separate maintenance lane after the merge, accepting that Auto layout results move on scenes with end labels?
3. Should the swap guard also refuse a swap that creates a body crossing (5, optional), or wait for a measured case after A?

```findings
{"id":"P-2026-12-14-0952#F1","hypothesis":"End labels go to ELK attributed by the nearest drawn path, so the previous drawing feeds the layout","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"ac237378d7c01c0728512fc3f42977371d6d3a38","lines":"4550-4563"}],"depends_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"ac237378d7c01c0728512fc3f42977371d6d3a38"},{"path":"frontend/src/components/editor-v2/utils/elkLayout.ts","blob":"400dbd7bffb70ef24b6ca76ca5be8009ad51da57"}],"quote":"for (const { id, pts } of sameText.length ? sameText : paths) {"}
{"id":"P-2026-12-14-0952#F2","hypothesis":"buildElkGraph passes handles or ports to ELK","outcome":"falsified","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/utils/elkLayout.ts","blob":"400dbd7bffb70ef24b6ca76ca5be8009ad51da57","lines":"458-468"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/elkLayout.ts","blob":"400dbd7bffb70ef24b6ca76ca5be8009ad51da57"}],"quote":"const from = reversed ? e.target : decision ? junctionOf(e.source, 'decision') : e.source;"}
{"id":"P-2026-12-14-0952#F3","hypothesis":"applyDistribution inside handleAutoLayout reads the pre-layout node positions from the React Flow store","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"ac237378d7c01c0728512fc3f42977371d6d3a38","lines":"1526"}],"depends_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"ac237378d7c01c0728512fc3f42977371d6d3a38"}],"quote":"const currentNodes = getNodes();"}
{"id":"P-2026-12-14-0952#F4","hypothesis":"UnifiedEdge applies lane shifts by segment index to whatever route it draws","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/edges/UnifiedEdge.tsx","blob":"a7456394ae334a325eabc631cc31cba41fd0c2f0","lines":"488"}],"depends_on":[{"path":"frontend/src/components/editor-v2/edges/UnifiedEdge.tsx","blob":"a7456394ae334a325eabc631cc31cba41fd0c2f0"},{"path":"frontend/src/components/editor-v2/utils/edgeLanes.ts","blob":"48d7ec6152d96d2d1ebee2deafc399d0a0c87ae8"},{"path":"frontend/src/components/editor-v2/utils/routeSlotSwaps.ts","blob":"771b034f74373f024fca7f62f1c85f17c7cbf890"}],"quote":"return applyLaneShifts(routedPoints, getLaneShifts(id));"}
{"id":"P-2026-12-14-0952#F5","hypothesis":"Clearing the swap registry before the layout changes the result","outcome":"falsified","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/utils/handlePosition.ts","blob":"58e1d6b9581fa0d10b72e4a4564b5399e8a51bfa","lines":"149-153"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/handlePosition.ts","blob":"58e1d6b9581fa0d10b72e4a4564b5399e8a51bfa"},{"path":"frontend/src/components/editor-v2/utils/routeSlotSwaps.ts","blob":"771b034f74373f024fca7f62f1c85f17c7cbf890"},{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"ac237378d7c01c0728512fc3f42977371d6d3a38"}],"quote":"export function setSlotSwaps(pairs: Array<[string, string]>): number {"}
{"id":"P-2026-12-14-0952#F6","hypothesis":"DynamicHandles keeps the previous slots until the node renders again","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/components/DynamicHandles.tsx","blob":"31a325e928250b6b4816136464fa0eb573b82919","lines":"264"}],"depends_on":[{"path":"frontend/src/components/editor-v2/components/DynamicHandles.tsx","blob":"31a325e928250b6b4816136464fa0eb573b82919"},{"path":"frontend/src/components/editor-v2/utils/handlePosition.ts","blob":"58e1d6b9581fa0d10b72e4a4564b5399e8a51bfa"}],"quote":"}, [edgeTopologyKey, nodeId, slotSwapsRevision()]);"}
```
