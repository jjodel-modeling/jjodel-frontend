# Prompt: sim-opsem-text takes the trunk before its own merge

Prompt-ID: P-2026-12-05-0552
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge of the trunk into the branch; 1 conflict: `docs/log-inbox/simulation.md` measured)
Status: eseguito 2026-12-05 · lane sim-opsem-text · 970756a49 (merge), 8db5ec9b7 (test fix) · verifica visiva non eseguita: skipped by Alfonso in chat (L5 already did the visual check; this is a merge)

Worktree: `/Users/alfonso/jjodel-w-opsemtext`, branch `sim-opsem-text`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-opsemtext`, branch `sim-opsem-text`, `git log -1` is the commit that adds this file (its parent `d13eef77c`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-05-0552 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `8392cbdf6` into `sim-opsem-text` with one merge commit, `--no-ff`, in the shape of `fbe730a7d` (the last merge commit on `sim-opsem-text`; read its body first). Merge base `f8dd9b8de`. The trunk brings, since the base, 19 commits:

- `8392cbdf6` docs(decisions): R-SIM-154 header in the parseable form (the lane P-2026-12-05-0450 added a free-text field)
- `bc5c90a0e` merge: sim-opsem-cex into alfonso-frontend-jjtl (P-2026-12-05-0531)
- `650669826` docs: add prompt P-2026-12-05-0531, merge sim-opsem-cex into alfonso-frontend-jjtl
- `cf06b7474` merge: sim-opsem-panel into alfonso-frontend-jjtl (P-2026-12-05-0521)
- `7c4298822` docs: add prompt P-2026-12-05-0521, merge sim-opsem-panel into alfonso-frontend-jjtl
- `c24af6832` docs: status flip, P-2026-12-05-0450 done
- `52e65207d` docs: log entry and ticket, D4 pure part (P-2026-12-05-0450)
- `d78f47109` docs: R-SIM-154, nuXmv counterexamples as scenarios (P-2026-12-05-0450)
- `295401f65` feat(object-layer): nuXmv counterexamples as scenarios, pure part, D4 (P-2026-12-05-0450)
- `f7ca42c12` docs: discovery, nuXmv counterexamples as scenarios (P-2026-12-05-0450)
- `11ef4381e` docs: prompt P-2026-12-05-0450
- `ae79599ec` merge: textual-semantics-mode into alfonso-frontend-jjtl (P-2026-12-05-0425)
- `591a748e7` docs: add prompt P-2026-12-05-0425, merge textual-semantics-mode into alfonso-frontend-jjtl
- `eac48403c` docs: flip Status of P-2026-12-05-0343
- `83d4f9bd3` docs(log): the Semantics mode of the Text tab, codegen inbox (P-2026-12-05-0343)
- `4e9022ae6` docs(discovery): crops of the Semantics mode (P-2026-12-05-0343)
- `088f69d9d` feat(textual): the Semantics mode of the Text tab (P-2026-12-05-0343)
- `6e451d242` docs(discovery): the Semantics mode of the Text tab (P-2026-12-05-0343)
- `da0932010` docs: prompt P-2026-12-05-0343

This branch brings, 15 commits:

- `d13eef77c` docs: Status flip of P-2026-12-05-0522
- `e406ece57` docs(log): an OL run on the text and the canvas (P-2026-12-05-0522)
- `7d1d3a5e3` docs(crops): the OL run on the text, Reset, mid-run, Terminated (P-2026-12-05-0522)
- `f84869ac3` feat(sim): the OL run on the text and the canvas (P-2026-12-05-0522)
- `44280a24c` docs(discovery): an OL run on the text and the canvas, Phase 1 (P-2026-12-05-0522)
- `fbe730a7d` merge: the Semantics mode (ae79599ec, P-2026-12-05-0343) into sim-opsem-text (P-2026-12-05-0522)
- `b005c45aa` docs: prompt P-2026-12-05-0522
- `ae79599ec` merge: textual-semantics-mode into alfonso-frontend-jjtl (P-2026-12-05-0425)
- `591a748e7` docs: add prompt P-2026-12-05-0425, merge textual-semantics-mode into alfonso-frontend-jjtl
- `eac48403c` docs: flip Status of P-2026-12-05-0343
- `83d4f9bd3` docs(log): the Semantics mode of the Text tab, codegen inbox (P-2026-12-05-0343)
- `4e9022ae6` docs(discovery): crops of the Semantics mode (P-2026-12-05-0343)
- `088f69d9d` feat(textual): the Semantics mode of the Text tab (P-2026-12-05-0343)
- `6e451d242` docs(discovery): the Semantics mode of the Text tab (P-2026-12-05-0343)
- `da0932010` docs: prompt P-2026-12-05-0343

Measured by `lane-run merge --trunk-into` at 2026-12-05 05:52, trunk at `8392cbdf6`:

- `git merge-tree --write-tree --name-only sim-opsem-text 8392cbdf6`: 1 conflict: `docs/log-inbox/simulation.md`.
- Files changed since the base: 27 on the branch side, 28 on the trunk side; on both sides: `docs/discovery/crops/semantics_mode_clean.png`, `docs/discovery/crops/semantics_mode_error.png`, `docs/discovery/discovery_2026-12-05_semantics_mode.md`, `docs/log-inbox/codegen.md`, `docs/log-inbox/simulation.md`, `docs/prompts/claude_2026-12-05_0343_prompt_semantics_mode.md`, `docs/prompts/claude_2026-12-05_0425_prompt_merge_textual-semantics-mode.md`, `frontend/src/codegen/textual/__tests__/semanticsLint.test.ts`, `frontend/src/codegen/textual/__tests__/semanticsWrite.test.ts`, `frontend/src/codegen/textual/ui/TextualTab.scss`, `frontend/src/codegen/textual/ui/TextualTab.tsx`, `frontend/src/codegen/textual/ui/openTextualTab.tsx`, `frontend/src/codegen/textual/ui/opsemMonaco.ts`, `frontend/src/pages/components/Navbar.tsx`.
- `git diff --name-only f8dd9b8de d13eef77c -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-05_0343_prompt_semantics_mode.md` (eseguito 2026-12-05 · lane full · 6e451d242 (discovery), 088f69d9d (code), 4e9022ae6 (crops) · gates green but the tiny.oracle TS2345 fixed on the trunk (222971379) · probe ALL GREEN at 3147 · log entry in docs/log-inbox/codegen.md), `claude_2026-12-05_0425_prompt_merge_textual-semantics-mode.md` (da eseguire), `claude_2026-12-05_0522_prompt_opsem_text_run.md` (eseguito 2026-12-05 · lane sim-opsem-text · f84869ac3).
- `git worktree list`: `sim-opsem-text` in `/Users/alfonso/jjodel-w-opsemtext`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

## COME

1. Preconditions above, plus: `8392cbdf6` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `8392cbdf6` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only sim-opsem-text 8392cbdf6` (measured above: 1 conflict: `docs/log-inbox/simulation.md`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 8392cbdf6`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-SIM-154` (trunk); control: `- **R-SIM-155**` none.
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-05 — feat: the Semantics mode of the Text tab (lane L4)` once (both sides).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — feat: an OL run on the text and the canvas` once (branch).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — feat: nuXmv counterexamples as scenarios, pure part (D4)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — ticket: three more nuXmv trace parsers not routed through counterexample.ts` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/discovery/crops/semantics_mode_clean.png`, `docs/discovery/crops/semantics_mode_error.png`, `docs/discovery/discovery_2026-12-05_semantics_mode.md`, `docs/log-inbox/codegen.md`, `docs/log-inbox/simulation.md`, `docs/prompts/claude_2026-12-05_0343_prompt_semantics_mode.md`, `docs/prompts/claude_2026-12-05_0425_prompt_merge_textual-semantics-mode.md`, `frontend/src/codegen/textual/__tests__/semanticsLint.test.ts`, `frontend/src/codegen/textual/__tests__/semanticsWrite.test.ts`, `frontend/src/codegen/textual/ui/TextualTab.scss`, `frontend/src/codegen/textual/ui/TextualTab.tsx`, `frontend/src/codegen/textual/ui/openTextualTab.tsx`, `frontend/src/codegen/textual/ui/opsemMonaco.ts`, `frontend/src/pages/components/Navbar.tsx`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: sim-opsem-text takes alfonso-frontend-jjtl (P-2026-12-05-0552)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-opsemtext/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane sim-opsem-text · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of the `docs/log-inbox/` file of this branch's front (the branch adds headings to `docs/log-inbox/codegen.md`, `docs/log-inbox/simulation.md`), both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, sim-opsem-text took the trunk (P-2026-12-05-0552)` (P16, RC-17). `Outcome: done`. The merge of `sim-opsem-text` into the trunk gets its own prompt (`lane-run merge sim-opsem-text --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
