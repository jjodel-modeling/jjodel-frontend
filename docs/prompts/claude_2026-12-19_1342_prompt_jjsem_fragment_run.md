# Prompt for Claude Code: JjSem, the run inside the fragments

Prompt-ID: P-2026-12-19-1342
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-19 · lane object-layer · 0611d8354, 7b302040c · verifica visiva in attesa (closed by P-2026-12-19-1415: wiring, probe ALL GREEN, crops read by the agent)
Lane: full (single phase: discovery P-2026-12-17-2347, slice C1)
Front: object-layer
Depends: R-OPS-79 (ratified), R-OPS-73..78, R-OPS-88..94, P-2026-12-17-2347 (section 10), P-2026-12-18-1555
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-19 13:39 («si», to: start the lane of the run view of the fragments and, if images and gates are right, merge and push). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-fragrun`, branch `jjsem-fragment-run`, cut from the trunk at `6981b2fca`; this prompt is its next commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier: the repo default.

## Lane discipline

Every reply opens with `[P-2026-12-19-1342 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Never `git add .`. Dev server on a port other than 3000, 3001, 3003. The context is the scarce resource here: read functions, never whole files above 400 lines; print only what decides; commit after every step, so a fresh session can go on. A handoff has every heading filled.

## COSA

While a run of a program is open, the Fragments view shows where the program is, as `docs/design/jjsem-fragments-visual/run.html` (render it with playwright first). It reads the run; it has no run controls, because the run pill already has them (R-LN-7, R-LN-8). The language, the compiler, the engine, the run state and the Text and Model views do not change.

1. **Cards.** One card per open construct, side by side from the outermost to the innermost: the chain of ancestors of the current node by containment in the model, from the frame to the class whose fragment holds the position. Same drawing and size as the card of the class today (`opsemFragDraw`, `opsemFragRoute`): nothing moves between steps. With more than three open constructs the last three show.
2. **Path.** One line of fixed height over the cards names every open construct with its place in the parent: `Block b › If i, in i.then › Compound c, 2 of 2 › Assign a`. A click on a name outside the last three shows the three cards that end with it; the next step of the run goes back to the innermost.
3. **Current.** Exactly one filled node (canvas accent) over all the cards: the node of the innermost card where the program is, the connector included. In the cards before it, the grey node of the part that is running has an accent border, not filled. At the end of the run the final of the frame card is the filled one.
4. **List.** A grey list node whose list is running says `2 of 2` (position of the element, length of the list) in place of its multiplicity.
5. **Arcs taken.** In each card, the arcs walked by this activation of the fragment, in the accent colour: from the initial to the node where that card is now. When the walk comes back to a node it has already been at (While, Repeat, For), the arcs of the previous turn are dropped, so the accent line is always one path with no repeats. An activation starts when the walk enters the construct; a construct executed again starts empty.
6. **Band.** The name, and the piece of program of that object in place of the EBNF rule, at most two lines with `…` in the middle (`if x = 0 then begin … end`); on the right the place in the parent as in `run.html`. The text comes from the printer or the stored text of the model, with the spans the Text tab already uses.
7. **No run, or the user wants the definition.** With no open run the view is the one of today, editable. During a run a text button at the right of the path, «All fragments», shows today's cards, and «Run» goes back. The run cards are read-only: no selection, no edit bar.
8. A language whose position cannot be mapped on a fragment (rules form) keeps today's view during a run: no error, no guess.

## DOVE

- new pure module `frontend/src/codegen/textual/ui/opsemFragRun.ts`: from model, semantics, current id and trace to `{ path, cards: [{cls, binder, objectId, currentNodeId | openNodeId, ofList, takenArcIds, bandText, place}] }`. No React, no store.
- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` and `.scss`: the rendering; new class names only after a grep shows they are free
- `frontend/src/components/editor-v2/sim/simOlRuns.ts`: at most one read-only accessor, if the trace is not reachable without it
- tests beside them; `frontend/scripts/probe/jjsem-fragment-run-probe.ts`; crops `docs/discovery/crops/jjsem_fragment_run_*.png`
- `docs/decisions.md` (new rows only, next free R-OPS numbers on the trunk and on this branch), `docs/log-inbox/object-layer.md`, the Status of this prompt

Any other file: stop and ask. No critical-zone file is needed.

## COME

1. Read section 10 of the discovery, R-OPS-79, `simOlRuns.ts`, how the breakpoint panel names a position (`for #1 · after body`, P-2026-12-18-0816) and how a trace step names its operation and rule. Reuse those mappings.
2. The pure module, test first, on the Pascal-0 fixtures: the program of `run.html` at step 3 gives its four constructs, current node, `2 of 2` and arcs; `goldbach` stepped from 0 to the end gives at every step exactly one current node, `takenArcIds` a simple path from the initial to the node of the card, and the innermost construct equal to the statement the Text tab marks. Step back gives what the step forward gave at that index.
3. The view, then the probe in the real app on Pascal-0: start, step, step back, run to a breakpoint inside the For of goldbach, run to the end, «All fragments», a click on the path; 0 page errors; the cards do not move between two steps in the same construct.
4. A step of the run must not route a card again: the drawing of a class is computed once. Report the time of one step of the view on goldbach.
5. Crops: `demo_step3` (the state of `run.html`), `goldbach_for` (a turn after the first, connector or body), `deep` (more than three constructs, with the path), `end`. Read them against `run.html` before closing.
6. Tests of `src/codegen/textual` and `src/model/opsem` and of the sim folder, typecheck, build, check:scripts, check:docs; rows, log entry, Status.

## Acceptance

1. The four crops, in the shape of `run.html`.
2. Goldbach invariants of step 2 hold at every step.
3. With no run, the DOM of the Fragments view is the one of today.
4. Reds: only the five known of `requiredRepeats` (and Check B of check:docs). Mutations: not dropping the arcs of the previous turn, and marking two current nodes, each turn tests red, then reverted.

## Final message

Commits, invariants measured, time of a step, choices taken with no row behind them, what was not verified. Under 60 lines.

## RIFERIMENTI

`docs/design/jjsem-fragments-visual/run.html`, `docs/discovery/discovery_2026-12-17_jjsem_fragments_esm.md` section 10, `frontend/scripts/probe/jjsem-fragment-drawing-probe.ts` as the model of the probe.
