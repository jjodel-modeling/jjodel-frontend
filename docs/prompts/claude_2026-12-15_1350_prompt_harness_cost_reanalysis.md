# Prompt for Claude Code: where the harness spends tokens, time and Alfonso's attention, after RC-57..RC-61 (Phase 1, read-only)

Prompt-ID: P-2026-12-15-1350
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-15 · lane full (discovery, Phase 1) · report docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md
Lane: full (discovery, Phase 1 read-only; any change is a later lane)
Front: harness
Depends: P-2026-12-13-2230 (report `docs/discovery/discovery_2026-12-13_time_and_token_cost.md`, the baseline to compare with)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-15 13:47 («rieffettua una analisi accurata dell'harness al fine di ridurre token, tempi e miei interventi»)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-costreanalysis`, branch `harness-cost-reanalysis`, cut from `alfonso-frontend-jjtl` at b2e8d01f9; this
prompt is the branch's first commit. Model and tier as pinned (RC-16), heavy (discovery). Before anything else: `pwd`,
branch, `git log -1` and `git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-15-1350 · session <id>]`; the final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 90 minutes. Read-only everywhere except the report,
its index file and the log entry: no edit to scripts, hooks, settings or governance docs. No subagents, no background
tasks, no push, no merge, no vitest run (the load on this Mac is part of what is measured: do not add to it). Measure with
short python3 or node scripts over files; never read a `log.jsonl` or a transcript whole, aggregate it. `lane-run.mjs` is
about 5100 lines: grep, never read it whole. Write the report early and extend it: a ceiling must not lose the numbers.
Handoffs carry `## Read windows` (RC-60).

## COSA

One report that says, with numbers, where the harness spends its three budgets today and which changes would cut each one
most, ranked. The baseline is the report of P-2026-12-13-2230 (window 2026-11-29 to 2026-12-13); the comparison window
starts 2026-12-14 03:00 (RC-57..RC-60 on the trunk; RC-61 from 2026-12-15 11:01). The comparison window is short: say for
every figure how many lanes or merges it rests on, and mark as «not yet measurable» what the sample cannot carry. Do not
restate the old report; recompute its headline figures with the same method so the two are comparable, and say where the
method had to change.

### 1. Tokens

a. Per lane: tokens by kind (input, output, cache read, cache creation) and by run (`start`, `resume`, `fresh`), from the
   `result` events of `log.jsonl` and from `runs.jsonl`. Distribution, not only the median: which tenth of the lanes
   takes what share.
b. Inside a session: how the context grows per call (size at the first call, at the middle, at the last), and what fills
   it. Classify tool results by source: file reads (which files, how often the same file is read again in one lane and
   across the runs of one lane), `lane-run.mjs` itself, test and gate output, git output, injected context at start
   (`injectedBytes`: CLAUDE.md, PROTOCOL, decisions digest, cache). Name the ten largest recurrent contributors.
c. Ceiling continuations before and after RC-60: how many, how many tokens the fresh session spends before its first
   edit, whether `## Read windows` were present and used (ranges read versus whole files).
d. Discovery cache (RC-58): draws so far, verified versus stale findings, and why findings go stale so fast (which files
   change under them). Is the key too coarse (whole-file blob) for files that every lane touches, such as `lane-run.mjs`,
   `decisions.md`?
e. Gates run inside lanes (not merges): how many full vitest runs a lane makes, their output size in the context.
f. The project chats: what can be measured of their cost from this Mac (`chat-polls.tsv`: polls per lane, by chat) and
   what cannot. Say plainly what is outside reach.
g. Fixed cost per lane: the prompt and injected governance text every session pays before doing anything; how much of it
   a lane demonstrably uses (cited rule numbers versus injected ones).

### 2. Time

a. A lane's wall clock split into: session thinking and tools, gates inside the lane, waiting for the chat (exit to next
   resume: `exit.txt` versus the next `runs.jsonl` entry), deferred starts (load above the limit), ceiling handoffs.
b. A direct merge's wall clock split by gate, from the `gate-*.log` mtimes: before-suite, incoming-suite, after-suite,
   rerun, build, typecheck, checks. How often the before-suite or the incoming-suite reran a tree already measured (same
   tree sha measured by an earlier merge or by the lane's own gates) and what a result cache keyed by tree sha would have
   saved. How often the scripts-only scope applied and why not more often.
c. Load: reconstruct the load over time from what is recorded (`result.json` loads since RC-61, deferred starts, the board
   log if it samples it) and relate gate duration and false reds to it. How many lanes and merges ran at once, by hour.
   Is there a concurrency level beyond which total throughput falls?
d. The tree lock (RC-56): time held per merge, time other merges waited or were refused, and every commit that landed on
   the trunk while a lock was held by another Prompt-ID (compare commit times on the first-parent line with lock
   intervals). Name the chats.
e. Blocked merges since 2026-12-14: cause of each, whether RC-59 or RC-61 would now pass it, what remains uncovered.

### 3. Alfonso's interventions

a. Enumerate every point where the harness waited for him or he acted, in both windows, by class: push asked, `resolve`
   by him, ratification of an R- row, visual GO, question parked for him, permission prompt, manual start or paste,
   manual config edit, veto. Sources: `resolved.txt` (the `by` field), `request.md` files, `docs/decisions.md` headers
   («ratified by Alfonso», «his words»), `docs/ratifiche/`, the session checkpoints in `docs/sessioni/`, RC-28 wait
   figures, `chat-polls.tsv`. For each class: count, median wait it caused where measurable, and whether RC-57 removed it.
b. Which of the remaining ones were acceptances without inspection (short confirmation minutes after a long proposal,
   no veto ever exercised on that class) and could become a digest with veto; which are real decisions.
c. What still reaches him because a mechanism failed rather than because a decision is his: a push asked after a manual
   resolve, a blocked merge he resolved himself, a lock collision, a stale handoff.
d. The digests: how many decisions taken unattended since RC-25, how many vetoes. Is the digest read at all (any trace)?

### 4. Levers

A ranked table: lever, which budget it cuts, measured basis (the figure above it rests on), expected saving as a range,
risk (what check it weakens and how that would show), size of the change (files, a lane or less), and whether it needs
Alfonso (RC-57 list) or the chat can decide (RC-25). Include at least, and judge on the numbers rather than assume:
a vitest result cache keyed by tree sha for the before- and incoming-suites; a load limit on merges, not only on starts;
a pre-commit hook on the trunk that refuses a commit while another Prompt-ID holds the lock; a lane-exit notification
replacing chat polling (lever 5 of the old report); closing the light-tier trial that never drew a sample; a concurrency
cap by measured throughput; trimming the injected context; finer cache keys for RC-58; anything else the data shows.
Then the three you would do first and why, and what you would measure in two weeks to know whether they worked.

## DOVE

Write only: `docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md` (mandatory, P4; objective, files and folders
analysed with full paths, method per figure, findings, risks, open questions for Alfonso), its RC-58 index file under
`docs/discovery/index/`, the log entry in `docs/log-inbox/harness.md`, the Status flip in this prompt. Read: `~/.jjodel-lanes/`
(lane folders, `board/`, `locks/`), the Claude Code transcripts under `~/.claude/projects/` for the lanes' sessions, the
repository history, `frontend/scripts/lane-run.mjs` and `frontend/scripts/hooks/`, `.claude/`, `docs/`. Never copy Alfonso's
words from `request.md` into the report beyond a short quoted phrase (the repo is public); no personal data.

## COME

Scripts under `/tmp/p1350/` (not in the repo); list in the report the commands that produced each table so the measure
can be repeated in two weeks. Every figure carries its sample size and its class: measured, read, inferred. Where two
sources disagree, say so. One docs commit at the end: report, index, log entry, Status flip (RC-17). No visual check.

## HARD STOP

After the report is committed: this is Phase 1. No implementation. Stop earlier only if a source named above is missing
or unreadable in a way that changes what can be concluded; then say what and continue with the rest.

## RIFERIMENTI

RC-25, RC-26, RC-28, RC-32, RC-49, RC-56, RC-57, RC-58, RC-59, RC-60, RC-61; `docs/harness/gates.md`; P4, P16 in
`docs/PROTOCOL.md`; `docs/discovery/discovery_2026-12-13_time_and_token_cost.md`. Preliminary readings by the chat on
2026-12-15, to verify and not to trust: direct merges blocked 84 of 117 before, 2 of 7 after; median tokens per work lane
8.3M in both windows; median lane duration 20 then 29 minutes; median direct-merge gates 10 then 24 minutes; ceiling
continuations about 0.6 then 0.2 per lane, one of three with an `after-exit` trace; `tier-trial.json` never written.
