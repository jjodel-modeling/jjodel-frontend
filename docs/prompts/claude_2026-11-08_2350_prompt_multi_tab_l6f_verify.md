# Multi-tab, lane L6f: verify and close (gates, app check, crops, closure)

Prompt-ID: P-2026-11-08-2350
Chat: C-2026-11-08-1855
Front: multi-tab
Status: eseguito 2026-11-09 · lane full · d2bd7a930 · gates green (typecheck 0, build 0, check:docs 0, vitest 580 passed) · l6f 33/33 four runs at 1600 and 1280 · verifica visiva da fare (crops in ~/.jjodel-lanes/P-2026-11-08-2350/)
Lane: full (verification; source fixes only for defects the app check finds, inside the DOVE of P-2026-11-08-2235)
Depends: P-2026-11-08-2235 (stopped at the context ceiling after items (1)-(4) at 75b406fb0; read `~/.jjodel-lanes/P-2026-11-08-2235/handoff.md` first, it is the state of the work)
Worktree: ~/jjodel-w-mtl6f, branch multi-tab-l6f, at this prompt's commit (node_modules symlink in place; remove it at the end)
Request: https://claude.ai/code/session_01DQt9R3ryTKXDLzoripnbo6 (continuation of P-2026-11-08-2235)
Protocollo: docs/PROTOCOL.md — clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Before anything else run pwd, git branch --show-current, git log -1, git status --short: HEAD is this prompt's commit and the tree is clean, otherwise stop with Outcome: blocked. Every rule of the operating paragraph of P-2026-11-08-2235 applies unchanged (ports, never 3000, 3001, 3003, 3061, 4700; probes in `~/.jjodel-lanes/P-2026-11-08-2350/` copied from `~/.jjodel-lanes/P-2026-11-08-2235/`; run-quiet; uptime before each probe; one probe run per tool call; no subagents, no background tasks; restart your dev server after every source edit; commit with an explicit pathspec after `--`). Every reply opens with [P-2026-11-08-2350 · session <id>]. Final line: Outcome: done | hard-stop | question | blocked. Keep context lean: do not re-read source the handoff summarises unless you fix it. The decisions Q1..Q9 and the choices recorded in the handoff (ratio kept and clamped 0.15-0.85, cross in the toolbar until L6g's pane header) stand.

## COSA

(1) Gates on the tip: typecheck (print its exit status), build, check:docs; vitest on the files the branch touched, `splitTabs` and `canvasSplit` tests and the five L6 test files. Fix only what fails, one commit per fix.
(2) App check as item (6) of P-2026-11-08-2235, at 1600 and 1280 px, two runs each, with the never-run `l6f` and `l6fmeta` scenes. A red check is first read as a probe error; a product defect is fixed inside DOVE, one commit per defect, then the scene re-run. If a defect needs a file outside DOVE or the critical zone, record it with a `Recommended:` line and continue.
(3) At most three light-theme crops (`CROPS=1`): the split at 1600, the split at 1280, a single tab. Closure, one docs commit: `docs/discovery/discovery_2026-11-08_l6f_split_in_tab.md` with the tables and the metamodel result; the log entry in `docs/log-inbox/multi-tab.md`; R-MT-27 recorded as provisional where the front's R- rows live; the Status flips of P-2026-11-08-2235 and of this prompt. Remove the node_modules symlink, stop your servers. Exit with Outcome: hard-stop (visual check due).

## DOVE

As P-2026-11-08-2235, plus the note, the inbox, the R- rows file and the two prompts.

## HARD STOP

After (3). No critical-zone file. No push, no merge.
