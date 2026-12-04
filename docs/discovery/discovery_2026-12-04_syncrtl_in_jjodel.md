# Discovery: SyncRTL in Jjodel (the micron-proto RTL language, its SystemVerilog generator and its models)

- Prompt-ID: P-2026-12-04-1748, `docs/prompts/claude_2026-12-04_1748_prompt_syncrtl_in_jjodel_discovery.md`
- Sessions: `5894cd73-ced4-4d74-a82e-e608bde8ab47` (lane-run, questions 1-2), `1e213f82-f93c-4952-a578-e8eae96565a6` (continuation after the context ceiling, questions 3-6), chat C-2026-12-04-0035, front `hw-notation`
- Tree: `/Users/alfonso/jjodel-w-syncrtl`, branch `syncrtl-in-jjodel`, HEAD `0910327b8` at start
- Executor model: claude-opus-5-5 (session banner)
- Prototype: `/Users/alfonso/Downloads/micron-proto`, read only, never copied into the repo
- This report is a set of hypotheses with evidence, not a definitive reference: whoever uses it downstream rereads
  the real files.

## 0. Answer in brief

1. **It still runs on the trunk, byte for byte.** Through the app's Ecore import (up to `EcoreParser.parse`), the
   Generators panel's import (`decodeGeneratorFile`, `resolveImported`) and the real XMI importer
   (`importM1FromXML`) over a recording D-layer, the five XMI models (`arb3`, `arb3_fixed`, `arb3_rr`,
   `battery-alu`, `battery-regfile`) print 20 files out of 20 byte-identical to `out/`, with zero import warnings
   and zero problems on the generator file. The JSON-only battery models `assume` and `shift` print their 8 files
   byte-identical too. The only differences are the six checker-battery `.smv` files, which the prototype's own
   Python printer wrote (`tools/smv_battery.py`), not the generator: indentation only.
2. **Verilator 5.052 is installed (iverilog is not).** `--lint-only -Wall` is clean on 6 of 7 generated RTL
   files; `alu` has one `UNUSEDSIGNAL` (bits `imm[5:3]`, a property of the battery model). RTL plus SVA together
   warn `SYNCASYNCNET` on `rst_ni` (async in `always_ff`, sync in `disable iff`), the warning the prototype's
   README already suppresses; with `-Wno-SYNCASYNCNET` all 7 are clean.
3. **The generator survives a save and a clone reload, byte for byte.** Imported by `planImport` into the
   metamodel's `genGenerators`, saved with `compressToUTF16`, reloaded through `duplicateProject`'s id rewrite, it
   decodes equal and still prints arb3_rr's four files identical to `out/`. An example is one gallery folder and one
   catalog row built by `build-gallery.ts`: metamodel (19 KB), generator (24 KB), two or three XMI models (6 to 17
   KB each), plus a hand-written viewpoint the prototype does not have. Estimated 0.7 to 1 MB on disk with three
   models, against 60 to 115 KB for today's entries, and the Templates page downloads every entry on load.
4. Pending (section 6).
5. Pending (section 7).
6. Pending (section 8).

## 1. Objective and hypotheses

Objective: tell Alfonso what it takes to have «Verilog inside Jjodel» starting from the prototype, measuring on the
trunk.

| # | Hypothesis under test | Verdict |
|---|---|---|
| H1 | The prototype's chain (Ecore, generator, XMI, printers) still runs on the trunk and prints the files in `out/` | holds, measured (section 3) |
| H2 | The generated SystemVerilog lints clean | partly: clean with the warning the prototype itself waives (section 4) |
| H3 | The example tier can carry metamodel, generator and models, and the generator survives a save and reload | holds for the generator (measured); the size is a risk (estimated) (section 5) |
| H4 | The textual annotations can express `docs/syncrtl-text.md` | pending |
| H5 | `Brief2SyncRTL.jjtl` runs on the trunk and yields the SyncRTL of `out/` | pending |

## 2. Files read

Prototype (read): `/Users/alfonso/Downloads/micron-proto/README.md`, `.../metamodels/SyncRTL.ecore` (header lines
1-19), `.../templates/generator-syncrtl.json`, `.../templates/syncrtl-templates.json`,
`.../probes/hwproto_gen.test.ts`, `.../probes/hwproto_print.test.ts`, `.../probes/hwproto_kernel.test.ts`,
`.../tools/smv_battery.py` (grep), `.../out/arb3_rr-syncrtl.xmi` (head).

Trunk (read): `/Users/alfonso/jjodel-w-syncrtl/frontend/src/services/export/XMIService.ts` (lines 30-45,
138-166, 612-1212, 1273-1328), `/Users/alfonso/jjodel-w-syncrtl/frontend/src/services/export/EcoreService.ts`
(lines 573-734), `/Users/alfonso/jjodel-w-syncrtl/frontend/src/codegen/engine/generatorFile.ts` (lines 1-56,
230-329), `/Users/alfonso/jjodel-w-syncrtl/frontend/src/codegen/engine/generateFiles.ts` (whole),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/codegen/engine/dispatch.ts` (lines 10-99),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/codegen/oracle/__tests__/exampleFixture.ts` (lines 1-110),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/codegen/examples/__tests__/importable.test.ts` (whole),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/services/export/__tests__/xmi-import-skip.test.ts` (lines 1-189),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/services/export/__tests__/ecore-import-losses.test.ts` (lines 1-110),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/jjscript/executor/commands/eval.ts` (grep of `buildEvalContext`,
`shallowObjectToJjelValue`), `/Users/alfonso/jjodel-w-syncrtl/frontend/vitest.config.ts`,
`/Users/alfonso/jjodel-w-syncrtl/docs/decisions.md` (R-BV 7041-7140, R-TXT-40..53 7585-7700, R-EXP 8560-8620,
R-LIB index lines).

Trunk, question 3 (read): `/Users/alfonso/jjodel-w-syncrtl/docs/decisions.md` (R-LIB-1..23, lines 6480-6630),
`/Users/alfonso/jjodel-w-syncrtl/docs/library/catalog.json`, `/Users/alfonso/jjodel-w-syncrtl/frontend/scripts/library/build-gallery.ts`
(lines 1-60), `/Users/alfonso/jjodel-w-syncrtl/frontend/scripts/examples/build-codegen-examples.ts` (lines 1-60,
170-255), `/Users/alfonso/jjodel-w-syncrtl/frontend/src/pages/Templates.tsx` (lines 76-110, 160-185),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/api/persistance/projects.ts` (lines 264-300),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/pages/components/Project.tsx` (lines 140-184),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/common/U.tsx` (lines 418-446),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/codegen/engine/generatorCodec.ts` (lines 1-240),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/codegen/engine/generatorFile.ts` (lines 100-140, 300-430),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/codegen/setting.ts` (lines 20-100),
`/Users/alfonso/jjodel-w-syncrtl/frontend/src/codegen/examples/__tests__/importable.test.ts` (lines 1-60).

Probes (this phase): `docs/discovery/harness/probe_2026-12-04_syncrtl_q1_import_generate.test.ts`,
`docs/discovery/harness/probe_2026-12-04_syncrtl_q3_save_reload.test.ts`, each with its `.out.txt`.

## 3. Question 1: does it still run on the trunk?

**Verdict: holds (measured on `0910327b8`, load 3.4 at the run).**

### 3.1 What the probe runs, and what it cannot

The joiner barrel does not load in node: «`buildEvalContext` does not import under the node bench (the joiner
writes on `window`, measured in S2)» (`frontend/src/codegen/oracle/__tests__/exampleFixture.ts:6`). The probe
therefore replaces the joiner by a recorder of the D-layer, as `xmi-import-skip.test.ts` does, and keeps a lookup:
`DModel.new`, `DObject.new` (with one conformity slot per feature, as `LObject._forceConformity` mints them, and
the `+=` on the father slot and on `model.objects` the constructor queues), `DValue.new`, `SetFieldAction.new`.

Run for real:
- `EcoreService.importFromXML` up to the call `const parsedElements = EcoreParser.parse(json, true, filename ||
  'imported', true);` (`frontend/src/services/export/EcoreService.ts:610`). `EcoreParser.parse` (api/data.ts,
  joiner) is **not** run; the metamodel the XMI importer resolves against is built by the probe from the JSON
  handed to it (classes, transitive `superclasses` as the L-layer's `get_superclasses` gives them, inherited
  `allAttributes`/`allReferences`, enum literals with ids).
- `XMIService.importM1FromXML` whole (`frontend/src/services/export/XMIService.ts:612`): root resolution,
  `xsi:type`, conformity slots, enum names to literal pointers (lines 988-1020), the primitive casts of #607
  (`castXmiPrimitive`, line 138), containment (lines 1133-1202).
- `decodeGeneratorFile` (`frontend/src/codegen/engine/generatorFile.ts:235`) and `resolveImported` (line 313),
  the Generators panel's import, then `generateGenerator` (`frontend/src/codegen/engine/generateFiles.ts:40`), one
  `generate` per declared file.
- The record the templates read is built like `buildEvalContext`: class shells with `superTypes` and
  `instances`, objects with `instanceOf`, features by name, enum literals collapsed to their name («Enum literals
  are collapsed to their `name` string», `jjscript/executor/commands/eval.ts:617`).

Not run: `EcoreParser.parse` and the D-layer itself, the L-layer getters, the Generators panel's UI and
`planImport`'s write (section 5 covers the stored form), `buildEvalContext` itself.

### 3.2 Results (measured)

- Ecore: `success=true`, no error, no warning. 38 classes (3 abstract), 1 enum, 13 attributes of types EString,
  EInt, EBoolean, ELong, 58 references, all containment; no unresolved `eType`.
- Generator file: 1 generator, `problems: []`; resolved `root=smv`, `target=none`, four files `design.smv`,
  `design.sv`, `design.sva.sv`, `design.rtl`, 40 templates, `defects: []`. No template is typed (`paramType`), so
  the file stays format 1.0.
- XMI: all five imports `success=true`, `pattern=single-root`, `errors=[]`, `warnings=[]`; 108, 168, 240, 119 and
  89 objects.
- Generation, XMI path: 20 of 20 files byte-identical to `out/<case>.{smv,sv,_sva.sv,rtl}` and
  `out/battery/battery-{alu,regfile}.*`.
- Generation, JSON path (the prototype probes' path, no importer): the same 20 files identical, and identical to
  the XMI path; `battery-assume` and `battery-shift` (no XMI in `out/battery/`) 8 of 8 identical.
- The six checker-battery models (`good`, `bad_name`, `bad_temporal`, `bad_type`, `ivar_in_invar`,
  `output_in_invar`) differ in `.smv` only by a two-space indentation of declarations and assignments
  (`diff out/battery/battery-good.smv`: lines 7-8, 11-12, 15-16, 20-21, 23-24, nothing else). Cause, read:
  `tools/smv_battery.py:12` «Usage: smv_battery.py OUTDIR (writes battery-*.smv and battery-*.json, ...)» with its
  own `def smvModule(m):` at line 63: these expected files come from the Python printer, not from the generator.
  `bad_name` also fails `sv` with «Cannot access property 'type' of null» in `svModule`: an ill-formed model by
  design (no `.sv` expected).

### 3.3 Things noted on the way

- `SyncRTL.ecore` is at version 2.5, not 2.2 as the README says: «Version 2.4 (2026-11-01): shifts Shl, Shr, Sra.
  Version 2.5 (2026-11-06): property kind ASSUME» (`metamodels/SyncRTL.ecore:18-19`).
- `generator-syncrtl.json` and `syncrtl-templates.json` hold the same 40 templates; they differ only by the explicit
  `"mode": "expression"` the generator file writes. The README's «38 templates» is stale.

## 4. Question 2: SystemVerilog check

**Verdict: partly holds (measured, Verilator 5.052 2026-09-05; `which iverilog` exits 1, nothing installed).**

Files: the generated `.sv` and `_sva.sv` of the seven models with SystemVerilog, copied under their module name
(`.agent-logs/syncrtl/lint/`) so that `DECLFILENAME` does not fire on the probe's file names.

| Model | `--lint-only -Wall` RTL | RTL + SVA | RTL + SVA, `-Wno-SYNCASYNCNET` |
|---|---|---|---|
| arb3, arb3_fixed, arb3_rr | clean | `SYNCASYNCNET` | clean |
| alu | `UNUSEDSIGNAL` `imm[5:3]` | `SYNCASYNCNET` | clean |
| regfile, battery_assume, shift | clean | `SYNCASYNCNET` | clean |

`SYNCASYNCNET` cause: `rst_ni` is the asynchronous reset of `always_ff` (`arb3.sv:29` `if (!rst_ni) begin`) and
is sampled by `disable iff (!rst_ni)` in the checker (`arb3_sva.sv:22`). The prototype runs Verilator with
`-Wno-BLKSEQ -Wno-SYNCASYNCNET` (README, 2026-10-31 SystemVerilog entry). `UNUSEDSIGNAL` in `alu` comes from the
model: the 6-bit `imm` input is read only through a 3-bit slice; with the checker bound it is read, and the warning
goes away.

Simulation (`--binary --timing --assert`) and the conformance testbenches were not rerun: the testbenches
(`out/tb_*.sv`) are written by the prototype's interpreter, and the outputs they test are byte-identical to the ones
the prototype measured.

## 5. Question 3: packaging as an example

**Verdict: the generator survives a save and a clone reload byte for byte (measured); the example tier fits, but a
SyncRTL example would be several times larger than today's entries (estimated) and needs a hand-written viewpoint.**

### 5.1 How examples and templates are stored and loaded today (read)

- One catalog, `docs/library/catalog.json` (R-LIB-6), copied to `frontend/public/library/catalog.json` by
  `frontend/scripts/library/copy-catalog.mjs`. 17 entries: 10 sealed notations (kind `notation`, no tier, R-LIB-4,
  not shipped, R-LIB-7) and 7 `galleryProject`: `library`, `families-persons`, `state-machine`, `graph`, `shapes` as
  tier `template`, `turnstile` and `petri-producer-consumer` as tier `example` (R-LIB-9).
- On disk one folder per id, `frontend/public/library/gallery/<id>/<n>.jjodel` plus `<n>.preview.png` (R-LIB-9,
  R-LIB-16); a published version is never rewritten, a fix is `<n+1>`.
- The files are written by the app, never by hand: `frontend/scripts/library/build-gallery.ts` (a Playwright run
  on a dev port) imports `.ecore` then `.xmi` through the project page's inputs, writes one viewpoint per metamodel
  with the IR (`DViewPoint.newVP`, `view.ir`), opens each model once so its layout is stored, places vertices, then
  clicks File, «Download Project» (lines 1-36). An `example` takes its first `source` instead: today a codegen
  example of `frontend/public/examples/codegen/`, itself written by
  `frontend/scripts/examples/build-codegen-examples.ts` (scene import, JjScript, `state` setter for `genTemplates`
  and the simulation roles, scenario, download; lines 1-22, 178-249).
- The Templates page (`frontend/src/pages/Templates.tsx`) fetches the catalog, then **fetches every available
  entry's file on page load** to count metamodels, models and viewpoints (lines 166-176); Clone runs
  `ProjectsApi.importFromText(text, name, date, {clonedFrom})` (line 103), which runs `duplicateProject`
  (`frontend/src/pages/components/Project.tsx:140-184`): decompress the `state`, then a **text replacement of every
  pointer id over the whole JSON string**, then compress.
- A `.jjodel` is the raw `DProject` plus `state`, the store compressed by `async-lz-string` `compressToUTF16`
  (`U.compressedState`, `frontend/src/common/U.tsx:429-445`).
- Code generation is visible only with `VITE_CODEGEN=true` (set in `.env.development`, `.env.production`,
  `.env.staging`) and Advanced mode (`codegenAvailable`, `frontend/src/codegen/setting.ts:46`); the «Code» pill also
  shows in Basic mode when the metamodel holds `genTemplates` or `genGenerators` (`codePillVisible`, line 84).
- Generators live on the metamodel's `_state` (R-GEN-31, R-GEN-32): the default's templates in `genTemplates`, every
  other generator, with its templates, in one string `genGenerators` (`frontend/src/codegen/engine/generatorCodec.ts`
  lines 1-29). Today's two examples carry `genTemplates` only (measured: their metamodel `_state` keys are the
  simulation roles and `genTemplates`, no `genGenerators`).

### 5.2 Save and reload of the SyncRTL generator (measured)

Probe `docs/discovery/harness/probe_2026-12-04_syncrtl_q3_save_reload.test.ts`, output `...q3_save_reload.out.txt`
(load 28 at the run). Path: `decodeGeneratorFile` then `planImport` into a metamodel with no generator key (the
Generators panel's import), the patch written into `_state`; `JSON.stringify` of the store and `compressToUTF16`
(the save); `decompressFromUTF16`, `duplicateProject`'s text pass over every pointer id, `JSON.parse` (the clone);
`readGenerators`, `generateGenerator` on arb3_rr.

- Import: no problem, no collision; it lands as `g1` «syncrtl» beside the empty default, one write, key
  `genGenerators` only, 20698 chars (the file is 24153: indentation).
- No template body holds the text `Pointer`, so the clone's text pass cannot touch a template.
- Before the save and after the clone reload: the four files of arb3_rr are byte-identical to `out/`;
  `encodeGenerators` of the two decodes is equal; zero defects.
- Re-export from the reloaded generator (`generatorDocument`, `encodeGeneratorFile`): every field equal to the
  imported file; the bytes differ only by the trailing newline the app writes and `build_templates.py` does not.
- Not run: the reducer's `set_state`, the real Save to the server or local storage, `asClone`. The codec is the
  only code between the bag and the text, and it is what ran.

### 5.3 What a «SyncRTL to SystemVerilog» example needs

| Part | Source in micron-proto | Size (bytes, measured) | How it enters the project |
|---|---|---|---|
| Metamodel | `metamodels/SyncRTL.ecore` (v2.5) | 19224 | `.ecore` input, as `build-gallery.ts` |
| Generator | `templates/generator-syncrtl.json` | 24153 | Generators panel import, or the `state` setter with the `planImport` patch |
| Models | `out/arb3_rr-syncrtl.xmi`, `out/battery/battery-alu.xmi`, `out/battery/battery-regfile.xmi` (or `arb3`) | 17225, 8492, 6481 (7668) | `.xmi` input |
| Viewpoint | none: the prototype has no concrete syntax | | hand-written IR viewpoint (R-LIB-9: derived viewpoints are not used for curated material) |
| Simulation scenario, validation | none | | R-LIB-9 lists them for the example tier «where it applies» |

Size, **estimated, not measured**: today's examples hold 1250 to 1490 store chars per D-record and compress about
2.6 to 1 (`petri-producer-consumer`: 208 records, store 260091 chars, 98265 bytes on disk). The three models above
are 240 + 119 + 89 = 448 objects; with one conformity `DValue` per feature and the metamodel's 38 classes and 71
features, the store holds in the order of 1500 to 2000 records, 2 to 3 MB of JSON, **0.7 to 1 MB on disk**, against
60 to 115 KB for the seven entries today. Because the Templates page fetches every entry's file on page load, that
weight is paid by every visit of the page, not only by a Clone. Taking `arb3` (108 objects) instead of `arb3_rr`
and a single battery model halves it.

The generator itself is cheap: 20698 chars in the store, and the whole test store with it compresses to 13482
bytes.

## 6. Question 4: textual notation

Pending.

## 7. Question 5: Brief and JjTL

Pending.

## 8. Plan for Phase 2

Pending.

## 9. Risks

Pending.

## 10. Questions for Alfonso

Pending.
