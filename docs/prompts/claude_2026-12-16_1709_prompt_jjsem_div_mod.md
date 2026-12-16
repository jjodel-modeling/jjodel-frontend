# Prompt for Claude Code: JjSem, integer division and remainder, with Pascal-0 as a fixture

Prompt-ID: P-2026-12-16-1709
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-16 · lane object-layer · 9303e186e
Lane: full (two-phase: the expression language of the semantics, down to the .smv)
Front: object-layer
Depends: none (the prototype is on this branch: `343ff672b`)
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-16 17:02 («si», to the chat's proposal of two lanes, this one second: `div` and `mod`; unattended, merge and push when the checks are green). The shape is the chat's, with his veto.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-jjsemdiv`, branch `jjsem-div-mod`, cut from `343ff672b` (branch `jjsem-pascal0`, one commit over the trunk `3c1917233`); this prompt is its next commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -2` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-16-1709 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Port 3001 is Alfonso's. Time limit 45 minutes for Phase 1 and 90 for Phase 2. Commit subjects at most 72 characters without the `(P-...)` suffix. In a handoff the headings are exact (`## Decisions taken`, nothing after it). Lane P-2026-12-16-1708 runs beside this one and owns `src/codegen/textual`: do not touch it.

## COSA

1. The expressions of JjSem get integer division and remainder, written `div` and `mod`, with the precedence of `*`, in guards, effects, `eval`, domains and equations. The same value in the compiler, in the nucleus (compiled closures and JjEL) and in the `.smv`.
2. Division by zero stops the run with a reason of its own and is found by `INVARSPEC !halted`; it is never a silent value, and it is the same fact on the nucleus and in nuXmv.
3. Pascal-0 becomes a real fixture: the grammar takes `div` and `mod`, `goldbach.pas` uses them, and a test reads the five files.

## Evidence (measured by the chat on `3c1917233`)

- The prototype in `frontend/src/model/opsem/__tests__/fixtures/pascal0/`: the grammar imports with no issue, the semantics lints with no diagnostic. `goldbach.pas` ends in 1752 steps with k 15, n 30, p 8, q 23, d 5, r 3, prime, found and ok true, the same nine values as an independent Python run. `edge.pas` ends in 23 steps with i 2, j 2, n 4, m 9, b true. `overflow.pas` halts on its second step, kind `domain`, attribute a, value 7.
- nuXmv on the `.smv` of `goldbach.pas`, every variable free at the start: `main_pc = done -> main_ok` true, `!halted` true, `main_pc = done -> main_k < 15` false with a trace, `F main_pc = done` true; 4.5 s in all. The variables are not initialised in Pascal, so the semantics gives them no `init`.
- The chat's throwaway runner is in `~/.jjodel-lanes/board/scratch/pascal0_probe.test.ts`: read it, do not commit it.
- Read: `BINARY_LEVELS` in `opsemParse.ts:72`; `DynOp`, the JjEL and infix tables and the folding in `opsemCompile.ts` (37, 141, 158, 209, 527, 762); `olCompileExpr.ts:41` knows `/` and `%`; `subsetChecker.ts:235` refuses `%` («follows JavaScript, not the nuXmv `mod`»); JjEL has the calls `.div()` and `.mod()`, the second always positive.

## Phase 1: discovery, read-only

Report in `docs/discovery/discovery_2026-12-16_jjsem_div_mod.md`, committed. Answer:

- **Q1, the value on negative operands.** Measure `/` and `mod` in nuXmv 2.2.0 on the four sign combinations, and compare with JjEL `/`, `%`, `.div()`, `.mod()` and with Pascal's `div` and `mod`. Starting point (chat): truncation towards zero and the remainder that goes with it, if nuXmv does that; a language with another convention writes it in its own `eval`.
- **Q2, zero.** What nuXmv does with a zero divisor in a guard, in an assignment and in an unreachable branch; how to make it a halt in both places (an obligation like the domain one, see `haltWhen` and `haltUnless`). With a constant zero the compiler can say it at once.
- **Q3, the other operand.** In `(d <> 0) and (n mod d = 0)` is the division evaluated when d is zero? Pascal leaves it open, most programs expect it not to be. Recommend one rule, the same in the nucleus and in nuXmv.
- **Q4.** `div` and `mod` as reserved words of JjSem: which fixtures, metaclass features or binders would clash. A feature after a dot stays free (R-OPS-30).
- **Q5.** Everything that walks an operator: the Monaco keywords, the printer, the rename, the fragment views, the domain analysis of writes, `olPrint`.

Close with the file list of Phase 2 (at most ten code files; otherwise slices) and one `Recommended:` per question. **Hard stop**: `Outcome: hard-stop`. Phase 2 runs in a new session after the chat's GO.

## Phase 2: acceptance, after the GO

1. `goldbach.pas` with `mod` and `div` gives the same `ok`, k, n, p, q on the nucleus and an independent interpreter written in the test; compiled closures and JjEL agree at every step; no expression falls back.
2. nuXmv, where installed, gives the four verdicts of the Evidence again.
3. A program that divides by zero halts with its reason at the same step on both sides; one guarded as in Q3 does not.
4. A table of values over -7..7 by -3..3 is equal in the compiler, the closures, JjEL and nuXmv.
5. Every existing fixture compiles to the same program and the same `.smv`.
6. Two mutations, red then reverted.

Gates: typecheck, the tests under `src/model/opsem`, `src/model/objectLayer`, `src/model/simulation` and `src/codegen/textual` (known reds: 5 of `requiredRepeats`; some files time out under load, rerun them alone), build. Decisions from R-OPS-66; the header of a provisional row holds exactly `(2026-12-16, provisional, unattended, evidence: <measured|read|inferred>, verified: <agent|none|probe>, reversible: trunk).`, everything else in the text after it; then run `scripts/gates/__tests__/decisionsQuery.test.ts` and `docsDigest.test.ts`. Log entry in `docs/log-inbox/object-layer.md` and Status flip in one docs commit.
