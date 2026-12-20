# Prompt: merge jjsem-fragments-open-slow into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-20-0159
Chat: C-2026-12-16-1112
Request: none (rendered by lane-run, no chat URL known for C-2026-12-16-1112)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-20 · lane merge · 9850b104b · verifica visiva passata 2026-12-20 (crops pascal0 and tiny4 read by the chat; browser timings in R-OPS-101)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-20-0159 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `8b2ba17e7`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-fragments-open-slow` into the trunk with one merge commit, `--no-ff`, of the explicit sha `960ab0e26`, in the shape of `b396fe056` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `8b2ba17e7`. The branch carries, on top of the base, 14 commits:

- `960ab0e26` docs: log entry for the rounded bends (P-2026-12-20-0140)
- `101c9d950` docs: R-OPS-102 and Status for the rounded bends (P-2026-12-20-0140)
- `889459356` docs(jjsem): fragment crops with rounded bends (P-2026-12-20-0140)
- `75cff50ed` feat(jjsem): rounded bends on the fragment cards (P-2026-12-20-0140)
- `0b3a0b485` docs: add prompt P-2026-12-20-0140, rounded bends on the fragment cards
- `731e2294a` docs: R-OPS-101 and Status for the Fragments view opening fix (P-2026-12-20-0055)
- `ad94e2e0c` docs: log entry for the Fragments view opening fix (P-2026-12-20-0055)
- `9209b2176` test(jjsem): drawing probe renames a metamodel class and back (P-2026-12-20-0055)
- `152e5303e` test(jjsem): first-opening budget on long tasks only (P-2026-12-20-0055)
- `bf5475146` perf(jjsem): router measure is a lookup, one hidden SVG kept (P-2026-12-20-0055)
- `229d6b30d` test(jjsem): drawing probe times the Fragments view openings (P-2026-12-20-0055)
- `2a3e51405` perf(jjsem): fragments kept by content of the text and metamodel (P-2026-12-20-0055)
- `db3a6a1ed` perf(jjsem): label texts measured once, one layout with fonts ready (P-2026-12-20-0055)
- `2a01a5ed0` docs: add prompt P-2026-12-20-0055, the Fragments view opens in seconds

The trunk carries, since the base, 0 commits:

- none

Measured by `lane-run merge` at 2026-12-20 01:59, trunk at `8b2ba17e7`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 960ab0e26`: zero conflicts.
- Files changed since the base: 17 on the branch side, 0 on the trunk side; on both sides: none.
- `git diff --name-only 8b2ba17e7 960ab0e26 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-20_0055_prompt_jjsem_fragments_open_slow.md` (eseguito 2026-12-20 · lane object-layer · db3a6a1ed, 2a3e51405, bf5475146, 229d6b30d, 152e5303e, 9209b2176 · verifica visiva in attesa (drawing and run probes ALL GREEN, crops compared by the agent; Alfonso not yet)), `claude_2026-12-20_0140_prompt_jjsem_fragment_rounded_bends.md` (eseguito 2026-12-20 · lane object-layer · 75cff50ed, 889459356 · verifica visiva in attesa (drawing and run probes ALL GREEN, crops read by the agent; Alfonso not yet)).
- `git worktree list`: `jjsem-fragments-open-slow` in `/Users/alfonso/jjodel-w-fragslow`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-20-0159/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `960ab0e26` is the tip of `jjsem-fragments-open-slow`; the prompt files of the branch read `Status: eseguito` at `960ab0e26`; `git worktree list` shows `jjsem-fragments-open-slow` only in `/Users/alfonso/jjodel-w-fragslow`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 960ab0e26` (measured above: zero conflicts). `git diff --name-only 8b2ba17e7 960ab0e26 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 8b2ba17e7 alfonso-frontend-jjtl` with `git diff --name-only 8b2ba17e7 960ab0e26` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-101` (branch), `R-OPS-102` (branch); control: `- **R-OPS-103**` none.
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-20 — perf: JjSem Fragments view opens in seconds (P-2026-12-20-0055)` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-20 — feat: JjSem fragment cards, rounded bends (P-2026-12-20-0140)` once (branch).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 960ab0e26`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-fragments-open-slow into alfonso-frontend-jjtl (P-2026-12-20-0159)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `960ab0e26` in `/Users/alfonso/jjodel-w-fragslow`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-fragslow`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 8b2ba17e7 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/object-layer.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the jjsem-fragments-open-slow merge (P-2026-12-20-0159)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-fragslow`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
