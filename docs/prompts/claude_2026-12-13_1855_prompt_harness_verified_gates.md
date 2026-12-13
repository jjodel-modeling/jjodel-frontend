# Prompt for Claude Code: lane-run takes over the verified gates (RC-57)

Prompt-ID: P-2026-12-13-1855
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-13 · lane harness-verified-gates · cb38cc938 and the docs commit
Lane: full (more than three files, harness scripts and governance docs; short discovery inside the lane)
Front: harness
Depends: none
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-13 17:00 and 18:50 (remove every request to him for what is already verified; proceed in /lane auto)

Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-verifiedgates`, branch `harness-verified-gates`, cut from `alfonso-frontend-jjtl` at the commit
that adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline
Every reply opens with `[P-2026-12-13-1855 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 90 minutes. `frontend/scripts/lane-run.mjs` is
about 4200 lines: grep, never read it whole. No subagents, no background tasks. No push, no merge, no browser; every
test of push, merge or rotation runs on temporary repos with a local bare remote, never on `origin`. Commit as soon as
the gates are green.

## COSA
Read RC-57 in `docs/decisions.md` and its memo `docs/ratifiche/claude_2026-12-13_memo_verified_gates_off.md` first:
they are the contract. Implement it in the harness.

1. **Discovery, short, in the report** `docs/discovery/discovery_2026-12-13_verified_gates.md` (P4): where `lane-run`
   ends a merge today (the `pre-` tag of RC-31, the RC-56 lock, `--governance-goahead`, `--critical-zone-goahead`);
   where `bash-guard.mjs` denies `git push`; how the merge gate fails on a load-sensitive red and how `resolve`
   closes it; what `npm run log:rotate` needs to run safely; whether anything already reads the load average.
2. **Push by lane-run.** After a merge commit lands with green gates, `lane-run merge` pushes the receiving branch, and
   the merged lane branch, to `origin`, only when the receiving branch is `alfonso-frontend-jjtl` or a lane branch.
   Refused, with exit code and reason, for `main`, `release*`, `auto/*` and any branch not in that allowlist (kept in
   one constant, documented). The push runs from `lane-run`'s own process with `git push origin <branch>`; the sha at
   the remote head is printed and written to the lane folder (`push.txt`). `--no-push` skips it. Never `--force`.
   `bash-guard.mjs` keeps denying `git push` to Claude Code sessions in bypass: do not loosen the hook; the push does
   not pass through a session.
3. **Critical zone by default.** `lane-run start` and `resume` pass the go-ahead of RC-30 whenever the prompt's DOVE
   names a `CLAUDE.md` §3.2 file, without the flag; the prompt must still demand the Layer Impact Report first. Keep
   `--critical-zone-goahead` working for existing callers. `--auto` lanes (auto-intake) never get it (RC-36).
4. **Governance go-ahead.** `lane-run merge` accepts governance files without `--governance-goahead` when every
   governance change on the branch is cited by a decision row whose source names Alfonso's words (`decided by
   Alfonso` or `ratified by Alfonso` in the row header). Otherwise the current refusal stays.
5. **Log rotation at merge.** Inside the RC-56 lock, after the merge commit, when the active log passes 40 entries,
   `lane-run merge` runs `npm run log:rotate -- --fold --rotate --write` and commits the result alone (docs only).
   A rotation that refuses (lint) leaves the merge as it is and reports the refusal.
6. **Isolated rerun.** When the merge gate fails only in test files, rerun those files alone once, at the same
   engine; green means the merge proceeds and the lane's closure records `rerun: <files>`; still red means the current
   refusal.
7. **Admission on load.** `lane-run start` refuses with exit 4 and one line (`deferred: load <x> above <limit>`) when
   the 1-minute load average is above 20 (constant, overridable with `--max-load <n>`); nothing is written in the
   lane folder, so the same start can be retried. Merges are not gated by load.
8. **Docs.** P16 and P13 in `docs/PROTOCOL.md`, `docs/harness/gates.md`, the header comment of `lane-run.mjs`: say
   what the chat no longer asks. English.

## DOVE
`frontend/scripts/lane-run.mjs`, its tests under `frontend/scripts/` (follow the existing test layout),
`docs/PROTOCOL.md`, `docs/harness/gates.md`, the discovery report, the log entry in `docs/log-inbox/harness.md`.
Not `frontend/scripts/hooks/bash-guard.mjs`, not `.claude/settings.json`, not `CLAUDE.md`: if one of them must
change, hard stop with the reason and a `Recommended:` line.

## COME
Tests first, on temporary repos with a bare remote: push allowed and refused per branch, `--no-push`, governance
accepted and refused, rotation over 40 and refused rotation, rerun green and red, load admission with a stubbed load.
Then the implementation, then the gates (`npm run typecheck`, `npx vitest run`, `npm run check:docs`). One commit for
code and tests, one for docs (RC-13). Status flip of this prompt and the log entry in the closing docs commit (RC-17);
no visual check is due.

## HARD STOP
A change needed in the hook, in settings or in `CLAUDE.md`; a push that would need `--force`; any doubt on which
branches may be pushed.

## RIFERIMENTI
RC-19, RC-26, RC-30, RC-31, RC-36, RC-37, RC-53, RC-56, RC-57; P13, P16; `docs/harness/gates.md`.
