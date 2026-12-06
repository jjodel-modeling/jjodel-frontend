# Route the remaining oracle tests through parseSmvTrace

Prompt-ID: P-2026-12-06-2337
Chat: C-2026-12-05-2352
Front: simulator
Lane: fast (ticket in `docs/log-inbox/simulation.md`, P-2026-12-05-0450)
Status: da eseguire
Depends: none
Request: Alfonso, chat C-2026-12-05-2352, 2026-12-06 23:30 (kept locally in request.md)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-oracletrace`, branch `oracle-trace-parser`, cut from `alfonso-frontend-jjtl` at the commit that adds
this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-06-2337 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. Commit as soon as the gates are green. No push, no merge. Time limit 45 minutes.

## WHAT

The ticket: `frontend/src/model/opsem/__tests__/tiny.oracle.test.ts` (about line 270) and the
`fromDcnRun{,.pipe,.bench}.oracle.test.ts` copies keep their own `parseTrace`; route them through the shared
`parseSmvTrace` as P-2026-12-05-0450 did for `smvOracle.test.ts` and `smv-nuxmv.mjs`. Also route
`tiny2.oracle.test.ts` if it has its own copy. Delete only the private copies that become unused.

## HOW

Bench first: regenerate the oracle outputs before the change and keep them; after the change they must be byte-identical
(nuXmv at `~/.local/bin/nuXmv`). Test files and the shared parser module only; any other file: ask first. Gates:
typecheck, vitest on the touched tests and the full suite (expected reds: NAV2 mock; name any other), `check:addonly`,
`check:docs`. Mark the ticket fixed, log entry in `docs/log-inbox/simulation.md`, Status flip. No visual check needed
(test-only lane): exit with `Outcome: done`.

## REFERENCES

P-2026-12-05-0450, R-SIM-154.
