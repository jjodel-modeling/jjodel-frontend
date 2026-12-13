# Prompt for Claude Code: JjSem fragments, a stronger terminate and the frame card without crossings

Prompt-ID: P-2026-12-14-0015
Chat: C-2026-12-13-2245
Status: da eseguire
Lane: full (two slices, layout of the frame card)
Front: object-layer
Depends: P-2026-12-13-2245 (merged, b69832fa7)
Request: Alfonso, 2026-12-14 00:02 (his words: per entrambe, on the two points the chat raised from his screenshot of tiny3: the terminate too close to the bull's eye, the frame card Program with an arc across first and a far label)

## COSA

Two slices on the Fragments view, one commit set each.

1. **Terminate against bull's eye.** In his screenshot the two symbols differ almost only by the stroke: the gap between ring and disc is about the same. Make the difference readable at a glance. Terminate (`done`, R-OPS-45): the disc almost fills the thick ring, visible gap at most 1 px. Bull's eye (`final`, the UML final node): a clear gap, at least 3 px between the inner edge of the ring and the dot. Outer radius `EXIT_R` unchanged for both, so arc end points do not move. Today: `EXIT_R = 10`, `TERMINATE_DISC_R = EXIT_R - 3.5` (`opsemFragLayout.ts` line 129), ring stroke 3; the final dot is `EXIT_R - 4` in `OpsemGraphView.tsx`. Move the final dot radius to a named constant beside the others instead of the literal.
2. **Frame card layout.** On the card `Program` of `tiny3.frag.opsem` (also `tiny2`), the dashed wiring arc from `last` to `done` crosses the box `first` and the solid arc «non-empty», and its label `final` sits at the far right of the card, where it reads as the label of `element -> following`. Wanted: no wiring arc crosses a node box; `done` placed out of the corridor of the entry arcs (below the list frame, or on the side of the list where `last` is, whichever the measures show gives no crossing); every arc label anchored on its own arc (the label's box within 12 px of the arc's polyline, nearer to it than to any other arc). The fragments with a binder must not change: pin their sizes first and check them equal after.

## DOVE

- `frontend/src/codegen/textual/ui/opsemFragLayout.ts` (constants, frame layout, label placement of wiring arcs)
- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` (the final dot literal only; windows of 30 to 50 lines, never the whole file: grep `final-dot`, `TERMINATE_DISC_R`)
- `frontend/src/codegen/textual/ui/OpsemGraphView.scss` (only if the stroke needs it)
- `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`
- `docs/decisions.md` (one row, see Docs)

Find where the frame card places `done` and where a wiring arc gets its label position by grep (`fragDoneAsEye`, `frame`, `label`, the routing of `final(x.f) -> T`), then read windows. More than three files beyond this list: stop and ask. Critical zone: none (`portDistribution.ts` and `handlePosition.ts` are not involved; if the layout turns out to go through them, stop and ask).

## COME

Read first: `CLAUDE.md`; rows R-OPS-38, R-OPS-42 to R-OPS-45 in `docs/decisions.md`; the report of P-2026-12-13-2245 in its log entry.

Slice 1 first, then slice 2. Pure geometry stays in `opsemFragLayout.ts`, computed without a DOM, so the tests measure it.

Tests, in `opsemFragLayout.test.ts`:
- slice 1: gap of the terminate at most 1 px, gap of the bull's eye at least 3 px, both outer radii `EXIT_R`;
- slice 2, before any change: the sizes of every card of `tiny2.frag.opsem`, `tiny3` and `tiny4` other than the frames pinned as literal numbers; after: equal;
- slice 2: on every frame card of the three fixtures, no wiring arc polyline intersects a node box other than its source and target; no two arcs' labels overlap; each label within 12 px of its own arc and nearer to it than to any other arc.

Three mutations, each applied, seen red on a named test, and reverted: terminate disc back to `EXIT_R - 3.5`; `done` back to its old position; a label placed at the card's right edge.

Probe in the app, after the code is committed, by DOM measures, on the tiny3 project with `tiny3.frag.opsem`, at the two column widths the earlier probes used: the same three checks of slice 2 measured on the rendered SVG; the gaps of the two symbols measured from the rendered circles; the cards with a binder at their pinned sizes.

Crops under `docs/discovery/crops/`: `jjsem_frame_program_tiny3.png` (the card `Program`), `jjsem_symbols_final_done.png` (the card `While` and the card `Program` side by side or two crops joined). One attempt per crop. The chat looks at them after the lane.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui src/codegen/textual/__tests__/semanticsLint.test.ts`. Not the whole suite, not `ebnfDelta`. No subagents, no background tasks; commit as soon as the gates are green; one probe run per tool call.

Docs: one row appended to `docs/decisions.md` after the last R-OPS row, header `(<today>, provisional, unattended, evidence: measured, verified: probe, reversible: trunk).` It says: the proportions of the terminate and of the bull's eye (the two gaps, with the constants), the placement rule for `done` on a frame card, and the anchoring rule for labels of wiring arcs; requested by Alfonso on 2026-12-14 00:02 (his words: per entrambe); it refines R-OPS-45 without amending it. Log entry through the inbox of the log-entry skill.

Commits, one per step, `git add` of the specific files only, never `git add .`: slice 1 with its tests; the test pinning the card sizes; slice 2 with its tests; the decision row; crops and log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and commit it alone.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-14-0015 . session <id>]`. Then: the constants old and new, where `done` now sits and why, the frame cards' sizes old and new, the probe table (expected, found), the crops written, test counts (before, after), the three mutations with the test that caught each, the shas. Close with `Decisions taken (unattended)` and `Decisions awaiting Alfonso`, then the line `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

- `docs/decisions.md` rows R-OPS-38, R-OPS-42 to R-OPS-45
- `docs/prompts/claude_2026-12-13_2245_prompt_jjsem_self_exit_and_done_terminate.md`
- BPMN 2.0, terminate end event; UML 2.5, final state
