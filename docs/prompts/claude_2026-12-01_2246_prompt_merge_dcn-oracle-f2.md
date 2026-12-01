# Prompt: merge dcn-oracle-f2 into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-01-2246
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (merge of dcn-oracle-f2 launched by chat C-2026-12-01-0710)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-01 · lane merge · f808f36a2 · verifica visiva passata 2026-12-01 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-2246 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `7bccaf220`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-oracle-f2` into the trunk with one merge commit, `--no-ff`, of the explicit sha `4323defd6`, in the shape of `eceb38793` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `d664f97da`. The branch carries, on top of the base, 4 commits:

- `4323defd6` docs: Status and log entry for the dcn oracle f2 closure (P-2026-12-01-2215)
- `0aa3df2ea` test(dcn): reduced BFS on the walk survivors of the mutation bench (P-2026-12-01-2215)
- `5b8a1010c` Merge branch 'alfonso-frontend-jjtl' into dcn-oracle-f2
- `f725cfb62` test(dcn): mutation bench for the dcn_to_esm oracle (P-2026-12-01-1450)

The trunk carries, since the base, 8 commits:

- `7bccaf220` docs(prompts): P-2026-12-01-0700 reuses the dcn-step-mode branch, new branch dcn-step-model
- `eceb38793` merge: ai-sanit-import into alfonso-frontend-jjtl (P-2026-12-01-2233)
- `2a3f3af2c` docs: add prompt P-2026-12-01-2233, merge ai-sanit-import into alfonso-frontend-jjtl
- `1fe556aed` docs(prompts): DCN step mode declared by the model (P-2026-12-01-0700)
- `b0d58ed77` docs: log entry and Status of P-2026-12-01-2221 (P-2026-12-01-2221)
- `c20c555cf` fix(ai): move the preference helpers to a UI-free module (P-2026-12-01-2221)
- `8faf526ab` docs: discovery of the ai-sanit import chain (P-2026-12-01-2221)
- `9b202bbce` docs: add prompt P-2026-12-01-2221, ai-sanit-import

Measured by `lane-run merge` at 2026-12-01 22:46, trunk at `7bccaf220`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 4323defd6`: zero conflicts.
- Files changed since the base: 5 on the branch side, 8 on the trunk side; on both sides: none.
- `git diff --name-only d664f97da 4323defd6 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `dcn-oracle-f2` in `/Users/alfonso/jjodel-w-dcnf2`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `4323defd6` is the tip of `dcn-oracle-f2`; the prompt files of the branch read `Status: eseguito` at `4323defd6`; `git worktree list` shows `dcn-oracle-f2` only in `/Users/alfonso/jjodel-w-dcnf2`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 4323defd6` (measured above: zero conflicts). `git diff --name-only d664f97da 4323defd6 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only d664f97da alfonso-frontend-jjtl` with `git diff --name-only d664f97da 4323defd6` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — test: reduced BFS on the walk survivors of the dcn oracle mutation bench, slice f2 closure (P-2026-12-01-2215)` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-01 — fix(ai): ai-prompt-sanitization.test.ts loads, preference helpers in a UI-free module (P-2026-12-01-2221)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 4323defd6`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-oracle-f2 into alfonso-frontend-jjtl (P-2026-12-01-2246)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `4323defd6` in `/Users/alfonso/jjodel-w-dcnf2`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-dcnf2`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 7bccaf220 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-oracle-f2 merge (P-2026-12-01-2246)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-dcnf2`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
