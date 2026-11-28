# DCN: discovery for the class-level concrete syntax as a viewpoint («DCN class diagram»)

Prompt-ID: P-2026-11-27-2058
Chat: C-2026-11-27-2037
Front: dcn
Lane: discovery (read-only; one report; throwaway probe runs allowed, never committed)
Status: eseguito (e8b8c40d0, report docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md)
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-27 20:38-20:48: a viewpoint for the concrete syntax of the class diagram with viewpoints; he states that the views support the nesting of class, viewpoint and dynamic class; «si procedi»)

Worktree: `~/jjodel-w-dcn-notation`, branch `dcn-notation`, created from the trunk (`alfonso-frontend-jjtl`) at or after
this prompt's `docs:` commit. Check `pwd`, the branch, `git log -2` and a clean `git status`; otherwise stop with
`Outcome: blocked`. Model: the default of `.claude/settings.json`, effort `xhigh`. **Read-only**: the only committed
file is the report. Probe ports outside 3000, 3001, 3005, 3015; assets under `/tmp` or the lane folder.

The DCN front belongs to the chat C-2026-11-06-2159. Alfonso asked this chat (C-2026-11-27-2037) to write the draft
notation and this prompt; the launch is left to the owner chat.

## Lane discipline

Every reply opens with `[P-2026-11-27-2058 · session <id>]`; final line `Outcome: done | hard-stop | question |
blocked`. Every question carries `Recommended: <one line>`. Time limit 60 minutes. No subagents, no background tasks,
one probe run per tool call.

- **Context economy**: grep and windows of at most 50 lines; never `EditorV2.tsx`, `irCompile.ts`, `irTypes.ts` or a
  fixture whole; never a whole log. Write the report skeleton early and commit the report as soon as it stands alone;
  an addendum may follow. At the ceiling, `handoff.md` and `Outcome: hard-stop`.

## Background

The DCN spec (`docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md`) defines the abstract syntax of the class
level in §3 and no concrete syntax for it. R-DCN-25..29 draw only the object level during a run. The drone fixture
(`frontend/scripts/probe/dcn-drone-fixture.ts`) builds the class level in the default view and hides the DCN
metaclasses in `UML object diagram` (R-DCN-29); `StaticClass`, `Viewpoint`, `DynamicClass`, `Monitor` and
`CoherenceConstraint` have no view of their own.

The draft notation is `docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md` (status: draft, not ratified): one
viewpoint `DCN class diagram`, a superset of `UML class diagram` (`CLASS_VIEWS` in
`frontend/scripts/probe/uml-class-object-fixture.ts`), where a static class holds one partition per viewpoint and each
viewpoint holds its dynamic classes as rounded boxes with an `inv:` row. Its §3 is the table this discovery maps onto
the IR; its §6 is the acceptance the implementation lane will have to pass; its §7 lists the points Alfonso still has
to ratify.

No implementation in this lane. The notation is a visual task and is not ratified: the implementation prompt is
written only after Alfonso has the measures of question 1, the mapping of question 2 and has answered §7.

## COSA (questions the report answers, with file:line and measures where possible)

1. **What is drawn today.** Import `~/jjodel-demo-exports/dcn/dcn-drone.jjodel` (or build it with the fixture) on a
   free port and open the class level in the view it opens with. Census of the nodes and edges drawn, per metaclass;
   the bounding box of `Drone` and where its `Mode` viewpoint and the four dynamic classes end up (drawn, hidden, or
   as separate nodes); the count of each metaclass in the model, against §6 of the draft (7 static classes, 1
   enumeration, 2 viewpoints with 4 and 3 dynamic classes, 3 coherence constraints). One crop in the lane folder.
2. **Mapping of the draft §3 onto the IR.** One row per element of the table: the view kind and the keys that express
   it, with file:line of the type in `frontend/src/components/editor-v2/viewpoint/ir/irTypes.ts` or of a fixture that
   already uses the key, and a verdict: expressible, expressible with a workaround (say which), not expressible. In
   particular:
   a. `StaticClass` as a `graphVertex` with `fieldCompartments` and `containment.children` on `$viewpoints.values`,
      `layout` `partitions`, vertical, `separator` `dashed` (`docs/spec/claude_spec_2026-10-10_ir_graphvertex_containment_addendum.md`):
      whether rows and partitions live in one node, and where the partitions start relative to the rows.
   b. `Viewpoint` as a container nested in that partition, itself holding the `DynamicClass` vertices: two levels of
      nesting. Alfonso states it holds. Record the measure on a throwaway build: the child boxes inside the parent
      boxes at both levels, after dragging the class, and after a reload.
   c. The header band of a viewpoint: the name and a property string computed from two booleans, in one label or two.
   d. The creation dot: a literal in the name label under a condition (`Conditional`, or two views with predicates, as
      `operationRows` does).
   e. The invariant row: the monospace family in `TextStyle`, an `Expression`-typed attribute read as text through a
      path, and what happens to a long expression (the `Alert` invariants): wrap, clip or grow, with the measured
      width and height.
   f. `{redefines}` after an operation by a predicate on `$redefines.value`; `«monitor» name` rows; a range shown as
      `Integer [lo..hi]` from the two integer bounds of R-DCN-13.
   g. `CoherenceConstraint`: a vertex with rows read from its contained pattern (`BoundedPersistence`,
      `BoundedResponse`) and a dashed edge with no terminations along its `context` reference.
   h. Authoring from the viewpoint: whether a `Viewpoint` can be created inside a `StaticClass` and a `DynamicClass`
      inside a `Viewpoint` with the IR as it is (`containment.membership`, the creation seed, the rail), and what a
      drop across a boundary does.
3. **Reuse of the UML views.** How the DCN fixture gets `CLASS_VIEWS` (the fixture header says the UML tables were
   copied because importing sets `GV_OUT`; R-DCN-29 copied `OBJECT_VIEWS`): copy, or a builder exported once. Whether
   a view on `Class` also matches a `StaticClass` (match by name or by subtype, `priority`, `exclusive`), so that the
   DCN view of `StaticClass` wins without hiding plain classes.
4. **Other surfaces.** The level of the viewpoint (`_state.ontoLevel`, R-OI-19, R-OI-20): `class`, with the instance
   metaclasses hidden. The per-tab syntax selector and the notation list (R-MT-39, R-MT-40): whether the new viewpoint
   appears with no further change. The run card (R-DCN-29) is not drawn at the class level: confirm.
5. **Critical zone and core.** Files of CLAUDE.md §3.1 and §3.2 the implementation would touch: expected none. If a
   mark needs an engine change, name the file and the smallest change as a separate lane proposal; it is not part of
   the fixture lane.
6. **Lane plan.** The implementation lanes in order (views in the drone fixture and regenerated exports; a probe with
   the census and containment assertions of the draft §6; crops in light theme), each with files, checks and crops.
   The decision rows to write, unnumbered: the chat numbers them at ratification, because the lanes of today on
   `dcn-step-mode`, `dcn-clock-monitors` and `dcn-board-outputs` are not merged and take the next free R-DCN rows.
   The open questions, each with `Recommended:`.

## Output

`docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md` (objective, files read with full paths, findings with
file:line, measures, dependencies and risks, lane plan, open questions with `Recommended:`). `docs:` commits with the
report only, `git add` of that file only. Log entry in `docs/log-inbox/dcn.md` with the `log-entry` skill and the
`Status` flip of this prompt in one docs-only commit. No push, no merge.

## HARD STOP

After the report commit(s), with `Outcome: done` and a clean tree. No view is added to any fixture in this lane.

## RIFERIMENTI

`docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md`; `docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md`
§3, §7; `docs/decisions.md` R-DCN-1, R-DCN-10, R-DCN-13, R-DCN-25..29, R-OI-19, R-OI-20, R-MT-39, R-MT-40, R-GV-1..9;
`docs/spec/claude_spec_2026-07-18_ir_schema_v1_2.md` and its addenda (row dispatch, textstyle, graphVertex
containment); `docs/archivio/claude_2026-10-14_uml_class_object_notation.md`;
`frontend/scripts/probe/uml-class-object-fixture.ts` (`CLASS_VIEWS`, `OBJECT_VIEWS`, `BOX`, `hidden`);
`frontend/scripts/probe/dcn-drone-fixture.ts`; CLAUDE.md §3.1, §3.2.
