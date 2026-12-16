# Prompt: node22-everywhere takes the trunk before its own merge

Prompt-ID: P-2026-12-16-1728
Chat: C-2026-12-13-0108
Request: none (rendered by lane-run, no chat URL known for C-2026-12-13-0108)
Lane: full (merge of the trunk into the branch; 2 conflicts: `docs/log-inbox/harness.md`, `frontend/scripts/lane-run.mjs` measured)
Status: eseguito 2026-12-16 · lane node22-everywhere · e66ebd0f3 · verifica visiva passata 2026-12-16 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-node22all`, branch `node22-everywhere`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-node22all`, branch `node22-everywhere`, `git log -1` is the commit that adds this file (its parent `f5be7119a`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-16-1728 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `d8278ddfc` into `node22-everywhere` with one merge commit, `--no-ff`, in the shape of `ff94c4a14` (the last merge commit on `node22-everywhere`; read its body first). Merge base `93b20ab0a`. The trunk brings, since the base, 342 commits:

- `d8278ddfc` docs: Status flip and log entry for the forward-ebnf-call-name merge (P-2026-12-16-1659)
- `c1e38763c` merge: forward-ebnf-call-name into alfonso-frontend-jjtl (P-2026-12-16-1659)
- `386e519b4` docs: add prompt P-2026-12-16-1659, merge forward-ebnf-call-name into alfonso-frontend-jjtl
- `abfe766c4` docs: Status flip and log entry, forward-ebnf-call-name took the trunk (P-2026-12-16-1621)
- `d39688ecf` merge: forward-ebnf-call-name takes alfonso-frontend-jjtl (P-2026-12-16-1621)
- `a8d960b7c` docs: add prompt P-2026-12-16-1621, merge alfonso-frontend-jjtl into forward-ebnf-call-name
- `3c1917233` docs: session checkpoint 2026-12-16 closed, JjSem Create fragments (C-2026-12-16-1112)
- `145d7e93c` docs: Status flip and log entry for the jjsem-final-first merge (P-2026-12-16-1540)
- `3d0617dfd` merge: jjsem-final-first into alfonso-frontend-jjtl (P-2026-12-16-1540)
- `e79eb4cd8` docs: add prompt P-2026-12-16-1540, merge jjsem-final-first into alfonso-frontend-jjtl
- `ade90206c` merge: alfonso-frontend-jjtl into jjsem-final-first (P-2026-12-16-1457)
- `cdc1a52dd` docs: Status flip and log entry for the jjsem-card-undo-key merge (P-2026-12-16-1512)
- `468c334ff` docs: R-OPS-65, log entry and Status flip for final before wiring (P-2026-12-16-1457)
- `f94068530` fix(jjsem): accept a step to final before any slot is wired (P-2026-12-16-1457)
- `1fdeb26b8` merge: jjsem-card-undo-key into alfonso-frontend-jjtl (P-2026-12-16-1512)
- `8330fb04e` docs: add prompt P-2026-12-16-1512, merge jjsem-card-undo-key into alfonso-frontend-jjtl
- `e667c2c3e` merge: alfonso-frontend-jjtl into jjsem-card-undo-key (P-2026-12-16-1444)
- `ae9c10f0c` docs: Status flip and log entry for the jjsem-unwired-list merge (P-2026-12-16-1453)
- `ede381d3c` merge: jjsem-unwired-list into alfonso-frontend-jjtl (P-2026-12-16-1453)
- `cc71f0432` docs: R-OPS-64, log entry and Status for the card undo keys (P-2026-12-16-1444)
- `3d7ef0af7` docs: add prompt P-2026-12-16-1457, a step to final before any wiring
- `73c845444` docs: add prompt P-2026-12-16-1453, merge jjsem-unwired-list into alfonso-frontend-jjtl
- `42f06fdd5` docs: R-OPS-63, log entry and Status flip for an unwired list slot (P-2026-12-16-1437)
- `4d105f758` fix(jjsem): keep a card editable when an arc enters an unwired list slot (P-2026-12-16-1437)
- `f966fc6ae` fix(jjsem): undo and redo keys act on the card editor in Fragments view (P-2026-12-16-1444)
- `31a3ce6bb` docs: add prompt P-2026-12-16-1444, undo and redo keys on the Fragments view
- `51ffeb651` docs: ratify R-OPS-55 to R-OPS-62 (Alfonso, 2026-12-16 14:35, C-2026-12-16-1112)
- `b905e7997` docs: add prompt P-2026-12-16-1437, keep a card editable with a list slot not wired yet
- `3334db0e1` docs: session checkpoint 2026-12-16, JjSem Create fragments (C-2026-12-16-1112)
- `1a4d9e076` docs: Status flip and log entry for the jjsem-card-todo merge (P-2026-12-16-1359)
- `efc720afb` merge: jjsem-card-todo into alfonso-frontend-jjtl (P-2026-12-16-1359)
- `1f1c14503` docs: add prompt P-2026-12-16-1359, merge jjsem-card-todo into alfonso-frontend-jjtl
- `20f1fe3a8` docs: R-OPS-61, 62, crops, log entry and Status of the card todo (P-2026-12-16-1318)
- `7e3e10c3a` style(jjsem): a wider gap between the to-complete entries (P-2026-12-16-1318)
- `20ebf98eb` docs: Status flip and log entry for the harness-go-tip-guard merge (P-2026-12-16-1316)
- `717fda848` feat(jjsem): list on a fragment card all that is left to complete (P-2026-12-16-1318)
- `b248cc96b` merge: harness-go-tip-guard into alfonso-frontend-jjtl (P-2026-12-16-1316)
- `a0da118e0` docs: add prompt P-2026-12-16-1318, list on a fragment card all that is left to complete
- `88a3c047b` docs: add prompt P-2026-12-16-1316, merge harness-go-tip-guard into alfonso-frontend-jjtl
- `2859aafb1` docs: RC-73, every push of go carries only the merge's own commits (P-2026-12-16-1250)
- and 302 more: `git log --oneline 93b20ab0a..d8278ddfc`

This branch brings, 5 commits:

- `f5be7119a` docs: P-2026-12-13-1651 status eseguito, log entry
- `3e1912877` docs: report node 22 everywhere, plist patch and restarts (P-2026-12-13-1651)
- `b11f4cbe5` docs: chat gates and 3001 on the engine via lane-run exec (P-2026-12-13-1651)
- `f903ada96` docs(lane-board): the plist example starts the board through exec (P-2026-12-13-1651)
- `f6f419cb5` feat(lane-run): exec runs any command on the engine (P-2026-12-13-1651)

Measured by `lane-run merge --trunk-into` at 2026-12-16 17:28, trunk at `d8278ddfc`:

- `git merge-tree --write-tree --name-only node22-everywhere d8278ddfc`: 2 conflicts: `docs/log-inbox/harness.md`, `frontend/scripts/lane-run.mjs`.
- Files changed since the base: 9 on the branch side, 285 on the trunk side; on both sides: `docs/PROTOCOL.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `frontend/scripts/hooks/__tests__/laneRunLock.test.ts`, `frontend/scripts/lane-run.mjs`.
- `git diff --name-only 93b20ab0a f5be7119a -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: `docs/PROTOCOL.md`.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `node22-everywhere` in `/Users/alfonso/jjodel-w-node22all`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Findings.** `lane-run merge` refuses `--launch` on this measurement:

- a conflict the union rule does not cover: `frontend/scripts/lane-run.mjs`
- governance files changed on the branch: `docs/PROTOCOL.md`

## COME

1. Preconditions above, plus: `d8278ddfc` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `d8278ddfc` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only node22-everywhere d8278ddfc` (measured above: 2 conflicts: `docs/log-inbox/harness.md`, `frontend/scripts/lane-run.mjs`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit d8278ddfc`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-57` (trunk), `RC-58` (trunk), `RC-59` (trunk), `RC-60` (trunk), `RC-61` (trunk), `RC-62` (trunk), `RC-63` (trunk), `RC-65` (trunk), `RC-64` (trunk), `RC-66` (trunk), `RC-67` (trunk), `RC-68` (trunk), `RC-69` (trunk), `RC-70` (trunk), `RC-71` (trunk), `RC-72` (trunk), `RC-73` (trunk), `R-VP-61` (trunk), `R-TXT-119` (trunk), `R-TXT-120` (trunk), `R-TXT-121` (trunk), `R-TXT-122` (trunk), `R-TXT-123` (trunk), `R-TXT-124` (trunk), `R-TXT-125` (trunk), `R-TXT-126` (trunk), `R-TXT-127` (trunk), `R-OPS-44` (trunk), `R-OPS-45` (trunk), `R-OPS-46` (trunk), `R-OPS-47` (trunk), `R-OPS-48` (trunk), `R-OPS-49` (trunk), `R-OPS-50` (trunk), `R-OPS-51` (trunk), `R-OPS-52` (trunk), `R-OPS-53` (trunk), `R-OPS-54` (trunk), `R-OPS-55` (trunk), `R-OPS-56` (trunk), `R-OPS-57` (trunk), `R-OPS-58` (trunk), `R-OPS-59` (trunk), `R-OPS-60` (trunk), `R-OPS-61` (trunk), `R-OPS-62` (trunk), `R-OPS-63` (trunk), `R-OPS-64` (trunk), `R-OPS-65` (trunk); control: `- **R-OPS-66**` none.
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-13 — feat: lane-run exec puts the board, 3001 and the chat's gates on the engine (P-2026-12-13-1651)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-13 — feat(codegen): EBNF required parts slice 4, tiny4 and empty repetitions (P-2026-12-13-1942)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — perf(codegen): the slow textual tests made light (P-2026-12-14-1858)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — ticket: requiredRepeats.test.ts red on the tip, corpus counts moved` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — fix(codegen): EBNF import refuses a bare non-terminal, R-TXT-121..127 registered (P-2026-12-15-1025)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — merge: ebnf-silent-drop into alfonso-frontend-jjtl, rows renumbered R-TXT-121..127 (P-2026-12-15-1122)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — feat(codegen): EBNF group binding, plural table, default names, shorter print (P-2026-12-15-1235)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — merge: ebnf-default-names-impl into alfonso-frontend-jjtl (P-2026-12-15-1345)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — feat: EBNF default names in the source map, JjSem rewrite on rename, inlay hints` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — merge: ebnf-rename-jjsem into alfonso-frontend-jjtl (P-2026-12-15-1525)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-13 — fix(codegen): a call class with a name keyword keeps its name (P-2026-12-13-1650)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-16 — merge: forward-ebnf-call-name takes alfonso-frontend-jjtl (P-2026-12-16-1621)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-16 — merge: forward-ebnf-call-name into alfonso-frontend-jjtl (P-2026-12-16-1659)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-13 — feat: lane-run takes over the verified gates (P-2026-12-13-1855)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-13 — merge: harness-verified-gates into alfonso-frontend-jjtl (P-2026-12-13-2047)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-13 — feat: discovery cache keyed by blob sha, Phase 1 never skipped (P-2026-12-13-1856)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-14 — feat: merge gates against the receiving tip, light tier trial (P-2026-12-13-2345)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-14 — feat: ceilings continue without the chat, read windows, Phase 2 fresh (P-2026-12-14-0010)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-14 — merge: harness-ceilings into alfonso-frontend-jjtl (P-2026-12-14-0302)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — feat: the direct merge's vitest rerun waits for the load to fall (P-2026-12-15-0935)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — discovery: harness cost after RC-57..RC-61, tokens, time, interventions (P-2026-12-15-1350)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — merge: harness-cost-reanalysis into alfonso-frontend-jjtl (P-2026-12-15-1420)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — feat: the RC-56 lock holds for every trunk writer, push after resolve and go (P-2026-12-15-1430)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — ticket: requiredRepeats.test.ts red on the trunk tip, 5 tests` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — merge: harness-trunk-lock into alfonso-frontend-jjtl (P-2026-12-15-1507)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — feat: result cache for the direct merge's before-suite (P-2026-12-15-1530)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — merge: harness-suite-cache into alfonso-frontend-jjtl (P-2026-12-15-1610)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — feat: optional compact profile for lane sessions, sticky per lane (P-2026-12-15-1645)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — merge: harness-compact-profile into alfonso-frontend-jjtl (P-2026-12-15-2221)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — feat: suite-cache after-suite records and a fenced log inbox (P-2026-12-15-1615)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — merge: harness-suite-cache-hits takes alfonso-frontend-jjtl (P-2026-12-15-2242)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — merge: harness-suite-cache-hits into alfonso-frontend-jjtl (P-2026-12-15-2257)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — feat: digest with veto for short ratifications, two-week trial, compact profile measure (P-2026-12-15-2330)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — merge: harness-digest-trial takes alfonso-frontend-jjtl (P-2026-12-15-2328)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-digest-trial into alfonso-frontend-jjtl (P-2026-12-15-2347)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — feat(lane-run): suite slot, load net of own suite, handoff checks, light-tier trial closed (P-2026-12-15-1630)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-suite-load takes alfonso-frontend-jjtl (P-2026-12-16-0021)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — discovery: fixed prefix of lane sessions, CLAUDE.md and connectors (P-2026-12-15-2345)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — docs: root CLAUDE.md split, 44.9k to 18.5k bytes (P-2026-12-15-2345)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-fixed-prefix takes alfonso-frontend-jjtl (P-2026-12-16-0052)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-fixed-prefix into alfonso-frontend-jjtl (P-2026-12-16-0122)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — feat: connectors off in the compact profile, narrower findings injection, tier reads writes, resolved closure` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-connectors-scope takes alfonso-frontend-jjtl (P-2026-12-16-0150)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-connectors-scope into alfonso-frontend-jjtl (P-2026-12-16-0220)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-suite-load into alfonso-frontend-jjtl (P-2026-12-16-0036)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-load-rerun into alfonso-frontend-jjtl (P-2026-12-15-1053)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — feat: the push after resolve and after go made permanent (P-2026-12-16-1005)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-push-permanent into alfonso-frontend-jjtl (P-2026-12-16-1014)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — feat: go pushes the closure of a green direct merge (P-2026-12-16-1120)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-go-direct-push into alfonso-frontend-jjtl (P-2026-12-16-1140)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — feat: every push of go carries only the merge's own commits (P-2026-12-16-1250)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-go-tip-guard into alfonso-frontend-jjtl (P-2026-12-16-1316)` once (trunk).
   - `docs/log-inbox/jjsem-drop-marker-ids.md`: the heading `## 2026-12-14 — refactor: remove the unused JjSem marker-id helpers` once (trunk).
   - `docs/log-inbox/jjsem-fragment-trims.md`: the heading `## 2026-12-14 — feat: JjSem Fragments view trims, arrow to the test, no rule lines, no final captions` once (trunk).
   - `docs/log-inbox/jjsem-fragment-trims.md`: the heading `## 2026-12-14 — ticket: requiredRepeats.test.ts fails 5 tests on the trunk merge d7941c8a4` once (trunk).
   - `docs/log-inbox/jjsem-frame-arrows.md`: the heading `## 2026-12-13 — fix: JjSem Fragments view, arrowheads in the model tab` once (trunk).
   - `docs/log-inbox/jjsem-frame-arrows.md`: the heading `## 2026-12-14 — merge: jjsem-frame-arrows takes alfonso-frontend-jjtl (P-2026-12-13-2351)` once (trunk).
   - `docs/log-inbox/jjsem-open-heads.md`: the heading `## 2026-12-14 — feat: JjSem open arrowheads along the chord of the last h` once (trunk).
   - `docs/log-inbox/jjsem-self-exit-terminate.md`: the heading `## 2026-12-13 — feat: JjSem views, self final captioned bare, done as the BPMN terminate` once (trunk).
   - `docs/log-inbox/jjsem-terminate-frame.md`: the heading `## 2026-12-14 — feat: JjSem terminate against bull's eye, frame card without crossings` once (trunk).
   - `docs/log-inbox/jjsem-terminate-frame.md`: the heading `## 2026-12-14 — merge: jjsem-terminate-frame takes alfonso-frontend-jjtl (P-2026-12-14-0245)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-13 — fix: inheritance trees as fixed lane occupants (P-2026-12-13-1345)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-12 — fix: node avoidance above the 10-node cap (P-2026-12-11-1935)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-13 — fix: router draws every edge after Auto layout (P-2026-12-13-2021)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-14 — feat: route-aware slot swaps after routing (P-2026-12-13-2327)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-14 — fix: distribute Auto layout edges on placed nodes (P-2026-12-14-0952)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-14 — merge: jjsem-fragment-trims into alfonso-frontend-jjtl (P-2026-12-14-1655)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-14 — feat: JjSem Fragments view, no `final` label on any wiring arc (P-2026-12-14-1805)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-14 — feat: JjSem Fragments view, solid wirings and effects as a pill (P-2026-12-14-1805)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-14 — merge: jjsem-no-final-labels into alfonso-frontend-jjtl (P-2026-12-14-1855)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — feat: JjSem, create the missing fragments in one step (P-2026-12-16-1112)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — merge: jjsem-fragment-scaffold into alfonso-frontend-jjtl (P-2026-12-16-1238)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — feat: JjSem, a fragment card lists everything that is left to complete (P-2026-12-16-1318)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — merge: jjsem-card-todo into alfonso-frontend-jjtl (P-2026-12-16-1359)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — fix: JjSem, an arc into a list slot not wired yet keeps its card editable (P-2026-12-16-1437)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — merge: jjsem-unwired-list into alfonso-frontend-jjtl (P-2026-12-16-1453)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — fix: JjSem, undo and redo keys act on the card editor in the Fragments view (P-2026-12-16-1444)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — merge: jjsem-card-undo-key into alfonso-frontend-jjtl (P-2026-12-16-1512)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — fix: JjSem, a step to final is accepted before any slot is wired (P-2026-12-16-1457)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — merge: jjsem-final-first into alfonso-frontend-jjtl (P-2026-12-16-1540)` once (trunk).
   - `docs/log-inbox/stacked-edges.md`: the heading `## 2026-12-15 — fix: stacked edges S1, tree ladder clears whole terminals` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/PROTOCOL.md`, `docs/harness/gates.md`, `docs/log-inbox/harness.md`, `frontend/scripts/hooks/__tests__/laneRunLock.test.ts`, `frontend/scripts/lane-run.mjs`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: node22-everywhere takes alfonso-frontend-jjtl (P-2026-12-16-1728)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-node22all/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane node22-everywhere · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/harness.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, node22-everywhere took the trunk (P-2026-12-16-1728)` (P16, RC-17). `Outcome: done`. The merge of `node22-everywhere` into the trunk gets its own prompt (`lane-run merge node22-everywhere --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
