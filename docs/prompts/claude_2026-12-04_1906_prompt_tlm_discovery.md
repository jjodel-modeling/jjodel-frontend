# Transaction-Level Modeling between Brief and SyncRTL, lane L3: discovery

Prompt-ID: P-2026-12-04-1906
Chat: C-2026-12-04-0035
Status: da eseguire
Lane: discovery (read-only on product code; one report and probe files)
Depends: P-2026-12-04-1748 (discovery, merged by P-2026-12-04-1900)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-04 18:14 «Brief -> FF -> SyncRTL», 18:18 «Transaction-Level Modeling, usiamo questo nome»)
Front: hw-notation

Worktree: `/Users/alfonso/jjodel-w-tlm`, branch `tlm-discovery`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1906 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit the report after each question answered. Run `uptime` before every test run; above 40, wait. Run any Python with `PYTHONDONTWRITEBYTECODE=1`; never write into `/Users/alfonso/Downloads/micron-proto`.

## Context

Rows R-HWF-1 to R-HWF-8 and R-OL-1 to R-OL-12 of `docs/decisions.md`; `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` (OL-Core, §9.2 and §9.4); §7 and §8 of `docs/discovery/discovery_2026-12-04_syncrtl_in_jjodel.md` and its q5 probe (Brief2SyncRTL on the 21 kernel Briefs). In micron-proto: `metamodels/Brief.ecore`, `transformation/Brief2SyncRTL.jjtl`, `models/kernel/`, `docs/brief-kernel.md`, and for the core `spec/` and `tools/rv_cosim.py` (Sail and Unicorn as independent semantics).

## COSA

1. **Vocabulary.** Propose the TLM metamodel of R-HWF-1 as a list of classes and features, untimed: architectural state, operations as guarded commands with parallel assignment, transactions for arbiters and controllers, properties inherited from the Brief. Say for each class whether OL-Core already has it, so that TLM can be an OL-Core profile where possible.
2. **Measure it on two cases.** Write by hand (in a probe, as data) the TLM model of `arb3_rr` and of `rv_pf4` from `models/kernel/`; count classes and objects; say what the Brief gives directly and what must come from the library or the transformation.
3. **Split of the transformation.** Map `Brief2SyncRTL.jjtl`'s rules onto Brief to TLM (what) and TLM to SyncRTL (how, with the microarchitecture as a parameter). List the rules that do not split cleanly.
4. **Checks of R-HWF-2.** For each link, which existing tool runs it today (nuXmv, the Jjodel simulator, Sail/Unicorn co-simulation, Verilator testbenches), what is missing, and the refinement relation TLM to SyncRTL for the two cases (state to registers, one operation to cycles).
5. **Plan.** Lanes for L4 and L5 with disjoint file sets and gates, and the questions for Alfonso.

## COME

Read-only on product code. Probes in `docs/discovery/harness/probe_2026-12-04_tlm_*.test.ts`, run from `frontend/`. Report `docs/discovery/discovery_2026-12-04_tlm.md`, opening with `## 0. Answer in brief`, then objective, files read, findings per question, risks, questions for Alfonso each with `Recommended:`. Gates: `check:docs`.

## Closure

Log entry in `docs/log-inbox/hw-notation.md`, commit. `Outcome: hard-stop`.

## NON FARE

No product code, no tests outside `docs/discovery/harness/`, no decision row, no installs. No long dash anywhere except where the log format requires it.
