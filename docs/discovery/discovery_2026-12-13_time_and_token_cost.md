# Discovery — where lane time and tokens go (2026-11-29 to 2026-12-13)

- Prompt-ID: P-2026-12-13-2230 (`docs/prompts/claude_2026-12-13_2230_prompt_harness_time_token_cost.md`, commit `528b9c3cb`)
- Session: `efcf49c1-ded3-42df-84b4-9463aec5f1de`, tree `~/jjodel-w-perfmeasure`, branch `harness-perf-measure`, HEAD `528b9c3cb`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Numbers are a 14-day window; "per week" is the window total divided by 2.

## 0. Method and scripts

| Script (under `docs/discovery/harness/`) | Produces |
|---|---|
| `measure_2026-12-13_lane_time_tokens.py` | reads every `~/.jjodel-lanes/P-*/` whose `started.txt` is on or after 2026-11-29 00:00 UTC; one record per run (slice `[logFrom, next logFrom)` of `log.jsonl`) and per gate; writes `/tmp/lanes_2230.json` |
| `aggregate_2026-12-13_lane_time_tokens.py` | Q1, Q2, Q3, Q4, Q6 from that JSON (and `git diff` of each merge commit) |
| `polls_2026-12-13_chat_polls.py` | Q5 from `~/.jjodel-lanes/board/scratch/chat-polls.tsv` |

Run: `python3 -I measure_… /tmp/lanes_2230.json && python3 -I aggregate_… /tmp/lanes_2230.json ~/jjodel-w-perfmeasure && python3 -I polls_…`.

Definitions. Tokens of a call = input + cache_read + cache_creation of the main-thread assistant message, deduplicated by `message.id` (RC-50); output counted apart. A session gate = a Bash tool call running `npm run typecheck|test|build|check:*`, `npx vitest run` or `npx tsc` (heredoc edits excluded); duration = tool_result timestamp minus the timestamp of the assistant event that carried the call. "Full" vitest = no file argument. A direct-merge gate = one `gate-*.log`; lane-run runs them in sequence (`frontend/scripts/lane-run.mjs:3783` `for (const name of GATES) {`), so duration = birth time of the next log (or `exit.txt` mtime) minus this one's birth time. Lane kind: `direct.json` present → merge-direct; first run `merge` or `Lane: full (merge…` → merge-session; `Lane: discovery` → discovery; `Lane: fast` → fast; the rest → full. Phase 1 of a full lane = the runs before its first `resume` when that resume follows a hard stop.

Population: 340 lanes (20 discovery, 142 full, 14 fast, 45 merge-session, 119 merge-direct), 462 runs, 17 071 main calls, 2 955 gates.

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | Gates dominate lane wall time | **partly**: in merges yes (88% of merge-session wall, ~85% of direct), in full lanes no (25%) |
| H2 | The context ceiling is a minor cost | **falsified**: 115 restarts, 27% of all lane tokens are in post-ceiling sessions |
| H3 | Full suites on merges without `frontend/src/` find reds caused by the merge | **falsified** (expected): 0 of 33; 9 of 25 direct ones showed a "new" red in files the merge did not touch |
| H4 | Concurrent full suites are frequent and slow gates down | **partly**: 13% overlap, +50% median duration when they do |
| H5 | The architect chat's polling is measurable from local transcripts | **falsified**: no local transcript exists; only poll counts are measurable |
| H6 | Direct merges mostly end green | **falsified**: 87 of 119 ended `blocked`; every one since 2026-12-05 |

## 2. Q1 — time per phase (measured, minutes)

| Lane kind | Phase | n | wall med / p90 | of which gates med / p90 | total gates / wall (14 d) |
|---|---|---|---|---|---|
| discovery | Phase 1 | 20 | 15.7 / 26.9 | 0.0 / 3.5 | 13 / 358 |
| full | Phase 1 | 51 | 15.6 / 40.4 | 1.8 / 11.0 | 208 / 1 024 |
| full | implementation (Phase 2 or single phase) | 142 | 16.4 / 46.6 | 3.2 / 13.5 | 930 / 3 645 |
| fast | implementation | 14 | 3.5 / 12.3 | 0.6 / 6.4 | 36 / 85 |
| merge-session | merge | 45 | 22.0 / 42.9 | 21.1 / 45.9 | 1 069 / 1 214 |
| merge-direct | whole worker | 119 | 9.7 / 19.0 | — | 1 424 (total) |

Gate split (per lane running it, med / p90 / 14-day sum):
- full lanes: typecheck 1.3 / 3.9 / 189; vitest targeted 1.6 / 9.9 / 577; vitest full 4.7 / 11.3 / 147 (22 lanes); build 1.8 / 3.9 / 169; check:* 0.0 / 1.6 / 28.
- merge-session: vitest full 11.9 / 23.6 / 537; vitest targeted (isolated reruns) 7.6 / 22.0 / 404; typecheck:scripts 1.0 / 6.3 / 71; build 2.2 / 6.9 / 53.
- merge-direct: vitest full (before + after) 7.1 / 15.1 / 1 064; build 1.2 / 2.2 / 177; typecheck (before + after) 1.0 / 1.7 / 150; check:* ≈ 0.

Waiting between runs (gap = next run's `at` minus last event of the previous run):
- waiting for a resume or a GO: full med 9.1, p90 63, sum 7 966 (includes overnight); merge-session med 4.3, p90 7.3; discovery med 8.9.
- gap at a ceiling restart: full med 6.9, p90 17.8, sum 895; discovery med 12.3, sum 118. These restarts are launched by the chat (`chat-polls.tsv`, e.g. «exited at ceiling 23:30 … resume --fresh 2 of 4 at 23:37»), so the gap is chat latency.
- RC-56 lock waits: **not measurable**. lane-run writes no lock-wait record in the lane folder; `--wait` polling is not logged; 0 lines matching `lock` in the 2026-12-13 `stderr.log` files and `locks/` is empty now (no positive control run: absence not proven). The lock is in force only since 2026-12-13.

## 3. Q2 — tokens per phase (measured, M context tokens)

| Lane kind | Phase | per lane med / p90 | 14-day sum | share |
|---|---|---|---|---|
| discovery | Phase 1 | 9.97 / 14.56 | 211 | 10% |
| full | Phase 1 | 8.01 / 17.51 | 456 | 22% |
| full | implementation | 8.16 / 17.17 | 1 261 | 61% |
| fast | implementation | 2.23 / 6.62 | 44 | 2% |
| merge-session | merge | 2.39 / 3.67 | 109 | 5% |
| **all** | | | **2 081** (≈1 040 / week) | |

Output tokens are small (full implementation med 1k per lane per the result events' `output_tokens` of main calls; thinking is not in that field).

Context ceiling (`ceiling-stop.json` at ~201k, e.g. `P-2026-12-13-1855`: `"context":201002`):
- 115 fresh continuations (`runs.jsonl` `reason: "context-ceiling continuation"`) in 88 of 221 session lanes: full 79 of 142, discovery 9 of 20, fast 0 of 14, merge-session 0 of 45.
- Fresh runs hold 568 M tokens, **27% of all lane tokens**, and 1 742 wall minutes. First call of a fresh run: med 50k (the handoff plus the prompt). Tokens spent before the first Edit/Write (re-reading): med 1.05 M, p90 4.56 M, sum 163 M (8% of all).
- Phase 2 resumed in the discovery session: 27 lanes, 1 110 calls, 146 M tokens; first Phase 2 call med 135k (p90 195k, against a 200k ceiling); 9 of 27 hit the ceiling during Phase 2. Full lanes run as one fresh session line: 91 lanes, first call med 50k, 45 of 91 hit the ceiling over the whole lane (not a like-for-like comparison: these include single-phase lanes).

## 4. Q3 — gates against the diff (measured)

Merge commit found by `result.json` `merge` (direct) or `git log --all --merges --grep=<Prompt-ID>` (session); diff = `git diff --name-only <sha>^1 <sha>`.
- merge-direct: 117 of 119 resolved; **25 touch no `frontend/src/` file** (24 only docs and `frontend/scripts/`). Their full suites: 50 runs, 190.6 min (med 6.6 per merge).
- merge-session: 44 of 45 resolved; **10 touch no `frontend/src/`**. Full suites: 21 runs, 80.5 min.
- Together: **271 min / 14 d ≈ 136 min / week** of full suite on merges that cannot change product code.
- Reds caused by those merges: **0**. On 9 of the 25 direct ones the after-suite had red files not red before (`irCollapsedRender`, `irSelectionRing`, `cascade`, `lowerBound`, `ebnfDiagnostics`, `ebnfDelta`, `requiredParts`), and none of those 9 merges touched any `frontend/` file outside `frontend/scripts/`: they are flakes or load effects, not merge effects. 7 merge sessions without src printed failures in a full suite.

Related (measured): **87 of 119 direct merges ended `blocked`**, all of them from 2026-12-05 on (70 of 70). Red gates: `vitest,check:docs` 70, `vitest` 10, `check:docs` 3, other 4. Of 84 vitest reds, **43 had no red file that was not already red before the merge**. Cause, read: `frontend/scripts/lane-run.mjs:3798` `const ok = differ.length === 0 && failedTests === 0;` — the vitest gate fails on any failed test, including the receiving tip's own reds, while the typecheck gate compares against the tip's set (`:3788` `const ok = added.length === 0 && gone.length === 0;`). On `P-2026-12-13-2242` the same 6 files are red before and after (`cascade`, `dcnToEsm`, `ebnfDelta`, `ebnfDiagnostics`, `requiredParts`, `requiredRepeats`), 17 failed tests, and `check:docs` exits 1 at `4/5 check(s) passed`.

## 5. Q4 — load and concurrency (measured, partly)

lane-run records no load average at gate start (it reads `loadavg()` only for admission, `lane-run.mjs:885-891`, `MAX_LOAD = 20` at `:497`). Proxies:
- 379 full suites over 30 s (sessions and direct): **49 (13%) overlapped another full suite**. Duration alone med 3.6, p90 7.3; overlapped med 5.4, p90 10.4. Direct-merge suites overlapped only 5 times.
- 195 session gates carried an `uptime` reading in the same command. typecheck by load: load < 10 med 25 s (n=11), 10-25 med 39 s (n=4), ≥ 25 med 76 s (n=7). One poll note records load 140 during a direct merge's before-suite.
- Timeouts: direct merges, 83 after-suites with failures, **0** with a "timed out" failure message; session full suites, 29 of 115 with failures mention a timeout in the output. No relation between overlap and timeout reds could be shown on these counts.

## 6. Q5 — the architect chat (measured counts; tokens inferred)

- No local transcript: the architect chats are claude.ai chats. No `C-2026-12-13-1850` string under `~/.claude/projects/*/*.jsonl` or `~/Library/Application Support/Claude/local-agent-mode-sessions` (2 files above 1 MB in the window); positive control: none, the search was stopped at 120 s on the first try and re-run on the session folder only. `architect.json` already records this gap (`P-2026-10-18-2056`: «the architect chat could not read its own transcript (claude.ai chat, no local jsonl)»).
- `chat-polls.tsv`: **1 033 polls / 14 d (≈ 74 a day) over 315 lanes from 25 chats**; per lane med 2, p90 7, max 21. **219 polls (21%) found the lane still running**; 26 lanes had 3 or more such idle polls.
- Tokens per poll turn, inferred: one poll is at least one chat turn carrying the whole chat context. With RC-50's measured 641k per call at the top and its 300k cap, a poll costs roughly 0.1 M to 0.6 M context tokens, so **≈ 50 M to 310 M per week**, i.e. 5% to 30% of the lanes' 1 040 M. Share of the chat's own tokens spent polling: not measurable.

## 7. Q6 — tiers (relative weights only, RC-49 (1))

Weights fitted by least squares on the `result` events' `modelUsage.costUSD` (list basis): heavy (`claude-opus-5-5`, 459 events) input 4.00, cache write 8.00, cache read 0.20, output 20.00 per M. Light (`claude-sonnet-5-5`, 14 events) does not determine four weights (the input weight fitted negative), so it is fitted as one scale of the heavy vector: **light = 0.425 × heavy**.
- merge sessions, 84 heavy runs: 54.4 → 23.1 at light weight (ratio 0.42).
- discovery lanes, 41 runs: 80.7 → 34.3.
- Share of weight by lane kind: full 79%, discovery 10%, merge-session 9%, fast 2%. So the light tier on merge sessions saves ≈ 5% of all lane weight, on discovery ≈ 6%.
- Light-tier runs in the window: 9 (outcomes done, question).

## 8. Q7 — ranked levers

| # | Lever | Saving / week | Evidence | Files a fix touches |
|---|---|---|---|---|
| 1 | **Direct-merge vitest gate compared against the receiving tip's red set** (as typecheck is), or the trunk made green; plus `check:docs` green on the trunk | Turns ≈ 22 of 44 weekly blocked direct merges into green ones; each block today needs chat polls, a chat resolution and often a merge session (merge-session med 22 min, 21 of them gates) | measured (blocks, red sets), read (`lane-run.mjs:3798`), inferred (cost per block) | `frontend/scripts/lane-run.mjs` (~3783-3830), `docs/harness/gates.md`, `CLAUDE.md` §17 (no-pre-existing-reds rule: governance) |
| 2 | **lane-run continues a ceiling stop by itself** once the handoff is sealed, without waiting for the chat | ≈ 500 min of lane latency (gap sum 1 013 min / 14 d), plus the polls that discover the stop | measured (gaps), read (poll notes); an automatic path already exists at `lane-run.mjs:1995-2002`, which lanes take it not measured | `frontend/scripts/lane-run.mjs` (continuation ~1990-2030), `docs/PROTOCOL.md` P16 |
| 3 | **Cheaper ceiling restarts**: a handoff that names the windows to re-read so the fresh session does not reread whole files | re-reading is 163 M / 14 d → up to ≈ 80 M tokens / week; 27% of tokens sit in fresh runs | measured | `lane-run.mjs` (handoff body), `.claude/skills` if a handoff skill is used |
| 4 | **Affected-tests gate for merges with no `frontend/src/` file**: `frontend/scripts` tests only | ≈ 136 min / week of full suite; also removes the flake-made blocks (9 of 25 such direct merges) | measured | `lane-run.mjs` (`GATES` at `:3071`, loop `:3783`), `docs/harness/gates.md`, `CLAUDE.md` §17 |
| 5 | **Fewer chat polls**: a lane-exit notification (or estimates the polls respect) | 21% of polls idle → ≈ 110 polls / week, ≈ 10 M to 65 M chat tokens / week | measured (counts), inferred (tokens) | `lane-run.mjs` (exit hook), the `lane` skill |
| 6 | **Phase 2 always fresh** (RC-52's option, already ratified) | first call 135k → 50k; net ≈ 33 M tokens / week (upper bound 47 M), and fewer Phase 2 ceilings (9 of 27) | measured (first calls), inferred (net) | `lane-run.mjs` (`go`/`resume` after a Phase 1 hard stop), `docs/PROTOCOL.md` P13 |
| 7 | **Light tier for merge sessions** (and, with more risk, discovery) | ≈ 5% of lane weight for merges; ≈ 6% more for discovery | measured (weights), inferred (quality held) | `lane-run.mjs` `tierRule`; RC-32 row |
| 8 | Machine-wide semaphore on full suites | ≤ 45 min / week of gate time, mostly turned into waiting: two overlapped suites finish at 5.4, in series at 7.2 | measured | `lane-run.mjs`, `run-quiet.mjs` |
| 9 | Failures-only test reporter | small: `run-quiet` already bounds output; merge sessions are 5% of tokens | inferred | `frontend/scripts/run-quiet.mjs` |

Levers 8 and 9 are not worth a lane on this evidence. Load matters more than overlap (typecheck ×3 above load 25), and admission already reads it at `start` only; a load check before each direct-merge suite is a cheaper variant of 8.

## 9. Dependencies and risks

- Lane kind comes from the `Lane:` header; one prompt mislabelled moves a lane between rows. Phase 1/Phase 2 split relies on a `resume` after a hard stop.
- Session gate durations include the model's own wait on the tool result only; a gate run in the background is excluded.
- Flake attribution (§4) is by file set, not by test; a red "new" by name in an untouched file is classed as a flake.
- The token prices are list-basis relative weights; the plan limits, not dollars, govern (RC-49 (1)).

## 10. Decisions taken (unattended)

1. Window from 2026-11-29 00:00 UTC by `started.txt`; per week = /2.
2. Light-tier weights fitted as one scale on the heavy vector, because 14 events cannot fit four.
3. Q5 tokens reported as an inferred range; the transcript search stopped at the first non-local result.

## 11. Decisions awaiting Alfonso

1. Lever 7: light tier for merge sessions and discovery lanes (model and cost of the sessions, RC-26 as amended by RC-57).
Recommended: light tier on merge sessions only, measured over 20 merges before extending.

## 12. Open questions

1. Is the trunk's red set on `~/jjodel-release` (6 files on 2026-12-13) a product red or an environment red (the stack traces resolve `node_modules` under `~/jjodel/frontend`)?
2. Which lanes take the automatic continuation path at `lane-run.mjs:1995`, and why did the 115 restarts in the window wait for the chat?

```findings
{"id":"P-2026-12-13-2230#F1","hypothesis":"The direct-merge vitest gate fails on any failed test, including reds already on the receiving tip","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"7dbe9de344800f9b0927b48ac74beeeddb147f5c","lines":"3798"}],"depends_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"7dbe9de344800f9b0927b48ac74beeeddb147f5c"}],"quote":"const ok = differ.length === 0 && failedTests === 0;"}
{"id":"P-2026-12-13-2230#F2","hypothesis":"The direct-merge typecheck gate compares against the receiving tip's error set","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"7dbe9de344800f9b0927b48ac74beeeddb147f5c","lines":"3788"}],"depends_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"7dbe9de344800f9b0927b48ac74beeeddb147f5c"}],"quote":"const ok = added.length === 0 && gone.length === 0;"}
{"id":"P-2026-12-13-2230#F3","hypothesis":"lane-run reads the load average only at admission, not at gate start","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"7dbe9de344800f9b0927b48ac74beeeddb147f5c","lines":"885-891"}],"depends_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"7dbe9de344800f9b0927b48ac74beeeddb147f5c"}],"quote":"const load = stub !== '' ? Number(stub) : loadavg()[0];"}
{"id":"P-2026-12-13-2230#F4","hypothesis":"Direct-merge gates run in sequence, one per GATES entry, with no fail-fast","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"7dbe9de344800f9b0927b48ac74beeeddb147f5c","lines":"3781-3783"}],"depends_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"7dbe9de344800f9b0927b48ac74beeeddb147f5c"}],"quote":"for (const name of GATES) {"}
{"id":"P-2026-12-13-2230#F5","hypothesis":"87 of 119 direct merges in the window ended blocked; 43 of 84 vitest reds had no file red only after the merge","outcome":"holds","kind":"measured","rests_on":[{"path":"docs/discovery/harness/aggregate_2026-12-13_lane_time_tokens.py","blob":"4271eb19fba1542432c185070da7edb8932f9bf4","lines":"1-200"}],"depends_on":[],"quote":"direct merges, failures after not before"}
{"id":"P-2026-12-13-2230#F6","hypothesis":"Post-ceiling fresh sessions hold 27% of lane context tokens (568 M of 2 081 M in 14 days)","outcome":"holds","kind":"measured","rests_on":[{"path":"docs/discovery/harness/measure_2026-12-13_lane_time_tokens.py","blob":"5bfd1ae47e7de013c40f2377e2c408906f197aed","lines":"1-194"}],"depends_on":[],"quote":"ceiling restarts: 115 fresh runs in 88 lanes"}
{"id":"P-2026-12-13-2230#F7","hypothesis":"Full suites on merges with no frontend/src file found no red caused by the merge","outcome":"holds","kind":"measured","rests_on":[{"path":"docs/discovery/harness/aggregate_2026-12-13_lane_time_tokens.py","blob":"4271eb19fba1542432c185070da7edb8932f9bf4","lines":"1-200"}],"depends_on":[],"quote":"full-suite minutes on no-src merges"}
{"id":"P-2026-12-13-2230#F8","hypothesis":"21% of architect-chat polls found the lane still running","outcome":"holds","kind":"measured","rests_on":[{"path":"docs/discovery/harness/polls_2026-12-13_chat_polls.py","blob":"edd1c49cdf680d4fe4313f72a50426a2e798c208","lines":"1-19"}],"depends_on":[],"quote":"idle polls (lane still running)"}
{"id":"P-2026-12-13-2230#F9","hypothesis":"Tokens per architect poll are 0.1 M to 0.6 M context","outcome":"partly","kind":"inferred","rests_on":[{"path":"docs/discovery/harness/polls_2026-12-13_chat_polls.py","blob":"edd1c49cdf680d4fe4313f72a50426a2e798c208","lines":"1-19"}],"depends_on":[],"quote":"polls per day"}
```
