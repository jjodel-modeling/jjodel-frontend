# Chat C-2026-12-13-0108: how efficient is a language specified with JjSem (2026-12-13 01:05 to 05:45)

Front `object-layer` (JjSem). Opened by Alfonso's question (01:05, his words: quanto è efficiente un linguaggio specificato con JjSem ?), then `/lane auto` (01:08, his words: prepara la discovery e procedi con /lane auto). At 01:14 he authorised adopting every recommendation of the lanes (his words: se le domande hanno una raccomandazione procedi); at 01:15 the push and the removal of this chat's worktrees and branches (his words: puoi procedere con il push ed anche con la cancellazione del worktree e rami). Repo copy: `docs/sessioni/sessione_2026-12-13_jjsem_efficiency.md`.

## State at the end

- Trunk and origin at the checkpoint commit, on top of the merge of P-2026-12-13-0531 (idle rerun, `368809c36`, resolved in `917cfd127`). Nothing waits for a push.
- The last merge saw `requiredParts.test.ts` red: it came with the merge P-2026-12-13-0442 of the chat that owns the EBNF required-parts lanes (P-2026-12-13-0106, -0150) (EBNF required parts, exited 1), not from this chat, whose merge touched nothing under `frontend/src`. That chat should check it.
- Every worktree and branch of this chat is removed: `jjsembench`, `olpcindex`, `olsmvdet`, `olclosures`, `jjsemrerun`.
- No lane of this chat is running.

## Done

| Lane | Prompt | Merge | Result |
|---|---|---|---|
| Efficiency discovery (execution and verification cost) | P-2026-12-13-0115 | `776a79f4a` (P-2026-12-13-0147) | report `docs/discovery/discovery_2026-12-13_jjsem_efficiency.md`, bench `docs/discovery/bench_jjsem/` |
| OL nucleus: guards indexed by pc, one scan per step | P-2026-12-13-0145 | `77ec5ce08` (P-2026-12-13-0245) | 2.3x to 10.8x per step; `positionIndex` option |
| Deterministic sel-free SMV emission, impact note | P-2026-12-13-0146 | `c4627f373` (P-2026-12-13-0306) | negative: 1.65x to 1.96x slower BDD; emission kept |
| OL nucleus: expressions compiled once to closures | P-2026-12-13-0310 | `3b2ee4cc9` (P-2026-12-13-0416) | a further 1.4x to 2.0x; `olCompileExpr.ts`, `compiledExpressions` option |
| Tuned hand interpreter, benches rerun near idle | P-2026-12-13-0311 | P-2026-12-13-0531 | ratios below; «For the paper» rewritten |

Every merge stopped on `vitest` and `check:docs` and was resolved by the chat (`lane-run resolve`) after comparing reds before and after: the new reds were load timeouts that passed alone (`ebnfDiagnostics`, `textDebug`, `lowerBound`). P-2026-12-13-0407 was stopped by the chat (another chat's merge held the trunk) and is marked superseded by P-2026-12-13-0416.

## Findings (for the paper)

- Verification: on the same Tiny programs and invariants nuXmv gives the same verdicts and reachable sets on the generated `.smv` as on a hand model, within 0.7x to 1.7x in BDD time and 0.7x to 1.5x in IC3. No micro-steps: `eval` is unrolled at compile time, one source statement is one transition.
- Execution: production nucleus over the oracle's straightforward reference interpreter went from 15x to 21x (start of the night) to 2.1x to 4.1x after the two fixes; over a tuned hand interpreter (closures, typed arrays, 7.5 to 13 ns per step) it is still 78x to 111x. Production is about 0.8 to 1.4 µs per step.
- Load: the rerun started at load 6 to 7 (a VM uses about 2 cores permanently, and other chats' lanes ran). Recommendation adopted: use these numbers with the load stated, since the claims rest on ratios within one run.

## Decisions (recommendations adopted on Alfonso's standing delegation of 01:14)

- Efficiency report Q1 to Q5: pc index then closures (done); deterministic emission studied (done, negative); idle rerun and tuned baseline (done); tiny4 `Block` step kept.
- Deterministic report Q1: keep today's emission (Q2 of the efficiency report closed as measured-negative); Q2 `detr` as third side of the rerun (done); Q3 ticket below; Q4 left to a follow-up of the pc index.
- Idle rerun Q: use the numbers with the load stated.

## Open

- Ticket, low priority: the witness reader (`counterexample.ts:118-120`) should refuse a trace with no input blocks instead of returning an empty scenario; today's emission always has `IVAR sel`, so it cannot happen yet.
- Closures fall back to JjEL on some expressions (for4: 56, nest_30x30: 18, gcd_1000: 15): widening the compiled subset is the next execution step if wanted. A step is now mostly bookkeeping, not evaluation.
- Whole-program determinism check as a compiler output (deterministic report Q4): not decided.
- The 11 worktrees left by chat C-2026-12-12-1200 are untouched; Alfonso decides.
- Lessons: two chats merged on the trunk at the same time twice tonight; `lane-run merge --direct` does not wait for another chat's `direct-run`. A lock or a check in `lane-run` would avoid it. osascript calls that start a merge exceed the bridge limit but the worker survives.
