# Prompt: merge canvas-overlays-split into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-05-0056
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-05 · lane merge · 19458adf7 · verifica visiva passata 2026-12-05 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-05-0056 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `2253b4881`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `canvas-overlays-split` into the trunk with one merge commit, `--no-ff`, of the explicit sha `d8ffdc187`, in the shape of `cb124f6dd` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `9481b346d`. The branch carries, on top of the base, 6 commits:

- `d8ffdc187` docs(log): close canvas-overlays-split, visual check passed (P-2026-12-02-0953)
- `8f1cb1f5a` docs(harness): canvas overlays probe after the fix (P-2026-12-02-0953)
- `200fbf19f` fix(editor-v2): anchor canvas overlays to their own pane (P-2026-12-02-0953)
- `b1ad2dbd3` docs(log): inbox entry for canvas-overlays-split (P-2026-12-02-0953)
- `8be9ec157` docs(discovery): canvas overlays drift in split view (P-2026-12-02-0953)
- `5df3120b1` docs: add prompt P-2026-12-02-0953

The trunk carries, since the base, 14 commits:

- `2253b4881` docs(log): harness ticket #1119, handoff headings with a suffix
- `cb124f6dd` merge: textual-syncrtl-fixes into alfonso-frontend-jjtl (P-2026-12-05-0044)
- `d42a56823` docs: add prompt P-2026-12-05-0044, merge textual-syncrtl-fixes into alfonso-frontend-jjtl
- `2f3889b48` docs: log entry and provisional R-TXT-70 for the textual fixes (P-2026-12-05-0018)
- `28f5b5668` feat(textual): EBNF forward refuses what the dialect cannot carry (P-2026-12-05-0018)
- `65cbeff00` feat(textual): check notices a primary ending in an open expression (P-2026-12-05-0018)
- `f29f4f816` fix(textual): SyncRTL read-back, inline keyword and open-ended primaries (P-2026-12-05-0018)
- `529c4e4f7` docs: ratified memo textual languages via OL-Core (D1-D5), prompt P-2026-12-04-1755 EBNF import diagnostics
- `f9e0513a2` docs: discovery for SyncRTL read-back fixes and forward guards (P-2026-12-05-0018)
- `feea0534c` docs: checkpoint sessione_2026-12-05_syncrtl_tlm (EBNF import, SyncRTL example, TLM)
- `56aee667e` docs: add prompt P-2026-12-05-0018, textual read-back fixes for SyncRTL and forward guards
- `4ae0d95ac` docs: rows R-HWF-9..14 (TLM discovery answers), prompt P-2026-12-05-0006 Brief to TLM
- `d3ada9b55` docs: Status flip and log entry for the dcn-tick-clock merge (P-2026-12-04-2351)
- `73cd55fb9` docs: record visual GO for the viewpoint menu and symbol modal fixes

Measured by `lane-run merge` at 2026-12-05 00:56, trunk at `2253b4881`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl d8ffdc187`: zero conflicts.
- Files changed since the base: 22 on the branch side, 21 on the trunk side; on both sides: none.
- `git diff --name-only 9481b346d d8ffdc187 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-02_0953_prompt_canvas_overlays_split_view_discovery.md` (eseguito 2026-12-05 · lane canvas-overlays-split · 200fbf19f · verifica visiva passata 2026-12-05).
- `git worktree list`: `canvas-overlays-split` in `/Users/alfonso/jjodel-w-ovlsplit`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `d8ffdc187` is the tip of `canvas-overlays-split`; the prompt files of the branch read `Status: eseguito` at `d8ffdc187`; `git worktree list` shows `canvas-overlays-split` only in `/Users/alfonso/jjodel-w-ovlsplit`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl d8ffdc187` (measured above: zero conflicts). `git diff --name-only 9481b346d d8ffdc187 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 9481b346d alfonso-frontend-jjtl` with `git diff --name-only 9481b346d d8ffdc187` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-TXT-70` (trunk), `R-HWF-1` (trunk), `R-HWF-9` (trunk), `R-HWF-10` (trunk), `R-HWF-11` (trunk), `R-HWF-12` (trunk), `R-HWF-13` (trunk), `R-HWF-14` (trunk); control: `- **R-HWF-15**` none.
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-05 — fix: canvas overlays anchored to their own pane in a split (P-2026-12-02-0953)` once (branch).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-05 — ticket: PreviewBar off-centre in split panes not under the rail` once (branch).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-05 — ticket: Jodie covers the second pane's Simulation pill when the first pane is narrow` once (branch).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-05 — ticket: dataManagerPicker selection-token test red on the tip` once (branch).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-05 — discovery: canvas overlays drift in split view (P-2026-12-02-0953)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-05 — fix: SyncRTL read-back defects and EBNF forward guards` once (trunk).
   - `docs/log-inbox/dcn-tick-clock.md`: the heading `## 2026-12-05 — merge: dcn-tick-clock into alfonso-frontend-jjtl (P-2026-12-04-2351)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-05 — ticket: lane-run handoff refuses section headings with a suffix` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit d8ffdc187`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: canvas-overlays-split into alfonso-frontend-jjtl (P-2026-12-05-0056)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `d8ffdc187` in `/Users/alfonso/jjodel-w-ovlsplit`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-ovlsplit`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 2253b4881 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/multi-tab.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the canvas-overlays-split merge (P-2026-12-05-0056)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-ovlsplit`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
