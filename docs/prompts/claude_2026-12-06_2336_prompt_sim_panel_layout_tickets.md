# Simulation panel layout: statement label in the inspector, Code button over Scenarios, header clipped at 1600 px

Prompt-ID: P-2026-12-06-2336
Chat: C-2026-12-05-2352
Front: simulator
Lane: full (three tickets of `docs/log-inbox/simulation.md`, noted by lane L6b, P-2026-12-05-0615)
Status: eseguito 2026-12-07 · lane sim-panel-layout · 7fab40881, 2dee92da7, 59fe5024f · verifica visiva passata 2026-12-07 (chat, RC-23)
Depends: none
Request: Alfonso, chat C-2026-12-05-2352, 2026-12-06 23:30 (kept locally in request.md)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-simlayout`, branch `sim-panel-layout`, cut from `alfonso-frontend-jjtl` at the commit that adds
this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-06-2336 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. One probe run per tool call. Commit as soon as the gates are green. Probe port 3016.
No push, no merge. Time limit 75 minutes. A parallel lane works on project save and the Text tab (P-2026-12-06-2335):
do not touch `TextualTab.tsx`, `semanticsDrafts.ts` or the save command.

## WHAT

The three tickets in `docs/log-inbox/simulation.md` (search «Noted by lane L6b»):

1. In an operational-semantics run the inspector shows the raw OL position name (`s_<id>`) as program counter; show the
   same statement label the «At» chip uses (kind and index, e.g. `while #1`, or `done`). One shared helper, no second
   labelling logic.
2. The floating «Code» button covers the inspector's Scenarios rows. Move or offset it so no row is covered at any panel
   height; no layout shift when the inspector changes content.
3. At a 1600 px wide window with the Text tab beside the canvas, the panel header is clipped. The header must fit down to
   1280 px (truncate long labels with ellipsis and a title tooltip rather than wrap).

Start with a short read of the files involved (no separate report needed; write the findings at the top of the log entry).
Verify any new CSS class name with a global grep first.

## HOW

Tests where logic is involved (item 1, red first). Probe on 3016 with Tiny gcd (fixtures `frontend/src/model/opsem/__tests__/fixtures/tiny/`):
crops of the inspector mid-run (label shown), the Scenarios list with the Code button, the header at 1600 px and 1280 px,
in the lane folder. Gates: typecheck, build, vitest (expected reds: NAV2 mock; name any other), `check:addonly`,
`check:docs`. Mark the three tickets as fixed in the inbox as the file's convention wants, log entry and Status flip in
one closure commit after the chat's visual GO. `git add <file>` only. Hard stop before merge.

## REFERENCES

R-SIM-153, the L6b crops in `docs/discovery/crops/`, `docs/sessioni/sessione_2026-12-05_opsem.md` question 10.
