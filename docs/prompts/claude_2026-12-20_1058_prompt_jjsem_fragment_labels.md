# Prompt for Claude Code: JjSem fragment cards, labels never over labels

Prompt-ID: P-2026-12-20-1058
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-20 (98a929d74, 51a7a60da, 85b9a4a99, 9dd499e96, 477245f76)
Lane: full (single phase)
Front: object-layer
Depends: P-2026-12-18-1352, P-2026-12-18-2335, P-2026-12-20-0055, P-2026-12-20-0140, R-OPS-90..94, R-OPS-101, R-OPS-102
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-20 10:55 (a crop of the card of an older For of Pascal-0, «non ti sembra complicato ?») and 10:56 («si», to: correct the drawing for these cases, merge and push if image and gates are right). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-fraglabels`, branch `jjsem-fragment-labels`, cut from the trunk at `11fdefcf4`; this prompt is its next commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone.

Every reply opens with `[P-2026-12-20-1058 · session <id>]`; the final message ends with `Outcome: done | hard-stop | question | blocked`. No subagents, no background tasks, no push, no merge. Never `git add .`. Dev server never on 3000, 3001, 3003. Read functions, not whole files above 400 lines. Commit after every step.

## The defect

The card of this written fragment (it was the For of Pascal-0 until 2026-12-18, and saved projects still hold it; `git show 6ad2dc0f4:frontend/src/model/opsem/__tests__/fixtures/pascal0/pascal0.frag.opsem` gives the whole semantics, with `state For f .[active] : bool init false`):

```
fragment For f {
  f -> f.body [!f.[active] & eval(f.from) <= eval(f.to)] / f.var.[value] := eval(f.from), f.[limit] := eval(f.to), f.[active] := true
  f -> final  [!f.[active] & eval(f.from) > eval(f.to)]
  f -> f.body [f.[active] & f.var.[value] < f.[limit]] / f.var.[value] := f.var.[value] + 1
  f -> final  [f.[active] & f.var.[value] >= f.[limit]] / f.[active] := false
  final(f.body) -> f
}
```

is drawn left to right, about 880 x 350, with:
1. two parallel arcs `f -> f.body`, 16 px apart, whose labels (5 and 3 lines) lie one over the other and over both lines: unreadable;
2. two arcs `f -> final` that run on the same line from the second bend to the final, so they read as one.

## COSA

In `opsemFragRoute.ts`:
1. **A label never lies over another label, a node or a line**, its own included. When the search finds no free place, the drawing makes room (wider gap between ranks, parallel arcs farther apart, one of them routed round, the other orientation) instead of accepting the overlap. With parallel arcs between the same nodes: the label of the outer arc outside, of the other on the other side.
2. **Two arcs never run on the same line**: into the same target they keep their own lane up to the last segment, or arrive on different sides.
3. These are conditions, not weights: a card that breaks one is never chosen when a candidate that keeps both exists. The size may grow: up to 900 px wide as today's rule says, then in height.
4. First find why the checks of P-2026-12-18-1352 (label collisions, overlaps) let this card through: whether it counts them and accepts, gives up for the budget, or does not see labels of several lines. Say it in the report.

Every card of the repo that has no defect today keeps its routes, held by the test of identical routes. Cards in the rules form may change, for the better only: report defects before and after.

## DOVE

`frontend/src/codegen/textual/ui/opsemFragRoute.ts`, its tests and fixtures; `opsemFragDraw.ts` only if the labels come wrong from there; the drawing probe (the old For as one more case) and its crops; `docs/decisions.md` (one new row, next free R-OPS number), `docs/log-inbox/object-layer.md`, the Status of this prompt. Any other file: stop and ask.

## COME

Tests first, on the old For, with label widths as in the browser (7.2 px a character at the 11 or 12 px mono of the cards: read the real figure). Then a small generator of hard cards (2 to 4 arcs between the same two nodes, labels of 1 to 6 lines and up to 40 characters, one or two back arcs, two or three arcs into one final; 200 cases, fixed seed): conditions 1 and 2 hold on every case, time per card under 300 ms in the runner. Timing in the browser as in R-OPS-101: Pascal-0 first opening still under its check.

## Acceptance

1. Crop `jjsem_fragment_drawing_old_for.png`: every label readable, every arc followed by eye from its start to its end.
2. 200 of 200 generated cases with no label over anything and no shared line.
3. Both probes all green, 0 page errors; tests of `src/codegen/textual` and `src/model/opsem`, typecheck, build, check:scripts green (known reds: five of `requiredRepeats`; Check B of check:docs).

## Final message

Why the old checks let it through, what changed, the table of the cards that changed (defects and size before and after), times, what was not verified. Under 50 lines.
