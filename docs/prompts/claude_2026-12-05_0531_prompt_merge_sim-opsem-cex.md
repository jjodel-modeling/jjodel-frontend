# Prompt: merge sim-opsem-cex into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-05-0531
Chat: C-2026-12-05-0140
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi (merge of sim-opsem-cex launched by chat C-2026-12-05-0140)
Lane: full (merge; 1 conflict: `docs/log-inbox/simulation.md` measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-05-0531 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `cf06b7474`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `sim-opsem-cex` into the trunk with one merge commit, `--no-ff`, of the explicit sha `c24af6832`, in the shape of `cf06b7474` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `ae79599ec`. The branch carries, on top of the base, 6 commits:

- `c24af6832` docs: status flip, P-2026-12-05-0450 done
- `52e65207d` docs: log entry and ticket, D4 pure part (P-2026-12-05-0450)
- `d78f47109` docs: R-SIM-154, nuXmv counterexamples as scenarios (P-2026-12-05-0450)
- `295401f65` feat(object-layer): nuXmv counterexamples as scenarios, pure part, D4 (P-2026-12-05-0450)
- `f7ca42c12` docs: discovery, nuXmv counterexamples as scenarios (P-2026-12-05-0450)
- `11ef4381e` docs: prompt P-2026-12-05-0450

The trunk carries, since the base, 8 commits:

- `cf06b7474` merge: sim-opsem-panel into alfonso-frontend-jjtl (P-2026-12-05-0521)
- `7c4298822` docs: add prompt P-2026-12-05-0521, merge sim-opsem-panel into alfonso-frontend-jjtl
- `f8dd9b8de` docs: Status flip of P-2026-12-05-0426
- `dd426c895` docs(log): opsem run in the simulation panel (P-2026-12-05-0426)
- `14715b436` docs: R-SIM-153 provisional, opsem panel crops (P-2026-12-05-0426)
- `ece5bc5b0` feat(sim): run an operational-semantics language in the panel (P-2026-12-05-0426)
- `4e216ee55` docs(discovery): opsem run in the simulation panel, Phase 1 (P-2026-12-05-0426)
- `6984dda8f` docs: prompt P-2026-12-05-0426

Measured by `lane-run merge` at 2026-12-05 05:31, trunk at `cf06b7474`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl c24af6832`: 1 conflict: `docs/log-inbox/simulation.md`.
- Files changed since the base: 13 on the branch side, 15 on the trunk side; on both sides: `docs/decisions.md`, `docs/log-inbox/simulation.md`.
- `git diff --name-only ae79599ec c24af6832 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-05_0450_prompt_opsem_counterexample.md` (eseguito 2026-12-05 · lane sim-opsem-cex · 295401f65).
- `git worktree list`: `sim-opsem-cex` in `/Users/alfonso/jjodel-w-opsemcex`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-05-0531/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `c24af6832` is the tip of `sim-opsem-cex`; the prompt files of the branch read `Status: eseguito` at `c24af6832`; `git worktree list` shows `sim-opsem-cex` only in `/Users/alfonso/jjodel-w-opsemcex`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl c24af6832` (measured above: 1 conflict: `docs/log-inbox/simulation.md`). `git diff --name-only ae79599ec c24af6832 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only ae79599ec alfonso-frontend-jjtl` with `git diff --name-only ae79599ec c24af6832` (measured above: `docs/decisions.md`, `docs/log-inbox/simulation.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-SIM-154` (branch), `R-SIM-153` (trunk); control: `- **R-SIM-155**` none.
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — feat: nuXmv counterexamples as scenarios, pure part (D4)` once (branch).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — ticket: three more nuXmv trace parsers not routed through counterexample.ts` once (branch).
   - `docs/decisions.md`: the heading `### Decisions 2026-12-05: an operational-semantics run in the panel (R-SIM-153, provisional)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — feat: run an operational-semantics language in the panel` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit c24af6832`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: sim-opsem-cex into alfonso-frontend-jjtl (P-2026-12-05-0531)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `c24af6832` in `/Users/alfonso/jjodel-w-opsemcex`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-opsemcex`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only cf06b7474 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/simulation.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the sim-opsem-cex merge (P-2026-12-05-0531)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-opsemcex`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
