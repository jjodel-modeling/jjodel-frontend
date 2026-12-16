# Prompt: merge harness-load-rerun into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-15-1053
Chat: C-2026-12-13-1850
Request: none (rendered by lane-run, no chat URL known for C-2026-12-13-1850)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-16 · lane merge · 44a8d4ca8 · resolved: 2026-12-15 11:08 · chat-C-2026-12-13-1850 · vitest: the two new reds (decisionsQuery.test.ts, docsDigest.test.ts) are a HeaderParseError on docs/decisions.md line 7851, row R-TXT-120, whose header uses semicolons. That row came in a4b2a5a9f, committed on the trunk at 10:57:56 by another chat while this merge held the lock; the before-suite ran on 5a942eedc without it. This merge touches no header parser and its own RC-61 header parses. Not caused by this merge. · verifica visiva passata 2026-12-16 (no visual surface: lane-run code and tests; merge resolved, the two reds came from another row header since fixed in ded7b1e36)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-15-1053 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `11fd2f805`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `harness-load-rerun` into the trunk with one merge commit, `--no-ff`, of the explicit sha `af644b405`, in the shape of `11fd2f805` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `1d8a7c194`. The branch carries, on top of the base, 3 commits:

- `af644b405` docs: RC-61 load-deferred rerun, P16, gates.md, log entry (P-2026-12-15-0935)
- `a71f2c648` feat(lane-run): direct merge reruns vitest after the load falls (P-2026-12-15-0935)
- `40b5d6cba` docs: add prompt P-2026-12-15-0935, load-aware rerun of timeout-only reds

The trunk carries, since the base, 35 commits:

- `11fd2f805` merge: textual-slow-tests into alfonso-frontend-jjtl (P-2026-12-15-1024)
- `d18bf3168` docs: add prompt P-2026-12-15-1024, merge textual-slow-tests into alfonso-frontend-jjtl
- `384ffbbfb` docs: Status of P-2026-12-14-1858 to eseguito
- `df434e6f1` docs(log): textual slow tests made light, requiredRepeats ticket (P-2026-12-14-1858)
- `7315cd66f` docs(decisions): R-TXT-120, the record search prints each draft once (P-2026-12-14-1858)
- `73d83f01b` test(codegen): requiredParts reads each EBNF text once (P-2026-12-14-1858)
- `4740272c5` test(codegen): lowerBound reads tiny2 once (P-2026-12-14-1858)
- `487a80142` test(codegen): ebnfDiagnostics reads each EBNF text once (P-2026-12-14-1858)
- `b6676499d` test(codegen): ebnfDelta reads each EBNF text once (P-2026-12-14-1858)
- `a5e1c9ff8` perf(codegen): the record search prints each draft once (P-2026-12-14-1858)
- `9aa234356` docs(discovery): the slow textual tests, measured (P-2026-12-14-1858)
- `154422bbf` merge: route-aware-slots into alfonso-frontend-jjtl (P-2026-12-15-0959)
- `cccf222d8` docs: add prompt P-2026-12-15-0959, merge route-aware-slots into alfonso-frontend-jjtl
- `3912437a1` docs: close P-2026-12-13-2327 and P-2026-12-14-0952 (log entries, Status)
- `80b37579f` fix(editor-v2): distribute Auto layout edges on placed nodes (P-2026-12-14-0952)
- `caf1dcd02` docs: log entry and Status flip, jjsem-no-final-labels merged (P-2026-12-14-1855)
- `7d35b0d8a` docs: crops, cards Assign and While on the merged trunk (P-2026-12-14-1855)
- `41895ae67` merge: jjsem-no-final-labels into alfonso-frontend-jjtl (P-2026-12-14-1855)
- `986185d2b` docs: add prompt P-2026-12-14-1855, merge jjsem-no-final-labels into alfonso-frontend-jjtl
- `07d3f728a` docs: renumber the textual slow tests prompt to P-2026-12-14-1858 (ID collision)
- `4adc69cca` docs: add prompt P-2026-12-14-1850, textual tests made light
- `285ecede3` docs: log entry and Status, solid wirings and effects pill (P-2026-12-14-1805)
- `0a9a6f582` docs: R-OPS-53, R-OPS-54, crops Assign, If, While (P-2026-12-14-1805)
- `770c93fbc` feat(jjsem): effects of a step as a pill on the arc (P-2026-12-14-1805)
- `7e832952a` feat(jjsem): wiring arcs solid on fragment cards (P-2026-12-14-1805)
- `efe9338a1` docs: log entry and Status flip, no final labels (P-2026-12-14-1805)
- `f760a5ce0` docs: R-OPS-52, R-OPS-50 erratum, crops While and Program (P-2026-12-14-1805)
- `a1c1ff8c1` feat(jjsem): no `final` label on any wiring arc (P-2026-12-14-1805)
- `3158ec961` docs(decisions): R-OPS-48..51 headers without nested parentheses, so the register parses
- `ae4ad8f07` docs: add prompt P-2026-12-14-1805, no final label on JjSem wiring arcs
- `a46b034a7` docs: discovery on Auto layout slot dependency (P-2026-12-14-0952)
- `b53a64545` docs: add prompt P-2026-12-14-0952, Auto layout slot dependency discovery
- `273764965` feat(editor-v2): route-aware slot swaps after routing (P-2026-12-13-2327)
- `e98890985` docs: discovery on route-aware slot order (P-2026-12-13-2327)
- `1a5f4e242` docs: add prompt P-2026-12-13-2327, route-aware slot order discovery

Measured by `lane-run merge` at 2026-12-15 10:53, trunk at `11fd2f805`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl af644b405`: zero conflicts.
- Files changed since the base: 10 on the branch side, 38 on the trunk side; on both sides: `docs/decisions.md`.
- `git diff --name-only 1d8a7c194 af644b405 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: `docs/PROTOCOL.md`.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-15_0935_prompt_harness_load_rerun.md` (eseguito 2026-12-15 · lane full · a71f2c648 · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md).
- `git worktree list`: `harness-load-rerun` in `/Users/alfonso/jjodel-w-loadrerun`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Findings.** governance files changed on the branch: `docs/PROTOCOL.md`; no `--governance-goahead` needed: cited by RC-61, decided or ratified by Alfonso (RC-57)

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-15-1053/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `af644b405` is the tip of `harness-load-rerun`; the prompt files of the branch read `Status: eseguito` at `af644b405`; `git worktree list` shows `harness-load-rerun` only in `/Users/alfonso/jjodel-w-loadrerun`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl af644b405` (measured above: zero conflicts). `git diff --name-only 1d8a7c194 af644b405 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 1d8a7c194 alfonso-frontend-jjtl` with `git diff --name-only 1d8a7c194 af644b405` (measured above: `docs/decisions.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-61` (branch), `R-TXT-120` (trunk), `R-OPS-52` (trunk), `R-OPS-53` (trunk), `R-OPS-54` (trunk); control: `- **R-OPS-55**` none.
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — feat: the direct merge's vitest rerun waits for the load to fall (P-2026-12-15-0935)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — perf(codegen): the slow textual tests made light (P-2026-12-14-1858)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — ticket: requiredRepeats.test.ts red on the tip, corpus counts moved` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-14 — feat: route-aware slot swaps after routing (P-2026-12-13-2327)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-14 — fix: distribute Auto layout edges on placed nodes (P-2026-12-14-0952)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-14 — feat: JjSem Fragments view, no `final` label on any wiring arc (P-2026-12-14-1805)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-14 — feat: JjSem Fragments view, solid wirings and effects as a pill (P-2026-12-14-1805)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-14 — merge: jjsem-no-final-labels into alfonso-frontend-jjtl (P-2026-12-14-1855)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit af644b405`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: harness-load-rerun into alfonso-frontend-jjtl (P-2026-12-15-1053)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `af644b405` in `/Users/alfonso/jjodel-w-loadrerun`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-loadrerun`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 11fd2f805 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/harness.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the harness-load-rerun merge (P-2026-12-15-1053)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-loadrerun`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
