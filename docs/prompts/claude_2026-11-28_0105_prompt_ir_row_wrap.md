# IR: rows that wrap at a maximum width, an additive key for the DCN invariant row

Prompt-ID: P-2026-11-28-0105
Chat: C-2026-11-27-2037
Front: dcn
Lane: full (additive IR key under viewpoint/ir, no critical zone)
Status: eseguito (0f046464b, f68e8a572, 8368d260e)
Depends: P-2026-11-27-2340
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-28 00:55 «ok alle raccomandazioni»: the second engine key, R-DCN-40)

Worktree: `~/jjodel-w-dcn-notation`, branch `dcn-notation`, after `963ba0413`. Check `pwd`, branch, `git log -3`, clean
tree; otherwise `Outcome: blocked`. Probe ports outside 3000, 3001, 3005, 3015.

## COSA

R-DCN-40: the invariant of a dynamic class is one `inv:` row in the monospace family, shown in full and wrapped at a
maximum width.

**What is drawn now** (`docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md` §3e, measured on the throwaway
viewpoint of `frontend/scripts/smoke/_tmp_dcn_classvp.ts`, in this worktree, gitignored): the whole expression is one
row 18 px high; `white-space` is `normal` but the row's `scrollWidth` equals its `offsetWidth`, so the node grows
sideways: `Safe` 3220, `Moderate` 3844, `Adverse` 3204 px wide, height 56. `TextStyle` has no wrap axis
(`irTypes.ts:121-133`).

**What it must become.** An optional key on the row's style (proposed: `TextStyle.wrap?: { maxWidth: number }`, in px;
choose another shape only with a reason, grep the name first) such that:

1. The row breaks between words, and inside a token longer than `maxWidth`, so it is never wider than `maxWidth`.
2. The node that holds the row is never wider than `maxWidth` plus its own padding and border, unless another row or
   label of the node needs more.
3. The row grows in height by its line count; the node grows with it.
4. The intrinsic measures (`useContentSize.ts`, `irContainerContent.ts`, both at `max-content`) honour the cap, so the
   container of R-GV-19 measures the wrapped height, not the one-line one.
5. With the key absent every row renders as today, to the pixel.

**Acceptance** (one sentence): on the throwaway viewpoint with `wrap: { maxWidth: 480 }` on the `inv:` row, every
dynamic class of `Mode` and `Alert` is at most 480 px plus its padding and border wide, the full text of each invariant
is in the DOM, each invariant row is as tall as its line count times the line height, the `Alert` partition is
narrower than 4760 px, no dynamic class sticks out of its viewpoint, and every existing row test passes unchanged.

## DOVE

Phase 1 fixes the list. Expected: `frontend/src/components/editor-v2/viewpoint/ir/irTypes.ts` (`TextStyle`),
`irCompile.ts`, `irValidate.ts`, `irStyle.ts` (or wherever `TextStyle` becomes CSS), `IRRow.tsx`, `useContentSize.ts`
and `irContainerContent.ts` if the measure needs the cap, their tests; the IR textstyle addendum
(`docs/spec/claude_spec_2026-07-27_ir_textstyle_addendum.md`, one new section at the end); `docs/decisions.md` (one
row); `docs/log-inbox/dcn.md`; this prompt. Not touched: the critical zone (CLAUDE.md §3.1), the authoring form,
any fixture's views, the drone exports. If the key needs one of these, stop with `Outcome: question` and
`Recommended:`.

## COME

- **Phase 1, read-only**: `docs/discovery/discovery_2026-11-28_ir_row_wrap.md` (where `TextStyle` becomes CSS, how a row
  is measured, how a long token behaves, the key name grepped, the tests that pin rows today; open questions with
  `Recommended:`). Commit it alone, then Phase 2 in cascade (RC-21, RC-25); stop only for RC-26 items.
- **Decision row**: the next free R-GV row (R-GV-20 expected), provisional, unattended, in the register grammar of its
  neighbours.
- **Tests first**, each killed by a mutation, the bench in the commit message.
- **Probe (RC-23)**, one run per tool call: measure the acceptance from the DOM with the viewport fitted to the class
  level. Crops in `~/.jjodel-lanes/P-2026-11-28-0105/crops/`, light theme: `1-alert-wrapped`, `2-mode-wrapped`. Say
  what each shows. The throwaway probe stays uncommitted.
- **Gates** through `node scripts/run-quiet.mjs`: `npm run typecheck`, `npm run typecheck:scripts`, vitest on
  `viewpoint/ir`, `npm run build`, `npm run check:docs`.
- **Context**: the previous lane on this branch hit the ceiling twice in 10 to 25 minutes. Read with offset and limit,
  never `irCompile.ts`, `irTypes.ts` or `EditorV2.tsx` whole; commit code as soon as the gates are green; at the
  ceiling write the handoff with the exact headings (Task, Scope, Decisions taken, Evidence, Current diff, Remaining
  checks) and `Outcome: hard-stop`.

## Lane discipline

- Every reply opens with `[P-2026-11-28-0105 · session <id>]`. No subagents, no background tasks.
- `git add <specific files>` only, `git commit -- <paths>`. No push, no merge.
- Commits: `docs(dcn): discovery of rows that wrap (P-2026-11-28-0105)`, `feat(ir): rows wrap at a maximum width
  (P-2026-11-28-0105)`.
- Log entry in `docs/log-inbox/dcn.md` with the `log-entry` skill; `Status` flip in the same docs-only commit.
- Final message: files and commits, gate table, probe measures, crop descriptions, Decisions taken (unattended), then
  `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md` §3e, §6.2; `docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md`
§3, §6, §7; `docs/decisions.md` R-DCN-40, R-GV-19, R-VP-20; CLAUDE.md §3.1, §3.2.
