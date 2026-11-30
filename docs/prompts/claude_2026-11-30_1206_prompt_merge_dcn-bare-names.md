# Prompt: merge dcn-bare-names into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-30-1206
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (merge of dcn-bare-names launched by chat C-2026-11-27-2037)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-11-30 · lane merge · 722113ef6 · verifica visiva passata 2026-11-30 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-1206 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `45952a49a`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-bare-names` into the trunk with one merge commit, `--no-ff`, of the explicit sha `a3ca8f3b5`, in the shape of `d7a58fca4` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `5b6027483`. The branch carries, on top of the base, 12 commits:

- `a3ca8f3b5` docs(dcn): Status flip, bare slot names qualified to self. (P-2026-11-29-1810)
- `ee7400791` docs(dcn): log entry, bare slot names qualified to self. (P-2026-11-29-1810)
- `99150a05b` test(dcn): probes, bare-name invariants round trip (P-2026-11-29-1810)
- `e6d03e5bd` feat(dcn): qualify bare names in the DCN funnels (P-2026-11-29-1810)
- `d121bd6bf` feat(jjel): qualifyBareNames, bare feature names to self. (P-2026-11-29-1810)
- `c649b1243` docs(dcn): memo, qualify bare names before translate (P-2026-11-29-1810)
- `3b3c41afe` docs(dcn): R-DCN-54, bare slot names qualified to self. at parse time (P-2026-11-29-1810)
- `01813f1d8` docs(dcn): prompt P-2026-11-29-1810, qualify bare slot names in DCN class expressions
- `f87dff8a9` docs(dcn): Status flip of the DCN bare-names discovery (P-2026-11-29-1400)
- `33c9b5be1` docs: log entry for the DCN bare-names discovery (P-2026-11-29-1400)
- `c502ef60c` docs(discovery): DCN bare slot names, R vs P measured (P-2026-11-29-1400)
- `26170a2d5` docs(dcn): prompt P-2026-11-29-1400, bare slot names in DCN class expressions (discovery)

The trunk carries, since the base, 26 commits:

- `45952a49a` docs: add prompt P-2026-11-30-1205, node styles and color sets of the abstract syntax
- `78d6eb643` docs: second checkpoint of chat C-2026-11-29-1405, one notation and Show members
- `d7d13479a` docs: Status flip and log entry for the as-notation merge (P-2026-11-29-1922)
- `662b0c120` docs(decisions): R-MT-43 header without a nested parenthesis
- `d7a58fca4` merge: as-notation into alfonso-frontend-jjtl (P-2026-11-29-1922)
- `80747e383` docs: add prompt P-2026-11-29-1922, merge as-notation into alfonso-frontend-jjtl
- `c656bafa0` docs: R-MT-43, log entry and Status flip for one notation (P-2026-11-29-1742)
- `e1445d755` test(probe): retired notation ids reopen as uml (P-2026-11-29-1742)
- `15e1f7daf` feat(editor-v2): one abstract syntax notation, retired ids mapped (P-2026-11-29-1742)
- `b375070df` docs: R-MT-42, log entry and Status flip for Show members (P-2026-11-29-1741)
- `4c9e649bc` test(probe): as-notation probe for Show members (P-2026-11-29-1741)
- `2e8eb6c63` feat(editor-v2): View › Show members and its chip entry (P-2026-11-29-1741)
- `c0f25cf52` docs(decisions): R-MT-41 header takes a register value for verified
- `73fe62bb4` docs: R-MT-41, log entry and Status flip for showMembers (P-2026-11-29-1740)
- `2b16a75b3` feat(editor-v2): per-tab showMembers view pref, no UI (P-2026-11-29-1740)
- `8c69ca361` docs: ratification memo and prompts P-2026-11-29-1740..1742, abstract syntax notation
- `fb9ef97a4` docs: checkpoint of chat C-2026-11-29-1405, abstract syntax theme
- `b0f4b4e00` docs: Status flip and log entry for the as-theme merge (P-2026-11-29-1509)
- `c8d171d80` merge: as-theme into alfonso-frontend-jjtl (P-2026-11-29-1509)
- `5314b30fd` docs: add prompt P-2026-11-29-1509, merge as-theme into alfonso-frontend-jjtl
- `2e81ffd6b` docs: Status flip of the abstract syntax theme discovery (P-2026-11-29-1405)
- `ae43e0560` docs: section 0 of the abstract syntax theme discovery (P-2026-11-29-1405)
- `5a52c7f6e` docs: log entry for the abstract syntax theme discovery (P-2026-11-29-1405)
- `a26aa49ed` docs: discovery of abstract syntax notations and color schemes (P-2026-11-29-1405)
- `78b9cafeb` docs: prompt P-2026-11-29-1405 moves to the multi-tab front
- `77b3670b6` docs: add prompt P-2026-11-29-1405, abstract syntax theme discovery

Measured by `lane-run merge` at 2026-11-30 12:06, trunk at `45952a49a`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl a3ca8f3b5`: zero conflicts.
- Files changed since the base: 22 on the branch side, 27 on the trunk side; on both sides: `docs/decisions.md`.
- `git diff --name-only 5b6027483 a3ca8f3b5 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-29_1400_prompt_dcn_bare_names_discovery.md` (eseguito 2026-11-29 · lane discovery · c502ef60c), `claude_2026-11-29_1810_prompt_dcn_bare_names_qualify.md` (eseguito 2026-11-29 · lane full · e6d03e5bd).
- `git worktree list`: `dcn-bare-names` in `/Users/alfonso/jjodel-w-barenames`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `a3ca8f3b5` is the tip of `dcn-bare-names`; the prompt files of the branch read `Status: eseguito` at `a3ca8f3b5`; `git worktree list` shows `dcn-bare-names` only in `/Users/alfonso/jjodel-w-barenames`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl a3ca8f3b5` (measured above: zero conflicts). `git diff --name-only 5b6027483 a3ca8f3b5 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 5b6027483 alfonso-frontend-jjtl` with `git diff --name-only 5b6027483 a3ca8f3b5` (measured above: `docs/decisions.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-DCN-54` (branch), `R-MT-41` (trunk), `R-MT-42` (trunk), `R-MT-43` (trunk); control: `- **R-MT-44**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — discovery: DCN bare slot names, R vs P measured (P-2026-11-29-1400)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — feat: DCN bare slot names qualified to self. at parse time (P-2026-11-29-1810)` once (branch).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — discovery: abstract syntax notations and color schemes before the theme axes (P-2026-11-29-1405)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — merge: as-theme into alfonso-frontend-jjtl (P-2026-11-29-1509)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — feat: per-tab showMembers view pref, state and persistence, no UI (P-2026-11-29-1740)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — feat: View › Show members and its entry in the syntax chip (P-2026-11-29-1741)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — feat: one notation for the abstract syntax, retired ids mapped at open (P-2026-11-29-1742)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — ticket: retired notation code left unreachable, owed to the deletion lane` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — ticket: rename «Structured» to «Abstract syntax» owes five probe call sites` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — ticket: «Show members» label truncated in the syntax chip popover` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — merge: as-notation into alfonso-frontend-jjtl (P-2026-11-29-1922)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit a3ca8f3b5`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-bare-names into alfonso-frontend-jjtl (P-2026-11-30-1206)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `a3ca8f3b5` in `/Users/alfonso/jjodel-w-barenames`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-barenames`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 45952a49a HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-bare-names merge (P-2026-11-30-1206)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-barenames`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
