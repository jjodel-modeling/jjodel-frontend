# Prompt for Claude Code: JjSem fragment cards, one colour for every arc

Prompt-ID: P-2026-12-19-0705
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-19 · lane fast · 7b0d32e2a · verifica visiva in attesa (probe ALL GREEN, crops read by the agent)
Lane: fast
Front: object-layer
Depends: R-OPS-53, R-OPS-92, P-2026-12-18-1555
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-19 07:03 («Si», to: all the arcs of the fragments in the same colour, amending R-OPS-53, with merge and push if the gates are green). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-fragdraw`, branch `jjsem-fragment-arc-colour`, cut from the trunk at `001c4ca63`; this prompt is its next commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone.

Every reply opens with `[P-2026-12-19-0705 · session <id>]`; the final message ends with `Outcome: done | hard-stop | question | blocked`. No subagents, no background tasks, no push, no merge. Never `git add .`.

## COSA

On a fragment card the arcs of kind attr (`i.then -> final`, `w.body -> eval(w.cond)`) are drawn in `--color-border-hover`, lighter than the others. Draw them, line and head, in the stroke of every other arc of the card. Width, labels, node colours and the Model view do not change.

## DOVE

- `frontend/src/codegen/textual/ui/OpsemGraphView.scss`
- `docs/decisions.md`: R-OPS-53 only
- `frontend/scripts/probe/jjsem-fragment-drawing-probe.ts`: one check added
- the crops of that probe; `docs/log-inbox/object-layer.md`; the Status of this prompt

## COME

1. In the `.opsem-graph` block, right after `&__edge--attr &__line` and BEFORE `&__edge--on &__line`, one rule scoped to the cards with `:where(.opsem-frag)`, so its specificity stays that of the rule it follows and the states declared later (on, selected, hover, pending, test) still win. Do NOT put the stroke in the rule of R-OPS-53 near `.opsem-frags__bar`: its specificity (four classes) would beat the state colours. Find first which stroke the plain arcs of a card really take (computed style), and use the same token.
2. Probe, in the browser, on Pascal-0: the computed stroke of every arc of every card is one value; an attr arc, once selected, has the accent stroke and width as a plain arc does; in the Model view the attr links keep today's stroke and dash. Show the check red on the old stylesheet first.
3. R-OPS-53: insert after its text one indented line, the text above kept: `**Amended 2026-12-19 07:03 by Alfonso in chat C-2026-12-16-1112 («Si»): on the Fragments view an arc of kind attr has the colour of every other arc; width unchanged.** Its source node, a grey part, already tells a wiring from a step.`
4. Regenerate the crops; run the tests of `src/codegen/textual/ui`, typecheck, build, check:scripts; log entry, Status; commit.

## Acceptance

Probe all green with 0 page errors; build and check:scripts exit 0; tests green; diff limited to the files above.

## Final message

Token used, computed strokes before and after, commits, what was not verified. Under 25 lines.
