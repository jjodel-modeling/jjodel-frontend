# Prompt for Claude Code: lane-run, one node engine for lanes and gates

Prompt-ID: P-2026-12-13-1301
Chat: C-2026-12-13-0108
Status: eseguito 2026-12-13 · lane lane-run-node-engine · 492ca1f07
Lane: full (short discovery inside the lane, then the fix; hard stop if the choice of the engine is not clear-cut)
Front: harness
Request: Alfonso, chat C-2026-12-13-0108, 2026-12-13 12:49 («si» to aligning lanes and gates on the same node version)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-nodeengine`, branch `lane-run-node-engine`, cut from `alfonso-frontend-jjtl` at the commit that
adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status`
are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-1301 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. `frontend/scripts/lane-run.mjs` is
about 4000 lines: grep, never read it whole. No push, no merge, no browser; tests on temporary repos only.

## COSA

The trunk reds report (`docs/discovery/discovery_2026-12-13_trunk_reds.md` §1) found that lanes and merge gates run on
different node engines on Alfonso's Mac: `lane-run.mjs:355-356` puts the directory of the node running the script first
on the child's PATH, and `:371` documents `~/.local/bin/node` (v26.8.1); a chat that starts `lane-run` from a shell with
`/opt/homebrew/bin` first runs it, and the direct merge gates, on v23.3.0; the root `.nvmrc` pins `22.12.0`. Installed:
`/opt/homebrew/opt/node@22/bin/node`, `/opt/homebrew/bin/node` (23.3.0), `~/.local/bin/node` and
`~/.hermes/node/bin/node` (26.8.1), `~/.nvm/versions/node/v18.20.8`. A test whose result depends on the engine is then
green in its lane and red at the merge, or the reverse.

1. **Discovery, short, in the report.** Which engine each path uses today: `lane-run start`, `resume`, `merge`, the
   `direct-run` worker, the gates it spawns (`npm run test`, `tsc`, `check:*`), and the scheduled or launchd jobs that
   call `lane-run` (grep `~/Library/LaunchAgents/io.jjodel.*` and the harness docs). Which engine the dev server on 3001
   and the CI use, if any.
2. **One engine.** Recommended default: the engine `.nvmrc` declares (major 22, the closest installed binary), because it
   is the repository's declared truth and the CI's, if the CI reads it. If the discovery shows a strong reason for
   another engine (for example the Claude Code binary or a dependency needing 26), hard stop with the evidence and a
   `Recommended:` line instead of choosing.
3. **Enforce it in lane-run.** At start, `lane-run` resolves the engine for the tree (from `.nvmrc`, mapped to an
   installed binary through a small, documented lookup: `nvm` dir, Homebrew `node@<major>`, PATH), puts its directory
   first on every child's PATH (sessions, workers, gates), and prints one line `engine: node vX.Y.Z (<path>)`. When the
   node running `lane-run` itself has a different major, it re-execs under the resolved engine or refuses with a clear
   message; an explicit `--engine <path>` overrides, and the override is printed and written to the lane folder.
4. **status and the lane folder.** Each lane folder records `engine.txt`; `status <id>` shows it.

## DOVE

`frontend/scripts/lane-run.mjs` (the PATH set-up around lines 355-371, the launch of sessions and of `direct-run`, the
gates), its top comment block, the harness doc that describes how lanes run (grep), tests in
`frontend/scripts/hooks/__tests__/` (where `laneRunLock.test.ts` lives). Do not change `.nvmrc`.

## COME

Tests: the resolver maps a `.nvmrc` major to an installed binary in a fake layout; a mismatch re-execs or refuses; the
override is honoured and recorded; children see the engine first on PATH. Then `npm run typecheck:scripts`,
`npm run check:scripts`, the script tests, all green. Report `docs/discovery/discovery_2026-12-13_node_engine.md`.
Commits with `git add <file>`: code and tests in one `feat(harness):` commit, docs, the report, the log entry in
`docs/log-inbox/harness.md`, the Status flip. Hard stop after it.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-13_trunk_reds.md` §1, RC-56 (tree lock), P16.
