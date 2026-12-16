# Prompt for Claude Code: the push after a resolve and after `go` becomes permanent

Prompt-ID: P-2026-12-16-1005
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-16 · lane harness-push-permanent · 06531181e · verifica visiva non applicabile (harness only, no visual surface)
Lane: fast (one script and its tests, a few doc lines; the design is given)
Front: harness
Depends: P-2026-12-15-1430 (RC-62, the trial of ten), P-2026-12-16-0100 (RC-70, `go` closes a resolved merge), both merged
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-16 09:58 («ok alle raccomandazioni»), on the chat's question 2 of the
end-of-queue digest: make the push after `resolve` and after `go` permanent, with the same limits
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-pushperm`, branch `harness-push-permanent`, cut from `alfonso-frontend-jjtl`; this prompt is the
branch's first commit. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` (this prompt's
commit) and a clean `git status`. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-16-1005 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 45 minutes. `frontend/scripts/lane-run.mjs`: grep,
never read it whole (`pushTrialFile`, `pushTrialClosed`, `recordPushTrial`, `PUSH_TRIAL_MAX`, the three callers, and the
header lines that describe the trial). No subagents, no background tasks, no push, no merge. No full vitest run: scripts
tests only. Do not touch `~/.jjodel-lanes/board/push-trial.json` on this Mac: the tests use a temporary lanes root.
Commit as soon as the gates are green. Handoffs carry `## Read windows`.

## Evidence

The trial of RC-62 is complete: `~/.jjodel-lanes/board/push-trial.json` holds ten pushes of ten, all `pushed`, none
refused (seven by `go` on a session merge, one by `resolve`, two by `go` on a resolved merge). Since the tenth,
`pushTrialClosed()` answers «the push trial is complete ... a decision row decides what follows (RC-62)» and every such
push is skipped. Alfonso decided on 2026-12-16 09:58 that the push stays.

## COSA

1. **No cap.** `lane-run` pushes after a `resolve` whose only red gate was vitest, after `go` on a session merge, and
   after `go` on a resolved merge (RC-70), without a limit of ten. Every other condition of RC-62 and RC-57 holds as it
   is: never from inside a Claude Code session (RC-19), never `main`, a release branch or an `auto/` branch, only the
   receiving branch and the merged branch, a refused or failed push is recorded and reported, never retried by itself.
2. **The record stays, as a log.** Each such push is still appended to the same file with the same fields, so the
   re-measure of 2026-12-29 can count pushes by path. The file past ten entries is valid. An unreadable record no
   longer blocks the push: the push goes on and the result says the record could not be written. Keep the file name and
   the exported names unless a rename is needed for the code to read true; if you rename, grep every use first.
3. **Decision row.** Next free RC number in `docs/decisions.md` (RC-71 unless the trunk took it: check before writing),
   in the shape RC-62 uses for a row Alfonso decided, with his words quoted once and this Prompt-ID after `implemented
   by`: `(2026-12-16, decided by Alfonso in chat C-2026-12-13-1850, «ok alle raccomandazioni» 09:58 on making the push
   of RC-62 permanent after its trial of ten, implemented by P-2026-12-16-1005, evidence: measured, verified: none,
   reversible: trunk): **...**`. It amends RC-62 (the trial clause) and cites RC-70. Run the register tests on the live
   file before committing (`decisionsQuery.test.ts`, `docsDigest.test.ts`).
4. **Docs.** Where the trial is described: P16 in `docs/PROTOCOL.md`, `docs/harness/gates.md`, the `lane-run.mjs`
   header. English. Say what is permanent and what stays Alfonso's.

## DOVE

`frontend/scripts/lane-run.mjs`; its tests under `frontend/scripts/hooks/__tests__/` (the push trial tests live in
`laneRunTrunkLock.test.ts`; extend or adjust them there, and the `go` tests of RC-70 where they assert the cap);
`docs/decisions.md`, `docs/PROTOCOL.md`, `docs/harness/gates.md`; the log entry in `docs/log-inbox/harness.md`. Nothing
under `frontend/src/`, nothing in `.claude/`, no `CLAUDE.md`, nothing under `~/.jjodel-lanes/`.

## COME

Tests first: an eleventh and a twelfth push go through and are recorded; a push from inside a session is still refused;
a protected branch is still refused; an unreadable record does not block. Break each rule once and see the matching
test fail; record the mutants killed. Gates: `typecheck:scripts`, `check:scripts`, scripts tests, `check:docs` (only
the inherited Check B may be red). One commit for code and tests, one for docs (RC-13), Status flip and log entry in
the docs commit (RC-17). No visual check.

## HARD STOP

Removing the cap would let a push through on a path RC-62 did not cover; a test of another lane asserts the cap for a
reason you cannot tell; a change needed outside DOVE.

## RIFERIMENTI

RC-13, RC-17, RC-19, RC-57, RC-62, RC-70; `frontend/scripts/lane-run.mjs`,
`frontend/scripts/hooks/__tests__/laneRunTrunkLock.test.ts`, `docs/harness/gates.md`, `docs/PROTOCOL.md` (P16).
