# Prompt for Claude Code: JjSem fragment cards, rounded bends

Prompt-ID: P-2026-12-20-0140
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-20 · lane object-layer · 75cff50ed, 889459356 · verifica visiva in attesa (drawing and run probes ALL GREEN, crops read by the agent; Alfonso not yet)
Lane: fast
Front: object-layer
Depends: P-2026-12-20-0055, P-2026-12-18-1555, R-OPS-90..94, R-OPS-101
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-20 00:53 («si, arrotonda anche gli angoli», to the question on merge and push of the faster opening). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-fragslow`, branch `jjsem-fragments-open-slow`, head `731e2294a` plus the commit of this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone.

Every reply opens with `[P-2026-12-20-0140 · session <id>]`; the final message ends with `Outcome: done | hard-stop | question | blocked`. No subagents, no background tasks, no push, no merge. Never `git add .`. Dev server never on 3000, 3001, 3003.

## COSA

The bends of the arcs on the cards of the Fragments view, definition and run, are drawn as arcs of circle (or quadratic curves) of radius 6, never more than half of the shorter of the two segments that meet there. Drawing only: the points of the router, the ends of the line, the head, the labels and the states (hover, selected, taken, pending) do not change. The Model view does not change.

## DOVE

- `frontend/src/codegen/textual/ui/opsemFragDraw.ts`: the function near line 356 that turns a polyline into the SVG line and the head
- its test; `frontend/scripts/probe/jjsem-fragment-drawing-probe.ts` and `jjsem-fragment-run-probe.ts` only if a check reads the `d` of a path
- the crops of both probes; `docs/decisions.md` (one new row, next free R-OPS number); `docs/log-inbox/object-layer.md`; the Status of this prompt

## COME

Test first: a straight line and a two-point line give today's `d`; a bend gives a curve that starts and ends 6 px from the corner; two bends 8 px apart give radius 4 each and never overlap; the last segment before the head keeps its straight part under the head. Repeated or collinear points make no curve. The click area uses the same line: keep it so. Then the probes (both all green, timing checks included), crops, tests of `src/codegen/textual/ui`, typecheck, build, check:scripts; commit.

## Acceptance

Probes all green with 0 page errors; diff limited to the files above; with two arcs that share a side or run side by side, no curve touches the other arc on the crops of tiny4.

## Final message

Commits, what changed in the crops, what was not verified. Under 25 lines.
