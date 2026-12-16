# Prompt for Claude Code: a result cache for the before-suite of direct merges (lever 1)

Prompt-ID: P-2026-12-15-1530
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-15 · lane full · 471c3fdca · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md
Lane: full (harness script, tests and governance docs; short discovery inside the lane)
Front: harness
Depends: P-2026-12-15-1350 (report `docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md` §2b, lever 1, risks §5), P-2026-12-15-1430 (RC-62, merged)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-15 13:47 (the reanalysis he asked for, to cut tokens, time and his interventions; lever 1 is decided by the chat under RC-25, his veto in the digest)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-suitecache`, branch `harness-suite-cache`, cut from `alfonso-frontend-jjtl` after the merge of
`harness-trunk-lock` (P-2026-12-15-1507); this prompt is the branch's first commit. Model and tier as pinned (RC-16).
Before anything else: `pwd`, branch, `git log -1` (this prompt's commit) and a clean `git status`. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-15-1530 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 90 minutes. `frontend/scripts/lane-run.mjs` is about
5500 lines: grep, never read it whole (the direct worker's gates: `suite('before')`, `suite('after')`, `redFiles`,
`rerunCandidates`). No subagents, no background tasks, no push, no merge. Never run the full vitest suite more than once;
tests run on temporary repos with stubbed vitest output. Commit as soon as the gates are green. Handoffs carry
`## Read windows` (RC-60).

## Evidence

Report §2b: the before-suite of a direct merge runs the receiving tip, median 3.4 min in the base window and 8.9 min in
the new one. A cache keyed by the whole tree never hits (every merge is preceded by its own prompt commit). Keyed by the
`frontend/` tree alone it hits 99 of 121 but is unsafe: scripts tests read live governance files
(`frontend/scripts/gates/__tests__/decisionsQuery.test.ts:279` resolves `docs/decisions.md`), which is how merge
P-2026-12-15-1053 went red. Keyed by `frontend/` plus `docs/` minus prompts, log inbox, log and checkpoints it would
have skipped 84 of 121 before-suites (403 min) and 5 of 7 (59 of 72 min). That key is a hypothesis, not a fact (§5).

## COSA

1. **Verify the key first (inside the lane, read-only).** Find every test under `frontend/` that reads a path outside
   `frontend/` (grep for `resolve(`/`join(` climbing out, `docs/`, `.claude/`, `CLAUDE.md`, `AGENTS.md`, `process.cwd()`
   parents, git calls on the live repo, environment variables, the clock). List them in the lane's notes and in
   `gates.md`. The key must cover every file such a test reads; if a test reads something that cannot be keyed (time,
   network, the live `.git`), say which and exclude the cache for the scope that contains it, or stop (hard stop).
2. **The cache.** In the direct worker, before running the before-suite: compute the key = git tree sha of `frontend/`
   at the receiving tip + the tree shas (or a hash over blob shas) of every other path found in point 1 (expected:
   `docs/` without `docs/prompts/`, `docs/log-inbox/`, `docs/claude-code-log.md`, its archive, `docs/sessioni/`, plus
   `.claude/`, `CLAUDE.md`, `AGENTS.md`, `package-lock.json` at root if any) + the scope (`full` or `scripts`) + the
   engine line (node version, vitest version) + the vitest config blob. Computed from git objects only, on the commit,
   never from the working tree. A hit under `~/.jjodel-lanes/board/suite-cache/<key>.json` whose record is complete
   (every file present, the run was not interrupted) replaces the before-suite: the worker copies it as
   `vitest-before.json`, marks `result.json` `before: { cache: 'hit', key, from: <Prompt-ID>, at }` and goes on. A miss
   runs the suite as today and writes the record, with the load at start and end (the RC-61 fields).
3. **Never cache a run made under load.** A before-suite whose load at start or end was above `MAX_LOAD` is not written
   to the cache (its reds may be load artefacts and would be inherited by every later merge as «already red»). Say so in
   `result.json` (`cache: 'not-written: load'`).
4. **Live check, 1 in 4.** On a hit, one draw in four (same deterministic draw style as RC-58: find it and reuse it)
   runs the before-suite live anyway, compares its red-file set and per-file test counts with the cached record, and
   appends the outcome to `~/.jjodel-lanes/board/suite-cache/checks.jsonl`. A difference with the live run at load at or
   below `MAX_LOAD` deletes the record, uses the live result, and prints one warning line; a difference under load is
   recorded as `inconclusive` and the live result is used. After 20 agreeing checks the rate falls to 1 in 10; it never
   reaches zero.
5. **The incoming suite and the after-suite are untouched.** Same gates, same RC-59 comparison, same RC-61 rerun.
6. **Housekeeping.** Records older than 14 days are removed at write time. `lane-run status --all` is unchanged.
   A flag `merge --no-suite-cache` forces a live before-suite.
7. **Decision row.** Next free RC number in `docs/decisions.md`, header `(2026-12-15, provisional, unattended, decided
   by the chat C-2026-12-13-1850 under RC-25 on lever 1 of the report of P-2026-12-15-1350, implemented by
   P-2026-12-15-1530, evidence: measured, verified: none, reversible: trunk)`: check first how the register parser wants
   `provisional, unattended` rows written (find a recent one and copy its shape exactly); points 1 to 6; amends RC-59.
8. **Docs.** `docs/harness/gates.md` (the key, what is excluded and why, the live check), P16 in `docs/PROTOCOL.md`, the
   `lane-run.mjs` header for `merge`. English.

## DOVE

`frontend/scripts/lane-run.mjs`; tests under `frontend/scripts/hooks/__tests__/` (a new file `laneRunSuiteCache.test.ts`
is fine; check the name is free); `docs/decisions.md`, `docs/PROTOCOL.md`, `docs/harness/gates.md`; the log entry in
`docs/log-inbox/harness.md`. Nothing under `frontend/src/`, no test outside `frontend/scripts/hooks/__tests__/`, nothing
in `.claude/`, no `CLAUDE.md`. Not the load limit, the suite semaphore, the rerun wait or the handoff code: the next
lane owns them.

## COME

Tests first on temporary repos: a second merge on the same key hits and skips the suite; a docs-only prompt commit keeps
the key; a change under `frontend/`, in `docs/decisions.md`, in the vitest config, in the scope or in the engine changes
it; an incomplete record is a miss; a run under load is not written; the 1-in-4 draw runs live, agreement is recorded,
a difference at low load deletes the record, a difference under load is inconclusive; `--no-suite-cache` forces a live
run; old records are pruned; `result.json` carries the `before` block. Break each rule once and see the matching test
fail; record the mutants killed. Stub the load with `LANE_RUN_LOADAVG` in every lab (a lab that reads the real load hung
a test in P-2026-12-15-0935). Then gates (`typecheck`, `typecheck:scripts`, scripts tests, one full vitest run,
`check:docs`), one commit for code and tests, one for docs (RC-13), Status flip and log entry in the docs commit (RC-17).
No visual check.

## HARD STOP

A test reads something that cannot be keyed and cannot be fenced by scope; a change needed in a hook, in
`.claude/settings.json` or in `CLAUDE.md`; any doubt that a cached record could hide a red the live run would show.

## RIFERIMENTI

RC-13, RC-17, RC-25, RC-56, RC-57, RC-58 (the draw), RC-59, RC-61, RC-62; report of P-2026-12-15-1350 §2b, §2e, §4, §5.
