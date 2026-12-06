# Run, Debug, Verify, lane L-A: property core, per-property verdicts, local nuXmv bridge

Prompt-ID: P-2026-12-06-2350
Chat: C-2026-12-05-2352
Front: simulator
Lane: full (Phase 2, lane L-A of `docs/discovery/discovery_2026-12-06_run_debug_verify.md` §5; no new discovery)
Status: eseguito 2026-12-07 · lane simulation · 2e460e0cf
Depends: P-2026-12-06-2337
Request: Alfonso, chat C-2026-12-05-2352, 2026-12-06 23:30 (kept locally in request.md)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-rdvcore`, branch `rdv-core-bridge`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-06-2350 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. Commit as soon as the gates are green. No push, no merge. Time limit 90 minutes.
Parallel lanes own `SimulationPanel.tsx`, `SimInspector.tsx`, the panel scss (P-2026-12-06-2336) and `TextualTab.tsx`,
`projects.ts`, `MyRcDock.tsx` (P-2026-12-06-2335): do not touch them.

## WHAT

Lane L-A of the report §5, exactly its file list (accepted here in advance, Rule 19): `opsemProps.ts` (new),
`olVerify.ts` (new), `watchCodec.ts` (kinds `ltl`, `ctl`, additive), `tools/nuxmv-bridge/bridge.mjs` and its test (new,
fake binary), the `nuxmv:bridge` script in `frontend/package.json` only, and the three test files.

Answers to the report §7, adopted as recommended (RC-21/RC-25, unattended): 1. property syntax as listed (`at("<id>")`,
G/F/X/U, AG..EX, `implies`, no `->`); 2. storage in `runWatches` with two new kinds; 3. a local Node helper with no
dependency, bound to 127.0.0.1, Export and paste stay as fallback; 4. no server-side nuXmv in Phase 2 (the licence
question is parked for Alfonso); 5-7 belong to L-B; 8. one provisional R-SIM row for this lane, written in the closure
commit.

Fix the defect of report §0 point 3 inside `olVerify.ts`: verdicts are read per property in file order after
`!halted` and the W6 obligations, never "first false verdict". Do not change `parseCounterexample`'s existing callers.

Bridge requirements: listens on 127.0.0.1 only, one fixed default port (pick one outside 30xx and 4700, grep the repo
first), accepts only a `.smv` body up to a size limit, writes into its own temp directory, runs nuXmv with its own
command file and a timeout, returns stdout/stderr and the exit code, `/health` answers with the nuXmv version or
"not found". No shell interpolation of request content.

## HOW

Tests first, red before the code (checked). Recorded nuXmv outputs as fixtures for `olVerify.test.ts`; one live run
against `~/.local/bin/nuXmv` for gcd and gcd2 (`F (pc = done & a = b)` true with initials, false without; a reach query
`b = 0` inside the loop) reported in the log entry. Gates: typecheck, build, vitest (expected reds: NAV2 mock, the
dcnToEsm timeout under full-suite load; name any other), `check:codegen-lazy`, `check:addonly`. Log entry in
`docs/log-inbox/simulation.md`, R-SIM row, Status flip. No visual check (no UI): exit with `Outcome: done`.

## REFERENCES

`docs/discovery/discovery_2026-12-06_run_debug_verify.md`, R-SIM-137, R-SIM-152..154, CLAUDE.md §12.6.
