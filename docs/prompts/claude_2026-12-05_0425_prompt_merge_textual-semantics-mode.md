# Prompt: merge textual-semantics-mode into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-05-0425
Chat: C-2026-12-05-0140
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi (merge of textual-semantics-mode launched by chat C-2026-12-05-0140)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-05-0425 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `17e212547`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `textual-semantics-mode` into the trunk with one merge commit, `--no-ff`, of the explicit sha `eac48403c`, in the shape of `17e212547` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `74dad43e7`. The branch carries, on top of the base, 6 commits:

- `eac48403c` docs: flip Status of P-2026-12-05-0343
- `83d4f9bd3` docs(log): the Semantics mode of the Text tab, codegen inbox (P-2026-12-05-0343)
- `4e9022ae6` docs(discovery): crops of the Semantics mode (P-2026-12-05-0343)
- `088f69d9d` feat(textual): the Semantics mode of the Text tab (P-2026-12-05-0343)
- `6e451d242` docs(discovery): the Semantics mode of the Text tab (P-2026-12-05-0343)
- `da0932010` docs: prompt P-2026-12-05-0343

The trunk carries, since the base, 15 commits:

- `17e212547` merge: ol-nucleus into alfonso-frontend-jjtl (P-2026-12-05-0417)
- `6dbb7ffea` docs: add prompt P-2026-12-05-0417, merge ol-nucleus into alfonso-frontend-jjtl
- `7c67b23f5` docs: Status flip of P-2026-12-05-0357
- `0f4197b4f` merge: ol-nucleus takes alfonso-frontend-jjtl (P-2026-12-05-0357)
- `f62db0f5a` docs: add prompt P-2026-12-05-0357, merge alfonso-frontend-jjtl into ol-nucleus
- `222971379` merge: opsem-free-initials into alfonso-frontend-jjtl (P-2026-12-05-0341)
- `3cb3afbe7` docs: add prompt P-2026-12-05-0341, merge opsem-free-initials into alfonso-frontend-jjtl
- `02d096013` docs(log): object-layer inbox, opsem free initials (P-2026-12-05-0326)
- `df4b65cfb` docs: OPS-9 workaround removed, Status of the prompt (P-2026-12-05-0326)
- `a7d7e7853` fix(opsem): free initials through R-OL-20, OPS-9 placeholder removed (P-2026-12-05-0326)
- `53b66d3de` docs: Status flip and log entry for the OL nucleus (P-2026-12-05-0253)
- `e8eff90e1` feat(object-layer): the OL nucleus over OlFlatProgram (P-2026-12-05-0253)
- `4ec94f365` docs: prompt P-2026-12-05-0326
- `0ef3fb7cc` docs: discovery of the OL nucleus (P-2026-12-05-0253)
- `3b37213ad` docs: prompt P-2026-12-05-0253

Measured by `lane-run merge` at 2026-12-05 04:25, trunk at `17e212547`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl eac48403c`: zero conflicts.
- Files changed since the base: 12 on the branch side, 18 on the trunk side; on both sides: none.
- `git diff --name-only 74dad43e7 eac48403c -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-05_0343_prompt_semantics_mode.md` (eseguito 2026-12-05 · lane full · 6e451d242 (discovery), 088f69d9d (code), 4e9022ae6 (crops) · gates green but the tiny.oracle TS2345 fixed on the trunk (222971379) · probe ALL GREEN at 3147 · log entry in docs/log-inbox/codegen.md).
- `git worktree list`: `textual-semantics-mode` in `/Users/alfonso/jjodel-w-semmode`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-05-0425/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `eac48403c` is the tip of `textual-semantics-mode`; the prompt files of the branch read `Status: eseguito` at `eac48403c`; `git worktree list` shows `textual-semantics-mode` only in `/Users/alfonso/jjodel-w-semmode`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl eac48403c` (measured above: zero conflicts). `git diff --name-only 74dad43e7 eac48403c -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 74dad43e7 alfonso-frontend-jjtl` with `git diff --name-only 74dad43e7 eac48403c` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-05 — feat: the Semantics mode of the Text tab (lane L4)` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-05 — fix: opsem free initials through R-OL-20, OPS-9 placeholder removed (P-2026-12-05-0326)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-05 — feat: the OL nucleus, a SimNucleus over OlFlatProgram (P-2026-12-05-0253)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit eac48403c`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: textual-semantics-mode into alfonso-frontend-jjtl (P-2026-12-05-0425)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `eac48403c` in `/Users/alfonso/jjodel-w-semmode`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-semmode`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 17e212547 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/codegen.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the textual-semantics-mode merge (P-2026-12-05-0425)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-semmode`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
