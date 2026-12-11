# Prompt: merge jjsem-fragments-view into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-11-0149
Chat: C-2026-12-10-2336
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (merge of jjsem-fragments-view launched by chat C-2026-12-10-2336)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-11-0149 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `950af50ae`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-fragments-view` into the trunk with one merge commit, `--no-ff`, of the explicit sha `cde4be18e`, in the shape of `950af50ae` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `20a70b064`. The branch carries, on top of the base, 4 commits:

- `cde4be18e` docs: R-OPS-22..24, log and crops of the Fragments view (P-2026-12-10-2351)
- `02f7f2278` feat(opsem): Fragments view of a JjSem semantics, slice 2 (P-2026-12-10-2351)
- `755f2d62f` feat(opsem): symbolic fragments of a JjSem semantics, cross-checked (P-2026-12-10-2351)
- `cd75d3fe1` docs(prompts): notes after the labels lane for the Fragments slice (P-2026-12-10-2351)

The trunk carries, since the base, 22 commits:

- `950af50ae` merge: ebnf-rename-identity into alfonso-frontend-jjtl (P-2026-12-11-0136)
- `006ea8a0c` docs: add prompt P-2026-12-11-0136, merge ebnf-rename-identity into alfonso-frontend-jjtl
- `52f55f8bd` merge: rtxt-registry-rows into alfonso-frontend-jjtl (P-2026-12-11-0122)
- `a4435f8cc` docs: add prompt P-2026-12-11-0122, merge rtxt-registry-rows into alfonso-frontend-jjtl
- `472a3de8e` docs: log entry and Status of the EBNF rename identity lane (P-2026-12-11-0030)
- `7c7d816e0` fix(textual): EBNF Apply renames via temporary names and verifies them (P-2026-12-11-0030)
- `54d6ccaa1` feat(textual): rename identity on an EBNF Apply from the stored text (P-2026-12-11-0030)
- `d8b6b76d3` docs(decisions): R-TXT-72..96 and R-TXT-109..115 registered (P-2026-12-11-0041)
- `6a0842f9f` merge: node-local-repair into alfonso-frontend-jjtl (P-2026-12-11-0031)
- `c0f01398a` docs(prompts): registry lane renumbered P-2026-12-11-0041 (ID collision)
- `12bd2d984` docs(prompts): registry lane renumbered P-2026-12-11-0041 (ID collision)
- `9fd64c7e4` docs: add prompt P-2026-12-11-0031, merge node-local-repair into alfonso-frontend-jjtl
- `62f3ab698` docs(prompts): add prompt P-2026-12-11-0031
- `dc52b5c6c` docs(prompts): add prompt P-2026-12-11-0030
- `d43a25f8c` merge: ebnf-delta-identity-discovery into alfonso-frontend-jjtl (P-2026-12-11-0022)
- `dbf4b8f5f` docs: add prompt P-2026-12-11-0022, merge ebnf-delta-identity-discovery into alfonso-frontend-jjtl
- `fa51a43cc` docs(discovery): identity and co-evolution on an EBNF Apply (P-2026-12-10-2352)
- `205fd8581` docs: log entry and Status flip, node-local side swap (P-2026-12-10-2250)
- `724767020` docs(prompts): front slug of the EBNF identity discovery (P-2026-12-10-2352)
- `706c85ad3` fix(editor-v2): node-local side swap for edges crossing near a node (P-2026-12-10-2250)
- `234152610` docs: discovery, node-local side swap repair (P-2026-12-10-2250)
- `76c01851a` docs: add prompt P-2026-12-10-2250, node-local crossing repair

Measured by `lane-run merge` at 2026-12-11 01:49, trunk at `950af50ae`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl cde4be18e`: zero conflicts.
- Files changed since the base: 16 on the branch side, 21 on the trunk side; on both sides: `docs/decisions.md`.
- `git diff --name-only 20a70b064 cde4be18e -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `jjsem-fragments-view` in `/Users/alfonso/jjodel-w-jjsemfragview`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-11-0149/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `cde4be18e` is the tip of `jjsem-fragments-view`; the prompt files of the branch read `Status: eseguito` at `cde4be18e`; `git worktree list` shows `jjsem-fragments-view` only in `/Users/alfonso/jjodel-w-jjsemfragview`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl cde4be18e` (measured above: zero conflicts). `git diff --name-only 20a70b064 cde4be18e -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 20a70b064 alfonso-frontend-jjtl` with `git diff --name-only 20a70b064 cde4be18e` (measured above: `docs/decisions.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-22` (branch), `R-OPS-23` (branch), `R-OPS-24` (branch), `R-TXT-72` (trunk), `R-TXT-73` (trunk), `R-TXT-74` (trunk), `R-TXT-75` (trunk), `R-TXT-76` (trunk), `R-TXT-77` (trunk), `R-TXT-78` (trunk), `R-TXT-79` (trunk), `R-TXT-80` (trunk), `R-TXT-81` (trunk), `R-TXT-82` (trunk), `R-TXT-83` (trunk), `R-TXT-84` (trunk), `R-TXT-85` (trunk), `R-TXT-86` (trunk), `R-TXT-87` (trunk), `R-TXT-88` (trunk), `R-TXT-89` (trunk), `R-TXT-90` (trunk), `R-TXT-91` (trunk), `R-TXT-92` (trunk), `R-TXT-93` (trunk), `R-TXT-94` (trunk), `R-TXT-95` (trunk), `R-TXT-96` (trunk), `R-TXT-109` (trunk), `R-TXT-110` (trunk), `R-TXT-111` (trunk), `R-TXT-112` (trunk), `R-TXT-113` (trunk), `R-TXT-114` (trunk), `R-TXT-115` (trunk); control: `- **R-TXT-116**` none.
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-11 — ticket: Spans on attr declarations, so a Fragments dashed edge can point to its equation` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-11 — feat: JjSem Fragments view, slice 2 (P-2026-12-10-2351)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-10 — discovery(codegen): identity and co-evolution on an EBNF Apply (P-2026-12-10-2352)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-11 — docs(decisions): R-TXT-72..96 and R-TXT-109..115 registered (P-2026-12-11-0041)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-11 — feat(codegen): EBNF Apply rename identity from the stored text, slice 1 (P-2026-12-11-0030)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-10 — fix: node-local side swap for edges crossing near a shared node (P-2026-12-10-2250)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit cde4be18e`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-fragments-view into alfonso-frontend-jjtl (P-2026-12-11-0149)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `cde4be18e` in `/Users/alfonso/jjodel-w-jjsemfragview`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-jjsemfragview`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 950af50ae HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/object-layer.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the jjsem-fragments-view merge (P-2026-12-11-0149)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-jjsemfragview`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
