# Prompt for Claude Code: the tree lock holds for every trunk writer; push after a resolve and after a closed session merge (levers 2 and 5)

Prompt-ID: P-2026-12-15-1430
Chat: C-2026-12-13-1850
Status: da eseguire
Lane: full (harness scripts, a git hook, governance docs; short discovery inside the lane)
Front: harness
Depends: P-2026-12-15-1350 (report `docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md`, commit 49b3d1d on harness-cost-reanalysis; read §2d, §2e, §3a, §3c, levers 2 and 5 with `git show 49b3d1d:<path>` if it is not on your tree yet)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-15 14:22 («si» to the four recommendations of the report; lever 5 is his, lever 2 is the chat's under RC-25)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-trunklock`, branch `harness-trunk-lock`, cut from `alfonso-frontend-jjtl` at fa65aa360; this prompt is
the branch's first commit. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-15-1430 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 90 minutes. `frontend/scripts/lane-run.mjs` is about
5100 lines: grep, never read it whole. No subagents, no background tasks, no push, no merge. Never run the full vitest
suite more than once; tests run on temporary repos with their own `.git`, never on `~/jjodel` or `~/jjodel-release`.
Do not install anything into `~/jjodel/.git` from this lane: the installer is written and tested here, the chat runs it
after the merge. Commit as soon as the gates are green. Handoffs carry `## Read windows` (RC-60).

## Evidence

Since RC-56 three commits landed on the trunk while another Prompt-ID held its lock (`4796d8f2f`, `0c5565e48`,
`a4b2a5a9f`); the last one made merge P-2026-12-15-1053 red. Merge sessions started with `start` in the trunk tree take
no lock (P-2026-12-14-1655, -1855, P-2026-12-15-1122, -1345). Lock waits and refusals leave no record. Four of seven
pushes in the new window were manual: after a `resolve`, after session merges, after a docs fix.

## COSA

1. **A pre-commit hook that enforces the RC-56 lock.** A versioned hook script (Node, no dependency, under
   `frontend/scripts/hooks/git/`) that, for a commit in a tree whose lock under `~/.jjodel-lanes/locks/` is held by a
   live holder, refuses unless the committer is the holder. The holder is known by an environment variable that
   `lane-run` sets for the worker and the sessions it launches (find the existing one or add `LANE_RUN_LOCK_HOLDER`);
   anyone else, chats and people alike, is refused with one line naming the holder, since when, and what to do (wait, or
   `lane-run status <id>`). No lock, a stale lock (the existing stale rule), or a tree that is not the locked one: the hook
   passes and prints nothing. `git commit --no-verify` stays the human override; say so in the message. The hook must
   work from every worktree of the repository (hooks are shared in the common `.git`; a `pre-push` hook is already
   installed there: do not disturb it) and cost under 100 ms.
2. **An installer.** `lane-run install-hooks [--check]`: installs or verifies the hook in the common git dir, idempotent,
   never overwriting a hook it did not write (refuse and say which). `--check` exits non-zero when missing or outdated.
   `lane-run merge` and `start` print one warning line when `--check` fails; they do not refuse.
3. **Session merges take the lock.** A lane started with `start` or continued with `resume`/`resume --fresh` whose
   worktree is a tree that direct merges lock (its branch is one that `merge --into` targets: decide the test from the
   code and state it) takes the RC-56 lock for the run and releases it at exit, with the same busy behaviour and `--wait`
   as `merge`. A lane in its own worktree takes none.
4. **Waits and refusals recorded.** Every lock wait and every busy refusal (lane-run's own and the hook's) appends one
   JSON line to `~/.jjodel-lanes/board/lock-events.jsonl`: time, tree, holder, asker (Prompt-ID or `unknown`), kind
   (`wait`, `refused`, `hook-refused`), seconds waited.
5. **Push after a resolve and after a closed session merge (lever 5, decided by Alfonso).** `lane-run resolve` on a
   direct merge whose only red gate was vitest pushes as the green path does (same `pushAfterMerge`, same refs, same
   refusals for `main`, release and `auto/` branches, same `--no-push` honoured from the merge). `lane-run go` on a merge
   lane that ran as a session pushes the trunk and the merged branch after the closure commit. Both write `push.txt`
   and the `push` field. A resolve of any other red gate does not push and says so. This is a trial measured on the
   next ten: record each in `~/.jjodel-lanes/board/push-trial.json` with what was pushed and by which path.
6. **Decision row.** Next free RC number in `docs/decisions.md`, header `(2026-12-15, decided by Alfonso in chat
   C-2026-12-13-1850, «si» 14:22 on the recommendations of the report of P-2026-12-15-1350, implemented by
   P-2026-12-15-1430, evidence: measured, verified: none, reversible: trunk)`: points 1 to 5; point 5 amends RC-57 (push),
   points 1 to 4 amend RC-56. Keep the header to commas inside one parenthesis (the register parser reads it).
7. **Docs.** `docs/harness/gates.md` or the file that describes RC-56 (find it), P16 in `docs/PROTOCOL.md`, the
   `lane-run.mjs` header for `install-hooks`, `resolve`, `go`, `start`. English.

## DOVE

`frontend/scripts/lane-run.mjs`; new `frontend/scripts/hooks/git/pre-commit.mjs` (check the name is free); tests under
`frontend/scripts/hooks/__tests__/` (new files are fine); `docs/decisions.md`, `docs/PROTOCOL.md`, the RC-56 doc under
`docs/harness/`; the log entry in `docs/log-inbox/harness.md`. Nothing under `frontend/src/`, nothing in `.claude/`,
no `CLAUDE.md`. Not the vitest gates, the rerun, the load limit or the handoff code: later lanes own them.

## COME

Tests first, on temporary repos with a linked worktree so the shared-hooks case is covered: holder commits pass; another
Prompt-ID, no identity, and a commit from a second worktree on the locked tree are refused with the holder named; no lock
and stale lock pass; `--no-verify` passes; the installer is idempotent and refuses a foreign hook; a session lane in the
trunk tree takes and releases the lock and a second one waits or is refused; lock events are written; resolve of a
vitest-only red pushes (to a bare temporary remote), resolve of another gate does not, `go` on a session merge pushes,
`main`/release/`auto/` are refused. Break each rule once and see the matching test fail; record the mutants killed.
Check that existing suites that commit inside labs are not caught by an installed hook (they use their own repos; say
what you verified). Then gates (`typecheck`, `typecheck:scripts`, scripts tests, one full vitest run, `check:docs`),
one commit for code and tests, one for docs (RC-13), Status flip and log entry in the docs commit (RC-17). No visual check.

## HARD STOP

A change needed in `.claude/settings.json`, in an existing hook under `.claude/` or in `CLAUDE.md`; the pre-commit hook
cannot tell the holder without changing how other chats commit (report the options and recommend one); taking the lock
in session merges would deadlock a lane that itself calls `lane-run merge`.

## RIFERIMENTI

RC-13, RC-17, RC-25, RC-56, RC-57, RC-59, RC-61; report of P-2026-12-15-1350 §2d, §2e, §3a, §3c, §4.
