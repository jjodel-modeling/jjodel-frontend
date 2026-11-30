# Prompt: sim-variables takes the trunk before its own merge

Prompt-ID: P-2026-11-30-2044
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge of the trunk into the branch; zero conflicts measured)
Status: eseguito 2026-11-30 · lane sim-variables · ed6907709 · verifica visiva passata 2026-11-30 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-simvars`, branch `sim-variables`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-simvars`, branch `sim-variables`, `git log -1` is the commit that adds this file (its parent `84b20175a`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-2044 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `5b9825256` into `sim-variables` with one merge commit, `--no-ff`, in the shape of `c0a5d7746` (the last merge commit on `sim-variables`; read its body first). Merge base `145bfbb1e`. The trunk brings, since the base, 172 commits:

- `5b9825256` merge: as-custom into alfonso-frontend-jjtl (P-2026-11-30-2037)
- `5561b6f96` docs: add prompt P-2026-11-30-2037, merge as-custom into alfonso-frontend-jjtl
- `f1366d4cc` docs: closure of custom palettes as color sets (P-2026-11-30-1750)
- `1275b00c5` test(probe): as-custom probe, custom palettes as color sets (P-2026-11-30-1750)
- `1fd850c15` feat(editor-v2): custom palettes as color sets, one store (P-2026-11-30-1750)
- `c97ec4f9d` docs(sessioni): addendum, row editor opens without self. (C-2026-11-27-2037)
- `6877903db` docs: Status flip and log entry for the dcn-inv-edit merge (P-2026-11-30-1725)
- `38fbf4dba` docs: add prompt P-2026-11-30-1750, custom palettes as color sets
- `e20f87169` merge: dcn-inv-edit into alfonso-frontend-jjtl (P-2026-11-30-1725)
- `c1f00454a` docs: add prompt P-2026-11-30-1725, merge dcn-inv-edit into alfonso-frontend-jjtl
- `c2e3e1055` docs(dcn): Status flip, omitSelf row editor opens without self. (P-2026-11-30-1350)
- `f6826de4b` docs(sessioni): addendum, selectors merged and five curated palettes out of the lists (C-2026-11-29-1405)
- `61555fe21` docs: Status flip and log entry for the as-pick merge (P-2026-11-30-1606)
- `f89e1075b` docs(dcn): log entry, omitSelf row editor opens without self. (P-2026-11-30-1350)
- `939d140b7` test(dcn): φ rows without self., K-12/K-13 open the row editor bare (P-2026-11-30-1350)
- `2741bb7de` merge: as-pick into alfonso-frontend-jjtl (P-2026-11-30-1606)
- `85c618e82` docs: add prompt P-2026-11-30-1606, merge as-pick into alfonso-frontend-jjtl
- `b12868c95` docs: Status flip, log entry and R-MT-47 for the style and color sets (P-2026-11-30-1438)
- `540411faf` test(probe): as-pick probe without the five curated palettes (P-2026-11-30-1438)
- `7a3b4ea8f` feat(editor-v2): the five curated palettes leave Colors (P-2026-11-30-1438)
- `f113fa74a` docs(sessioni): checkpoint 2026-11-30, node styles, color sets, edge ink, selectors (C-2026-11-29-1405)
- `e36c304c2` docs(sessioni): checkpoint of chat C-2026-11-28-1305, dcn_to_esm e1 and e2
- `8decb9ba9` feat(ir): omitSelf row editor opens on the text without self. (P-2026-11-30-1350)
- `91c500938` docs: Status flip and log entry for the dcn-esm-host merge (P-2026-11-30-1436)
- `4317255cc` test(probe): as-pick probe, View > Style and the color sets (P-2026-11-30-1438)
- `191366919` feat(editor-v2): View > Style, color sets in Colors (P-2026-11-30-1438)
- `13e7fc285` merge: dcn-esm-host into alfonso-frontend-jjtl (P-2026-11-30-1436)
- `80793404c` docs: add prompt P-2026-11-30-1438, style and color set selectors
- `00ca4f283` docs: add prompt P-2026-11-30-1436, merge dcn-esm-host into alfonso-frontend-jjtl
- `f91b4df55` docs: Status flip and log entry for the as-edge merge (P-2026-11-30-1422)
- `a7685313a` feat(ir): omitSelfKeepsMeaning, stripped row text means the stored one (P-2026-11-30-1350)
- `5ec816f4f` docs(dcn): layer impact report, omitSelf row editor opens without self. (P-2026-11-30-1350)
- `a2c9177c7` merge: as-edge into alfonso-frontend-jjtl (P-2026-11-30-1422)
- `167475ab5` docs: add prompt P-2026-11-30-1422, merge as-edge into alfonso-frontend-jjtl
- `baebff868` docs: Status flip and log entry for the as-look merge (P-2026-11-30-1409)
- `16d170039` docs: Status flip and log entry for the dcn-esm merge (P-2026-11-30-1342)
- `4a6a6c2f5` merge: as-look into alfonso-frontend-jjtl (P-2026-11-30-1409)
- `ef58bbc74` docs: add prompt P-2026-11-30-1409, merge as-look into alfonso-frontend-jjtl
- `5f954f07a` docs: Status flip, log entry and R-MT-46 for the edge ink (P-2026-11-30-1338)
- `5dfa3bb8a` merge: dcn-esm into alfonso-frontend-jjtl (P-2026-11-30-1342)
- and 132 more: `git log --oneline 145bfbb1e..5b9825256`

This branch brings, 10 commits:

- `84b20175a` docs(log): sim-variables closure, R-SIM-148 S3+S4 (P-2026-11-29-0858)
- `ab5f36cf4` chore(probe): sim-variables status, all checks pass after cde98a416 (P-2026-11-29-0858)
- `cde98a416` fix(sim): the Variables header note reads like the Globals one (P-2026-11-29-0858)
- `aba2851f0` chore(probe): sim-variables, the State page check reads the row text (P-2026-11-29-0858)
- `3b7876eb4` feat(sim): the State page lists the variables read-only (P-2026-11-29-0858)
- `53a5a9c0b` chore(probe): sim-variables, a model global as a Variable object (P-2026-11-29-0858)
- `7a80de47d` feat(sim): variables as model objects, modelGlobals (P-2026-11-29-0858)
- `67c196f2b` test(sim): the variable roles and modelGlobals, red at the base (P-2026-11-29-0858)
- `1fe312d22` feat(sim): domain-text parser of a variable instance (P-2026-11-29-0858)
- `195d40d82` test(sim): domain-text parser of a variable instance, red at the base (P-2026-11-29-0858)

Measured by `lane-run merge --trunk-into` at 2026-11-30 20:44, trunk at `5b9825256`:

- `git merge-tree --write-tree --name-only sim-variables 5b9825256`: zero conflicts.
- Files changed since the base: 24 on the branch side, 139 on the trunk side; on both sides: `frontend/src/components/editor-v2/sim/simBridge.ts`.
- `git diff --name-only 145bfbb1e 84b20175a -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `sim-variables` in `/Users/alfonso/jjodel-w-simvars`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

## COME

1. Preconditions above, plus: `5b9825256` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `5b9825256` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only sim-variables 5b9825256` (measured above: zero conflicts). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 5b9825256`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OI-43` (trunk), `R-OI-44` (trunk), `R-OI-45` (trunk), `R-OI-46` (trunk), `R-DCN-54` (trunk), `R-DCN-55` (trunk), `R-DCN-56` (trunk), `R-DCN-57` (trunk), `R-DCN-58` (trunk), `R-DCN-59` (trunk), `R-DCN-60` (trunk), `R-DCN-61` (trunk), `R-DCN-62` (trunk), `R-MT-41` (trunk), `R-MT-42` (trunk), `R-MT-43` (trunk), `R-MT-44` (trunk), `R-MT-45` (trunk), `R-MT-46` (trunk), `R-MT-47` (trunk), `R-MT-48` (trunk); control: `- **R-MT-49**` none.
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-30 — feat: variables as model objects, domain-text parser and variable roles (P-2026-11-29-0858)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — refactor: public accessor for the last binding of a trace link (P-2026-11-29-0845)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: trace-last-binding into alfonso-frontend-jjtl (P-2026-11-29-0853)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — discovery: stale-children frame at a viewpoint switch (P-2026-11-28-2100)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — fix: viewpoint-switch positions before paint (P-2026-11-28-2310)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: vp-switch into alfonso-frontend-jjtl (P-2026-11-29-0933)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — discovery: DCN scenario replay diverges at step 1 (P-2026-11-29-0855)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — fix: DCN scenario replay reads the press's own candidates (P-2026-11-29-0920)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: dcn-replay into alfonso-frontend-jjtl (P-2026-11-29-1019)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — discovery: DCN inv row without self. needs an IR change (P-2026-11-29-0850)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — feat: DCN inv rows without self. through omitSelf on the IR value piece` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: inv-self takes alfonso-frontend-jjtl (P-2026-11-29-1048)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: inv-self into alfonso-frontend-jjtl (P-2026-11-29-1136)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — discovery: DCN bare slot names, R vs P measured (P-2026-11-29-1400)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — feat: DCN bare slot names qualified to self. at parse time (P-2026-11-29-1810)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — merge: dcn-bare-names into alfonso-frontend-jjtl (P-2026-11-30-1206)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — discovery: dcn_to_esm on the drone, slice e (P-2026-11-30-1215)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — feat: dcn_to_esm planner, slice e1 (P-2026-11-30-1320)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — merge: dcn-esm into alfonso-frontend-jjtl (P-2026-11-30-1342)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — feat: optional host builtins for the JjTL executor, slice e2 (P-2026-11-30-1321)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — merge: dcn-esm-host into alfonso-frontend-jjtl (P-2026-11-30-1436)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — feat: DCN omitSelf row editor opens without self., φ rows bare` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — merge: dcn-inv-edit into alfonso-frontend-jjtl (P-2026-11-30-1725)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-29 — chore: probe of the binding editor follows the catalog lane, closes the ticket of P-2026-11-28-1200 (P-2026-11-29-0038)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-29 — feat: literalValue as a derived role of the instantiation STC, kinds judged from the parameters (P-2026-11-28-2352)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-29 — ticket: binding defects in the Problems panel` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-29 — fix: binding findings name elements and the derivation behind them` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-29 — merge: onto-literal-roles into alfonso-frontend-jjtl (P-2026-11-29-1236)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — discovery: abstract syntax notations and color schemes before the theme axes (P-2026-11-29-1405)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — merge: as-theme into alfonso-frontend-jjtl (P-2026-11-29-1509)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — feat: per-tab showMembers view pref, state and persistence, no UI (P-2026-11-29-1740)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — feat: View › Show members and its entry in the syntax chip (P-2026-11-29-1741)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — feat: one notation for the abstract syntax, retired ids mapped at open (P-2026-11-29-1742)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — ticket: retired notation code left unreachable, owed to the deletion lane` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — ticket: rename «Structured» to «Abstract syntax» owes five probe call sites` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — ticket: «Show members» label truncated in the syntax chip popover` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-29 — merge: as-notation into alfonso-frontend-jjtl (P-2026-11-29-1922)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — feat: node styles and color sets of the abstract syntax, default Accent bar plus Blue (P-2026-11-30-1205)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — merge: as-style into alfonso-frontend-jjtl (P-2026-11-30-1325)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — feat: node style and color set as per-tab view prefs, no UI (P-2026-11-30-1343)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — merge: as-look into alfonso-frontend-jjtl (P-2026-11-30-1409)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — feat: generalizations lighter than references in the three node styles (P-2026-11-30-1338)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — merge: as-edge into alfonso-frontend-jjtl (P-2026-11-30-1422)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — feat: View › Style and the three color sets, nine old schemes opened as a pair (P-2026-11-30-1438)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — merge: as-pick into alfonso-frontend-jjtl (P-2026-11-30-1606)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — feat: custom palettes as color sets, one store for every canvas (P-2026-11-30-1750)` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`frontend/src/components/editor-v2/sim/simBridge.ts`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: sim-variables takes alfonso-frontend-jjtl (P-2026-11-30-2044)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-simvars/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane sim-variables · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/simulation.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, sim-variables took the trunk (P-2026-11-30-2044)` (P16, RC-17). `Outcome: done`. The merge of `sim-variables` into the trunk gets its own prompt (`lane-run merge sim-variables --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
