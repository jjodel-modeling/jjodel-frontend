# Prompt for Claude Code: JjSem Fragments view, the else of an optional slot is drawn

Prompt-ID: P-2026-12-18-0815
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-18 · lane object-layer · 74f0b9e34 · verifica visiva non applicabile (probe crops before and after, read by the lane; Alfonso not yet)
Lane: full (single phase: the cause is known, discovery P-2026-12-17-2347 finding F8)
Front: object-layer
Depends: P-2026-12-17-2347 (slice B0)
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-18 08:10 («si», to this lane with merge and push when the checks are green). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-elsedrawn`, branch `jjsem-else-drawn`, cut from the trunk commit that adds this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -2` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-18-0815 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Ports 3000, 3001, 3003 are Alfonso's. Time limit 60 minutes. Commit subjects at most 72 characters without the `(P-...)` suffix. The Status line is flipped by editing it in the prompt file. In a handoff the headings are exact, `Base:` is a full sha, `handoff.diff` is exactly `git diff --binary <Base>`.

## COSA

A semantics in rules form that says where to go when an optional slot is empty,

```
rule If i: pc = i & !eval(i.cond) -> pc := case i.else of Stmt s: initial(s) ; else: final(i)
```

draws only the arm to `i.else` in the derived card: the way to the final is missing and nothing says so. Both ways must be drawn, as a fragment with `i.else ?? final` draws them.

## DOVE

`frontend/src/model/opsem/opsemFragments.ts` about 364-365: a single-valued slot is never null to the symbolic evaluator, so the `else` of the `case` is dropped. On a slot that the metamodel says is optional (lower 0, read as R-OPS-69 reads it) it gives the two alternatives, present and null. A required slot, and a metamodel with no bounds, stay as today. Tests in `opsemFragments.test.ts` or `opsemOptionalSlot.test.ts`.

Do not touch `opsemParse.ts`, `opsemDesugar.ts`, `opsemCompile.ts`: other lanes hold them. The drawing of the choice is that of today (R-OPS-70); the new visual syntax (R-OPS-73..79) is another lane.

## Acceptance

1. `If` of Pascal-0 in rules form draws `i.else` and the final, the same card as its fragment form up to the ids; a nested `case` and a `case` with no `else` covered.
2. The derived cards of the tiny family: list which change and why, with the old and new arcs; a change that is not a missing `else` is a question.
3. The composition of the fragments still equals `opsemGraph` on the programs of the tests (R-OPS-22), programs with and without `else` included.
4. Two mutations red then reverted: the null alternative dropped; optional read on a required slot.
5. A probe crop `docs/discovery/crops/jjsem_else_drawn_*.png` (at most 1600 px wide): the rules form before and after.
6. `src/model/opsem` and `src/codegen/textual` tests, typecheck, build, `check:docs`. Known reds: 5 of `requiredRepeats`, `dcnToEsm`, `cascade`, `check:docs` Check B; timeouts under load count as green when the file passes alone.

Decision row only if a choice was made, from R-OPS-82, header `(2026-12-18, provisional, unattended, evidence: measured, verified: <agent|none|probe>, reversible: trunk).`; log entry in `docs/log-inbox/object-layer.md`, Status flip.
