# Prompt: merge tree-corridor-overlaps into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-13-1921
Chat: C-2026-12-10-1316
Request: https://claude.ai/code/session_01DQt9R3GEAraubdGddMBf8k (merge of tree-corridor-overlaps launched by chat C-2026-12-10-1316)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-13-1921 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `17606e712`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `tree-corridor-overlaps` into the trunk with one merge commit, `--no-ff`, of the explicit sha `77362af1b`, in the shape of `17606e712` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `85ecb141d`. The branch carries, on top of the base, 5 commits:

- `77362af1b` docs: P-2026-12-13-1345 status eseguito
- `5502ddeb2` docs: close P-2026-12-13-1345 (log entry, Status)
- `e5e645da2` fix(editor-v2): inheritance trees as fixed lane occupants (P-2026-12-13-1345)
- `596356000` docs(discovery): tree corridor overlaps, Phase 1 (P-2026-12-13-1345)
- `50492c4c3` docs: add prompt P-2026-12-13-1345, tree corridor overlaps

The trunk carries, since the base, 299 commits:

- `17606e712` merge: avoid-above-cap into alfonso-frontend-jjtl (P-2026-12-13-1850)
- `f23a0b87b` docs: add prompt P-2026-12-13-1850, merge avoid-above-cap into alfonso-frontend-jjtl
- `93b20ab0a` docs: add prompts P-2026-12-13-1650 (forwardEbnf call name) and P-2026-12-13-1651 (node 22 everywhere)
- `1113ebeaa` docs: P-2026-12-13-1640 status eseguito, log entry
- `ff94c4a14` merge: lane-run-node-engine into alfonso-frontend-jjtl (P-2026-12-13-1640)
- `68060882a` docs: close P-2026-12-11-1935 (log entry, Status)
- `fbcc78a47` docs: add prompt P-2026-12-13-1640, merge lane-run-node-engine into alfonso-frontend-jjtl
- `15b0b23a1` docs: P-2026-12-13-1301 status eseguito (P-2026-12-13-1301)
- `910bd93d6` docs: log entry, lane-run node engine (P-2026-12-13-1301)
- `a612490a1` docs: discovery report, one node engine for lanes and gates (P-2026-12-13-1301)
- `ea6f279db` docs(harness): lane-run engine in P16 and gates.md (P-2026-12-13-1301)
- `492ca1f07` feat(harness): lane-run runs lanes and gates on the .nvmrc engine (P-2026-12-13-1301)
- `2f6ced8ac` docs: add prompts P-2026-12-13-1300 (seeded corpus generators) and P-2026-12-13-1301 (lane-run node engine)
- `0752c0d33` docs: P-2026-12-13-1333 status eseguito (resolved), P-2026-12-13-1250 superseded, log entry
- `e0d8b03e8` merge: trunk-reds-fix into alfonso-frontend-jjtl (P-2026-12-13-1333)
- `705acc252` docs: add prompt P-2026-12-13-1333, merge trunk-reds-fix into alfonso-frontend-jjtl
- `5954af97f` Revert "docs: Corregge and Causa on the two 2026-12-04 log entries (P-2026-12-13-1210)"
- `fd2caa642` docs: ticket on JjSem card layout faults
- `7e4f75e38` docs: status of P-2026-12-13-1210 to eseguito (partial: requiredRepeats left to a follow-up)
- `1d16c358f` docs: log entry, trunk reds lane, partial (P-2026-12-13-1210)
- `949b95459` docs: discovery of the trunk reds, requiredRepeats engine-dependent (P-2026-12-13-1210)
- `b77df1c19` docs: P-2026-12-05-2330 names the registered front codegen (P-2026-12-13-1210)
- `7bb8018ed` docs: Corregge and Causa on the two 2026-12-04 log entries (P-2026-12-13-1210)
- `5ad8b52b4` test(editor-v2): selected viewpoint entry draws no bar (P-2026-12-13-1210)
- `4959e46d8` docs: add prompt P-2026-12-13-1210, trunk reds fix
- `2b7d6841e` docs: RC-56 ratified by Alfonso, row in decisions.md, P16 updated
- `61f3928fd` docs: Status flip and log entry for the lane-run-trunk-lock merge (P-2026-12-13-1055)
- `e5624db58` merge: lane-run-trunk-lock into alfonso-frontend-jjtl (P-2026-12-13-1055)
- `f844c9be3` docs: add prompt P-2026-12-13-1055, merge lane-run-trunk-lock into alfonso-frontend-jjtl
- `a8f3fb518` docs: P-2026-12-13-1020 status eseguito (P-2026-12-13-1020)
- `b28d56bd2` docs: log entry, lane-run tree lock (P-2026-12-13-1020)
- `a86a9cb51` docs: P16, one merge at a time on a receiving tree (P-2026-12-13-1020)
- `7cb18a5ed` feat(harness): lane-run merge takes a tree lock, busy exits 3 (P-2026-12-13-1020)
- `08e7ed19b` docs: add prompt P-2026-12-13-1020, lane-run trunk lock
- `21c64401d` docs: session checkpoint, EBNF required parts without brackets (C-2026-12-12-1200)
- `a72777686` merge: ebnf-required-parts-3 into alfonso-frontend-jjtl (P-2026-12-13-0707)
- `18ae4ca2b` docs: add prompt P-2026-12-13-0707, merge ebnf-required-parts-3 into alfonso-frontend-jjtl
- `342f99325` docs: P-2026-12-13-0608 status eseguito (P-2026-12-13-0608)
- `1b04785d5` docs: log entry, EBNF required parts slice 3 (P-2026-12-13-0608)
- `db3f1591e` test(codegen): the 2..* print test kills the item {item} mutant (P-2026-12-13-0608)
- and 259 more: `git log --oneline 85ecb141d..17606e712`

Measured by `lane-run merge` at 2026-12-13 19:21, trunk at `17606e712`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 77362af1b`: zero conflicts.
- Files changed since the base: 9 on the branch side, 222 on the trunk side; on both sides: `docs/log-inbox/maintenance.md`.
- `git diff --name-only 85ecb141d 77362af1b -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-13_1345_prompt_tree_corridor_overlaps.md` (eseguito 2026-12-13 · lane full · Phase 2 e5e645da2 (visual GO owed) · log entry in docs/log-inbox/maintenance.md).
- `git worktree list`: `tree-corridor-overlaps` in `/Users/alfonso/jjodel-w-treecorr`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-13-1921/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `77362af1b` is the tip of `tree-corridor-overlaps`; the prompt files of the branch read `Status: eseguito` at `77362af1b`; `git worktree list` shows `tree-corridor-overlaps` only in `/Users/alfonso/jjodel-w-treecorr`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 77362af1b` (measured above: zero conflicts). `git diff --name-only 85ecb141d 77362af1b -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 85ecb141d alfonso-frontend-jjtl` with `git diff --name-only 85ecb141d 77362af1b` (measured above: `docs/log-inbox/maintenance.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-56` (trunk), `R-TXT-117` (trunk), `R-TXT-118` (trunk), `R-TXT-119` (trunk), `R-OPS-25` (trunk), `R-OPS-26` (trunk), `R-OPS-27` (trunk), `R-OPS-28` (trunk), `R-OPS-29` (trunk), `R-OPS-30` (trunk), `R-OPS-31` (trunk), `R-OPS-32` (trunk), `R-OPS-33` (trunk), `R-OPS-34` (trunk), `R-OPS-35` (trunk), `R-OPS-36` (trunk), `R-OPS-37` (trunk), `R-OPS-38` (trunk), `R-OPS-39` (trunk), `R-OPS-40` (trunk), `R-OPS-41` (trunk), `R-OPS-42` (trunk), `R-OPS-43` (trunk); control: `- **R-OPS-44**` none.
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-13 — fix: inheritance trees as fixed lane occupants (P-2026-12-13-1345)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-12 — feat(codegen): aliases and expression rules of an EBNF take the suffix _ (P-2026-12-12-0035)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-13 — discovery(codegen): required parts of the EBNF dialect without brackets (P-2026-12-13-0106)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-13 — feat(codegen): EBNF required parts without brackets, slice 1, hard stop (P-2026-12-13-0150)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-13 — feat(codegen): EBNF required parts without brackets, slice 1 (P-2026-12-13-0150)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-13 — test(codegen): EBNF required parts slice 1, two tests off the bracketed print (P-2026-12-13-0415)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-13 — feat(codegen): EBNF required parts without brackets, slice 2, the import reads one or more (P-2026-12-13-0458)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-13 — feat(codegen): EBNF required parts without brackets, slice 3, the printer prints one or more (P-2026-12-13-0608)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-13 — feat: lane-run merge takes a tree lock, busy exits 3 (P-2026-12-13-1020)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-13 — merge: lane-run-trunk-lock into alfonso-frontend-jjtl (P-2026-12-13-1055)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-13 — feat: lane-run runs lanes and gates on the .nvmrc node engine (P-2026-12-13-1301)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-13 — merge: lane-run-node-engine into alfonso-frontend-jjtl (P-2026-12-13-1640)` once (trunk).
   - `docs/log-inbox/jjsem-done-bullseye.md`: the heading `## 2026-12-13 — feat: JjSem views, done drawn as a bull's eye` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-13 — fix: trunk reds, three fixed, requiredRepeats engine-dependent (P-2026-12-13-1210)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-13 — merge: trunk-reds-fix into alfonso-frontend-jjtl (P-2026-12-13-1333)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-12 — fix: node avoidance above the 10-node cap (P-2026-12-11-1935)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — discovery: the fragment form of JjSem and its editing (P-2026-12-12-0036)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S1, the parser reads it (P-2026-12-12-0125)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S2, desugar Tiny, the gate holds (P-2026-12-12-0200)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S3, the Fragments model reads the form (P-2026-12-12-1050)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S4, the views draw the form (P-2026-12-12-1110)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S5, named exits (P-2026-12-12-1205)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S5b, the Model view reads the origin map (P-2026-12-12-1241)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem slice S6a, owner equations in the core (P-2026-12-12-1305)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem slice S6b, the fragment form uses owner equations (P-2026-12-12-1328)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S7, Monaco tokens and span ranges (P-2026-12-12-1410)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S8a, edits as text patches (P-2026-12-12-1438)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S5c, exit points in the Fragments view (P-2026-12-12-1816)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S6c, a hand-written owner (P-2026-12-12-1907)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — discovery: JjSem fragment editing on its card, slice S8b Phase 1 (P-2026-12-12-1949)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form slice S8b-1, addresses and patches for the card editor (P-2026-12-12-2014)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S8b-2, the card applies a patch (P-2026-12-12-2052)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S8b-3, picks and menus on the card (P-2026-12-12-2148)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-12 — feat: JjSem fragment form, slice S8b-4, text boxes on the card (P-2026-12-12-2255)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — discovery: JjSem efficiency, execution and verification cost (P-2026-12-13-0115)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — merge: jjsem-efficiency-discovery into alfonso-frontend-jjtl (P-2026-12-13-0147)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — perf: OL nucleus, pc-indexed guards and one scan per step (P-2026-12-13-0145)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — merge: ol-nucleus-pc-index into alfonso-frontend-jjtl (P-2026-12-13-0245)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — discovery: deterministic OL SMV emission, impact note (P-2026-12-13-0146)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — merge: ol-smv-deterministic-discovery into alfonso-frontend-jjtl (P-2026-12-13-0306)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — perf: OL nucleus, guards and effects compiled once to closures (P-2026-12-13-0310)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — merge: ol-nucleus-compiled-guards into alfonso-frontend-jjtl (P-2026-12-13-0416)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — discovery: JjSem benches, tuned hand interpreter and idle rerun (P-2026-12-13-0311)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — merge: jjsem-bench-idle-rerun into alfonso-frontend-jjtl (P-2026-12-13-0531)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — ticket: JjSem cards: final arcs cross the owner arcs, refusal text runs past the card` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 77362af1b`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: tree-corridor-overlaps into alfonso-frontend-jjtl (P-2026-12-13-1921)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `77362af1b` in `/Users/alfonso/jjodel-w-treecorr`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-treecorr`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 17606e712 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/maintenance.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the tree-corridor-overlaps merge (P-2026-12-13-1921)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-treecorr`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
