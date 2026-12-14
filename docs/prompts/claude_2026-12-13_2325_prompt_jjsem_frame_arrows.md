# Prompt for Claude Code: JjSem Fragments view, arcs without arrowheads at the end of a run

Prompt-ID: P-2026-12-13-2325
Chat: C-2026-12-12-1200
Status: eseguito 2026-12-13 · full · ae06ebb48 (helper), 1872efc2d (view); cause: marker ids shared across views
Lane: full (measure first, then the fix if the cause is in the view)
Front: object-layer
Depends: P-2026-12-13-0015 (done drawn as a bull's eye, merged as 7295d9591)
Request: Alfonso, 2026-12-13 19:05 (his words: decidi tu, on the open points of the night)

## COSA

The crops of the bull's eye lane (P-2026-12-13-0015) show the card `Program` of the Fragments view twice: `docs/discovery/crops/jjsem_done_bullseye_frame.png` (no run) has arrowheads on its arcs; `docs/discovery/crops/jjsem_done_bullseye_current.png` (a run of `gcd2.tiny` ended, `done` current) has none on any arc of that card, solid or dashed. Nobody knows yet whether the app draws them without arrowheads or the crop was taken in a state that hides them.

1. **Measure.** In the app, on the tiny2 project with `tiny2.frag.opsem`, at the two column widths the earlier probes used: before a run, during a run, at the end of a run of `gcd2.tiny`. For each state and each arc of the card `Program` (and of one other card, for comparison): whether its path has a `marker-end` (or the drawing the view uses for an arrowhead), whether the marker it names exists in the document, and its computed visibility. Write the table in the log entry.
2. **Fix, only if the measure shows the app draws the arcs without arrowheads.** The likely places: the marker definitions (ids shared between cards or between the Model view and the Fragments view, a `defs` block that is not rendered while a run lives, a class of the current state that hides markers). Fix it inside the view so every arc keeps its arrowhead in every state. If the cause is outside `OpsemGraphView.tsx`, its `.scss` and `opsemFragLayout.ts`, stop and report.
3. **If the app draws the arrowheads in every state**, say so, write the measure, commit nothing but the log entry, and explain what the crop shows (for example the crop was taken mid-render).

## DOVE

- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` (over 1100 lines: do not read it whole; grep `marker`, `defs`, `arrow`, `current` and read windows of 40 to 60 lines)
- `frontend/src/codegen/textual/ui/OpsemGraphView.scss`
- `frontend/src/codegen/textual/ui/opsemFragLayout.ts` and `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`

Four files. More than two files beyond this list: stop and ask. Critical zone: none.

## COME

Read first: `CLAUDE.md`, the log entry of P-2026-12-13-0015 in `docs/claude-code-log.md` or its inbox, and how its probe ran the end of a run.

If a fix is needed: a pure helper in `opsemFragLayout.ts` decides the marker id of an arc (unique per view and card if that is the cause), tested without a DOM; then the view and the SCSS. Three mutations, each applied, seen red on a named test, and reverted (one must remove the marker in the current state). Probe after the commit: the same table, now with an arrowhead on every arc in every state; one crop `docs/discovery/crops/jjsem_frame_arrows_end_of_run.png`.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui src/codegen/textual/__tests__/semanticsLint.test.ts`. Check uptime before the longer files; above a load of 20 wait and run again.

Log entry through the inbox of the log-entry skill. Commits, one per step, `git add` of the specific files only, never `git add .`. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-13-2325 . session <id>]`. Then: the measure table (state, width, arc, marker named, marker present, visible), the cause if any, the fix in one paragraph, the three mutations with the test that caught each, the crop, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/prompts/claude_2026-12-13_0015_prompt_jjsem_done_bullseye.md`
- `docs/decisions.md` rows R-OPS-42, R-OPS-43
- `docs/discovery/crops/jjsem_done_bullseye_frame.png`, `jjsem_done_bullseye_current.png`
