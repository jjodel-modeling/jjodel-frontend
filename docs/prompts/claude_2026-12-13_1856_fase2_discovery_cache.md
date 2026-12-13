# Phase 2 for P-2026-12-13-1856: discovery cache, findings index and injection

Prompt-ID: P-2026-12-13-1856
Chat: C-2026-12-13-1850
Phase: 2 (resume of the same lane)
Front: harness
Depends: P-2026-12-13-1855 (merged into `alfonso-frontend-jjtl` at 53c965c72)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-13 18:24 and 18:50 (cache of discovery findings; proceed in /lane auto)

[P-2026-12-13-1856] Phase 2. The chat adopted your Recommended under RC-25 (unattended): implement §6 of
`docs/discovery/discovery_2026-12-13_discovery_cache.md` as written, with the Phase 1 skip off (`skip: never`).
The more-than-five-files confirmation of CLAUDE.md rule 19 is given by this message: the files are §6.7, and only
those.

## Before anything else
`pwd` is `~/jjodel-w-disccache` on `harness-discovery-cache`, `git status` clean. Then bring the trunk in:
`git merge --no-ff 53c965c72` (it carries P-2026-12-13-1855's changes to `frontend/scripts/lane-run.mjs`). A conflict
is a hard stop.

## Decisions fixed by the chat
- One index file per report under `docs/discovery/index/` (your §6.1), not a single `index.jsonl`; `isUnion` unchanged.
- Findings with `kind: inferred` or empty `depends_on` are recorded with `reusable: false` and never injected as
  verified.
- The sampling check of §6.5 at 1 lane in 4, results in `cache-check.json`; a `contradicts` writes a ticket in
  `docs/log-inbox/harness.md`.
- No back-fill of old reports.
- The `docs/decisions.md` row: next free RC number, header `(2026-12-13, decided by Alfonso in chat
  C-2026-12-13-1850, «sono d'accordo» 18:24 and «procedi in /lane auto» 18:50 on the discovery cache, implemented by
  P-2026-12-13-1856, evidence: measured, verified: none, reversible: trunk)`; it states that Phase 1 is never skipped
  until a later row says so on the data of 20 checks.
- P4 and HARNESS-DOCS §4.2: the sentence of your §6.6, in the language of the surrounding text.

## Gates and commits
Tests first for `findings-index.ts` (parse, blob check, query by paths, stale and verified) and for the injection
block and the draw in `lane-run.mjs` (temporary repos). Then `npm run typecheck`, `npx vitest run`,
`npm run check:docs`. Commits: code and tests; then docs (PROTOCOL, HARNESS-DOCS, decisions row, skill, Status flip of
the prompt, log entry in `docs/log-inbox/harness.md`) (RC-13, RC-17). No visual check is due. No subagents, no
background tasks, no push, no merge. Commit as soon as the gates are green.

## Hard stop
A conflict merging the trunk; a change needed in `CLAUDE.md`, `.claude/settings.json` or a hook; any file outside §6.7.

Outcome line as usual.
