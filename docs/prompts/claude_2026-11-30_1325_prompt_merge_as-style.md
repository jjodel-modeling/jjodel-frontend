# Prompt: merge as-style into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-30-1325
Chat: C-2026-11-29-1405
Request: https://claude.ai/code/session_01DQt9R3GH9beKi53TrsUqtX (merge of as-style launched by chat C-2026-11-29-1405)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-11-30 · lane merge · 1d4e5fd18 · verifica visiva passata 2026-11-30 (merge gates green per result.json, eight of eight; as-style probe 66/66 on the branch; Alfonso's visual GO on the default look from the probe crops, 2026-11-30 13:23; no browser smoke on 3001 by the chat)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-1325 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `c38239ae1`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `as-style` into the trunk with one merge commit, `--no-ff`, of the explicit sha `51faa46fa`, in the shape of `722113ef6` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `45952a49a`. The branch carries, on top of the base, 5 commits:

- `51faa46fa` docs: Status flip, log entry and R-MT-44 for as node styles (P-2026-11-30-1205)
- `631ee93b8` test(probe): as-style type color, ink+slate hue scan, ink icon (P-2026-11-30-1205)
- `9d1782c9c` fix(editor-v2): attribute type follows the color set (P-2026-11-30-1205)
- `59566dc31` test(probe): as-style probe, nine pairs, baseline of Monochrome and IR (P-2026-11-30-1205)
- `36d293959` feat(editor-v2): node styles and color sets of the abstract syntax (P-2026-11-30-1205)

The trunk carries, since the base, 18 commits:

- `c38239ae1` docs(prompts): dcn_to_esm planner and JjTL host builtins (P-2026-11-30-1320, P-2026-11-30-1321)
- `8a7457cde` docs(sessioni): addendum, bare slot names in DCN expressions merged (C-2026-11-27-2037)
- `51458dafb` docs: Status flip and log entry for the dcn-bare-names merge (P-2026-11-30-1206)
- `722113ef6` merge: dcn-bare-names into alfonso-frontend-jjtl (P-2026-11-30-1206)
- `d3738f5e1` docs(prompts): discovery of dcn_to_esm on the drone (P-2026-11-30-1215)
- `a1ba497cf` docs: add prompt P-2026-11-30-1206, merge dcn-bare-names into alfonso-frontend-jjtl
- `a3ca8f3b5` docs(dcn): Status flip, bare slot names qualified to self. (P-2026-11-29-1810)
- `ee7400791` docs(dcn): log entry, bare slot names qualified to self. (P-2026-11-29-1810)
- `99150a05b` test(dcn): probes, bare-name invariants round trip (P-2026-11-29-1810)
- `e6d03e5bd` feat(dcn): qualify bare names in the DCN funnels (P-2026-11-29-1810)
- `d121bd6bf` feat(jjel): qualifyBareNames, bare feature names to self. (P-2026-11-29-1810)
- `c649b1243` docs(dcn): memo, qualify bare names before translate (P-2026-11-29-1810)
- `3b3c41afe` docs(dcn): R-DCN-54, bare slot names qualified to self. at parse time (P-2026-11-29-1810)
- `01813f1d8` docs(dcn): prompt P-2026-11-29-1810, qualify bare slot names in DCN class expressions
- `f87dff8a9` docs(dcn): Status flip of the DCN bare-names discovery (P-2026-11-29-1400)
- `33c9b5be1` docs: log entry for the DCN bare-names discovery (P-2026-11-29-1400)
- `c502ef60c` docs(discovery): DCN bare slot names, R vs P measured (P-2026-11-29-1400)
- `26170a2d5` docs(dcn): prompt P-2026-11-29-1400, bare slot names in DCN class expressions (discovery)

Measured by `lane-run merge` at 2026-11-30 13:25, trunk at `c38239ae1`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 51faa46fa`: zero conflicts.
- Files changed since the base: 10 on the branch side, 27 on the trunk side; on both sides: `docs/decisions.md`.
- `git diff --name-only 45952a49a 51faa46fa -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `as-style` in `/Users/alfonso/jjodel-w-asstyle`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-11-30-1325/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `51faa46fa` is the tip of `as-style`; the prompt files of the branch read `Status: eseguito` at `51faa46fa`; `git worktree list` shows `as-style` only in `/Users/alfonso/jjodel-w-asstyle`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 51faa46fa` (measured above: zero conflicts). `git diff --name-only 45952a49a 51faa46fa -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 45952a49a alfonso-frontend-jjtl` with `git diff --name-only 45952a49a 51faa46fa` (measured above: `docs/decisions.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-MT-44` (branch), `R-DCN-54` (trunk); control: `- **R-DCN-55**` none.
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — feat: node styles and color sets of the abstract syntax, default Accent bar plus Blue (P-2026-11-30-1205)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — discovery: DCN bare slot names, R vs P measured (P-2026-11-29-1400)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — feat: DCN bare slot names qualified to self. at parse time (P-2026-11-29-1810)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — merge: dcn-bare-names into alfonso-frontend-jjtl (P-2026-11-30-1206)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 51faa46fa`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: as-style into alfonso-frontend-jjtl (P-2026-11-30-1325)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `51faa46fa` in `/Users/alfonso/jjodel-w-asstyle`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-asstyle`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only c38239ae1 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/multi-tab.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the as-style merge (P-2026-11-30-1325)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-asstyle`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
