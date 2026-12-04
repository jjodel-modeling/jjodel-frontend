# SyncRTL in Jjodel: discovery for bringing the micron-proto RTL language, its SystemVerilog generator and its models into the app

Prompt-ID: P-2026-12-04-1748
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-04 · lane discovery · 3861707de · discovery only, report docs/discovery/discovery_2026-12-04_syncrtl_in_jjodel.md
Lane: discovery (read-only on product code; one report and probe files)
Depends: none
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-04 17:32 «vorrei avere verilog dentro jjodel», 17:43 «tutto il materiale in micron-proto è aperto»)
Front: hw-notation

Worktree: `/Users/alfonso/jjodel-w-syncrtl`, branch `syncrtl-in-jjodel`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1748 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Run `uptime` before every test run and note the load; above 40, wait and retry rather than run.

## Context

`/Users/alfonso/Downloads/micron-proto` (read only; Alfonso: all of it is open material) is a prototype built against this repo at commit `3addb64` plus `jjodel-patch/jjtl-nested-feature-forall.diff` (the `extraBindings` change now appears in `frontend/src/jjtl/executor/executor.ts`; confirm it is equivalent). Its `README.md` is the map. The parts that matter here: `metamodels/SyncRTL.ecore` (v2.2; later 2.4 adds shifts), `templates/generator-syncrtl.json` (the generator to import in the app's Generators panel: `design.sv`, `design.sva.sv`, `design.smv`, `design.rtl`), `templates/build_templates.py`, the models `out/*-syncrtl.xmi` and `out/battery/`, the expected outputs `out/*.sv`, `out/*_sva.sv`, `out/*.smv`, `out/*.rtl`, the probes `probes/hwproto_*.test.ts`, the textual syntax `docs/syncrtl-text.md` with its Python parser `tools/syncrtl_text.py`, and the coverage studies `docs/coverage-ibex-*.md`. Read the decisions of front `hw-notation` (R-BV, R-EXP) in `docs/decisions.md` and the textual front's step C (measured on SyncRTL expressions).

## COSA

Answer, measuring where a number is possible:

1. **Does it still run on the trunk?** Import `SyncRTL.ecore` through the app's Ecore importer path, `generator-syncrtl.json` through the generator import path, and `arb3_rr-syncrtl.xmi` (and the battery models) through the XMI importer, in node, as the prototype's probes do. Print the four files and compare them with `out/`: byte-identical, or list every difference with its cause.
2. **SystemVerilog check.** If `verilator` or `iverilog` is installed (`which`), lint the generated `.sv` files and report; if not, say so and do not install anything.
3. **Packaging as an example.** How built-in example projects and templates are stored and loaded today (library gallery, Templates page, project templates; read the R-LIB rows): what a «SyncRTL → SystemVerilog» example needs (metamodel, generator, two or three models), its size, and whether the generator survives a save and reload.
4. **Textual notation.** How close Jjodel's textual annotations come to `docs/syncrtl-text.md`: print the SyncRTL grammar Jjodel derives today with the best record you can write, and list the constructs of that EBNF that the annotations cannot express. Do not write the record into product code.
5. **Brief and JjTL.** Does `transformation/Brief2SyncRTL.jjtl` run on the trunk on one kernel Brief (`models/kernel/`) and produce the same SyncRTL as `out/`? Report, do not fix.
6. **Plan.** Lanes for Phase 2 with disjoint file sets, in order, each with its gates, starting with the example project.

## COME

Read-only on product code. Probes go in `docs/discovery/harness/probe_2026-12-04_syncrtl_*.test.ts` and run through the frontend's vitest (from `frontend/`), reading inputs by absolute path from micron-proto; never copy micron-proto files into the repo in this lane. The report is `docs/discovery/discovery_2026-12-04_syncrtl_in_jjodel.md`, mandatory, opening with `## 0. Answer in brief`, then objective, files read with full paths, findings per question, risks, questions for Alfonso each with a `Recommended:` answer. Commit the report and probes after each question answered, so that a context stop loses little. Gates: `check:docs`.

## Closure

Log entry in `docs/log-inbox/hw-notation.md`, commit. `Outcome: hard-stop` (Phase 2 needs the chat).

## NON FARE

No product code, no tests outside `docs/discovery/harness/`, no decision row, no installs, no writes into micron-proto. No long dash anywhere except where the log format requires it.
