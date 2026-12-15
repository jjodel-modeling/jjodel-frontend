# Prompt for Claude Code: optional compact profile for lane sessions (Codex patch, sticky per lane)

Prompt-ID: P-2026-12-15-1645
Chat: C-2026-12-15-1640
Status: eseguito 2026-12-15 · lane fast · 6cdeb8e01 · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md
Lane: fast (one script and its tests, a few doc lines; the design is given)
Front: harness
Depends: none
Request: Alfonso, chat C-2026-12-15-1640, 2026-12-15 16:40 (integrate the Codex optimisation in a dedicated lane, reversible)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-compactprofile`, branch `harness-compact-profile`, cut from `alfonso-frontend-jjtl` at
`d5af37393`; this prompt is the branch's first commit. Model and tier as pinned (RC-16). Before anything else:
`pwd`, branch, `git log -1` (this prompt's commit) and a clean `git status`. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-15-1645 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. `frontend/scripts/lane-run.mjs`: grep,
never read it whole. No subagents, no background tasks, no push, no merge. Scripts tests only. Commit as soon as the
gates are green. Handoffs carry `## Read windows`.

## Context (do not redo the analysis)

The kit is in `~/.jjodel-lanes/pending/compact-profile/kit/`. The patch `jjodel-compact.patch` (sha256 `fb18ddd1b7a6…`) was
written on `63eea78f4` and applied cleanly on `d5af37393`. It is input to review, not an authority: this prompt wins.
It reads `<lanes root>/compact.json` (`disableSynced`: synced plugin names, `lane` refused; `batchReads`: boolean) and adds
`--settings {"enabledPlugins":…}` and one `--append-system-prompt` sentence to the four Claude launches. No file, or
`LANE_RUN_COMPACT=0`: the arguments are the original ones.

Measured by the chat on 2026-12-15 with Claude Code 2.1.326 in `bypassPermissions`, one session each way: skills 63 to 40, MCP
servers 5 to 0, first context 45 113 to 41 959 tokens (both options on). The project hooks still fire: `bash-guard` denied a
`git push --dry-run` in both (RC-19). One session per arm: a check, not a rate.

The gap: the patch re-reads the file at every invocation. A lane started without the profile and then resumed, or continued
by `after-exit` (RC-60), would change plugins and system prompt halfway: the resumed session loses its prompt cache, and
the lane belongs to no arm of the comparison.

## COSA

1. Apply the patch: `git apply --check`, then `git apply`. P-2026-12-15-1615 (branch `harness-suite-cache-hits`) died on a
   network loss with uncommitted work in `~/jjodel-w-cachehits`: leave that tree alone, and stay out of the RC-63 cache
   code (`SUITE_CACHE_*`, `suiteCacheKey`, `beforeSuite`, `directRun`), where it will land later.
2. **The profile is sticky per lane.** `start` (merge sessions included) reads `compact.json`. `resume`, `go`,
   `resume --fresh`, `after-exit` and the fresh Phase 2 inherit the `compact` of the lane's last `runs.jsonl` line: none
   there means none now. So creating or editing the file never changes a lane already started.
3. **Off always wins.** At any launch, a missing, unreadable or invalid file, or `LANE_RUN_COMPACT=0`, gives the original
   arguments; by point 2 that lane then stays off.
4. Resolve the profile once per invocation, before the first `appendRun`: `freshResume` appends its line before `launch`,
   the other paths after. The arguments passed and the `compact` recorded must be the same object.
5. Usage header of `lane-run.mjs`: a short paragraph for the file, the two keys, stickiness and the switch.
6. `docs/decisions.md`: row **RC-65** (RC-64 is reserved for P-2026-12-15-1615), provisional unattended in the shape of RC-63: points 1 to 3, the
   measurement above, «off by default, one machine, not versioned». It amends nothing.
   `docs/harness/gates.md`: a short section after the before-suite cache, and `compact` among the `runs.jsonl` fields.

## DOVE

`frontend/scripts/lane-run.mjs`; `frontend/scripts/hooks/__tests__/laneRunRouting.test.ts`; `docs/decisions.md`;
`docs/harness/gates.md`; the log entry in `docs/log-inbox/harness.md`; this prompt's Status. Nothing in `.claude/`, no
`CLAUDE.md`, no `docs/PROTOCOL.md`, nothing under `frontend/src/`. Do not create `~/.jjodel-lanes/compact.json` and do not
commit the kit: activation is the chat's step after the merge.

## COME

Tests first, beside the patch's three: no file, arguments identical to today's for start and resume; started without a
profile then resumed with the file present, no flags and no `compact`; started with profile A then resumed with B in the
file, A; file removed or `LANE_RUN_COMPACT=0` before a resume, no flags, and still none once the file is back; `resume
--fresh` passes and records the same profile; the fresh Phase 2 inherits it. Break each rule once, see the matching test
fail, record the mutants killed. Gates: `typecheck:scripts`, `check:scripts`, scripts tests, `check:docs` (Check B is
inherited red). One commit for code and tests, one for docs (RC-13), Status flip and log entry in the docs commit (RC-17).
No visual check.

## HARD STOP

A launch path that passes Claude arguments outside the four the patch covers; a change needed outside DOVE; a test that
passes only by weakening an existing one.

## RIFERIMENTI

RC-13, RC-16, RC-17, RC-19, RC-22, RC-57, RC-59, RC-60, RC-62, RC-63; `docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md`
§1g and lever 6.
