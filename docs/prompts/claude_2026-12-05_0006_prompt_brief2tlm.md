# Transaction-Level Modeling, lane L4: Brief to TLM

Prompt-ID: P-2026-12-05-0006
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-05 · lane full · 9417a3896 · 21 kernel Briefs, 5 arbiter verdicts equal micron-proto, 7 cores skipped over 60 s · hard-stop reviewed by the chat
Lane: full (example sources, one bridge file and its test; no critical zone)
Depends: P-2026-12-04-1906 (TLM discovery, merged by P-2026-12-04-1954), P-2026-12-04-1905 (SyncRTL example, merged by P-2026-12-04-2039)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-05 00:04 «ok alle raccomandazioni» on questions A to F of the TLM discovery)
Front: hw-notation

Worktree: `/Users/alfonso/jjodel-w-brief2tlm`, branch `brief2tlm`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-05-0006 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Run `uptime` before every test run; above 40, wait. Run any Python with `PYTHONDONTWRITEBYTECODE=1`; never write into `/Users/alfonso/Downloads/micron-proto`.

Context budget: the last lanes of this front hit the context ceiling within minutes. Read files by line range, keep tool output short (`tail`, `grep`, `wc`), never print a whole XMI or JSON, and commit each step as soon as its gates are green, so that a fresh session loses nothing.

## Context

Read, in this order and only these: rows R-HWF-1 to R-HWF-14 of `docs/decisions.md` (`npm run decisions -- R-HWF-1 R-HWF-9 R-HWF-11 R-HWF-12`); §0, §3, §4 and §7 (lane L4) of `docs/discovery/discovery_2026-12-04_tlm.md`; the probes `docs/discovery/harness/probe_2026-12-04_tlm_q2_cases.test.ts` (the hand-written TLM models of `arb3_rr` and `rv_pf4`, and how they reach nuXmv through `olToSmv`); `frontend/src/model/objectLayer/fromCompiledNet.ts` as the model of a bridge to `OlProgram`. In micron-proto, read by range: `metamodels/Brief.ecore`, `transformation/Brief2SyncRTL.jjtl` (the rules the discovery assigned to Brief to TLM, §5), `models/kernel/` (21 Briefs), `docs/brief-kernel.md`, and the kernel library the Briefs pick from.

## COSA

1. **TLM metamodel** (R-HWF-12): a small Ecore of its own in `frontend/public/examples/syncrtl/tlm/TLM.ecore` with the concepts of §3: program, component class and object, typed state, frozen parameter, reference, operation with guard and parallel assignment, operation parameter, environment input, property, halt; markers for transaction (with initiator), decode (mask and match), port role; `withdraw` as an ordinary operation (R-HWF-14); an origin attribute. Indexed state is not here (R-HWF-13): work around it as the q2 probe did.
2. **Brief metamodel** (R-HWF-7): copy `Brief.ecore` to `.../tlm/Brief.ecore`.
3. **Template-free library slots** (R-HWF-11): for each library item used by the 21 kernel Briefs, a second effect slot over architectural names, in `.../tlm/library-tlm.*` (format as the discovery proposes; say which in the report). The current slots are not changed.
4. **`Brief2TLM.jjtl`** in `.../tlm/`: the "what" rules of §5, with the arbitration policy in TLM (R-HWF-9) and bounds in transactions (R-HWF-10).
5. **Bridge** `frontend/src/model/objectLayer/fromTlm.ts` (TLM model to `OlProgram`), beside `fromCompiledNet.ts`, and its test `frontend/src/model/objectLayer/__tests__/fromTlm.test.ts`.
6. **Gates on the 21 kernel Briefs**, in that test or a sibling test in the same folder: Brief to TLM runs on all 21; the bridge and `olToSmv` accept every result; for the arbiter Briefs the nuXmv verdicts equal those of micron-proto `out/*.nuxmv.md`; for cores, decode exists for every pick and `!halted` holds. Copy into `.../tlm/fixtures/` only the Brief XMI and expected verdicts the test reads.

## COME

Short discovery report first, `docs/discovery/discovery_2026-12-05_brief2tlm.md` (what you read, the plan, the file list), committed; then implement without stopping. Gates: `typecheck`, `build`, vitest of `src/model/objectLayer/`, `check:scripts`, `check:addonly`, `check:docs`. nuXmv runs: if one exceeds 60 s, record it and skip it with a note rather than wait.

## Closure

Log entry in `docs/log-inbox/hw-notation.md`. No decision row. `Outcome: hard-stop`.

## HARD STOP

`Outcome: question` with `Recommended:` if the TLM metamodel needs a concept §3 does not list, if a kernel Brief cannot be translated without changing `Brief.ecore`, if a verdict differs from micron-proto's, or if a change to product code outside `frontend/src/model/objectLayer/fromTlm.ts` seems needed.

## NON FARE

No TLM to SyncRTL, no refinement observers, no cosimulation (lanes L5 and L6). No change to `olToSmv`, OL-Core, the SyncRTL example of P-2026-12-04-1905, the gallery, `package.json`, the vitest configuration, `lane-run.mjs` or the merge gate. No new dependency. No long dash anywhere except where the log format requires it.
