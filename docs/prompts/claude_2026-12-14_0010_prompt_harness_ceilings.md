# Prompt for Claude Code: ceilings without the chat, cheaper handoffs, Phase 2 always fresh (levers 2, 3, 6)

Prompt-ID: P-2026-12-14-0010
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-14 · lane full · a4717fe2e · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md
Lane: full (more than three files, harness scripts and governance docs; short discovery inside the lane)
Front: harness
Depends: P-2026-12-13-2345 (touches the same `lane-run.mjs`; this lane starts after its merge)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-13 23:40 («si procedi» on levers 2, 3 and 6 as proposed)

Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-ceilings`, branch `harness-ceilings`, cut from `alfonso-frontend-jjtl` at the merge of
P-2026-12-13-2345. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status`
are as stated here. Otherwise stop.

## Lane discipline
Every reply opens with `[P-2026-12-14-0010 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 90 minutes. `frontend/scripts/lane-run.mjs` is about
5000 lines: grep, never read it whole; read the report's §3 and §8 first (`docs/discovery/discovery_2026-12-13_time_and_token_cost.md`).
No subagents, no background tasks, no push, no merge. Commit as soon as the gates are green.

## COSA
1. **Ceilings continue without the chat (lever 2).** When a session stops at the context ceiling with a sealed handoff,
   `lane-run` starts the fresh session itself, through the automatic path that already exists (`lane-run.mjs:1995-2002`,
   report §12 Q2): find why the 115 restarts of the window waited for the chat, and make the automatic path the default.
   At most three fresh continuations per lane; the fourth ceiling exits `blocked`. Each continuation is a line in
   `runs.jsonl` as today.
2. **Handoffs name the windows (lever 3).** The handoff gains a section `## Read windows`, one line per file the next
   session needs, with the line ranges and the blob sha (as RC-58 findings); the fresh session's input tells it to read
   those windows and not whole files. `lane-run handoff` refuses a seal without the section, with the reason.
3. **Phase 2 always fresh (lever 6, RC-52's option).** A resume after a Phase 1 hard stop starts a fresh session whose input
   is the prompt, the committed report and the Phase 2 message, not the discovery session.
4. **Decision row.** Next free RC number in `docs/decisions.md`, header `(2026-12-13, decided by Alfonso in chat
   C-2026-12-13-1850, «si procedi» 23:40 on levers 2, 3 and 6 of the report of P-2026-12-13-2230, implemented by
   P-2026-12-14-0010, evidence: measured, verified: none, reversible: trunk)`.
5. **Docs.** P13 and P16 in `docs/PROTOCOL.md`, `docs/harness/gates.md` if it lists restarts, the `lane-run.mjs` header,
   the handoff skill or template if one exists. English.

## DOVE
`frontend/scripts/lane-run.mjs`, its tests under `frontend/scripts/hooks/__tests__/`, the handoff template or skill under
`.claude/skills/` if present, `docs/decisions.md`, `docs/PROTOCOL.md`, `docs/harness/gates.md`, the log entry in
`docs/log-inbox/harness.md`.

## COME
Tests first on temporary repos with a fake `claude`: ceiling then automatic continuation, the fourth ceiling blocked, a
handoff without read windows refused, Phase 2 resume starts fresh. Break each rule once and see its test fail. Gates:
`typecheck`, `typecheck:scripts`, scripts tests, `check:docs`. Two commits (RC-13), Status flip and log entry in the docs
commit. No visual check is due.

## HARD STOP
A change needed in a hook, `.claude/settings.json` or `CLAUDE.md`.

## RIFERIMENTI
RC-52, RC-57, RC-58; report of P-2026-12-13-2230 §3, §8, §12.
