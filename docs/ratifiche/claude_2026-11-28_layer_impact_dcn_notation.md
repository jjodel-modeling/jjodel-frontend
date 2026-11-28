# Layer Impact Report, after the fact: branch `dcn-notation` (R-GV-19, R-GV-20)

Written by the chat C-2026-11-27-2037 on 2026-11-28 before the merge. Lanes P-2026-11-27-2340 and P-2026-11-28-0105
touched `frontend/src/components/editor-v2/viewpoint/ir/`, which CLAUDE.md §3.1 lists in the critical zone. The prompts
treated the folder as outside the zone (a misreading by the chat); only the first lane wrote a report, in chat. Alfonso
gave the go-ahead to merge after this report (2026-11-28 01:34, «ok alle raccomandazioni»).

Files: `irTypes.ts`, `irCompile.ts`, `irValidate.ts`, `irPartitions.ts`, `irContainment.ts`, `useIRContainment.ts`,
`IRNodeContent.tsx`, `IRRow.tsx`, `irStyle.ts`, new `irContainerContent.ts`, their tests; `bpmn-lanes-fixture.ts`
(probe only). 16 files, 557 insertions, 27 deletions. No §3.1 sync file, no D-layer write path, no `VersionFixer`.

```
LAYER IMPACT REPORT

Layers touched:
  [ ] D-layer (Redux raw data)
  [ ] L-layer (computed proxies)
  [ ] JjOM (model entities)
  [x] Canvas v2-flow (ReactFlow nodes/edges)
  [ ] Canvas classic
  [ ] Sync layer (useJjomSync hooks)
  [ ] Persistence (VersionFixer / jsxString)

Canvas v2-flow:
  - What changes: two optional IR keys. `containment.layout.content: 'above'` (R-GV-19) makes a vertical
    `partitions` container start its partitions below its own measured content; the node measures its content at
    max-content before paint and publishes it per vertex (`irContainerContent.ts`). `TextStyle.wrap: { maxWidth }`
    (R-GV-20) wraps a row at a maximum width; the intrinsic measures honour the cap.
  - What does NOT change: with both keys absent the geometry and the rendered rows are the ones of before, pinned by
    tests and by render fingerprints (P-2026-11-28-0105) and by bpmn-lanes-fixture 12/12 (P-2026-11-27-2340). No
    existing view declares either key. The write-back canvas -> JjOM, node ids, stored sizes and positions are untouched:
    the content reading is session state, never persisted.
  - Cross-layer interaction: none. The reading feeds the layout pass only; children keep absolute coordinates
    (R-GV-6, R-GV-17).
  - Side-effect safety: the reading runs only for views that declare the key; readings under 0.5 px are ignored and
    survive unmount, so no layout loop and no jump caused by the key (P-2026-11-27-2340 frame probe: 0 of 1411 frames
    with the partition over the rows). A pre-existing first-frame size jump of partitions containers (200-600 ms,
    with or without the key) is a separate lane (P-2026-11-28-0110).

Smoke-test scenarios potentially affected:
  - BPMN pools and lanes: unchanged (12/12, same boxes).
  - Any project with partitions or containers: unchanged (key absent).
  - Open a project, switch viewpoint, reload: unchanged without the key.

Known limits, ticketed: Auto layout ignores `content: 'above'`; the authoring form keeps the key when mode or axis
changes; `wrap` is accepted on row styles only.
```
