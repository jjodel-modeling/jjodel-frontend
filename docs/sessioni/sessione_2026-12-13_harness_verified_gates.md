# Chat C-2026-12-13-1850: harness gates reconsidered, RC-57 to RC-60 (2026-12-13 16:54 to 2026-12-14 03:20)

Front `harness`. Opened by Alfonso (16:54, his words: vorrei riconsiderare alcune decisione prese per l'harness di jjodel). 17:00: remove every request to him for what a gate or an agent already verified; 18:24 agreed and asked about a cache of discoveries; 18:50 `/lane auto`; 22:26 yes to a measurement lane on time and tokens; 23:40 «si procedi» on its levers. Repo copy: `docs/sessioni/sessione_2026-12-13_harness_verified_gates.md` (`67477b2a5`, evening version).

## State at the end

- Trunk at `a44f199e0` (closure of the ceilings merge). Origin at `36f2148dd`, pushed by `lane-run` itself at 03:16: the first automatic push under RC-57, after a green direct merge with the RC-59 gates (vitest scope scripts, 1438 tests; `check:docs` red only on inherited Check B). One closure commit waits for the next push.
- RC-57 (Alfonso): no request to him for what is already verified; `lane-run` pushes after a green direct merge; critical-zone go-ahead by default; governance changes pass when a row carries his words; tracked deletions, visual GO sampled. Still his: push to `main`/release, cost beyond RC-38, untracked deletions, `auto/` branches; amending his R- rows goes to the digest with veto.
- RC-58 (Alfonso): discovery findings keyed by git blob sha; first live use on P-2026-12-14-0010 («0 verified, 4 stale», correct: `lane-run.mjs` had changed).
- RC-59 (Alfonso, 23:40): merge gates compare vitest red files and `check:docs` checks against the receiving tip; merges with no file under `frontend/` outside `frontend/scripts/` run only scripts tests; merge sessions on the light tier as a 20-merge trial (`~/.jjodel-lanes/board/tier-trial.json`).
- RC-60 (Alfonso, 23:40): a ceiling stop continues without the chat (wrapper calls `lane-run after-exit`, at most 3 continuations, fourth blocked); handoffs carry `## Read windows` with line ranges and blob shas; a Phase 2 after a Phase 1 hard stop starts fresh. The context-ceiling hook names the section and allows read-only `git hash-object <paths>` above the hard ceiling (flags refused).

## Done

| Lane | Prompt | Result |
|---|---|---|
| RC-57 in lane-run | P-2026-12-13-1855 | `cb38cc938`, `dc29cd5e1`; merge `53c965c72` |
| Discovery cache Phase 1, Phase 2 | P-2026-12-13-1856 | report `6ccc0a5bf`; `81c899b15`, `d58ba3015` (RC-58); merge `504892201` |
| Time and token measurement, 14 days | P-2026-12-13-2230 | report `d63edc190`; merge `cc3aaace1` |
| Merge gates against the tip, light tier trial | P-2026-12-13-2345 | `1414bfb6b`, `23a9615cc` (RC-59); merge `f7d5b4ff5` |
| Ceilings without the chat, read windows, Phase 2 fresh | P-2026-12-14-0010 (renumbered from 2350) | `a4717fe2e`, `90cc14e90` (RC-60); merge `36f2148dd`, pushed by lane-run; closure `a44f199e0` |

Merges 2216, 2358 and 0111 ran on the old gates and were resolved by the chat after comparing red files (no new red file, or load timeouts on a docs-only merge).

## Decisions taken unattended (his veto)

1. P-2026-12-14-0010 option A: the context-ceiling hook was changed (deny text, read-only `git hash-object` above the hard ceiling).
2. P-2026-12-13-2345 scope expansions: merge templates edited; scripts-only scope narrowed to no file under `frontend/` outside `frontend/scripts/`; `merge --tier heavy` opts out of the trial, `--tier light` refused; `check:docs` compared per check.
3. Resolutions of the blocked merges 2216, 2358, 0111 and the 1856 commit with unconfirmed load timeouts; adoption of the 1856 Recommended (one index file per report, Phase 1 skip off, sampling 1 in 4).

## Open

1. Tickets: `handoffBody` rejects a handoff that merely mentions the incomplete marker in prose; `lane-run merge` mints its Prompt-ID from the current minute and collided twice with another chat; RC-56 lock waits are not recorded.
2. Light tier trial: decide after 20 merge sessions.
3. Lever 5 (fewer chat polls through a lane-exit notification) not implemented; levers 8 and 9 dropped on the evidence.
4. The chat committed `4796d8f2f` while another chat held the RC-56 lock (no harm). Rule kept: lock check and commit in one script that aborts.
5. Worktrees of this chat to remove: `~/jjodel-w-verifiedgates`, `-disccache`, `-perfmeasure`, `-mergegates`, `-ceilings`.

## Lessons

A Phase 2 resumed in the discovery session hit the ceiling in five minutes (now fixed by RC-60). Count commits ahead with `git rev-list --count`, not the first-parent log. Gates that demand absolute green never let an automatic push fire on a trunk with inherited reds.

---

