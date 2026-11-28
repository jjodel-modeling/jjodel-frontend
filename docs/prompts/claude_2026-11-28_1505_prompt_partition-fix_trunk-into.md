# Prompt: partition-fix takes alfonso-frontend-jjtl, R-GV-21 ratified

Prompt-ID: P-2026-11-28-1505
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso checked partition-fix on localhost:3005 at 14:59, «mi sembra ok»)
Lane: full (merge of the trunk into a branch; 2 docs conflicts measured, code auto-merges)
Status: eseguito 2026-11-28 · lane full · 415919087, 98c9bff6f · verifica visiva passata 2026-11-28 (Alfonso, localhost:3005, 14:59)

Worktree: `/Users/alfonso/jjodel-w-partfix`, branch `partition-fix`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-partfix` on `partition-fix`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-1505 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task. No push.

**Critical zone.** The branch changes files under `frontend/src/components/editor-v2/viewpoint/ir/` (CLAUDE.md §3.1). Alfonso gave the go-ahead for the merge after his visual check (14:59). This lane does not change any code beyond what the merge brings: if a code file conflicts, stop and report.

## COSA

1. Merge `alfonso-frontend-jjtl` (tip `b6c74fc47`) into `partition-fix` (tip `b615b0755`) with one merge commit, `--no-ff`. `git merge-tree` measured two conflicts, both docs: `docs/decisions.md` and `docs/log-inbox/dcn.md`. Code auto-merges (`IRNodeContent.tsx` among others).
2. Resolve `docs/log-inbox/dcn.md` like this, and in no other way: take the trunk's file whole, byte for byte, then append at its end, verbatim from `partition-fix`, the entries the trunk lacks: `discovery: partition first-frame size (P-2026-11-28-0110)` and `fix: a partitions container is painted at its settled size from the first frame (P-2026-11-28-0205)`. The branch copy of the `P-2026-11-28-0105` entry is truncated (an earlier manual resolution spliced the 0110 heading into it): the trunk copy is the right one. Do not strip conflict markers by hand. Check afterwards that `git diff alfonso-frontend-jjtl -- docs/log-inbox/dcn.md` only adds lines.
3. Resolve `docs/decisions.md`: keep both sides, the trunk's R-GV-22 and R-GV-23 and the branch's R-GV-21, in R-GV order, no heading duplicated.
4. In a separate docs commit after the merge, ratify R-GV-21: in its header change `provisional, unattended` to `ratified 2026-11-28 by Alfonso (visual check of the first frame on localhost:3005, 14:59)`. Change nothing else in the row.
5. In the same docs commit, add a Layer Impact Report for R-GV-21 at `docs/ratifiche/claude_2026-11-28_layer_impact_partition_first_frame.md`, in the shape of `docs/ratifiche/claude_2026-11-28_layer_impact_dcn_notation.md`: the files under `viewpoint/ir/` that the branch changes, the layers touched, which render paths change (a container that declares a `layout`, first frame) and which do not, the evidence (probe `partition-first-frame.ts`, Drone at 2992×576 from the first frame).
6. Flip this prompt's Status and append its log entry to `docs/log-inbox/dcn.md` in the closure commit after the GO.

## Gates

typecheck, typecheck:scripts, vitest (compare with the trunk tip: same 3 files red at import are known), hook tests, build, check:docs (must now be green: the truncated entry was the cause of its failure on this branch), check:agents, check:scripts, check:addonly. Probes, with a dev server of your own on a free 30xx port other than 3000, 3001, 3003, 3005: `partition-first-frame.ts`, `dcn-class-viewpoint-probe.ts` (expect 14/0), the drone fixture (expect 40/0), BPMN (expect 12/12). Render fingerprints of the drone with and without the R-GV-21 path: report them, do not judge them.

Hard-stop after the gates with a report: shas, conflicts and how each was resolved, gate table, probe results. Then wait for the GO.

## RIFERIMENTI

`docs/decisions.md` R-GV-19..R-GV-23; `docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md` §14; `docs/discovery/discovery_2026-11-28_ir_partition_first_frame_fix.md`; RC-14 (trunk into branch when both sides changed); P16.
