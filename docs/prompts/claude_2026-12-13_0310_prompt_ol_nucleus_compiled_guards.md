# Prompt for Claude Code: OL nucleus, guards and effects compiled once to closures instead of interpreted JjEL

Prompt-ID: P-2026-12-13-0310
Chat: C-2026-12-13-0108
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-13-0145 (pc index, merged as P-2026-12-13-0245)
Request: Alfonso, chat C-2026-12-13-0108, 2026-12-13 01:14 («se le domande hanno una raccomandazione procedi»), adopting question 1 of the efficiency report, second half
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-olclosures`, branch `ol-nucleus-compiled-guards`, cut from `alfonso-frontend-jjtl` at the commit
that adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-0310 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 75 minutes. `olNucleus.ts` (about 500 lines after
the pc index): read it whole once; grep the rest, never read the JjEL evaluator whole. No push, no merge, no browser
probe. If the context gets tight, commit what is green before writing the report section.

## COSA

Second execution fix of the efficiency report (`docs/discovery/discovery_2026-12-13_jjsem_efficiency.md`, §5.1 cause 1,
§8 question 1, recommendation adopted; follow-up section of P-2026-12-13-0145 for the numbers after the pc index). The
first cost of a step is the interpretation of JjEL: each guard and each effect builds a fresh `EvaluationContext`, calls
`registerBitVectorConstructors` and walks the generic AST (`olNucleus.ts`, the evaluation helpers around the old lines
158-169). The report measured the same compiled expressions about 50x to 100x faster with a specialised walker.

1. **Compile once per run.** For each flattened operation, compile its `pre` and each effect right-hand side to a
   closure `(state, event) => value` over the subset of JjEL that OL-Core uses (literals, state reads, event reads,
   boolean connectives, comparison, arithmetic and bit-vector operators that `olToSmv`/`olExprToSmv` accept). Bit-vector
   semantics (width, wrap or range, the halting checks) must be exactly the evaluator's: reuse its helpers, do not
   reimplement arithmetic.
2. **Fallback.** Any node outside the subset makes that one expression fall back to today's JjEL evaluation; record the
   count of fallbacks per program (a debug field or a test hook, no UI).
3. **JjEL stays the oracle.** An option `compiledExpressions?: boolean` in `OlNucleusOptions` (additive, on by default)
   lets the tests run both paths. Semantics unchanged: same candidates, outcomes, halts, discard, quiescence, traces.

## DOVE

A new pure module `frontend/src/model/objectLayer/olCompileExpr.ts` (check the name is free with a grep first), the
wiring in `frontend/src/model/objectLayer/olNucleus.ts`, tests in `frontend/src/model/objectLayer/__tests__/` (one new
file: for every fixture program reachable from the existing tests, Tiny tiny..tiny4, the Petri and DCN fixtures used
by `smvOracle.test.ts`, seeded random walks of 300 steps with and without `compiledExpressions`, equal states, outcomes
and halts at every step; plus unit tests on bit-vector overflow and range halts). No exported interface changed or
removed.

## COME

Baseline first: `objectLayer`, `opsem` and `editor-v2/sim` suites, green and red names recorded. After: the same suites
including `tiny.oracle`, `tiny2.oracle`, `smvOracle` and the DCN nucleus tests, as green as before; `npx tsc --noEmit`
clean. Then rerun bench A (`docs/discovery/bench_jjsem/`) and add to the report a section «Follow-up P-2026-12-13-0310»
with production µs per step before and after for count1000, gcd_1000_1_w1023, nest_30x30 and for4, the ratio to the
reference interpreter, the fallback count per program, and the load average. Never set `OPSEM_WRITE_ORACLE` or
`OL_WRITE_ORACLE`.

Commits with `git add <file>`: code and tests in one `perf:` commit, the report section in one `docs:` commit, the log
entry at the end of `docs/log-inbox/object-layer.md`, the Status flip. Hard stop after it.

## RIFERIMENTI

The efficiency report (§3.1, §5.1, §6, follow-up P-2026-12-13-0145), R-OL-1, R-OL-5, R-OL-13 (haltWhen, haltUnless),
R-OL-17, `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md`.
