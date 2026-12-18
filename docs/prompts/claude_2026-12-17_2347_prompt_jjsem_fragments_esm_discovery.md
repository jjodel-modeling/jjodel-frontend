# Prompt for Claude Code: JjSem fragments as extended state machines, discovery

Prompt-ID: P-2026-12-17-2347
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-17 · lane object-layer · 07f5c6616
Lane: discovery (read-only: no source file changes)
Front: object-layer
Depends: R-OPS-73..80
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-17 23:38 («si», to one read-only discovery on the three pieces below). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-fragesm`, branch `jjsem-fragments-esm`, cut from the trunk commit that adds this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -2` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-17-2347 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Ports 3000, 3001, 3003 are Alfonso's. Time limit 60 minutes. Throwaway scripts only under `/tmp`, removed at the end. Commit subjects at most 72 characters without the `(P-...)` suffix.

## COSA

How to bring to the app the visual language of R-OPS-73..79, drawn in `docs/design/jjsem-fragments-visual/` (read the README and the four HTML files; render them to PNG with playwright to see them). Three pieces, each to be a lane of its own:

- **A. Language.** Guard and effects on an arc that leaves a part, with `[else]` (R-OPS-75). The For of Pascal-0 then is:

```
fragment For f {
  f -> test eval(f.from) <= eval(f.to) {
    true  -> f.body / f.var.[value] := eval(f.from), f.[limit] := eval(f.to)
    false -> final
  }
  final(f.body) -> f.body [f.var.[value] < f.[limit]] / f.var.[value] := f.var.[value] + 1
  final(f.body) -> final [else]
}
```

- **B. Drawing.** The Fragments view in the new syntax, band included, still editable (R-OPS-55..62).
- **C. Run.** The fragments during a run (R-OPS-79).

## Evidence (read by the chat)

- `opsemParse.ts`, `fragItem`: «a guard on a structural arc ... carries no guard and no effect», for `initial`, `final(...)` and named exits.
- `opsemFragments.ts`: `links` hold the structural arcs, `enter` and `exitOf` resolve them to a position or `done`; a `place` end throws when the list is empty and no alternative applies.
- `pc` ranges over the objects of the control class plus `done`. The new position, between the end of the part and the choice, is none of these.

## Questions

Report in `docs/discovery/discovery_2026-12-17_jjsem_fragments_esm.md`, committed, opening with `## 0. Answer in brief`.

- **Q1 (A).** How to represent the position after a part: at least three ways compared, among them a value of `pc` per guarded part (`final(f.body)` of the object f), a generated state attribute, and the guard folded into the last step of the part. For each: what changes in the parser, the desugarer, the compiler, the OL program, the `.smv`, the step counts and the names the user reads in the simulation panel, the timeline and the counterexamples. Say what happens with an empty body (`for i := 1 to 3 do begin end`, where Compound has no position of its own after R-OPS-77), with a list slot, with nested guarded parts (a For as the last statement of a For), and with a body that assigns the loop variable.
- **Q2 (A).** `[else]`: the grammar, where it is allowed (binder arcs too?), one per source, its expansion to the negation of the others; a guarded source with no `[else]` and no true guard, today a deadlock: error, warning or nothing. Guards that overlap.
- **Q3 (A).** Prove by a throwaway prototype outside the repo tree that the way you recommend gives, on the For above, the same values as today on edge and goldbach, on the nucleus, and the same nuXmv verdicts; report the steps. If the prototype costs more than 25 minutes, stop it and say what is missing.
- **Q4 (B).** For each node and arc of `opsemFragments.ts` today, what it becomes in the new syntax: the table old to new, with what disappears (rule numbers, choice node, first, element, following and last places, self position with its test pill) and where the information goes (tooltip, edit bar).
- **Q5 (B).** What the edit operations of the bar select when position and test are one node, and when several transitions meet in a connector; To complete, rename and Cmd+Z; Create fragments. Which of R-OPS-55..62 and of the tests on the drawing would have to be amended, listed one by one: those are Alfonso's to amend.
- **Q6 (B).** The layout: what the current one gives on the seven fragments of Pascal-0 against `main.html`, what has to be written (orthogonal routes, loops back on the left, labels clear of lines), with no new dependency. Every semantics in the repo (tiny family and the others found by a search) listed with its fragments: which would draw badly, and what a semantics in rules form shows. Include the known defect: in the rules form the `else` alternative of `case i.else of` is not drawn.
- **Q7 (B).** The band: where the EBNF rule of a class comes from in the app (the stored text, the printer of the dialect), its length and wrapping, a class with no rule.
- **Q8 (C).** What the view can already know of a run (the Model view reads it), what is missing for the open parts, the path and `2 of 2`, the position inside the program text, and the arcs taken. Where the run controls are today, so that they are not doubled.
- **Q9.** The slices: for each the files, the estimate, the acceptance and the risks, in the order they can land; which can run in parallel. Critical-zone files touched, if any.

Every question left to Alfonso has one `Recommended:` line. Log entry in `docs/log-inbox/object-layer.md`, Status flip. No source file changes, no new R- row. Hard stop: `Outcome: hard-stop`.
