# Prompt for Claude Code: connectors off in the compact profile, a narrower findings injection, three small fixes

Prompt-ID: P-2026-12-16-0100
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-16 · lane harness-connectors-scope · 4b375b8ae · verifica visiva non applicabile (harness only, no visual surface)
Lane: fast (one script and its tests, a few doc lines; the design is given)
Front: harness
Depends: P-2026-12-15-2345 (report `docs/discovery/discovery_2026-12-15_fixed_prefix.md` §0, §2, §5, §7, §9 Q4 and Q5; read it with `git show harness-fixed-prefix:<path>` if it is not on your tree), P-2026-12-15-1645 (RC-65, compact profile, of chat C-2026-12-15-1640), P-2026-12-15-1630 (RC-67, merged)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-15 14:22 («si»: unrelated plugins off in lane sessions) and 22:04 («decidi tu», on trimming the fixed prefix); shape decided by the chat under RC-25, his veto in the digest
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-connectors`, branch `harness-connectors-scope`, cut from `alfonso-frontend-jjtl`; this prompt is the
branch's first commit. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` (this prompt's
commit) and a clean `git status`. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-16-0100 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. `frontend/scripts/lane-run.mjs`: grep,
never read it whole (`claudeFlags` and the RC-65 profile around «compact»; the RC-58 injection: «findings», `cache:`;
`tierRule`; `go`'s refusal «no closure over it»). No subagents, no background tasks, no push, no merge. No full vitest run:
scripts tests only. Do not create or edit `~/.jjodel-lanes/compact.json` (the chat sets the key after the merge). Commit
as soon as the gates are green. Handoffs carry `## Read windows`.

## Evidence

Fixed-prefix report: the claude.ai connectors arrive after a session's first tool call as a 6.2k-token block that every
later call re-sends, in 71% of lane starts; 0 MCP tool calls in 30 days (0 of 30 759 tool uses); the settings key
`disableClaudeAiConnectors: true` removes the block on a throwaway run (6 414 → 175 tokens). The RC-58 injection put 29
unrelated findings, 15.8k tokens, into one start (the injection is 60% of start prompts). `tierRule` routed a read-only
lane heavy with the reason «DOVE writes CLAUDE.md» although its DOVE said «No edit to `CLAUDE.md`». A direct merge that
was blocked and then resolved cannot be closed: `go` answers «no closure over it», so its prompt stays `da eseguire`
(P-2026-12-14-1403, P-2026-12-15-1053, P-2026-12-16-0036).

## COSA

1. **`disableConnectors` in the compact profile.** RC-65 (1) gains a third key: `disableConnectors` (boolean). When true,
   the `--settings` JSON that `lane-run` already builds for the profile also carries `"disableClaudeAiConnectors": true`
   (with `disableSynced` empty or absent the JSON carries only that key). Validation, stickiness per lane (RC-65 (2)),
   «off always wins» (RC-65 (3)) and the `compact` object recorded in `runs.jsonl` are extended, not changed: a file
   without the key behaves exactly as today, and a lane started before keeps its recorded profile. Any other key is
   still invalid.
2. **A narrower findings injection (RC-58).** A finding is injected only when one of its `rests_on` or `depends_on` paths
   is named in the prompt's DOVE or RIFERIMENTI sections, as a path or as a directory that contains it; a bare prefix
   such as `frontend/src/` or `docs/` named in a prohibition or as a whole tree does not select. Cap the injected block
   at 4 000 bytes (most recent reports first) and print what was left out as one line. `runs.jsonl` records the count and
   bytes injected and the count withheld. The sampled check (1 in 4), the verified/stale rule and the «never skip Phase
   1» rule are unchanged.
3. **`tierRule` reads writes, not mentions.** A path that the DOVE names only inside a prohibition («No edit to», «not»,
   «nothing in», «never») does not count as a write. Keep the rule conservative: when the sentence cannot be told, it
   counts as a write (heavy), as today. Tests with the DOVE text of P-2026-12-15-2345 Phase 1 (read-only: not «writes
   CLAUDE.md») and of its Phase 2 GO (writes it).
4. **A resolved merge can be closed.** `lane-run go` on a direct merge that exited blocked and holds `resolved.txt`
   makes the closure commit (Status flip to executed with «resolved» and the resolver's line, log entry) and pushes as
   RC-62 allows; without `resolved.txt` it refuses as today.
5. **Decision row.** Next free RC number in `docs/decisions.md`, in the shape RC-65 used for a provisional unattended
   row (copy it exactly: nothing but the date, `provisional`, `unattended` and the three keyed fields inside the
   parenthesis; who decided goes after it; run the register tests on the live file before committing): points 1 to 4;
   amends RC-65 (1), RC-58 (injection), RC-32 (tier rule), RC-62 (closure after a resolve).
6. **Docs.** `docs/harness/gates.md` where RC-65, RC-58 and the closure are described, P16 in `docs/PROTOCOL.md`, the
   `lane-run.mjs` header. English.

## DOVE

`frontend/scripts/lane-run.mjs`; tests under `frontend/scripts/hooks/__tests__/` (extend `laneRunRouting.test.ts` for
points 1 and 3, the discovery-cache tests for point 2, the direct-merge tests for point 4; new files are fine);
`docs/decisions.md`, `docs/PROTOCOL.md`, `docs/harness/gates.md`; the log entry in `docs/log-inbox/harness.md`. Nothing
under `frontend/src/`, nothing in `.claude/`, no `CLAUDE.md`, nothing under `~/.jjodel-lanes/`.

## COME

Tests first for each point; break each rule once and see the matching test fail; record the mutants killed. For point 1
verify once on a throwaway `claude -p` in a temporary directory, with the flags `lane-run` would pass, that the second
call's context no longer jumps by about 6k (report §2.2 method), and record the two numbers. Gates: `typecheck:scripts`,
`check:scripts`, scripts tests, `check:docs`. One commit for code and tests, one for docs (RC-13), Status flip and log
entry in the docs commit (RC-17). No visual check.

## HARD STOP

The profile's stickiness or «off always wins» cannot hold with the new key; the injection rule would withhold a finding
the lane demonstrably needs (show the case and recommend); a change needed outside DOVE.

## RIFERIMENTI

RC-13, RC-17, RC-25, RC-32, RC-57, RC-58, RC-62, RC-65, RC-67; `frontend/scripts/lane-run.mjs`,
`frontend/scripts/hooks/__tests__/laneRunRouting.test.ts`, `docs/harness/gates.md`,
`docs/discovery/discovery_2026-12-15_fixed_prefix.md`.
