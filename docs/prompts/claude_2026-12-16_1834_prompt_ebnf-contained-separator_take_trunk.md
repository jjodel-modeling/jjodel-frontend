# Prompt: ebnf-contained-separator takes the trunk before its own merge

Prompt-ID: P-2026-12-16-1834
Chat: C-2026-12-16-1112
Request: none (rendered by lane-run, no chat URL known for C-2026-12-16-1112)
Lane: full (merge of the trunk into the branch; 1 conflict: `docs/log-inbox/codegen.md` measured)
Status: eseguito 2026-12-16 · lane ebnf-contained-separator · 9e52faf03 · verifica visiva passata 2026-12-16 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-ebnfsep`, branch `ebnf-contained-separator`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-ebnfsep`, branch `ebnf-contained-separator`, `git log -1` is the commit that adds this file (its parent `f71ac01e8`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-16-1834 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `d8278ddfc` into `ebnf-contained-separator` with one merge commit, `--no-ff`, in the shape of `3d0617dfd` (the last merge commit on `ebnf-contained-separator`; read its body first). Merge base `3c1917233`. The trunk brings, since the base, 10 commits:

- `d8278ddfc` docs: Status flip and log entry for the forward-ebnf-call-name merge (P-2026-12-16-1659)
- `c1e38763c` merge: forward-ebnf-call-name into alfonso-frontend-jjtl (P-2026-12-16-1659)
- `386e519b4` docs: add prompt P-2026-12-16-1659, merge forward-ebnf-call-name into alfonso-frontend-jjtl
- `abfe766c4` docs: Status flip and log entry, forward-ebnf-call-name took the trunk (P-2026-12-16-1621)
- `d39688ecf` merge: forward-ebnf-call-name takes alfonso-frontend-jjtl (P-2026-12-16-1621)
- `a8d960b7c` docs: add prompt P-2026-12-16-1621, merge alfonso-frontend-jjtl into forward-ebnf-call-name
- `19b8ad937` docs: log entry, call class name keyword fix (P-2026-12-13-1650)
- `d4611a68d` docs: report on the call class that lost its name keyword part (P-2026-12-13-1650)
- `beeb249a8` fix(codegen): a call class prints its name keyword part in the head (P-2026-12-13-1650)
- `4122b8931` test(codegen): a call class with a name keyword keeps its name (P-2026-12-13-1650)

This branch brings, 5 commits:

- `f71ac01e8` docs: log entry and Status flip, contained separator (P-2026-12-16-1708)
- `099158cee` docs: decisions R-TXT-128..130, a separator between contained objects (P-2026-12-16-1708)
- `69d1f8e94` feat(textual): a separator between contained objects (P-2026-12-16-1708)
- `f813d3a24` docs: discovery, a separator between contained objects (P-2026-12-16-1708)
- `449e2537d` docs: add prompt P-2026-12-16-1708, a separator between contained objects

Measured by `lane-run merge --trunk-into` at 2026-12-16 18:34, trunk at `d8278ddfc`:

- `git merge-tree --write-tree --name-only ebnf-contained-separator d8278ddfc`: 1 conflict: `docs/log-inbox/codegen.md`.
- Files changed since the base: 14 on the branch side, 6 on the trunk side; on both sides: `docs/log-inbox/codegen.md`, `frontend/src/codegen/textual/concreteGrammar.ts`.
- `git diff --name-only 3c1917233 f71ac01e8 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-16_1708_prompt_ebnf_contained_separator.md` (eseguito 2026-12-16 · lane full (Phase 2) · 69d1f8e94 · verifica visiva non applicabile · log entry in docs/log-inbox/codegen.md).
- `git worktree list`: `ebnf-contained-separator` in `/Users/alfonso/jjodel-w-ebnfsep`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

## COME

1. Preconditions above, plus: `d8278ddfc` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `d8278ddfc` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only ebnf-contained-separator d8278ddfc` (measured above: 1 conflict: `docs/log-inbox/codegen.md`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit d8278ddfc`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-TXT-128` (branch), `R-TXT-129` (branch), `R-TXT-130` (branch); control: `- **R-TXT-131**` none.
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-16 — feat: a separator between contained objects (P-2026-12-16-1708)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-13 — fix(codegen): a call class with a name keyword keeps its name (P-2026-12-13-1650)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-16 — merge: forward-ebnf-call-name takes alfonso-frontend-jjtl (P-2026-12-16-1621)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-16 — merge: forward-ebnf-call-name into alfonso-frontend-jjtl (P-2026-12-16-1659)` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/log-inbox/codegen.md`, `frontend/src/codegen/textual/concreteGrammar.ts`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: ebnf-contained-separator takes alfonso-frontend-jjtl (P-2026-12-16-1834)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-ebnfsep/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of this branch's tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of this branch's tip measured before the merge, a check failing only after blocks (RC-59); `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane ebnf-contained-separator · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/codegen.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, ebnf-contained-separator took the trunk (P-2026-12-16-1834)` (P16, RC-17). `Outcome: done`. The merge of `ebnf-contained-separator` into the trunk gets its own prompt (`lane-run merge ebnf-contained-separator --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
