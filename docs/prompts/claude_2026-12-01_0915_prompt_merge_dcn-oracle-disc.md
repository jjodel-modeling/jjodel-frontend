# Prompt: merge dcn-oracle-disc into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-01-0915
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (merge of dcn-oracle-disc launched by chat C-2026-12-01-0710)
Lane: full (merge; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-12-01 · lane merge · 6ff3fc945 · verifica visiva passata 2026-12-01 (docs-only merge: 2 files (discovery report, dcn inbox entry), no code; report present on the trunk)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-0915 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `219233d9c`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-oracle-disc` into the trunk with one merge commit, `--no-ff`, of the explicit sha `537835927`, in the shape of `61b2caa46` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `c865dbe59`. The branch carries, on top of the base, 2 commits:

- `537835927` docs(log): dcn inbox entry and ticket, trace oracle discovery (P-2026-12-01-0710)
- `af43d17c1` docs(discovery): trace oracle for dcn_to_esm (P-2026-12-01-0710)

The trunk carries, since the base, 8 commits:

- `219233d9c` docs: Status flip and log entry for the dcn-ol-ratify merge (P-2026-12-01-0655)
- `61b2caa46` merge: dcn-ol-ratify into alfonso-frontend-jjtl (P-2026-12-01-0655)
- `23adb8415` docs: add prompt P-2026-12-01-0655, merge dcn-ol-ratify into alfonso-frontend-jjtl
- `7caaaf052` docs: Status flip, DCN to the object layer ratified (P-2026-12-01-0650)
- `dad387c50` docs: log entry, DCN to the object layer ratified (P-2026-12-01-0650)
- `1fe4c0c84` docs: memo to the object-layer and simulator fronts on DCN slice 3 (P-2026-12-01-0650)
- `38d3055fa` docs: object layer note, §9.4 ratified, R-OL-9 in §9.2 (P-2026-12-01-0650)
- `59a0b6c9e` docs: R-OL-9..12 and R-DCN-63..65, DCN to the object layer ratified (P-2026-12-01-0650)

Measured by `lane-run merge` at 2026-12-01 09:15, trunk at `219233d9c`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 537835927`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 2 on the branch side, 6 on the trunk side; on both sides: `docs/log-inbox/dcn.md`.
- `git diff --name-only c865dbe59 537835927 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `dcn-oracle-disc` in `/Users/alfonso/jjodel-w-dcnoracle`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-01-0915/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `537835927` is the tip of `dcn-oracle-disc`; the prompt files of the branch read `Status: eseguito` at `537835927`; `git worktree list` shows `dcn-oracle-disc` only in `/Users/alfonso/jjodel-w-dcnoracle`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 537835927` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). `git diff --name-only c865dbe59 537835927 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only c865dbe59 alfonso-frontend-jjtl` with `git diff --name-only c865dbe59 537835927` (measured above: `docs/log-inbox/dcn.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-DCN-63` (trunk), `R-DCN-64` (trunk), `R-DCN-65` (trunk), `R-OL-9` (trunk), `R-OL-10` (trunk), `R-OL-11` (trunk), `R-OL-12` (trunk); control: `- **R-OL-13**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — discovery: trace oracle for dcn_to_esm (P-2026-12-01-0710)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — ticket: DCN sensor operations halt in the app, SensorStatus.Fault unresolved` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — docs: DCN to the object layer ratified, rows, note §9.4, memo (P-2026-12-01-0650)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — merge: dcn-ol-ratify into alfonso-frontend-jjtl (P-2026-12-01-0655)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 537835927`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-oracle-disc into alfonso-frontend-jjtl (P-2026-12-01-0915)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `537835927` in `/Users/alfonso/jjodel-w-dcnoracle`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-dcnoracle`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 219233d9c HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-oracle-disc merge (P-2026-12-01-0915)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-dcnoracle`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
