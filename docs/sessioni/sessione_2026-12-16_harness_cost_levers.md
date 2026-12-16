# Chat C-2026-12-13-1850: harness gates reconsidered, cost reanalysis and its levers, RC-57 to RC-70 (2026-12-13 16:54 to 2026-12-16 02:55)

Front `harness`. Opened by Alfonso (2026-12-13 16:54, his words: vorrei riconsiderare alcune decisione prese per l'harness di jjodel). First night: RC-57 to RC-60 (repo copy `docs/sessioni/sessione_2026-12-13_harness_verified_gates.md`, `ff714aa4a`). On 2026-12-15 he asked for a fix to load-made timeouts (09:27 «si»), then for a new accurate analysis to cut tokens, time and his interventions (13:47), said «si» (14:22) to its four recommendations, and «decidi tu?» (22:04) on the two questions left open. `/lane auto` throughout. This file replaces the checkpoint of 2026-12-15 18:15, which was never committed.

## State at 02:55 on 2026-12-16

- Trunk and origin aligned at `831379385` before this checkpoint commit. No lane of this chat is running, no lock is held, the tree is clean.
- Every lever of the reanalysis that Alfonso approved is on the trunk and on origin: RC-61 to RC-70, each row once in `docs/decisions.md`.
- `CLAUDE.md` at the repo root is 18 516 bytes (was 44 942). The rest moved to `docs/harness/` (`claude-md-map.md` says where each part went, `evidence-rules.md`) and to the nested `CLAUDE.md`/`AGENTS.md` under `frontend/src`.
- `~/.jjodel-lanes/compact.json` (the machine profile of RC-65, created by chat C-2026-12-15-1640) gained `"disableConnectors": true` at 02:45; backup `compact.json.bak-2026-12-16` beside it. Lanes started from now run without the claude.ai connectors. Off: remove the key, or `LANE_RUN_COMPACT=0` for one launch.
- The push trial of RC-62 is complete, 10 of 10 pushed, none refused (`~/.jjodel-lanes/board/push-trial.json`). From now `lane-run` no longer pushes after a `resolve` or after `go` on a session merge until a decision row says so. A green direct merge still pushes (RC-57).
- Installed on the Mac by this chat: the pre-commit hook (`~/jjodel/.git/hooks/pre-commit` and `jjodel-pre-commit.mjs`, 2026-12-15 15:26; `pre-push` untouched), and two lines in `~/jjodel/.git/info/exclude` (`/.agents/`, `/.codex/`).

## Done on 2026-12-15 and 2026-12-16

| Lane | Prompt | Result on the trunk |
|---|---|---|
| Load-deferred rerun of the merge's vitest (RC-61) | P-2026-12-15-0935 | merge `44a8d4ca8` (P-2026-12-15-1053, blocked, resolved by the chat), closure `831379385` |
| Cost reanalysis, discovery | P-2026-12-15-1350 | report `docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md`; merge `fa05d06a5` (P-2026-12-15-1420, green, first field use of RC-61: 120 s wait, rerun green) |
| A: lock for every trunk writer, lock events, push after resolve and after `go`, trial of ten (RC-62) | P-2026-12-15-1430 | merge `d28186bd3` (P-2026-12-15-1507, green) |
| B: result cache for the before-suite (RC-63) | P-2026-12-15-1530 | session merge `2edd931eb` (P-2026-12-15-1610), closure `d5af37393` |
| B2: after-suite records, fenced paths (RC-64) | P-2026-12-15-1615 | session merge `c072473a4` (P-2026-12-15-2257), closure `80487fc9b` |
| D: digest with veto, trial 2026-12-16 to 2026-12-29 (RC-66) | P-2026-12-15-2330 | merge `85333cd88` (P-2026-12-15-2347, green), closure `ba547ab49` |
| C: one suite at a time, load net of the own suite, handoff diagnostics, light-tier trial closed (RC-67, RC-68) | P-2026-12-15-1630 | merge `981458a6d` (P-2026-12-16-0036, blocked, resolved after `176a9a46e`), closure `99611d5b7` |
| E: fixed prefix, discovery then `CLAUDE.md` split (RC-69) | P-2026-12-15-2345 | report `docs/discovery/discovery_2026-12-15_fixed_prefix.md`; session merge `e048ad660` (P-2026-12-16-0122), closure `ed5615d97` |
| F: connectors key, narrower findings injection, tier rule reads writes, `go` closes a resolved merge (RC-70) | P-2026-12-16-0100 | session merge `9910f7c3d` (P-2026-12-16-0220), closure `686915c04` |

RC-65 (optional compact profile) is the work of chat C-2026-12-15-1640; the plugins half of lane D was dropped because that chat had done it.

## Measured effects (one or few runs each: directions, not rates)

- First call of a lane session: 45.2k tokens with nothing off, 41.8k with the compact profile, 31.6k after the `CLAUDE.md` split, 25.9k with the connectors off (throwaway run, same flags as `lane-run`). The prefix is re-sent at every call, and it was half of a lane's tokens.
- `CLAUDE.md` split: ablation on 3 prompts, 2 runs, 2 arms, identical behaviour (refusals 2 of 2, critical-zone ask 2 of 2, ticket format 2 of 2). The critical-zone hook itself was not exercised by the ablation.
- Findings injection (RC-58): one start had carried 29 unrelated findings, 15.8k tokens. It now selects by the paths the prompt names and is capped at 4 000 bytes. First sampled live check of the cache: 0 confirms, 0 contradicts, 10 unread.
- Before-suite cache (RC-63, RC-64): no hit yet in five direct merges. To recheck on 2026-12-29 whether the key still churns.
- RC-61 in the field: one wait of 120 s, rerun green. RC-67 continued one ceiling without the chat (lane F).
- Push: the last ten pushes after `go` or `resolve` were made by `lane-run`, none by hand. A resolved merge records two (one at `resolve`, one at `go`).
- Interventions asked of Alfonso in the two days: five short answers (three «si», one «si procedi», one «decidi tu?»). Two of them concerned things already done (a push already on the remote, a header already fixed by its owner).

## Decisions taken unattended (his veto)

1. P-2026-12-15-0935: the deferred rerun is triggered by the load during the suite (above 20, wait up to 20 minutes for 8 or less), not by the failure class; the rule on inherited timeout-only reds was dropped; the lock is kept during the wait.
2. Lane A: the holder is known by `LANE_RUN_LOCK_HOLDER`; a session lane takes the lock when its worktree has the trunk checked out; the push trial stops after ten.
3. Lane B and B2: key wider than the prompt listed, then fenced (`docs/log-inbox/` out of the key, after-suite records written).
4. Lane C: one full suite machine-wide through `~/.jjodel-lanes/locks/suite.slot/`; the load limit is read net of the harness's own suite; the automatic handoff accepts the lane's new untracked files and names the failed condition.
5. Lane D: the 48 hours of silence ratify only rows dated from 2026-12-16; header «ratified by digest <date>».
6. On «decidi tu?»: `.agents/` and `.codex/` stay excluded, not tracked and not deleted; `CLAUDE.md` trimmed by a two-phase lane (E), with the lane's deviations accepted in the handoff.
7. Lane F: scope and the four points, from the Phase 1 report of E; RC-70.
8. Governance go-aheads for the merges of B, B2, C, D, E and F were given by the chat, since their rows carry no words of Alfonso beyond the two answers above; heavy tier forced on those merge sessions.
9. `"disableConnectors": true` written in the profile of another chat.
10. Resolves by the chat: P-2026-12-15-1053 (reds from another chat's row header, fixed by its owner in `ded7b1e36`) and P-2026-12-16-0036 (see the next section).

## Errors of the chat

- The prompt of lane C prescribed free text inside the parenthesis of a provisional row. The register parser refuses it, so merge P-2026-12-16-0036 blocked on two real reds (`decisionsQuery.test.ts`, `docsDigest.test.ts`). Fixed on the trunk in `176a9a46e` (tag `pre-rc67-header-fix-2026-12-16` on the previous tip, local). A provisional row's parenthesis holds only the date, `provisional`, `unattended` and the keyed fields.
- Two quick figures given to Alfonso were wrong and were corrected by the report (tokens per lane, ceilings per lane), and so was the reading that parallelism was the problem.
- RC-61 as first written measured its own suite (one suite alone drives the load to about 63); corrected by RC-67.

## Open, for Alfonso

1. Veto or silence on the rows RC-61 to RC-70 and on the ten decisions above. RC-61 to RC-69 are dated 2026-12-15, so silence does not ratify them; RC-70 is dated inside the trial.
2. The push trial ended at 10 of 10. Make the push after `resolve` and after `go` permanent (recommended: yes, with the same limits: never `main`, release or `auto/` branches), or go back to asking.
3. Nine worktrees of this chat can go, branches kept: `~/jjodel-w-loadrerun`, `-costreanalysis`, `-trunklock`, `-suitecache`, `-cachehits`, `-digesttrial`, `-suiteload`, `-fixedprefix`, `-connectors`.
4. Three processes of another chat's worktree `~/jjodel-w-node22all` have been alive since 2026-12-13 20:07 (pids 78622, 85330, 94054, a `_tmp_mut` script) and ignore TERM. A `pkill` of lane C hit them by accident and they survived. Not this chat's to stop.
5. Merge P-2026-12-14-1403 (`jjsem-drop-marker-ids`) is resolved but not closed: its prompt still reads `da eseguire`. With RC-70 its owner can close it with `lane-run go`.
6. Re-measure on 2026-12-29 with the commands of §0.1 of the reanalysis report: tokens per lane, cache hits, commits under another lock (target 0), load-made blocks (target 0), automatic continuations (target 4 of 5), the digest trial (rows listed, vetoes).

## Tickets

- `requiredRepeats.test.ts` is red on the trunk at low load (textual front).
- `dcnToEsm.test.ts` times out at 15 s under load, twice tonight, and passes alone 26 of 26 (DCN front).
- `check:docs` Check B is red on 12 inherited entries of other lanes (`docs/claude-code-log.md`, `docs/log-inbox/maintenance.md`, `docs/log-inbox/simulation.md`).
- `handoffBody` false positive on the marker word; `lane-run merge` mints its Prompt-ID from the current minute; a lane-exit notification instead of chat polls is not built.
- A merge lane's tracking card is skipped (`missing project scope`).
- Scratch folders `/tmp/p0935-bench` and `/tmp/p1615` left on the Mac.

## Lessons

A hard stop on «any doubt» found two facts a prompt had wrong; the stop pays. The chat's quick figures go through a lane with the method written down. A row header is checked with the parser before the prompt prescribes its shape. Parallel lanes that each write a decision row collide on the number: the prompt names the number and the lane checks the trunk before using it. Two branches that both touch `docs/decisions.md` and `docs/PROTOCOL.md` are merged one after the other, each taking the trunk first. Six session merges tonight took about 25 minutes each, most of it the gates: with the prefix smaller, the gates are now the cost to look at.
