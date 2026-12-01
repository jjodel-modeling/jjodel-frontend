# Prompt: merge origin-sync-2026-12-01 into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-01-1221
Chat: C-2026-12-01-1207
Request: none (rendered by lane-run, no chat URL known for C-2026-12-01-1207)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-01 · lane merge · 17ec7d3fc · verifica visiva passata 2026-12-01 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-1221 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `78c329e28`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `origin-sync-2026-12-01` into the trunk with one merge commit, `--no-ff`, of the explicit sha `734dbfcd9`, in the shape of `78c329e28` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `e4abc9881`. The branch carries, on top of the base, 18 commits:

- `734dbfcd9` Merge branch 'staging' into alfonso-frontend-jjtl
- `347183a2c` Merge pull request #227 from jjodel-modeling/claude/fix-ghost-parents-multi-805298
- `01c736646` docs(log): entry for ghost-parent connector fix (P-2026-11-25-1445)
- `74ac7b180` fix(#225): anchor ghost-parent connectors at node top-center (P-2026-11-25-1445)
- `4188e1601` Merge pull request #226 from jjodel-modeling/225-add-the-possibility-of-hiding-relations-in-metamodel-editor
- `29290c13f` docs(#225): log entry for hide relations (P-2026-11-25-1400)
- `b003cfd4a` feat(#225): add Hide inheritance to the M2 context menu (P-2026-11-25-1400)
- `0bbf43e1f` feat(#225): add Hide relation flag on M2 references (P-2026-11-25-1400)
- `07f20949d` Merge pull request #224 from jjodel-modeling/223-save-arrow-positions-and-shape-in-models-and-metamodels-canvases
- `5a739aaef` docs(#223): record arrow geometry fix (P-2026-11-20-1100)
- `a33ddef05` fix(#223): preserve editor-v2 arrow geometry (P-2026-11-20-1100)
- `84c23588d` docs: log entry for the #192 JjEL console fix
- `adff9195e` fix(#192): Jjodie JjEL console reads the active model's metamodel
- `92fe35009` docs: log entry for the #222 Extends bar fix
- `e90fccd5e` fix(#222): Extends bar always shown, multi-select chips stay in the box
- `08f9fe08e` docs(#221): JjEL SPEC aligned with the evaluator, validation in 8.4
- `a88f43556` docs: log entry for the #220 Validate metamodel fix
- `7fcbb4c14` fix(#220): Validate reads the instances of the model's own metamodel

The trunk carries, since the base, 36 commits:

- `78c329e28` merge: dcn-oracle-f3 into alfonso-frontend-jjtl (P-2026-12-01-1149)
- `8b306dd56` docs: add prompt P-2026-12-01-1149, merge dcn-oracle-f3 into alfonso-frontend-jjtl
- `09626dd00` docs: log entry for the dcn oracle slice f3 (P-2026-12-01-1041)
- `a36eb1536` test(dcn): resumable full-product BFS for the oracle probe (P-2026-12-01-1041)
- `4111e6dfb` test(dcn): stand-in and app evaluation contexts compared on the drone (P-2026-12-01-1041)
- `c9e939e04` docs: prompts for the dcn oracle slices f2, f3 (P-2026-12-01-1040, P-2026-12-01-1041)
- `d5987b1bc` docs: Status flip and log entry for the dcn-oracle-f1 merge (P-2026-12-01-1034)
- `682726dea` merge: dcn-oracle-f1 into alfonso-frontend-jjtl (P-2026-12-01-1034)
- `f242d8706` docs: add prompt P-2026-12-01-1034, merge dcn-oracle-f1 into alfonso-frontend-jjtl
- `20b750d4d` docs: dcn inbox entry for the f1 oracle probes (P-2026-12-01-0926)
- `8c0cc1782` test(dcn): drone oracle probe (P-2026-12-01-0926)
- `ccc5ef5ad` fix(dcn): oracle bridge keeps unwritten unmirrored slots as constants (P-2026-12-01-0926)
- `82e642edd` docs: Status flip and log entry for the dcn-enum-literal merge (P-2026-12-01-0955)
- `79585b83d` merge: alfonso-frontend-jjtl into dcn-oracle-f1 for slice f0 (P-2026-12-01-0926)
- `e44aef05d` merge: dcn-enum-literal into alfonso-frontend-jjtl (P-2026-12-01-0955)
- `150705db1` docs: add prompt P-2026-12-01-0955, merge dcn-enum-literal into alfonso-frontend-jjtl
- `3f2325cae` docs: log entry for the DCN enumeration-literal fix (P-2026-12-01-0925)
- `69fe724bc` fix(dcn): resolve enumeration literals in the DCN binding (P-2026-12-01-0925)
- `5824a25bd` docs(log): dcn inbox entry, oracle slice f1 step 1 (P-2026-12-01-0926)
- `5a5a9a870` feat(dcn): trace oracle for dcn_to_esm (P-2026-12-01-0926)
- `7d1771ede` docs(discovery): DCN binding and enumeration literals, Phase 1 (P-2026-12-01-0925)
- `f9853bdfb` docs: R-DCN-66..68 and prompts for the dcn oracle slices f0, f1 (P-2026-12-01-0925, P-2026-12-01-0926)
- `97de75683` docs: Status flip and log entry for the dcn-oracle-disc merge (P-2026-12-01-0915)
- `6ff3fc945` merge: dcn-oracle-disc into alfonso-frontend-jjtl (P-2026-12-01-0915)
- `5f01932ed` docs: add prompt P-2026-12-01-0915, merge dcn-oracle-disc into alfonso-frontend-jjtl
- `537835927` docs(log): dcn inbox entry and ticket, trace oracle discovery (P-2026-12-01-0710)
- `af43d17c1` docs(discovery): trace oracle for dcn_to_esm (P-2026-12-01-0710)
- `219233d9c` docs: Status flip and log entry for the dcn-ol-ratify merge (P-2026-12-01-0655)
- `61b2caa46` merge: dcn-ol-ratify into alfonso-frontend-jjtl (P-2026-12-01-0655)
- `23adb8415` docs: add prompt P-2026-12-01-0655, merge dcn-ol-ratify into alfonso-frontend-jjtl
- `7caaaf052` docs: Status flip, DCN to the object layer ratified (P-2026-12-01-0650)
- `c865dbe59` docs(prompts): discovery of the dcn_to_esm trace oracle (P-2026-12-01-0710)
- `dad387c50` docs: log entry, DCN to the object layer ratified (P-2026-12-01-0650)
- `1fe4c0c84` docs: memo to the object-layer and simulator fronts on DCN slice 3 (P-2026-12-01-0650)
- `38d3055fa` docs: object layer note, §9.4 ratified, R-OL-9 in §9.2 (P-2026-12-01-0650)
- `59a0b6c9e` docs: R-OL-9..12 and R-DCN-63..65, DCN to the object layer ratified (P-2026-12-01-0650)

Measured by `lane-run merge` at 2026-12-01 12:21, trunk at `78c329e28`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 734dbfcd9`: zero conflicts.
- Files changed since the base: 30 on the branch side, 25 on the trunk side; on both sides: none.
- `git diff --name-only e4abc9881 734dbfcd9 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `origin-sync-2026-12-01` in no worktree; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** `lane-run merge --direct` fell back:

- the origin-sync-2026-12-01 side changes test files and has no worktree to count them in

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `734dbfcd9` is the tip of `origin-sync-2026-12-01`; the prompt files of the branch read `Status: eseguito` at `734dbfcd9`; `git worktree list` shows `origin-sync-2026-12-01` only in no worktree.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 734dbfcd9` (measured above: zero conflicts). `git diff --name-only e4abc9881 734dbfcd9 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only e4abc9881 alfonso-frontend-jjtl` with `git diff --name-only e4abc9881 734dbfcd9` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-DCN-63` (trunk), `R-DCN-64` (trunk), `R-DCN-65` (trunk), `R-DCN-66` (trunk), `R-DCN-67` (trunk), `R-DCN-68` (trunk), `R-OL-9` (trunk), `R-OL-10` (trunk), `R-OL-11` (trunk), `R-OL-12` (trunk); control: `- **R-OL-13**` none.
   - `docs/log-inbox/192-jjel-console-metamodel.md`: the heading `## 2026-11-19 — fix(#192): Jjodie JjEL console reads the active model's metamodel` once (branch).
   - `docs/log-inbox/220-validate-metamodel.md`: the heading `## 2026-11-19 — fix(#220): Validate evaluates the model's instances when its metamodel is not the project's first` once (branch).
   - `docs/log-inbox/221-jjel-docs.md`: the heading `## 2026-11-19 — docs(#221): JjEL SPEC aligned with the evaluator, validation rules explained` once (branch).
   - `docs/log-inbox/222-extends-bar.md`: the heading `## 2026-11-19 — fix(#222): Extends bar always shown, multi-select chips stay inside the box` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — docs: DCN to the object layer ratified, rows, note §9.4, memo (P-2026-12-01-0650)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — merge: dcn-ol-ratify into alfonso-frontend-jjtl (P-2026-12-01-0655)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — discovery: trace oracle for dcn_to_esm (P-2026-12-01-0710)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — ticket: DCN sensor operations halt in the app, SensorStatus.Fault unresolved` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — merge: dcn-oracle-disc into alfonso-frontend-jjtl (P-2026-12-01-0915)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — fix: the DCN binding resolves enumeration literals (P-2026-12-01-0925)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — merge: dcn-enum-literal into alfonso-frontend-jjtl (P-2026-12-01-0955)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — feat: trace oracle for dcn_to_esm, slice f1 step 1 (P-2026-12-01-0926)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — test: drone trace oracle probe and dcn-to-esm-probe rework, slice f1 steps 2-3 (P-2026-12-01-0926)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — merge: dcn-oracle-f1 into alfonso-frontend-jjtl (P-2026-12-01-1034)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — test: dcn oracle f3, context equivalence and resumable full product (P-2026-12-01-1041)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 734dbfcd9`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: origin-sync-2026-12-01 into alfonso-frontend-jjtl (P-2026-12-01-1221)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `734dbfcd9` in no worktree, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from `no worktree/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 78c329e28 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of the `docs/log-inbox/` file of this branch's front (the branch adds headings to `docs/log-inbox/192-jjel-console-metamodel.md`, `docs/log-inbox/220-validate-metamodel.md`, `docs/log-inbox/221-jjel-docs.md`, `docs/log-inbox/222-extends-bar.md`), both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the origin-sync-2026-12-01 merge (P-2026-12-01-1221)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in no worktree.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
