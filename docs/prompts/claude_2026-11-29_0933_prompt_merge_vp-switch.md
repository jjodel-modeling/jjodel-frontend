# Prompt: merge vp-switch into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-29-0933
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (merge of vp-switch launched by chat C-2026-11-27-2037)
Lane: full (merge; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-11-29 · lane merge · f955ecbb4 · verifica visiva passata 2026-11-29 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-0933 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `5060f50a3`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `vp-switch` into the trunk with one merge commit, `--no-ff`, of the explicit sha `0e2800fd2`, in the shape of `73a88156e` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `318bad275`. The branch carries, on top of the base, 10 commits:

- `0e2800fd2` docs: Status flip for the viewpoint-switch discovery (P-2026-11-28-2100)
- `6f136fd6a` docs(dcn): closure, Status flip of the viewpoint-switch fix (P-2026-11-28-2310)
- `fbef50808` docs: log entry for the viewpoint-switch fix (P-2026-11-28-2310)
- `f26b18aae` test(probe): viewpoint-switch first-frame cases (P-2026-11-28-2310)
- `a31aafe67` fix(editor-v2): viewpoint-switch positions before paint (P-2026-11-28-2310)
- `7c11c11e4` docs(dcn): Layer Impact Report, viewpoint-switch positions before paint (P-2026-11-28-2310)
- `6440b8d5b` docs(dcn): prompt P-2026-11-28-2310, viewpoint-switch positions before paint (option A)
- `97dc9b4db` docs: log entry for the viewpoint-switch discovery (P-2026-11-28-2100)
- `554785830` docs(dcn): discovery of the stale-children frame at a viewpoint switch (P-2026-11-28-2100)
- `955a3b63c` docs(dcn): prompt P-2026-11-28-2100, discovery of the viewpoint-switch stale frame

The trunk carries, since the base, 95 commits:

- `5060f50a3` docs: Status flip and log entry for the trace-last-binding merge (P-2026-11-29-0853)
- `73a88156e` merge: trace-last-binding into alfonso-frontend-jjtl (P-2026-11-29-0853)
- `461940ff7` docs: add prompt P-2026-11-29-0854, merge vp-switch into alfonso-frontend-jjtl
- `7fca60a2f` docs: add prompt P-2026-11-29-0853, merge trace-last-binding into alfonso-frontend-jjtl
- `145bfbb1e` docs(prompts): lane P-2026-11-29-0858 (renamed from 0850, Prompt-ID taken by another chat)
- `5c5688d5b` docs(prompts): lane P-2026-11-29-0850, variables as model objects (R-SIM-148, S3+S4)
- `c2fd9c9dd` docs(log): trace-link last-binding accessor, ticket closed (P-2026-11-29-0845)
- `f1e3ac9d0` test(jjtl): translate with a bare self key and inside forall (P-2026-11-29-0845)
- `3e7db5f78` refactor(jjtl): public accessor for the last binding of a trace link (P-2026-11-29-0845)
- `aa8f12c22` docs(prompts): public accessor for the last binding of a trace link (P-2026-11-29-0845)
- `2b441547f` docs(decisions): R-SIM-147 ratified by Alfonso; dcn memo notes the halting merge
- `5fb5a53ea` docs(sessioni): checkpoint update of chat C-2026-10-10-1620 (sim-dcn-halting merged)
- `d31a04ce2` docs: Status flip and log entry for the sim-dcn-halting merge (P-2026-11-29-0326)
- `c0a5d7746` merge: sim-dcn-halting into alfonso-frontend-jjtl (P-2026-11-29-0326)
- `cdb42f33c` docs: add prompt P-2026-11-29-0326, merge sim-dcn-halting into alfonso-frontend-jjtl
- `fcde9f40b` docs: Status flip and log entry, sim-dcn-halting took the trunk (P-2026-11-29-0305)
- `e6f45aecb` merge: sim-dcn-halting takes alfonso-frontend-jjtl (P-2026-11-29-0305)
- `22bb04ae6` docs: add prompt P-2026-11-29-0305, merge alfonso-frontend-jjtl into sim-dcn-halting
- `36507cecb` docs: log entry for the halting role H1 and the codec fill-in (P-2026-11-29-0056)
- `08915207b` docs(sessioni): checkpoint of chat C-2026-11-27-1925 (STC paper, onto-stc-graded merged, literal roles on branch)
- `20fd7e80f` chore(probe): the halting role in the app, the Tank on DemoESM (P-2026-11-29-0056)
- `03834c742` docs(sessioni): checkpoint of chat C-2026-10-10-1620 (R-SIM-148..150, mixin verdicts, halting lane on branch)
- `7542d3f43` docs(ratifiche): answers of the simulator front to the dcn front and the STC paper chat
- `acfc673f0` docs: Status flip and log entry for the sim-xref-notes merge (P-2026-11-29-0143)
- `e5f7d70a2` merge: sim-xref-notes into alfonso-frontend-jjtl (P-2026-11-29-0143)
- `ae32834a2` docs: add prompt P-2026-11-29-0143, merge sim-xref-notes into alfonso-frontend-jjtl
- `ff5278c05` docs: Status flip and log entry for the sim-verdict-mixin merge (P-2026-11-29-0128)
- `61e4c9861` merge: sim-verdict-mixin into alfonso-frontend-jjtl (P-2026-11-29-0128)
- `2379cac8f` chore(probe): the halting role on the Tank of the dcn roles report (P-2026-11-29-0056)
- `2d188c174` docs: add prompt P-2026-11-29-0128, merge sim-verdict-mixin into alfonso-frontend-jjtl
- `b0876b20c` docs: Status flip and log entry for the sim-stc-facts merge (P-2026-11-29-0113)
- `67ff9eff0` feat(sim): halting role H1 and the late-role fill-in (P-2026-11-29-0056)
- `a81105858` merge: sim-stc-facts into alfonso-frontend-jjtl (P-2026-11-29-0113)
- `6bf2ee08e` docs: add prompt P-2026-11-29-0113, merge sim-stc-facts into alfonso-frontend-jjtl
- `9451fb768` docs: Status flip and log entry for the sim-dcn-roles merge (P-2026-11-29-0059)
- `f542854e3` test(sim): the halting role and the late-role fill-in, red (P-2026-11-29-0056)
- `1a5969e37` docs(log): entry for the R-SIM cross-references lane (P-2026-11-29-0057)
- `7c9087778` docs(decisions): cross-references to R-SIM rows after the dcn front (P-2026-11-29-0057)
- `152bff11f` merge: sim-dcn-roles into alfonso-frontend-jjtl (P-2026-11-29-0059)
- `1d1bead84` docs: add prompt P-2026-11-29-0059, merge sim-dcn-roles into alfonso-frontend-jjtl
- and 55 more: `git log --oneline 318bad275..5060f50a3`

Measured by `lane-run merge` at 2026-11-29 09:33, trunk at `5060f50a3`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 0e2800fd2`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 10 on the branch side, 94 on the trunk side; on both sides: `docs/log-inbox/dcn.md`.
- `git diff --name-only 318bad275 0e2800fd2 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-28_2100_prompt_viewpoint_switch_jump_discovery.md` (eseguito 2026-11-29 · lane discovery · 554785830), `claude_2026-11-28_2310_prompt_viewpoint_switch_fix.md` (eseguito 2026-11-29 · lane full · a31aafe67 · verifica visiva passata 2026-11-29).
- `git worktree list`: `vp-switch` in `/Users/alfonso/jjodel-w-vpswitch`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `0e2800fd2` is the tip of `vp-switch`; the prompt files of the branch read `Status: eseguito` at `0e2800fd2`; `git worktree list` shows `vp-switch` only in `/Users/alfonso/jjodel-w-vpswitch`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 0e2800fd2` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). `git diff --name-only 318bad275 0e2800fd2 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 318bad275 alfonso-frontend-jjtl` with `git diff --name-only 318bad275 0e2800fd2` (measured above: `docs/log-inbox/dcn.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-SIM-147` (trunk), `R-SIM-148` (trunk), `R-SIM-149` (trunk), `R-SIM-150` (trunk), `R-OI-32` (trunk), `R-OI-33` (trunk), `R-OI-34` (trunk), `R-OI-35` (trunk), `R-OI-36` (trunk), `R-OI-37` (trunk), `R-OI-38` (trunk), `R-OI-39` (trunk), `R-OI-40` (trunk), `R-OI-41` (trunk), `R-OI-42` (trunk); control: `- **R-OI-43**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — discovery: stale-children frame at a viewpoint switch (P-2026-11-28-2100)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — fix: viewpoint-switch positions before paint (P-2026-11-28-2310)` once (branch).
   - `docs/decisions.md`: the heading `### Decisions 2026-11-29: roles for machines generated by `dcn_to_esm`, and the mixin rule for two more verdicts (R-SIM-148..150)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — discovery: DCN crossing example, the four open points of spec §6 (P-2026-11-28-1510)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — chore: DCN crossing fixture and probe, spec amendments 1..5 (P-2026-11-28-1655)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — chore: DCN crossing fixture and probe closed, class diagram layout (P-2026-11-28-2025)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — ticket: a DCN scenario does not replay, it diverges at step 1` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — ticket: a self-association's end labels sit at its handles, away from its loop` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — merge: dcn-crossing into alfonso-frontend-jjtl (P-2026-11-28-2327)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — feat: Expression and Action values translated along the JjTL trace (P-2026-11-28-2325)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: dcn-esm-trace into alfonso-frontend-jjtl (P-2026-11-29-0016)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — refactor: public accessor for the last binding of a trace link (P-2026-11-29-0845)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: trace-last-binding into alfonso-frontend-jjtl (P-2026-11-29-0853)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — feat: the instantiation STC as an instance of the STC mechanism (P-2026-11-28-1200)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — ticket: three DCN readers still take valueKinds from the binding record` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — ticket: a parameters-only edit does not refresh the instantiation problems` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — ticket: probe onto-binding-editor is out of date after the catalog lane` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — test: the write-back of the instantiation STC read back on two metamodels (P-2026-11-28-1652)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — docs: discovery of the literal roles of the instantiation STC against the paper (P-2026-11-28-2340)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-29 — merge: onto-stc-graded into alfonso-frontend-jjtl (P-2026-11-28-2350)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-28 — discovery: simulator roles for dcn_to_esm machines (P-2026-11-28-2245)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-dcn-roles into alfonso-frontend-jjtl (P-2026-11-29-0059)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — discovery: STC paper facts and request 5 verdicts, measured` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-stc-facts into alfonso-frontend-jjtl (P-2026-11-29-0113)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — feat: mixin rule for the reference-type and subclass verdicts (P-2026-11-29-0055)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-verdict-mixin into alfonso-frontend-jjtl (P-2026-11-29-0128)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — docs: R-SIM cross-references after the dcn front (P-2026-11-29-0057)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-xref-notes into alfonso-frontend-jjtl (P-2026-11-29-0143)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — feat(sim): halting role H1 and the late-role codec fill-in (P-2026-11-29-0056)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-dcn-halting takes alfonso-frontend-jjtl (P-2026-11-29-0305)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-dcn-halting into alfonso-frontend-jjtl (P-2026-11-29-0326)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 0e2800fd2`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: vp-switch into alfonso-frontend-jjtl (P-2026-11-29-0933)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `0e2800fd2` in `/Users/alfonso/jjodel-w-vpswitch`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-vpswitch`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 5060f50a3 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the vp-switch merge (P-2026-11-29-0933)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-vpswitch`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
