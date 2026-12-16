# Prompt: merge route-aware-slots into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-15-0959
Chat: C-2026-12-10-1316
Request: https://claude.ai/code/session_01DQt9R3GEAraubdGddMBf8k (merge of route-aware-slots launched by chat C-2026-12-10-1316)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-15-0959 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `caf1dcd02`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `route-aware-slots` into the trunk with one merge commit, `--no-ff`, of the explicit sha `3912437a1`, in the shape of `41895ae67` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `528b9c3cb`. The branch carries, on top of the base, 7 commits:

- `3912437a1` docs: close P-2026-12-13-2327 and P-2026-12-14-0952 (log entries, Status)
- `80b37579f` fix(editor-v2): distribute Auto layout edges on placed nodes (P-2026-12-14-0952)
- `a46b034a7` docs: discovery on Auto layout slot dependency (P-2026-12-14-0952)
- `b53a64545` docs: add prompt P-2026-12-14-0952, Auto layout slot dependency discovery
- `273764965` feat(editor-v2): route-aware slot swaps after routing (P-2026-12-13-2327)
- `e98890985` docs: discovery on route-aware slot order (P-2026-12-13-2327)
- `1a5f4e242` docs: add prompt P-2026-12-13-2327, route-aware slot order discovery

The trunk carries, since the base, 89 commits:

- `caf1dcd02` docs: log entry and Status flip, jjsem-no-final-labels merged (P-2026-12-14-1855)
- `7d35b0d8a` docs: crops, cards Assign and While on the merged trunk (P-2026-12-14-1855)
- `41895ae67` merge: jjsem-no-final-labels into alfonso-frontend-jjtl (P-2026-12-14-1855)
- `986185d2b` docs: add prompt P-2026-12-14-1855, merge jjsem-no-final-labels into alfonso-frontend-jjtl
- `285ecede3` docs: log entry and Status, solid wirings and effects pill (P-2026-12-14-1805)
- `0a9a6f582` docs: R-OPS-53, R-OPS-54, crops Assign, If, While (P-2026-12-14-1805)
- `770c93fbc` feat(jjsem): effects of a step as a pill on the arc (P-2026-12-14-1805)
- `7e832952a` feat(jjsem): wiring arcs solid on fragment cards (P-2026-12-14-1805)
- `efe9338a1` docs: log entry and Status flip, no final labels (P-2026-12-14-1805)
- `f760a5ce0` docs: R-OPS-52, R-OPS-50 erratum, crops While and Program (P-2026-12-14-1805)
- `a1c1ff8c1` feat(jjsem): no `final` label on any wiring arc (P-2026-12-14-1805)
- `1d8a7c194` docs(decisions): R-OPS-48..51 headers without nested parentheses, so the register parses
- `3158ec961` docs(decisions): R-OPS-48..51 headers without nested parentheses, so the register parses
- `ae4ad8f07` docs: add prompt P-2026-12-14-1805, no final label on JjSem wiring arcs
- `3e0b58fa2` docs: log entry and Status flip, jjsem-fragment-trims merged (P-2026-12-14-1655)
- `983ad4406` docs: crop, card IF i on the merged trunk (P-2026-12-14-1655)
- `4b729662c` merge: jjsem-fragment-trims into alfonso-frontend-jjtl (P-2026-12-14-1655)
- `7587ea10e` docs: add prompt P-2026-12-14-1655, merge jjsem-fragment-trims into alfonso-frontend-jjtl
- `821abca83` docs: Status flip, P-2026-12-14-1330 eseguito (P-2026-12-14-1330)
- `af402ebcf` docs: log entry and ticket, JjSem Fragments view trims (P-2026-12-14-1330)
- `701d7fb86` docs: crops, JjSem Fragments view trims after Phase 2 (P-2026-12-14-1330)
- `4647256dd` docs(decisions): R-OPS-48..51, JjSem Fragments view trims (P-2026-12-14-1330)
- `5a4311f13` feat(jjsem): no `final` caption, no `final` label into it (P-2026-12-14-1330)
- `9e6f29f17` feat(jjsem): rule lines leave the card, text in the arc tooltip (P-2026-12-14-1330)
- `fbea5e823` feat(jjsem): arrow the line to a test, dash the pill (P-2026-12-14-1330)
- `0e246a49a` docs: discovery, JjSem Fragments view trims (P-2026-12-14-1330)
- `e941b6620` merge: jjsem-drop-marker-ids into alfonso-frontend-jjtl (P-2026-12-14-1403)
- `994b06a3b` docs: add prompt P-2026-12-14-1330, JjSem Fragments view trims
- `bed351233` docs: add prompt P-2026-12-14-1403, merge jjsem-drop-marker-ids into alfonso-frontend-jjtl
- `1b17427be` docs: Status flip, P-2026-12-14-1315 eseguito (P-2026-12-14-1315)
- `3fc821f7a` docs: R-OPS-47 note and log entry, marker-id helpers removed (P-2026-12-14-1315)
- `11da51e50` refactor(jjsem): remove unused marker-id helpers (P-2026-12-14-1315)
- `d7941c8a4` merge: jjsem-open-heads into alfonso-frontend-jjtl (P-2026-12-14-1311)
- `8ad09ee73` docs: add prompt P-2026-12-14-1315, remove unused JjSem marker-id helpers
- `39a354fa7` docs: add prompt P-2026-12-14-1311, merge jjsem-open-heads into alfonso-frontend-jjtl
- `42a56086a` docs: Status flip, P-2026-12-14-0950 eseguito (P-2026-12-14-0950)
- `a493d0a6f` docs: crops and log entry, JjSem open arrowheads (P-2026-12-14-0950)
- `b4db56b72` docs(decisions): R-OPS-47, open arrowheads along the chord (P-2026-12-14-0950)
- `053af5464` feat(jjsem): views draw the open arrowhead, no markers (P-2026-12-14-0950)
- `9d1ed174d` feat(jjsem): open arrowhead along the chord of the last h (P-2026-12-14-0950)
- and 49 more: `git log --oneline 528b9c3cb..caf1dcd02`

Measured by `lane-run merge` at 2026-12-15 09:59, trunk at `caf1dcd02`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 3912437a1`: zero conflicts.
- Files changed since the base: 12 on the branch side, 80 on the trunk side; on both sides: none.
- `git diff --name-only 528b9c3cb 3912437a1 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-13_2327_prompt_route_aware_slots.md` (eseguito 2026-12-14 · lane full · Phase 1 e98890985 · Phase 2 273764965, fix 80b37579f (visual GO owed) · log entry in docs/log-inbox/maintenance.md), `claude_2026-12-14_0952_prompt_autolayout_slot_dependency.md` (eseguito 2026-12-15 · lane discovery + fix A · report a46b034a7 · fix 80b37579f (visual GO owed) · log entry in docs/log-inbox/maintenance.md).
- `git worktree list`: `route-aware-slots` in `/Users/alfonso/jjodel-w-routeslot`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-15-0959/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `3912437a1` is the tip of `route-aware-slots`; the prompt files of the branch read `Status: eseguito` at `3912437a1`; `git worktree list` shows `route-aware-slots` only in `/Users/alfonso/jjodel-w-routeslot`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 3912437a1` (measured above: zero conflicts). `git diff --name-only 528b9c3cb 3912437a1 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 528b9c3cb alfonso-frontend-jjtl` with `git diff --name-only 528b9c3cb 3912437a1` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-59` (trunk), `RC-60` (trunk), `R-OPS-44` (trunk), `R-OPS-45` (trunk), `R-OPS-46` (trunk), `R-OPS-47` (trunk), `R-OPS-48` (trunk), `R-OPS-49` (trunk), `R-OPS-50` (trunk), `R-OPS-51` (trunk), `R-OPS-52` (trunk), `R-OPS-53` (trunk), `R-OPS-54` (trunk); control: `- **R-OPS-55**` none.
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-14 — feat: route-aware slot swaps after routing (P-2026-12-13-2327)` once (branch).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-14 — fix: distribute Auto layout edges on placed nodes (P-2026-12-14-0952)` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-14 — feat: merge gates against the receiving tip, light tier trial (P-2026-12-13-2345)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-14 — feat: ceilings continue without the chat, read windows, Phase 2 fresh (P-2026-12-14-0010)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-14 — merge: harness-ceilings into alfonso-frontend-jjtl (P-2026-12-14-0302)` once (trunk).
   - `docs/log-inbox/jjsem-drop-marker-ids.md`: the heading `## 2026-12-14 — refactor: remove the unused JjSem marker-id helpers` once (trunk).
   - `docs/log-inbox/jjsem-fragment-trims.md`: the heading `## 2026-12-14 — feat: JjSem Fragments view trims, arrow to the test, no rule lines, no final captions` once (trunk).
   - `docs/log-inbox/jjsem-fragment-trims.md`: the heading `## 2026-12-14 — ticket: requiredRepeats.test.ts fails 5 tests on the trunk merge d7941c8a4` once (trunk).
   - `docs/log-inbox/jjsem-frame-arrows.md`: the heading `## 2026-12-13 — fix: JjSem Fragments view, arrowheads in the model tab` once (trunk).
   - `docs/log-inbox/jjsem-frame-arrows.md`: the heading `## 2026-12-14 — merge: jjsem-frame-arrows takes alfonso-frontend-jjtl (P-2026-12-13-2351)` once (trunk).
   - `docs/log-inbox/jjsem-open-heads.md`: the heading `## 2026-12-14 — feat: JjSem open arrowheads along the chord of the last h` once (trunk).
   - `docs/log-inbox/jjsem-self-exit-terminate.md`: the heading `## 2026-12-13 — feat: JjSem views, self final captioned bare, done as the BPMN terminate` once (trunk).
   - `docs/log-inbox/jjsem-terminate-frame.md`: the heading `## 2026-12-14 — feat: JjSem terminate against bull's eye, frame card without crossings` once (trunk).
   - `docs/log-inbox/jjsem-terminate-frame.md`: the heading `## 2026-12-14 — merge: jjsem-terminate-frame takes alfonso-frontend-jjtl (P-2026-12-14-0245)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-14 — merge: jjsem-fragment-trims into alfonso-frontend-jjtl (P-2026-12-14-1655)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-14 — feat: JjSem Fragments view, no `final` label on any wiring arc (P-2026-12-14-1805)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-14 — feat: JjSem Fragments view, solid wirings and effects as a pill (P-2026-12-14-1805)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-14 — merge: jjsem-no-final-labels into alfonso-frontend-jjtl (P-2026-12-14-1855)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 3912437a1`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: route-aware-slots into alfonso-frontend-jjtl (P-2026-12-15-0959)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `3912437a1` in `/Users/alfonso/jjodel-w-routeslot`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-routeslot`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only caf1dcd02 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/maintenance.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the route-aware-slots merge (P-2026-12-15-0959)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-routeslot`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
