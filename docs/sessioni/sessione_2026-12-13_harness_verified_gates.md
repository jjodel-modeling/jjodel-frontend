# Chat C-2026-12-13-1850: harness gates reconsidered, RC-57 and the discovery cache RC-58 (2026-12-13 16:54 to 23:55)

Front `harness`. Opened by Alfonso (16:54, his words: vorrei riconsiderare alcune decisione prese per l'harness di jjodel). 17:00: remove every request to him for what a gate or an agent already verified; 18:24 agreed to the list and asked about a cache of discoveries; 18:50 `/lane auto`; 22:26 yes to a measurement lane on time and token cost.

## State at the end

- Trunk and origin: pushed by the chat on his yes at 21:33 (`c8bc4c589`) and 22:44 (`4796d8f2f`); the other chat's merge `a51cfb32b` (elk-routes-drop) and the measurement prompt `528b9c3cb` came after and wait for a push.
- RC-57 (decided by Alfonso): no request to him for what is already verified. Push of lane branches and of the trunk by `lane-run` after a green direct merge; critical-zone go-ahead by default; governance changes accepted when cited by a row with his words; deletion of tracked files; visual GO only sampled. Still his: push to `main`/release, cost beyond RC-38, untracked deletions, `auto/` branches; amending his R- rows goes to the digest with veto.
- RC-58 (decided by Alfonso): discovery findings keyed by git blob sha of the files they rest on and declare; stale on any change; inferred or dependency-less findings never reused; Phase 1 never skipped until 20 sampled checks (1 lane in 4) say otherwise. Inert until the first report writes `docs/discovery/index/`.
- Measurement P-2026-12-13-2230 done (report `d63edc190` on `harness-perf-measure`, merge pending): 14 days, 2 081 M context tokens; 87 of 119 direct merges blocked, half with no new red; fresh sessions after ceilings hold 27% of lane tokens; 136 min/week of full suite on merges with no `frontend/src` file, 0 reds caused; 21% of chat polls idle; light tier on merge sessions saves about 5% of lane weight.
- Alfonso, 23:40 («si procedi»): lane P-2026-12-13-2345 (vitest and check:docs against the receiving tip's reds, scripts-only scope for merges without `src/`, light tier on merge sessions as a 20-merge trial) running since 23:50 in `~/jjodel-w-mergegates` (`harness-merge-gates`, prompt commit `8669543c7`); lane P-2026-12-14-0010 (ceilings continue without the chat, read windows in handoffs, Phase 2 always fresh) waits for the 2345 merge, renumbered from 2350 after an ID collision with another chat (`6d6e5ded4`).

## Done

| Lane | Prompt | Result |
|---|---|---|
| RC-57 in lane-run (push, critical zone, governance, rotation, isolated rerun, load admission) | P-2026-12-13-1855 (one ceiling) | `cb38cc938`, `dc29cd5e1`; merge P-2026-12-13-2047 `53c965c72` |
| Discovery cache, Phase 1 | P-2026-12-13-1856 | report `6ccc0a5bf` |
| Discovery cache, Phase 2 (two ceilings) | P-2026-12-13-1856 | `81c899b15`, `d58ba3015` (RC-58); direct merge P-2026-12-13-2216 `504892201`, blocked on baseline reds, resolved by the chat |

## Decisions taken unattended (his veto)

1. Adopted the 1856 Recommended (RC-25): one index file per report, Phase 1 skip off, sampling 1 in 4.
2. 1856 committed with full vitest red only on load timeouts it could not confirm green at load 300-518; the merge showed the same six red files as the trunk.
3. GO on merge 2047 without visual scenes (scripts and docs only, smoke 3001 HTTP 200).

## Open

1. The first automatic push never fired: the direct merge is blocked whenever the trunk carries reds (requiredRepeats, load timeouts, `check:docs` B). Gates must compare against the trunk baseline, not absolute green. Likely first lever of P-2026-12-13-2230.
2. The chat committed `4796d8f2f` (Front line on its own Phase 2 prompt, Check E) while chat C-2026-12-10-1316 held the RC-56 lock; their merge landed on top unharmed. Rule now: lock check and commit in one script that aborts.
3. Push pending for everything after `4796d8f2f` (other chats' merges, `528b9c3cb`, `8669543c7`, `6d6e5ded4`).
4. Machine load reached 600+ twice from concurrent full suites; RC-57 admission gates only lane starts.
5. Worktrees of this chat to remove when merged: `~/jjodel-w-verifiedgates`, `~/jjodel-w-disccache`, `~/jjodel-w-perfmeasure`, later `~/jjodel-w-mergegates`.
6. RC-56 lock waits are not recorded by lane-run (report §2): add a record if the lock keeps costing time.

## Lessons

A Phase 2 resumed in the discovery session hit the ceiling in five minutes; start Phase 2 fresh. Count commits ahead with `git rev-list --count`, not the trunk's first-parent log (the chat said 5, they were 17).

---

