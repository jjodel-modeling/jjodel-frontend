# Prompt: lane-run must not lock itself out of its own prompt commit

Prompt-ID: P-2026-12-16-1911
Status: eseguito 2026-12-16 · lane lane-run-self-lock · a4f99e437 · verifica visiva non applicabile (harness only, no visual surface)
Lane: harness, fix
Chat: C-2026-12-13-0108
Front: harness
Model: default from .claude/settings.json

## COSA

On 2026-12-16 at 16:21, `lane-run merge --trunk-into forward-ebnf-call-name --launch --chat C-2026-12-13-0108`, run from `~/jjodel-w-ebnfcallname/frontend`, took the RC-56 tree lock on that worktree (owner P-2026-12-16-1621). It then committed its own prompt, and the RC-62 pre-commit hook refused the commit:

```
pre-commit: commit refused: /Users/alfonso/jjodel-w-ebnfcallname is locked by P-2026-12-16-1621 (chat C-2026-12-13-0108, lane-run merge --trunk-into forward-ebnf-call-name --launch --chat C-2026-12-13-0108) since 2026-12-16 16:21 (RC-56, RC-62); committer unknown.
```

The committer was `unknown`: the git call that commits the prompt ran without `LANE_RUN_LOCK_HOLDER`, so the hook did not see that the committer is the lock holder. lane-run then exited 1, released the lock and left the prompt staged. The chat committed it by hand and launched with `start`.

Fix it so that every commit lane-run makes while it holds a tree lock carries `LANE_RUN_LOCK_HOLDER=<the lock owner's Prompt-ID>`, and the hook lets it through. Do not weaken the hook for anyone else.

## DOVE

- `frontend/scripts/lane-run.mjs`: the `git(...)` commit calls made under a lock it holds. Candidates seen by grep at trunk 3c1917233 (re-check line numbers on dccf501ec): lines 3788, 4345, 5008, 5353, 5744 and 5906 (`git(top, ['commit', ...])`). Line 1053 and line 3703 already set the variable for sessions and workers. Find which commit call `merge --trunk-into --launch` uses and whether `merge --launch`, `merge --direct` and the campaign path share the defect.
- `frontend/scripts/hooks/git/pre-commit.mjs`: read only, unless the fix needs it (say why before touching it).
- Tests: `frontend/scripts/hooks/__tests__/` (laneRunLock tests and the hook tests). New test file only if no existing one fits.
- `docs/log-inbox/harness.md` for the log entry.

## COME

1. Discovery first: read the code paths above and write `docs/discovery/discovery_<date>_lane_run_self_lock.md`. It covers every commit lane-run makes while it holds a lock, which of them pass the holder today, and the root cause in one paragraph. Hard stop only if the fix needs a change to the hook's rule or to PROTOCOL.md; otherwise go on.
2. Test first: reproduce the refusal with a test that runs the `--trunk-into --launch` prompt commit under a held lock, and see it fail.
3. Fix with the smallest change, preferably one place: the `git` helper, or a `commitAsHolder` wrapper used by those calls. Do not rename existing identifiers. Grep before introducing a new name.
4. Prove that the hook still refuses a commit by any other asker (a test that already exists or a new one), and that the human override `--no-verify` is unchanged.
5. Gates: script tests, `typecheck:scripts`, `check:scripts`, and the mutation bench on the touched test file.
6. Log entry in `docs/log-inbox/harness.md`, Status flip, commits with `git add <file>` only.

## RIFERIMENTI

- PROTOCOL.md P16, RC-56 (tree lock) and RC-62 (pre-commit hook on every trunk writer).
- P-2026-12-13-1020 (the tree lock lane), P-2026-12-15-1430 (RC-62).
- The prompt committed by hand: a8d960b7c on forward-ebnf-call-name.
