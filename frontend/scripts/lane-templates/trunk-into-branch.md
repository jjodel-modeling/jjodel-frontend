# Prompt: {{branch}} takes the trunk before its own merge

Prompt-ID: {{promptId}}
Chat: {{chat}}
Request: {{request}}
Lane: full (merge of the trunk into the branch; {{laneNote}})
Status: da eseguire

Worktree: `{{branchWorktree}}`, branch `{{branch}}`, a fresh session started by `lane-run`. Before anything else: `pwd` is `{{branchWorktree}}`, branch `{{branch}}`, `git log -1` is the commit that adds this file (its parent `{{branchTip}}`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[{{promptId}} · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `{{trunk}}` at the explicit sha `{{trunkTip}}` into `{{branch}}` with one merge commit, `--no-ff`, {{precedent}}. Merge base `{{base}}`. The trunk brings, since the base, {{trunkCommitCount}}:

{{trunkCommits}}

This branch brings, {{branchCommitCount}}:

{{branchCommits}}

Measured by `lane-run merge --trunk-into` at {{measuredAt}}, trunk at `{{trunkTip}}`:

- `git merge-tree --write-tree --name-only {{branch}} {{trunkTip}}`: {{conflicts}}.
- Files changed since the base: {{branchFileCount}} on the branch side, {{trunkFileCount}} on the trunk side; on both sides: {{bothSides}}.
- `git diff --name-only {{base}} {{branchTip}} -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: {{governance}}.
- Prompt files the branch adds under `docs/prompts/`: {{branchPrompts}}.
- `git worktree list`: {{worktrees}}.

{{findings}}

## COME

1. Preconditions above, plus: `{{trunkTip}}` is the tip of `{{trunk}}` (if a docs-only commit moved it, say so and merge `{{trunkTip}}` all the same); `git worktree list` shows `{{trunk}}` only in {{trunkWorktree}}.
2. Measure again: `git merge-tree --write-tree --name-only {{branch}} {{trunkTip}}` (measured above: {{conflicts}}). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit {{trunkTip}}`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
{{probes}}
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom ({{bothSides}}); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `{{mergeSubject}}`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in {{trunkWorktree}} with `node {{branchWorktree}}/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from `{{trunkWorktree}}/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of this branch's tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of this branch's tip measured before the merge, a check failing only after blocks (RC-59); `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane {{branch}} · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of {{front}}, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, {{branch}} took the trunk ({{promptId}})` (P16, RC-17). `Outcome: done`. The merge of `{{branch}}` into the trunk gets its own prompt (`lane-run merge {{branch}} --into {{trunk}}`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in {{trunkWorktree}}.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
