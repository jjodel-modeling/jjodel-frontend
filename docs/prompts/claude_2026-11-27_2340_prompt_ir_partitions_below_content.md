# IR: partitions below the container's own content, an additive key for the DCN class viewpoint

Prompt-ID: P-2026-11-27-2340
Chat: C-2026-11-27-2037
Front: dcn
Lane: full (additive IR key under viewpoint/ir, probe helper fix, no critical zone)
Status: eseguito (b30dfd607, e8268764f, cac807bdd, 348c6a61f, a90c93adc)
Depends: P-2026-11-27-2058
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-27 23:26 «ok alle raccomandazioni»: the engine keys first, then the views; R-DCN-38..43)

Worktree: `~/jjodel-w-dcn-notation`, branch `dcn-notation`, continuing after P-2026-11-27-2058. Check `pwd`, the
branch, `git log -3` and a clean `git status`; otherwise stop with `Outcome: blocked`. Model: the default of
`.claude/settings.json`. Probe ports outside 3000, 3001, 3005, 3015.

## COSA

R-DCN-39 draws a viewpoint as a partition of its static class, below the class's own rows. Today a `partitions`
container lays its partitions over its own content.

**What is drawn now** (`docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md` §3a, measured on the throwaway
viewpoint of `frontend/scripts/smoke/_tmp_dcn_classvp.ts`, still in this worktree, gitignored): `Drone` is at (44, 60),
2992 x 576, and its one partition `Mode` is at (44, 60), 2992 x 576. The 24 px band of `Mode` sits on the top edge of
`Drone`, over the name label, and the partition covers the five attribute rows (the first three at 32, 50 and 68 flow
px). Partition geometry starts at the container's edge, minus a band and the padding (`irPartitions.ts:78-97`); the
container's own content (`contentW`, `contentH`, `irPartitions.ts:37`) only sets a floor on its size.

**What it must become.** A `ContainmentLayout` key, for `partitions` only, that makes the partition region start
under the container's measured content on the main axis. Proposed name and value: `content: 'above'`; choose another
only with a reason, and grep the name for collisions first. With the key set on a vertical stack:

1. The first partition starts at the container's top plus its header band, if any, plus the measured height of its
   own content (name labels and field compartments).
2. The container's height is that offset plus the stack of the partitions; its width is the larger of the content's
   width and the partitions' width.
3. Children keep their absolute coordinates (R-GV-6, R-GV-17): the frame moves, never the children.
4. With the key absent the geometry is the one of today, to the pixel, for every existing view.
5. On a horizontal stack the key is refused by `validateIR` with a clear message, unless the same code gives the
   symmetric behaviour (content on the left) with no extra branch; say which you did.

**Acceptance** (one sentence, mechanical): on the throwaway viewpoint with the key set on the `StaticClass` view, the
top of the `Mode` partition is at or below the bottom of the last row of `Drone`, the name label and every row of
`Drone` lie outside the partition's box, the same holds for `WeatherAssessmentUnit` and `Alert` with no rows, the four
dynamic classes still lie inside `Mode` at rest, after a drag of `Drone` and after a reload, and every existing
partition test passes unchanged.

Also in this lane, because the probes need it: `pickViewpoint` in `frontend/scripts/probe/bpmn-lanes-fixture.ts:331-336`
clicks `.toolbar-viewpoint-trigger`, which R-MT-39 removed, so `dcn-drone-fixture.ts` and `uml-class-object-fixture.ts`
fail at the viewpoint step on the trunk (discovery §2.3). Point it at `button.syntax-chip` (`Toolbar.tsx:1285`), whose
options are still `.toolbar-viewpoint-menu__option`.

## DOVE

Phase 1 fixes the exact list. Expected: `frontend/src/components/editor-v2/viewpoint/ir/irPartitions.ts`
(`layoutPartitions`, `PartitionLayoutInput`), `irTypes.ts` (`ContainmentLayout`, the compiled layout type),
`irCompile.ts`, `irValidate.ts`, the caller that feeds `contentH` (`irContainment.ts` or `useIRContainment.ts`), their
tests under `__tests__/`; `frontend/scripts/probe/bpmn-lanes-fixture.ts` (`pickViewpoint` only);
`docs/spec/claude_spec_2026-10-10_ir_graphvertex_containment_addendum.md` (one new section at the end, nothing
rewritten); `docs/decisions.md` (one row); `docs/log-inbox/dcn.md`; this prompt.

Not touched: the critical zone (`useJjomSync.ts`, `canvasToJjom.ts`, `jjomTransformers.ts`, `portDistribution.ts`,
`handlePosition.ts`, `DV.tsx`, `VersionFixer.tsx`), the authoring form, any fixture's views, the drone exports. If the
key cannot be honoured without one of these, stop with `Outcome: question` and a `Recommended:` line.

## COME

- **Phase 1, read-only**: write `docs/discovery/discovery_2026-11-27_ir_partitions_below_content.md` (objective; files
  read with full paths; where the region origin is computed and where `contentH` comes from, with `file:line`; how the
  cover of R-GV-17 interacts with an offset origin; the key name grepped; the tests that pin today's geometry; risks;
  open questions with `Recommended:`). Commit it alone. Then Phase 2 in cascade (RC-21, RC-25); stop only for RC-26
  items.
- **Decision row**: the next free R-GV row, provisional, unattended, in the register grammar of its neighbours (no
  nested parenthesis in the header, no free text in the parenthesis of a provisional row).
- **Tests first**: unit tests on `layoutPartitions` for the five points above (with the key, without the key, with a
  band, with covers, horizontal), and on `validateIR`. Each killed by a mutation; the bench in the commit message.
- **Probe (RC-23)** on a free port, one run per tool call: set the key on the `StaticClass` view of
  `_tmp_dcn_classvp.ts` and measure the acceptance from the DOM, with the viewport fitted to `Drone` before the drag
  (the discovery's drag missed the node at 10% zoom). Crops in `~/.jjodel-lanes/P-2026-11-27-2340/crops/`, light theme:
  `1-drone-mode` (Drone with its rows and the Mode partition below them), `2-wau-alert`, `3-after-drag`. Say what each
  shows. The throwaway probe stays uncommitted.
- **Regression**: with the fixed `pickViewpoint`, run `bpmn-lanes-fixture.ts` and report its checks; a partition of a
  pool must measure as before. Report, do not fix, any other red of the fixtures.
- **Gates** through `node scripts/run-quiet.mjs`: `npm run typecheck`, `npm run typecheck:scripts`, vitest on
  `viewpoint/ir`, `npm run build`, `npm run check:docs`.
- **Context**: read with offset and limit, never `irCompile.ts`, `irTypes.ts` or `EditorV2.tsx` whole; commit code as
  soon as the gates are green; at the ceiling write the handoff with the exact headings (Task, Scope, Decisions taken,
  Evidence, Current diff, Remaining checks) and `Outcome: hard-stop`.

## Lane discipline

- Every reply opens with `[P-2026-11-27-2340 · session <id>]`. No subagents, no background tasks.
- `git add <specific files>` only, and `git commit -- <paths>`. No push, no merge.
- Commits: `docs(dcn): discovery of partitions below the container content (P-2026-11-27-2340)`,
  `feat(ir): partitions start below the container's own content (P-2026-11-27-2340)`,
  `fix(probe): pickViewpoint clicks the syntax chip (P-2026-11-27-2340)`.
- Log entry in `docs/log-inbox/dcn.md` with the `log-entry` skill; flip `Status` in this file in the same docs-only
  commit. Layer Impact Report: not required unless Phase 1 finds a §3.1 file.
- Final message: files and commits, the gate table, the probe measures, the crop descriptions, Decisions taken
  (unattended), then the final line `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md` §3a, §3b, §2.3, §6.1;
`docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md` §3, §6, §7; `docs/decisions.md` R-DCN-38, R-DCN-39, R-GV-1,
R-GV-5, R-GV-6, R-GV-9, R-GV-17, R-MT-39; `docs/spec/claude_spec_2026-10-10_ir_graphvertex_containment_addendum.md` §7,
§11; CLAUDE.md §3.1, §3.2.
