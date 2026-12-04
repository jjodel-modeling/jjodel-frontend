# Prompt: merge ol-dcn-3a into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-04-1729
Chat: C-2026-12-04-1527
Request: https://claude.ai/code/session_01DQt9R4ye5mgEuo3QAonver (merge of ol-dcn-3a launched by chat C-2026-12-04-1527)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-04 · lane merge · eff0b5f66 · verifica visiva passata 2026-12-04 (object-layer module, probe fixture and docs only, no UI file; all gates green)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1729 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `4a83040b6`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `ol-dcn-3a` into the trunk with one merge commit, `--no-ff`, of the explicit sha `b75a3791b`, in the shape of `6c2f65ba9` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `e9eb18b76`. The branch carries, on top of the base, 12 commits:

- `b75a3791b` docs: Status flip and log entry, ol-dcn-3a took the trunk (P-2026-12-04-1658)
- `c5f936833` merge: ol-dcn-3a takes alfonso-frontend-jjtl (P-2026-12-04-1658)
- `fd6211c62` docs: add prompt P-2026-12-04-1658, merge alfonso-frontend-jjtl into ol-dcn-3a
- `ba030b946` docs(prompts): P-2026-12-04-1605 executed, Status flip (P-2026-12-04-1605)
- `064985e05` docs(log): object layer 3a, DCN front end C (P-2026-12-04-1605)
- `26f840c92` docs(decisions): R-OL-17 psi step count, R-OL-18 halted atom (P-2026-12-04-1605)
- `0f4fe4f8a` test(object-layer): nuXmv parity for the DCN front end (P-2026-12-04-1605)
- `ecbf24e1a` feat(object-layer): front end C for the DCN nucleus, ranged drone (P-2026-12-04-1605)
- `39b5fece0` docs(discovery): object layer 3a, DCN front end C, Phase 1 (P-2026-12-04-1605)
- `ed84f35b9` merge: ol-halts header fix into ol-dcn-3a (P-2026-12-04-1605)
- `265d40d0e` docs(prompts): object layer slice 3a, front end C for the DCN nucleus (P-2026-12-04-1605)
- `445a6d663` merge: ol-halts into ol-dcn-3a (P-2026-12-04-1605)

The trunk carries, since the base, 10 commits:

- `4a83040b6` docs: Status flip and log entry for the ebnf-import-entry-points merge (P-2026-12-04-1710)
- `6c2f65ba9` merge: ebnf-import-entry-points into alfonso-frontend-jjtl (P-2026-12-04-1710)
- `d81895ca9` docs: add prompt P-2026-12-04-1710, merge ebnf-import-entry-points into alfonso-frontend-jjtl
- `f501e43d0` docs: Status flip for P-2026-12-04-1640
- `c1dbc2e68` test(codegen): no long dash in the ebnfImportEntry header (P-2026-12-04-1640)
- `fe426035d` docs: log entry, Import from EBNF entry points (P-2026-12-04-1640)
- `e8a943a8c` test(probe): ebnf-import-entry probe, tree and Tools (P-2026-12-04-1640)
- `0f2d30c50` fix(navbar): Tools Import from EBNF follows the metamodel (P-2026-12-04-1640)
- `6ff1846cd` feat(codegen): Import from EBNF from the tree and Tools (P-2026-12-04-1640)
- `6557d3a7d` docs: discovery, EBNF import entry points in editor v2 (P-2026-12-04-1640)

Measured by `lane-run merge` at 2026-12-04 17:29, trunk at `4a83040b6`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl b75a3791b`: zero conflicts.
- Files changed since the base: 19 on the branch side, 10 on the trunk side; on both sides: none.
- `git diff --name-only e9eb18b76 b75a3791b -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-04_1605_prompt_object_layer_dcn_3a.md` (eseguito 2026-12-04 · lane ol-dcn-3a · ecbf24e1a, 0f4fe4f8a · jjel import (qualifyBareNames) accepted after the fact), `claude_2026-12-04_1658_prompt_ol-dcn-3a_take_trunk.md` (eseguito 2026-12-04 · lane ol-dcn-3a · c5f936833 · verifica visiva passata 2026-12-04 (chat, unattended; Alfonso in the morning digest)).
- `git worktree list`: `ol-dcn-3a` in `/Users/alfonso/jjodel-w-oldcn3a`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-04-1729/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `b75a3791b` is the tip of `ol-dcn-3a`; the prompt files of the branch read `Status: eseguito` at `b75a3791b`; `git worktree list` shows `ol-dcn-3a` only in `/Users/alfonso/jjodel-w-oldcn3a`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl b75a3791b` (measured above: zero conflicts). `git diff --name-only e9eb18b76 b75a3791b -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only e9eb18b76 alfonso-frontend-jjtl` with `git diff --name-only e9eb18b76 b75a3791b` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OL-17` (branch), `R-OL-18` (branch); control: `- **R-OL-19**` none.
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-04 — feat: object layer 3a, front end C for the DCN nucleus, ranged drone (P-2026-12-04-1605)` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-04 — merge: ol-dcn-3a takes alfonso-frontend-jjtl (P-2026-12-04-1658)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — feat(codegen): Import from EBNF from the tree and Tools (P-2026-12-04-1640)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — merge: ebnf-import-entry-points into alfonso-frontend-jjtl (P-2026-12-04-1710)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit b75a3791b`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: ol-dcn-3a into alfonso-frontend-jjtl (P-2026-12-04-1729)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `b75a3791b` in `/Users/alfonso/jjodel-w-oldcn3a`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-oldcn3a`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 4a83040b6 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/object-layer.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the ol-dcn-3a merge (P-2026-12-04-1729)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-oldcn3a`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
