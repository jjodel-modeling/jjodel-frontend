# OL to SMV: a deterministic ASSIGN emission without `sel` when the program is deterministic (impact discovery)

Prompt-ID: P-2026-12-13-0146
Chat: C-2026-12-13-0108
Front: object-layer
Lane: discovery (read-only plus measurements under `docs/discovery/`; no source change)
Status: da eseguire
Depends: P-2026-12-13-0115 (JjSem efficiency discovery, merged)
Request: Alfonso, chat C-2026-12-13-0108, 2026-12-13 01:14 («se le domande hanno una raccomandazione procedi»), adopting question 2 of the report
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-olsmvdet`, branch `ol-smv-deterministic-discovery`, cut from `alfonso-frontend-jjtl` at the commit
that adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-0146 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 50 minutes. `olToSmv.ts` is 498 lines: read it
whole once; grep the rest. No push, no merge, no browser probe. Every nuXmv call with `timeout 120`.

## WHAT

The efficiency report (`docs/discovery/discovery_2026-12-13_jjsem_efficiency.md`, §5.2 cause 1, §8 question 2,
recommendation adopted) found that the generated `.smv` carries an `IVAR sel` of ceil(log2(ops + 1)) bits and one
relational `TRANS` with explicit frame conditions, while a sequential Tiny program enables at most one operation per
state and needs no scheduler. `olToSmv.ts` is shared by every OL front end (Petri `fromCompiledNet`, DCN `fromDcnRun`,
TLM `fromTlm`, JjSem `opsemSmv`), so before any code the chat needs the impact note the report asked for.

## WHERE and HOW

1. Map the emission: where `sel`, the `case` over `sel`, the frame conditions, `halted` and the `halt_*` checks are
   produced (file:line), and which front ends reach each path, with their oracles (`smvOracle.test.ts`,
   `tiny.oracle.test.ts`, `tiny2.oracle.test.ts`, the DCN oracle, `oracle:smv`). Say which oracles compare `.smv` text
   by hash and would need a rewrite of their stored oracle if the emission changed for them.
2. Determinism: what the compiler already knows (`OpsemCompileResult.dyn` and the nondeterminism check the report cites),
   whether it is a proof (at most one enabled operation in every reachable state) or a syntactic sufficient condition
   (pairwise disjoint guards on the pc literal), and how to pass the fact to `olToSmv` additively.
3. Design, not code: an emission `ASSIGN next(v) := case en_1 : e_1; ...; TRUE : v; esac` with one `case` per written
   variable, the `halted` handling, Interleave quiescence (no operation enabled) as the `TRUE : v` arm, R-OL-17's ψ count.
   Which front ends would opt in (only JjSem with the fact set, as the default proposal) and why the others stay on
   today's emission.
4. Measure the design by hand: write the deterministic variant of the generated `.smv` for count1000, gcd_255_1_w255 and
   gcd_1000_1_w1023 under `docs/discovery/bench_ol_det/`, run the report's `nuxmv.mjs` on both variants, report BDD time,
   peak nodes, BDD vars and IC3 time, and check that reachable sets and verdicts are equal.
5. Report `docs/discovery/discovery_2026-12-13_ol_smv_deterministic.md`: objective, files read, the emission map, the
   impact on each front end and oracle, the design, the measures, risks, the files a Phase 2 would touch, questions for
   Alfonso with a `Recommended:` each. Commit only the report, the files under `docs/discovery/bench_ol_det/`, the log
   entry in `docs/log-inbox/object-layer.md` and the Status flip, each with `git add <file>`. Hard stop after it.

## REFERENCES

The efficiency report above, `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` (§9.2 OL-Core, the back end),
R-OL-1, R-OL-5, R-OL-17..19 in `docs/decisions.md`, ticket #1111 (the back end under Sync keeps the first writer).
