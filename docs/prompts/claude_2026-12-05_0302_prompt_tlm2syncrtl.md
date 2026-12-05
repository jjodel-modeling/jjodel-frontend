# Transaction-Level Modeling, lane L5: TLM to SyncRTL and refinement

Prompt-ID: P-2026-12-05-0302
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-05 · lane full · 7452761d9 · log entry in docs/log-inbox/hw-notation.md
Lane: full (example sources and tests; no critical zone, no product code outside `frontend/src/model/objectLayer/`)
Depends: P-2026-12-05-0006 (Brief to TLM, merged by P-2026-12-05-0112), P-2026-12-04-1906 (TLM discovery, §7 lane L5)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-05 03:00 «lancia L5 in /lane auto»)
Front: hw-notation

Worktree: `/Users/alfonso/jjodel-w-tlm2rtl`, branch `tlm2syncrtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-05-0302 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Run `uptime` before every test run; above 40, wait. Run any Python with `PYTHONDONTWRITEBYTECODE=1`; never write into `/Users/alfonso/Downloads/micron-proto`.

Context budget: every lane of this front hit the context ceiling in 5 to 15 minutes. Read files by line range, keep tool output short (`tail`, `grep`, `wc`), never print a whole XMI, JSON or `.smv`, and commit each step as soon as its gates are green. Write the handoff with exactly the headings Task, Scope, Decisions taken, Evidence, Current diff, Remaining checks.

## Context

Rows R-HWF-1 to R-HWF-14 of `docs/decisions.md` (`npm run decisions -- R-HWF-1 R-HWF-2 R-HWF-9 R-HWF-10 R-HWF-12`); §5, §6 and §7 (lane L5) of `docs/discovery/discovery_2026-12-04_tlm.md` and its probe `docs/discovery/harness/probe_2026-12-04_tlm_q4_*` if present (refinement of `arb3_rr`, 24 of 24); the L4 log entry in `docs/log-inbox/hw-notation.md` and its discovery `docs/discovery/discovery_2026-12-05_brief2tlm.md`. Files of L4, read only: `frontend/public/examples/syncrtl/tlm/TLM.ecore` (`EnvInput`, `Decode.inputName`), `Brief2TLM.jjtl`, `library-tlm.xmi`, `fixtures/`, `frontend/src/model/objectLayer/fromTlm.ts` and its test. The q5 oracle: `docs/discovery/discovery_2026-12-04_syncrtl_in_jjodel.md` §7 and its probe `probe_2026-12-04_syncrtl_q5_jjtl.test.ts` (Brief2SyncRTL on 21 kernel Briefs). In micron-proto, by range: `transformation/Brief2SyncRTL.jjtl` (the "how" rules of the TLM discovery §5: realization template, exposes, decoders, requirement patterns, the `reference`/`shadow`/`chk` macro), `metamodels/SyncRTL.ecore`, `templates/`.

## COSA

1. **`TLM2SyncRTL.jjtl`** in `frontend/public/examples/syncrtl/tlm/`, with the realization template as its parameter (R-HWF-1): the "how" rules of the discovery §5. Bounds stated in transactions become cycle properties derived from the template's latency (R-HWF-10). Never emit an empty n-ary `and()` or `or()`.
2. **Refinement observers** generated from the TLM model, in `.../tlm/refinement/`: the `reference`, `shadow`, `chk` shape fed by each TLM operation's body, replacing the requirement patterns written over cycle-level signals.
3. **Arbiter product check**: for `arb3_rr` and `arb3_fixed`, a nuXmv check that the SyncRTL grant choice refines the TLM one (the q4 measure of the discovery, now generated).
4. **Gate, the q5 oracle through the composition**: for the 21 kernel Briefs, Brief to TLM (L4) then TLM to SyncRTL yields the SyncRTL that `Brief2SyncRTL.jjtl` yields, modulo the properties replaced by generated observers, which must give the same nuXmv verdicts. Record a structural diff per Brief when not identical. nuXmv runs over 60 s are recorded as skipped, as in L4.
5. **Tests** in `frontend/src/model/objectLayer/__tests__/tlm2syncrtl*.test.ts`; fixtures only under the L4 `fixtures/` folder conventions, but do not add more than 300 KB of new fixture files: reuse L4's.

## COME

Short discovery report first, `docs/discovery/discovery_2026-12-05_tlm2syncrtl.md` (rule split, observer shape, file list, how the oracle is computed), committed; then implement without stopping. Gates: `typecheck`, `build`, vitest of `src/model/objectLayer/`, `check:scripts`, `check:addonly`, `check:docs` (B and D are red on the trunk for entries outside this lane; say so, do not fix them).

## Closure

Log entry in `docs/log-inbox/hw-notation.md`; flip this prompt's `Status:` line in the same docs commit as the log entry. No decision row. `Outcome: hard-stop`.

## HARD STOP

`Outcome: question` with `Recommended:` if the composition cannot reproduce a kernel Brief without changing `TLM.ecore` or `Brief2TLM.jjtl` (L4's files), if a generated observer gives a different verdict from the pattern it replaces, or if a change to product code outside `frontend/src/model/objectLayer/` seems needed.

## NON FARE

No change to L4's files (`TLM.ecore`, `Brief2TLM.jjtl`, `library-tlm.xmi`, `fromTlm.ts`), to `olToSmv`, OL-Core, the SyncRTL gallery example, the generator templates, `package.json`, the vitest configuration, `lane-run.mjs` or the merge gate. No cosimulation (L6). No new dependency. No long dash anywhere except where the log format requires it.
