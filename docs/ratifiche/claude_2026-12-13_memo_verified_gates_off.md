# Memo: no request to Alfonso for what is already verified (RC-57)

Date: 2026-12-13. Chat: `C-2026-12-13-1850`. Trunk: `alfonso-frontend-jjtl` at `93b20ab0a`.

## Decision

Alfonso, in chat, 17:00: every request that reaches him for something a gate or an agent has already
verified is removed. He agreed to the list below at 18:24 («sono d'accordo») and asked the chat to proceed in
`/lane auto` at 18:50. The rule: a human yes is kept only where it is a choice, never where it repeats a
verification that already ran.

## What leaves the RC-26 list (and RC-53)

1. **Push** of a lane branch and of `alfonso-frontend-jjtl`. `lane-run` pushes after `Outcome: done`, green
   gates, the RC-23 check, the RC-31 `pre-` tag and the merge. A Claude Code session still cannot push (the
   `bash-guard` deny in bypass stays); the chat does not push either. Only `lane-run` does.
2. **Critical zone.** The RC-30 go-ahead becomes the default. The Layer Impact Report stays the first step and
   the critical-zone oracles stay a gate.
3. **Exported interfaces breaking outside the lane**, when `typecheck` and `build` are green on the whole repo.
4. **Deletion of files tracked by git**: recoverable from the `pre-` tag.
5. **Governance files** (`docs/decisions.md`, `docs/PROTOCOL.md`, `CLAUDE.md`, `.claude/settings.json`) when the
   change implements a decision row that already carries Alfonso's words: the chat gives the merge's
   `--governance-goahead`.
6. **The visual GO as a request.** RC-23 sampling stays; Alfonso looks when he wants.
7. **The MODELS demo item**: expired.

## What still waits for him

Push to `main` and to release branches. Model, effort and cost beyond the RC-38 budget. Deletion of untracked
files or of persisted data outside git. `auto/` branches of auto-intake (RC-37 unchanged; never pushed
automatically). Amending an R- row he ratified changes form: the chat proceeds and puts the amendment first in
the digest, with his veto (RC-25).

## Chores that leave the chat

Log rotation at merge time under the RC-56 lock when the active log passes 40 entries. An isolated rerun of the
failing test files before a merge is refused for a red that the rerun clears. Admission control on the load
average at `lane-run start`.

## Discarded

Keeping the push as a single yes per session: the content was already verified when the question came, so the
answer carried no information. Moving the push into the chat: the chat's own rules ask a yes per push to a
public repository, so the question would stay.

## Discovery cache

Proposed in the same conversation and accepted: findings keyed by the git blob sha of the file they rest on and
of the files they declare as dependencies; a changed blob makes the finding stale at read time. Phase 1 first
(P-2026-12-13-1856), because it changes the report format (P4) and `lane-run start`. The `decisions.md` slice
the chat proposed already exists (AM-5 injection); the discovery measures it instead of rebuilding it.

## Next

P-2026-12-13-1855 (gates and lane-run), P-2026-12-13-1856 (discovery cache, Phase 1), in parallel: the
second is read-only until its Phase 2, which depends on the first.
