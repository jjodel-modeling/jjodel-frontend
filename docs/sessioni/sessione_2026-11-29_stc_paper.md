# Chat C-2026-11-27-1925: the STC paper to minor revision, the prerequisites of its evaluation (2026-11-27 19:25 to 2026-11-29 02:55)

Session https://claude.ai/code/session_01DQt9R4EocpAW69zEwue5e7. Paper «Semantic Type Classes: Writing Modelling
Services Once for Many Metamodels» (sources outside this repository, in
`~/jjodel-research/stc-papers/stc-ecmfa/`). On this repository the chat wrote prompts for the front `instance-of`
only, and memos for the front `simulator`. `/lane auto` from 2026-11-29 00:01 to 02:55.

## State at the end

- Paper: revision 9 plus two later edits, 34 pages in the SoSyM format, builds clean. Nine rounds of review by
  external LLM reviewers on 28 November took it from «major revision» to «minor revision»; the last round left
  two local corrections, both applied. Backups of every round in `_sections-v5` to `_sections-v8` beside the
  sources.
- Trunk `alfonso-frontend-jjtl`: `onto-stc-graded` merged (`31ae8e3fd`, closure `20a4164ea`, P-2026-11-28-2350),
  all gates green. Pushed by this chat up to `fdf990f1d` on Alfonso's «pusha» (23:35); nothing pushed after.
- Ready on branch, NOT merged: `onto-literal-roles` in `~/jjodel-w-ostc`, at `980c3f9e2`. It carries the probe
  update (`34b7bd7ae`, `eb1a63a49`, P-2026-11-29-0038) and Phase 2 of the literal roles (`b3db0b1f1` feat,
  `6d4b38b89` R-OI-43..45, `980c3f9e2` log, P-2026-11-28-2352). Gates in the lane: build and typecheck 0, the
  ontological folder 166 tests, the five service files 159, probes `onto-binding-editor` 13 PASS and
  `onto-s2-instantiate` 57 PASS. The lane ended on a question (below) and waits for Alfonso's visual check.
- Evaluation of the paper: not started. Author-side protocol drafted
  (https://claude.ai/artifact/J9mo1gmfRjHkhA61ecfWgv), rater protocol drafted earlier
  (https://claude.ai/artifact/YPAPYVN6imfpLUzf7brQeX). Twelve values wait for Alfonso.

## Decisions (Alfonso)

- 2026-11-28 23:27: run the evaluation first, choose the venue (SoSyM or TOSEM) on the data. Criterion stated in
  the author-side protocol.
- 2026-11-28 23:44, «Ok alle raccomandazioni», on the discovery P-2026-11-28-2340: `literalValue` as a derived
  role with per-kind checks (Design 1); a failed check is incompatible; the literal class is concrete and a kind
  of the holder's type; the reference-type warn on the mixin case left to the simulator front; the owner corner
  and the path rules settled in the paper's wording; merge `onto-stc-graded` now.
- 2026-11-29 00:00 «go», 00:01 «procedi in /lane auto».

Adopted by the chat unattended, under RC-21, for Alfonso to confirm:

- Phase 2 without the Problems gate (Option A of the lane): `checkBindings` has one caller, the dialog; binding
  defects in the Problems panel are a separate lane.
- The payload of a literal stays written by the field's name; a guard by identity goes in a lane of its own with
  the adapter.

## Lanes

| Prompt-ID | What | Outcome |
|---|---|---|
| P-2026-11-28-1200 | instantiation catalog as data, graded verdicts (branch `onto-stc-graded`) | done, merged by 2350 |
| P-2026-11-28-1652 | write-back tests on two metamodels | done, merged by 2350 |
| P-2026-11-28-2340 | discovery: literal roles, checker against the paper, state of the branch | done (`34bcbc38c`), seven questions answered by Alfonso |
| P-2026-11-28-2350 | merge `onto-stc-graded` into the trunk | done; GO by the chat on a probe smoke, not Alfonso's own check |
| P-2026-11-29-0038 | probe `onto-binding-editor` brought to R-OI-32..42 | done, on `onto-literal-roles` |
| P-2026-11-28-2352 | Phase 2: `literalValue`, kinds judged from the parameters, probe extended | commits made; ended on the question of the write by name; waits for the visual check |

Memo to the simulator front: `docs/ratifiche/claude_2026-11-27_memo_stc_paper_evaluation_requests.md`, addendum
of 2026-11-28 night (`a3514b273`). Its request 5 is answered by R-SIM-150 (`61e4c9861`).

## Tickets

- Binding defects in the Problems panel (in the log entry of P-2026-11-28-2352): a metamodel sketch inside
  `detectInstantiationProblems`, a new finding kind, where a binding defect is anchored, the refresh after a
  parameters-only edit.
- An identity guard for the write of a literal's payload, with `createAdapter.ts`.
- `lane-run start <worktree> <prompt>` resolves the prompt path against the directory it is run from, not against
  the worktree: run from the trunk, it read the trunk's copy of a prompt amended on the branch.
- `onto-s2-instantiate.ts` writes its screenshots into `docs/discovery/assets/onto-s2/` of the tree it runs in:
  it dirties that tree. Its default output should be outside the repository.

## Questions for Alfonso

1. Visual check and GO of P-2026-11-28-2352, then the merge of `onto-literal-roles`. Recommended: check the three
   items of the prompt on the branch's dev server, then merge.
2. Push of the trunk. Recommended: yes, after 1.
3. His own look at the merge of `onto-stc-graded` (the binding dialog with graded verdicts): the GO was the chat's.
4. The two points adopted under RC-21 (above). Recommended: confirm both.
5. The twelve values of the author-side protocol; three are his alone: the names of the modellers, the external
   metamodels for the instantiation catalog, the comparison with a concept framework (which decides TOSEM).
6. The frozen commit of the evaluation: the simulator chat set and removed the tag `stc-paper-eval-1`; the trunk
   now has roles the paper does not count (R-SIM-148, R-SIM-149). Recommended: freeze after `onto-literal-roles`
   and `sim-dcn-halting` are merged, then bring the paper's counts to that commit.

## Next

- After 1 and 6: deposit the two protocols and the frozen commit; then RQ3 and RQ1 by lanes, RQ2 and RQ4 with
  the modellers.
- Paper: the title (a proposal is on the table: «... Reusable Modelling Services over Checked Metamodel
  Bindings»), Figure 2, the `%% ALFONSO` notes, the bibliography entries without a publisher address.

## Lessons

- A docs-only commit on the trunk while another chat's merge lane runs there: done twice at 23:33, harmless
  that time. Check `lane-run status --all`, not only `git status`, before committing on the trunk.
- A probe run in the trunk tree left it dirty for twenty minutes (00:31 to 00:51). Probes run in the lane's
  worktree only.
- With three red checks in a smoke, the chat did not give the GO on its own reading: it had the dated probe
  fixed first and gave the GO on a green run. Twenty minutes, and no GO resting on an argument.
- The Mac's system resolver stopped answering for about 35 minutes (01:48 to 02:23) after a load peak of 219;
  every lane died with ENOTFOUND. It came back by itself. Direct DNS queries and ping worked throughout.
