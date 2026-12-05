# Lane board: a search field that finds lanes by Prompt-ID (P-) and chat ID (C-)

Prompt-ID: P-2026-12-05-2208
Chat: C-2026-12-05-2204
Front: harness
Lane: phase2 (small feature on the 4700 board, explicit exception to R-TACK-2 granted by Alfonso)
Depends: none
Status: eseguito 2026-12-05 · lane phase2 · cc920913f · log entry in docs/log-inbox/harness.md
Corregge: none
Request: Alfonso, 2026-12-05 22:04, in the project chat: «puoi aggiungere un campo di ricerca per trovare le P- e le C- ?»; 22:07: «vai con la prima in /lane auto» (option 1: add it to the 4700 board as an explicit, search-only exception to the freeze)
Protocollo: docs/PROTOCOL.md, clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
Deroga: R-TACK-2 (the 4700 board takes bug fixes only) is lifted for this feature only, by Alfonso's decision of 2026-12-05 22:07; do not amend the R-TACK-2 row, the exception lives in this prompt and in the log entry. The two-phase hard stop is replaced by a short discovery report followed by implementation in the same lane, because the scope is one page of one script. P8 replaced: the chat checks the page after the merge.
Worktree: `~/jjodel-w-boardsearch`, branch `board-search`, created by the chat from `alfonso-frontend-jjtl` at `93dc1d9cb`. Before anything else: `pwd`, branch, `git log -1`, `git status --short` (only the `frontend/node_modules` symlink may show).
Model and tier: as `lane-run start` assigns.

## Lane discipline

Every reply opens with `[P-2026-12-05-2208 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; unattended (RC-21, RC-25) except the RC-26 list. Time limit: 60 minutes. No subagents, no background tasks. Commit as soon as the gates are green. Do not restart or stop the launchd agent `io.jjodel.lane-board`; run your own board instance on port 4790 (`--port 4790`) for checks and stop it before you exit.

## Context

The board is `frontend/scripts/lane-board/lane-board.mjs` (with `timeline.js`, `insights.js`, `requirements.js`), served on 4700 by launchd. The Lanes page shows the KPI strip, the Running block and the "Last 24 hours" table; each row carries a Prompt-ID (`P-YYYY-MM-DD-HHmm`) and, in "Launched by", a chat ID (`C-YYYY-MM-DD-HHmm`) when known. Today there is no way to find a lane older than 24 hours, or all the lanes of one chat, without reading `lane-run status --all` in a shell. The page already has a lane-marking mechanism: `laneMark`, the `tr.mark` and `article.mark` classes, `markLane()`, and a URL hash that a click clears (around line 2404). `/api` already accepts `?days=N`.

## COSA

0. Discovery (short, read-only, before any edit): how the Lanes page builds its rows, where Prompt-ID and chat ID come from in the `/api` payload, how `laneMark` and the hash work, how `?days` bounds the data, and whether rows older than 24 hours are available to the page. Save the report to `docs/discovery/discovery_2026-12-05_board_search.md` (contents: goal, files read with full paths, findings, risks, open questions). Then continue without stopping, unless a finding contradicts this prompt: in that case stop with `Outcome: question` and a `Recommended:` answer.
1. A search field in the header of the Lanes page (the "Lanes" title bar, right side, left of the "Live" indicator), placeholder `Search P- or C-…`, monospace input, styled with the board's existing tokens, no layout shift when results appear or clear. `/` focuses it (unless focus is already in an input); `Esc` clears it and restores the normal page.
2. Matching: case-insensitive substring on the Prompt-ID and on the chat ID of every lane known to `lane-run status --all`, not only the last 24 hours. A partial query works (`1509`, `C-2026-12-04`, `P-2026-11`). Below 3 characters nothing filters.
3. Results: while the query is active, the page shows one results table with the same columns and row rendering as "Last 24 hours", newest first, headed `Search: <n> lanes`, in place of the Running block and the 24-hour table (the KPI strip stays). A chat ID query lists every lane of that chat. Zero matches shows a single quiet line `No lane matches <query>.`. Enter with exactly one match marks that lane with the existing `laneMark` mechanism and scrolls to it.
4. Data: if the page does not already hold all lanes, add a read-only, cached server path (a `?q=` on `/api` or a small `/api/search`, your choice, justified in the report) that reuses the existing status cache and git reads; no new synchronous git call on the event loop (see P-2026-10-22-1210); `/api` without the new parameter answers byte for byte as today.
5. The 30-second auto-refresh must not clear the query, the focus, or the caret position.
6. Tests beside the board's existing tests: matching on P- and C- (full and partial, case), the 3-character threshold, the unchanged `/api` answer without the parameter.
7. Measure on your 4790 instance: time of a search request and of a plain `/api` request, five each; report the figures. Take one screenshot of the page with an active P- query and one with a C- query, save them under `docs/discovery/` next to the report.
8. Gates: the board tests, `typecheck:scripts`, `check:scripts`, `check:docs`.
9. One `feat(lane-board)` commit, one docs commit with the discovery report, the screenshots, the log entry in `docs/log-inbox/harness.md` (stating the R-TACK-2 exception and its date) and this prompt's `Status:` line.

## DOVE

`frontend/scripts/lane-board/lane-board.mjs` (and, only if the page code lives there, the sibling page modules), its tests under `frontend/scripts/`, `docs/discovery/`, `docs/log-inbox/harness.md`, this prompt file.

## NON FARE

No other board features or restyling beyond the field and the results table; no change to `lane-run.mjs`, to the plist, to Timeline, Insights or Requirements pages; no amendment of R-TACK-2 or any other R- row. No new dependencies. No push, no merge.
