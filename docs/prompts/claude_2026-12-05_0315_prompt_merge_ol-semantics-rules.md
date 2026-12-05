# Prompt: merge ol-semantics-rules into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-05-0315
Chat: C-2026-12-05-0140
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi (merge of ol-semantics-rules launched by chat C-2026-12-05-0140)
Lane: full (merge; 1 conflict: `docs/log-inbox/object-layer.md` measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-05-0315 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `cb6787fc2`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `ol-semantics-rules` into the trunk with one merge commit, `--no-ff`, of the explicit sha `7a63c131e`, in the shape of `cb6787fc2` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `255fee3c6`. The branch carries, on top of the base, 5 commits:

- `7a63c131e` docs(opsem): memo amendments, R-OPS-1..12, log entry, Status (P-2026-12-05-0215)
- `334268772` feat(opsem): operational semantics rules compiled to OL-Core, Tiny gcd (P-2026-12-05-0215)
- `db17ea893` docs(opsem): memo, operational semantics rules to OL-Core (P-2026-12-05-0215)
- `648a53386` docs(opsem): discovery report, semantics rules to OL-Core (P-2026-12-05-0215)
- `615897f9b` docs: prompt 2026-12-05_0215

The trunk carries, since the base, 20 commits:

- `cb6787fc2` merge: ol-initial-terminated into alfonso-frontend-jjtl (P-2026-12-05-0305)
- `425fdbdd5` docs: add prompt P-2026-12-05-0305, merge ol-initial-terminated into alfonso-frontend-jjtl
- `565bc29c5` docs: add prompt P-2026-12-05-0302, TLM to SyncRTL and refinement (lane L5)
- `441b28217` docs: close merge P-2026-12-05-0245 (ebnf-import-diagnostics), Status flips, fix 0044 log entry
- `c99ec4b06` merge: ebnf-import-diagnostics into alfonso-frontend-jjtl (P-2026-12-05-0245)
- `d0e2948cf` docs: add prompt P-2026-12-05-0245, merge ebnf-import-diagnostics into alfonso-frontend-jjtl
- `4c44904ef` docs: Status flip and log entry for OL-Core initial and terminated (P-2026-12-05-0228)
- `6c731f469` feat(object-layer): unconstrained initial values and terminatedWhen (P-2026-12-05-0228)
- `2f7872f7a` docs: log entry and Expression ticket, EBNF import diagnostics (P-2026-12-04-1755)
- `361cd5300` feat(codegen): post-build EBNF verdict compares tokens (P-2026-12-04-1755)
- `2d6dc7b1a` feat(codegen): EBNF import A1 on tokens, undefined names warned (P-2026-12-04-1755)
- `072e5a7e5` merge: opsem-sim-discovery into alfonso-frontend-jjtl (P-2026-12-05-0227)
- `df7b0cf95` docs: discovery of OL-Core initial values and terminatedWhen (P-2026-12-05-0228)
- `e3e43ab9f` docs: add prompt P-2026-12-05-0227, merge opsem-sim-discovery into alfonso-frontend-jjtl
- `7518d579e` feat(codegen): EBNF import hints for postfix *, + and ? (P-2026-12-04-1755)
- `32adea23f` docs: prompt 2026-12-05_0228
- `da6dee4d2` docs: Status flip of P-2026-12-05-0216 (opsem simulator discovery)
- `1baf47e22` docs(sim): discovery of running opsem languages in the simulator (P-2026-12-05-0216)
- `6984db422` docs: prompt 2026-12-05_0216
- `8ea08570b` docs: discovery of the EBNF import diagnostics, A1 and postfix (P-2026-12-04-1755)

Measured by `lane-run merge` at 2026-12-05 03:15, trunk at `cb6787fc2`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 7a63c131e`: 1 conflict: `docs/log-inbox/object-layer.md`.
- Files changed since the base: 23 on the branch side, 21 on the trunk side; on both sides: `docs/log-inbox/object-layer.md`.
- `git diff --name-only 255fee3c6 7a63c131e -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-05_0215_prompt_operational_semantics_rules.md` (eseguito 2026-12-05 · lane ol-semantics-rules · 334268772 · report 648a53386 · memo db17ea893 · R-OPS-1..12 · mutation bench 47/47 killed).
- `git worktree list`: `ol-semantics-rules` in `/Users/alfonso/jjodel-w-olsem`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-05-0315/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `7a63c131e` is the tip of `ol-semantics-rules`; the prompt files of the branch read `Status: eseguito` at `7a63c131e`; `git worktree list` shows `ol-semantics-rules` only in `/Users/alfonso/jjodel-w-olsem`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 7a63c131e` (measured above: 1 conflict: `docs/log-inbox/object-layer.md`). `git diff --name-only 255fee3c6 7a63c131e -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 255fee3c6 alfonso-frontend-jjtl` with `git diff --name-only 255fee3c6 7a63c131e` (measured above: `docs/log-inbox/object-layer.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-1` (branch), `R-OPS-2` (branch), `R-OPS-3` (branch), `R-OPS-4` (branch), `R-OPS-5` (branch), `R-OPS-6` (branch), `R-OPS-7` (branch), `R-OPS-8` (branch), `R-OPS-9` (branch), `R-OPS-10` (branch), `R-OPS-11` (branch), `R-OPS-12` (branch); control: `- **R-OPS-13**` none.
   - `docs/decisions.md`: the heading `## R-OPS: operational semantics rules compiled to OL-Core (decisions 2026-12-05)` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-05 — feat: operational semantics rules compiled to OL-Core, Tiny gcd (P-2026-12-05-0215)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-05 — feat(codegen): EBNF import diagnostics, layout-blind A1 and postfix hints` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-05 — ticket: an Expression or Action attribute prints as STRING in the EBNF text` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-05 — feat: merge ebnf-import-diagnostics into alfonso-frontend-jjtl` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-05 — feat: OL-Core unconstrained initial values and terminatedWhen (P-2026-12-05-0228)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 7a63c131e`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: ol-semantics-rules into alfonso-frontend-jjtl (P-2026-12-05-0315)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `7a63c131e` in `/Users/alfonso/jjodel-w-olsem`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-olsem`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only cb6787fc2 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/object-layer.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the ol-semantics-rules merge (P-2026-12-05-0315)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-olsem`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
