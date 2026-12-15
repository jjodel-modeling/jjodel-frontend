# Prompt for Claude Code: make the before-suite cache hit (after-suite records, fenced paths)

Prompt-ID: P-2026-12-15-1615
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-15 · lane fast · 6942e31ae · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md
Lane: fast (one script and its tests, a few doc lines; the design is given)
Front: harness
Depends: P-2026-12-15-1530 (RC-63, before-suite cache, merged)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-15 13:47 (the reanalysis to cut tokens, time and his interventions; decided by the chat under RC-25, his veto in the digest)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-cachehits`, branch `harness-suite-cache-hits`, cut from `alfonso-frontend-jjtl` after the merge of
`harness-suite-cache`; this prompt is the branch's first commit. Model and tier as pinned (RC-16). Before anything else:
`pwd`, branch, `git log -1` (this prompt's commit) and a clean `git status`. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-15-1615 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. `frontend/scripts/lane-run.mjs`: grep,
never read it whole (the RC-63 code: the key, the record, the draw). No subagents, no background tasks, no push, no merge.
No full vitest run in this lane: scripts tests only (the change is inside `frontend/scripts/`). Stub the load in every
lab. Commit as soon as the gates are green. Handoffs carry `## Read windows`.

## Evidence

RC-63 keys `docs/log-inbox/` because `laneTracking.test.ts:574` reads every live inbox. Every merge closure (`lane-run go`)
appends an inbox entry and flips a prompt's Status, and every lane brings its own entry: so the receiving tip of the next
merge almost always has a new key and the cache will rarely hit (the report's 84 of 121 assumed the inbox outside the
key). The tree the next before-suite runs is, in the common case, the tree the previous merge's after-suite just ran,
plus that closure commit.

## COSA

1. **After-suite records.** A direct merge's after-suite that is complete and was not run under load (the RC-63 rule)
   writes a cache record under the key of the merge commit, exactly as a before-suite miss does, whatever the gate's
   outcome (the record holds reds and counts; it is a measurement, not a verdict). The rerun's corrections (RC-57, RC-61)
   are folded into the record only for files the rerun ran green alone at a load at or below the limit.
2. **Fenced paths.** The key is split in two: the base key (everything RC-63 keys except the fenced paths) and, per
   fenced path, its own hash and the list of test files that read it. Start with one fence: `docs/log-inbox/` →
   the test files that read it (find them from the RC-63 list in `docs/harness/gates.md`; today `laneTracking.test.ts`).
   On a lookup whose base key matches a record but a fenced hash differs, it is a **partial hit**: the worker runs live
   only the test files of the fences that differ, replaces their entries in the copied record, and marks
   `before: { cache: 'partial', key, fenced: [...], ran: [...] }`. If those files are more than 10 or the fenced set
   cannot be told, it is a miss. A fence is declared in one table in the code with the evidence line for each entry;
   a test added later that reads a fenced path without being listed is the risk: add a scripts test that greps the test
   tree for readers of each fenced path and fails when one is not in the table.
3. **The 1-in-4 live check (RC-63) applies to full and partial hits alike**, unchanged.
4. **Decision row.** Next free RC number in `docs/decisions.md`, in the shape RC-63 used for a provisional unattended
   row (copy it exactly): points 1 to 3, amending RC-63.
5. **Docs.** The RC-63 section of `docs/harness/gates.md`, P16 in `docs/PROTOCOL.md` where RC-63 is described. English.

## DOVE

`frontend/scripts/lane-run.mjs`; `frontend/scripts/hooks/__tests__/laneRunSuiteCache.test.ts` or a new file beside it;
`docs/decisions.md`, `docs/PROTOCOL.md`, `docs/harness/gates.md`; the log entry in `docs/log-inbox/harness.md`. Nothing
under `frontend/src/`, nothing in `.claude/`, no `CLAUDE.md`. Not the load limit, the suite slot or the handoff code.

## COME

Tests first: an after-suite writes a record that the next merge's before-suite hits; an after-suite under load writes
none; a tip that differs only in `docs/log-inbox/` is a partial hit that runs only the fenced test files and merges
their results; a red in a fenced test file on the live run shows as red in `vitest-before.json`; a change outside the
fence is a miss; the reader-table test fails when a new reader is not listed. Break each rule once and see the matching
test fail; record the mutants killed. Gates: `typecheck:scripts`, `check:scripts`, scripts tests, `check:docs`. One commit
for code and tests, one for docs (RC-13), Status flip and log entry in the docs commit (RC-17). No visual check.

## HARD STOP

A fenced test's result depends on other test files' state (shared fixtures, order); the after-suite's tree key cannot be
computed from the merge commit alone; a change needed outside DOVE.

## RIFERIMENTI

RC-13, RC-17, RC-25, RC-57, RC-59, RC-61, RC-63; `docs/harness/gates.md` section «Before-suite cache (RC-63)».
