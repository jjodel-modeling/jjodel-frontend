# Discovery: lane-run locked out of its own prompt commit (P-2026-12-16-1911)

- Prompt-ID: P-2026-12-16-1911
- Prompt file: `docs/prompts/` entry of P-2026-12-16-1911 (status flipped in the task's closing commit)
- Session id: not known to the session
- Tree: `/Users/alfonso/jjodel-w-selflock`, branch `lane-run-self-lock`, HEAD `829d6961f`
- Executor model: Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference.

## Goal

Find every commit `lane-run` makes while it holds an RC-56 tree lock, which of them pass the holder to the RC-62 pre-commit hook, and why the prompt commit of `lane-run merge --trunk-into forward-ebnf-call-name --launch` (2026-12-16 16:21, P-2026-12-16-1621) was refused with `committer unknown`.

## Files read

- `frontend/scripts/lane-run.mjs` (blob `a4990698e`): 1132-1150, 3385-3414, 3760-3886, 4155-4190, 4424-4465, 5808-5842, 5951-6000, plus the grep for `'commit'`, `spawnSync('git'` and `LANE_RUN_LOCK_HOLDER`.
- `frontend/scripts/hooks/git/pre-commit.mjs` (blob `d6676035d`), whole.
- `frontend/scripts/hooks/__tests__/laneRunLock.test.ts`, whole; `frontend/scripts/hooks/__tests__/laneRunTrunkLock.test.ts` 1-300.
- `frontend/scripts/lane-run.mjs` at `a8d960b7c~1` (the branch `forward-ebnf-call-name` before the hand commit), grepped.

## Hypotheses

1. **The commit call of `merge --trunk-into --launch` runs without `LANE_RUN_LOCK_HOLDER` on the current tip.** Falsified (read, measured on `829d6961f`). `mergeLocked` sets it on its own environment before any commit, `frontend/scripts/lane-run.mjs:3793-3794`:
   `// RC-62: the commits this merge makes under the lock are the holder's, for the pre-commit hook.` / `process.env.LANE_RUN_LOCK_HOLDER = id;`
   and the `git` helper inherits `process.env` (`:3396`, `spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })`, no `env` key). The prompt commit is `:3879`, `git(o.top, ['commit', '-q', ...message.flatMap((x) => ['-m', x]), '--', rel]);`. Measured: the new test in `laneRunLock.test.ts` (hook installed, node on PATH, positive control refused) runs `merge --trunk-into feat --from trunk --launch` on the tip and the commit lands; 9 of 9 tests green.
2. **The run of 16:21 used a `lane-run.mjs` older than RC-62.** Holds (read, measured). `git merge-base --is-ancestor 677adfda5 a8d960b7c~1` (677adfda5 = P-2026-12-15-1430, RC-62) answers no; `git show a8d960b7c~1:frontend/scripts/lane-run.mjs | grep -n LANE_RUN_LOCK_HOLDER` prints nothing, while the same copy has `claimTree` (RC-56). The command was run from `~/jjodel-w-ebnfcallname/frontend`, so the copy it ran is the branch's. The hook is not per-branch: `install-hooks` writes it into the common git dir (`pre-commit.mjs:15-17`), so the trunk's RC-62 hook judged a pre-RC-62 lane-run. Measured: the same new tests with `LANE_RUN=<that copy>` (hook installed by the tip) fail with `pre-commit: commit refused: ... committer unknown.`, the 16:21 line.
3. **`merge --launch`, `merge --direct` and the campaign path share the defect on the tip.** Falsified (read, measured). Every `git(..., ['commit', ...])` of the tip:
   - `:3879` merge `--launch` (`--into` and `--trunk-into` alike): env set at `:3794`. Measured green.
   - `:4436` `mergeDirect`, prompt commit: same process, after `:3794`. Measured green.
   - `:5444` `directRun`, the merge commit (`git(plan.top, ['commit', '-q', '-F', messageFile]);`) and `:5099` `rotateAtMerge`: the worker launched by `launch` (`:4460`), whose env carries `env.LANE_RUN_LOCK_HOLDER = basename(f.dir);` (`:1144`) on top of the inherited one. Measured green (the worker's merge commit is HEAD, two parents).
   - `:5835` `chainRun` (campaign): commits the next lane's prompt between lanes; no lock is held by the chain at that point (each lane's start claims its own, `:2257`). Not under a lock lane-run holds: out of the defect.
   - `:5997` `closeDirect` (`go` on a direct merge): claims no lock (`go` dispatches to it before `claimSessionTree`, `:3361-3366`). Not under a lock lane-run holds; a refusal there means another holder, which is the hook's job.
4. **The fix needs a change to the hook's rule.** Falsified for the tip; partly for old copies. No code path of the tip lacks the holder. A branch whose `lane-run.mjs` sits between RC-56 (`e5624db58`) and RC-62 (`677adfda5`) cannot be fixed from the tip: the file it runs is its own. Only a hook rule that recognises the holder without the variable (for example, the lock owner's pid among the committer's ancestors) would cover it, and that is a rule change (hard stop per the prompt). Measured exposure today: of 570 local branches, 0 have `claimTree` without RC-62 (loop over `git for-each-ref refs/heads/`, `git merge-base --is-ancestor 677adfda5 <b>` and `grep -q claimTree` on the branch's `lane-run.mjs`; positive control: `a8d960b7c~1` matches the same grep). `forward-ebnf-call-name` itself took the trunk in `d39688ecf`.

## Root cause

The RC-62 hook is shared by every worktree (it lives in the common git dir), but `lane-run.mjs` is whatever copy the worktree's branch carries. On 2026-12-16 at 16:21 the merge was run from the branch `forward-ebnf-call-name`, whose copy dated from after RC-56 (it took the lock) and before RC-62 (it never set `LANE_RUN_LOCK_HOLDER`). The trunk's hook therefore saw the lock held by P-2026-12-16-1621 and a committer `unknown`, and refused the prompt commit. The tip already passes the holder on every commit it makes under its lock. Nothing in the tip's code was defective. The failure came from the skew between the copy the branch ran and the trunk's hook.

## Dependencies and risks

- The new tests pin the tip's behaviour: the removal of `:3794` turns both red. The removal of `:1144` alone is an equivalent mutant for the direct worker, which inherits `:3794`; the session path keeps it under `laneRunTrunkLock.test.ts` (start, the session's own commit).
- The same skew reappears for any branch cut between `e5624db58` and `677adfda5` that is not yet merged. Count today: 0 local branches.

## Open questions

1. Should the hook also accept a committer whose process descends from the lock owner's pid, to cover old copies? That is a rule change of RC-62, and Alfonso decides it.
2. Should `merge --trunk-into` be run with the trunk's `lane-run.mjs` (from `~/jjodel-release`) instead of the branch's? That would be an operational rule, not code.

```findings
{"id":"P-2026-12-16-1911#F1","hypothesis":"merge sets LANE_RUN_LOCK_HOLDER on its own env before every commit it makes under the lock","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"a4990698eac6ed47413f1d1aab5cfedf7584e415","lines":"3793-3794"}],"depends_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"a4990698eac6ed47413f1d1aab5cfedf7584e415"},{"path":"frontend/scripts/hooks/git/pre-commit.mjs","blob":"d6676035d41158d8972c43e083e1f2ccadf96bce"}],"quote":"process.env.LANE_RUN_LOCK_HOLDER = id;"}
{"id":"P-2026-12-16-1911#F2","hypothesis":"the git helper of lane-run passes its process env to every git commit","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"a4990698eac6ed47413f1d1aab5cfedf7584e415","lines":"3395-3400"}],"depends_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"a4990698eac6ed47413f1d1aab5cfedf7584e415"}],"quote":"const r = spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });"}
{"id":"P-2026-12-16-1911#F3","hypothesis":"a launched worker or session carries LANE_RUN_LOCK_HOLDER of its lane","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"a4990698eac6ed47413f1d1aab5cfedf7584e415","lines":"1143-1144"}],"depends_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"a4990698eac6ed47413f1d1aab5cfedf7584e415"}],"quote":"env.LANE_RUN_LOCK_HOLDER = basename(f.dir);"}
{"id":"P-2026-12-16-1911#F4","hypothesis":"the hook takes the committer from LANE_RUN_LOCK_HOLDER, else the lane log, else unknown","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/hooks/git/pre-commit.mjs","blob":"d6676035d41158d8972c43e083e1f2ccadf96bce","lines":"84-90"}],"depends_on":[{"path":"frontend/scripts/hooks/git/pre-commit.mjs","blob":"d6676035d41158d8972c43e083e1f2ccadf96bce"}],"quote":"const h = (env.LANE_RUN_LOCK_HOLDER || '').trim();"}
```
