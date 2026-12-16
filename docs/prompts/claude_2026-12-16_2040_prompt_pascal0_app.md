# Prompt for Claude Code: Pascal-0 with separators and else, run in the app

Prompt-ID: P-2026-12-16-2040
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-16 · lane full · Phase 2 · Goldbach 825 steps in the app, Pascal-0.jjodel committed · log entry in docs/log-inbox/object-layer.md
Lane: full (one phase: fixtures, then a probe in the app; the discovery part is the probe's report)
Front: object-layer
Depends: P-2026-12-16-1708 and P-2026-12-16-1709, both on the trunk
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-16 18:56 («si», to: after the two merges, update Pascal-0 with `;` and `else`, then prepare the Pascal-0 project in Jjodel and try it in the app with Goldbach). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-pascal0app`, branch `jjsem-pascal0-app`, cut from the trunk `43b80f57e`; this prompt is its next commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -2` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-16-2040 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Ports 3000, 3001, 3003 are Alfonso's: use a free port of your own and a fresh headless browser profile, never his browser or his saved projects. Time limit 90 minutes. Commit subjects at most 72 characters without the `(P-...)` suffix. In a handoff the headings are exact and `Base:` is a full sha.

## COSA

1. **Fixtures.** In `frontend/src/model/opsem/__tests__/fixtures/pascal0/`: the grammar writes `;` as a separator (`begin s1; s2 end`, `repeat s1; s2 until e`, no `;` before `end`) and `if e then s [else s]`; the semantics gives `else` its meaning, without `else` as today; the programs are rewritten in that syntax, and at least one uses `else`, with a nested `if` where the `else` goes to the nearest one. `goldbach.pas` should read as a Pascal program a lecturer would show.
2. **The app.** Build the project by the path a user takes: a new project, the metamodel from `pascal0.ebnf` through the EBNF import, the textual syntax that comes with it, `pascal0.frag.opsem` as the semantics, a model from the text of `goldbach.pas`, then run it to the end. Where a step has no UI path or fails, record it as a finding, use the closest internal path, and go on.
3. **The file.** Export the project with the app's own export as `Pascal-0.jjodel`, reload it in a second fresh profile and run Goldbach again from the file. Commit it under `frontend/scripts/probe/fixtures/`, or in the place the repo already uses for projects of this kind, and say where.

## Constraints

- No change to product code. A defect of the app is a finding with its root cause (file and line), its smallest reproduction and a proposed fix; if it prevents item 2 or 3 altogether, stop with a question.
- Do not change the meaning of the existing programs: after the rewrite `goldbach.pas` still ends with k 15, n 30, p 8, q 23, d 5, r 3, prime, found and ok true. If the program itself changes for `else`, recompute the values with an independent run and say so.
- Out of scope: `downto`, `var a, b:`, arrays, procedures, keywords against names outside separated lists.

## Acceptance

1. `pascal0.test.ts` passes on the new fixtures, nuXmv included (`pc = done -> ok` true, `!halted` true), with the print and reparse of each program giving the same model, and a test of the nearest `else`.
2. In the app Goldbach reaches the end and the panel shows the nine values above; `divzero.pas` halts. Say the number of steps and how long the run takes on the screen.
3. Crops in `docs/discovery/crops/`, at most 1600 px wide, names starting with `pascal0_app_`: the grammar, the fragments, the program text, the run at the end, the halt on zero.
4. The second profile reproduces item 2 from `Pascal-0.jjodel` alone.
5. Tests of `src/model/opsem` and `src/codegen/textual`, typecheck. Known reds: 5 of `requiredRepeats`; timeouts under load count as green when the file passes alone.

Report in `docs/discovery/discovery_2026-12-16_pascal0_in_app.md`, committed, opening with `## 0. Answer in brief`: what worked, what a user would stumble on, each finding with severity, and the exact steps Alfonso follows to open the file in his app. Log entry in `docs/log-inbox/object-layer.md`, Status flip, tickets for the findings.
