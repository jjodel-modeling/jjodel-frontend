# Prompt: merge onto-literal-roles into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-29-1236
Chat: C-2026-11-27-1925
Request: https://claude.ai/code/session_01DQt9R4EocpAW69zEwue5e7 (merge of onto-literal-roles launched by chat C-2026-11-27-1925)
Lane: full (merge; 1 conflict: `docs/log-inbox/instance-of.md` measured)
Status: eseguito 2026-11-29 · lane merge · 0a22e6eea · verifica visiva passata 2026-11-29 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-1236 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `09ee80370`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `onto-literal-roles` into the trunk with one merge commit, `--no-ff`, of the explicit sha `5a045baed`, in the shape of `b4918115c` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `91fe7c90d`. The branch carries, on top of the base, 12 commits:

- `5a045baed` docs(prompts): Status of 0038, 2352 and 1146 (instance-of, literal roles)
- `453036dc5` docs(log): informative binding findings (P-2026-11-29-1146)
- `0d8855682` docs(onto): R-OI row for informative binding findings (P-2026-11-29-1146)
- `b07fa8824` fix(onto): binding findings name elements and the derivation behind them (P-2026-11-29-1146)
- `5855a7752` docs(prompts): binding findings name elements and causes (P-2026-11-29-1146)
- `980c3f9e2` docs(log): literal roles of the instantiation STC (P-2026-11-28-2352)
- `6d4b38b89` docs(onto): R-OI rows for the literal roles (P-2026-11-28-2352)
- `b3db0b1f1` feat(onto): literalValue a derived role, kinds judged from parameters (P-2026-11-28-2352)
- `56fa3d656` docs(prompts): Phase 2 of the literal roles extends the probe (P-2026-11-28-2352)
- `eb1a63a49` docs(log): probe of the binding editor updated, ticket closed (P-2026-11-29-0038)
- `34b7bd7ae` chore(probe): onto-binding-editor follows the catalog lane (P-2026-11-29-0038)
- `dbf33f298` docs(prompts): probe of the binding editor follows the catalog lane (P-2026-11-29-0038)

The trunk carries, since the base, 96 commits:

- `09ee80370` docs(sessioni): checkpoint of the dcn /lane auto morning, three merges (C-2026-11-27-2037)
- `c22099bf2` docs: Status flip and log entry for the inv-self merge (P-2026-11-29-1136)
- `b4918115c` merge: inv-self into alfonso-frontend-jjtl (P-2026-11-29-1136)
- `559bc63e8` docs: add prompt P-2026-11-29-1136, merge inv-self into alfonso-frontend-jjtl
- `53e6cd3a1` docs: Status flip and log entry, inv-self took the trunk (P-2026-11-29-1048)
- `3ed2061af` merge: inv-self takes alfonso-frontend-jjtl (P-2026-11-29-1048)
- `8591ab9be` docs: add prompt P-2026-11-29-1048, merge alfonso-frontend-jjtl into inv-self
- `314698afa` docs: Status flip and log entry for the dcn-replay merge (P-2026-11-29-1019)
- `892f11410` docs: Status flip for the dcn inv row without self. (P-2026-11-29-0850)
- `91fc983e6` merge: dcn-replay into alfonso-frontend-jjtl (P-2026-11-29-1019)
- `85ac1ae4d` docs(log): dcn inbox, Phase 2 of the inv row without self. (P-2026-11-29-0850)
- `8bec617ea` feat(ir): omitSelf on a row value piece, DCN inv rows without self. (P-2026-11-29-0850)
- `cd70039cd` docs: add prompt P-2026-11-29-1019, merge dcn-replay into alfonso-frontend-jjtl
- `d3a25dc60` docs(dcn): Status flip of the DCN scenario replay discovery (P-2026-11-29-0855)
- `1bd277c4a` docs(dcn): closure of the DCN scenario replay fix (P-2026-11-29-0920)
- `bc51bf715` docs: Status flip and log entry for the vp-switch merge (P-2026-11-29-0933)
- `d59cc22ad` docs(dcn): log entry for the DCN scenario replay fix (P-2026-11-29-0920)
- `f955ecbb4` merge: vp-switch into alfonso-frontend-jjtl (P-2026-11-29-0933)
- `380f2f593` chore(dcn): crossing probe C-26 no longer known-failing (P-2026-11-29-0920)
- `b5a71b0d7` fix(sim): scenario replay reads the press's own candidates (P-2026-11-29-0920)
- `f3a8f3ce1` docs(dcn): memo to the sim front on the scenario replay fix (P-2026-11-29-0920)
- `015c5957a` docs(sessioni): addendum on the trace accessor ticket and the simulator answer (C-2026-11-28-1305)
- `121cf8522` docs: add prompt P-2026-11-29-0933, merge vp-switch into alfonso-frontend-jjtl
- `5060f50a3` docs: Status flip and log entry for the trace-last-binding merge (P-2026-11-29-0853)
- `369f4345d` docs(dcn): prompt P-2026-11-29-0920, scenario replay reads the press candidates
- `73a88156e` merge: trace-last-binding into alfonso-frontend-jjtl (P-2026-11-29-0853)
- `643db9f9a` docs(ratifiche): layer impact of omitSelf on an IR row value (P-2026-11-29-0850)
- `dd0cdc038` docs(dcn): log entry for the DCN scenario replay discovery (P-2026-11-29-0855)
- `5ea3a50bc` docs(dcn): discovery of the DCN scenario replay at step 1 (P-2026-11-29-0855)
- `461940ff7` docs: add prompt P-2026-11-29-0854, merge vp-switch into alfonso-frontend-jjtl
- `7fca60a2f` docs: add prompt P-2026-11-29-0853, merge trace-last-binding into alfonso-frontend-jjtl
- `0e2800fd2` docs: Status flip for the viewpoint-switch discovery (P-2026-11-28-2100)
- `8a8dbf130` docs(log): dcn inbox, Phase 1 of the inv row without self. (P-2026-11-29-0850)
- `145bfbb1e` docs(prompts): lane P-2026-11-29-0858 (renamed from 0850, Prompt-ID taken by another chat)
- `a18a45683` docs(discovery): DCN inv row without self. needs an IR change (P-2026-11-29-0850)
- `5c5688d5b` docs(prompts): lane P-2026-11-29-0850, variables as model objects (R-SIM-148, S3+S4)
- `c2fd9c9dd` docs(log): trace-link last-binding accessor, ticket closed (P-2026-11-29-0845)
- `f1e3ac9d0` test(jjtl): translate with a bare self key and inside forall (P-2026-11-29-0845)
- `3e7db5f78` refactor(jjtl): public accessor for the last binding of a trace link (P-2026-11-29-0845)
- `f0477b893` docs(dcn): prompt P-2026-11-29-0855, discovery of the DCN scenario replay
- and 56 more: `git log --oneline 91fe7c90d..09ee80370`

Measured by `lane-run merge` at 2026-11-29 12:36, trunk at `09ee80370`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 5a045baed`: 1 conflict: `docs/log-inbox/instance-of.md`.
- Files changed since the base: 13 on the branch side, 90 on the trunk side; on both sides: `docs/decisions.md`, `docs/log-inbox/instance-of.md`.
- `git diff --name-only 91fe7c90d 5a045baed -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-29_0038_prompt_onto_binding_probe_update.md` (eseguito 2026-11-29 · lane light · 34b7bd7ae), `claude_2026-11-29_1146_prompt_onto_binding_messages.md` (eseguito 2026-11-29 · lane full · b07fa8824 · verifica visiva passata 2026-11-29 (Alfonso on 3094, «procedi in /lane auto» 12:36)).
- `git worktree list`: `onto-literal-roles` in `/Users/alfonso/jjodel-w-ostc`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `5a045baed` is the tip of `onto-literal-roles`; the prompt files of the branch read `Status: eseguito` at `5a045baed`; `git worktree list` shows `onto-literal-roles` only in `/Users/alfonso/jjodel-w-ostc`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 5a045baed` (measured above: 1 conflict: `docs/log-inbox/instance-of.md`). `git diff --name-only 91fe7c90d 5a045baed -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 91fe7c90d alfonso-frontend-jjtl` with `git diff --name-only 91fe7c90d 5a045baed` (measured above: `docs/decisions.md`, `docs/log-inbox/instance-of.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OI-43` (branch), `R-OI-44` (branch), `R-OI-45` (branch), `R-OI-46` (branch), `R-SIM-147` (trunk), `R-SIM-148` (trunk), `R-SIM-149` (trunk), `R-SIM-150` (trunk); control: `- **R-SIM-151**` none.
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-29 — chore: probe of the binding editor follows the catalog lane, closes the ticket of P-2026-11-28-1200 (P-2026-11-29-0038)` once (branch).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-29 — feat: literalValue as a derived role of the instantiation STC, kinds judged from the parameters (P-2026-11-28-2352)` once (branch).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-29 — ticket: binding defects in the Problems panel` once (branch).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-29 — fix: binding findings name elements and the derivation behind them` once (branch).
   - `docs/decisions.md`: the heading `### Decisions 2026-11-29: roles for machines generated by `dcn_to_esm`, and the mixin rule for two more verdicts (R-SIM-148..150)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — refactor: public accessor for the last binding of a trace link (P-2026-11-29-0845)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: trace-last-binding into alfonso-frontend-jjtl (P-2026-11-29-0853)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — discovery: stale-children frame at a viewpoint switch (P-2026-11-28-2100)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — fix: viewpoint-switch positions before paint (P-2026-11-28-2310)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: vp-switch into alfonso-frontend-jjtl (P-2026-11-29-0933)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — discovery: DCN scenario replay diverges at step 1 (P-2026-11-29-0855)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — fix: DCN scenario replay reads the press's own candidates (P-2026-11-29-0920)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: dcn-replay into alfonso-frontend-jjtl (P-2026-11-29-1019)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — discovery: DCN inv row without self. needs an IR change (P-2026-11-29-0850)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — feat: DCN inv rows without self. through omitSelf on the IR value piece` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: inv-self takes alfonso-frontend-jjtl (P-2026-11-29-1048)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: inv-self into alfonso-frontend-jjtl (P-2026-11-29-1136)` once (trunk).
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
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 5a045baed`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: onto-literal-roles into alfonso-frontend-jjtl (P-2026-11-29-1236)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `5a045baed` in `/Users/alfonso/jjodel-w-ostc`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-ostc`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 09ee80370 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/instance-of.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the onto-literal-roles merge (P-2026-11-29-1236)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-ostc`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
