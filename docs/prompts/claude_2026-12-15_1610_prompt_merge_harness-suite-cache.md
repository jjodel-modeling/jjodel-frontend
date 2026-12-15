# Prompt: merge harness-suite-cache into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-15-1610
Chat: C-2026-12-13-1850
Request: none (rendered by lane-run, no chat URL known for C-2026-12-13-1850)
Lane: full (merge; 1 conflict: `docs/log-inbox/harness.md` measured)
Status: eseguito 2026-12-15 · lane merge · 2edd931eb · verifica visiva passata 2026-12-15 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-15-1610 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `88c3c5b9c`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `harness-suite-cache` into the trunk with one merge commit, `--no-ff`, of the explicit sha `c11313d98`, in the shape of `1f4586a8a` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `d28186bd3`. The branch carries, on top of the base, 3 commits:

- `c11313d98` docs: RC-63, P16, gates, log entry and Status flip (P-2026-12-15-1530)
- `471c3fdca` feat(lane-run): result cache for the direct merge's before-suite (P-2026-12-15-1530)
- `11799573b` docs: add prompt P-2026-12-15-1530, result cache for the before-suite of direct merges

The trunk carries, since the base, 14 commits:

- `88c3c5b9c` docs: Status flip and log entry for the harness-trunk-lock merge (P-2026-12-15-1507)
- `63eea78f4` docs: log entry and Status flip, ebnf-rename-jjsem merged (P-2026-12-15-1525)
- `1f4586a8a` merge: ebnf-rename-jjsem into alfonso-frontend-jjtl (P-2026-12-15-1525)
- `31beecbdd` docs: add prompt P-2026-12-15-1525, merge ebnf-rename-jjsem into alfonso-frontend-jjtl
- `ab11c15c5` docs: P-2026-12-15-1355 executed, probe crops of hints and JjSem preview (P-2026-12-15-1355)
- `ca525b1e3` docs(log): codegen inbox entry, EBNF JjSem rewrite and hints (P-2026-12-15-1355)
- `b20308d5a` test(codegen): probe the EBNF inlay hints and JjSem Apply live (P-2026-12-15-1355)
- `0b8311721` fix(codegen): default-name seeds; two defaults of one rule stay bound (P-2026-12-15-1355)
- `4a7083bf0` fix(codegen): the EBNF import's diff ignores bindings left to default (P-2026-12-15-1355)
- `0f6f7cacb` feat(codegen): EBNF inlay hints for default names, (derived) renames (P-2026-12-15-1355)
- `48da75215` feat(codegen): the EBNF Apply carries feature renames into JjSem (P-2026-12-15-1355)
- `003c4cb02` feat(opsem): rewrite JjSem feature references on a rename (P-2026-12-15-1355)
- `0431153eb` feat(codegen): defaulted features in the EBNF source map (P-2026-12-15-1355)
- `06e30c8da` docs: add prompt P-2026-12-15-1355, JjSem rewrite on rename, default names in the source map, inlay hints

Measured by `lane-run merge` at 2026-12-15 16:10, trunk at `88c3c5b9c`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl c11313d98`: 1 conflict: `docs/log-inbox/harness.md`.
- Files changed since the base: 7 on the branch side, 25 on the trunk side; on both sides: `docs/log-inbox/harness.md`.
- `git diff --name-only d28186bd3 c11313d98 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: `docs/PROTOCOL.md`.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-15_1530_prompt_harness_before_suite_cache.md` (eseguito 2026-12-15 · lane full · 471c3fdca · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md).
- `git worktree list`: `harness-suite-cache` in `/Users/alfonso/jjodel-w-suitecache`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Findings.** governance files changed on the branch: `docs/PROTOCOL.md`; launch allowed by Alfonso's yes (`--governance-goahead`, 2026-12-15 16:10)

**Direct.** `lane-run merge --direct` fell back:

- governance files changed on the branch: `docs/PROTOCOL.md`

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `c11313d98` is the tip of `harness-suite-cache`; the prompt files of the branch read `Status: eseguito` at `c11313d98`; `git worktree list` shows `harness-suite-cache` only in `/Users/alfonso/jjodel-w-suitecache`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl c11313d98` (measured above: 1 conflict: `docs/log-inbox/harness.md`). `git diff --name-only d28186bd3 c11313d98 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only d28186bd3 alfonso-frontend-jjtl` with `git diff --name-only d28186bd3 c11313d98` (measured above: `docs/log-inbox/harness.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-63` (branch); control: `- **RC-64**` none.
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — feat: result cache for the direct merge's before-suite (P-2026-12-15-1530)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — feat: EBNF default names in the source map, JjSem rewrite on rename, inlay hints` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — merge: ebnf-rename-jjsem into alfonso-frontend-jjtl (P-2026-12-15-1525)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — merge: harness-trunk-lock into alfonso-frontend-jjtl (P-2026-12-15-1507)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit c11313d98`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: harness-suite-cache into alfonso-frontend-jjtl (P-2026-12-15-1610)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `c11313d98` in `/Users/alfonso/jjodel-w-suitecache`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-suitecache`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 88c3c5b9c HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/harness.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the harness-suite-cache merge (P-2026-12-15-1610)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-suitecache`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
