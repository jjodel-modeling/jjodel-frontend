# Ratification digest with veto: the RC-66 trial

Written 2026-12-15 by P-2026-12-15-2330, from lever 7 of `docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md`
(§3b: of 113 rows by Alfonso in 15 days, 87 carry a short yes-like quote, 81 of 99 timestamped ratifications fall in
same-minute batches, no veto in either window). The decision is RC-66 of `docs/decisions.md`; the clause is in P16 of
`docs/PROTOCOL.md`. `docs/digest/README.md` describes the generator; this file describes the trial.

## The rule

From 2026-12-16 to 2026-12-29, both days included, a row that

- (a) a lane or the chat wrote as provisional,
- (b) is covered by a gate that passed (tests, a mutation bench, a visual check by the chat) named in the row or in its
  log entry, and
- (c) is not on the list that stays Alfonso's: push to `main` or a release branch; model, effort and cost beyond
  budget (RC-38); `auto/` branches (RC-37); deletion of untracked files or persisted data; what the MODELS demo shows;
  the amendment of a row he decided in his own words beyond a short yes,

is no longer brought to Alfonso one by one. It stays `provisional, unattended` and enters the next **digest**: one
message from the chat, at most once a day and at each checkpoint, listing the rows by consequence, the three most
consequential first, one line each with the evidence class and what a veto would undo. Silence for 48 hours after the
digest ratifies the row: the chat rewrites its header as ratified by digest, with the digest's date. A veto reverts the
row (on the lane's branch before its merge, a lane of its own after it) and opens a ticket. A row of list (c) never
enters a digest. A row the chat cannot place under (b) or (c) is asked one by one, and the digest says why.

Rows dated before 2026-12-16 keep RC-25 as written: the chat may list them in a digest, but the 48 hours do not
ratify them.

## Header shape

The chat replaces `provisional` with `ratified by digest <date>` and keeps the other fields:

```
- **R-X-7** (2026-12-16, ratified by digest 2026-12-17, unattended, evidence: measured, verified: agent, reversible: trunk): **Title.** ...
```

`frontend/scripts/gates/docs-digest.ts` reads the field as the row's digest date (`ratifiedByDigest`), and the row as
ratified. It refuses, with exit 2 of `npm run docs:digest`: the field without exactly one date `YYYY-MM-DD` after it
(`ratified by digest`, `ratified by digest2026-12-17`, `ratified by digest 2026-12-17 by Alfonso`), the field together
with `provisional`, and a digest date before the row's date. No row of the register carried the field before the trial;
the register parsed byte-identical before and after the change (1073 rows).

## The generator

`npm run docs:digest -- --date <day>` on a day from 2026-12-16 adds a section `## Awaiting digest ratification (RC-66)`
before the hand-written part: the provisional unattended rows dated from 2026-12-16 up to the day (never after
2026-12-29), lowest confidence first, and one line `Ratified by digest so far: <n>.` The chat starts the digest message
from that list and drops the rows of list (c) and those without a gate under (b).

## How the trial is measured

At each checkpoint and at the end, from the register and the digests of `docs/digest/`:

- rows ratified by digest: the count of `ratified by digest` headers dated in the window;
- vetoes: rows reverted after a digest, each with its ticket and the class of the decision;
- rows still asked one by one, and why: list (c) by item, no gate under (b), or other;
- time from a row to its digest, and from the digest to the ratification (48 hours expected).

At 2026-12-29 the chat writes the result as a decision row: keep the rule (no veto, or vetoes the 48 hours caught),
change it (a veto on a row of a class the list should have held, with that class named, as RC-28), or end it.

## Measures

The compact profile of RC-65 (`~/.jjodel-lanes/compact.json`, written 2026-12-15 22:30:41), measured read-only on
2026-12-15 23:00 from `~/.jjodel-lanes/<Prompt-ID>/runs.jsonl` and `log.jsonl`. For each run: the first `system/init`
after the run's `logFrom` offset (skills, plugins, MCP servers) and the `usage` of the first assistant message after
it (first-call context = input + cache read + cache creation). Before: the ten lanes with a Claude session started
before 22:30. After: every lane whose last `runs.jsonl` line records `compact`. A resume run carries its conversation,
so the medians are over the fresh-context runs (start, merge, fresh); the all-runs medians are given beside them.

| | lanes | runs (fresh) | skills | plugins | MCP servers | first-call context, median of fresh runs | range | all runs |
|---|---|---|---|---|---|---|---|---|
| before (P-2026-12-15-1235 to -1645) | 10 | 19 (17) | 63 | 17 | 5 (5 to 14) | 54 414 | 48 619 to 64 440 | 56 306 |
| after (P-2026-12-15-2242, -2257, -2330) | 3 | 4 (3) | 40 | 7 | 0 (0 to 9) | 52 611 | 51 624 to 56 469 | 54 540 |
| difference | | | -23 | -10 | -5 | **-1 803 per call (-3.3 %)** | | -1 766 |

Three lanes ran with the profile, the threshold of the prompt, so the figure is given; it is a direction, not a rate.
The spread inside the before group (15.8k) is nine times the difference, because the first call also carries the
prompt and the blocks `lane-run` injects, 13k to 37k bytes per lane. The single pair of RC-65 gave -3 154. The nine MCP
servers of P-2026-12-15-2330 are the claude.ai connectors, which the profile does not touch. A better measure
subtracts the first user message's tokens from each first call; it needs ten lanes after the profile.
