# JjSem: how efficient is a language specified with JjSem? Measure the cost of the semantic layer (discovery)

Prompt-ID: P-2026-12-13-0115
Chat: C-2026-12-13-0108
Front: object-layer
Lane: discovery (read-only on `src/`; measurements and their scripts live under `docs/discovery/`; no source change)
Status: da eseguire
Request: Alfonso, chat C-2026-12-13-0108, 2026-12-13 01:08 («prepara la discovery e procedi con /lane auto»)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-jjsembench`, branch `jjsem-efficiency-discovery`, cut from `alfonso-frontend-jjtl` at the commit
that adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-0115 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. Grep and read the parts you need: never
read a file over 600 lines whole (`OpsemGraphView.tsx` and `opsemCompile.ts` in particular), grep for the symbol and read
around it. No push, no merge, no probe in the browser (everything here runs in node or vitest). Every nuXmv call gets a
`timeout` of 120 s; a run that hits it is a data point («> 120 s»), not a failure.

## WHAT

Nobody has measured JjSem. The only evidence is that Tiny passes the oracle (`tiny.oracle.test.ts`): the semantics is
right, not fast. Alfonso wants the figure that is missing: what it costs to specify a language with JjSem instead of
writing its interpreter or its SMV model by hand, on two axes.

A. Execution. Steps per second of the OL nucleus running Tiny programs compiled from JjSem (`compileOpsem`, then
   `olFlatten`, then the nucleus), against the reference interpreter of Tiny that `tiny.oracle.test.ts` already contains
   (written from memo §6 directly over the `TextObject`s). That interpreter is the hand-written baseline; reuse it, do
   not write a new one.
B. Verification. Time, memory and, under BDD, the peak node count of nuXmv on the `.smv` that `opsemToSmv` produces,
   against an `.smv` written by hand for the same programs. Engines: BDD reachability (`compute_reachable`), and
   `check_invar_ic3` (or `check_invar_bmc` with a stated bound when IC3 is not available on an invariant).

Plus four structural counts per program, because they explain the numbers: values of the program counter, state bits
in the `.smv`, operations in the flattened program, and micro-steps per source statement (how many nucleus steps one
Tiny assignment, one test and one loop iteration take). The last one is the suspected key factor: say whether an `eval`
declaration is atomic (a `DEFINE` or one step) or spreads the evaluation of sub-expressions over intermediate positions.

## WHERE and HOW

1. Orientation, grep only: `frontend/src/model/opsem/{opsemCompile,opsemDesugar,opsemSmv}.ts`,
   `frontend/src/model/objectLayer/{olFlatten,olNucleus,olToSmv,olSmvExport}.ts`, the reference interpreter and the
   nucleus driver inside `opsem/__tests__/tiny.oracle.test.ts`, the fixtures `opsem/__tests__/fixtures/tiny..tiny4`
   (`tinyFixture.ts` loads them). Find how the nucleus selects a candidate at each step: does it evaluate every guard of
   every flattened operation, or does it dispatch on the program counter? Record file:line.
2. Workload, parametric in size: (a) a counting loop to N, N in {10, 100, 1000} or the largest the domains allow;
   (b) `gcd` from the fixture over several inputs; (c) one program with nested loops or `For` (tiny4). Use the Tiny
   dialect of the richest fixture that has what you need; state which one. Record the integer domain Tiny uses
   (range or bit width) and, if it is a parameter, measure B at two widths.
3. Bench A: a script under `docs/discovery/bench_jjsem/` run with vitest or `node --experimental-strip-types` that
   imports the existing modules read-only. Separate compile time (parse, desugar, compile, flatten) from run time. Warm
   up, then the median of 5 runs. Report steps, wall time, steps per second, and the ratio JjSem / reference for the same
   program measured in source statements executed, not nucleus steps (otherwise the micro-steps hide the overhead).
4. Bench B: generate the `.smv` through `opsemToSmv` for the same programs; write the hand `.smv` for (a) and (b) in
   `docs/discovery/bench_jjsem/hand/`, with the same observable variables and one invariant per program that holds and
   one that fails, so both sides answer the same question; check that the verdicts agree. nuXmv is
   `~/.local/bin/nuXmv`; use `-int` with a command file and `print_usage`; for BDD, `print_reachable_states` and the node
   statistics nuXmv offers. Never touch `fixtures/tiny/opsem-oracle.json` and never set `OPSEM_WRITE_ORACLE`.
5. Where the overhead comes from: for each axis, rank the causes you can show with a number (guard scan per step, JjEL
   interpretation, state copy for the parallel assignment, micro-steps, extra state bits in the `.smv`, frame
   conditions). For each, a fix proposal with the files it would touch and an estimate of its effect, without
   implementing it.
6. Report `docs/discovery/discovery_2026-12-13_jjsem_efficiency.md`: objective, machine and load average at measure
   time (`uptime` before each bench), files read with paths, workload, the two tables (A and B) with ratios, the
   structural counts, causes ranked, fix proposals, threats to validity (load, warm-up, a reference interpreter that is
   not optimised either), and questions for Alfonso with a `Recommended:` each. Add a short section «For the paper»:
   three sentences stating what the numbers allow us to claim and what they do not.
7. Commit only the report, the scripts and the hand `.smv` under `docs/discovery/bench_jjsem/`, the log entry in
   `docs/claude-code-log.md` and the Status flip of this prompt, each with `git add <file>`. Hard stop after it.

## REFERENCES

`docs/ratifiche/claude_2026-12-05_memo_textual_languages_olcore.md` (OL-Core as the only semantic domain, Tiny as first
textual front end), `docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md` (§6 Tiny semantics, §7 the
SMV model), `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md`, the fragment-form discovery
`docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` (premises F1..F9), R-OPS rows in `docs/decisions.md`.
