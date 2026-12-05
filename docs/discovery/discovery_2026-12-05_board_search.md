# Discovery 2026-12-05 — lane board: search by Prompt-ID and chat ID

- Prompt-ID: P-2026-12-05-2208 (`docs/prompts/` file of that ID), chat C-2026-12-05-2204
- Session: 6b3da40f-82fb-454a-8181-f0199acd6a24
- Tree: `~/jjodel-w-boardsearch`, branch `board-search`, HEAD `867c9a7ec` at discovery
- Executor model: Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference: whoever uses it rereads the files.

## Goal

Find out how the Lanes page builds its rows, where the Prompt-ID and the chat ID come from, how `laneMark` and the
hash work, how `?days` bounds the data, and whether lanes older than 24 hours already reach the page; then decide
whether the search needs a server path (COSA 4).

## Files read

- `/Users/alfonso/jjodel-w-boardsearch/frontend/scripts/lane-board/lane-board.mjs` (windows 90-100, 527-711, 2080-2140, 2160-2489, CSS lines 2012-2021 and 2069)
- `/Users/alfonso/jjodel-w-boardsearch/frontend/scripts/hooks/__tests__/laneBoardStrip.test.ts` (lines 1-359: the board-as-process harness and the stub DOM)
- `/Users/alfonso/jjodel-w-boardsearch/frontend/scripts/hooks/__tests__/laneBoard.test.ts` (import and describe lines only, via grep)

## Hypotheses under test

1. **The page holds only the last 24 hours** — falsified. `/api` rows are every line of `lane-run status --all`
   (`lane-board.mjs:552` `for (const line of (r.ok ? r.stdout : '').split('\n').slice(1)) {`); `recent` is a flag on
   the row, not a filter (`:562` `const recent = Date.now() - t < RECENT_H * 3600_000;`), and the page already draws
   the older ones under "Earlier lanes" (`:2183` `renderOlder(rows.filter(r=>!r.live&&!r.recent));`).
   Measured on the launchd board (4700), 2026-12-05 ~22:30: `/api` returned 1891 rows, 42 of them `recent`, ids from
   `P-2026-09-26-2340`, body 2 910 243 bytes. So the page keeps every lane in `lastRows` (`:2351`).
2. **A server path is needed (COSA 4)** — falsified by 1. The search runs on `lastRows` in the page; no new route,
   no git call, `/api` untouched. COSA 4 is conditional ("if the page does not already hold all lanes") and its
   condition does not hold.
3. **`/api` already accepts `?days=N`** (prompt, Context) — falsified. The route matches the whole URL
   (`:2478` `if (req.url === '/api') {`), so `/api?days=7` falls through to the page HTML. Measured on 4700:
   `curl 'localhost:4700/api?days=7'` starts `<!doctype html>`, while `curl localhost:4700/api` (positive control,
   same tool) starts `{"now":`. `days` is read only by `/export/trace.json` and `/export/lanes.xes` (`:2419`, `:2427`).
   Not blocking: no server path is added.
4. **Prompt-ID and chat ID are on every row** — holds. `row.id` is the first status column (`:556`); `row.chat` is the
   prompt's `Chat:` header line (`:568` `row.lane = h.lane; row.chat = h.chat;`, parsed at `:92` and `:98`
   `chat: line('Chat')`). Measured on the 4700 payload: 1651 rows have exactly `C-YYYY-MM-DD-HHmm`, 2 have a C- id
   followed by prose (`C-2026-12-04-2354 (continues C-2026-12-02-0953; ...)`), 228 have another value (`—`), 10 are
   empty. The board already reads the chat id as the first C- token (`:619`
   `const chatKey = (r) => (r.chat.match(/C-\d{4}-\d{2}-\d{2}-\d{4}/) || [])[0] || '';`).
5. **`laneMark` can mark a search result** — holds. `markLane()` finds the row by the Kind badge, anywhere in the
   document (`:2395` `const b=document.querySelector('button.kb[data-id="'+laneMark+'"]'),tr=b&&(b.closest('tr')||b.closest('article'));`),
   and `compact()` rows carry that badge (`:2322` `kindCell(r)`). The scroll is one-shot through `laneScroll`
   (`:2400`); any click clears the mark (`:2404`).
6. **The 30 s refresh redraws the header** — falsified. `tick()` rewrites `#live`, `#recent`, `#older`,
   `#lanes-filt` through `renderLanes` (`:2351`); the header `<header class="vh">` (`:2090`) is static HTML and
   `showTab` only sets `#vt` text (`:2383`). An input placed in the header keeps value, focus and caret across ticks.

## Design taken (unattended, inside the perimeter)

- A pure `searchLanes(rows, q)` in `lane-board.mjs`, exported for the tests and injected in the page by
  `toString()` as `stripKey` already is (`:2111`): `null` below 3 characters, otherwise the rows whose id or first
  C- token contains the query (case-insensitive), newest first. Chat matching on the first C- token, as `chatKey`
  does, so a lane that only mentions another chat in prose is not listed under it.
- Results in a new `#lanes-search` block, rendered with `compact()` (the "Last 24 hours" table), hiding
  `#lanes-all` and `#lanes-filt`; KPI strip untouched. Selecting a strip pill or KPI clears the query
  (`setFilter`), so a filter is never hidden behind a search.
- The input sits in `.vh` between the spinner and `.live`, `margin-left:auto` on the input and `0` on the `.live`
  that follows it, fixed width: no shift when results come and go. Hidden by `visibility` on the other tabs.

## Risks

- Rendering many matches (a 3-character query like `P-2` matches all 1891 rows) builds one large table; the
  "Earlier lanes" view already renders the same rows today, closed `<details>` aside.
- Any click clears a mark set by Enter, the click on the input included: Enter marks after the click.

## Decisions taken (unattended)

1. No server path: the page already holds all lanes (hypothesis 1); `/api` byte-for-byte unchanged by construction.
2. Chat ID matched on the first C- token of `Chat:`, not on the whole line.
3. A strip pill or KPI click clears an active search.

## Decisions awaiting Alfonso

none (no item of the RC-26 list).

## Open questions

1. The prompt's `?days` note is wrong for `/api` (hypothesis 3); worth a correction in the board README? Not done here (NON FARE).

## Implementation and measures (same session, after `cc920913f`)

Measured on an own instance (`node frontend/scripts/lane-board/lane-board.mjs --port 4790`, real lanes, 1891 rows,
load 3-8), 2026-12-05 ~22:15, by `fetch` from node and by Playwright Chromium on the page:

- `/api` with a warm status cache, five requests: 14.0, 13.0, 15.9, 15.5, 12.2 ms, 2 909 119 bytes each.
  The first, cold request took 8.8 s (status run), as before the change.
- Search: no request at all (decision 1). Input to rendered results, in the page, five runs each:
  `1509` 3 hits 0.7 / 0.8 / 3.5 / 0.7 / 0.6 ms; `C-2026-12-04` 42 hits 1.3-2.1 ms; `P-2026-11` 877 hits
  16.2-25.1 ms; `P-2` 1891 hits 43.8-57.1 ms; `zzz` 0 hits 0.4-18.7 ms (first run cold).
- The refresh: after `tick()` with the query `C-2026-12-04-2354` and the caret at 3, the field kept value, focus
  and caret 3, and the results stayed shown. Esc emptied the field and restored `#lanes-all`.
- Screenshots, typed through the keyboard after `/`: `discovery_2026-12-05_board_search_P.png` (`P-2026-12-05`,
  "Search: 41 lanes") and `discovery_2026-12-05_board_search_C.png` (`C-2026-12-04-2354`, "Search: 2 lanes",
  both lanes older than 24 hours).
