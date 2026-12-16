# Prompt for Claude Code: discovery cache keyed by blob sha (Phase 1)

Prompt-ID: P-2026-12-13-1856
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-13 · lane full · Phase 1 report 6ccc0a5bf · Phase 2 81c899b15 · log entry in docs/log-inbox/harness.md
Lane: full (discovery, Phase 1 read-only; changes the report format P4 and lane-run start)
Front: harness
Depends: none (Phase 2 will depend on P-2026-12-13-1855, which touches lane-run.mjs)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-13 18:24 and 18:50 (cache of discovery findings, invalidated by any change to the file; proceed in /lane auto)

Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-disccache`, branch `harness-discovery-cache`, cut from `alfonso-frontend-jjtl` at the commit
that adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline
Every reply opens with `[P-2026-12-13-1856 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. Read-only except the report and its
commit. `frontend/scripts/lane-run.mjs` is about 4200 lines: grep, never read it whole. No subagents, no background
tasks.

## COSA
Every lane redoes Phase 1 from scratch, and the costliest executor sessions combine discovery and fix
(`docs/discovery/discovery_2026-10-15_lean_context_model_routing.md`). HARNESS-DOCS §4.2 forbids trusting a report:
it is hypotheses, and whoever uses it rereads the files. The design to falsify: a finding carries the git blob sha of
the file it rests on and of the files it declares as dependencies; an index (`docs/discovery/index.jsonl`, one line
per finding: files with blob shas, hypothesis, outcome, source report) is read by `lane-run start`, which compares the
shas with the worktree's; equal shas make the finding verified context for the new lane, a changed sha makes it
stale; when the index covers the whole DOVE with equal shas the lane may skip Phase 1. A finding without declared
dependencies is recorded but never reused.

Answer, with evidence, in `docs/discovery/discovery_2026-12-13_discovery_cache.md` (P4):
1. How often lanes re-explore the same files: over the reports of the last 60 days, the files read by more than one
   discovery, and how many of those were unchanged (same blob) between the two.
2. The cost it would save: tokens of the Phase 1 parts of those lanes, from `~/.jjodel-lanes/*/runs.jsonl` and the
   logs, as a measured range.
3. The undeclared-dependency risk: on three report pairs over the same files, would the first report's findings have
   been wrong for the second, and would declared dependencies have caught it.
4. What the AM-5 injection (`## Decisions in scope`, `## Log entries in scope`) already gives, and what the cache adds.
5. The design: index format, where findings are extracted (by the executor at report time, or parsed from P4
   reports), how `lane-run start` injects them, the sampling check that redoes a covered discovery from scratch and
   compares, and the P4 and P16 amendments. Name the files Phase 2 would touch.

Close with «Decisions taken (unattended)» and «Decisions awaiting Alfonso» (RC-26 as amended by RC-57 only).

## HARD STOP
After the report is committed. Phase 2 is a separate prompt.

## RIFERIMENTI
HARNESS-DOCS §4.2, P4, P16, RC-49, AM-5, RC-57.
