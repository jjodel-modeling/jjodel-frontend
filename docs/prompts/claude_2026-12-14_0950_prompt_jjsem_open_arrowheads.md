# Prompt for Claude Code: JjSem views, open arrowheads oriented along the visible approach of the edge

Prompt-ID: P-2026-12-14-0950
Chat: C-2026-12-13-2245
Status: da eseguire
Lane: full (one slice, markers of the Fragments cards and of the Model view)
Front: object-layer
Depends: P-2026-12-14-0015 (merged, 140dd52a5), P-2026-12-13-2325 (marker id per view and card, merged)
Request: Alfonso, 2026-12-14 09:48, on a screenshot of the card Program of tiny3 with the arc «empty» highlighted (his words: 1 usa una freccia aperta come testa dell'edge; 2 l'orientamento della testa dell'edge non è ottimale)

## COSA

Two changes to every arrowhead of the JjSem views (Fragments cards and Model view), solid and dashed edges alike.

1. **Open arrowhead.** Replace the filled triangle with an open arrowhead: two strokes forming a V, no fill, the stroke colour and width of its edge (the UML open arrow). Same for the highlighted state.
2. **Orientation along the visible approach.** Today the markers use `orient="auto-start-reverse"`, so the head follows the tangent of the last point of the curve. On curved edges that tangent differs from the direction the eye reads: in his screenshot the head on «empty» into `done` points nearly horizontal while the curve arrives from the lower left, and the head into `first` points straight down while the curve comes in at an angle. Wanted: the head's axis follows the chord from the point of the path at arc length `L - h` to the end point, `h` being the head length. Pick one way and say which in the report: (a) the head drawn as its own small path at the end, rotated by that chord angle, the edge path shortened by the overlap; or (b) the curve's last segment made straight along that chord for at least `h`, keeping the marker. Prefer (a) if (b) changes the routing of edges.
3. **Size independent of the highlight.** Today the highlighted head is much larger than the normal one, because the marker scales with the stroke (`markerUnits` default `strokeWidth`). The head keeps one size in user space (`markerUnits="userSpaceOnUse"` or the equivalent in (a)); only its colour and stroke change when highlighted.

## DOVE

- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` (the `<marker>` elements about lines 273, 276, 523, 526, and where edges set `markerEnd`; windows of 30 to 50 lines, never the whole file)
- `frontend/src/codegen/textual/ui/opsemFragLayout.ts` (`opsemArrowId`, `opsemArcMarkerEnd`, and a pure helper for the chord angle)
- `frontend/src/codegen/textual/ui/OpsemGraphView.scss` (marker and highlight styles)
- `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`
- `docs/decisions.md` (one row)

More than three files beyond this list: stop and ask. Critical zone: none. Check every path and line on the tree before using it. Keep the marker ids per view and card of P-2026-12-13-2325 working (one id per view and card, no collision between cards).

## COME

Read first: `CLAUDE.md`; rows R-OPS-38, R-OPS-42 to R-OPS-46 in `docs/decisions.md`.

The geometry is a pure function in `opsemFragLayout.ts`, tested without a DOM: given an edge path (the points or the SVG `d` the view uses) and `h`, it returns the end point and the head angle (and, for (a), the shortened path).

Tests, in `opsemFragLayout.test.ts`:
- on a straight edge the angle equals the edge direction;
- on a cubic that ends tangent to the horizontal but approaches from 45 degrees below, the angle is the chord angle of the last `h`, not 0;
- on every edge of every card of `tiny2.frag.opsem`, `tiny3` and `tiny4`, the difference between the head angle and the chord angle over the last `h` is under 3 degrees;
- the head of a highlighted edge has the same size as the normal one;
- marker ids stay unique per view and card (the existing tests of P-2026-12-13-2325 stay green).

Three mutations, each applied, seen red on a named test, and reverted: the angle taken from the last tangent; the head filled; the head size scaled by the stroke.

Probe in the app, after the code is committed, by DOM measures, on the tiny3 project with `tiny3.frag.opsem` and on the Model view of `gcd2.tiny`: for each arrowhead, its axis against the chord of the last `h` px of its edge (under 3 degrees); no `fill` on the head; the bounding box of a head with its edge hovered equal to the one not hovered (within 0.5 px). One probe run per tool call.

Crops under `docs/discovery/crops/`: `jjsem_open_heads_program.png` (the card `Program` with «empty» hovered, as in his screenshot), `jjsem_open_heads_while.png` (the card `While`), `jjsem_open_heads_model.png` (a part of the Model view with curved edges). One attempt per crop. The chat looks at them after the lane.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui src/codegen/textual/__tests__/semanticsLint.test.ts`. Not the whole suite, not `ebnfDelta`. No subagents, no background tasks; commit as soon as the gates are green.

Docs: one row appended to `docs/decisions.md` after the last R-OPS row, header `(<today>, ratified by Alfonso 2026-12-14 09:48, registered by P-2026-12-14-0950, evidence: measured, verified: probe, reversible: trunk).` It quotes his words and says: arrowheads of the JjSem views are open (UML open arrow); the head's axis follows the chord of the last `h` of its edge; the head keeps its size when the edge is highlighted; the way chosen, (a) or (b). Log entry through the inbox of the log-entry skill.

Commits, one per step, `git add` of the specific files only, never `git add .`: the helper with its tests; the view and the SCSS; the decision row; crops and log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and commit it alone.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-14-0950 . session <id>]`. Then: the way chosen and why, the head size, the probe table (expected, found, worst angle), the crops written, test counts (before, after), the three mutations with the test that caught each, the shas. Close with `Decisions taken (unattended)` and `Decisions awaiting Alfonso`, then the line `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

- `docs/decisions.md` rows R-OPS-38, R-OPS-42 to R-OPS-46
- `docs/prompts/claude_2026-12-14_0015_prompt_jjsem_terminate_contrast_and_frame_layout.md`
- UML 2.5, open arrowhead of transitions and dependencies
