# Prompt: merge dcn-ol-disc into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-01-0006
Chat: C-2026-11-30-2155
Request: https://claude.ai/code/session_01DQt9R6wQgtUyXDwtCJnB4e (merge of dcn-ol-disc launched by chat C-2026-11-30-2155)
Lane: full (merge; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-12-01 · lane merge · 0bae56672 · verifica visiva passata 2026-12-01 (chat, unattended: docs-only merge, all gates green, 3 known import reds)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-0006 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `743fa4e9f`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-ol-disc` into the trunk with one merge commit, `--no-ff`, of the explicit sha `9c0d08c2a`, in the shape of `bb067f403` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `10894181d`. The branch carries, on top of the base, 3 commits:

- `9c0d08c2a` docs(prompts): Status flip for P-2026-11-30-2255
- `760c4f6cb` docs: log entry for the DCN object layer discovery (P-2026-11-30-2255)
- `0ab0c02a6` docs: discovery DCN to nuXmv through the object layer (P-2026-11-30-2255)

The trunk carries, since the base, 21 commits:

- `743fa4e9f` docs: Status flip and log entry for the as-clean merge (P-2026-11-30-2353)
- `bb067f403` merge: as-clean into alfonso-frontend-jjtl (P-2026-11-30-2353)
- `6a1b2cf07` docs: Status flip and log entry for the spec-names merge (P-2026-11-30-2344)
- `ddfbca037` docs: add prompt P-2026-11-30-2353, merge as-clean into alfonso-frontend-jjtl
- `08e1aefca` merge: spec-names into alfonso-frontend-jjtl (P-2026-11-30-2344)
- `f41047643` docs: closure of the retired notations, schemes and palettes (P-2026-11-30-2205)
- `16c042aa3` docs: add prompt P-2026-11-30-2344, merge spec-names into alfonso-frontend-jjtl
- `57a90a54a` docs(sessioni): dcn_to_esm runs on the drone, checkpoint C-2026-11-28-1305
- `75ceba575` docs: Status flip and log entry for the dcn-esm-e4 merge (P-2026-11-30-2318)
- `1fd74636d` refactor(editor-v2): delete retired notations, schemes, palettes (P-2026-11-30-2205)
- `b549221c3` merge: dcn-esm-e4 into alfonso-frontend-jjtl (P-2026-11-30-2318)
- `0cdaafc00` docs(prompts): Status flip for P-2026-11-30-2215
- `2f4d7e3b8` docs: add prompt P-2026-11-30-2318, merge dcn-esm-e4 into alfonso-frontend-jjtl
- `3aaeaa3bf` docs: log entry for the JjEL SPEC identifier resolution lane (P-2026-11-30-2215)
- `a940dd619` docs: JjEL SPEC states identifier resolution as the evaluator applies it (P-2026-11-30-2215)
- `35ef8fde8` docs: Status flip and log entry for the jjtl-unique-cycle merge (P-2026-11-30-2242)
- `9ad75b1cf` docs: log entry for dcn_to_esm on the drone (P-2026-11-30-2200)
- `724d05565` test(dcn): dcn_to_esm probe (P-2026-11-30-2200)
- `5c4233502` feat(dcn): dcn_to_esm JjTL transformation (P-2026-11-30-2200)
- `c081c31fc` docs(discovery): inventory of the retired notations and schemes (P-2026-11-30-2205)
- `aa2917edd` docs: add prompt P-2026-11-30-2205, delete the retired schemes, palettes and notations

Measured by `lane-run merge` at 2026-12-01 00:06, trunk at `743fa4e9f`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 9c0d08c2a`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 3 on the branch side, 30 on the trunk side; on both sides: `docs/log-inbox/dcn.md`.
- `git diff --name-only 10894181d 9c0d08c2a -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `dcn-ol-disc` in `/Users/alfonso/jjodel-w-dcnol`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-01-0006/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `9c0d08c2a` is the tip of `dcn-ol-disc`; the prompt files of the branch read `Status: eseguito` at `9c0d08c2a`; `git worktree list` shows `dcn-ol-disc` only in `/Users/alfonso/jjodel-w-dcnol`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 9c0d08c2a` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). `git diff --name-only 10894181d 9c0d08c2a -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 10894181d alfonso-frontend-jjtl` with `git diff --name-only 10894181d 9c0d08c2a` (measured above: `docs/log-inbox/dcn.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-MT-49` (trunk); control: `- **R-MT-50**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — discovery: DCN to nuXmv through the object layer (P-2026-11-30-2255)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — merge: jjtl-unique-cycle into alfonso-frontend-jjtl (P-2026-11-30-2242)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — feat: dcn_to_esm JjTL transformation on the drone, slice e4 (P-2026-11-30-2200)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — merge: dcn-esm-e4 into alfonso-frontend-jjtl (P-2026-11-30-2318)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — docs: JjEL SPEC states identifier resolution as the evaluator applies it (P-2026-11-30-2215)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — merge: spec-names into alfonso-frontend-jjtl (P-2026-11-30-2344)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — refactor: delete the retired notations, color schemes and palettes` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — ticket: narrow NotationMode and ColorScheme to the live members` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — ticket: two abstract syntax probes are not reliable` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-01 — merge: as-clean into alfonso-frontend-jjtl (P-2026-11-30-2353)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 9c0d08c2a`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-ol-disc into alfonso-frontend-jjtl (P-2026-12-01-0006)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `9c0d08c2a` in `/Users/alfonso/jjodel-w-dcnol`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-dcnol`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 743fa4e9f HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-ol-disc merge (P-2026-12-01-0006)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-dcnol`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
