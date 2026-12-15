# Prompt: harness-digest-trial takes the trunk before its own merge

Prompt-ID: P-2026-12-15-2328
Chat: C-2026-12-13-1850
Request: none (rendered by lane-run, no chat URL known for C-2026-12-13-1850)
Lane: full (merge of the trunk into the branch; 2 conflicts: `docs/decisions.md`, `docs/log-inbox/harness.md` measured)
Status: eseguito 2026-12-15 · lane harness-digest-trial · 34c717366 · verifica visiva passata 2026-12-15 (no visual surface: harness-only branch (docs, register parser, scripts tests); gates green on the merged branch tree)

Worktree: `/Users/alfonso/jjodel-w-digesttrial`, branch `harness-digest-trial`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-digesttrial`, branch `harness-digest-trial`, `git log -1` is the commit that adds this file (its parent `0a849b2c4`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-15-2328 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `80487fc9b` into `harness-digest-trial` with one merge commit, `--no-ff`, in the shape of `7c4f17a49` (the last merge commit on `harness-digest-trial`; read its body first). Merge base `977141f75`. The trunk brings, since the base, 9 commits:

- `80487fc9b` docs: Status flip and log entry for the harness-suite-cache-hits merge (P-2026-12-15-2257)
- `c072473a4` merge: harness-suite-cache-hits into alfonso-frontend-jjtl (P-2026-12-15-2257)
- `0b4dbc494` docs: add prompt P-2026-12-15-2257, merge harness-suite-cache-hits into alfonso-frontend-jjtl
- `450bb9579` docs: Status flip and log entry, harness-suite-cache-hits took the trunk (P-2026-12-15-2242)
- `d571b612b` merge: harness-suite-cache-hits takes alfonso-frontend-jjtl (P-2026-12-15-2242)
- `7c74087c5` docs: add prompt P-2026-12-15-2242, merge alfonso-frontend-jjtl into harness-suite-cache-hits
- `058e29bf1` docs: RC-64, P16, gates.md, Status and log entry (P-2026-12-15-1615)
- `6942e31ae` feat(lane-run): suite cache after-suite records, fenced inbox (P-2026-12-15-1615)
- `80e2208b3` docs: add prompt P-2026-12-15-1615, before-suite cache hits (after-suite records, fenced paths)

This branch brings, 3 commits:

- `0a849b2c4` docs: RC-66 digest trial, P16, harness doc, Status and log entry (P-2026-12-15-2330)
- `30fb81491` feat(digest): ratified by digest header field, awaiting list (P-2026-12-15-2330)
- `de85bc3d0` docs: add prompt P-2026-12-15-2330, digest with veto trial, compact profile measure

Measured by `lane-run merge --trunk-into` at 2026-12-15 23:28, trunk at `80487fc9b`:

- `git merge-tree --write-tree --name-only harness-digest-trial 80487fc9b`: 2 conflicts: `docs/decisions.md`, `docs/log-inbox/harness.md`.
- Files changed since the base: 7 on the branch side, 9 on the trunk side; on both sides: `docs/PROTOCOL.md`, `docs/decisions.md`, `docs/log-inbox/harness.md`.
- `git diff --name-only 977141f75 0a849b2c4 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: `docs/PROTOCOL.md`.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-15_2330_prompt_harness_digest_trial.md` (eseguito 2026-12-15 · lane full · 30fb81491 · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md).
- `git worktree list`: `harness-digest-trial` in `/Users/alfonso/jjodel-w-digesttrial`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Findings.** governance files changed on the branch: `docs/PROTOCOL.md`; launch allowed by Alfonso's yes (`--governance-goahead`, 2026-12-15 23:28)

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-15-2328/result.json`.

## COME

1. Preconditions above, plus: `80487fc9b` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `80487fc9b` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only harness-digest-trial 80487fc9b` (measured above: 2 conflicts: `docs/decisions.md`, `docs/log-inbox/harness.md`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 80487fc9b`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-66` (branch), `RC-64` (trunk); control: `- **RC-67**` none.
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — feat: digest with veto for short ratifications, two-week trial, compact profile measure (P-2026-12-15-2330)` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — feat: suite-cache after-suite records and a fenced log inbox (P-2026-12-15-1615)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — merge: harness-suite-cache-hits takes alfonso-frontend-jjtl (P-2026-12-15-2242)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — merge: harness-suite-cache-hits into alfonso-frontend-jjtl (P-2026-12-15-2257)` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/log-inbox/harness.md`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: harness-digest-trial takes alfonso-frontend-jjtl (P-2026-12-15-2328)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-digesttrial/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of this branch's tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of this branch's tip measured before the merge, a check failing only after blocks (RC-59); `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane harness-digest-trial · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/harness.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, harness-digest-trial took the trunk (P-2026-12-15-2328)` (P16, RC-17). `Outcome: done`. The merge of `harness-digest-trial` into the trunk gets its own prompt (`lane-run merge harness-digest-trial --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
