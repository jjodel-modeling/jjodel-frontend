# Layer Impact Reports — the critical zone and the template

Moved verbatim out of the root `CLAUDE.md` (§3 intro, §3.1 table, §3.2 template) on 2026-12-15 (P-2026-12-15-2345 Phase 2, RC-67). The root file keeps the trigger: the
list of critical-zone files and the sentence of §3.2 that `critical-zone.mjs` and its test read. A
report of RC-30 Phase 2 lands in this folder as `lir_YYYY-MM-DD_<topic>.md`.

---

## 3. Sync layer & D-L proxy — the critical zone

> This section is the densest in the file. It captures patterns that have already cost days of debugging. Treat every rule here as load-bearing.

### 3.1 Files in the critical zone

| File | Role |
|------|------|
| `frontend/src/components/editor-v2/hooks/useJjomSync.ts` | Main sync hook — D-layer → canvas (1200+ lines). |
| `frontend/src/components/editor-v2/hooks/useM1ReferenceEdges.ts` | Supplements `useJjomSync` Step 4 for M1 reference values populated post-mount. |
| `frontend/src/components/editor-v2/sync/syncState.ts` | Singleton state. Defines `hasCanvasEdgePair`, `markCanvasEdgePair`, `clearCanvasEdgePairs`. |
| `frontend/src/components/editor-v2/sync/canvasToJjom.ts` | Write-back canvas → JjOM. |
| `frontend/src/components/editor-v2/utils/portDistribution.ts` | Handle/port placement. Role-aware bucket keys. |
| `frontend/src/redux/VersionFixer.tsx` | Schema migrations for persisted project state. |
| `frontend/src/utils/defaultViewTemplate.ts` | `DEFAULT_VIEW_JSX_STRING` + detect markers. |
| `frontend/src/common/DV.tsx` | Default view runtime. |
| `frontend/src/components/editor-v2/viewpoint/authoring/` | Vertex/edge authoring UI (IR). |
| `frontend/src/components/editor-v2/viewpoint/ir/` | IR execution rendering. |
| `frontend/src/components/editor-v2/problems/` | Validation overlay with own registry — touches canvas. |

**Cross-reference**: when modifying `portDistribution.ts`, also read `handlePosition.ts` and `DynamicHandles.tsx` — they together form the rendering pipeline for handle positions. A change in `portDistribution.ts` alone may be insufficient (or inert) for visual bugs; see the §3.10 note and §5 `Visual bugs: specify before diagnosing` for the methodology.

### 3.2 Layer Impact Report — mandatory for sync/D-L tasks

If the task explicitly touches `useJjomSync.ts`, `syncState.ts`, `canvasToJjom.ts`, `portDistribution.ts`, `useM1ReferenceEdges.ts`, `VersionFixer.tsx`, or D-layer write paths (`DVoidEdge.new2`, `DVertex.new`, `SetFieldAction` near sync), produce this report **before writing any diff**:

```
LAYER IMPACT REPORT

Layers touched:
  [ ] D-layer (Redux raw data)
  [ ] L-layer (computed proxies)
  [ ] JjOM (model entities)
  [ ] Canvas v2-flow (ReactFlow nodes/edges)
  [ ] Canvas classic
  [ ] Sync layer (useJjomSync hooks)
  [ ] Persistence (VersionFixer / jsxString)

For each touched layer:
  - What changes:
  - What does NOT change:
  - Cross-layer interaction:
  - Side-effect safety vs other layers:

Smoke-test scenarios potentially affected:
  - [e.g. import Families.ecore → expect 8 edges Family↔Member]
  - [e.g. open existing project → views render]
  - [e.g. save → reopen → identical state]

Uncertain about propagation? → STOP and ask.
```

The report goes in chat before the diff. Not in a commit.
