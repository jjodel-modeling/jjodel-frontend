# Layer Impact Report, before the diff: viewpoint-switch positions before the first paint (option A)

Written by lane P-2026-11-28-2310 (chat C-2026-11-27-2037) on 2026-11-28, on branch `vp-switch` at `6440b8d5b`, before any
code change. Alfonso gave the go-ahead for option A of `docs/discovery/discovery_2026-11-28_viewpoint_switch_stale_children.md`
(`554785830`) at 23:07 («Ok A»). Line numbers are those of `6440b8d5b`.

File to change: `frontend/src/components/editor-v2/hooks/useJjomSync.ts` (CLAUDE.md §3.1), and nothing else in `src/`.
Outside `src/`, the probe `frontend/scripts/probe/partition-first-frame.ts`.

Functions changed, all inside `useJjomSync`:
- `scheduleFlush` (`useJjomSync.ts:323-337`): its rAF body moves into `applyPendingPatches`; a new `flushNow` cancels
  the pending rAF and runs the same body at once. `scheduleFlush` keeps its contract and its deps (`setNodes`, `setEdges`,
  stable setters of `useNodesState`/`useEdgesState`), so the incremental effect does not re-run for a new identity.
- The incremental sync (`useJjomSync.ts:1319-1637`): its body becomes `runIncrementalSync(immediate)`, unchanged except
  that the two `scheduleFlush()` calls (`:1597`, `:1635`) become `flushNow()` when `immediate`. It is called by
  - the same `useEffect` with the same deps (`:1637`), `immediate = false`: every model edit, burst, anti-bounce re-run;
  - a new `useLayoutEffect` on `[layoutKey]`, `immediate = true`, only when `initializedRef.current` and
    `prevLayoutKeyRef.current !== layoutKey`: a change of the layout key in force, i.e. a viewpoint switch.

Why it lands before paint (read): `setNodes` called in a layout effect is a sync-lane update, rendered before the
browser gets the frame; React Flow's `StoreUpdater` pushes `nodes` into its store in a layout effect too
(`@xyflow/react` 12.10.2, `dist/esm/index.mjs:290`), so the corrected positions reach the DOM in the same task. The
decoration memo of `useIRContainment` (`EditorV2.tsx:1820`) runs again in that render on the new positions.

```
LAYER IMPACT REPORT

Layers touched:
  [ ] D-layer (Redux raw data)
  [ ] L-layer (computed proxies)
  [ ] JjOM (model entities)
  [x] Canvas v2-flow (ReactFlow nodes/edges)
  [ ] Canvas classic
  [x] Sync layer (useJjomSync hooks)
  [ ] Persistence (VersionFixer / jsxString)

Sync layer:
  - What changes: the timing of the setNodes/setEdges that carries the patches of a pass whose layout key differs from
    the one the previous pass ran under. That pass runs in a layout effect and flushes at once instead of in the next
    requestAnimationFrame. Patches already queued by an earlier pass are applied with it, in the same order.
  - What does NOT change: what a pass computes (rekeyedNode, the full transform, anti-bounce, additions, removals, the
    patch closures); the passive effect and its deps; the deferred flush for every pass with the key unchanged; the
    init effect (`:1237`, `setNodes` at `:1298`); prevElementsRef/prevLayoutKeyRef bookkeeping. No Redux write, no
    TRANSACTION, no DVertex.new/DVoidEdge.new2/new3, no syncState.ts or canvasToJjom.ts change.
  - Cross-layer interaction: reads the same selectors (elementSnapshots, subElementIds, layoutKey) of the same render.
  - Side-effect safety vs other layers: the layout-effect pass updates prevLayoutKeyRef and prevElementsRef, so the
    passive effect of the same commit (deps changed: elementSnapshots carries the key) finds every snapshot unchanged
    and queues nothing: no double application. The sync re-render it causes has the same layoutKey, so the layout
    effect does not fire again: one synchronous flush per switch, not per measurement, and the re-measurement loop the
    rAF guards against (`:1532-1534`, model-edit bursts) is not re-opened.

Canvas v2-flow:
  - What changes: on a switch, the first committed nodes after the stale commit carry the new key's positions, sizes,
    styles and data before paint; edges likewise.
  - What does NOT change: how EditorV2 builds rfNodes, the IR decoration, R-GV-21 child-size readings, R-GV-19 content
    readings, measured handling in the patch.

Render paths:
  - Changes: a viewpoint switch (tab picker, or a root key change on a canvas with no tab viewpoint, undo of one
    included) where some vertex has a different record under the two keys: every such vertex, inside a layout
    container or not, is painted at the new key's box from the first frame; containers are derived from those boxes.
  - Unchanged: reload/init (`:1298`, prevLayoutKeyRef set there, the layout effect skips while not initialized); drag
    (no key change; anti-bounce identical); undo/redo of model edits (passive path); multi-tab (each canvas has its own
    hook instance and its own key; a switch in one tab does not change another tab's key); R-GV-19..R-GV-23 (no IR
    file touched); simulation overlays (not driven by layoutKey); a switch where no record differs (the pass queues
    nothing, flushNow calls no setter).

Risks:
  - Double application: excluded by the ref update above; the cancelled rAF can only find an empty queue.
  - A flush run synchronously in a layout effect: one extra sync render per switch, measured cost to report on DCN
    (the old second render ran ≈130–190 ms after the stale paint; it now runs before the first one, so the switch's
    first paint comes later by about that render).
  - Loops with the containment layout: the containment writes nothing back through useJjomSync; the next render has
    the same layoutKey; a probe run checks that nodes settle (no repeated flush).
  - openSettleCheck now also runs from the layout effect: the gate is inactive after the open, so it returns at once.

Smoke-test scenarios potentially affected:
  - partition-first-frame.ts: switch scenes DCN «DCN class diagram» → Structured and back, BPMN «Plain (probe)» →
    BPMN, Statechart «plain» → Statechart (UML): first painted frame = settled within 1 px; reload scene unchanged.
  - dcn-drone fixture 40/0, dcn-class-viewpoint-probe.ts 14/0, bpmn-lanes-fixture.ts 12/12.

Uncertain about propagation? Not at this point; the probe with the fix reverted is the check.
```
