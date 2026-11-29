# Prompt: merge sim-stc-facts into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-29-0113
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge; 1 conflict: `docs/log-inbox/simulation.md` measured)
Status: eseguito 2026-11-29 · lane merge · a81105858 · verifica visiva passata 2026-11-29 (docs-only merge (discovery report, probe): no UI change, gates green, no visual check needed)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-0113 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `9451fb768`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `sim-stc-facts` into the trunk with one merge commit, `--no-ff`, of the explicit sha `8ac543a3b`, in the shape of `152bff11f` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `9b9773ef8`. The branch carries, on top of the base, 3 commits:

- `8ac543a3b` docs: Status flip for the STC paper facts discovery (P-2026-11-28-2355)
- `bb91df051` docs(discovery): STC paper facts and request 5, measured (P-2026-11-28-2355)
- `689f86d7b` chore(probe): STC paper facts and request 5 verdicts (P-2026-11-28-2355)

The trunk carries, since the base, 34 commits:

- `9451fb768` docs: Status flip and log entry for the sim-dcn-roles merge (P-2026-11-29-0059)
- `152bff11f` merge: sim-dcn-roles into alfonso-frontend-jjtl (P-2026-11-29-0059)
- `1d1bead84` docs: add prompt P-2026-11-29-0059, merge sim-dcn-roles into alfonso-frontend-jjtl
- `20a4164ea` docs: Status flip and log entry for the onto-stc-graded merge (P-2026-11-28-2350)
- `dbadaa4e6` docs(sessioni): checkpoint of chat C-2026-11-27-2037 (DCN crossing, first-frame fixes)
- `296f675c6` docs(prompts): lanes P-2026-11-29-0055, 0056, 0057 for R-SIM-148..150
- `9b05193dd` docs(decisions): R-SIM-148..150, roles for dcn_to_esm machines and the mixin rule for two verdicts
- `be2a00fad` docs(sessioni): checkpoint of chat C-2026-11-28-1305 after slice (b); Status of P-2026-11-28-2325
- `91fe7c90d` docs: Status flip and log entry for the dcn-esm-trace merge (P-2026-11-29-0016)
- `e3d47c01d` merge: dcn-esm-trace into alfonso-frontend-jjtl (P-2026-11-29-0016)
- `92f0fd97c` docs: add prompt P-2026-11-29-0016, merge dcn-esm-trace into alfonso-frontend-jjtl
- `c808a6834` docs(log): dcn entry for Expression values along the trace (P-2026-11-28-2325)
- `3ad6509f0` docs(jjtl): SPEC for Expression and Action values on the trace (P-2026-11-28-2325)
- `0a10476f1` feat(jjtl): translate Expression and Action values along the trace (P-2026-11-28-2325)
- `31ae8e3fd` merge: onto-stc-graded into alfonso-frontend-jjtl (P-2026-11-28-2350)
- `d326db3ac` docs: add prompt P-2026-11-28-2350, merge onto-stc-graded into alfonso-frontend-jjtl
- `3b3264012` docs(prompts): literal roles of the instantiation STC, Phase 2 (P-2026-11-28-2352); Status of 1652 and 2340
- `fdf990f1d` docs: Status flip and log entry for the dcn-crossing merge (P-2026-11-28-2327)
- `609c49599` docs: Status flip for the dcn_to_esm roles discovery (P-2026-11-28-2245)
- `522686b12` Merge branch 'alfonso-frontend-jjtl' into sim-dcn-roles
- `f2e7eb4b2` docs(log): discovery of the literal roles of the instantiation STC (P-2026-11-28-2340)
- `34bcbc38c` docs(onto): literal roles and checker against the STC paper, discovery (P-2026-11-28-2340)
- `9f5c4095d` docs(discovery): Expression values along the JjTL trace (P-2026-11-28-2325)
- `04d1b11c3` docs(discovery): simulator roles for dcn_to_esm machines (P-2026-11-28-2245)
- `e2f6fdac6` chore(probe): DCN vs ESM halting bench for dcn_to_esm roles (P-2026-11-28-2245)
- `6430defc3` docs(log): write-back tests of the instantiation STC (P-2026-11-28-1652)
- `1d296760e` test(onto): the write-back read back on two metamodels (P-2026-11-28-1652)
- `0ac6a68b2` docs(log): instantiation STC lane entry and three tickets (P-2026-11-28-1200)
- `d488c76aa` docs(onto): decisions of the instantiation STC lane (P-2026-11-28-1200)
- `9073398c8` test(onto): the services on two metamodels bound to one catalog (P-2026-11-28-1200)
- `e83691b6d` feat(onto): the service parameters beside the binding (P-2026-11-28-1200)
- `bd21803d4` feat(onto): graded verdicts and checkability of the binding (P-2026-11-28-1200)
- `f6c2cdd54` refactor(sim): export the verdict rules of bindingCompat for reuse (P-2026-11-28-1200)
- `1d1caab6f` feat(onto): the instantiation catalog declared as data (P-2026-11-28-1200)

Measured by `lane-run merge` at 2026-11-29 01:13, trunk at `9451fb768`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 8ac543a3b`: 1 conflict: `docs/log-inbox/simulation.md`.
- Files changed since the base: 5 on the branch side, 48 on the trunk side; on both sides: `docs/log-inbox/simulation.md`.
- `git diff --name-only 9b9773ef8 8ac543a3b -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `sim-stc-facts` in `/Users/alfonso/jjodel-w-stcfacts`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-11-29-0113/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `8ac543a3b` is the tip of `sim-stc-facts`; the prompt files of the branch read `Status: eseguito` at `8ac543a3b`; `git worktree list` shows `sim-stc-facts` only in `/Users/alfonso/jjodel-w-stcfacts`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 8ac543a3b` (measured above: 1 conflict: `docs/log-inbox/simulation.md`). `git diff --name-only 9b9773ef8 8ac543a3b -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 9b9773ef8 alfonso-frontend-jjtl` with `git diff --name-only 9b9773ef8 8ac543a3b` (measured above: `docs/log-inbox/simulation.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-SIM-148` (trunk), `R-SIM-149` (trunk), `R-SIM-150` (trunk), `R-OI-32` (trunk), `R-OI-33` (trunk), `R-OI-34` (trunk), `R-OI-35` (trunk), `R-OI-36` (trunk), `R-OI-37` (trunk), `R-OI-38` (trunk), `R-OI-39` (trunk), `R-OI-40` (trunk), `R-OI-41` (trunk), `R-OI-42` (trunk); control: `- **R-OI-43**` none.
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — discovery: STC paper facts and request 5 verdicts, measured` once (branch).
   - `docs/decisions.md`: the heading `### Decisions 2026-11-29: roles for machines generated by `dcn_to_esm`, and the mixin rule for two more verdicts (R-SIM-148..150)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — merge: dcn-crossing into alfonso-frontend-jjtl (P-2026-11-28-2327)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — feat: Expression and Action values translated along the JjTL trace (P-2026-11-28-2325)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: dcn-esm-trace into alfonso-frontend-jjtl (P-2026-11-29-0016)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — feat: the instantiation STC as an instance of the STC mechanism (P-2026-11-28-1200)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — ticket: three DCN readers still take valueKinds from the binding record` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — ticket: a parameters-only edit does not refresh the instantiation problems` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — ticket: probe onto-binding-editor is out of date after the catalog lane` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — test: the write-back of the instantiation STC read back on two metamodels (P-2026-11-28-1652)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — docs: discovery of the literal roles of the instantiation STC against the paper (P-2026-11-28-2340)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-29 — merge: onto-stc-graded into alfonso-frontend-jjtl (P-2026-11-28-2350)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-28 — discovery: simulator roles for dcn_to_esm machines (P-2026-11-28-2245)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-dcn-roles into alfonso-frontend-jjtl (P-2026-11-29-0059)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 8ac543a3b`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: sim-stc-facts into alfonso-frontend-jjtl (P-2026-11-29-0113)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `8ac543a3b` in `/Users/alfonso/jjodel-w-stcfacts`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-stcfacts`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 9451fb768 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/simulation.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the sim-stc-facts merge (P-2026-11-29-0113)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-stcfacts`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
