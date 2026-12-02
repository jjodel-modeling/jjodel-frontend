# Prompt: two small DCN guard tickets (unknown literal message, stale binding comment)

Prompt-ID: P-2026-12-02-0919
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (Alfonso, 2026-12-02 09:13: «affronta i due ticket tutto in /lane auto»)
Status: ritirato 2026-12-02 · duplicate of P-2026-12-02-0926 (chat C-2026-12-01-2232), never launched
Lane: fast
Depends: P-2026-12-01-0925 (R-DCN-66, enum literals bound by `bindDcn`)
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnguard`, branch `dcn-guard-tickets`, created from the trunk at the commit of this
prompt. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read
`CLAUDE.md` and R-DCN-66 in `docs/decisions.md`. No subagents.

## COSA

1. `frontend/src/model/simulation/guardEvaluator.ts`, lines about 105-110: when a guard names an enumeration literal
   that does not exist (for example `SensorStatus.Fautl`), the warning says only `'Fautl' does not exist`. It must name
   the qualified form, `'SensorStatus.Fautl' does not exist`, keeping the suggestion when there is one
   (`maybe 'SensorStatus.Fault'`). Find where the warning's `identifier` is built for a member access on an enumeration
   and pass the qualified name; do not change the message for plain identifiers.
2. `frontend/src/model/simulation/guardContext.ts`, the doc comment of `SimDcnBinding.named` (about line 87) predates
   R-DCN-66: since `bindDcn` also binds the model's enumerations, say what `named` holds now (instance names and, if the
   code confirms it, enumeration names). Read `frontend/src/model/simulation/dcn/dcnHandles.ts` to check before writing.
   Comment only.

## DOVE

`guardEvaluator.ts`, `guardContext.ts`, and one test case next to the existing tests of the guard warnings (find them
with grep on `does not exist`). Nothing else. No exported interface changes.

## COME

1. Test first: a case with an unknown literal of a known enumeration expecting the qualified message; it fails before
   the fix.
2. Fix, then the comment.
3. Gates: `npm run typecheck`, the vitest files you touched plus `src/model/simulation` and `src/model/dcn`,
   `npm run build`.
4. Commits by path: `fix(sim): qualified name for an unknown enumeration literal in guard warnings (P-2026-12-02-0919)`
   (code, test and comment), then a `docs:` commit with the entry in `docs/log-inbox/dcn.md` and this prompt's Status.
   Trailers on both.

## Hard stop

After the commits, stop. The final message gives the before/after message text, the test names, the shas and an
`Outcome:` line. Do not merge, do not push.
