## 2026-11-26 — fix(harness): isolate continuation tests and preserve merge prompts on rollback
**Prompt**: Alfonso says «procedi» on the effectiveness assessment. Implement the two concrete reliability corrections; prepare objective-level accounting for subsequent work. Phase 2 follows the committed discovery 8e78e241d, P-2026-11-26-2300; no new provider experiment.
**Files touched**: frontend/scripts/hooks/__tests__/contextCeiling.test.ts (69628b86f); frontend/scripts/lane-templates/merge-into-trunk.md and frontend/scripts/lane-templates/trunk-into-branch.md (19ad6d002); frontend/scripts/hooks/__tests__/laneRun.test.ts (2cdd8e6d5); docs/log-inbox/harness-reliability-20261126.md (this commit). Five files in this implementation.
**Outcome**: ✅ completed
**Corregge**: 2026-11-11 11:00
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (rendered prompt commands executed in disposable Git repositories; no product UI changes)
**Notes**: Main harness 370/370 with inherited offset 4096; final context group 33/33, normal 33/33. Seven mutants killed (three isolation, four rollback), unmutated rollback copy 4/4. Typechecks, scripts/agents checks and runner-loader build pass. Production hook/launcher unchanged. RC-53: integrate these five files locally after receiver checks; preserve concurrent Tack work. Details and next-lane procedure below; no provider relaunch or push.
**Prompt document name**: 2026-11-26 23:10

### Scope and verification evidence

Discovery is the already committed assessment
`docs/discovery/discovery_2026-11-26_harness_effectiveness.md` at 8e78e241d on
codex/harness-effectiveness-20261126, approved by Alfonso's continuation.
Implementation base was 0bce1d538. The four product/test files are unchanged
between the original pilot baseline and this base; the reviewed rollback
patches e7bb00e09 and bdf1c7e54 applied cleanly. Their whole experiment branch,
prompts, logs and unfinished B arm were not imported.

The local context test helper removes the ambient JJODEL_LANE_LOG_FROM only
around synchronous hook execution, then restores it in finally. Explicit
offsets passed by fixtures still work. The regression uses hard context so a
previous soft marker cannot accidentally make the ignored-explicit-offset
mutation pass. No production hook policy or shared runner changes.

Both merge prompts capture actual receiver HEAD immediately before merging.
Only the existing add-only violation case rolls back to it. The prompt commit
survives, along with any allowed later docs-only commit; the merge is removed.
Tests execute rendered prompt commands against disposable repositories, never
resetting a production repository. Other merge preconditions are unchanged.

Verification on the implementation tree:

- `JJODEL_LANE_LOG_FROM=4096 npx vitest run --configLoader runner` with the eight
  harness files from the discovery: 370 passed, exit 0, 134.85s. This ran before
  refining the new test's name and strengthening its fixture from soft to hard;
  the changed context group was then rerun in full, 33 passed, exit 0.
- Context tests with the ambient offset unset: 33 passed, exit 0.
- Offset mutants (removing isolation, ignoring explicit fixture offset, dropping
  parent restoration) each fail the named regression. Files restored afterward.
- Rollback mutants run in a separate copy of scripts: old into target fails
  3/4; old mirror 2/4; HEAD~1 capture 2/4; any-gate rollback 2/4. The same copy
  with correct templates passes 4/4. These benches prove actual fixture checks,
  rather than import or command failures.
- Typecheck exit 0 (28.78s); script typecheck exit 0; check:scripts and
  check:agents exit 0. Receiver baseline typecheck is recorded at integration.
- `npm run build -- --configLoader runner`: exit 0, 76.64s. Existing chunk-size
  warning only. Runner avoids bundled-config writes through shared dependencies.
- Test/build logs are `/tmp/jjodel-reliability-*.log`; the regression/mutation
  evidence is also recorded in the code commit messages. No extra tracked file.

### Objective accounting handoff for subsequent lanes

This is an execution handoff for this chat, not an amendment to governance or
an enforced global launcher rule. Use the existing implementation as follows:

1. Choose one stable objective ID and an independently verifiable acceptance
   result before launching substantive work. Put `Objective: <ID>` in each
   related lane prompt, or pass `lane-run start ... --objective <ID>`.
2. Link all constituent discovery/implementation lanes, later continuations and
   corrections to that same objective. Ordinary dependencies alone do not imply
   common objective membership. Existing lanes can be linked explicitly with
   `lane-objective.mjs link <ID> <Prompt-ID> --kind <kind> --by <actor>
   --evidence <reference>`; continuation/correction needs an already-linked
   parent, and correction also needs a reason. Preserve the original actor and
   evidence rather than inferring missing historical links.
3. After reviewing the whole outcome, use `lane-objective.mjs accept <ID>
   --by <reviewer> --evidence <commit-and-verification-reference>`. Agent done
   alone is insufficient. Incomplete or blocked objectives remain open. Corrections
   reopen acceptance with explicit provenance; retain failed attempts in totals.
4. Read `lane-usage.mjs --objective <ID> --json`. Sum all linked work. Keep absent
   architect usage and unreconciled sessions unknown, never zero. Do not label
   cached technical-token counts as subscription charges or measured dollars.
5. For work likely to exceed one session, plan separate acceptance slices and
   fresh prompts from committed handoffs. Keep the same objective across slices;
   avoid tiny slices that repeat setup and checks without a verifiable result.
   Thresholds and model/effort remain as already ratified/authorized.

The complete recovered A rollback result can receive an explicit acceptance
after current independent checks and local integration. Such acceptance is dated
now, with current evidence; it does not finish B2 or establish A/B savings, and
does not pretend that this chat's additional review labor was captured in the
original lane's technical counters. B remains open. No new provider session is
part of this task.


## 2026-11-26 — merge: integrate reliability fixes and record independent acceptance
**Prompt**: Close the approved reliability implementation under RC-53 and adopt explicit acceptance using existing objective accounting.
**Files touched**: local merge a64219cde into alfonso-frontend-jjtl, five approved files only; this same inbox records integration and objective acceptance.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (no product rendering changes; rendered rollback commands verified in Git fixtures)
**Notes**: Receiver baseline typecheck 0; merged frontend equals the verified implementation. check:addonly passes. Concurrent Tack commit 292a1949a preserved. Explicit acceptance of lane-size-20261111-A recorded 2026-11-26T22:14:46.368Z with reviewer and merge/test evidence; B stays open. Additional architect consumption unknown, no A/B savings claim. Temporary dependency symlink removed; release's permanent link intact. No provider launch or push.
**Prompt document name**: 2026-11-26 23:10
