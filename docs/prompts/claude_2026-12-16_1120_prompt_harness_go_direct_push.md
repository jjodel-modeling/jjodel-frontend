# Prompt for Claude Code: `go` pushes the closure of a green direct merge

Prompt-ID: P-2026-12-16-1120
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-16 · lane harness-go-direct-push · bb2c788d3 · verifica visiva non applicabile
Lane: fast (one script and its tests, a few doc lines; the design is given)
Front: harness
Depends: P-2026-12-16-1005 (RC-71, the push after a resolve and after `go` is permanent), merged
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-16 11:15 («si»), on the chat's proposal after merge P-2026-12-16-1014:
`go` should also push the closure commit of a green direct merge, with the same limits
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-gopush`, branch `harness-go-direct-push`, cut from `alfonso-frontend-jjtl`; this prompt is the
branch's first commit. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` (this prompt's
commit) and a clean `git status`. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-16-1120 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 45 minutes. `frontend/scripts/lane-run.mjs`: grep,
never read it whole (`closurePush`, `planGoPush`, `goPushAfterExit`, `pushAfterMerge`, `recordPushTrial`, the `go`
branch for a direct merge that prints `closure: committed`). No subagents, no background tasks, no push, no merge. No
full vitest run: scripts tests only. Do not touch `~/.jjodel-lanes/board/push-trial.json` on this Mac: the tests use a
temporary lanes root. Commit as soon as the gates are green. Handoffs carry `## Read windows`.

## Evidence

Merge P-2026-12-16-1014 was a direct merge with green gates: `lane-run` pushed the merge commit `54afbcab4` (RC-57).
Then `lane-run go P-2026-12-16-1014` printed `closure: committed 1ad843b85` and no `push:` line: the closure stayed
local and the chat had to ask Alfonso for one more push. The same happened to `977141f75` (P-2026-12-15-2221) and
`ba547ab49` (P-2026-12-15-2347). `go` already pushes the closure of a session merge and of a resolved merge (RC-62,
RC-70, RC-71); the green direct merge is the one path left out.

## COSA

1. **`go` pushes the closure of a green direct merge.** After the closure commit of a direct merge whose gates were
   green, `lane-run go` pushes the receiving branch, under the rules that already hold for the other two paths: never
   from inside a Claude Code session (RC-19), never `main`, a release branch or an `auto/` branch, a refused or failed
   push is recorded and reported and never retried by itself. Reuse the code path of the resolved merge where it fits;
   do not write a third copy of the push.
2. **Recorded.** The push is appended to the push record with a path of its own (for example `go-direct`), and `go`
   prints its `push:` lines as the other paths do.
3. **Nothing else changes.** A blocked direct merge without `resolved.txt` is still refused by `go`. A direct merge
   whose own push was refused or failed still gets its closure commit; say in the result what `go` then does and keep
   it to the smallest change (recommended: push the receiving branch all the same, since the gates were green, which is
   the RC-57 condition; hard stop if you find a reason against).
4. **Decision row.** Next free RC number in `docs/decisions.md` (RC-72 unless the trunk took it: check before writing),
   in the shape RC-71 uses, with his word quoted once and this Prompt-ID after `implemented by`: `(2026-12-16, decided
   by Alfonso in chat C-2026-12-13-1850, «si» 11:15 on pushing the closure of a green direct merge, implemented by
   P-2026-12-16-1120, evidence: measured, verified: none, reversible: trunk): **...**`. It amends RC-57 and cites
   RC-71. Run the register tests on the live file before committing (`decisionsQuery.test.ts`, `docsDigest.test.ts`).
5. **Docs.** P16 in `docs/PROTOCOL.md`, `docs/harness/gates.md`, the `lane-run.mjs` header, where the pushes of `go`
   are listed. English.

## DOVE

`frontend/scripts/lane-run.mjs`; its tests under `frontend/scripts/hooks/__tests__/` (`laneRunDirect.test.ts` holds the
`go` tests of RC-70; `laneRunTrunkLock.test.ts` holds the push record tests); `docs/decisions.md`, `docs/PROTOCOL.md`,
`docs/harness/gates.md`; the log entry in `docs/log-inbox/harness.md`. Nothing under `frontend/src/`, nothing in
`.claude/`, no `CLAUDE.md`, nothing under `~/.jjodel-lanes/`.

## COME

Tests first: `go` on a green direct merge pushes and records; from inside a session it is refused; a protected branch
is refused; a blocked merge without `resolved.txt` is refused as today; a session merge and a resolved merge behave as
before. Break each rule once and see the matching test fail; record the mutants killed. Gates: `typecheck:scripts`,
`check:scripts`, scripts tests, `check:docs` (only the inherited Check B may be red). One commit for code and tests,
one for docs (RC-13), Status flip and log entry in the docs commit (RC-17). No visual check.

## HARD STOP

The closure of a direct merge is committed on a path where a push could carry commits of another chat that are not
on origin and that RC-57 would not have pushed; a test of another lane asserts that `go` does not push here for a
reason you cannot tell; a change needed outside DOVE.

## RIFERIMENTI

RC-13, RC-17, RC-19, RC-57, RC-62, RC-70, RC-71; `frontend/scripts/lane-run.mjs`,
`frontend/scripts/hooks/__tests__/laneRunDirect.test.ts`, `frontend/scripts/hooks/__tests__/laneRunTrunkLock.test.ts`,
`docs/harness/gates.md`, `docs/PROTOCOL.md` (P16).
