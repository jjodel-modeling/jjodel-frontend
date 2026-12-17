# Prompt for Claude Code: JjSem fragments, the explicit choice on an optional slot

Prompt-ID: P-2026-12-16-2202
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-17 · lane object-layer · 4d83109bf
Lane: full (two-phase: the language of the fragments, its views and Create fragments)
Front: object-layer
Depends: P-2026-12-16-2040 (finding F1, the Pascal-0 fixtures)
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-16 21:32 («Può essere resa esplicita con una scelta ?») and 21:39 («Si», to the chat's proposal below, with merge and push when the checks are green). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-optslot`, branch `jjsem-optional-slot`, cut from `5c6ee2dba (tip of jjsem-pascal0-app, over the trunk 43b80f57e)`; this prompt is its next commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -2` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-16-2202 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Ports 3000, 3001, 3003 are Alfonso's. Time limit 45 minutes for Phase 1 and 90 for Phase 2. Commit subjects at most 72 characters without the `(P-...)` suffix. In a handoff the headings are exact, `Base:` is a full sha, `handoff.diff` is exactly `git diff --binary <Base>`.

## COSA

A fragment whose edge goes to an optional slot (0..1) says, in the text, where control goes when the slot is empty:

```
fragment If i {
  i -> test eval(i.cond) {
    true  -> i.then
    false -> i.else ?? final
  }
  final(i.then) -> final
  final(i.else) -> final
}
```

1. **Text.** `x.f ?? T` is a target wherever a target may stand (edges, branches of a test, `initial ->`, `final(x.f) ->`). `??` keeps the meaning it has in expressions: the right side when the left is absent.
2. **Static.** Whether the slot is filled is a fact of the program, so the choice is resolved at compile time: no step of its own, no position, nothing in the `.smv`. Only the branch that applies compiles for each object.
3. **No silent gap.** A target `x.f` alone on an optional slot is an error in the editor, at the target, before any program is compiled, with the fallback as its fix (message along the lines of: else can be absent: say where to go, `i.else ?? final`). Lists stay as they are: an empty list goes where its `final` arc goes.
4. **Views.** The fragment diagram draws it as a choice with two exits, present and absent, visibly different from the `test` diamond, which is decided at run time. The views stay a projection of the text; the edit bar can write the fallback, and its rename, To complete list and Cmd+Z work on it.
5. **Create fragments** writes the choice by itself for an optional slot and leaves the fallback to complete, as it does for the other missing targets (R-OPS-55..62, ratified: extend, do not amend).
6. **Pascal-0.** `If` goes back from two rules and two `final` equations to the fragment above.

## Evidence (read by the chat)

- F1 in the handoff and report of P-2026-12-16-2040: `false -> i.else` fails at compile, no equation of initial for a null value (`opsemCompile.ts`); `i.else ?? final` is a syntax error (targets in `opsemParse.ts`, about line 317); computed targets `{ e }` are refused by the desugarer (`unsupported`, `opsemDesugar.ts`, about 505); one style per class (`fragment-style`).
- `??` is already a binary operator of the expressions, at the lowest precedence. The rules form that works today: `pc := case i.else of Stmt s: initial(s) ; else: final(i)`, the natural result of the desugaring.

## Phase 1: discovery, read-only

Report in `docs/discovery/discovery_2026-12-16_jjsem_optional_slot.md`, committed, opening with `## 0. Answer in brief`. Answer:

- **Q1.** The syntax: what `T` may be (final, done, the binder, another slot, another `??`), and effects after it. Does an effect `/ a := b` on such an edge apply in both cases? Starting point: yes, it belongs to the edge.
- **Q2.** The desugaring: which rules it gives, and the static resolution measured on a program with and one without `else`. How a fallback to another optional slot chains.
- **Q3.** How the metamodel says that a slot is 0..1 (from the EBNF import, and drawn by hand), and the list of fixtures and templates where the new error would fire: none may change its meaning; if a ratified seed breaks, stop with a question.
- **Q4.** Fallback on a slot that is mandatory, or on a list: error, notice or nothing.
- **Q5.** Every consumer of a target: printer, patch, rename, layout, Model view, To complete, Create fragments, Monaco, coverage, breakpoints.
- **Q6.** The drawing: how choice and test differ in shape and label, with one mock in the report. Reuse existing tokens and shapes (no new dependency).

Then the file list, the acceptance with its tests, and the risks. Hard stop, `Outcome: hard-stop`.

## Acceptance (Phase 2)

1. Pascal-0 with `If` as a fragment: the six programs give the same final values and the same number of steps as with the rules, on the nucleus; `nearest.pas` green; nuXmv gives the same verdicts.
2. The error of item 3 on `false -> i.else` alone, with its fix applied giving the text of the example; none on any existing fixture.
3. Create fragments on the Pascal-0 metamodel writes the choice for `If.else`, and completing it from the bar compiles.
4. Existing semantics (tiny family) compile to byte-identical programs, traces and `.smv`.
5. Two mutations red then reverted: the fallback ignored; the branch chosen at run time.
6. A probe in the app with crops `docs/discovery/crops/jjsem_optional_slot_*.png` (at most 1600 px wide): the choice beside a test, the error with its fix, the edit bar on the fallback.
7. Tests of `src/model/opsem` and `src/codegen/textual`, typecheck, build. Known reds: 5 of `requiredRepeats`; timeouts under load count as green when the file passes alone.

Decision rows from the first free R-OPS number on the trunk too, header exactly `(2026-12-16, provisional, unattended, evidence: measured, verified: <agent|none|probe>, reversible: trunk).`; log entry in `docs/log-inbox/object-layer.md`, Status flip.
