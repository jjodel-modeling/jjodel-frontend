# Prompt: merge dcn-crossing into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-28-2327
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (merge of dcn-crossing launched by chat C-2026-11-27-2037)
Lane: full (merge; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-11-28 · lane merge · 0affd1895 · verifica visiva passata 2026-11-28 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-2327 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `57a47fa09`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-crossing` into the trunk with one merge commit, `--no-ff`, of the explicit sha `59e7c7f45`, in the shape of `30746573b` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `b6c74fc47`. The branch carries, on top of the base, 10 commits:

- `59e7c7f45` docs(dcn): Status flip of the crossing discovery (P-2026-11-28-1510)
- `f7bb65ccd` docs(dcn): closure of the crossing lanes 1655 and 2025 (P-2026-11-28-2025)
- `2c27f2dee` docs(dcn): log entries of the crossing lanes 1655 and 2025 (P-2026-11-28-2025)
- `9ff329a9f` chore(dcn): crossing fixture and probe, from 1655 (P-2026-11-28-2025)
- `926a5fe9c` docs(dcn): prompt P-2026-11-28-2025, continuation of the crossing lane
- `b8624ea3d` docs(dcn): crossing spec amendment 6, fault and night as events
- `dec698c6a` docs(dcn): crossing spec amendments §7 and prompt P-2026-11-28-1655
- `9b7868b0e` docs(dcn): discovery of the crossing example, spec §6 points (P-2026-11-28-1510)
- `23f6291e3` docs(dcn): Front line in prompt P-2026-11-28-1510
- `3716aad2f` docs(dcn): spec of the traffic-light example and prompt P-2026-11-28-1510

The trunk carries, since the base, 47 commits:

- `57a47fa09` docs(prompts): Expression values along the JjTL trace, discovery (P-2026-11-28-2325)
- `c575cb43f` docs(prompts): front slug of P-2026-11-28-2245 is simulator
- `195202657` docs(prompts): simulator roles for dcn_to_esm machines, discovery (P-2026-11-28-2245)
- `318bad275` docs: Status flip and log entry for the ff-tickets merge (P-2026-11-28-2020)
- `30746573b` merge: ff-tickets into alfonso-frontend-jjtl (P-2026-11-28-2020)
- `98805dfef` docs(sessioni): checkpoint of chat C-2026-11-28-1305 (dcn_to_esm)
- `daed9d2d4` docs: Status flip and log entry for the dcn-esm-class merge (P-2026-11-28-1833)
- `23851650a` docs: add prompt P-2026-11-28-2020, merge ff-tickets into alfonso-frontend-jjtl
- `7d1324847` merge: dcn-esm-class into alfonso-frontend-jjtl (P-2026-11-28-1833)
- `610a0be1b` docs: add prompt P-2026-11-28-1833, merge dcn-esm-class into alfonso-frontend-jjtl
- `f57bc9d40` docs(dcn): close P-2026-11-28-1800
- `a1211a369` feat(dcn): satisfiable classifications of a viewpoint (P-2026-11-28-1800)
- `b50e5cb44` docs(prompts): classification space of a DCN viewpoint (P-2026-11-28-1800)
- `7db2d12fa` docs: Status flip and log entry for the dcn-esm-subst merge (P-2026-11-28-1749)
- `2d0444c81` docs(dcn): Status flip of the first-frame follow-ups (P-2026-11-28-1726)
- `d374d99a9` merge: dcn-esm-subst into alfonso-frontend-jjtl (P-2026-11-28-1749)
- `32a1195b8` docs(dcn): log entry and ticket of the first-frame follow-ups (P-2026-11-28-1726)
- `03cedc312` docs(dcn): the 0110 entry holds its own fields, not 0105's tail (P-2026-11-28-1726)
- `b33f3029c` test(probe): partition first frame starts from a named, settled canvas (P-2026-11-28-1726)
- `ab54ff915` docs: add prompt P-2026-11-28-1749, merge dcn-esm-subst into alfonso-frontend-jjtl
- `9fd16df73` docs(dcn): close P-2026-11-28-1630
- `39d5ac5ff` feat(jjel): printer, substitution and weakest precondition (P-2026-11-28-1630)
- `f76042cba` docs(dcn): prompt P-2026-11-28-1726, first-frame probe and log repair
- `da2355756` docs: Status flip and log entry for the partition-fix merge (P-2026-11-28-1613)
- `a8a2c4514` docs(stc): the write-back tests prompt takes the id P-2026-11-28-1652 (1630 was taken)
- `fb78831bf` docs(stc): prompt for the write-back tests of the instantiation STC (P-2026-11-28-1630)
- `cf9053c3e` docs(dcn): R-DCN-45..53 for dcn_to_esm, simulator memo, prompt (P-2026-11-28-1630)
- `e90b69b41` merge: partition-fix into alfonso-frontend-jjtl (P-2026-11-28-1613)
- `a38af06f3` docs: add prompt P-2026-11-28-1613, merge partition-fix into alfonso-frontend-jjtl
- `2908b9566` docs(dcn): R-GV-21 header without nested parentheses, parseRows reads it (P-2026-11-28-1505)
- `bad029e7c` docs: add prompt P-2026-11-28-1603, merge partition-fix into alfonso-frontend-jjtl
- `f6268c082` docs: Status flip and log entry for partition-fix takes the trunk (P-2026-11-28-1505)
- `dfb0fa0d0` docs(dcn): discovery for the DCN to ESM transformation (P-2026-11-28-1545)
- `8bf3aab0d` docs(prompts): file the dcn-esm discovery under the dcn front (P-2026-11-28-1545)
- `ed238cd2e` docs(prompts): discovery prompt for the dcn-esm front (P-2026-11-28-1545)
- `98c9bff6f` docs(dcn): R-GV-21 ratified, layer impact at ratification (P-2026-11-28-1505)
- `415919087` merge: alfonso-frontend-jjtl into partition-fix (P-2026-11-28-1505)
- `ee7a8d098` docs: add prompt P-2026-11-28-1505, partition-fix takes alfonso-frontend-jjtl
- `b615b0755` docs(dcn): log entry and Status of the partition first-frame fix (P-2026-11-28-0205)
- `c7401612c` docs(dcn): R-GV-21 and addendum section 14, children read before paint (P-2026-11-28-0205)
- and 7 more: `git log --oneline b6c74fc47..57a47fa09`

Measured by `lane-run merge` at 2026-11-28 23:27, trunk at `57a47fa09`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 59e7c7f45`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 8 on the branch side, 42 on the trunk side; on both sides: `docs/log-inbox/dcn.md`.
- `git diff --name-only b6c74fc47 59e7c7f45 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-28_1510_prompt_dcn_crossing_discovery.md` (eseguito 2026-11-28 · lane discovery · 9b7868b0e), `claude_2026-11-28_1655_prompt_dcn_crossing_fixture.md` (eseguito 2026-11-28 · lane full · 9ff329a9f · verifica visiva passata 2026-11-28), `claude_2026-11-28_2025_prompt_dcn_crossing_continue.md` (eseguito 2026-11-28 · lane full · 9ff329a9f · verifica visiva passata 2026-11-28).
- `git worktree list`: `dcn-crossing` in `/Users/alfonso/jjodel-w-crossing`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `59e7c7f45` is the tip of `dcn-crossing`; the prompt files of the branch read `Status: eseguito` at `59e7c7f45`; `git worktree list` shows `dcn-crossing` only in `/Users/alfonso/jjodel-w-crossing`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 59e7c7f45` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). `git diff --name-only b6c74fc47 59e7c7f45 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only b6c74fc47 alfonso-frontend-jjtl` with `git diff --name-only b6c74fc47 59e7c7f45` (measured above: `docs/log-inbox/dcn.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-GV-21` (trunk), `R-DCN-45` (trunk), `R-DCN-46` (trunk), `R-DCN-47` (trunk), `R-DCN-48` (trunk), `R-DCN-49` (trunk), `R-DCN-50` (trunk), `R-DCN-51` (trunk), `R-DCN-52` (trunk), `R-DCN-53` (trunk); control: `- **R-DCN-54**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — discovery: DCN crossing example, the four open points of spec §6 (P-2026-11-28-1510)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — chore: DCN crossing fixture and probe, spec amendments 1..5 (P-2026-11-28-1655)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — chore: DCN crossing fixture and probe closed, class diagram layout (P-2026-11-28-2025)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — ticket: a DCN scenario does not replay, it diverges at step 1` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — ticket: a self-association's end labels sit at its handles, away from its loop` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — docs: discovery for the DCN to ESM transformation (P-2026-11-28-1545)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — discovery: partition first-frame size (P-2026-11-28-0110)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — fix: a partitions container is painted at its settled size from the first frame (P-2026-11-28-0205)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — merge: partition-fix takes alfonso-frontend-jjtl, R-GV-21 ratified (P-2026-11-28-1505)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — merge: partition-fix into alfonso-frontend-jjtl (P-2026-11-28-1613)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — feat: JjEL printer, substitution and weakest precondition (P-2026-11-28-1630)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — merge: dcn-esm-subst into alfonso-frontend-jjtl (P-2026-11-28-1749)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — feat: satisfiable classifications of a DCN viewpoint (P-2026-11-28-1800)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — merge: dcn-esm-class into alfonso-frontend-jjtl (P-2026-11-28-1833)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — test: partition first-frame probe from a named start, 0110 entry repaired (P-2026-11-28-1726)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — ticket: a switch from DCN class diagram paints Drone around children left where that viewpoint put them` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — merge: ff-tickets into alfonso-frontend-jjtl (P-2026-11-28-2020)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 59e7c7f45`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-crossing into alfonso-frontend-jjtl (P-2026-11-28-2327)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `59e7c7f45` in `/Users/alfonso/jjodel-w-crossing`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-crossing`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 57a47fa09 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-crossing merge (P-2026-11-28-2327)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-crossing`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
