# Run, Debug, Verify for textual languages: discovery

Prompt-ID: P-2026-12-06-2338
Chat: C-2026-12-05-2352
Front: simulator
Lane: full (Phase 1 discovery only; Phase 2 is a separate prompt after P-2026-12-06-2336 merges, because both touch the simulation panel)
Status: eseguito 2026-12-06, lane run-debug-verify, Phase 1 discovery report
Depends: none
Request: Alfonso, chat C-2026-12-05-2352, 2026-12-06 23:30 (kept locally in request.md)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-rdv`, branch `run-debug-verify`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated
here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-06-2338 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
Read-only except for the report. No subagents, no background tasks. No push, no merge. Time limit 45 minutes.

## WHAT

Alfonso ratified on 2026-12-06 the user-facing vocabulary of
`docs/ratifiche/claude_2026-12-05_memo_textual_languages_olcore.md` §9: on textual languages the commands are Run
(concrete execution to the end), Debug (step by step on the text, with a symbolic mode: a reachability question such as
"can `b` become 0 here?" answered by nuXmv with a witness replayed in the concrete debugger) and Verify (invariants and
LTL/CTL properties stored with the program, re-checked after every edit, verdict plus counterexample opened in Debug). On
models of systems the command stays Simulate. Back-mapping as in §7 of
`docs/spec/claude_spec_2026-12-06_primary_artifact_per_language.md`.

Map what exists and design the smallest Phase 2 that delivers the three commands for Tiny (forms 1 and 2): how the
simulation panel decides it is showing a textual language (profile `opsem`, R-SIM-152), what Run and Debug reuse of the
current OL run (R-SIM-153), how a reachability query compiles to nuXmv (`olSmvExport.ts`, `counterexample.ts`, the
`F (pc = done & a = b)` path), where properties are stored with the program (model, syntax record or a new field), and
how nuXmv is invoked from the browser today (if it is not, say so and propose the bridge). Split Phase 2 into at most
three lanes with disjoint file sets, in order.

Save the report as `docs/discovery/discovery_2026-12-06_run_debug_verify.md` with `## 0. Answer in brief` first, files
read with full paths, findings, the proposed lanes with their file lists, risks, questions each with one `Recommended:`.
Commit it (`git add` the report only), Status flip in the same commit, `Outcome: done`.

## REFERENCES

R-SIM-152, R-SIM-153, R-SIM-154, R-OPS-1..12, D1..D5 and §9 of the memo above.
