# DCN: the «DCN class diagram» viewpoint in the drone fixture, and its acceptance probe

Prompt-ID: P-2026-11-28-0310
Chat: C-2026-11-27-2037
Front: dcn
Lane: full (probe fixture and a new probe; no frontend/src file)
Status: eseguito 2026-11-28 · lane full · bb248f5c1, 273709816, 4783852c4, 25b202ebf · drone 40 pass (GV_SAVE), probe 10/10, UML 29/32 (2 GV_SAVE, R-O1 flaky), BPMN 12/12
Depends: P-2026-11-28-0105, P-2026-11-28-0140
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-28 01:34 «ok alle raccomandazioni»: the views lane, L1 and L2)

Worktree: `~/jjodel-w-dcnviews`, branch `dcn-views`, from the trunk after the merges of `dcn-notation` (R-GV-19,
R-GV-20) and `fixture-check` (probes on the syntax chip, `pickAbstractSyntax`). Check `pwd`, branch, `git log -3`,
clean tree; otherwise `Outcome: blocked`. Probe ports outside 3000, 3001, 3005, 3015.

## COSA

Build the viewpoint of `docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md` §3 (R-DCN-38..43) in
`frontend/scripts/probe/dcn-drone-fixture.ts` and prove §6. The mapping onto the IR is measured in
`docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md` §3 and §4; its throwaway viewpoint is
`frontend/scripts/smoke/_tmp_dcn_classvp.ts` (gitignored, copy it into this worktree from `~/jjodel-w-dcn-notation`).

**L1, views and exports.**
- `DCN_CLASS_VIEWS`: `CLASS_VIEWS` imported from `uml-class-object-fixture.ts` (dynamic import after the BPMN module,
  `UML_OUT` set to the drone's output; discovery §4), plus the DCN views: `StaticClass` as a `graphVertex` with its
  rows and `containment.children: '$viewpoints.values'`, `layout { mode: 'partitions', axis: 'vertical', separator:
  'dashed', content: 'above' }`, priority 1 with a predicate on `$viewpoints.values[0]`; `Viewpoint` with a 24 px `n`
  band holding the name and the property string as two labels; `DynamicClass` rounded r = 8 with the `inv:` row in mono
  and `wrap: { maxWidth: 480 }`, the creation variant with `shape.entry: 'dot'`; range rows with and without a default;
  `name(...) {redefines}`; `«monitor» name`; `CoherenceConstraint` as a rectangle with `«coherence»`, the name, φ only
  when `pointwise` is set, ψ rows on the two patterns; the hidden views of the draft. Remove the double gap after
  `inv:` (the literal's trailing space or the margin, one of them).
- The viewpoint `DCN class diagram`, `ontoLevel: 'class'`, active in `dcn-drone.jjodel`.
- A class-level layout in that viewpoint: dynamic classes stacked inside their viewpoint, static classes on a grid
  wide enough for the widest frame, enumeration, primitive types and coherence constraints outside every class box.
- Regenerate both exports with `GV_SAVE=~/jjodel-demo-exports/dcn`.

**L2, acceptance probe** `frontend/scripts/probe/dcn-class-viewpoint-probe.ts` (grep the name first) on the export:
- census: 7 static classes, 1 enumeration, 2 viewpoints, 7 dynamic classes, 3 coherence constraints, each drawn once,
  no node of another metaclass except the types `UML class diagram` draws;
- containment at both levels at rest, after a drag of `Drone` with the viewport fitted to it, and after a real reload
  after a save; every viewpoint below the last row of its class;
- no two sibling boxes overlap, no node over a class box it does not belong to;
- every invariant's full text in the DOM, every dynamic class at most 480 px plus padding and border wide;
- `Mode` reads `{complete, overlapping}`, `Alert` `{complete, disjoint}`;
- zero `SimNodeRunState` cards; the first painted frame equals the settled one (reuse
  `frontend/scripts/probe/partition-first-frame.ts` from branch `partition-fix` only by reading it; if that branch is not
  on the trunk, record the jump as known and do not assert it).
- Crops, light theme, viewport fitted: `1-drone-mode`, `2-wau-alert`, `3-coherence`, `4-whole-class-level`.

## DOVE

`frontend/scripts/probe/dcn-drone-fixture.ts`, the new probe, `uml-class-object-fixture.ts` only if `CLASS_VIEWS` needs
an export it lacks (no behaviour change), `docs/log-inbox/dcn.md`, this prompt. Nothing under `frontend/src`; if a mark
needs the engine, stop with `Outcome: question` and `Recommended:`. Assets the runs overwrite under
`docs/discovery/assets/` are restored, not committed.

## Discipline

Every reply opens with `[P-2026-11-28-0310 · session <id>]`; final line `Outcome: done | hard-stop | question |
blocked`. No subagents, no background tasks, one probe run per tool call. Never read a fixture whole: grep and windows
of at most 50 lines. Gates: `npm run typecheck:scripts`, `npm run check:scripts`, `npm run check:docs`, the drone and
UML fixtures still green except the `GV_SAVE` checks when it is unset, `bpmn-lanes-fixture.ts` 12/12. `git add` of
named files, `git commit -- <paths>`, no push, no merge. Commits: `feat(probe): DCN class diagram viewpoint in the drone
fixture (P-2026-11-28-0310)`, `test(probe): DCN class viewpoint acceptance (P-2026-11-28-0310)`. Log entry with the
`log-entry` skill and the `Status` flip in one docs-only commit. Lanes in this area hit the ceiling in 10 to 25
minutes: commit as soon as a part is green; at the ceiling, `handoff.md` with the six headings and `Outcome: hard-stop`.
