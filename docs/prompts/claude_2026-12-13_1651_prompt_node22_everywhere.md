# Prompt for Claude Code: node 22 also for the 3001 dev server, the lane board and the chat's own gates

Prompt-ID: P-2026-12-13-1651
Chat: C-2026-12-13-0108
Status: eseguito 2026-12-13 · lane node22-everywhere · f6f419cb5
Lane: full (single phase)
Front: harness
Depends: P-2026-12-13-1301 (lane-run node engine, merged by P-2026-12-13-1640)
Request: Alfonso, chat C-2026-12-13-0108, 2026-12-13 16:45 («si» to moving the 3001 dev server, the lane board and the chat's direct gates to node 22, the two open questions of P-2026-12-13-1301)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-node22all`, branch `node22-everywhere`, cut from `alfonso-frontend-jjtl` at the commit that adds
this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-1651 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 45 minutes. `lane-run.mjs` is over 4000 lines:
grep. No push, no merge, no browser.

## COSA

P-2026-12-13-1301 made `lane-run` run lanes and gates on the engine of `.nvmrc` (node 22, the engine block of
`lane-run.mjs` and `engine.txt`). Two places still run on other engines (report
`docs/discovery/discovery_2026-12-13_node_engine.md`, open questions 1 and 2), and Alfonso said yes to both:

1. **The 3001 dev server and the lane board.** Find how each is started (the board: launchd agent
   `~/Library/LaunchAgents/io.jjodel.lane-board.plist`; 3001: grep the harness docs, `package.json` scripts and any
   launchd agent or script that starts `vite` on 3001). Make each start under the node that `lane-run`'s engine lookup
   resolves (reuse the lookup; a tiny wrapper script under `frontend/scripts/` that execs the resolved node is fine).
   The changes to files outside the repository (the plist) are written by the lane as a ready patch in the report and
   applied only by the chat, not by the lane. Do not restart either service: the chat does that with Alfonso.
2. **The chat's direct gates.** P16 of `docs/PROTOCOL.md` gets one sentence: when a chat runs a gate by hand (an isolated
   rerun before a `resolve`, a `check:*`), it runs it through the engine, with the exact command (for example
   `node scripts/lane-run.mjs exec -- npx vitest run <file>` if you add such a subcommand, or the resolved path printed
   by `lane-run status --engine`). Pick the smallest mechanism and test it.

3. **A timing race in `laneRunLock.test.ts` (ticket from merge P-2026-12-13-1640).** The `--wait` test's fake lane exits
   after 1 s; under load, `lane-run` (which now prints its `engine:` line and may re-exec first) reaches its lock check
   after the fake lane is gone, so the test fails on the merge tree under load and passes alone. Make the test
   independent of wall-clock timing (the fake lane exits on a signal or a file the test writes after `lane-run` has
   printed its first wait line), not by lengthening the sleep. Prove it with 20 consecutive runs under a synthetic load
   (for example four `yes > /dev/null` for the duration), all green.

## DOVE

`frontend/scripts/lane-run.mjs` (only if a subcommand is added), a wrapper under `frontend/scripts/` if needed, the
harness doc that says how 3001 and the board run, `docs/PROTOCOL.md` P16 (one sentence), tests in
`frontend/scripts/hooks/__tests__/`. Nothing under `frontend/src/`.

## COME

Tests for any new subcommand or wrapper (resolves the engine, execs it, passes arguments and exit code through).
`npm run typecheck:scripts`, `npm run check:scripts`, script tests green. Report
`docs/discovery/discovery_2026-12-13_node22_everywhere.md` with the plist patch and the exact restart commands for the
chat. Commits with `git add <file>`, log entry in `docs/log-inbox/harness.md`, Status flip. Hard stop after it.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-13_node_engine.md`, RC-56, P16.
