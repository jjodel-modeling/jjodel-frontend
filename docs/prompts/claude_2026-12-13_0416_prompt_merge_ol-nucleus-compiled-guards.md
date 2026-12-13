# Prompt: merge ol-nucleus-compiled-guards into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-13-0416
Chat: C-2026-12-13-0108
Request: none (rendered by lane-run, no chat URL known for C-2026-12-13-0108)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-13-0416 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `1aec6ed65`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `ol-nucleus-compiled-guards` into the trunk with one merge commit, `--no-ff`, of the explicit sha `ae5e48cf2`, in the shape of `62d81d660` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `45c47349f`. The branch carries, on top of the base, 4 commits:

- `ae5e48cf2` docs: P-2026-12-13-0310 status eseguito (P-2026-12-13-0310)
- `5f10b270f` docs: object-layer log entry, OL compiled expressions (P-2026-12-13-0310)
- `aa41c6aa8` docs: JjSem efficiency report, follow-up on compiled expressions (P-2026-12-13-0310)
- `24170b768` perf(object-layer): OL nucleus expressions compiled once to closures (P-2026-12-13-0310)

The trunk carries, since the base, 19 commits:

- `1aec6ed65` docs: add prompt P-2026-12-13-0407, merge ol-nucleus-compiled-guards into alfonso-frontend-jjtl
- `62d81d660` merge: ebnf-required-parts-1 into alfonso-frontend-jjtl (P-2026-12-13-0352)
- `57b06523f` docs: add prompt P-2026-12-13-0352, merge ebnf-required-parts-1 into alfonso-frontend-jjtl
- `5ef35c39c` docs: status of P-2026-12-13-0150 to eseguito (P-2026-12-13-0150)
- `3a8a0d3c4` docs(log): entry of EBNF required parts slice 1 (P-2026-12-13-0150)
- `a1537eca5` docs: R-TXT-118 and R-TXT-119, EBNF required parts slice 1 (P-2026-12-13-0150)
- `2565cb169` test(opsem): tiny3.ebnf in the new form, printed by the printer (P-2026-12-13-0150)
- `f551a6716` feat(codegen): EBNF required part prints bare, old form read (P-2026-12-13-0150)
- `79663f6a8` docs(log): entry of EBNF required parts slice 1, hard stop (P-2026-12-13-0150)
- `3c0e926f5` feat(codegen): length-preserving rewrite of old-form EBNF required parts (P-2026-12-13-0150)
- `40cb2470d` test(codegen): old-form EBNF digests before slice 1 (P-2026-12-13-0150)
- `1b94c8b95` docs: add prompt P-2026-12-13-0150, EBNF required parts without brackets, slice 1
- `2bc216fcf` docs: status of P-2026-12-13-0106 to eseguito (P-2026-12-13-0106)
- `ef04e2c04` docs(log): entry of the EBNF required parts discovery (P-2026-12-13-0106)
- `12745db24` docs(discovery): required parts of the EBNF dialect without brackets (P-2026-12-13-0106)
- `7e2912c98` docs(discovery): EBNF required parts, questions 4 to 11 (P-2026-12-13-0106)
- `0e5459f95` docs(discovery): EBNF required parts, questions 1 to 3 (P-2026-12-13-0106)
- `80ff069a8` docs(discovery): skeleton, required parts of the EBNF dialect (P-2026-12-13-0106)
- `66ae5171c` docs: add prompt P-2026-12-13-0106, discovery, required parts of the EBNF dialect without brackets

Measured by `lane-run merge` at 2026-12-13 04:16, trunk at `1aec6ed65`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl ae5e48cf2`: zero conflicts.
- Files changed since the base: 6 on the branch side, 15 on the trunk side; on both sides: none.
- `git diff --name-only 45c47349f ae5e48cf2 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `ol-nucleus-compiled-guards` in `/Users/alfonso/jjodel-w-olclosures`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-13-0416/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `ae5e48cf2` is the tip of `ol-nucleus-compiled-guards`; the prompt files of the branch read `Status: eseguito` at `ae5e48cf2`; `git worktree list` shows `ol-nucleus-compiled-guards` only in `/Users/alfonso/jjodel-w-olclosures`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl ae5e48cf2` (measured above: zero conflicts). `git diff --name-only 45c47349f ae5e48cf2 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 45c47349f alfonso-frontend-jjtl` with `git diff --name-only 45c47349f ae5e48cf2` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-TXT-118` (trunk), `R-TXT-119` (trunk); control: `- **R-TXT-120**` none.
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — perf: OL nucleus, guards and effects compiled once to closures (P-2026-12-13-0310)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-13 — discovery(codegen): required parts of the EBNF dialect without brackets (P-2026-12-13-0106)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-13 — feat(codegen): EBNF required parts without brackets, slice 1, hard stop (P-2026-12-13-0150)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-13 — feat(codegen): EBNF required parts without brackets, slice 1 (P-2026-12-13-0150)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit ae5e48cf2`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: ol-nucleus-compiled-guards into alfonso-frontend-jjtl (P-2026-12-13-0416)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `ae5e48cf2` in `/Users/alfonso/jjodel-w-olclosures`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-olclosures`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 1aec6ed65 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/object-layer.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the ol-nucleus-compiled-guards merge (P-2026-12-13-0416)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-olclosures`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
