# Prompt: merge as-pick into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-30-1606
Chat: C-2026-11-29-1405
Request: https://claude.ai/code/session_01DQt9R3GH9beKi53TrsUqtX (merge of as-pick launched by chat C-2026-11-29-1405)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-11-30 · lane merge · 2741bb7de · verifica visiva passata 2026-11-30 (merge gates: seven of eight green in the worker, vitest red with 10 failures in five files the branch does not touch under a load average of 250 to 590, all green when rerun alone on the merged trunk (outline 28/28, languageService 62/62, then completion, laneRun and laneRunDirect 245/245 at load 10); as-pick probe 44/44 on the branch; Alfonso's visual GO on the live dev server of the worktree, 2026-11-30 16:01; no browser smoke on 3001 by the chat)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-1606 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `f113fa74a`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `as-pick` into the trunk with one merge commit, `--no-ff`, of the explicit sha `b12868c95`, in the shape of `13e7fc285` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `80793404c`. The branch carries, on top of the base, 5 commits:

- `b12868c95` docs: Status flip, log entry and R-MT-47 for the style and color sets (P-2026-11-30-1438)
- `540411faf` test(probe): as-pick probe without the five curated palettes (P-2026-11-30-1438)
- `7a3b4ea8f` feat(editor-v2): the five curated palettes leave Colors (P-2026-11-30-1438)
- `4317255cc` test(probe): as-pick probe, View > Style and the color sets (P-2026-11-30-1438)
- `191366919` feat(editor-v2): View > Style, color sets in Colors (P-2026-11-30-1438)

The trunk carries, since the base, 7 commits:

- `f113fa74a` docs(sessioni): checkpoint 2026-11-30, node styles, color sets, edge ink, selectors (C-2026-11-29-1405)
- `e36c304c2` docs(sessioni): checkpoint of chat C-2026-11-28-1305, dcn_to_esm e1 and e2
- `91c500938` docs: Status flip and log entry for the dcn-esm-host merge (P-2026-11-30-1436)
- `13e7fc285` merge: dcn-esm-host into alfonso-frontend-jjtl (P-2026-11-30-1436)
- `db044d810` docs: log entry for the JjTL host builtins (P-2026-11-30-1321)
- `7ea26b834` docs(jjtl): SPEC for host builtins (P-2026-11-30-1321)
- `8ca1e57d0` feat(jjtl): optional host builtins (P-2026-11-30-1321)

Measured by `lane-run merge` at 2026-11-30 16:06, trunk at `f113fa74a`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl b12868c95`: zero conflicts.
- Files changed since the base: 10 on the branch side, 7 on the trunk side; on both sides: none.
- `git diff --name-only 80793404c b12868c95 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `as-pick` in `/Users/alfonso/jjodel-w-aspick`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-11-30-1606/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `b12868c95` is the tip of `as-pick`; the prompt files of the branch read `Status: eseguito` at `b12868c95`; `git worktree list` shows `as-pick` only in `/Users/alfonso/jjodel-w-aspick`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl b12868c95` (measured above: zero conflicts). `git diff --name-only 80793404c b12868c95 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 80793404c alfonso-frontend-jjtl` with `git diff --name-only 80793404c b12868c95` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-MT-47` (branch); control: `- **R-MT-48**` none.
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — feat: View › Style and the three color sets, nine old schemes opened as a pair (P-2026-11-30-1438)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — feat: optional host builtins for the JjTL executor, slice e2 (P-2026-11-30-1321)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — merge: dcn-esm-host into alfonso-frontend-jjtl (P-2026-11-30-1436)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit b12868c95`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: as-pick into alfonso-frontend-jjtl (P-2026-11-30-1606)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `b12868c95` in `/Users/alfonso/jjodel-w-aspick`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-aspick`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only f113fa74a HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/multi-tab.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the as-pick merge (P-2026-11-30-1606)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-aspick`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
