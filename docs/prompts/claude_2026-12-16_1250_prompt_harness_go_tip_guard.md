# Prompt for Claude Code: every push of `go` carries only the merge's own commits

Prompt-ID: P-2026-12-16-1250
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-16 · lane harness-go-tip-guard · f0d54b206 · verifica visiva non applicabile
Lane: fast (one script and its tests, a few doc lines; the design is given)
Front: harness
Depends: P-2026-12-16-1120 (RC-72, `go` pushes the closure of a green direct merge behind a tip guard), merged
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-16 12:45 («vai»), on the open point reported by lane
P-2026-12-16-1120: the push of `go` on a resolved merge has no tip guard
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-gotip`, branch `harness-go-tip-guard`, cut from `alfonso-frontend-jjtl`; this prompt is the
branch's first commit. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` (this prompt's
commit) and a clean `git status`. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-16-1250 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 45 minutes. `frontend/scripts/lane-run.mjs`: grep,
never read it whole (`closurePush` and the tip guard RC-72 added to it, `planGoPush`, `goPushAfterExit`, `go-resolved`,
`go-direct`, the `resolve` push). No subagents, no background tasks, no push, no merge. No full vitest run: scripts
tests only. Do not touch `~/.jjodel-lanes/board/push-trial.json` on this Mac: the tests use a temporary lanes root.
Commit as soon as the gates are green. Handoffs carry `## Read windows`.

## Evidence

RC-72 made `go` push the closure of a green direct merge only when the closure commit sits directly on the tip the
worker left (the merge commit, or its rotation commit): if another commit landed on the trunk in between, the closure
stays local and one line says so. Lane P-2026-12-16-1120 reported that the push of `go` on a resolved merge
(`go-resolved`, RC-70) has no such guard: a commit that lands on the trunk between `resolve` and `go` would be carried
to origin with the closure, although no gate of this merge saw it. The first field use of `go-direct` was
P-2026-12-16-1140 (closure `bb283825e`).

## COSA

1. **The same guard on `go-resolved`.** `go` on a resolved merge pushes the receiving branch only when its closure
   commit sits directly on the tip that the merge left (the merge commit, or its rotation commit). Otherwise the
   closure is committed, stays local, and `go` prints one `push: none: ...` line that names the foreign tip. One guard,
   shared with `go-direct`: no second copy.
2. **Check the third path and say what you find.** `go` on a session merge (path `go`) pushes after the session's exit.
   Establish by reading the code, and by a test if it can be built in the lab, whether a commit landing on the
   receiving tree between the session's hard stop and `go` would be carried by that push. If it would and the tip the
   session left at its hard stop is recorded or can be recorded without touching the session's prompt, apply the same
   guard there. If it cannot be told from what `lane-run` records today, do not guess: hard stop with what is missing.
3. **Nothing else changes.** What `resolve` itself pushes, the refusals (session, protected branch, `--no-push`), the
   push record and its paths stay as they are. A skipped push is recorded like the `go-direct` one is.
4. **Decision row.** Next free RC number in `docs/decisions.md` (RC-73 unless the trunk took it: check before writing),
   in the shape RC-72 uses, with his word quoted once and this Prompt-ID after `implemented by`: `(2026-12-16, decided
   by Alfonso in chat C-2026-12-13-1850, «vai» 12:45 on the tip guard for the push of go on a resolved merge,
   implemented by P-2026-12-16-1250, evidence: measured, verified: none, reversible: trunk): **...**`. It amends RC-70
   and RC-72. Run the register tests on the live file before committing (`decisionsQuery.test.ts`,
   `docsDigest.test.ts`).
5. **Docs.** P16 in `docs/PROTOCOL.md`, `docs/harness/gates.md`, the `lane-run.mjs` header, where the pushes of `go`
   are described. English. One rule for the reader: a push of `go` carries the merge's own commits and nothing else.

## DOVE

`frontend/scripts/lane-run.mjs`; its tests under `frontend/scripts/hooks/__tests__/` (the `go` tests are in
`laneRunDirect.test.ts` and `laneRunVerifiedGates.test.ts`, the push record tests in `laneRunTrunkLock.test.ts`);
`docs/decisions.md`, `docs/PROTOCOL.md`, `docs/harness/gates.md`; the log entry in `docs/log-inbox/harness.md`. Nothing
under `frontend/src/`, nothing in `.claude/`, no `CLAUDE.md`, nothing under `~/.jjodel-lanes/`.

## COME

Tests first: a resolved merge with a foreign commit on the tip is closed and not pushed, and says why; without the
foreign commit it pushes as today; the rotation commit is not foreign; `go-direct` behaves as before; the session path
as point 2 decides. Break each rule once and see the matching test fail; record the mutants killed. Gates:
`typecheck:scripts`, `check:scripts`, scripts tests, `check:docs` (only the inherited Check B may be red). One commit
for code and tests, one for docs (RC-13), Status flip and log entry in the docs commit (RC-17). No visual check.

## HARD STOP

Point 2 cannot be decided from what is recorded; the guard would refuse a push that RC-62 or RC-70 expressly allowed
for a reason other than a foreign commit; a change needed outside DOVE.

## RIFERIMENTI

RC-13, RC-17, RC-19, RC-57, RC-62, RC-70, RC-71, RC-72; `frontend/scripts/lane-run.mjs`,
`frontend/scripts/hooks/__tests__/laneRunDirect.test.ts`,
`frontend/scripts/hooks/__tests__/laneRunVerifiedGates.test.ts`,
`frontend/scripts/hooks/__tests__/laneRunTrunkLock.test.ts`, `docs/harness/gates.md`, `docs/PROTOCOL.md` (P16).
