# Prompt: merge dcn-crossing-cert into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-04-1911
Chat: C-2026-12-01-2232
Request: https://claude.ai/code/session_01DQt9R4MnKEBfh2e5hR1RMG (merge of dcn-crossing-cert launched by chat C-2026-12-01-2232)
Lane: full (merge; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-12-04 · lane merge · 37bbad802 · vitest red load-only (the two slow dcnToEsm.test.ts cases, as in P-2026-12-04-1816), resolved by the chat; closure written by hand because lane-run go refuses a resolved direct merge

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1911 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `387550170`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-crossing-cert` into the trunk with one merge commit, `--no-ff`, of the explicit sha `8192a7856`, in the shape of `925541402` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `49e69dbca`. The branch carries, on top of the base, 5 commits:

- `8192a7856` docs: Status flip of the dcn crossing certification prompt (P-2026-12-04-1820)
- `4e0d5cb0d` docs(log-inbox): dcn crossing certification entry, S3 (P-2026-12-04-1820)
- `cabfc343c` feat(probe): dcn oracle probe takes MODEL=crossing, prints walk digests (P-2026-12-04-1820)
- `027378a44` feat(probe): materialize writes MachinePair for product machines (P-2026-12-04-1820)
- `9d56dbecb` docs: prompt P-2026-12-04-1820, dcn crossing certification (S3)

The trunk carries, since the base, 23 commits:

- `387550170` docs(log-inbox): object-layer ticket, back end double write under Sync (P-2026-12-04-1858)
- `528cdcd07` docs: close merge P-2026-12-04-1900, rows R-HWF-3..8, prompts P-2026-12-04-1905 and 1906
- `925541402` merge: syncrtl-in-jjodel into alfonso-frontend-jjtl (P-2026-12-04-1900)
- `8ca76502c` docs: add prompt P-2026-12-04-1900, merge syncrtl-in-jjodel into alfonso-frontend-jjtl
- `4f9169652` docs: Status flip and log entry for the dcn-step-model merge (P-2026-12-04-1849)
- `18fef8100` merge: dcn-step-model into alfonso-frontend-jjtl (P-2026-12-04-1849)
- `6632ff8c6` docs: add prompt P-2026-12-04-1851, merge dcn-crossing-cert into alfonso-frontend-jjtl
- `b286ef5b5` docs: add prompt P-2026-12-04-1850, merge syncrtl-in-jjodel into alfonso-frontend-jjtl
- `3e67a1c90` docs: Status flip for P-2026-12-04-1748
- `b62784eeb` docs: add prompt P-2026-12-04-1849, merge dcn-step-model into alfonso-frontend-jjtl
- `69720c0f1` docs: Status flip and log entry, dcn-step-model took the trunk (P-2026-12-04-1821)
- `f7c4e659b` docs(log-inbox): hw-notation entry for the SyncRTL discovery (P-2026-12-04-1748)
- `3861707de` docs: SyncRTL discovery, questions 5 and 6, Brief2SyncRTL probe and plan (P-2026-12-04-1748)
- `f6fe6a773` Merge branch 'alfonso-frontend-jjtl' into syncrtl-in-jjodel
- `326200186` merge: dcn-step-model takes alfonso-frontend-jjtl (P-2026-12-04-1821)
- `2bdb150d5` docs: add prompt P-2026-12-04-1821, merge alfonso-frontend-jjtl into dcn-step-model
- `faf358422` docs: SyncRTL discovery, question 4 with its textual grammar probe (P-2026-12-04-1748)
- `666e11bd8` docs: SyncRTL discovery, question 3 with its save and reload probe (P-2026-12-04-1748)
- `680aac822` docs: SyncRTL discovery, questions 1 and 2 with their probe (P-2026-12-04-1748)
- `778f322bb` docs(dcn): status eseguito, panel row accepted in scope (P-2026-12-01-0700)
- `48d529d84` docs(dcn): log the simDcnStep step mode, ticket on dcn-drone-run (P-2026-12-01-0700)
- `9e124abf2` feat(dcn): step mode declared by the model through the simDcnStep role (P-2026-12-01-0700)
- `b87399b59` docs(dcn): discovery, the step mode through the simDcnStep role (P-2026-12-01-0700)

Measured by `lane-run merge` at 2026-12-04 19:11, trunk at `387550170`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 8192a7856`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 4 on the branch side, 36 on the trunk side; on both sides: `docs/log-inbox/dcn.md`.
- `git diff --name-only 49e69dbca 8192a7856 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-04_1820_prompt_dcn_crossing_certification_s3.md` (eseguito 2026-12-04 · lane dcn-crossing-cert · cabfc343c · S3 done: crossing full product exhausted, 24800 states, 208240 edges, 0 divergences, certified; 100 crossing walks 0 divergences; drone digests equal trunk; gates green (typecheck, typecheck:probe-dcn, dcn tests 123 with 2 load timeouts rerun green, build, check:docs)).
- `git worktree list`: `dcn-crossing-cert` in `/Users/alfonso/jjodel-w-dcns3`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-04-1911/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `8192a7856` is the tip of `dcn-crossing-cert`; the prompt files of the branch read `Status: eseguito` at `8192a7856`; `git worktree list` shows `dcn-crossing-cert` only in `/Users/alfonso/jjodel-w-dcns3`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 8192a7856` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). `git diff --name-only 49e69dbca 8192a7856 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 49e69dbca alfonso-frontend-jjtl` with `git diff --name-only 49e69dbca 8192a7856` (measured above: `docs/log-inbox/dcn.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-HWF-3` (trunk), `R-HWF-4` (trunk), `R-HWF-5` (trunk), `R-HWF-6` (trunk), `R-HWF-7` (trunk), `R-HWF-8` (trunk); control: `- **R-HWF-9**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-04 — feat: dcn_to_esm certified on the traffic-light crossing, S3 (P-2026-12-04-1820)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — feat: DCN step mode declared by the model, the simDcnStep role (C7)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — ticket: dcn-drone-run aborts, a tips card covers the Simulation chip` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-04 — merge: dcn-step-model takes alfonso-frontend-jjtl (P-2026-12-04-1821)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-04 — merge: dcn-step-model into alfonso-frontend-jjtl (P-2026-12-04-1849)` once (trunk).
   - `docs/log-inbox/hw-notation.md`: the heading `## 2026-12-04 — discovery: SyncRTL in Jjodel, prototype chain measured on the trunk` once (trunk).
   - `docs/log-inbox/hw-notation.md`: the heading `## 2026-12-04 — docs: merge syncrtl-in-jjodel into alfonso-frontend-jjtl` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-04 — ticket: Back end under Sync keeps the first writer on a double write` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 8192a7856`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-crossing-cert into alfonso-frontend-jjtl (P-2026-12-04-1911)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `8192a7856` in `/Users/alfonso/jjodel-w-dcns3`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-dcns3`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 387550170 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-crossing-cert merge (P-2026-12-04-1911)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-dcns3`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
