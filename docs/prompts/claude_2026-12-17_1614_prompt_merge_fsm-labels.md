# Prompt: merge fsm-labels into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-17-1614
Chat: C-2026-12-10-1316
Request: https://claude.ai/code/session_01DQt9R3GEAraubdGddMBf8k (merge of fsm-labels launched by chat C-2026-12-10-1316)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-17-1614 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `558442856`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `fsm-labels` into the trunk with one merge commit, `--no-ff`, of the explicit sha `adb22571c`, in the shape of `558442856` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `e7d62ca87`. The branch carries, on top of the base, 7 commits:

- `adb22571c` docs: revert the 2026-12-04 log fields fix, it cannot cross a merge under check:addonly (P-2026-12-17-0821)
- `baed46d06` docs: status of P-2026-12-17-0821 to eseguito (P-2026-12-17-0821)
- `018632100` docs: log entry and L1 bounds ticket, fsm labels lane (P-2026-12-17-0821)
- `e1e820d30` feat(editor-v2): turn squeezed edge labels along vertical lines (P-2026-12-17-0821)
- `4aaa99180` docs: Corregge and Causa on the two 2026-12-04 log entries (P-2026-12-17-0821)
- `61a5a85ac` docs(discovery): fsm label slots, Phase 1 (P-2026-12-17-0821)
- `53d1d7e88` docs: add prompt P-2026-12-17-0821, fsm label slots discovery

The trunk carries, since the base, 20 commits:

- `558442856` merge: tree-detour into alfonso-frontend-jjtl (P-2026-12-17-1515)
- `703c660d6` docs: add prompt P-2026-12-17-1515, merge tree-detour into alfonso-frontend-jjtl
- `ac67a88b3` docs: Status flip and log entry for the jjsem-optional-slot merge (P-2026-12-17-1421)
- `88f5dae33` docs: close P-2026-12-17-0820 Phase 2 (Status) (P-2026-12-17-0820)
- `678a7842b` docs: tree-detour inbox entry for slice P1+P2+P2N (P-2026-12-17-0820)
- `bb18c0c1c` merge: jjsem-optional-slot into alfonso-frontend-jjtl (P-2026-12-17-1421)
- `939d3a278` docs: add prompt P-2026-12-17-1421, merge jjsem-optional-slot into alfonso-frontend-jjtl
- `79225980e` fix(editor-v2): tree detour side by ports, turn-level swap (P-2026-12-17-0820)
- `ccbdb086a` docs: R-OPS-70 corrected, the single null label (P-2026-12-16-2202)
- `4d83109bf` feat(opsem): the choice of x.f ?? T labels only its null exit (P-2026-12-16-2202)
- `4097cda88` docs: discovery report, tree detour and then/else crossing (P-2026-12-17-0820)
- `a445e5045` docs: add prompt P-2026-12-17-0820, tree detour  discovery
- `e65dcd980` docs: log entry and chain ticket, x.f ?? T (P-2026-12-16-2202)
- `0646ecda3` docs: R-OPS-68..72, x.f ?? T in JjSem fragments (P-2026-12-16-2202)
- `6c6033b54` test(opsem): the app probe and crops of x.f ?? T (P-2026-12-16-2202)
- `32147ad3c` feat(textual): bounds for the metamodel tab's Semantics editor (P-2026-12-16-2202)
- `03382b347` feat(opsem): the choice of x.f ?? T in the Fragments view and bar (P-2026-12-16-2202)
- `63b16c30e` feat(opsem): x.f ?? T, the explicit choice on an optional slot (P-2026-12-16-2202)
- `799a0f924` docs: discovery, an explicit choice on an optional slot (P-2026-12-16-2202)
- `a4c94a8dc` docs: add prompt P-2026-12-16-2202, an explicit choice on an optional slot

Measured by `lane-run merge` at 2026-12-17 16:14, trunk at `558442856`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl adb22571c`: zero conflicts.
- Files changed since the base: 7 on the branch side, 36 on the trunk side; on both sides: none.
- `git diff --name-only e7d62ca87 adb22571c -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-17_0821_prompt_fsm_label_slots.md` (eseguito 2026-12-17 · lane fsm-labels · e1e820d30 · verifica visiva passata 2026-12-17 (page probe s1..s3, screenshots read by the lane; Alfonso not yet)).
- `git worktree list`: `fsm-labels` in `/Users/alfonso/jjodel-w-fsmlabels`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-17-1614/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `adb22571c` is the tip of `fsm-labels`; the prompt files of the branch read `Status: eseguito` at `adb22571c`; `git worktree list` shows `fsm-labels` only in `/Users/alfonso/jjodel-w-fsmlabels`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl adb22571c` (measured above: zero conflicts). `git diff --name-only e7d62ca87 adb22571c -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only e7d62ca87 alfonso-frontend-jjtl` with `git diff --name-only e7d62ca87 adb22571c` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-68` (trunk), `R-OPS-69` (trunk), `R-OPS-70` (trunk), `R-OPS-71` (trunk), `R-OPS-72` (trunk); control: `- **R-OPS-73**` none.
   - `docs/log-inbox/fsm-labels.md`: the heading `## 2026-12-17 — feat: turned edge labels along vertical lines on fsm (P-2026-12-17-0821)` once (branch).
   - `docs/log-inbox/fsm-labels.md`: the heading `## 2026-12-17 — ticket: L1 counts no line crossing on a single straight segment path` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-17 — ticket: JjSem Fragments view: draw a chain x.f ?? y.g ?? T, which compiles and is not drawn yet` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-17 — feat: x.f ?? T, the explicit choice on an optional slot in JjSem fragments (P-2026-12-16-2202)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-17 — merge: jjsem-optional-slot into alfonso-frontend-jjtl (P-2026-12-17-1421)` once (trunk).
   - `docs/log-inbox/tree-detour.md`: the heading `## 2026-12-17 — fix: then/else of If stop crossing on gcd2 (tree detour side, turn-level swap)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit adb22571c`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: fsm-labels into alfonso-frontend-jjtl (P-2026-12-17-1614)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `adb22571c` in `/Users/alfonso/jjodel-w-fsmlabels`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-fsmlabels`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 558442856 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/fsm-labels.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the fsm-labels merge (P-2026-12-17-1614)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-fsmlabels`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
