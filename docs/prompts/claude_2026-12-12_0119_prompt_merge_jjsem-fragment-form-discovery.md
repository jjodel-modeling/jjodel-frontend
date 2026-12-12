# Prompt: merge jjsem-fragment-form-discovery into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-12-0119
Chat: C-2026-12-10-2336
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (merge of jjsem-fragment-form-discovery launched by chat C-2026-12-10-2336)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-12-0119 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `69ea78568`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-fragment-form-discovery` into the trunk with one merge commit, `--no-ff`, of the explicit sha `2d8e220d7`, in the shape of `69ea78568` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `0936e3172`. The branch carries, on top of the base, 11 commits:

- `2d8e220d7` docs(discovery): the fragment form of JjSem and its editing (P-2026-12-12-0036)
- `b91e0284c` docs(log): inbox entry for the JjSem fragment form discovery (P-2026-12-12-0036)
- `9959ed479` docs(discovery): JjSem fragment form, Q9 risks and questions (P-2026-12-12-0036)
- `ffd3dda4d` docs(discovery): JjSem fragment form, Q8 code and slices (P-2026-12-12-0036)
- `3043c53d7` docs(discovery): JjSem fragment form, Q7 sharing (P-2026-12-12-0036)
- `ee4cc1a50` docs(discovery): JjSem fragment form, Q6 editing as text patches (P-2026-12-12-0036)
- `e2cfbc865` docs(discovery): JjSem fragment form, Q5 the evaluation node (P-2026-12-12-0036)
- `c8a5f01ea` docs(discovery): JjSem fragment form, Q3 lists and Q4 named exits (P-2026-12-12-0036)
- `66e307b31` docs(discovery): JjSem fragment form, Q1 syntax and Q2 desugaring (P-2026-12-12-0036)
- `aaa240b64` docs(discovery): skeleton of the JjSem fragment form report (P-2026-12-12-0036)
- `5960d2283` docs(prompts): add prompt P-2026-12-12-0036

The trunk carries, since the base, 6 commits:

- `69ea78568` merge: ebnf-alias-suffix into alfonso-frontend-jjtl (P-2026-12-12-0051)
- `766d814be` docs: add prompt P-2026-12-12-0051, merge ebnf-alias-suffix into alfonso-frontend-jjtl
- `cf385399d` docs(log): aliases and expression rules take the suffix _, entry (P-2026-12-12-0035)
- `12832ed9e` docs(decisions): R-TXT-117, aliases and expression rules take _ (P-2026-12-12-0035)
- `e117a7afe` feat(textual): alias and expression rules of an EBNF take the suffix _ (P-2026-12-12-0035)
- `d62366b7c` docs(prompts): add prompt P-2026-12-12-0035

Measured by `lane-run merge` at 2026-12-12 01:19, trunk at `69ea78568`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 2d8e220d7`: zero conflicts.
- Files changed since the base: 3 on the branch side, 7 on the trunk side; on both sides: none.
- `git diff --name-only 0936e3172 2d8e220d7 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-12_0036_prompt_jjsem_fragment_form_discovery.md` (eseguito).
- `git worktree list`: `jjsem-fragment-form-discovery` in `/Users/alfonso/jjodel-w-jjsemform`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-12-0119/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `2d8e220d7` is the tip of `jjsem-fragment-form-discovery`; the prompt files of the branch read `Status: eseguito` at `2d8e220d7`; `git worktree list` shows `jjsem-fragment-form-discovery` only in `/Users/alfonso/jjodel-w-jjsemform`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 2d8e220d7` (measured above: zero conflicts). `git diff --name-only 0936e3172 2d8e220d7 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 0936e3172 alfonso-frontend-jjtl` with `git diff --name-only 0936e3172 2d8e220d7` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-TXT-117` (trunk); control: `- **R-TXT-118**` none.
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — discovery: the fragment form of JjSem and its editing (P-2026-12-12-0036)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-12 — feat(codegen): aliases and expression rules of an EBNF take the suffix _ (P-2026-12-12-0035)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 2d8e220d7`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-fragment-form-discovery into alfonso-frontend-jjtl (P-2026-12-12-0119)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `2d8e220d7` in `/Users/alfonso/jjodel-w-jjsemform`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-jjsemform`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 69ea78568 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/object-layer.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the jjsem-fragment-form-discovery merge (P-2026-12-12-0119)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-jjsemform`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
