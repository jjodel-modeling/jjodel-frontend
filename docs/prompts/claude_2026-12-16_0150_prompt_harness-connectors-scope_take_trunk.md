# Prompt: harness-connectors-scope takes the trunk before its own merge

Prompt-ID: P-2026-12-16-0150
Chat: C-2026-12-13-1850
Request: none (rendered by lane-run, no chat URL known for C-2026-12-13-1850)
Lane: full (merge of the trunk into the branch; 2 conflicts: `docs/decisions.md`, `docs/log-inbox/harness.md` measured)
Status: eseguito 2026-12-16 · lane harness-connectors-scope · 1ceeb040a · verifica visiva passata 2026-12-16 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-connectors`, branch `harness-connectors-scope`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-connectors`, branch `harness-connectors-scope`, `git log -1` is the commit that adds this file (its parent `bef41b1f6`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-16-0150 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `ed5615d97` into `harness-connectors-scope` with one merge commit, `--no-ff`, in the shape of `981458a6d` (the last merge commit on `harness-connectors-scope`; read its body first). Merge base `176a9a46e`. The trunk brings, since the base, 14 commits:

- `ed5615d97` docs: Status flip and log entry for the harness-fixed-prefix merge (P-2026-12-16-0122)
- `e048ad660` merge: harness-fixed-prefix into alfonso-frontend-jjtl (P-2026-12-16-0122)
- `b442f480a` docs: add prompt P-2026-12-16-0122, merge harness-fixed-prefix into alfonso-frontend-jjtl
- `27986a8e2` docs: Status flip and log entry, harness-fixed-prefix took the trunk (P-2026-12-16-0052)
- `996548e38` merge: harness-fixed-prefix takes alfonso-frontend-jjtl (P-2026-12-16-0052)
- `a0548d3cb` docs: add prompt P-2026-12-16-0052, merge alfonso-frontend-jjtl into harness-fixed-prefix
- `bd85ae5f7` docs(log): harness entry for the CLAUDE.md split, Phase 2 (P-2026-12-15-2345)
- `52508003d` docs: decision row RC-69 for the CLAUDE.md split (P-2026-12-15-2345)
- `cb500d180` fix(harness): check A cites RC-69, the decision row's free number (P-2026-12-15-2345)
- `1fe2429c4` docs: log format and self-assessment live in P9 alone (P-2026-12-15-2345)
- `156e1ad7f` fix(harness): check A and the log skill read the format from P9 (P-2026-12-15-2345)
- `3ad7df14f` docs: split the root CLAUDE.md, 44.9k to 23.5k bytes (P-2026-12-15-2345)
- `d197f98e2` docs(discovery): fixed prefix of lane sessions, CLAUDE.md, connectors (P-2026-12-15-2345)
- `50b8d6359` docs: add prompt P-2026-12-15-2345, fixed prefix of lane sessions (Phase 1)

This branch brings, 3 commits:

- `bef41b1f6` docs: RC-70, gates and P16, Status flip and log entry (P-2026-12-16-0100)
- `4b375b8ae` feat(lane-run): connectors key, narrower findings, tier reads writes (P-2026-12-16-0100)
- `e81a8acab` docs: add prompt P-2026-12-16-0100, connectors key, narrower findings injection

Measured by `lane-run merge --trunk-into` at 2026-12-16 01:50, trunk at `ed5615d97`:

- `git merge-tree --write-tree --name-only harness-connectors-scope ed5615d97`: 2 conflicts: `docs/decisions.md`, `docs/log-inbox/harness.md`.
- Files changed since the base: 9 on the branch side, 27 on the trunk side; on both sides: `docs/PROTOCOL.md`, `docs/decisions.md`, `docs/log-inbox/harness.md`.
- `git diff --name-only 176a9a46e bef41b1f6 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: `docs/PROTOCOL.md`.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-16_0100_prompt_harness_connectors_injection_scope.md` (eseguito 2026-12-16 · lane harness-connectors-scope · 4b375b8ae · verifica visiva non applicabile (harness only, no visual surface)).
- `git worktree list`: `harness-connectors-scope` in `/Users/alfonso/jjodel-w-connectors`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Findings.** governance files changed on the branch: `docs/PROTOCOL.md`; launch allowed by Alfonso's yes (`--governance-goahead`, 2026-12-16 01:50)

**Direct.** `lane-run merge --direct` fell back:

- governance files changed on the branch: `docs/PROTOCOL.md`

## COME

1. Preconditions above, plus: `ed5615d97` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `ed5615d97` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only harness-connectors-scope ed5615d97` (measured above: 2 conflicts: `docs/decisions.md`, `docs/log-inbox/harness.md`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit ed5615d97`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-70` (branch), `RC-69` (trunk); control: `- **RC-71**` none.
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — feat: connectors off in the compact profile, narrower findings injection, tier reads writes, resolved closure` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — discovery: fixed prefix of lane sessions, CLAUDE.md and connectors (P-2026-12-15-2345)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — docs: root CLAUDE.md split, 44.9k to 18.5k bytes (P-2026-12-15-2345)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-fixed-prefix takes alfonso-frontend-jjtl (P-2026-12-16-0052)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-fixed-prefix into alfonso-frontend-jjtl (P-2026-12-16-0122)` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/log-inbox/harness.md`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: harness-connectors-scope takes alfonso-frontend-jjtl (P-2026-12-16-0150)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-connectors/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of this branch's tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of this branch's tip measured before the merge, a check failing only after blocks (RC-59); `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane harness-connectors-scope · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/harness.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, harness-connectors-scope took the trunk (P-2026-12-16-0150)` (P16, RC-17). `Outcome: done`. The merge of `harness-connectors-scope` into the trunk gets its own prompt (`lane-run merge harness-connectors-scope --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
