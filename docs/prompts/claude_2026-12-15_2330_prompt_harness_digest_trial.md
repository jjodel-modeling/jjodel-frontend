# Prompt for Claude Code: digest with veto for short ratifications, a two-week trial; first-call context after the compact profile (lever 7, a measure for lever 6)

Prompt-ID: P-2026-12-15-2330
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-15 · lane full · 30fb81491 · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md
Lane: full (governance docs, the register parser if a header word is needed, one measurement)
Front: harness
Depends: P-2026-12-15-1350 (report `docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md` §1g, §3a, §3b, §3d, levers 6 and 7), P-2026-12-15-1645 (RC-65, compact profile, of chat C-2026-12-15-1640)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-15 14:22 («si» to the four recommendations of the report: a digest with veto for short ratifications, two-week trial)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-digesttrial`, branch `harness-digest-trial`, cut from `alfonso-frontend-jjtl`; this prompt is the
branch's first commit. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` (this prompt's
commit) and a clean `git status`. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-15-2330 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 90 minutes. No subagents, no background tasks, no
push, no merge. No full vitest run: scripts tests only. `frontend/scripts/lane-run.mjs` is NOT in this lane's perimeter
(other lanes are changing it): do not edit it. Read-only on `~/.jjodel-lanes/` and `~/.claude/`. Commit as soon as the
gates are green. Handoffs carry `## Read windows`.

## Evidence

Report §3b: of 113 rows by Alfonso in 15 days, 87 carry a short yes-like quote and 81 of 99 timestamped ratifications
fall in same-minute batches; no veto in either window. §1g: every lane session loaded 63 skills and 17 plugins, none of
the user's used; first-call context median 50.3k. Since 2026-12-15 22:30 `~/.jjodel-lanes/compact.json` (RC-65) turns
ten unrelated plugins off for lanes started after it.

## COSA

1. **Measure the compact profile (read-only).** For every lane started after 2026-12-15 22:30 whose last `runs.jsonl`
   line records a `compact` profile, and for the ten lanes before it: skills, plugins and MCP servers in `system/init`,
   and the first-call context (input + cache read + cache creation of the first assistant call of each run). One table,
   medians before and after, the difference per call, sample sizes. If fewer than three lanes ran with the profile, say
   «not yet measurable» and give the method. The table goes into the doc of point 3 under «Measures» and into the log entry.
2. **The trial rule.** For two weeks from the merge of this lane: a row that (a) a lane or the chat wrote as provisional,
   (b) is covered by a gate that passed (tests, a mutation bench, a visual check by the chat) named in the row or in its
   log entry, and (c) is not on the list that stays Alfonso's (RC-57: push to main or release, cost and models beyond
   budget, `auto/` branches, untracked deletions; what the MODELS demo shows; amending a row he decided in his own words
   beyond a short yes) is no longer brought to him one by one. It stays `provisional, unattended` and enters the next
   **digest**: one message from the chat, at most once a day and at each checkpoint, listing the rows by consequence
   (the three most consequential first, one line each, evidence class, what a veto would undo). Silence for 48 hours
   ratifies: the chat then rewrites the header as ratified by digest, with the digest's date. A veto reverts the row and
   opens a ticket. A row of list (c) never enters a digest.
3. **Where it is written.** The ratification clause of `docs/PROTOCOL.md` (find the RC-25, RC-26 text), and a short doc
   under `docs/harness/` (find the existing one that describes the digest; a new `ratification-digest.md` only if none
   fits) with: the rule, the header shape for «ratified by digest» that the register parser accepts, how the trial is
   measured (rows ratified by digest, vetoes, rows still asked one by one and why), the end date, the measures of point 1.
4. **The parser.** Check `frontend/scripts/gates/docs-digest.ts` and its tests: if «ratified by digest <date>» does not
   parse as a header annotation today, add the smallest change that makes it parse, with tests; a malformed header must
   still be refused. If the digest generator under `docs/digest/` (find its script) can list «awaiting digest
   ratification» with a small change, add it; otherwise write a ticket in the log entry.
5. **Decision row.** Next free RC number in `docs/decisions.md`, header `(2026-12-15, decided by Alfonso in chat
   C-2026-12-13-1850, «si» 14:22 on the recommendations of the report of P-2026-12-15-1350, implemented by
   P-2026-12-15-2330, evidence: measured, verified: none, reversible: trunk)`: the rule of point 2, its end date; it
   amends RC-25, RC-26 and RC-57 for the trial's duration. Commas inside one parenthesis, no semicolons.

## DOVE

`docs/PROTOCOL.md`, `docs/decisions.md`, one doc under `docs/harness/`; `frontend/scripts/gates/docs-digest.ts`, the
digest generator script and their tests under `frontend/scripts/gates/__tests__/` only if point 4 needs them; the log
entry in `docs/log-inbox/harness.md`. Not `frontend/scripts/lane-run.mjs`, nothing under `frontend/src/`, nothing in
`.claude/`, no `CLAUDE.md`, nothing under `~/.jjodel-lanes/` or `~/.claude/`.

## COME

Point 1 first (numbers), then the texts, then the parser if needed (tests first; break each new rule once and record the
mutants killed). Gates: `typecheck:scripts`, `check:scripts`, scripts tests, `check:docs`, `check:agents`. One commit for
code and tests if any, one for docs (RC-13), Status flip and log entry in the docs commit (RC-17). No visual check.

## HARD STOP

The ratification text would change the meaning of a row Alfonso decided in his own words; the parser change would alter
how any existing row is read (run the register tests on the live `docs/decisions.md` before and after: the row count and
every parsed header must be identical); a change needed outside DOVE.

## RIFERIMENTI

RC-13, RC-17, RC-25, RC-26, RC-27, RC-28, RC-57, RC-65; report of P-2026-12-15-1350 §1g, §3, §4, §7.
