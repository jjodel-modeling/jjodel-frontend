# Prompt for Claude Code: trim the fixed prefix of lane sessions, `CLAUDE.md` and the connectors (Phase 1, read-only)

Prompt-ID: P-2026-12-15-2345
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-15 · lane full (discovery, Phase 1) · report docs/discovery/discovery_2026-12-15_fixed_prefix.md · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md
Lane: full (discovery, Phase 1 read-only; Phase 2 after the chat's GO, in a fresh session per RC-60)
Front: harness
Depends: P-2026-12-15-1350 (report `docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md` §1b, §1g, lever 6), P-2026-12-15-1645 (RC-65, compact profile), P-2026-12-15-2330 (its measure of the profile in `docs/harness/ratification-digest.md` or its log entry: 1.8k tokens per call, 9 claude.ai connector servers still loaded)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-15 22:04 («decidi tu?» on the proposal to trim `CLAUDE.md` that the chat owed him; decided by the chat: a two-phase lane, his veto in the digest)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-fixedprefix`, branch `harness-fixed-prefix`, cut from `alfonso-frontend-jjtl`; this prompt is the
branch's first commit. Model and tier as pinned (RC-16), heavy (discovery). Before anything else: `pwd`, branch,
`git log -1` (this prompt's commit) and a clean `git status`. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-15-2345 · session <id>]`; the final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 90 minutes. Phase 1 is read-only everywhere except
the report, its RC-58 index file and the log entry. No subagents, no background tasks, no push, no merge, no vitest run.
Never read a `log.jsonl` whole: aggregate with short scripts under `/tmp/p2345/`. Write the report early and extend it.
Handoffs carry `## Read windows`.

## Evidence

Report §1b, §1g: the first call of a lane session carries about 50k tokens that every later call re-sends; that prefix
times the calls is about half of all lane tokens. `CLAUDE.md` is 44 942 bytes, about 11.8k tokens, about 10% of all lane
tokens (inferred from bytes). `docs/PROTOCOL.md` (47 kB) is read on demand, not injected. The compact profile (RC-65)
removed ten plugins and saved 1.8k per call; nine claude.ai connector MCP servers still load in lane sessions.

## COSA

One report, `docs/discovery/discovery_2026-12-15_fixed_prefix.md`, that answers with numbers:

1. **What the 50k is made of.** For three recent lane sessions started with the compact profile and three without:
   the first-call context split, as far as the log and the files on disk allow, into system prompt and tools, MCP tool
   definitions (by server), skills list, `CLAUDE.md` and any other auto-loaded memory file (root, `frontend/`, user-level
   `~/.claude/CLAUDE.md`: say which exist and their bytes), the prompt, the injected blocks. Say for each part whether
   it is measured or inferred and how.
2. **`CLAUDE.md` section by section.** A table of its sections: bytes, what kind of text (non-negotiable rule, trigger
   list such as the critical zone, procedure, reference table, history, example), which hook, gate or check already
   enforces it mechanically (`.claude/settings.json` deny list, hooks under `frontend/scripts/hooks/`, `check:*`), and
   how often lanes of the last 30 days needed it: count sessions whose tool calls or final text show the rule at work
   (a refusal by a hook counts for the hook, not for the prose). Say honestly where use cannot be measured.
3. **A proposed split**, as a concrete outline, not a rewrite: what stays in `CLAUDE.md` (rules a session must know
   before its first tool call and that nothing enforces mechanically; the critical-zone trigger; where to find the
   rest), what moves to `docs/PROTOCOL.md` or to a file read on demand (name it), what moves to a subdirectory
   `CLAUDE.md` that loads only when a lane works there (`frontend/src/...`), what can be deleted because a hook or a
   gate enforces it and the prose only repeats it. Target: at most half of today's bytes; give the bytes of the outline.
   For every moved rule say how a lane will still meet it (the prompt template names it, a hook refuses, a skill loads
   it). List what `AGENTS.md` generation and `check:agents` require to stay green.
4. **Connectors.** Which MCP servers a lane session loads today and from where (user settings, claude.ai connectors,
   project); whether any lane of the last 30 days called an MCP tool (count by server); which switch of this `claude`
   CLI version turns the claude.ai connectors off for one invocation without touching `~/.claude/` (flags,
   `--strict-mcp-config`, a `--settings` key, an environment variable): test candidates on a throwaway `claude -p` in a
   temporary directory, never on a real lane; measure the first-call context with and without. Propose the key to add
   to the RC-65 compact profile (its shape is strict: any other key makes the file invalid; the profile belongs to chat
   C-2026-12-15-1640, so propose, do not edit).
5. **Risk and ablation plan for Phase 2.** Which regressions a thinner `CLAUDE.md` could cause and how each would show;
   a check to run before the merge: the same three small prompts run on the old and the new file in a throwaway
   directory (one that must hit a non-negotiable rule, one in the critical zone, one docs-only), compared on whether
   the rule was respected. Expected saving per call and per lane, as a range.
6. **Questions for the chat**, each with one `Recommended:`.

## DOVE

Write only: `docs/discovery/discovery_2026-12-15_fixed_prefix.md` (mandatory, P4: objective, files analysed with full
paths, method per figure, findings, risks, open questions), its RC-58 index file under `docs/discovery/index/`, the log
entry in `docs/log-inbox/harness.md`, the Status flip in this prompt. Read: `CLAUDE.md`, `AGENTS.md`, `.claude/`,
`frontend/scripts/hooks/`, `docs/PROTOCOL.md`, `~/.jjodel-lanes/` (read-only), `~/.claude/` (read-only, names and sizes
only for anything personal). No edit to `CLAUDE.md`, `.claude/`, `lane-run.mjs` or `~/.jjodel-lanes/compact.json`.

## COME

Every figure with its sample size and class (measured, read, inferred). One docs commit at the end: report, index, log
entry, Status flip (RC-17). No visual check.

## HARD STOP

After the report is committed: this is Phase 1. Phase 2 (the edit of `CLAUDE.md`, the regeneration of `AGENTS.md`, the
profile key) waits for the chat's GO.

## RIFERIMENTI

RC-16, RC-19, RC-25, RC-49, RC-57, RC-58, RC-60, RC-65, RC-66; report of P-2026-12-15-1350 §1b, §1g, §4 lever 6.
