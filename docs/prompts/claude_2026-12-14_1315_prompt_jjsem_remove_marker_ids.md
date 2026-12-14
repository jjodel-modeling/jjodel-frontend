# Prompt for Claude Code: remove the unused marker-id helpers of the JjSem views

Prompt-ID: P-2026-12-14-1315
Chat: C-2026-12-13-2245
Status: da eseguire
Lane: fast (dead code and its tests, one file pair)
Front: object-layer
Depends: P-2026-12-14-0950 (branch jjsem-open-heads, merge P-2026-12-14-1311)
Request: Alfonso, 2026-12-14 13:12 (his words: toglili, on the question of P-2026-12-14-0950 whether to delete `opsemArrowId` and `opsemArcMarkerEnd`)

## COSA

P-2026-12-14-0950 replaced the SVG markers of the JjSem views with heads drawn as paths, so `opsemArrowId` and `opsemArcMarkerEnd` have no caller. Alfonso asked to remove them. Delete both functions, their doc comment and `TODO: cleanup` note, their import in the test file, and the `describe('opsemArrowId and opsemArcMarkerEnd: one marker per view and card', …)` block. Nothing else.

## DOVE

- `frontend/src/codegen/textual/ui/opsemFragLayout.ts` (about lines 165 to 180)
- `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts` (the import on about line 30, the block from about line 1450)
- `docs/decisions.md` (one line, see Docs)

Before deleting, grep the whole `frontend/` (src, scripts, probes) for both names: any caller other than the test block stops the lane with a question. Critical zone: none.

## COME

Read first: `CLAUDE.md`. Deletions here are authorised by Alfonso (his words above), so the rule against removing unused code does not block them; say so in the log entry.

Gates: typecheck; `npx vitest run src/codegen/textual/ui src/model/opsem`. Not the whole suite. No probe (no visible change). No subagents, no background tasks.

Docs: append one line to the R-OPS row registered by P-2026-12-13-2325 (marker id per view and card; find it by that Prompt-ID): `Superseded by R-OPS-47 (P-2026-12-14-0950): no markers remain; the helpers were removed by P-2026-12-14-1315 on Alfonso's request.` Log entry through the inbox of the log-entry skill.

Commits, `git add` of the specific files only: the deletion with the test change; the docs line and the log entry. Then flip the Status line of this prompt to `eseguito` and commit it alone.

## Report

Open with `[P-2026-12-14-1315 . session <id>]`. Then: the grep result, lines removed, test counts (before, after), the shas, and the line `Outcome: done | hard-stop | question | blocked`.
