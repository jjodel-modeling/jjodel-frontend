# Prompt for Claude Code: OL nucleus, guards indexed by program counter and one scan per step

Prompt-ID: P-2026-12-13-0145
Chat: C-2026-12-13-0108
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-13-0115 (JjSem efficiency discovery, merged)
Request: Alfonso, chat C-2026-12-13-0108, 2026-12-13 01:14 («se le domande hanno una raccomandazione procedi»), adopting question 1 of the report
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-olpcindex`, branch `ol-nucleus-pc-index`, cut from `alfonso-frontend-jjtl` at the commit that adds
this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-0145 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. `olNucleus.ts` is 430 lines: read it
whole once. Grep the rest. No push, no merge, no browser probe (the change is in a pure module; the tests and the bench
are the acceptance).

## COSA

First of the two execution fixes of the efficiency report (`docs/discovery/discovery_2026-12-13_jjsem_efficiency.md`,
§5.1 cause 2 and §8 question 1, recommendation adopted). Today the nucleus evaluates `2 x (ops + 1)` guards per step:
`candidates()` scans every flattened operation, then `step()` scans them again. The cost grows with the size of the
program (5.7 µs per step with 3 operations, 23.5 µs with 23).

1. **Index by program counter.** When every guard of the flattened program is a conjunction that contains an equality
   between one designated position attribute and a literal (the `pc` of a JjSem program; find how `opsemCompile.ts`
   and `OpsemTrace.operations` name it, and whether `olFlatten` keeps the conjunct recognisable), build once per run a
   map from that literal to the operations that require it, plus a residual list of operations whose guard has no such
   conjunct. At each step evaluate only the bucket of the current value plus the residual list. When the program has no
   designated position attribute (Petri, DCN front ends), the index is empty and every operation is residual: behaviour
   and cost unchanged for them.
2. **One scan per step.** Memoise the enabled set computed by `candidates()` for a configuration and reuse it in the
   `step()` that follows on the same configuration; invalidate on any change of state, selector or event.
3. Semantics unchanged: same candidates in the same order, same halts, same discard and quiescence, same traces. The
   index is an optimisation the outside cannot observe.

## DOVE

`frontend/src/model/objectLayer/olNucleus.ts` (index, memo). If the designated attribute cannot be recovered from the
flat program, carry it as an optional field computed by `olFlatten.ts` or passed through `OlNucleusOptions` (additive
only, no exported interface changed or removed). Tests in `frontend/src/model/objectLayer/__tests__/` (one new file for
the index: a program with a pc and one without, candidates equal with and without the index on random walks of 200
steps, seeded).

## COME

Before the change: run `objectLayer` and `opsem` suites and record the baseline (green and red names). After: the same
suites, plus `tiny.oracle.test.ts`, `tiny2.oracle.test.ts`, `smvOracle.test.ts` and the DCN nucleus tests that use
`olNucleus` (grep the importers), all as green as before; `npx tsc --noEmit` on the project clean. Then rerun bench A
of the report (`docs/discovery/bench_jjsem/`, its own instructions) and add to the report a short section
«Follow-up P-2026-12-13-0145» with the production µs per step before and after for count1000, gcd_1000, nest_30x30 and
for4, and the load average. Never set `OPSEM_WRITE_ORACLE` or `OL_WRITE_ORACLE`.

Commit with `git add <file>` per file: the code and test in one `perf:` commit, the report section in one `docs:`
commit, the log entry in `docs/log-inbox/object-layer.md` and the Status flip. Hard stop after it.

## RIFERIMENTI

The report above (§3.1 the scan, §5.1 the causes and estimates, §6 threats), R-OL-1 (step modes), R-OL-17 (ψ counts
every committed step, discard and quiescence included), `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md`.
