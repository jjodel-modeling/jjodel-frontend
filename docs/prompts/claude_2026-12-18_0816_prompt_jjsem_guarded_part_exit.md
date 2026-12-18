# Prompt for Claude Code: JjSem, guards and effects on the arcs that leave a part, with [else]

Prompt-ID: P-2026-12-18-0816
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-18 · lane object-layer · 6eccc79e9 · open point for Alfonso: a breakpoint on a For line stops at its entry only (at(id) unchanged, R-OPS-85)
Lane: full (single phase: the discovery is P-2026-12-17-2347, slices A1 and A2)
Front: object-layer
Depends: R-OPS-74, R-OPS-75, R-OPS-77, P-2026-12-17-2347, P-2026-12-17-2346
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-18 08:10 («si», to this lane with merge and push when the checks are green). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-partexit`, branch `jjsem-guarded-part-exit`, cut from the trunk with P-2026-12-17-2346 and P-2026-12-17-2347 merged; this prompt is its next commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -2` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-18-0816 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Ports 3000, 3001, 3003 are Alfonso's. Time limit 120 minutes. Commit subjects at most 72 characters without the `(P-...)` suffix. The Status line is flipped by editing it in the prompt file. In a handoff the headings are exact, `Base:` is a full sha, `handoff.diff` is exactly `git diff --binary <Base>`.

## COSA

The For of Pascal-0 is written, and runs, like this, with no `f.[active]`:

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

Read first `docs/discovery/discovery_2026-12-17_jjsem_fragments_esm.md`, sections 3 to 5. Decided by Alfonso on 2026-12-18 08:10, as the report recommends:

1. **The position after a part** is a value of `pc` made by the compiler, one per object and guarded slot, never written by the author. One step rests there; the guard reads the state after the last effect of the part. An empty body or list goes straight there. A part left by one arc with no guard and no effect stays as today: no new value, byte-identical programs.
2. **Several arcs may leave a part** when they carry guards; an arc with effects and no guard is allowed alone.
3. **`[else]`** means that no other guard of the same source holds: at most one per source, on the arcs that leave a part and on those that leave the binder; not on `initial` nor on a named exit. A second one, or one with no guarded sibling, is an error. A guarded source with no `[else]` gets the warning `fragment-no-else`, never an error: the existing fixtures that get it are listed in the report of the lane, and none changes meaning.
4. **Names.** Where the simulation shows a position (panel, timeline, counterexample dialog, breakpoints) the new one reads `for #1 · after body`; the Text tab marks the line of the construct. An optional field of the trace carries it: no existing exported interface changes otherwise.

## DOVE

`opsemTypes.ts`, `opsemParse.ts`, `opsemDesugar.ts`, `opsemCompile.ts`, `opsemSmv.ts` if it is needed, `components/editor-v2/sim/simOlRuns.ts`, the Pascal-0 fixture, their tests. The text consumers of a fragment item (printer, patch, rename, Monaco, coverage, breakpoints) must accept the new form: list them and say what each does.

The Fragments and Model views must not break: a guarded arc out of a part is drawn with today's shapes and its label `[g] / e`, plain, and the edit bar does not offer what it cannot write. The new drawing, the connector included, is a later lane: do not anticipate it.

## Acceptance

1. Pascal-0 with the For above: same end and same values as the old form on the six programs, and the steps of the report with R-OPS-77 applied (edge 20, goldbach 710); empty body, body that writes the loop variable, nested For, For as the last statement of a For, closures and JjEL alike. The old For stays inline in the test as the reference.
2. nuXmv gives the same verdicts, where installed; a counterexample that rests after a body reads with the new name.
3. A list slot left with guards (Repeat written with `final(r.stmts) -> final [eval(r.cond)]` and `[else]`, inline in a test): same end and values as the fixture.
4. The errors and the warning of point 3, each with its message and position, before any program is compiled.
5. Every semantics of the repo that does not use the new form compiles to byte-identical programs, traces and `.smv`.
6. Three mutations red then reverted: the guard read before the last effect of the body; the empty body skipping the position; `[else]` expanded without one of its siblings.
7. A probe of the real app with the new `Pascal-0.jjodel` (regenerated fixture): Goldbach to its end with the same values, a step resting after a body with its name in the panel. Crops `docs/discovery/crops/jjsem_part_exit_*.png`, at most 1600 px wide.
8. `src/model/opsem`, `src/codegen/textual` and the simulation tests, typecheck, build, `check:docs`. Known reds: 5 of `requiredRepeats`, `dcnToEsm`, `cascade`, `check:docs` Check B; timeouts under load count as green when the file passes alone.

If a file of the critical zone (CLAUDE.md 3.2) has to change, or an exported interface beyond the optional field, stop with a question. Decision rows from the first free R-OPS number, for what this lane adds to R-OPS-75, header `(2026-12-18, provisional, unattended, evidence: measured, verified: <agent|none|probe>, reversible: trunk).`; log entry in `docs/log-inbox/object-layer.md`, Status flip.
