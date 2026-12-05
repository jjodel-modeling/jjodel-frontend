# Prompt: merge tlm2syncrtl into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-05-0742
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-05 · lane merge · 3197571cb · red gates predating the merge: vitest dataManagerPicker and the known dcnToEsm timeout under load (intermittent, red in earlier merges), check:docs B and D on other entries

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-05-0742 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `66a1ceb1e`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `tlm2syncrtl` into the trunk with one merge commit, `--no-ff`, of the explicit sha `740fef7d7`, in the shape of `9f35ae5d0` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `565bc29c5`. The branch carries, on top of the base, 12 commits:

- `740fef7d7` docs(tlm): L5 second continuation, verification and Status of 0720 (P-2026-12-05-0720)
- `f501a19d3` docs(tlm): L5 closure, log entry and Status of 0302 and 0532 (P-2026-12-05-0532)
- `7452761d9` feat(tlm): sh_val independent of the register count, observers by sha256 (P-2026-12-05-0532)
- `2a510782d` docs: add prompt P-2026-12-05-0720, second continuation of lane L5
- `6ad2a54b2` docs(tlm): L5 results, core verdicts and observer size (P-2026-12-05-0532)
- `9585cbe13` feat(tlm): refinement observers for the rv cores, 12 of 16 cores (P-2026-12-05-0532)
- `fe9cca291` docs: add prompt P-2026-12-05-0532, continuation of lane L5
- `d41bd4753` feat(tlm): refinement observers for cores, chk shape (P-2026-12-05-0302)
- `114ddf54a` feat(tlm): refinement observers, arbiters end to end (P-2026-12-05-0302)
- `403e82bb1` feat(tlm): TLM2SyncRTL.jjtl, the design part, 21 of 21 (P-2026-12-05-0302)
- `65d2fe63b` feat(tlm): Brief requirements as TLM obligations (P-2026-12-05-0302)
- `3e43bb3c6` docs(tlm): discovery TLM to SyncRTL, hard stop on core requirements (P-2026-12-05-0302)

The trunk carries, since the base, 80 commits:

- `66a1ceb1e` docs(sessioni): checkpoint of chat C-2026-12-05-0140, Tiny and operational semantics
- `9f35ae5d0` merge: sim-opsem-d4 into alfonso-frontend-jjtl (P-2026-12-05-0652)
- `fe6f1207f` docs: add prompt P-2026-12-05-0652, merge sim-opsem-d4 into alfonso-frontend-jjtl
- `4c8d57eeb` docs: D4 panel crops, Status flip and log entry (P-2026-12-05-0615)
- `5d7bf57ac` feat(sim): export to nuXmv and load counterexamples in the panel, D4 (P-2026-12-05-0615)
- `e57fa90cf` docs: discovery for D4 in the simulation panel (P-2026-12-05-0615)
- `f317fe461` merge: sim-opsem-text into alfonso-frontend-jjtl (P-2026-12-05-0614)
- `0abc39be0` docs: prompt P-2026-12-05-0615
- `45d20504d` docs: add prompt P-2026-12-05-0614, merge sim-opsem-text into alfonso-frontend-jjtl
- `e04028733` docs: Status flip and log entry, sim-opsem-text took the trunk (P-2026-12-05-0552)
- `8db5ec9b7` test(sim): mock isSimOlCurrent in irActivityRender (P-2026-12-05-0552)
- `970756a49` merge: sim-opsem-text takes alfonso-frontend-jjtl (P-2026-12-05-0552)
- `eeafea3eb` docs: add prompt P-2026-12-05-0552, merge alfonso-frontend-jjtl into sim-opsem-text
- `d13eef77c` docs: Status flip of P-2026-12-05-0522
- `e406ece57` docs(log): an OL run on the text and the canvas (P-2026-12-05-0522)
- `7d1d3a5e3` docs(crops): the OL run on the text, Reset, mid-run, Terminated (P-2026-12-05-0522)
- `f84869ac3` feat(sim): the OL run on the text and the canvas (P-2026-12-05-0522)
- `8392cbdf6` docs(decisions): R-SIM-154 header in the parseable form (the lane P-2026-12-05-0450 added a free-text field)
- `bc5c90a0e` merge: sim-opsem-cex into alfonso-frontend-jjtl (P-2026-12-05-0531)
- `650669826` docs: add prompt P-2026-12-05-0531, merge sim-opsem-cex into alfonso-frontend-jjtl
- `44280a24c` docs(discovery): an OL run on the text and the canvas, Phase 1 (P-2026-12-05-0522)
- `cf06b7474` merge: sim-opsem-panel into alfonso-frontend-jjtl (P-2026-12-05-0521)
- `fbe730a7d` merge: the Semantics mode (ae79599ec, P-2026-12-05-0343) into sim-opsem-text (P-2026-12-05-0522)
- `b005c45aa` docs: prompt P-2026-12-05-0522
- `7c4298822` docs: add prompt P-2026-12-05-0521, merge sim-opsem-panel into alfonso-frontend-jjtl
- `f8dd9b8de` docs: Status flip of P-2026-12-05-0426
- `dd426c895` docs(log): opsem run in the simulation panel (P-2026-12-05-0426)
- `14715b436` docs: R-SIM-153 provisional, opsem panel crops (P-2026-12-05-0426)
- `ece5bc5b0` feat(sim): run an operational-semantics language in the panel (P-2026-12-05-0426)
- `c24af6832` docs: status flip, P-2026-12-05-0450 done
- `52e65207d` docs: log entry and ticket, D4 pure part (P-2026-12-05-0450)
- `d78f47109` docs: R-SIM-154, nuXmv counterexamples as scenarios (P-2026-12-05-0450)
- `295401f65` feat(object-layer): nuXmv counterexamples as scenarios, pure part, D4 (P-2026-12-05-0450)
- `f7ca42c12` docs: discovery, nuXmv counterexamples as scenarios (P-2026-12-05-0450)
- `11ef4381e` docs: prompt P-2026-12-05-0450
- `4e216ee55` docs(discovery): opsem run in the simulation panel, Phase 1 (P-2026-12-05-0426)
- `ae79599ec` merge: textual-semantics-mode into alfonso-frontend-jjtl (P-2026-12-05-0425)
- `6984dda8f` docs: prompt P-2026-12-05-0426
- `591a748e7` docs: add prompt P-2026-12-05-0425, merge textual-semantics-mode into alfonso-frontend-jjtl
- `17e212547` merge: ol-nucleus into alfonso-frontend-jjtl (P-2026-12-05-0417)
- and 40 more: `git log --oneline 565bc29c5..66a1ceb1e`

Measured by `lane-run merge` at 2026-12-05 07:42, trunk at `66a1ceb1e`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 740fef7d7`: zero conflicts.
- Files changed since the base: 14 on the branch side, 122 on the trunk side; on both sides: none.
- `git diff --name-only 565bc29c5 740fef7d7 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-05_0532_prompt_tlm2syncrtl_continued.md` (eseguito 2026-12-05 · lane full · 7452761d9 · log entry in docs/log-inbox/hw-notation.md), `claude_2026-12-05_0720_prompt_tlm2syncrtl_continued2.md` (eseguito 2026-12-05 · lane full · 7452761d9 (by the 0532 session) · log entry in docs/log-inbox/hw-notation.md).
- `git worktree list`: `tlm2syncrtl` in `/Users/alfonso/jjodel-w-tlm2rtl`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-05-0742/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `740fef7d7` is the tip of `tlm2syncrtl`; the prompt files of the branch read `Status: eseguito` at `740fef7d7`; `git worktree list` shows `tlm2syncrtl` only in `/Users/alfonso/jjodel-w-tlm2rtl`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 740fef7d7` (measured above: zero conflicts). `git diff --name-only 565bc29c5 740fef7d7 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 565bc29c5 alfonso-frontend-jjtl` with `git diff --name-only 565bc29c5 740fef7d7` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-SIM-152` (trunk), `R-SIM-154` (trunk), `R-SIM-153` (trunk), `R-OPS-1` (trunk), `R-OPS-2` (trunk), `R-OPS-3` (trunk), `R-OPS-4` (trunk), `R-OPS-5` (trunk), `R-OPS-6` (trunk), `R-OPS-7` (trunk), `R-OPS-8` (trunk), `R-OPS-9` (trunk), `R-OPS-10` (trunk), `R-OPS-11` (trunk), `R-OPS-12` (trunk); control: `- **R-OPS-13**` none.
   - `docs/log-inbox/hw-notation.md`: the heading `## 2026-12-05 — feat: TLM to SyncRTL with refinement observers, lane L5` once (branch).
   - `docs/log-inbox/hw-notation.md`: the heading `## 2026-12-05 — chore: L5 second continuation, verification of the 0532 closure` once (branch).
   - `docs/decisions.md`: the heading `### Decisions 2026-12-05: the profile Operational semantics (R-SIM-152, provisional)` once (trunk).
   - `docs/decisions.md`: the heading `### Decisions 2026-12-05: an operational-semantics run in the panel (R-SIM-153, provisional)` once (trunk).
   - `docs/decisions.md`: the heading `## R-OPS: operational semantics rules compiled to OL-Core (decisions 2026-12-05)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-05 — feat: the Semantics mode of the Text tab (lane L4)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-05 — feat: OL-Core unconstrained initial values and terminatedWhen (P-2026-12-05-0228)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-05 — feat: operational semantics rules compiled to OL-Core, Tiny gcd (P-2026-12-05-0215)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-05 — fix: opsem free initials through R-OL-20, OPS-9 placeholder removed (P-2026-12-05-0326)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-05 — feat: the OL nucleus, a SimNucleus over OlFlatProgram (P-2026-12-05-0253)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — feat: the profile Operational semantics, shape opsem` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — feat: run an operational-semantics language in the panel` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — feat: nuXmv counterexamples as scenarios, pure part (D4)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — ticket: three more nuXmv trace parsers not routed through counterexample.ts` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — feat: an OL run on the text and the canvas` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — merge: sim-opsem-text takes alfonso-frontend-jjtl` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-12-05 — feat: D4 in the panel, export to nuXmv and load counterexamples` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 740fef7d7`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: tlm2syncrtl into alfonso-frontend-jjtl (P-2026-12-05-0742)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `740fef7d7` in `/Users/alfonso/jjodel-w-tlm2rtl`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-tlm2rtl`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 66a1ceb1e HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/hw-notation.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the tlm2syncrtl merge (P-2026-12-05-0742)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-tlm2rtl`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
