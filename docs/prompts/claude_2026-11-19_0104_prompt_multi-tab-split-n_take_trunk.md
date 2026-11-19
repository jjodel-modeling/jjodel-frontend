# Prompt: multi-tab-split-n takes the trunk before its own merge

Prompt-ID: P-2026-11-19-0104
Chat: C-2026-11-18-2337
Request: https://claude.ai/code/session_01DQt9R5BmL7gprPWEQuuqbP (merge of multi-tab-split-n launched by chat C-2026-11-18-2337)
Lane: full (merge of the trunk into the branch; 2 conflicts: `docs/log-inbox/multi-tab.md`, `frontend/src/components/editor-v2/EditorV2.tsx` measured)
Status: eseguito 2026-11-19 · lane multi-tab-split-n · f90ccb8a2 · verifica visiva passata 2026-11-19 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-mtsplitn`, branch `multi-tab-split-n`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-mtsplitn`, branch `multi-tab-split-n`, `git log -1` is the commit that adds this file (its parent `f3c0f6d47`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-19-0104 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `99d00399c` into `multi-tab-split-n` with one merge commit, `--no-ff`, in the shape of `5a9887622` (the last merge commit on `multi-tab-split-n`; read its body first). Merge base `5a9887622`. The trunk brings, since the base, 432 commits:

- `99d00399c` docs(prompts): JjTL parent on the elements of data (P-2026-11-18-2330)
- `0008fb4a9` docs: Status flip and log entry for the jjtl-parent-scope merge (P-2026-11-18-2211)
- `a4f62729e` merge: jjtl-parent-scope into alfonso-frontend-jjtl (P-2026-11-18-2211)
- `356b9e37a` docs: add prompt P-2026-11-18-2211, merge jjtl-parent-scope into alfonso-frontend-jjtl
- `0220f0628` docs(jjtl): close parent and helper scope lane (P-2026-11-18-1815)
- `0e59c274c` docs(jjtl): SPEC for parent as a property and helper scope (P-2026-11-18-1815)
- `cbc8f5c86` fix(jjtl): lexical scope for helper bodies (P-2026-11-18-1815)
- `6730df10b` fix(jjtl): parent as a property of source objects (P-2026-11-18-1815)
- `94c1c4d47` test(jjtl): red tests for parent and helper scope (P-2026-11-18-1815)
- `bf6005d37` docs(discovery): JjTL parent property and helper scope, phase 1 (P-2026-11-18-1815)
- `4bfd26add` docs(prompts): front and request lines for P-2026-11-18-1815
- `1e231a404` docs(prompts): JjTL parent property and helper scope (P-2026-11-18-1815)
- `9ef989812` docs: log entry for the PR #209 merge and the 2026-11-18 alignment
- `9d4cbb6f7` merge: alfonso-frontend-jjtl tip (3.2 welcome, changelog) into staging
- `dbc52b144` merge: alfonso-frontend-jjtl (3.2.0-beta) into staging
- `d3c7cceb2` docs: CHANGELOG 3.2.0-beta, the work merged since 3.1.1
- `6e41748c5` feat(welcome): 3.2 what's new screen
- `7ec532a1a` Merge pull request #209 from jjodel-modeling/staging
- `0deaf68c8` merge: dotnet-backend-integration (3.1.2) into staging for PR #209
- `61308565c` release: 3.2.0-beta, version and changelog
- `b7974abfa` docs: CHANGELOG 3.2 draft, JjEL object equality (P-2026-11-17-2219)
- `ae648a1e4` Merge pull request #218 from jjodel-modeling/enh/213-set-external-references-from-jjscript
- `e6e76212d` merge: jjel-object-identity into alfonso-frontend-jjtl (P-2026-11-17-2219)
- `1080dd04e` docs: JjEL object identity, visual GO and local hashes (P-2026-11-17-2219)
- `f968eab07` docs: JjEL object equality, report, prompt record, log entry (P-2026-11-17-2219)
- `aa39e1c81` docs(jjel): SPEC, equality of model objects (P-2026-11-17-2219)
- `29aab5059` fix(jjel): == on model objects is identity of the object (P-2026-11-17-2219)
- `e74d77994` test(jjel): two references to one model object are equal, red (P-2026-11-17-2219)
- `e30274962` merge: oi-multilevel into alfonso-frontend-jjtl (P-2026-11-16-1546)
- `cfa488b7b` docs: add prompt P-2026-11-16-1546, merge oi-multilevel into alfonso-frontend-jjtl
- `aaf3c0fc6` docs: session checkpoint 2026-11-16, front instance-of multilevel
- `5ab1c3ed0` docs: log entry closing the fixture-height ticket, status flip (P-2026-11-16-0535)
- `d6c2425db` chore(probe): mlm fixture clabjects derive their height (P-2026-11-16-0535)
- `a6ced8afe` docs: add prompt P-2026-11-16-0535, clabject fixture node height
- `2d578b899` docs: R-OI-31, log entry and ticket, status flips (P-2026-11-16-0500)
- `0901f717d` chore(probe): onto-mlm fit zooms out, minimap hidden (P-2026-11-16-0500)
- `0ad7e3515` chore(probe): onto-mlm, multilevel checks M0..M9 (P-2026-11-16-0500)
- `08a977c75` docs: add prompt P-2026-11-16-0500, multilevel L4 continuation
- `4c44bdb15` chore(probe): MLM clabject fixture, three levels (P-2026-11-16-0430)
- `e24a101e5` docs: add prompt P-2026-11-16-0430, multilevel L4 fixture and probe
- and 392 more: `git log --oneline 5a9887622..99d00399c`

This branch brings, 14 commits:

- `f3c0f6d47` docs: discovery for the repeatable split, N-pane cost measured (P-2026-11-18-2337)
- `89aeb1434` docs: add prompt P-2026-11-19-0020, finish multi-tab split discovery
- `65c9eccea` docs: R-MT-27 header in the register format
- `b0a03fdbe` docs: add prompt P-2026-11-18-2337, multi-tab repeatable split
- `50a82ba9a` docs: checkpoint of chat C-2026-11-08-1855, multi-tab split L6c..L6f
- `fda948034` docs: visual GO on multi-tab L6f (P-2026-11-08-2235, P-2026-11-08-2350)
- `03edc227e` docs: L6f closure, tables, metamodel run, R-MT-27 (P-2026-11-08-2350)
- `d2bd7a930` fix(editor-v2): the split icon pays for its toolbar place (P-2026-11-08-2350)
- `82dad09e3` docs: prompt P-2026-11-08-2350, multi-tab L6f verify and close
- `75b406fb0` feat(multi-tab): the tab keeps its split, the root follows its pane (P-2026-11-08-2235)
- `efe8ebb42` feat(multi-tab): the second pane opens on another viewpoint (P-2026-11-08-2235)
- `4c9a51fa6` feat(multi-tab): the split toggle, cross and divider inside the tab (P-2026-11-08-2235)
- `dc5010b97` feat(multi-tab): SplitStage is the content of every model tab (P-2026-11-08-2235)
- `b4978529b` docs: prompt P-2026-11-08-2235, multi-tab L6f split in the tab

Measured by `lane-run merge --trunk-into` at 2026-11-19 01:04, trunk at `99d00399c`:

- `git merge-tree --write-tree --name-only multi-tab-split-n 99d00399c`: 2 conflicts: `docs/log-inbox/multi-tab.md`, `frontend/src/components/editor-v2/EditorV2.tsx`.
- Files changed since the base: 21 on the branch side, 390 on the trunk side; on both sides: `docs/decisions.md`, `docs/log-inbox/multi-tab.md`, `frontend/src/components/editor-v2/EditorV2.scss`, `frontend/src/components/editor-v2/EditorV2.tsx`, `frontend/src/components/editor-v2/Toolbar.tsx`.
- `git diff --name-only 5a9887622 f3c0f6d47 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-08_2235_prompt_multi_tab_l6f_split_in_tab.md` (eseguito 2026-11-09 · lane full · 75b406fb0, chiusa da P-2026-11-08-2350 (d2bd7a930) · Alfonso visual GO 2026-11-09 09:36 on localhost:3062), `claude_2026-11-08_2350_prompt_multi_tab_l6f_verify.md` (eseguito 2026-11-09 · lane full · d2bd7a930 · gates green (typecheck 0, build 0, check:docs 0, vitest 580 passed) · l6f 33/33 four runs at 1600 and 1280 · Alfonso visual GO 2026-11-09 09:36 on localhost:3062), `claude_2026-11-18_2337_prompt_multi-tab-split-n.md` (da eseguire), `claude_2026-11-19_0020_prompt_multi-tab-split-n-finish.md` (da eseguire).
- `git worktree list`: `multi-tab-split-n` in `/Users/alfonso/jjodel-w-mtsplitn`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Findings.** `lane-run merge` refuses `--launch` on this measurement:

- a conflict the union rule does not cover: `frontend/src/components/editor-v2/EditorV2.tsx`

## COME

1. Preconditions above, plus: `99d00399c` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `99d00399c` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only multi-tab-split-n 99d00399c` (measured above: 2 conflicts: `docs/log-inbox/multi-tab.md`, `frontend/src/components/editor-v2/EditorV2.tsx`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane. One exception, authorised by the chat on Alfonso's GO of 2026-11-19 01:04: the single hunk of `frontend/src/components/editor-v2/EditorV2.tsx` measured in `docs/discovery/discovery_2026-11-18_multi_tab_split_n.md` section 3.1 (the trunk adds `autoLayoutBusy ||` to `commandsDisabled`, L6f adds its three split props on the same line) is resolved by keeping both sides; quote the resolved hunk in the reply. Any other code hunk, in that file or elsewhere, still stops with `Outcome: question`.
3. `git merge --no-ff --no-commit 99d00399c`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-MT-27` (branch), `R-GEN-44` (trunk), `R-OI-18` (trunk), `R-OI-19` (trunk), `R-OI-20` (trunk), `R-OI-21` (trunk), `R-OI-22` (trunk), `R-OI-23` (trunk), `R-OI-24` (trunk), `R-OI-25` (trunk), `R-OI-26` (trunk), `R-OI-27` (trunk), `R-OI-28` (trunk), `R-OI-29` (trunk), `R-OI-30` (trunk), `R-OI-31` (trunk), `R-NT-1` (trunk), `R-NT-2` (trunk), `R-NT-3` (trunk), `R-NT-4` (trunk), `R-NT-5` (trunk), `R-EXP-1` (trunk), `R-EXP-2` (trunk), `R-EXP-3` (trunk), `R-EXP-4` (trunk), `R-EXP-5` (trunk), `R-EXP-6` (trunk), `R-EXP-7` (trunk), `R-EXP-8` (trunk), `R-EXP-9` (trunk), `R-EXP-10` (trunk), `R-EXP-11` (trunk), `R-EXP-12` (trunk), `R-EXP-13` (trunk), `R-EXP-14` (trunk), `R-IPC-1` (trunk), `R-IPC-2` (trunk), `R-IPC-3` (trunk), `R-IPC-4` (trunk), `R-IPC-5` (trunk), `R-IPC-6` (trunk), `R-IPC-7` (trunk), `R-IPC-8` (trunk), `R-IPC-9` (trunk), `R-IPC-10` (trunk), `R-IPC-11` (trunk); control: `- **R-IPC-12**` none.
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-09 — feat: the split lives inside the tab, S1, S2, S4 and S7a (multi-tab L6f)` once (branch).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-09 — ticket: a click on a squeezed app-bar tab closes it` once (branch).
   - `docs/decisions.md`: the heading `## R-NT: notices and tips (decisions 2026-11-08)` once (trunk).
   - `docs/decisions.md`: the heading `## R-EXP: the expression role catalog, textual projection of expression subtrees (decisions 2026-11-08)` once (trunk).
   - `docs/decisions.md`: the heading `## R-IPC: IR coverage of the view properties panel (decisions 2026-11-11)` once (trunk).
   - `docs/log-inbox/align-2026-11-18.md`: the heading `## 2026-11-18 — merge: PR #209, then alfonso-frontend-jjtl into staging (C-2026-11-18-1015)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-11-09 — feat(codegen): D6, the pinned hover card of the Text tab (P-2026-11-08-2330, P-2026-11-09-0020)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-11-09 — fix(codegen): D6b, the pinned card binds a chord, not Option+H (P-2026-11-09-0950)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-11-09 — merge: textual-d6-pinned-hover into alfonso-frontend-jjtl (P-2026-11-09-1001)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-11-15 — feat(codegen): text and codegen on by default in Advanced (P-2026-11-15-1730)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-11-15 — docs: closure of P-2026-11-15-1730, visual check passed` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-11-16 — merge: advanced-default-text-codegen into alfonso-frontend-jjtl (P-2026-11-15-2342)` once (trunk).
   - `docs/log-inbox/dashboard-drop-import.md`: the heading `## 2026-11-08 — discovery: dashboard drop import, stopped before Phase 2 (P-2026-11-08-1845)` once (trunk).
   - `docs/log-inbox/dashboard-drop-import.md`: the heading `## 2026-11-08 — fix(dashboard): shared .jjodel import, awaited transaction, failures reported (P-2026-11-08-2015)` once (trunk).
   - `docs/log-inbox/dashboard-drop-import.md`: the heading `## 2026-11-08 — feat(dashboard): import modal with drop area, empty state import (P-2026-11-08-2040)` once (trunk).
   - `docs/log-inbox/dashboard-drop-import.md`: the heading `## 2026-11-08 — feat(dashboard): drag tracking and drop overlay (P-2026-11-08-2115)` once (trunk).
   - `docs/log-inbox/dashboard-drop-import.md`: the heading `## 2026-11-08 — feat(dashboard): drop import panel and toasts (P-2026-11-08-2145)` once (trunk).
   - `docs/log-inbox/dashboard-drop-import.md`: the heading `## 2026-11-08 — feat(dashboard): imported card marker and modal feedback (P-2026-11-08-2215)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-08 — feat: DCN snapshot copy, the pure plan (P-2026-11-08-2124)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-08 — feat: DCN snapshot written as a new model, layout, exact match (P-2026-11-08-2355)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-09 — feat: DCN Save snapshot button in the Simulation panel (P-2026-11-09-0017)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-09 — merge: dcn-s5 into alfonso-frontend-jjtl (P-2026-11-09-0053)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-09 — fix: DCN bare invocation arguments, chips at step back (P-2026-11-09-0055)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-09 — feat: DCN coherence roles and their reader (P-2026-11-09-0124)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-09 — test: DCN coherence constraints in the drone fixture (P-2026-11-09-0237)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-09 — feat: DCN coherence constraints over a trajectory (P-2026-11-09-0259)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-09 — feat: DCN coherence constraints in a run, as watch hits (P-2026-11-09-0320)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-09 — merge: dcn-s5 into alfonso-frontend-jjtl (P-2026-11-09-0350)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-09 — fix: queued slot appends keep every write of a burst (P-2026-11-09-1227, P-2026-11-09-1323)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-09 — merge: lost-link-fix into alfonso-frontend-jjtl (P-2026-11-09-1420)` once (trunk).
   - `docs/log-inbox/graphvertex.md`: the heading `## 2026-11-11 — feat(editor-v2): a «Frame» control for containment.layout.frame, hull or self (P-2026-11-11-1110)` once (trunk).
   - `docs/log-inbox/graphvertex.md`: the heading `## 2026-11-11 — merge: gv-frame-control into alfonso-frontend-jjtl (P-2026-11-11-2255)` once (trunk).
   - `docs/log-inbox/harness-objectives-continuation.md`: the heading `## 2026-11-11 — docs: scope objective tracking and fresh-session continuation` once (trunk).
   - `docs/log-inbox/harness-objectives-continuation.md`: the heading `## 2026-11-11 — feat(harness): explicit objectives and bounded fresh continuation` once (trunk).
   - `docs/log-inbox/harness-objectives-continuation.md`: the heading `## 2026-11-11 — merge: integrate harness objectives and reload the local board` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-11-11 — ticket: handoff seal refuses section headings with a suffix` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-08 — feat: onto binding editor with Detect, probe and bench (P-2026-11-08-0151)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-08 — ticket: value kinds can be edited in the binding editor but not added` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-08 — feat: «Instances of» rail section, probe, regression, bench (P-2026-11-08-0241)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-08 — feat: the viewpoint's level gates the instance surfaces (P-2026-11-08-1726)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-08 — feat: the class rail and pane menu from the binding, probe, bench (P-2026-11-08-1822)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-08 — feat: a link drawn between two instances, probe, bench (P-2026-11-08-2041)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-08 — fix: class diagram defects, one undo for the generalization, handle reach (P-2026-11-08-2214)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-08 — ticket: one undo does not remove an object-as-edge outside level class` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-09 — merge: oi-rail takes alfonso-frontend-jjtl (P-2026-11-09-0943)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-09 — fix: the rail in a split pane, click centre and drop guard (P-2026-11-09-1115)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-09 — merge: oi-rail into alfonso-frontend-jjtl (P-2026-11-09-1209)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-16 — feat: multilevel L1, potency roles and derived level, with its discovery (P-2026-11-16-0232)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-16 — feat: multilevel L2, consumers of the due features (P-2026-11-16-0300)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-16 — feat: multilevel L3, viewpoint levels filter the instance surfaces (P-2026-11-16-0340, P-2026-11-16-0410)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-16 — feat: multilevel L4, the clabject fixture and its probe (P-2026-11-16-0430, P-2026-11-16-0500)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-16 — ticket: MLM fixture clabjects clip their header at the level viewpoints` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-16 — fix: MLM fixture clabjects derive their height, closes the ticket of P-2026-11-16-0500 (P-2026-11-16-0535)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — discovery: IR coverage of the view properties panel (P-2026-11-11-1925)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — fix: IR view panel S0, literal style and gV corner radius data loss (P-2026-11-11-2025)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — merge: ir-panel-s0 into alfonso-frontend-jjtl (P-2026-11-11-2028)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — feat: IR view panel S1a, vertex visible, entry, bar thickness, exclude, literal style (P-2026-11-11-2035)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — merge: ir-panel-s1a into alfonso-frontend-jjtl (P-2026-11-11-2054)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — feat: IR view panel S1b, edge curve, label template, label style (P-2026-11-11-2036)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — merge: ir-panel-s1b into alfonso-frontend-jjtl (P-2026-11-11-2101)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — feat: IR view panel S1c, letter spacing and case in TextStyleEditor (P-2026-11-11-2037)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — merge: ir-panel-s1c into alfonso-frontend-jjtl (P-2026-11-11-2109)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — feat: IR view panel S2, rules table on the remaining Conditional controls (P-2026-11-11-2120)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — merge: ir-panel-s2 into alfonso-frontend-jjtl (P-2026-11-11-2128)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — feat: IR view panel S3, edge label, placement, waypoints, caption (P-2026-11-11-2140)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — merge: ir-panel-s3 into alfonso-frontend-jjtl (P-2026-11-11-2148)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — feat: IR view panel S4a, graphVertex shape keys, badges, compartments (P-2026-11-11-2315)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — merge: ir-panel-s4a into alfonso-frontend-jjtl (P-2026-11-11-2321)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-11 — feat: IR view panel S4b, graphVertex partition separator (P-2026-11-11-2316)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-12 — ticket: JjTL trace: every := binding recorded as not invertible on the app parse path` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-12 — ticket: JjTL: two creation blocks on one feature overwrite each other` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — ticket: JjEL lexer: the hint for oclIsTypeOf suggests is, which includes subclasses` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — ticket: JjEL: is answers false on model instances (SPEC and the book say kind-of)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — fix: JjTL bindings invertible on the app path, creation blocks accumulate (#897, #898)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — ticket: JjTL: inverse of name := name is undefined, SPEC promises one` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — ticket: JjTL: Literal bindings invertible in code, not invertible in SPEC` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — ticket: JjTL analyzer bidirectionality.ts lacks JjelExpression and has no caller` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — ticket: JjTL trace: := bindings recorded with expression undefined` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — merge: jjtl-book-findings into alfonso-frontend-jjtl (P-2026-11-13-1302)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — fix(jjel): and/or short-circuit as SPEC says, and the oclIsTypeOf hint (P-2026-11-13-1246)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — ticket: JjEL: and/or on a bit-vector stay a defect; bitwise is x.and(y)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — ticket: contextCeiling.test.ts fails on the clean tip` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — merge: jjel-and-or into alfonso-frontend-jjtl (P-2026-11-13-1310)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — fix: JjEL is is kind-of on model instances (P-2026-11-13-1305)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — ticket: JjTL is on source elements stays exact-class` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — ticket: JjEL x is Null does not parse` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-13 — merge: jjel-is-instances into alfonso-frontend-jjtl (P-2026-11-13-1616)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — fix(ui): «Depends on models», three book-review checks (P-2026-11-14-1235)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — merge: book-review-checks into alfonso-frontend-jjtl (P-2026-11-14-1309)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — ticket: JjTL: a binding stores a value of another primitive type unconverted, with no warning` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — ticket: JjEL SPEC: the forall forms are labelled Set, the evaluator returns an ordered collection` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — docs: forall returns a collection in the JjEL SPEC and in the rules dialog hint` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — merge: spec-forall into alfonso-frontend-jjtl (P-2026-11-14-1816)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — merge: spec-forall into alfonso-frontend-jjtl (P-2026-11-14-1828)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — ticket: JjEL SPEC: the do form of forall is labelled JjTL only, it runs only in JjScript` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — ticket: JjTL SPEC: a literal binding is listed as not invertible, the analysis and its test say invertible` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — ticket: JjScript: create instance does not check the name, a script can create instances it cannot address` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — ticket: JjTL: forall ... do at rule level is dropped silently, no error and nothing created` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — ticket: JjTL invertibility: any + with a literal is invertible, no inverse for numbers, other operand unchecked` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — ticket: Wording: CLAUDE.md 12.6 on do, JjTL SPEC line 11 on running in either direction` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — docs: forall do is JjScript's; a literal binding is invertible (SPEC)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — merge: spec-do-literal into alfonso-frontend-jjtl (P-2026-11-14-2159)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — ticket: JjScript: set x.name writes an instance name with no name check, a script can still create unaddressable twins` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — fix(jjscript): create instance refuses a name the model holds (P-2026-11-14-2146)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-14 — merge: create-instance-name into alfonso-frontend-jjtl (P-2026-11-14-2215)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-15 — merge: jjel-multivalued into alfonso-frontend-jjtl (P-2026-10-12-0120)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-15 — ticket: Co-evolution test suite fails headless: missing updateDebuggerComponent stub` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-15 — ticket: Canvas class deletion duplicates inherited features on the subclass` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-15 — ticket: Regression test: canvas class deletion re-attaches subclasses` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-15 — ticket: extendedBy index stale after class deletion via script and classic editor` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-15 — ticket: Headless coevolution config: app class-field transform and init_editor seeding` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-17 — fix: JjEL equality of model objects decides by identity (P-2026-11-17-2219)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-18 — fix(jjtl): parent as a property of source objects, lexical helper scope (P-2026-11-18-1815)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-18 — ticket: JjTL data elements carry no parent getter` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-11-18 — merge: jjtl-parent-scope into alfonso-frontend-jjtl (P-2026-11-18-2211)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-08 — merge: multi-tab-l6b into alfonso-frontend-jjtl (P-2026-11-08-2223)` once (trunk).
   - `docs/log-inbox/notices.md`: the heading `## 2026-11-08 — docs: notices and tips discovery, Phase 1 (P-2026-11-08-2230)` once (trunk).
   - `docs/log-inbox/notices.md`: the heading `## 2026-11-09 — ticket: donation banner ignores the right rail in the editor` once (trunk).
   - `docs/log-inbox/notices.md`: the heading `## 2026-11-09 — ticket: .notification-header is global and reaches the JjScript success notification` once (trunk).
   - `docs/log-inbox/notices.md`: the heading `## 2026-11-09 — ticket: Properties overlay covers the Help menu in the editor` once (trunk).
   - `docs/log-inbox/notices.md`: the heading `## 2026-11-09 — feat: notices and tips Phase 2, banner, tips card, tips browser (P-2026-11-08-2340)` once (trunk).
   - `docs/log-inbox/notices.md`: the heading `## 2026-11-09 — chore: notices Phase 2 closure, gates, stale probe, tickets (P-2026-11-09-0036)` once (trunk).
   - `docs/log-inbox/notices.md`: the heading `## 2026-11-09 — merge: notices-discovery into alfonso-frontend-jjtl (P-2026-11-09-0930)` once (trunk).
   - `docs/log-inbox/plugins.md`: the heading `## 2026-11-09 — feat: expression catalog S1 closed, visual check due (P-2026-11-09-0108)` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/decisions.md`, `docs/log-inbox/multi-tab.md`, `frontend/src/components/editor-v2/EditorV2.scss`, `frontend/src/components/editor-v2/EditorV2.tsx`, `frontend/src/components/editor-v2/Toolbar.tsx`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: multi-tab-split-n takes alfonso-frontend-jjtl (P-2026-11-19-0104)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-mtsplitn/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard f3c0f6d47` (this branch's own pre-merge tip; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane multi-tab-split-n · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/multi-tab.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, multi-tab-split-n took the trunk (P-2026-11-19-0104)` (P16, RC-17). `Outcome: done`. The merge of `multi-tab-split-n` into the trunk gets its own prompt (`lane-run merge multi-tab-split-n --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
