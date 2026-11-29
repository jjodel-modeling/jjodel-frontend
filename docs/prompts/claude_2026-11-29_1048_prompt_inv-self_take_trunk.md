# Prompt: inv-self takes the trunk before its own merge

Prompt-ID: P-2026-11-29-1048
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (merge of inv-self launched by chat C-2026-11-27-2037)
Lane: full (merge of the trunk into the branch; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-11-29 · lane inv-self · 3ed2061af · verifica visiva passata 2026-11-29 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-invself`, branch `inv-self`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-invself`, branch `inv-self`, `git log -1` is the commit that adds this file (its parent `892f11410`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-1048 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `314698afa` into `inv-self` with one merge commit, `--no-ff`, in the shape of `c0a5d7746` (the last merge commit on `inv-self`; read its body first). Merge base `aa8f12c22`. The trunk brings, since the base, 36 commits:

- `314698afa` docs: Status flip and log entry for the dcn-replay merge (P-2026-11-29-1019)
- `91fc983e6` merge: dcn-replay into alfonso-frontend-jjtl (P-2026-11-29-1019)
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
- `dd0cdc038` docs(dcn): log entry for the DCN scenario replay discovery (P-2026-11-29-0855)
- `5ea3a50bc` docs(dcn): discovery of the DCN scenario replay at step 1 (P-2026-11-29-0855)
- `461940ff7` docs: add prompt P-2026-11-29-0854, merge vp-switch into alfonso-frontend-jjtl
- `7fca60a2f` docs: add prompt P-2026-11-29-0853, merge trace-last-binding into alfonso-frontend-jjtl
- `0e2800fd2` docs: Status flip for the viewpoint-switch discovery (P-2026-11-28-2100)
- `145bfbb1e` docs(prompts): lane P-2026-11-29-0858 (renamed from 0850, Prompt-ID taken by another chat)
- `5c5688d5b` docs(prompts): lane P-2026-11-29-0850, variables as model objects (R-SIM-148, S3+S4)
- `c2fd9c9dd` docs(log): trace-link last-binding accessor, ticket closed (P-2026-11-29-0845)
- `f1e3ac9d0` test(jjtl): translate with a bare self key and inside forall (P-2026-11-29-0845)
- `3e7db5f78` refactor(jjtl): public accessor for the last binding of a trace link (P-2026-11-29-0845)
- `f0477b893` docs(dcn): prompt P-2026-11-29-0855, discovery of the DCN scenario replay
- `6f136fd6a` docs(dcn): closure, Status flip of the viewpoint-switch fix (P-2026-11-28-2310)
- `fbef50808` docs: log entry for the viewpoint-switch fix (P-2026-11-28-2310)
- `f26b18aae` test(probe): viewpoint-switch first-frame cases (P-2026-11-28-2310)
- `a31aafe67` fix(editor-v2): viewpoint-switch positions before paint (P-2026-11-28-2310)
- `7c11c11e4` docs(dcn): Layer Impact Report, viewpoint-switch positions before paint (P-2026-11-28-2310)
- `6440b8d5b` docs(dcn): prompt P-2026-11-28-2310, viewpoint-switch positions before paint (option A)
- `97dc9b4db` docs: log entry for the viewpoint-switch discovery (P-2026-11-28-2100)
- `554785830` docs(dcn): discovery of the stale-children frame at a viewpoint switch (P-2026-11-28-2100)
- `955a3b63c` docs(dcn): prompt P-2026-11-28-2100, discovery of the viewpoint-switch stale frame

This branch brings, 7 commits:

- `892f11410` docs: Status flip for the dcn inv row without self. (P-2026-11-29-0850)
- `85ac1ae4d` docs(log): dcn inbox, Phase 2 of the inv row without self. (P-2026-11-29-0850)
- `8bec617ea` feat(ir): omitSelf on a row value piece, DCN inv rows without self. (P-2026-11-29-0850)
- `643db9f9a` docs(ratifiche): layer impact of omitSelf on an IR row value (P-2026-11-29-0850)
- `8a8dbf130` docs(log): dcn inbox, Phase 1 of the inv row without self. (P-2026-11-29-0850)
- `a18a45683` docs(discovery): DCN inv row without self. needs an IR change (P-2026-11-29-0850)
- `76d45033f` docs(dcn): prompt P-2026-11-29-0850, invariants without self. in the DCN class diagram

Measured by `lane-run merge --trunk-into` at 2026-11-29 10:48, trunk at `314698afa`:

- `git merge-tree --write-tree --name-only inv-self 314698afa`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 13 on the branch side, 27 on the trunk side; on both sides: `docs/log-inbox/dcn.md`, `frontend/scripts/probe/dcn-crossing-probe.ts`.
- `git diff --name-only aa8f12c22 892f11410 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-29_0850_prompt_dcn_inv_without_self.md` (eseguito 2026-11-29 · lane full · 8bec617ea · verifica visiva della chat passata 2026-11-29 (RC-23 10:35 on crops 5-mode-viewpoint and 1b-aspect-viewpoint: inv rows without self., no clipping, weight 400 vs 500 barely visible; drone 40/0 15/0, crossing 34/0 31/32, C-27 replay fixed on dcn-replay)).
- `git worktree list`: `inv-self` in `/Users/alfonso/jjodel-w-invself`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

## COME

1. Preconditions above, plus: `314698afa` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `314698afa` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only inv-self 314698afa` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 314698afa`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — discovery: DCN inv row without self. needs an IR change (P-2026-11-29-0850)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — feat: DCN inv rows without self. through omitSelf on the IR value piece` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — refactor: public accessor for the last binding of a trace link (P-2026-11-29-0845)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: trace-last-binding into alfonso-frontend-jjtl (P-2026-11-29-0853)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — discovery: stale-children frame at a viewpoint switch (P-2026-11-28-2100)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — fix: viewpoint-switch positions before paint (P-2026-11-28-2310)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: vp-switch into alfonso-frontend-jjtl (P-2026-11-29-0933)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — discovery: DCN scenario replay diverges at step 1 (P-2026-11-29-0855)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — fix: DCN scenario replay reads the press's own candidates (P-2026-11-29-0920)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: dcn-replay into alfonso-frontend-jjtl (P-2026-11-29-1019)` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/log-inbox/dcn.md`, `frontend/scripts/probe/dcn-crossing-probe.ts`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: inv-self takes alfonso-frontend-jjtl (P-2026-11-29-1048)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-invself/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane inv-self · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, inv-self took the trunk (P-2026-11-29-1048)` (P16, RC-17). `Outcome: done`. The merge of `inv-self` into the trunk gets its own prompt (`lane-run merge inv-self --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
