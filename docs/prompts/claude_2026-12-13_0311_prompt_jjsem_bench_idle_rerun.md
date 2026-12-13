# JjSem efficiency: a tuned hand interpreter as second baseline, and both benches rerun on an idle machine

Prompt-ID: P-2026-12-13-0311
Chat: C-2026-12-13-0108
Front: object-layer
Lane: discovery (measurements; scripts under `docs/discovery/`; no source change)
Status: da eseguire
Depends: P-2026-12-13-0310 (compiled guards); launch only when no other lane runs and the load average is below 2
Request: Alfonso, chat C-2026-12-13-0108, 2026-12-13 01:14 («se le domande hanno una raccomandazione procedi»), adopting questions 3 and 4 of the efficiency report and question 2 of the deterministic emission report
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-jjsemrerun`, branch `jjsem-bench-idle-rerun`, cut from `alfonso-frontend-jjtl` at the commit that
adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status`
are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-0311 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. Grep, do not read large files whole.
No push, no merge, no browser. Every nuXmv call limited to 120 s by the script (the Mac has no `timeout` binary).

## WHAT

Close the two measurement debts of `docs/discovery/discovery_2026-12-13_jjsem_efficiency.md` (§8 questions 3 and 4)
and of `docs/discovery/discovery_2026-12-13_ol_smv_deterministic.md` (§10 question 2), so that the paper can use the
figures.

1. **Tuned hand interpreter (Q4).** In `docs/discovery/bench_jjsem/`, a Tiny interpreter written for speed: the AST
   flattened once to arrays, each statement and expression compiled to a closure, state in a typed array, the same
   integer domain and overflow behaviour as the reference. It must agree with the reference interpreter of
   `tiny.oracle.test.ts` on every bench program (final state and statements executed). It lives in the bench only.
2. **Idle rerun (Q3).** Before each bench, `uptime`; if the 1-minute load is above 2, wait (poll every 60 s, at most 15
   minutes) and record the value at start. Rerun bench A with four columns: production nucleus (today's trunk, with the
   pc index and the compiled guards), the oracle's reference interpreter, the tuned interpreter, and the dyn/dispatch
   estimates the report used. Rerun bench B with three sides: the generated `.smv`, the hand `.smv`, and the `detr`
   variant of the deterministic report.
3. **Report update.** Add to the efficiency report a section «Idle rerun P-2026-12-13-0311» with the two tables, load
   at start of each bench, the ratios production / reference and production / tuned, and a rewritten «For the paper»
   paragraph that replaces the old one only if the numbers change its claims (keep the old text quoted below it).

## WHERE and HOW

Scripts and results only under `docs/discovery/bench_jjsem/` (new files `tuned.ts` and `results/idle/`). Reuse
`build.mjs`, `bench.ts`, `nuxmv.mjs` and the deterministic report's `gen_det.mjs`. Commit with `git add <file>`: the
scripts and results, then the report section, then the log entry at the end of `docs/log-inbox/object-layer.md`, then
the Status flip. Hard stop after it.

## REFERENCES

The two reports above, their bench folders, the follow-up sections of P-2026-12-13-0145 and P-2026-12-13-0310.
