# SyncRTL to SystemVerilog: example sources

Sources of the gallery example «SyncRTL to SystemVerilog» (catalog id `syncrtl-sv`). They come from the micron-proto
prototype, open material of the Jjodel and Micron collaboration, copied unchanged (P-2026-12-04-1905).

| File | What it is |
|---|---|
| `SyncRTL.ecore` | The SyncRTL metamodel (v2.5): a synchronous module with ports, registers, wires and properties, its types and its expression tree. From `metamodels/SyncRTL.ecore`. |
| `generator-syncrtl.json` | The code generator «syncrtl», a Jjodel generator file: four files per model, `design.sv` (SystemVerilog), `design.sva.sv` (its assertions), `design.smv` (nuXmv) and `design.rtl` (the textual SyncRTL). From `templates/generator-syncrtl.json`. |
| `arb3-syncrtl.xmi` | A three-way arbiter, the model `arb3`. From `out/arb3-syncrtl.xmi`. |
| `battery-alu.xmi` | A small ALU of the prototype's test battery, the model `battery-alu`. From `out/battery/battery-alu.xmi`. |
| `expected/<model>.sv`, `_sva.sv`, `.smv`, `.rtl` | What the prototype generated for each model: the oracle the example must reproduce byte for byte. |
| `syncrtl.binding.json` | The expression binding (R-EXP-13) that prints an expression subtree as one line of text on the canvas. Written for this example, not from the prototype. |
| `syncrtl-sv.jjodel` | The project file built from the sources above by `frontend/scripts/examples/build-syncrtl-example.ts`. |

The gallery's copy, with its viewpoint, is `frontend/public/library/gallery/syncrtl-sv/<n>.jjodel`, built by
`frontend/scripts/library/build-gallery.ts`. The oracle test is `frontend/src/codegen/examples/__tests__/syncrtl.test.ts`.
