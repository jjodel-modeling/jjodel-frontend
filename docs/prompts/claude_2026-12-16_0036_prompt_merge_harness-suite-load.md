# Prompt: merge harness-suite-load into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-16-0036
Chat: C-2026-12-13-1850
Request: none (rendered by lane-run, no chat URL known for C-2026-12-13-1850)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-16 · lane merge · 981458a6d · resolved: 2026-12-16 00:51 · chat-C-2026-12-13-1850 · vitest: the two new reds (decisionsQuery, docsDigest) were a real HeaderParseError caused by this merge: the RC-67 header carried free text inside the parenthesis of a provisional row (the shape the chat prescribed in prompt P-2026-12-15-1630, wrong). Fixed on the trunk in 176a9a46e (header in the RC-63 shape, text unchanged); the register parses and the two files pass alone, 101 of 101, at load 3. · verifica visiva passata 2026-12-16 (no visual surface: lane-run code and governance docs; merge resolved after the RC-67 header fix 176a9a46e)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-16-0036 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `ba547ab49`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `harness-suite-load` into the trunk with one merge commit, `--no-ff`, of the explicit sha `5ab4506d1`, in the shape of `85333cd88` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `ba547ab49`. The branch carries, on top of the base, 6 commits:

- `5ab4506d1` docs: Status flip and log entry for the harness-suite-load merge (P-2026-12-16-0021)
- `0b1255c0e` merge: harness-suite-load takes alfonso-frontend-jjtl (P-2026-12-16-0021)
- `09671ed9b` docs: add prompt P-2026-12-16-0021, merge alfonso-frontend-jjtl into harness-suite-load
- `a60205981` docs: RC-67/RC-68 rows, gates.md, P16, log entry and Status flip (P-2026-12-15-1630)
- `95685044c` feat(lane-run): suite slot, load net of own suite, handoff checks (P-2026-12-15-1630)
- `4a7f4343b` docs: add prompt P-2026-12-15-1630, suite slot, load net of own suite, handoff diagnostics

The trunk carries, since the base, 0 commits:

- none

Measured by `lane-run merge` at 2026-12-16 00:36, trunk at `ba547ab49`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 5ab4506d1`: zero conflicts.
- Files changed since the base: 12 on the branch side, 0 on the trunk side; on both sides: none.
- `git diff --name-only ba547ab49 5ab4506d1 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: `docs/PROTOCOL.md`.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-15_1630_prompt_harness_suite_semaphore_load.md` (eseguito 2026-12-16 · lane harness-suite-load · 95685044c and the docs commit), `claude_2026-12-16_0021_prompt_harness-suite-load_take_trunk.md` (eseguito 2026-12-16 · lane harness-suite-load · 0b1255c0e · verifica visiva passata 2026-12-16 (no visual surface: harness-only branch (lane-run.mjs, scripts tests, docs); gates green on the merged branch tree)).
- `git worktree list`: `harness-suite-load` in `/Users/alfonso/jjodel-w-suiteload`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Findings.** governance files changed on the branch: `docs/PROTOCOL.md`; launch allowed by Alfonso's yes (`--governance-goahead`, 2026-12-16 00:36)

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-16-0036/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `5ab4506d1` is the tip of `harness-suite-load`; the prompt files of the branch read `Status: eseguito` at `5ab4506d1`; `git worktree list` shows `harness-suite-load` only in `/Users/alfonso/jjodel-w-suiteload`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 5ab4506d1` (measured above: zero conflicts). `git diff --name-only ba547ab49 5ab4506d1 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only ba547ab49 alfonso-frontend-jjtl` with `git diff --name-only ba547ab49 5ab4506d1` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-67` (branch), `RC-68` (branch); control: `- **RC-69**` none.
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — feat(lane-run): suite slot, load net of own suite, handoff checks, light-tier trial closed (P-2026-12-15-1630)` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-suite-load takes alfonso-frontend-jjtl (P-2026-12-16-0021)` once (branch).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 5ab4506d1`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: harness-suite-load into alfonso-frontend-jjtl (P-2026-12-16-0036)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `5ab4506d1` in `/Users/alfonso/jjodel-w-suiteload`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-suiteload`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only ba547ab49 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/harness.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the harness-suite-load merge (P-2026-12-16-0036)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-suiteload`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
