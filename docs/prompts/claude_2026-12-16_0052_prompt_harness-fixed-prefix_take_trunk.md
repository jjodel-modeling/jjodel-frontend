# Prompt: harness-fixed-prefix takes the trunk before its own merge

Prompt-ID: P-2026-12-16-0052
Chat: C-2026-12-13-1850
Request: none (rendered by lane-run, no chat URL known for C-2026-12-13-1850)
Lane: full (merge of the trunk into the branch; 2 conflicts: `docs/decisions.md`, `docs/log-inbox/harness.md` measured)
Status: eseguito 2026-12-16 · lane harness-fixed-prefix · 996548e38 · verifica visiva passata 2026-12-16 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-fixedprefix`, branch `harness-fixed-prefix`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-fixedprefix`, branch `harness-fixed-prefix`, `git log -1` is the commit that adds this file (its parent `bd85ae5f7`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-16-0052 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `176a9a46e` into `harness-fixed-prefix` with one merge commit, `--no-ff`, in the shape of `c072473a4` (the last merge commit on `harness-fixed-prefix`; read its body first). Merge base `80487fc9b`. The trunk brings, since the base, 18 commits:

- `176a9a46e` docs(decisions): RC-67 header in the provisional row shape, so the register parses
- `981458a6d` merge: harness-suite-load into alfonso-frontend-jjtl (P-2026-12-16-0036)
- `a2ef77799` docs: add prompt P-2026-12-16-0036, merge harness-suite-load into alfonso-frontend-jjtl
- `5ab4506d1` docs: Status flip and log entry for the harness-suite-load merge (P-2026-12-16-0021)
- `0b1255c0e` merge: harness-suite-load takes alfonso-frontend-jjtl (P-2026-12-16-0021)
- `09671ed9b` docs: add prompt P-2026-12-16-0021, merge alfonso-frontend-jjtl into harness-suite-load
- `a60205981` docs: RC-67/RC-68 rows, gates.md, P16, log entry and Status flip (P-2026-12-15-1630)
- `95685044c` feat(lane-run): suite slot, load net of own suite, handoff checks (P-2026-12-15-1630)
- `ba547ab49` docs: Status flip and log entry for the harness-digest-trial merge (P-2026-12-15-2347)
- `85333cd88` merge: harness-digest-trial into alfonso-frontend-jjtl (P-2026-12-15-2347)
- `feed5d961` docs: add prompt P-2026-12-15-2347, merge harness-digest-trial into alfonso-frontend-jjtl
- `8760e8700` docs: Status flip and log entry for the harness-digest-trial merge (P-2026-12-15-2328)
- `34c717366` merge: harness-digest-trial takes alfonso-frontend-jjtl (P-2026-12-15-2328)
- `e9afa936f` docs: add prompt P-2026-12-15-2328, merge alfonso-frontend-jjtl into harness-digest-trial
- `4a7f4343b` docs: add prompt P-2026-12-15-1630, suite slot, load net of own suite, handoff diagnostics
- `0a849b2c4` docs: RC-66 digest trial, P16, harness doc, Status and log entry (P-2026-12-15-2330)
- `30fb81491` feat(digest): ratified by digest header field, awaiting list (P-2026-12-15-2330)
- `de85bc3d0` docs: add prompt P-2026-12-15-2330, digest with veto trial, compact profile measure

This branch brings, 8 commits:

- `bd85ae5f7` docs(log): harness entry for the CLAUDE.md split, Phase 2 (P-2026-12-15-2345)
- `52508003d` docs: decision row RC-69 for the CLAUDE.md split (P-2026-12-15-2345)
- `cb500d180` fix(harness): check A cites RC-69, the decision row's free number (P-2026-12-15-2345)
- `1fe2429c4` docs: log format and self-assessment live in P9 alone (P-2026-12-15-2345)
- `156e1ad7f` fix(harness): check A and the log skill read the format from P9 (P-2026-12-15-2345)
- `3ad7df14f` docs: split the root CLAUDE.md, 44.9k to 23.5k bytes (P-2026-12-15-2345)
- `d197f98e2` docs(discovery): fixed prefix of lane sessions, CLAUDE.md, connectors (P-2026-12-15-2345)
- `50b8d6359` docs: add prompt P-2026-12-15-2345, fixed prefix of lane sessions (Phase 1)

Measured by `lane-run merge --trunk-into` at 2026-12-16 00:52, trunk at `176a9a46e`:

- `git merge-tree --write-tree --name-only harness-fixed-prefix 176a9a46e`: 2 conflicts: `docs/decisions.md`, `docs/log-inbox/harness.md`.
- Files changed since the base: 25 on the branch side, 19 on the trunk side; on both sides: `docs/PROTOCOL.md`, `docs/decisions.md`, `docs/log-inbox/harness.md`.
- `git diff --name-only 80487fc9b bd85ae5f7 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: `AGENTS.md`, `CLAUDE.md`, `docs/PROTOCOL.md`.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-15_2345_prompt_harness_fixed_prefix_phase1.md` (eseguito 2026-12-15 · lane full (discovery, Phase 1) · report docs/discovery/discovery_2026-12-15_fixed_prefix.md · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md).
- `git worktree list`: `harness-fixed-prefix` in `/Users/alfonso/jjodel-w-fixedprefix`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Findings.** governance files changed on the branch: `AGENTS.md`, `CLAUDE.md`, `docs/PROTOCOL.md`; launch allowed by Alfonso's yes (`--governance-goahead`, 2026-12-16 00:52)

**Direct.** `lane-run merge --direct` fell back:

- governance files changed on the branch: `AGENTS.md`, `CLAUDE.md`, `docs/PROTOCOL.md`

## COME

1. Preconditions above, plus: `176a9a46e` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `176a9a46e` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only harness-fixed-prefix 176a9a46e` (measured above: 2 conflicts: `docs/decisions.md`, `docs/log-inbox/harness.md`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 176a9a46e`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-69` (branch), `RC-66` (trunk), `RC-67` (trunk), `RC-68` (trunk); control: `- **RC-70**` none.
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — discovery: fixed prefix of lane sessions, CLAUDE.md and connectors (P-2026-12-15-2345)` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — docs: root CLAUDE.md split, 44.9k to 18.5k bytes (P-2026-12-15-2345)` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — feat: digest with veto for short ratifications, two-week trial, compact profile measure (P-2026-12-15-2330)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — merge: harness-digest-trial takes alfonso-frontend-jjtl (P-2026-12-15-2328)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-digest-trial into alfonso-frontend-jjtl (P-2026-12-15-2347)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — feat(lane-run): suite slot, load net of own suite, handoff checks, light-tier trial closed (P-2026-12-15-1630)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-suite-load takes alfonso-frontend-jjtl (P-2026-12-16-0021)` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/PROTOCOL.md`, `docs/decisions.md`, `docs/log-inbox/harness.md`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: harness-fixed-prefix takes alfonso-frontend-jjtl (P-2026-12-16-0052)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-fixedprefix/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of this branch's tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of this branch's tip measured before the merge, a check failing only after blocks (RC-59); `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane harness-fixed-prefix · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/harness.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, harness-fixed-prefix took the trunk (P-2026-12-16-0052)` (P16, RC-17). `Outcome: done`. The merge of `harness-fixed-prefix` into the trunk gets its own prompt (`lane-run merge harness-fixed-prefix --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
