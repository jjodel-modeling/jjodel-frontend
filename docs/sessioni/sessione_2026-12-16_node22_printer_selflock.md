# Chat C-2026-12-13-0108, continued: tree lock, trunk reds, node 22 everywhere, the call-name printer fix (2026-12-13 10:16 to 2026-12-16 22:05)

Fronts `harness` and `codegen`. The first part of this chat (01:05 to 05:45 on 2026-12-13, JjSem efficiency) is the section of the same chat further down. Alfonso's words, in order: the tree lock in lane-run (10:20) and its merge (10:54 «si»); RC-56 ratified, the orphan prompt deleted, a correction lane for the trunk reds (12:05); option (a) for requiredRepeats and the node alignment (12:49 «si»); «si, si, si» at 16:45 (merge of the engine lane, a harness lane for node 22 everywhere, a codegen lane for the printer defect); «Chiudi la macchina virtuale» (19:14, Docker Desktop quit); «A» (19:16, printer option A); on 2026-12-16 «Ok» (16:07, merge 1650 and 1651 with the governance go-ahead), «ok» (16:34, orphan prompt deleted and the self-lock lane), «Procedi con tutto» (21:46). Repo copy: `docs/sessioni/sessione_2026-12-16_node22_printer_selflock.md`.

## State at the end

- Trunk and origin at `3433e4be7` before this checkpoint commit. Lane P-2026-12-13-1300 (seeded corpus) resumed at 22:00 in `~/jjodel-w-seededcorpus`: it takes the trunk, re-pins SEED_LOSSES on node 22 with the printer fix, checks seeds 115 and 135, then hard-stops for the merge.
- 3001 runs on node 22 through `lane-run exec` (restarted by Alfonso at 20:00). The lane board was restarted by the merge session P-2026-12-16-1824.
- The three hung `_tmp_mut_lane-run` processes (78622, 85330, 94054) are gone (`kill -9`, TERM ignored). `/tmp/selflock-old` removed.

## Done

| Lane | Prompt | Merge | Closure |
|---|---|---|---|
| Tree lock in lane-run (RC-56) | P-2026-12-13-1020 | `e5624db58` | ratified 2026-12-13 |
| Trunk reds: dataManagerPicker test, front of a prompt | P-2026-12-13-1210 | `e0d8b03e8` (P-2026-12-13-1333) | |
| lane-run re-execs under the `.nvmrc` engine | P-2026-12-13-1301 | `ff94c4a14` (P-2026-12-13-1640) | `1113ebeaa` |
| A call class prints its name keyword part (option A, `A called foo(3)`) | P-2026-12-13-1650 | `c1e38763c` (P-2026-12-16-1659, after trunk-into P-2026-12-16-1621) | `d8278ddfc` |
| `lane-run exec`, gates and 3001 on node 22, lock test race | P-2026-12-13-1651 | `b9c8ffc91` (P-2026-12-16-1824, session, after trunk-into P-2026-12-16-1728) | `dccf501ec` |
| Self-lock: regression tests, no code change | P-2026-12-16-1911 | `34f84fdd3` (P-2026-12-16-2146) | `3433e4be7` |

All pushed by lane-run.

## Findings

- The 16:21 refusal (`lane-run merge --trunk-into` locked out of its own prompt commit) came from running lane-run from a branch worktree whose copy predated RC-62 while the shared hook is the trunk's. On the trunk tip every commit under a lock carries `LANE_RUN_LOCK_HOLDER`. Residual risk: an old copy run from an unmerged branch; covering it needs a change to the RC-62 rule (not done, Alfonso's call; no branch is in that window today).
- `requiredRepeats` reds depend on V8's sort with a random comparator (node 23 vs 26); the seeded corpus of P-2026-12-13-1300 removes the dependence.
- The printer fix changes model text of call classes with a name keyword: `A(3)` becomes `A called foo(3)` when the object has a name.
- With the load near 400 (other chats' suites) the browser could not load 3001 although Vite answered curl in 10 ms, and the bridge to the Mac dropped for about 20 minutes.

## Open

1. P-2026-12-13-1300: read its hard stop, then merge `seeded-corpus-generators`.
2. Tickets carried: `requiredRepeats` (closes with 1300), `dcnToEsm` and `cascade`/`lowerBound` load timeouts, `check:docs` Check B on inherited entries (1300 holds two Log-Repair commits for some of them), the witness reader on traces without input blocks.
3. Worktrees of this chat to remove on Alfonso's word, branches kept: `~/jjodel-w-ebnfcallname`, `~/jjodel-w-node22all`, `~/jjodel-w-selflock`, and `~/jjodel-w-seededcorpus` after its merge.

## Lessons

- Run `lane-run merge` and `--trunk-into` from `~/jjodel-release/frontend` when the branch is behind the trunk's harness, or take the trunk first: a branch worktree runs its own copy of lane-run.
- A branch 330 commits behind needs RC-14 (trunk into branch) before a direct merge; `git merge-tree --write-tree --name-only` shows the conflicts read-only in seconds.
- The swap free figure on macOS reads low long after the pressure is gone: judge memory by `memory_pressure`, not by swap.
