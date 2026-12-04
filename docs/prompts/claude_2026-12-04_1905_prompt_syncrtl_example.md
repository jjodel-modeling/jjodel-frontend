# SyncRTL in Jjodel, lane L1: the gallery example «SyncRTL to SystemVerilog»

Prompt-ID: P-2026-12-04-1905
Chat: C-2026-12-04-0035
Status: da eseguire
Lane: full (gallery example, build script, viewpoint, oracle test; no critical zone)
Depends: P-2026-12-04-1748 (discovery, merged by P-2026-12-04-1900)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-04 17:32 «vorrei avere verilog dentro jjodel», 17:43 micron-proto is open material)
Front: hw-notation

Worktree: `/Users/alfonso/jjodel-w-syncrtlex`, branch `syncrtl-example`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1905 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit in steps as soon as each step's gates are green, so that a context stop loses little. Run `uptime` before every test run and note the load; above 40, wait and retry rather than run. Run any Python with `PYTHONDONTWRITEBYTECODE=1`; never write into `/Users/alfonso/Downloads/micron-proto`.

## Context

Read §0, §5 and §8 (lane L1) of `docs/discovery/discovery_2026-12-04_syncrtl_in_jjodel.md` and rows R-HWF-1 to R-HWF-8 and R-LIB of `docs/decisions.md`; the probes of the discovery under `docs/discovery/harness/probe_2026-12-04_syncrtl_*` show the import paths that work (Ecore up to `EcoreParser.parse`, `decodeGeneratorFile`/`resolveImported`/`planImport`, `importM1FromXML`). Do not re-read the whole prototype.

## COSA

1. Copy into `frontend/public/examples/syncrtl/` (R-HWF-5) from micron-proto: `metamodels/SyncRTL.ecore`, `templates/generator-syncrtl.json`, `out/arb3-syncrtl.xmi`, `out/battery/battery-alu` XMI, and the expected outputs of those two models (`.sv`, `_sva.sv`, `.smv`, `.rtl`) as test oracles; a short `README.md` in English naming the source, its license status (open material of the Jjodel and Micron collaboration) and what each file is.
2. A build script modeled on `build-codegen-examples.ts` that writes the example's `.jjodel` project from those sources through the app's own import code, and the catalog row (tier `example`, R-HWF-3), as `build-gallery.ts` expects.
3. A hand-written viewpoint for SyncRTL models (the IR authoring conventions of the existing examples): a module with its ports, registers, wires and properties readable on the canvas, expressions shown as text (R-EXP projection where available), not one node per subexpression.
4. An oracle test: building the example and generating the four files for each model gives output byte-identical to the expected files of item 1.
5. Measure the entry's size on disk. If it exceeds 300 KB (R-HWF-4), stop as below; do not add `arb3_rr` unless the measured size with it stays within budget.
6. A probe on the lane's port: open the gallery, open the example, open `arb3`, generate, check `design.sv` appears and equals the expected file; 0 page and console errors; crops of the gallery card, the canvas with the viewpoint, and the generated `design.sv` under `~/.jjodel-lanes/P-2026-12-04-1905/shots/`.

## COME

Short discovery report first in `docs/discovery/discovery_2026-12-04_syncrtl_example.md` (gallery and example conventions, where the build script hooks in), then implement without stopping. Gates: typecheck, `typecheck:scripts`, build, vitest of `codegen/`, `check:scripts`, `check:addonly`, `check:docs`, the probe. Report the measured size in the log entry.

## Closure

Log entry in `docs/log-inbox/hw-notation.md`. No decision row. `Outcome: hard-stop` (the chat checks the crops before the merge).

## HARD STOP

`Outcome: question` with `Recommended:` if the entry exceeds 300 KB, if the example needs a change in product code outside the gallery and example scripts, or if any generated file differs from the expected one.

## NON FARE

No change to the generator templates' semantics, the importers, `package.json`, the vitest configuration, `lane-run.mjs` or the merge gate. No new dependency. No long dash anywhere except where the log format requires it.
