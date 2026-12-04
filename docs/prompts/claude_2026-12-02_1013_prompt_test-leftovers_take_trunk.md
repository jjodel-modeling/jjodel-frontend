# Prompt: test-leftovers takes the trunk before its own merge

Prompt-ID: P-2026-12-02-1013
Chat: C-2026-12-01-1207
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (merge of test-leftovers launched by chat C-2026-12-01-1207)
Lane: full (merge of the trunk into the branch; zero conflicts measured)
Status: eseguito 2026-12-02 · lane test-leftovers · cff8c1617 · verifica visiva passata 2026-12-02 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-testleft`, branch `test-leftovers`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-testleft`, branch `test-leftovers`, `git log -1` is the commit that adds this file (its parent `cc84b101f`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-02-1013 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `7864b4a02` into `test-leftovers` with one merge commit, `--no-ff`, in the shape of `d67309174` (the last merge commit on `test-leftovers`; read its body first). Merge base `a02100adb`. The trunk brings, since the base, 32 commits:

- `7864b4a02` docs: Status flip and log entry for the dcn-crossing-planner-disc merge (P-2026-12-02-0952)
- `0b7ccdba6` merge: dcn-crossing-planner-disc into alfonso-frontend-jjtl (P-2026-12-02-0952)
- `aec65e5a9` docs: add prompt P-2026-12-02-0952, merge dcn-crossing-planner-disc into alfonso-frontend-jjtl
- `2cb1a1920` docs: Status flip and log entry for the dcn-minor-tickets merge (P-2026-12-02-0941)
- `d2bfcca27` merge: dcn-minor-tickets into alfonso-frontend-jjtl (P-2026-12-02-0941)
- `ef3ab8b11` docs: Status flip and log entry for the dash-sim-vp merge (P-2026-12-02-0931)
- `fe8fab089` docs: add prompt P-2026-12-02-0941, merge dcn-minor-tickets into alfonso-frontend-jjtl
- `b98b70a75` docs: Status flip of P-2026-12-02-0926
- `4387a7c77` docs: log entry for the dcn minor tickets (P-2026-12-02-0926)
- `6376f0126` merge: dash-sim-vp into alfonso-frontend-jjtl (P-2026-12-02-0931)
- `1179d9e3f` docs: log entry for the dcn crossing planner discovery (P-2026-12-02-0925)
- `89a852fd8` docs: Status flip for P-2026-12-02-0925
- `4e6038c8d` docs: dcn crossing planner discovery, finding 5, slices, decisions (P-2026-12-02-0925)
- `f2a0a5c8d` build(scripts): typecheck:probe-dcn covers the DCN and oracle probes (P-2026-12-02-0926)
- `10e2a029b` fix(sim): an absent enumeration literal in a guard names E.L and E (P-2026-12-02-0926)
- `073334aa7` docs: dcn crossing planner discovery, counts of findings 1 and 2 (P-2026-12-02-0925)
- `93899aba2` docs: add prompt P-2026-12-02-0931, merge dash-sim-vp into alfonso-frontend-jjtl
- `052b6765c` docs: dcn crossing planner discovery, finding 4 (P-2026-12-02-0925)
- `67c2d1428` fix(probe): type the two DCN-probe errors under bundler resolution (P-2026-12-02-0926)
- `6b57dba61` docs: Status flip and inbox entry for the sim/viewpoint dashes (P-2026-12-02-0915)
- `60667aee5` fix(editor-v2): no long dash in sim/ and viewpoint/ strings (P-2026-12-02-0915)
- `b059109fc` fix(probe): DCN probes exit with one line when the export is missing (P-2026-12-02-0926)
- `379f30f5a` feat(jjtl): warn on containments only a superclass declares (P-2026-12-02-0926)
- `17190c91b` docs: dcn crossing planner discovery, finding 2 draft (P-2026-12-02-0925)
- `42c423939` docs(sim): guardContext comment names the DCN binding's enumerations (P-2026-12-02-0926)
- `92ade95dd` docs(discovery): dcn minor tickets, five findings and two scope blockers (P-2026-12-02-0926)
- `c04bb3281` docs: dcn crossing planner discovery, findings 0, 1, 3 (P-2026-12-02-0925)
- `6849f0af4` docs: withdraw P-2026-12-02-0918 and 0919, duplicates of 0925 and 0926
- `e47b623d5` docs: prompt P-2026-12-02-0926, dcn minor tickets
- `d4f0cb735` docs: prompt P-2026-12-02-0925, dcn crossing planner discovery
- `ad1a3b63a` docs: prompts for the dcn crossing discovery and the guard tickets (P-2026-12-02-0918, P-2026-12-02-0919)
- `f431369dc` docs: add prompt P-2026-12-02-0915, dash-sim-vp

This branch brings, 4 commits:

- `cc84b101f` docs: log entry, RC-55 and Status flip for test-leftovers (P-2026-12-02-0916)
- `b50f92b1a` docs(claude-md): §17 no file red at import, test:perf (P-2026-12-02-0916)
- `5512d1e0f` test: perf budgets in *.perf.test.ts, one budget dropped (P-2026-12-02-0916)
- `ddaf09528` docs: add prompt P-2026-12-02-0916, test-leftovers

Measured by `lane-run merge --trunk-into` at 2026-12-02 10:13, trunk at `7864b4a02`:

- `git merge-tree --write-tree --name-only test-leftovers 7864b4a02`: zero conflicts.
- Files changed since the base: 14 on the branch side, 40 on the trunk side; on both sides: `frontend/package.json`.
- `git diff --name-only a02100adb cc84b101f -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: `AGENTS.md`, `CLAUDE.md`.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-02_0916_prompt_test_leftovers.md` (eseguito 2026-12-02 · lane full · 5512d1e0f).
- `git worktree list`: `test-leftovers` in `/Users/alfonso/jjodel-w-testleft`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Findings.** governance files changed on the branch: `AGENTS.md`, `CLAUDE.md`; launch allowed by Alfonso's yes (`--governance-goahead`, 2026-12-02 10:13)

## COME

1. Preconditions above, plus: `7864b4a02` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `7864b4a02` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only test-leftovers 7864b4a02` (measured above: zero conflicts). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 7864b4a02`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-55` (branch); control: `- **RC-56**` none.
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-02 — test: perf budgets in *.perf.test.ts, second single-shot budget dropped, afterAll 60 s, CLAUDE.md §17 (P-2026-12-02-0916)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — fix: dcn minor tickets, guard message, comment, inherited containments, probes (P-2026-12-02-0926)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — merge: dcn-minor-tickets into alfonso-frontend-jjtl (P-2026-12-02-0941)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — discovery: dcn_to_esm on the crossing, redefinitions and two-machine steps (P-2026-12-02-0925)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — merge: dcn-crossing-planner-disc into alfonso-frontend-jjtl (P-2026-12-02-0952)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-02 — fix: no long dash in the user strings of editor-v2 sim/ and viewpoint/` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-02 — merge: dash-sim-vp into alfonso-frontend-jjtl (P-2026-12-02-0931)` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`frontend/package.json`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: test-leftovers takes alfonso-frontend-jjtl (P-2026-12-02-1013)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-testleft/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane test-leftovers · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/harness.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, test-leftovers took the trunk (P-2026-12-02-1013)` (P16, RC-17). `Outcome: done`. The merge of `test-leftovers` into the trunk gets its own prompt (`lane-run merge test-leftovers --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
