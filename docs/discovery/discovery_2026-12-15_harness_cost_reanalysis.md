# Discovery — harness cost after RC-57..RC-61: tokens, time, Alfonso's interventions

- Prompt-ID: P-2026-12-15-1350 (`docs/prompts/claude_2026-12-15_1350_prompt_harness_cost_reanalysis.md`, commit `a0dedb6d3`)
- Session: `adec659d-7e33-4afd-b0b1-2136a65b5bcb`, tree `~/jjodel-w-costreanalysis`, branch `harness-cost-reanalysis`, HEAD `a0dedb6d3`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`), effort high
- Baseline: `docs/discovery/discovery_2026-12-13_time_and_token_cost.md` (P-2026-12-13-2230). This report recomputes its headline figures with the same definitions and says where the method changed.
- Read-only. Nothing in scripts, hooks, settings or governance documents was edited.

## 0. Objective, windows, method

**Objective.** Where the harness spends three budgets today (tokens, wall time, Alfonso's attention) and which changes would cut each most, ranked, with the figures the ranking rests on.

**Windows.**
- `base`: lanes whose first run (`runs.jsonl[0].at`; `started.txt` for direct merges) is in [2026-11-29 00:00 UTC, 2026-12-14 02:00 UTC), 15.1 days.
- `new`: [2026-12-14 02:00 UTC = 03:00 CET, 2026-12-15 13:50 CET), 1.5 days. RC-57..RC-60 on the trunk from 03:09 CET (`36f2148dd`), RC-61 from 11:01 CET (`44a8d4ca8`). This lane (P-2026-12-15-1350) and the direct merge P-2026-12-15-1351, running at measurement time, are excluded.

**Method change.** The old script placed a lane by `started.txt`, which `lane-run` rewrites at every run (P-2026-12-14-0952 started 2026-12-14 09:52 and its `started.txt` reads 2026-12-15 09:28). The window is now chosen by the first run's `at`. The old window had 340 lanes; the same window by the new rule has 347 (145 full, 19 discovery, 13 fast, 47 merge-session, 123 merge-direct). Lane kinds use the old rule unchanged (`Lane:` header; `Lane: full (merge…` is a merge session even when started with `start`).

**Sample of the new window: 22 lanes**: 8 full, 2 discovery, 1 fast (11 "work lanes"), 4 merge sessions, 7 direct merges. Every figure for `new` rests on these counts and is a direction, not a rate. «Not yet measurable» marks what this sample cannot carry.

**Classes.** measured = computed by a script over files; read = read in code or a document; inferred = derived by reasoning from measured figures.

### 0.1 Scripts (under `/tmp/p1350/`, not in the repo; repeatable with the same commands)

| Script | Produces | Command |
|---|---|---|
| `measure.py` | one record per lane, run, tool call (class, bytes, attributed tokens) and gate, both windows, `/tmp/p1350/lanes.json` | `python3 -I /tmp/p1350/measure.py` |
| `agg_tokens.py`, `agg_tokens2.py` | §1a: tokens per lane by kind and by run, deciles, result-event cross-check | `python3 -I /tmp/p1350/agg_tokens.py` |
| `agg_weight.py` | §1a: list-weight split by token kind | same form |
| `agg_ctx.py` | §1b: context first/mid/last, attribution by source, re-reads | same form |
| `agg_fixed.py` | §1g: fixed prefix per session | same form |
| `agg_time.py` | §1e, §2a: lane wall split, in-lane gates | same form |
| `agg_direct.py` | §2b: direct-merge gate split, outcomes, RC-59/61 fields | same form |
| `agg_treecache.py`, `agg_treecache_whole.py`, `agg_treecache2.py` | §2b: what a result cache keyed by tree would have hit | same form |
| `polls.py` | §1f: `chat-polls.tsv` by window | same form |
| `agg_locks.py`, `agg_load.py`, `agg_people.py` | §2c, §2d, §3 | same form |

Definitions kept from the old report: tokens of a call = input + cache_read + cache_creation of the main-thread assistant message, deduplicated by `message.id`; a session gate = a Bash call running `npm run typecheck|test|build|check:*`, `npx vitest run` or `npx tsc`; a direct-merge gate lasts from the birth of its `gate-*.log` to the birth of the next (or `exit.txt` mtime). New: a tool result's **attributed tokens** = the growth of the context between the call that issued it and the next main call, split over that call's tool results by bytes (35.0 M attributed against 35.3 M of total growth in `base`: the attribution covers the growth). A tool result's **carried tokens** = attributed tokens × the calls left in the run (what it costs to keep it in the context).

## 1. Tokens

### 1a. Per lane, by kind and by run (measured)

Work lanes = full, discovery, fast sessions. M = million context tokens (main thread).

| | base (n=177) | new (n=11) |
|---|---|---|
| per work lane, median / p90 | 10.03 / 20.29 | 12.16 / 19.49 |
| full only, median (n) | 11.14 (145) | 13.01 (8) |
| discovery, median (n) | 9.91 (19) | 10.86 (2) |
| merge session, median (n) | 2.39 (47) | 3.48 (4) |
| window sum, work lanes | 1 989 | 136 |
| result events cover | 376 of 376 runs | 26 of 26 runs |
| main-thread / result-event total | 1.067 | 1.126 |

The old report gave 8.0 to 8.2 M per full lane by phase; per lane (all phases) it is ~10 M on the same data. The chat's reading of «8.3 M in both windows» is not reproduced: by lane, by main thread, the new window is higher (12.2 M), on 11 lanes. By the `result` events (whole session, subagents included) the medians are 9.71 and 11.53 M.

**By kind** (result events, work lanes): cache read 97.7% of tokens in both windows, cache creation 2.3 to 2.4%, uncached input ~0, output 12.7 M (base) and 0.7 M (new). **By list weight** (the relative weights of the old report §7: input 4, cache write 8, cache read 0.2, output 20 per M; RC-49 (1)): cache write **37%**, cache read **38%**, output **25%** (base); 38 / 39 / 22% (new). Measured. The token count is cache reads; the weight is a third each. A lever that cuts calls cuts cache reads; one that cuts rewrites of the context (a resume after the 1 h cache TTL, a fresh session) cuts cache writes; only fewer or shorter answers cut output.

**By run** (work lanes, share of the window's tokens):

| run | base n / median M / share | new n / median M / share |
|---|---|---|
| start | 176 / 6.98 / 59% | 11 / 5.85 / 40% |
| resume | 84 / 1.27 / 12% | 7 / 3.63 / 26% |
| fresh, ceiling continuation | 115 / 3.67 / 28% | 5 / 2.30 / 17% |
| fresh, Phase 2 after Phase 1 (RC-60 (3)) | — | 3 / 8.13 / 17% |

**Concentration** (work lanes): the top 10% of lanes take 23% of tokens (base; 18 lanes), the top 20% take 39%, the top half 72%. New: 1 lane (P-2026-12-15-1032, 29.6 M, four runs: start, ceiling, Phase 2 fresh, ceiling) takes 22%. The distribution is wide but not dominated by a few outliers: no single kind of lane to cut.

### 1b. Inside a session: growth and what fills it (measured)

Context per call, median over runs with more than two calls:

| run | base: first / middle / last (calls) | new: first / middle / last (calls) |
|---|---|---|
| start | 50k / 135k / 187k (53) | 51k / 98k / 102k (44) |
| resume | 110k / 137k / 146k (6) | 103k / 142k / 157k (30) |
| fresh | 50k / 94k / 124k (41) | 52k / 107k / 137k (52) |

What a lane pays is the sum of its calls' contexts, so two parts: **the prefix every call re-sends** (system prompt, tools, skills list, `CLAUDE.md`, the prompt and the injected blocks, ~50k at the first call) and **what the session adds** (tool results, its own text). Measured: first-call context × calls = **47%** of all session tokens in base (996 of 2 110 M), **53%** in new (79 of 150 M). The other half is carried tool output.

Carried tokens by source (attributed tokens × calls left in the run), base / new:

| source | base share | base M | new share | top items |
|---|---|---|---|---|
| Read tool | 41.4% | 457 | 32.1% | product files, see below |
| search (grep, rg, find, not on lane-run.mjs) | 29.7% | 328 | 31.9% | 7 003 calls in base, 499 in new |
| shell reads (`sed -n`, `head`, `tail`, `awk`) | 9.2% | 102 | 15.2% | |
| Edit/Write results | 6.3% | 70 | 5.0% | |
| git | 4.8% | 53 | 5.0% | |
| targeted vitest output | 2.4% | 27 | 3.5% | |
| `lane-run` CLI output | 2.2% | 24 | 1.4% | |
| other bash | 1.8% | 20 | 3.4% | |
| scripts (python/node) | 0.9% | 10 | 1.7% | |
| skills | 0.3% | 3 | 0.4% | |
| full vitest, typecheck, build, check:* together | < 1.5% | < 15 | < 1% | |

Gate output in the context is small: `run-quiet` bounds it (a lane's gate output median 4.0 kB base, 4.5 kB new; max 44 kB). Gates cost time, not tokens.

**The ten largest recurrent contributors** (base, carried or fixed, measured):
1. The fixed prefix (~50k per call × 17 311 calls): 47% of tokens. Of it, `CLAUDE.md` alone (44 942 bytes, ~11.8k tokens at 3.8 bytes/token, inferred) is ~204 M, **10%** of all session tokens.
2. Read results: 457 M carried. Re-reading within one run: the 12 most read files were each re-read 9 to 57 times in their runs (`SimulationPanel.tsx` 87 reads, 57 re-reads; `TextualTab.tsx` 86/50; `lane-run.mjs` 77/50; `simBridge.ts` 59/34; `ebnfInverse.ts` 58/37; `concreteGrammar.ts` 57/35; `decisions.md` 59/14). Whole-file reads are rare (0 to 5 per file): the re-read is of windows, again and again.
3. Search output: 328 M carried over 7 003 calls (bounded by the output-budget hook, but frequent).
4. Shell reads: 102 M.
5. Edit/Write echoes: 70 M.
6. git output: 53 M.
7. targeted vitest output: 27 M.
8. `lane-run` CLI output: 24 M.
9. The skills list in the system prompt: 63 skills from 17 plugins load in every lane session (`system/init` of `P-2026-12-15-1122`: `legal`, `osint-investigator`, `triage-mail`, `rg22-end-of-year-review`, `paper-reviewer`, `lecture-slides`, `human-slides`, `abstract-generator`, `gloss`, `alfonso-prose` among them), plus 5 MCP servers of the `legal` plugin. Their size per call is not in the log; from the descriptions on disk, inferred **4k to 7k tokens per call**, i.e. ~70 to 120 M in base (3 to 6%), none of it used by a jjodel lane (0 of 211 Skill calls in base named a non-project skill: measured below in §1g).
10. Prompt + injected blocks: prompt median 5.1 kB, `injectedBytes` median 8.2 kB (base), 4.5 kB and 7.9 kB (new): ~3.5k tokens per call, inferred ~60 M (3%).

### 1c. Ceiling continuations before and after RC-60 (measured)

| | base | new |
|---|---|---|
| ceiling continuations per work lane | 115 / 177 = 0.65 | 5 / 11 = 0.45 |
| lanes with one or more | 88 | 4 |
| fresh continuation, tokens median | 3.67 M | 2.30 M |
| gap, ceiling stop to next run, median / sum | 8.1 / 1 007 min | 8.4 / 18 min |
| triggered by `after-exit` (RC-60 (1)) | 0 (did not exist) | **2 of 5** |
| automatic continuation refused (`continuation-refused.json`) | — | **3 of 5** (P-2026-12-14-1805, P-2026-12-15-1032, P-2026-12-15-1235) |
| handoffs with `## Read windows` | — | 3 of 3 lanes with a sealed handoff on disk |

All three refusals carry the same reason, `automatic handoff needs current Session/Head, a matching binary diff and no untracked files; inspect and seal manually` (`frontend/scripts/lane-run.mjs:2175-2179`). That line tests six conditions (Session field, Head field, Base well formed, `handoff.md` newer than the ceiling stop, no untracked file, `handoff.diff` equal to the diff from Base) and writes one message for all of them, so **which condition failed is not recorded and cannot be reconstructed now** (the trees have moved). The chat then sealed by hand: 8.3 and 9.1 min later on 1805 and 1235; on 1032 the manual continuation followed 11 s after the refusal (read in `after-exit.log`). Two of five continuations ran without the chat; the old report's 0.6 per lane is now 0.45 on 11 lanes (not the chat's 0.2: the chat counted lanes, not continuations).

Read windows are written: 3 of 3 sealed handoffs name 2 to 5 files with line ranges and blobs. Are they used? Over the 5 ceiling continuations of the new window: 40 Read calls, 10 whole-file; 16 reads of a listed file, **1 of them whole** (P-2026-12-15-1235). Tokens before the first Edit: 0.73, 1.69, 0.23 and **9.71 M** (P-2026-12-15-1235: 74 calls and 17 reads before its first edit, 10 of them on the listed files, the same windows read again); one run made no edit. Median of the four 1.21 M against 1.05 M in base: **no reduction measurable** on 4 runs. The windows are respected (ranged reads) but not trusted (the same windows are re-read). First call of a fresh run 52k against 50k before: the section does not make the handoff heavier.

### 1d. Discovery cache, RC-58 (measured)

- Sidecars: 5 reports, 33 findings: 27 reusable, 6 not (inferred or no `depends_on`).
- **Today 16 of the 27 reusable findings are stale** (59%), 11 fresh. Stale by file: `EditorV2.tsx` 4, `frontend/scripts/lane-run.mjs` 4, `OpsemGraphView.tsx`, `opsemFragLayout.ts`, `ebnfInverse.ts` 2 each.
- Draws: 4 starts injected verified findings (`cache-check.json` of P-2026-12-15-0935, -1122, -1235, -1355), each `rate 1/4`, **0 drawn**, so **0 checks** of the 20 RC-58 needs before Phase 1 could ever be skipped. At 1 in 4 and ~3 injected starts a day, 20 checks take about four weeks (inferred).
- **The key is too coarse.** Of the 16 stale findings, **12 still have their quoted line in the file** (`P-2026-12-13-2230#F2..F4`, `P-2026-12-14-0952#F1/F3/F5`, `P-2026-12-14-1858#F1/F3/F4`, …). The blob changes whenever any line of the file changes; for `lane-run.mjs` (~5 100 lines, touched by every harness lane) a finding lives until the next harness merge. A key on the cited window (hash of lines a-b, or the quote present plus the enclosing function's hash) would keep those 12 candidate-verified and still drop `#F1` of the old report, whose line RC-59 rewrote. Measured on the quotes; whether the meaning held is not checked.
- What the cache saves today: a verified finding spares its window, not its file (RC-58). With 1 or 2 findings per start it is at most a few k tokens per start (inferred). Not a token lever yet.

### 1e. Gates run inside lanes (measured, `agg_time.py`)

| | base | new |
|---|---|---|
| work lanes: full vitest runs per lane, mean (lanes that ran one) | 0.19 (24 of 177) | 0.36 (3 of 11) |
| merge sessions: full vitest runs per lane, mean (lanes that ran one) | 2.47 (42 of 47) | 0 (4 lanes) |
| gate output in the context per lane, median / max | 4.0 kB / 44 kB | 4.5 kB / — |
| share of carried tokens, all gates | < 1.5% | < 1% |

Work lanes rarely run the full suite; merge sessions used to run it two or three times and in the new window ran none (the four merge sessions left the suites to `lane-run merge`, or ran targeted tests). Gate output is bounded by `run-quiet`: **gates are a time cost, not a token cost** (§2a, §2b).

### 1f. The project chats (measured where local, otherwise out of reach)

From `~/.jjodel-lanes/board/scratch/chat-polls.tsv` (`polls.py`; 5 unparseable rows skipped):

| | base | new |
|---|---|---|
| polls / days / per day | 1 065 / 15.1 / 71 | 57 / 1.5 / 39 |
| lanes polled / chats | 324 / 25 | 18 / 4 |
| polls per lane, median / p90 / max | 2 / 7 / 21 | 2 / 8 / 14 |
| polls that found the lane still running | 205 (19%) | 25 (44%) |

New window by chat: C-2026-12-14-1317 20, C-2026-12-13-2245 15, C-2026-12-10-1316 15, C-2026-12-13-1850 7. The share of idle polls more than doubled (on 57 polls): lanes now run longer in wall time (§2a) and the chat polls at the same rhythm.

**Out of reach from this Mac:** the chats run on claude.ai; there is no local transcript, so their tokens, their context size per poll and whether a poll was triggered by a message from Alfonso or by the chat's own `/lane wait` are not recorded. The old report's 0.1 to 0.6 M per poll (its F9, inferred) cannot be re-measured. Open question 1.

### 1g. Fixed cost per lane (measured, `agg_fixed.py`; read where noted)

- First-call context: median **50.3k** (p10 47.0k, p90 54.5k) base, **51.3k** new. First-call context × calls = 47% of session tokens (base), 53% (new) (§1b).
- `CLAUDE.md` 44 942 bytes, auto-injected at every call: ~11.8k tokens, ~204 M in base (**10%**, inferred from bytes). `docs/PROTOCOL.md` (47 226 bytes) is not auto-injected: lanes read it on demand.
- Prompt median 5.1 kB; `injectedBytes` median 8.2 kB base, 7.9 kB new (prompt 4.5 kB new).
- Every lane session loads 63 skills, 17 plugins and 5 MCP servers of the `legal` plugin (`system/init` of P-2026-12-15-1122, read). Skill calls: 211 base, 17 new, **all project skills** (`log-entry` 148, `discovery-report` 65, `status-flip` 15 over both windows); **0 calls to a non-project skill**.
- How much of the injected governance a lane uses (rule numbers cited versus injected): **not measured**. The thinking blocks in the logs are empty, and citations in the final text do not show which rules shaped the work. Counting rule ids in the replies would measure the habit of citing, not use.

## 2. Time

### 2a. A lane's wall clock (measured, `agg_time.py`)

Work lanes, minutes:

| | base (n=177) | new (n=11) |
|---|---|---|
| span, first start to last event, median / p90 | 26 / 109 | 65 / 925 |
| session active, median / p90 | 20.5 / 59.3 | 43.4 / 149.9 |
| gates inside the session, median (share of active) | 3.7 (24%) | 15.0 (26%) |
| waiting for the chat or a GO (exit to next run), sum / median | 7 581 / — | 2 936 / 18.1 |
| ceiling gap, median / sum | 8.1 / 1 007 | 8.4 / 18 |

Merge sessions: base n=47 active median 22.7 min, gates 88% of it; new n=4 active median 8.1 min, gates 26%.

The chat's «20 then 29 min» is not reproduced: my figure is active session time per lane, summed over runs; the chat's method is not known. The new lanes are longer (43 against 20.5 min active), on 11 lanes: three are Phase 1 + Phase 2 lanes in one folder (RC-60 (3)), and P-2026-12-15-1032 alone ran four runs. Not yet measurable whether lanes got longer or the sample is.

The span p90 of 925 min is overnight waits: P-2026-12-14-0952 waited from a question at night to a resume the next morning (§3a).

**Deferred starts** (load above the limit): not recorded on disk. `lane-run start` exits 4 and writes nothing (`frontend/scripts/lane-run.mjs:600`, read); `chat-polls.tsv` has 0 rows mentioning a deferral. **Not measurable.**

### 2b. A direct merge's wall clock by gate (measured, `agg_direct.py`, `agg_treecache*.py`)

| minutes | base (n=123) | new (n=7) |
|---|---|---|
| outcome | 90 blocked, 33 green | 2 blocked, 5 green |
| wall, median / p90 | 9.9 / 21.5 | 23.7 / 61.0 |
| vitest after, median / sum | 3.7 / 572 | 7.8 / 96 |
| vitest before, median / sum | 3.4 / 569 | 8.9 / 72 |
| build, median / sum | 1.2 / 184 | 1.5 / — |
| typecheck (after; before) | 0.5; 0.4 | 1.0; — |
| incoming suite | 0.1 | 0.6 |
| rerun (RC-57) | — | 0.6 (5 merges) |
| checks | ~0 | ~0 |

The chat's «84 of 117 blocked before, 2 of 7 after» reads 90 of 123 and 2 of 7 here (window by first run, §0); the direction holds. Its «median gates 10 then 24 min» matches the wall medians above.

**Why the suites got slower.** Suite size is flat (18 530 → 18 791 tests). Summed file time of one before-suite ranges 23 to 92 min and its wall 5.0 to 18.8 min: the spread is load, not growth (measured). The scripts scope runs 1 425 to 1 447 tests, 15 to 18 min of summed file time, 3.1 to 4.2 min wall.

**Scripts-only scope (RC-59 (2))** applied to 2 of 7 (P-2026-12-15-0302, -1053, both harness-only merges); the other 5 changed files under `frontend/src/`. It applies when it can: the rest are product merges.

**What a result cache keyed by tree would have saved:**

| key | base: before-suites already measured | new |
|---|---|---|
| whole-tree sha | 0 of 121 | 0 of 7 |
| `frontend/` tree only | 99 of 121 (447 of 569 min) | 6 of 7 (63 of 72 min) |
| `frontend/` tree + `docs/` minus `docs/prompts/`, `docs/log-inbox/`, `docs/claude-code-log.md`, `docs/sessioni/` | 84 of 121 (403 min) | 5 of 7 (59 of 72 min) |

The whole-tree key never hits because every merge is preceded by a docs commit of its own prompt. The `frontend/`-only key is **unsafe**: scripts tests read live governance files (`frontend/scripts/gates/__tests__/decisionsQuery.test.ts:279`, `LIVE` resolves `docs/decisions.md`), which is exactly how P-2026-12-15-1053 went red (§2e). The third key is the one to judge: in the new window it would have skipped 59 of 72 before-suite minutes. The after-suite runs a merged tree no one measured before, so it does not hit; the incoming suite is already short. Whether the lane's own gates measured the same tree: lanes rarely run the full suite (§1e: 3 of 11 new, 24 of 177 base), and a lane's tree lacks the trunk commits made after its cut, so reuse from lanes is unlikely (inferred, not matched tree by tree).

### 2c. Load (measured from gate logs and `result.json`; one live snapshot)

- Lane concurrency is low. Over both windows, 139 direct-merge suites ran with no other lane job (median 3.8 min), 114 with one or two (median 3.7, p90 10.7), 7 with three or four. Hours by mean concurrency: 0 → 93 h, 1 → 54 h, 2 → 9 h, 3 → 1 h. Green direct merges per hour 0.19 / 0.28 / 0.44 at concurrency 0 / 1 / 2: **no fall in throughput is measurable**, because concurrency never exceeded 3.
- Snapshot at measurement time (8 cores, `sysctl hw.ncpu`): 1-minute load 6.84 at 13:50 with no suite running; **63.39 (5-minute 71.58) at 14:02** with only P-2026-12-15-1351's before-suite and this session running. One full suite alone drives the load three times above `MAX_LOAD = 20` (`lane-run.mjs:551`). Inferred from one snapshot: start admission and the RC-61 deferral key on the load the suite itself creates, so any start during any suite is deferred, and the RC-61 rerun waits for the after-suite's own load to decay.
- P-2026-12-14-1403's resolution text records loads of 75 to 380 during its reds.
- RC-61 load fields in `result.json`: no direct merge completed after 11:01 → **not yet measurable**.
- No board sampling of the load was found; load over time cannot be reconstructed before RC-61.

### 2d. The tree lock, RC-56 (measured, `agg_locks.py`, git first-parent line)

- Direct merges hold the lock from start to exit: 13.2 to 61.0 min in the new window (P-2026-12-14-1403 61 min, P-2026-12-14-1311 50 min).
- **Merge sessions started with `start` take no tree lock**: P-2026-12-14-1655, -1855, P-2026-12-15-1122, -1345 all merged in `~/jjodel-release` with no lock (RC-56 covers `lane-run merge` only; read).
- Trunk commits by another Prompt-ID inside a direct merge's lock: base 2 (`4796d8f2f` during P-2026-12-13-2242, chat C-2026-12-13-1850; `0c5565e48` during P-2026-12-14-0136, chat C-2026-12-10-1316); **new 1**: `a4b2a5a9f` «ratify R-TXT-120», 10:57:56, inside P-2026-12-15-1053's lock and during its before-suite (10:54:29 to 10:58:40). Owner chat inferred C-2026-12-13-2245 (the chat of P-2026-12-14-1858; the commit names none).
- Lock waits and refusals: `lane-run` exits 3 and records nothing → **not measurable** (already a ticket in the C-2026-12-13-1850 checkpoint).

### 2e. Blocked merges since 2026-12-14 (measured, read)

| merge | gate | cause | resolved by | RC-59 / RC-61 would pass it? |
|---|---|---|---|---|
| P-2026-12-14-1403 | vitest | new reds in `laneRunLock`, `ebnfDiagnostics`, `lowerBound`, `requiredParts` and others: 15 s timeouts at load 75 to 380 | Alfonso, 15:20, 16 min after exit 15:04 | RC-59 no (new reds by file). RC-61 likely not: his rerun at load ~10 still timed out. The slow-tests fix P-2026-12-14-1858 (merged 2026-12-15 10:44) might |
| P-2026-12-15-1053 | vitest, scripts scope | new reds in `decisionsQuery`, `docsDigest`: `HeaderParseError` on the R-TXT-120 row of `a4b2a5a9f`, committed under 1053's lock | chat C-2026-12-13-1850, 11:08; fixed by `ded7b1e36` 11:22 | No. Uncovered: a trunk commit during a held lock, plus tests that read live docs |

P-2026-12-14-0111 (base, the last merge before RC-59) was blocked and resolved by the chat. **Uncovered today:** a trunk commit while another Prompt-ID holds the lock (one of the two new blocks), and load created by the suite itself (the other).

## 3. Alfonso's interventions

### 3a. Where the harness waited for him or he acted (measured, read; `agg_people.py`, git reflog)

| class | base (15.1 d) | new (1.5 d) | median wait caused | removed by RC-57? |
|---|---|---|---|---|
| `resolve` by him (`resolved.txt` `by`) | 36 (35 direct, 1 session); chat 40 | 1 (P-2026-12-14-1403); chat 1 | 16 min (1403) | no |
| originating request (`request.md`) | 84 | 4 | — (his initiative) | not a wait |
| ratification or decision on an R- row (`docs/decisions.md`, rows dated in window) | 113 (106 ratified + 7 decided) | 10 (9 + 1) | see §3b | partly: rows carrying his words still need him for governance |
| provisional rows taken unattended | 65 | 1 | — | — |
| push of the trunk done outside `lane-run` | not measured | 4 of 7 pushes (see below) | 64 min (session merge 1122 → push 12:32) | no: RC-57 pushes only after a green direct merge |
| question parked (question → resume) | n=32, median 6, p90 18 min | n=2, median 553 min (one overnight, P-2026-12-14-0952) | | no |
| hard stop → resume | n=80, median 6, p90 62 min | — | | partly (ceilings: RC-60) |
| blocked → resume | n=2, median 731 min | — | | |
| Phase 2 fresh start after Phase 1 | — | p90 wait 180 min | | no |
| visual GO as a request | not separated | 0 seen | | yes (RC-57) |
| permission prompt | 0 (lanes run `bypassPermissions`, `system/init`) | 0 | — | n/a |
| veto | 0 | 0 | — | — |

**Pushes in the new window** (reflog of `origin/alfonso-frontend-jjtl`): 7. Three by `lane-run` (`result.json` `push.state: pushed`: P-2026-12-15-0302 03:17, -0338 03:57, -0959 10:22). Four by nobody's lane: 15:32 after the 1403 resolve; 17:56 after session merge 1655; 18:03 after decisions fix `1d8a7c194`; 12:32 after session merge 1122, 64 min after it. Inferred manual: `lane-run` pushes only from the direct worker on green (`pushAfterMerge`, single call site `lane-run.mjs:4356`, read). Two merges ran `--no-push` (1311, 1024).

**Checkpoints.** `docs/sessioni/sessione_2026-12-14.md:9,50`: the route-aware-slots merge waited overnight on Alfonso, merged by P-2026-12-15-0959. The final checkpoint of C-2026-12-13-1850 (`ff714aa4a`, `docs/sessioni/sessione_2026-12-13_harness_verified_gates.md`) has a «Decisions taken unattended (his veto)» section with three items and no wait figures: **RC-28 wait figures are not recorded in either checkpoint** (grep, read). The waits above are reconstructed from lane folders.

### 3b. Acceptance without inspection versus decisions (inferred from measured quotes)

Of the 113 base rows by Alfonso with a timestamp and quote: 87 carry a short yes-like quote (5 words or fewer), 7 a short other, 10 a long one, 10 none. **81 of 99 timestamped ratifications fall in same-minute batches** (largest batch 14 rows in one minute). No veto was ever exercised in either window. These are candidates for a digest with veto (inferred: the shape is acceptance, not inspection; the content of each row is not judged here). The 10 long quotes and the 7 decided rows are real decisions: model and cost (RC-38, RC-57 list), the scope of a harness change (RC-59, RC-60 levers chosen from a report), behaviour of the MODELS demo.

### 3c. What reaches him because a mechanism failed (measured, inferred)

- **Manual pushes, 4 of 7**: after his own `resolve` (1403), after two `start`-based merge sessions (1655, 1122) and after a docs fix. None of these is a decision: the trees were gated (session merges by their own gates) or the change was docs. Mechanism gap: `lane-run` pushes only from the green direct worker.
- **His one `resolve`** (1403) was a false red under load (§2e), not a product question.
- **Lock collision**: the 1053 block (resolved by the chat, but the commit that caused it was a ratification of his own row under another lane's lock).
- **Stale handoff**: 3 of 5 continuations refused (§1c); the chat sealed them by hand. This reaches the chat, not him.

### 3d. Digests (measured, read)

Unattended decisions since RC-25: 65 provisional rows in base, 1 in new, plus the checkpoint sections «Decisions taken unattended». Vetoes: **0** in both windows. Is the digest read? No local trace can tell: a reading in the chat leaves nothing on this Mac. Only a veto or an amendment would show; none has. **Not measurable** whether it is read; measurable only that it never changed an outcome.

## 4. Levers

Ranked by expected saving over the three budgets, on the figures above. «Who»: RC-25 = the chat can decide; Alfonso = on the RC-57 list (push, model/cost, his rows).

| # | Lever | Budget | Basis (figure) | Expected saving | Risk (check weakened, how it would show) | Size | Who |
|---|---|---|---|---|---|---|---|
| 1 | **Vitest result cache for the before-suite**, keyed by `frontend/` tree + `docs/` minus prompts, log inbox, log and checkpoints, + `package-lock.json` | time | §2b: 5 of 7 before-suites (59 of 72 min) new; 84 of 121 (403 min) base | 25 to 60 min a day at current rate; 40 to 80% of before-suite time | a test reading a file outside the key (env, `node_modules`, a docs folder excluded) passes from cache while the live run would fail: shows as an after-suite red with no matching before-red; mitigate by a 1-in-N live rerun comparing red sets | `lane-run.mjs` (worker before-suite), `docs/harness/gates.md`; one lane | RC-25 |
| 2 | **Lock respected by every trunk writer**: a pre-commit hook in `~/jjodel-release` refusing a commit whose Prompt-ID differs from the lock holder's, and `start`-based merge sessions taking the RC-56 lock | interventions, time | §2d: 3 commits under another lock since RC-56, 1 of the 2 new blocks; 4 lockless session merges in 1.5 d | 3 collisions in 16.6 days, at least one of them a blocked merge (each block: a resolve, a fix commit, a rerun of ~24 min) | a hook that misreads the lock refuses a legitimate commit (shows as a refused commit by the holder itself); a stale lock blocks every commit (needs the existing stale-lock rule) | a hook script, `lane-run.mjs` (`start` for merge lanes), `.claude`/git hooks install; one lane | RC-25 (harness), Alfonso only if the hook touches his manual commits |
| 3 | **Full-suite semaphore and a load limit net of our own suite**: one full suite at a time machine-wide; admission and RC-61 read load minus the running suite's expected share, or count running suites | time, interventions (false reds) | §2c: one suite = load 63 on 8 cores, limit 20; §2e: 1403 timeouts at 75 to 380, his only resolve | removes the load-made reds (1 of 2 new blocks, the one that reached Alfonso); waits replace reruns | serialised suites lengthen merges when two arrive together (at measured concurrency ≤ 3, ≤ 1 suite wait, 4 to 9 min) | `lane-run.mjs` (`MAX_LOAD`, admission, RC-61 wait), `run-quiet.mjs`; one lane | RC-25 |
| 4 | **Automatic handoff: record which condition failed, and stage untracked new files of the lane** | interventions (chat), time | §1c: 3 of 5 continuations refused, 8 to 9 min of chat each; one condition is «no untracked file», which a Phase 1 report is until the final commit (the predecessor of this session staged its report to pass it, read in the handoff) | 2 of 3 refusals turned automatic (inferred); ~8 min per continuation | staging a file the lane did not mean to commit: the continuation's commit uses `git commit -- <paths>` (RC-17), so it would not reach the trunk | `lane-run.mjs:2175-2179`; less than a lane | RC-25 |
| 5 | **`lane-run` pushes after `resolve` and after a session merge with green gates** | interventions | §3a: 4 of 7 pushes manual, one 64 min after the merge | 2 to 3 manual pushes a day | a push of a tree whose session gates were not the RC-59 gates: shows as a red on the trunk after push; keep it to resolves with `Outcome: done` and recorded gates | `lane-run.mjs` (`resolve`, session merge exit); less than a lane | **Alfonso** (push is on the RC-57 list) |
| 6 | **Trim the fixed prefix**: move more of `CLAUDE.md` into the subdirectory files or `docs/PROTOCOL.md`; turn off plugins unrelated to jjodel for lane sessions | tokens | §1g: `CLAUDE.md` 10% of tokens; skills/plugins 3 to 6% (inferred), 0 non-project skill calls | halving `CLAUDE.md`: ~5%; plugins off: 3 to 6% (inferred, size per call not logged) | a rule no longer loaded when needed: shows as a regression of the kind the rule guards; plugins off is reversible per session | `CLAUDE.md` + `AGENTS.md` regen (governance); user settings for plugins | **Alfonso** (governance text with his rows; his user config) |
| 7 | **Digest with veto for batch ratifications** | interventions | §3b: 87 of 113 short-yes quotes, 81 of 99 in same-minute batches, 0 vetoes | most of ~7 ratifications a day become a digest line | a row he would have vetoed passes for days: shows as a later amendment; the revocability of RC-25 bounds it | `docs/PROTOCOL.md`, RC-26/RC-57 rows; less than a lane | **Alfonso** |
| 8 | **Lane-exit notification instead of chat polls** (old lever 5) | chat tokens, interventions | §1f: 44% of new polls found the lane running (25 of 57) | ~45% of polls; tokens not measurable (§1f) | a lost notification leaves a lane unnoticed: keep a slow poll as fallback | `lane-run.mjs` exit hook, `lane` skill | RC-25 |
| 9 | **Close the light-tier trial** or route conflict merges through `lane-run merge` so it can draw | tokens (small) | `tier-trial.json` absent: the 4 conflict merges ran via `start` (`Lane: full (merge…`), so `merge` never fell back to a session; 0 draws | old estimate ~5% of lane weight for merges; merge sessions are 3.5 M median, 4 in 1.5 d | closing gives up the saving; routing changes how conflict merges start | `lane-run.mjs` `tierRule` or the merge template; less than a lane | **Alfonso** (model/cost) |
| 10 | **Finer RC-58 key**: hash of the cited window or quote-present + enclosing function hash | tokens (small) | §1d: 12 of 16 stale findings keep their quote; 0 draws in 4 starts | a few k tokens per start; mostly makes the 20 checks reachable | a finding whose meaning changed with its line intact is injected as verified: shows as a `contradicts` in `cache-check.json` | `frontend/scripts` findings tool, `lane-run.mjs` injection; one lane | RC-25 |

Not levers on this evidence: a concurrency cap by throughput (concurrency never exceeded 3, no fall measurable, §2c; lever 3 covers what load does); more in the handoff's read windows (they are respected but re-read, §1c: an instruction cannot be measured to help on 4 runs); a failures-only reporter (gate output < 1.5% of tokens).

### 4.1 The three I would do first

1. **Lever 2, the lock for every trunk writer.** It closes the only block class that neither RC-59 nor RC-61 covers, it is the cheapest change, and each collision today costs a resolve, a fix commit and a rerun; it also makes the lock waits recordable (the open ticket).
2. **Lever 1, the before-suite cache on the safe key.** The largest time item measured: 59 of 72 before-suite minutes in the new window, 403 in base. The safe key exists and is computable from git alone.
3. **Lever 3, the suite semaphore with a load measure net of our own suite.** The other block class (load-made timeouts), the one that reached Alfonso, and the reason starts are deferred during any suite; it also makes RC-61's wait meaningful.

Lever 4 is small enough to ride with lever 3 in the same harness lane.

### 4.2 What to measure in two weeks

- Before-suite minutes per direct merge and the cache hit rate; for the 1-in-N live reruns, the red sets of cache and live identical in every case.
- Trunk commits under another Prompt-ID's lock: 0; lock refusals and waits now recorded, with their durations.
- Direct merges blocked by vitest with new reds that pass the isolated rerun, against `result.json` load fields: target 0 load-made blocks; `resolve` by Alfonso: target 0 for load.
- Ceiling continuations: share automatic (target ≥ 4 of 5), the failed condition when refused.
- Repeat §1a, §2a, §2b with the commands in §0.1 on the window 2026-12-15 to 2026-12-29: the new window will then carry rates, not directions.

## 5. Risks of this analysis

- The new window has 22 lanes; every `new` figure is a direction. Medians on 4 to 7 items move with one lane.
- Lane kind comes from the `Lane:` header; Phase 1 and Phase 2 sharing a folder (RC-60 (3)) lengthen a «lane» against the base, where they were often separate.
- Load is known from one live snapshot and from resolution texts; before RC-61 it was not recorded.
- Manual pushes are inferred from the reflog and the single call site of `pushAfterMerge`; a push by another tool would look the same.
- Owner chat of `a4b2a5a9f` is inferred.
- Attributed tokens split a call's context growth by bytes; a large result with few tokens (e.g. JSON) is over-weighted.
- The tree-cache figures assume the vitest outcome depends only on the keyed files; that is the hypothesis lever 1 must verify, not a measured fact.

## 6. Decisions taken (unattended, RC-25)

1. Window `new` starts at the first run at or after 2026-12-14 02:00 UTC (method change, §0).
2. Lane kinds by the old rule; this lane and the running direct merge P-2026-12-15-1351 excluded.
3. Active session time per lane used for lane duration; the chat's figures are not reproduced and are reported as such.
4. The report was staged at the first ceiling so that the automatic seal would not refuse an untracked file.

## 7. Decisions awaiting Alfonso (RC-26 as amended by RC-57)

1. Lever 5: `lane-run` pushes after a resolve with `Outcome: done` and after a session merge with recorded green gates.
Recommended: yes, for resolves of load-made reds and session merges only, measured on the next ten.
2. Lever 9: close the light-tier trial, which cannot draw as merges are started today.
Recommended: close it and record the trial as not measured; reopen only if conflict merges move to `lane-run merge`.
3. Lever 6 (plugins part): turn off unrelated plugins for lane sessions.
Recommended: yes for lane sessions only; measure the first-call context before and after.
4. Lever 7: a digest with veto for short ratifications of rows a gate verified.
Recommended: decide on the next batch of ratifications, as a trial for two weeks.

## 8. Open questions

1. Are chat polls started by the chat alone or after a message from Alfonso? Not recorded locally; it decides whether lever 8 saves his attention or only chat tokens.
2. Which of the six conditions refused the three automatic handoffs (§1c)? Not recorded; lever 4 would record it.
3. Does a vitest outcome depend on anything outside the safe key (environment, `node_modules`, time)? Lever 1's live reruns answer it.
4. Is the digest read? No trace on this Mac (§3d).

```findings
{"id":"P-2026-12-15-1350#F1","hypothesis":"Start admission and the RC-61 rerun compare the 1-minute load with a fixed limit of 20, which one full suite alone exceeds on this 8-core Mac","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"5517668d628313f416cc2654ea7357de946b7d92","lines":"551"}],"depends_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"5517668d628313f416cc2654ea7357de946b7d92"}],"quote":"const MAX_LOAD = 20;"}
{"id":"P-2026-12-15-1350#F2","hypothesis":"A start deferred on load writes nothing, so deferred starts cannot be counted","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"5517668d628313f416cc2654ea7357de946b7d92","lines":"600"}],"depends_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"5517668d628313f416cc2654ea7357de946b7d92"}],"quote":"nothing was written, the same start can be retried"}
{"id":"P-2026-12-15-1350#F3","hypothesis":"The automatic handoff tests six conditions and writes one refusal message for all of them, one condition being no untracked file in the tree","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"5517668d628313f416cc2654ea7357de946b7d92","lines":"2175-2179"}],"depends_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"5517668d628313f416cc2654ea7357de946b7d92"}],"quote":"refuse('automatic handoff needs current Session/Head, a matching binary diff and no untracked files; inspect and seal manually');"}
{"id":"P-2026-12-15-1350#F4","hypothesis":"lane-run pushes the trunk only from the direct-merge worker, so pushes after a resolve or a session merge are manual","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"5517668d628313f416cc2654ea7357de946b7d92","lines":"4356"}],"depends_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"5517668d628313f416cc2654ea7357de946b7d92"}],"quote":"res.push = pushAfterMerge(plan, f);"}
{"id":"P-2026-12-15-1350#F5","hypothesis":"Scripts tests read the live docs/decisions.md, so a vitest result cache keyed on frontend/ alone is unsafe","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/gates/__tests__/decisionsQuery.test.ts","blob":"29f8c829523d006831d56f9398e22d9a40df931e","lines":"279"}],"depends_on":[{"path":"frontend/scripts/gates/__tests__/decisionsQuery.test.ts","blob":"29f8c829523d006831d56f9398e22d9a40df931e"}],"quote":"const LIVE = resolve(GATES, '..', '..', '..', 'docs', 'decisions.md');"}
{"id":"P-2026-12-15-1350#F6","hypothesis":"A before-suite cache keyed by frontend tree plus governance docs would have skipped 5 of 7 before-suites (59 of 72 min) in the new window and 84 of 121 (403 min) in the base","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/scripts/gates/__tests__/decisionsQuery.test.ts","blob":"29f8c829523d006831d56f9398e22d9a40df931e","lines":"279"}],"depends_on":[],"quote":"const LIVE"}
{"id":"P-2026-12-15-1350#F7","hypothesis":"87 of 113 base-window rows by Alfonso carry a short yes-like quote and 81 of 99 timestamped ratifications fall in same-minute batches, with no veto","outcome":"holds","kind":"measured","rests_on":[{"path":"docs/decisions.md","blob":"3197e20aa9d6557cd93e0f1060dad12d7cfe9d70","lines":"1-9053"}],"depends_on":[],"quote":"ratified by Alfonso"}
{"id":"P-2026-12-15-1350#F8","hypothesis":"Trimming CLAUDE.md is a token lever of about 10%: it is injected in every call of every lane session","outcome":"partly","kind":"inferred","rests_on":[{"path":"CLAUDE.md","blob":"41d85847ba6dac6e40def410add4fadd8cc001af","lines":"1-754"}],"depends_on":[],"quote":"NON-NEGOTIABLE RULES"}
```

