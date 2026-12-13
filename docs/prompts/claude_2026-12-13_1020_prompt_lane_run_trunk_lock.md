# Prompt for Claude Code: lane-run, one merge at a time on a receiving tree (trunk lock)

Prompt-ID: P-2026-12-13-1020
Chat: C-2026-12-13-0108
Status: eseguito 2026-12-13 · lane lane-run-trunk-lock · 7cb18a5ed
Lane: full (single phase; the evidence is below, no separate discovery)
Front: harness
Request: Alfonso, chat C-2026-12-13-0108, 2026-12-13 10:16 («Sei in grado di aggiungere il lock in lane run?»)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-lanelock`, branch `lane-run-trunk-lock`, cut from `alfonso-frontend-jjtl` at the commit that adds
this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-1020 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 75 minutes. `frontend/scripts/lane-run.mjs` has
about 3800 lines: never read it whole. Grep for the symbols named below and read around them. No push, no merge, no
browser. Never run a real merge on `~/jjodel-release` to test: tests use temporary repos and a temporary lanes root.

## COSA

On 2026-12-13 two chats merged into the same receiving tree (`~/jjodel-release`, trunk `alfonso-frontend-jjtl`) at the
same time, twice:

1. 01:33. Chat C-2026-12-12-1200's direct merge P-2026-12-13-0131 was running its gates (worker `direct-run`) when chat
   C-2026-12-13-0108 started `lane-run merge jjsem-efficiency-discovery --into alfonso-frontend-jjtl --direct`. The
   second process was killed by hand before it wrote anything.
2. 04:07. Another chat's direct merge P-2026-12-13-0352 was running its gates when C-2026-12-13-0108 ran `lane-run merge
   ol-nucleus-compiled-guards --into alfonso-frontend-jjtl --direct --launch`. `directFindings` saw the running lane
   (`runningIn(o.top)`, the line `P-2026-12-13-0352 is running in ...`), so the merge fell back to a session; but the
   fallback still committed its prompt on the trunk (`1aec6ed65`, written into the tree whose gates the other worker was
   running) and launched a merge session P-2026-12-13-0407 in the same tree. The chat killed it by hand.

So `runningIn` is checked only as a reason not to merge directly, never as a reason not to merge at all, and nothing
closes the window between a check and the launch.

Wanted, for every `lane-run merge` (direct, `--launch`, plain, `--into` and `--trunk-into`) and for any other command
that commits into or launches a session on a receiving tree:

1. **Refuse while the tree is busy.** Before anything is written (the prompt commit, the tag, the lane folder), refuse
   with a clear message naming the running lane(s), their chat and their Prompt-ID, when `runningIn(tree)` is not empty
   or the tree's lock is held (point 2). Exit code distinct from other refusals, so a chat can tell «busy, retry later»
   from an error. An option `--wait <seconds>` polls every 15 s up to the limit and then proceeds or refuses; default
   no wait.
2. **A lock per receiving tree.** An atomic `mkdirSync` lock under the lanes root (for example
   `~/.jjodel-lanes/locks/<hash of the tree path>.lock/`, check the name is free), holding `owner.json` with pid,
   Prompt-ID, chat, command and start time. Taken before the first write, released when the command ends without
   launching; when a direct worker or a merge session is launched, ownership passes to it and it is released when that
   lane exits (`exit.txt` written), including on a refused or failed gate. Stale detection: the owner pid is dead and the
   lane (if any) is not running; a stale lock is broken with a line in the output saying whose it was. Reuse the
   pattern of the existing ledger lock (`RC45_LOCK_WAIT_MS`, `RC45_LOCK_STALE_MS`, around line 898) where it fits; do
   not change that lock.
3. **status shows it.** `lane-run status --all` prints one line per held tree lock (tree, owner Prompt-ID, chat, age);
   the lane board's `/api` is read-only and not touched in this lane.
4. `resolve`, `go`, read-only commands and `start` of a lane in its own worktree are not blocked.

## DOVE

`frontend/scripts/lane-run.mjs` (the merge command, the launch of `direct-run` around line 2756, `directRun` around line
2934, `runningIn`, `directFindings` around line 2639, the status printer), and whatever helper module the script
already splits off, if any. Tests where the existing lane-run tests live (grep for a test that imports or spawns
`lane-run.mjs`; if none exists, add `frontend/scripts/__tests__/laneRunLock.test.ts` or the location the scripts'
tsconfig and `check:scripts` gate expect). The comment block at the top of `lane-run.mjs` documents every command:
update the `merge` entry and add the lock. `docs/PROTOCOL.md` or the harness doc that lists RC rules: add one short rule
(next free RC number, provisional) only if that is where merge preconditions are written.

## COME

Tests on temporary git repos and a temporary lanes root (`LANE_RUN_NOW` and whatever root override the script already
has): (a) a merge refused while a fake running lane sits in the tree, nothing written; (b) refused while the lock is
held by a live pid; (c) a stale lock (dead pid) broken and the merge proceeds; (d) `--wait` proceeds when the lane exits
within the limit; (e) a launched direct worker holds the lock until its exit and releases it on a red gate; (f) the
session fallback path is refused the same way. Then `npm run typecheck:scripts`, `npm run check:scripts`, the existing
lane-run tests, all green. Leave `check:docs` as it is (old reds of other lanes).

Commits with `git add <file>`: code and tests in one `feat(harness):` commit, documentation in one `docs:` commit, the
log entry in the harness inbox under `docs/log-inbox/` (grep for the right file), the Status flip. Hard stop after it.

## RIFERIMENTI

The two incidents above (lane folders `~/.jjodel-lanes/P-2026-12-13-0131`, `-0147`, `-0352`, `-0407`, `-0416`;
`docs/sessioni/sessione_2026-12-13_jjsem_efficiency.md`, «Lessons»), P16 and the merge template, RC-20..RC-31, RC-45.
