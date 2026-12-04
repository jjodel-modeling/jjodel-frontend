# DCN: viewpoints outside their static class, the triangle-with-bar end, edges that do not cross boxes

Prompt-ID: P-2026-11-28-0810
Chat: C-2026-11-27-2037
Front: dcn
Lane: full (one additive end glyph under `edges/` and `viewpoint/ir/` (critical zone, CLAUDE.md §3.1: go-ahead by Alfonso required before launch, Layer Impact Report required); views and layout in the drone fixture)
Status: eseguito 2026-11-28 · lane full · 897486a48 · log entry in docs/log-inbox/dcn.md
Depends: P-2026-11-28-0310
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-28 07:07 and 08:02: viewpoints outside the static class, joined by a hollow triangle with a bar at its base)

Worktree: `~/jjodel-w-dcnviews`, branch `dcn-views`, after the commit of this prompt. Check `pwd`, branch, `git log -3`,
clean tree; otherwise `Outcome: blocked`. Probe ports outside 3000, 3001, 3005, 3015.

## COSA

R-DCN-44 (amends R-DCN-39; spec `docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md` §8): a static class is a plain
UML class box; each viewpoint is a container of its own, outside the class, holding its dynamic classes; each
viewpoint is joined to its static class by a solid edge with no label whose end at the static class is a hollow
triangle with a bar across its base.

1. **End glyph** `hollowTriangleBar` (grep the name first): a new `EdgeTermination` value, additive (R-B9), drawn from
   the glyph table of `frontend/src/components/editor-v2/edges/edgeEndGlyphs.ts` as the hollow triangle of
   `hollowTriangle` plus a bar across its base, perpendicular to the line, as wide as the base, the line ending on the
   bar. Accepted by `irValidate.ts`, listed in the end picker next to «Hollow triangle». Test the glyph geometry and
   the validation. Layer Impact Report (CLAUDE.md §3.2) in the Phase 1 note before code.
2. **Views** in `frontend/scripts/probe/dcn-drone-fixture.ts`: `StaticClass` back to the inherited UML `Class` view (no
   partitions, no `content` key); `Viewpoint` as a container that frames its children (`frame: 'self'`, 24 px `n` band
   with the two labels), its children the dynamic classes; the edge from each viewpoint to the static class that owns
   it, with `hollowTriangleBar` at the class end. Phase 1 finds how the IR draws that edge (an edge view along the
   owner, the `container` endpoint of `irTypes.ts`, or the channel edge of R-GV-4) and says which.
3. **Layout** of the class level: each viewpoint placed beside its static class; the sensor classes and the
   enumeration away from `WeatherAssessmentUnit` and `Alert`; coherence constraints below `Drone`; no edge crossing a box
   that is not one of its ends; the label `Alert {complete, disjoint}` and every band free of edges.
4. **Probe** `frontend/scripts/probe/dcn-class-viewpoint-probe.ts`: replace the nesting checks with spec §8 (dynamic
   classes inside their viewpoint; no viewpoint over a class box; one `hollowTriangleBar` edge per viewpoint to its
   class); add K-8, no edge path crosses a node box other than its two ends (sampled along the path); keep the others.
   Also fix the two small marks seen in the crops: the range row keeps the `+` visibility; the ψ rows read
   `persistence(self.battery < 20, 10)` with no space inside the parentheses or before the comma.

**Acceptance**: the probe passes, K-8 included, and the crops (light theme, viewport fitted, properties panel
excluded) `1-drone-mode`, `2-wau-alert`, `3-coherence`, `4-whole-class-level` show the viewpoints outside their classes
with the new end; drone fixture green except the `GV_SAVE` checks when unset; `bpmn-lanes-fixture.ts` 12/12; exports
regenerated with `GV_SAVE=~/jjodel-demo-exports/dcn`.

## Gates and discipline

Phase 1 note `docs/discovery/discovery_2026-11-28_dcn_viewpoints_outside.md` (with the Layer Impact Report), committed
alone, then Phase 2 in cascade. Gates through `node scripts/run-quiet.mjs`: typecheck, typecheck:scripts, vitest on
`edges` and `viewpoint/ir`, build, check:scripts, check:docs. Decision row for the glyph: next free R-GV row,
provisional. Every reply opens with `[P-2026-11-28-0810 · session <id>]`; final line `Outcome: done | hard-stop |
question | blocked`. No subagents, no background tasks, one probe run per tool call; never read a fixture,
`UnifiedEdge.tsx`, `irTypes.ts` or `EditorV2.tsx` whole. `git add` of named files, `git commit -- <paths>`, no push, no
merge. Log entry with the `log-entry` skill and the `Status` flip in one docs-only commit. Assets overwritten under
`docs/discovery/assets/` restored, not committed. At the ceiling, `handoff.md` with the six headings and
`Outcome: hard-stop`.
