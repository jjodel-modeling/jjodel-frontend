# Prompt: merge dcn-minor-tickets into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-02-0941
Chat: C-2026-12-01-2232
Request: none (rendered by lane-run, no chat URL known for C-2026-12-01-2232)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-02 · lane merge · d2bfcca27 · verifica visiva passata 2026-12-02 (non-visual merge (guard message, JjTL executor warning, probe scripts, tsconfig): 3001 answers 200, all 8 gates green, no UI file touched)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-02-0941 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `6376f0126`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-minor-tickets` into the trunk with one merge commit, `--no-ff`, of the explicit sha `b98b70a75`, in the shape of `6376f0126` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `a02100adb`. The branch carries, on top of the base, 10 commits:

- `b98b70a75` docs: Status flip of P-2026-12-02-0926
- `4387a7c77` docs: log entry for the dcn minor tickets (P-2026-12-02-0926)
- `f2a0a5c8d` build(scripts): typecheck:probe-dcn covers the DCN and oracle probes (P-2026-12-02-0926)
- `10e2a029b` fix(sim): an absent enumeration literal in a guard names E.L and E (P-2026-12-02-0926)
- `67c2d1428` fix(probe): type the two DCN-probe errors under bundler resolution (P-2026-12-02-0926)
- `b059109fc` fix(probe): DCN probes exit with one line when the export is missing (P-2026-12-02-0926)
- `379f30f5a` feat(jjtl): warn on containments only a superclass declares (P-2026-12-02-0926)
- `42c423939` docs(sim): guardContext comment names the DCN binding's enumerations (P-2026-12-02-0926)
- `92ade95dd` docs(discovery): dcn minor tickets, five findings and two scope blockers (P-2026-12-02-0926)
- `e47b623d5` docs: prompt P-2026-12-02-0926, dcn minor tickets

The trunk carries, since the base, 7 commits:

- `6376f0126` merge: dash-sim-vp into alfonso-frontend-jjtl (P-2026-12-02-0931)
- `93899aba2` docs: add prompt P-2026-12-02-0931, merge dash-sim-vp into alfonso-frontend-jjtl
- `6b57dba61` docs: Status flip and inbox entry for the sim/viewpoint dashes (P-2026-12-02-0915)
- `60667aee5` fix(editor-v2): no long dash in sim/ and viewpoint/ strings (P-2026-12-02-0915)
- `6849f0af4` docs: withdraw P-2026-12-02-0918 and 0919, duplicates of 0925 and 0926
- `ad1a3b63a` docs: prompts for the dcn crossing discovery and the guard tickets (P-2026-12-02-0918, P-2026-12-02-0919)
- `f431369dc` docs: add prompt P-2026-12-02-0915, dash-sim-vp

Measured by `lane-run merge` at 2026-12-02 09:41, trunk at `6376f0126`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl b98b70a75`: zero conflicts.
- Files changed since the base: 19 on the branch side, 17 on the trunk side; on both sides: none.
- `git diff --name-only a02100adb b98b70a75 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-02_0926_prompt_dcn_minor_tickets.md` (eseguito 2026-12-02 · lane dcn-minor-tickets · f2a0a5c8d · T1-T5 done, gates green (typecheck, typecheck:scripts, typecheck:probe-dcn 0 errors, 3134 tests, build, check:docs)).
- `git worktree list`: `dcn-minor-tickets` in `/Users/alfonso/jjodel-w-dcntix`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-02-0941/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `b98b70a75` is the tip of `dcn-minor-tickets`; the prompt files of the branch read `Status: eseguito` at `b98b70a75`; `git worktree list` shows `dcn-minor-tickets` only in `/Users/alfonso/jjodel-w-dcntix`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl b98b70a75` (measured above: zero conflicts). `git diff --name-only a02100adb b98b70a75 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only a02100adb alfonso-frontend-jjtl` with `git diff --name-only a02100adb b98b70a75` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — fix: dcn minor tickets, guard message, comment, inherited containments, probes (P-2026-12-02-0926)` once (branch).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-02 — fix: no long dash in the user strings of editor-v2 sim/ and viewpoint/` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit b98b70a75`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-minor-tickets into alfonso-frontend-jjtl (P-2026-12-02-0941)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `b98b70a75` in `/Users/alfonso/jjodel-w-dcntix`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-dcntix`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 6376f0126 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-minor-tickets merge (P-2026-12-02-0941)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-dcntix`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
