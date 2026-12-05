# Prompt: ol-nucleus takes the trunk before its own merge

Prompt-ID: P-2026-12-05-0357
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge of the trunk into the branch; 1 conflict: `docs/log-inbox/object-layer.md` measured)
Status: eseguito 2026-12-05 · merge 0f4197b4f · resolved by chat C-2026-12-05-0140 (check:addonly red from trunk commit 441b28217)

Worktree: `/Users/alfonso/jjodel-w-olnuc`, branch `ol-nucleus`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-olnuc`, branch `ol-nucleus`, `git log -1` is the commit that adds this file (its parent `53b66d3de`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-05-0357 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `222971379` into `ol-nucleus` with one merge commit, `--no-ff`, in the shape of `0ef402b52` (the last merge commit on `ol-nucleus`; read its body first). Merge base `4c44904ef`. The trunk brings, since the base, 36 commits:

- `222971379` merge: opsem-free-initials into alfonso-frontend-jjtl (P-2026-12-05-0341)
- `3cb3afbe7` docs: add prompt P-2026-12-05-0341, merge opsem-free-initials into alfonso-frontend-jjtl
- `02d096013` docs(log): object-layer inbox, opsem free initials (P-2026-12-05-0326)
- `df4b65cfb` docs: OPS-9 workaround removed, Status of the prompt (P-2026-12-05-0326)
- `a7d7e7853` fix(opsem): free initials through R-OL-20, OPS-9 placeholder removed (P-2026-12-05-0326)
- `74dad43e7` merge: sim-opsem-profile into alfonso-frontend-jjtl (P-2026-12-05-0324)
- `4ec94f365` docs: prompt P-2026-12-05-0326
- `44b2615a0` docs: add prompt P-2026-12-05-0324, merge sim-opsem-profile into alfonso-frontend-jjtl
- `a8d2eab04` merge: ol-semantics-rules into alfonso-frontend-jjtl (P-2026-12-05-0315)
- `fb1633910` docs: add prompt P-2026-12-05-0315, merge ol-semantics-rules into alfonso-frontend-jjtl
- `cb6787fc2` merge: ol-initial-terminated into alfonso-frontend-jjtl (P-2026-12-05-0305)
- `97f0147af` docs: Status flip and log entry for the opsem profile (P-2026-12-05-0229)
- `701c7c1ec` docs(decisions): R-SIM-152, the profile Operational semantics (P-2026-12-05-0229)
- `28aa5136d` feat(sim): the profile Operational semantics, shape opsem (P-2026-12-05-0229)
- `425fdbdd5` docs: add prompt P-2026-12-05-0305, merge ol-initial-terminated into alfonso-frontend-jjtl
- `565bc29c5` docs: add prompt P-2026-12-05-0302, TLM to SyncRTL and refinement (lane L5)
- `7a63c131e` docs(opsem): memo amendments, R-OPS-1..12, log entry, Status (P-2026-12-05-0215)
- `334268772` feat(opsem): operational semantics rules compiled to OL-Core, Tiny gcd (P-2026-12-05-0215)
- `441b28217` docs: close merge P-2026-12-05-0245 (ebnf-import-diagnostics), Status flips, fix 0044 log entry
- `c99ec4b06` merge: ebnf-import-diagnostics into alfonso-frontend-jjtl (P-2026-12-05-0245)
- `d0e2948cf` docs: add prompt P-2026-12-05-0245, merge ebnf-import-diagnostics into alfonso-frontend-jjtl
- `2f7872f7a` docs: log entry and Expression ticket, EBNF import diagnostics (P-2026-12-04-1755)
- `361cd5300` feat(codegen): post-build EBNF verdict compares tokens (P-2026-12-04-1755)
- `2d6dc7b1a` feat(codegen): EBNF import A1 on tokens, undefined names warned (P-2026-12-04-1755)
- `072e5a7e5` merge: opsem-sim-discovery into alfonso-frontend-jjtl (P-2026-12-05-0227)
- `13df81760` docs(sim): discovery of the profile Operational semantics (P-2026-12-05-0229)
- `e3e43ab9f` docs: add prompt P-2026-12-05-0227, merge opsem-sim-discovery into alfonso-frontend-jjtl
- `7518d579e` feat(codegen): EBNF import hints for postfix *, + and ? (P-2026-12-04-1755)
- `3cb7a4eb8` docs: prompt 2026-12-05_0229
- `db17ea893` docs(opsem): memo, operational semantics rules to OL-Core (P-2026-12-05-0215)
- `da6dee4d2` docs: Status flip of P-2026-12-05-0216 (opsem simulator discovery)
- `1baf47e22` docs(sim): discovery of running opsem languages in the simulator (P-2026-12-05-0216)
- `648a53386` docs(opsem): discovery report, semantics rules to OL-Core (P-2026-12-05-0215)
- `615897f9b` docs: prompt 2026-12-05_0215
- `6984db422` docs: prompt 2026-12-05_0216
- `8ea08570b` docs: discovery of the EBNF import diagnostics, A1 and postfix (P-2026-12-04-1755)

This branch brings, 4 commits:

- `53b66d3de` docs: Status flip and log entry for the OL nucleus (P-2026-12-05-0253)
- `e8eff90e1` feat(object-layer): the OL nucleus over OlFlatProgram (P-2026-12-05-0253)
- `0ef3fb7cc` docs: discovery of the OL nucleus (P-2026-12-05-0253)
- `3b37213ad` docs: prompt P-2026-12-05-0253

Measured by `lane-run merge --trunk-into` at 2026-12-05 03:57, trunk at `222971379`:

- `git merge-tree --write-tree --name-only ol-nucleus 222971379`: 1 conflict: `docs/log-inbox/object-layer.md`.
- Files changed since the base: 8 on the branch side, 58 on the trunk side; on both sides: `docs/log-inbox/object-layer.md`, `frontend/src/components/editor-v2/sim/simBridge.ts`.
- `git diff --name-only 4c44904ef 53b66d3de -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-05_0253_prompt_ol_nucleus.md` (eseguito 2026-12-05 · lane full · 0ef3fb7cc (discovery), e8eff90e1 (code) · gates green, bench 15/15 in the commit · log entry in docs/log-inbox/object-layer.md).
- `git worktree list`: `ol-nucleus` in `/Users/alfonso/jjodel-w-olnuc`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

## COME

1. Preconditions above, plus: `222971379` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `222971379` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only ol-nucleus 222971379` (measured above: 1 conflict: `docs/log-inbox/object-layer.md`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 222971379`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-SIM-152` (trunk), `R-OPS-1` (trunk), `R-OPS-2` (trunk), `R-OPS-3` (trunk), `R-OPS-4` (trunk), `R-OPS-5` (trunk), `R-OPS-6` (trunk), `R-OPS-7` (trunk), `R-OPS-8` (trunk), `R-OPS-9` (trunk), `R-OPS-10` (trunk), `R-OPS-11` (trunk), `R-OPS-12` (trunk); control: `- **R-OPS-13**` none.
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-05 — feat: the OL nucleus, a SimNucleus over OlFlatProgram (P-2026-12-05-0253)` once (branch).
   - `docs/decisions.md`: the heading `### Decisions 2026-12-05: the profile Operational semantics (R-SIM-152, provisional)` once (trunk).
   - `docs/decisions.md`: the heading `## R-OPS: operational semantics rules compiled to OL-Core (decisions 2026-12-05)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-05 — feat(codegen): EBNF import diagnostics, layout-blind A1 and postfix hints` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-05 — ticket: an Expression or Action attribute prints as STRING in the EBNF text` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-05 — feat: merge ebnf-import-diagnostics into alfonso-frontend-jjtl` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-05 — feat: operational semantics rules compiled to OL-Core, Tiny gcd (P-2026-12-05-0215)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-05 — fix: opsem free initials through R-OL-20, OPS-9 placeholder removed (P-2026-12-05-0326)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — feat: the profile Operational semantics, shape opsem` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/log-inbox/object-layer.md`, `frontend/src/components/editor-v2/sim/simBridge.ts`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: ol-nucleus takes alfonso-frontend-jjtl (P-2026-12-05-0357)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-olnuc/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane ol-nucleus · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/object-layer.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, ol-nucleus took the trunk (P-2026-12-05-0357)` (P16, RC-17). `Outcome: done`. The merge of `ol-nucleus` into the trunk gets its own prompt (`lane-run merge ol-nucleus --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
