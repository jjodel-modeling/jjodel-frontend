# Discovery: a cache of discovery findings keyed by git blob sha

Prompt-ID: P-2026-12-13-1856 · prompt `docs/prompts/` (P-2026-12-13-1856, chat C-2026-12-13-1850) · session `d7e26379`
Tree: `~/jjodel-w-disccache`, branch `harness-discovery-cache`, HEAD `96e7d29b7` · executor: Claude Opus 5.5 (`claude-opus-5-5`)

This report is a set of hypotheses with evidence, not a reference: whoever uses it rereads the files (P4).

## 0. Answer in brief

1. **Re-exploration is real at file level, rare at lane level.** 241 reports of the last 60 days (2026-10-14..12-13) name
   924 tracked files; 336 appear in more than one report, 1173 recurrences, **558 (48%) with the same blob as the previous
   report**. But only 10 of 234 reports had every named file at a blob an earlier report had already seen, and those 10
   name 1-5 files each: full coverage is an artefact of thin citation, not of a discovery already done (§2).
2. **Saving, measured on the 146 lanes whose first run ended `hard-stop` (pure Phase 1): 2.4% to 8.9% of their tokens.**
   Phase 1 cost 1.24 G tokens (97% cache reads, 40.1 M fresh), 604.90 USD list weight. Skipping the 5 fully covered
   lanes saves 29.7 M tokens (15.66 USD); not rereading cache-hit files on the others adds at most 81 M carried tokens;
   upper bound 110.8 M tokens, 48.84 USD in 60 days (§3). The injected findings cost tokens too: the net is lower.
3. **Blob shas catch what changed; they do not catch a shallow read.** Of three pairs (§4): one serves wrong context
   with every sha equal (a grep-only inference later falsified by reading 60 lines further); one has a finding whose real
   dependencies (`reducer.ts:1555` timer, `action.ts` fire) were never named and both changed, harmless by luck; one is a
   clean hit (`simBoardClock.ts:90-91`, restated verbatim by the second report).
4. **AM-5 gives governance and history by ID, nothing about code state.** It injects decision rows and log headers;
   neither carries a file's content or sha. The cache adds code-level findings keyed by content, selected by path (§5).
5. **Design (§6): yes to the index, no to skipping Phase 1 for now.** Findings are emitted by the executor in a fenced
   `findings` block of the report (P4 prose cannot be parsed: 108 of 241 reports have no full-path `file:line`), each
   with `rests_on` windows and `depends_on` files at blob sha, an evidence kind, and `inferred` never reused. `lane-run
   start` injects a third block after AM-5. The Phase 1 skip waits for the sampling check to measure agreement.

**Recommended:** run Phase 2 as §6 writes it, with the skip rule off (`skip: never`) until 20 sampled checks are in.

**Decisions awaiting Alfonso:** none (§8). **Questions:** none blocking; the sampling rate and the skip threshold are
proposed in §6.5 as unattended defaults.

## 1. Hypotheses under test

| # | Hypothesis (from the prompt's design) | Verdict |
|---|---|---|
| H1 | Lanes often re-explore files unchanged since an earlier discovery. | **Holds at file level** (48% of recurrences same blob), **falsified at lane level** (4% of reports fully covered, all thin). §2 |
| H2 | The cache saves a significant share of Phase 1 tokens. | **Partly**: 2.4-8.9% of Phase 1 tokens, upper bound. §3 |
| H3 | Blob shas of the file and of its declared dependencies make a reused finding safe. | **Partly**: they catch every change; they do not catch a finding drawn from a shallow read (pair 1), and declarations drawn from cited files miss real dependencies (pair 2). §4 |
| H4 | When the index covers the whole DOVE with equal shas, the lane may skip Phase 1. | **Falsified as a rule today**: DOVE names what a lane writes, not what Phase 1 reads; and pair 1 is a covered case with wrong context. §6.4 |
| H5 | A finding without declared dependencies is recorded but never reused. | **Holds**, kept. §6.1 |

## 2. Q1: how often lanes re-explore the same files (measured)

Method: `/tmp/disccache/measure.mjs` (outside the repo, read-only). For each `docs/discovery/discovery_<date>_*.md` with
date >= 2026-10-14 in `git ls-files` (243 files, 241 with an add commit on HEAD's history): the commit that added it
(`git log --diff-filter=A -n 1`), every repo path in the text matching `(frontend|docs|backend|scripts|.claude)/...ext`
optionally followed by `:<line>`, kept only if `git ls-tree -r <commit>` has it (so the blob is the one at report time);
reports citing reports (`docs/discovery/`) excluded. "Cited" = the path appears at least once with `:<line>`.

| Set | files | in >1 report | recurrences | same blob as previous | reports fully covered |
|---|---|---|---|---|---|
| named | 924 | 336 | 1173 | 558 (47.6%) | 10 of 234 |
| cited with `:line` | 286 | 82 | 204 | 59 (28.9%) | 7 of 133 |

By area (named): `frontend/src/` 555 files, 772 recurrences, 380 same (49%); `docs/` 278, 269, 100 (37%);
`frontend/scripts/` 73, 91, 50 (55%). Most re-named files: `docs/decisions.md` (100 reports, 79 blobs),
`docs/PROTOCOL.md` (26, 4), `frontend/scripts/lane-run.mjs` (21, 9), `TextualTab.tsx` (21, 15), `EditorV2.tsx` (19, 16),
`simBridge.ts` (19, 12), `LModelElement.tsx` (18, 5), `joiner/classes.ts` (13, 2).

Report-level: of 234 reports naming at least one file, 67 had no hit, 44 had at least half, 10 had all. The 10 name
1, 1, 1, 1, 2, 2, 2, 3, 5 files: e.g. `discovery_2026-11-28_ir_row_wrap.md` names 1 file yet its Phase 1 cost
11.5 M tokens, so the lane read far more than it named.

Limits, stated: a named path is a proxy for a read (a report names files it did not read and reads files it does not
name); basenames (`reducer.ts:1290`) are not resolved, so reads are undercounted; 12 report commits carry no Prompt-ID.
A positive control: `docs/decisions.md` is found in 100 reports, so the extraction reaches docs paths.

## 3. Q2: the cost it would save (measured)

Method: `/tmp/disccache/tokens.mjs`. Report commit → Prompt-ID → `~/.jjodel-lanes/<id>/log.jsonl`; the first `result`
line is the first run; its `modelUsage` gives tokens and `costUSD` (list weight, relative only, RC-49 (1)). Read tool
results are attributed to the file read; a read of a file at a blob an earlier report had named is a "hit", and its
carried cost is its size × the assistant turns left in the run (it is re-read from cache every turn). 4 chars ≈ 1 token.

| Set | lanes | tokens | fresh tokens | USD list |
|---|---|---|---|---|
| first run of every lane behind a report | 224 | 1807 M | 56.4 M | 875.04 |
| first run ended `hard-stop` (Phase 1 only) | 146 | 1238 M | 40.1 M | 604.90 |
| of these, fully covered (skip) | 5 | 29.7 M | | 15.66 |
| of these, reads of hit files, direct | 73 lanes | 0.55 M (of 6.7 M read) | | |
| upper bound: skip + carried hit reads | | 110.8 M (8.9%) | | 48.84 |

First-run outcomes: 146 `hard-stop`, 43 `done`, 28 `question`, 7 other. Median Phase 1: 7.7 M tokens. The range is
**2.4% (skip only) to 8.9% (skip plus no reread of any hit file)** of Phase 1 tokens, i.e. 15.66 to 48.84 USD list in 60
days. Both ends are upper bounds of their kind: the "skip" lanes are thin citers (§2), and a hit file is not a hit
finding (pair 2: same file, disjoint windows, §4.2). Not measured: the tokens of the injected block itself, which ride
every turn of the new lane.

## 4. Q3: the undeclared-dependency risk, three pairs (read)

Pairs chosen from the 221 report pairs sharing at least 3 `frontend/` files, highest same-blob count first, then two
with changes. Blobs compared with `git rev-parse <commit>:<path>`.

### 4.1 `opsem_simulator` (P-2026-12-05-0216, `1baf47e22`) → `ol_nucleus` (P-2026-12-05-0253, `0ef3fb7cc`): 7 of 7 same

The first read `netStep.ts` "(grep: export lines)" (`discovery_2026-12-05_opsem_simulator.md:40`) and proposed, :107,
«Variant (b′): compile the rules straight to a control-flow `CompiledNet` … and let `netStep` run it». The second, 37
minutes later on identical blobs, read `netStep.ts` 125-390 and wrote, `discovery_2026-12-05_ol_nucleus.md:20`,
«H2. The nucleus can be built on `netStep.step` as DCN is. **Falsified** (§3.4): `netStep` halts `double-assignment` on
a double write», quoting `netStep.ts:316-317`. **Would the first have been wrong for the second: yes** (an execution
path judged viable that is not). **Would declared dependencies have caught it: no** — `netStep.ts` was the subject and
its sha never moved. The defect is the evidence kind: an inference from a grep. Only the evidence kind and the read
window can guard it.

### 4.2 `canvas_create_undo_682` (P-2026-11-08-0916, `2eb74325d`) → `lost_containment_write` (P-2026-11-09-1020, `b7b4817b1`): 8 shared, 5 same

Changed between: `reducer.ts` (33 lines changed, incl. `eeb5f10c4` «fix(undo): a graph-only delta writes no undo entry»),
`action.ts` (+7: `dispatchesInFlight` counter, `fac890de5`), `EditorV2.tsx` (+132, split panes).
- Finding §4.1 of the first, «`_reducer` … picks one of four routes» (`:59`): `eeb5f10c4` adds a fifth, «A tab being
  opened: no entry, no merge». **Wrong for the second; caught**, it rests on `reducer.ts` itself.
- Finding §4.5, «[M] The batch timer folds them into **one dispatch**» (`:98`), cites only `EditorV2.tsx` and
  `canvasToJjom.ts`. What makes it true is the timer the second report found, `reducer.ts:1555`
  «`setInterval(()=>{ COMMIT(undefined, false) }, windoww.U.UpdatingTimer);`», outside the first's read window
  (`reducer.ts :1125-1444`, `:37`), and the fire in `action.ts:357`. Both changed; the finding still held (the
  `action.ts` change is a counter). **Declared dependencies drawn from the cited files would have missed both**;
  harmless by luck. Here it is also stale anyway because `EditorV2.tsx` changed.
- The two reports read disjoint windows of the shared files: `canvasToJjom.ts` :1445-1579 vs :1695-1804,
  `LModelElement.tsx` :6045-6138 vs :7400-8120 (`:42`, `:51` vs second report `:24`, `:27`). A file-level hit was not a
  finding-level hit for either.

### 4.3 `dcn_empty_tick` (P-2026-12-04-1550, `6e3b07ad9`) → `dcn_tick_clock_board` (P-2026-12-04-1945, `5bb61e378`): 6 shared, 3 same

- F9 of the first, «R-SIM-136 is implemented by `clockEnables`, `simBoardClock.ts:90-91`» (`:150`), blob `8e27252ab`
  in both; the second restates it as F2 (`:54`) and H2 «**Holds**». **Correct, a true hit.**
- F11, «The oracle compares enabled entries only: `dcnOracle.ts:503`» (`:169`): `dcnOracle.ts` +42/-5 between
  (`21a87a500`, «oracle projects a product state onto each pair»). **Stale, caught**; whether still true was not read here.
- The second's H4 is about commit `369249219`, which is in neither report's tree (`git merge-base --is-ancestor`: not
  in either; it lives on `dcn-board-outputs` and two other branches), read by `git show`. A blob sha is
  content-addressed, so a finding on another branch's file compares correctly against the worktree (it reads
  "changed"); a path+commit key would not.

**Tally:** wrong-and-uncaught 1 (4.1, evidence kind), undeclared-and-changed 1 (4.2, harmless), wrong-and-caught 2
(4.2 §4.1, 4.3 F11), clean hits 1 (4.3 F9).

## 5. Q4: what AM-5 already gives (read)

`frontend/scripts/lane-run.mjs:1410-1420` `injection()`: «const d = await decisionsBlock(worktree, text); const l =
logBlock(worktree, text);», capped at `INJECT_MAX = 40000` (`:1268`), called by `start` at `:1474`, size kept as
`injectedBytes` in `runs.jsonl` (`:1504`). `decisionsBlock` (`:1339`) injects the register rows whose IDs the prompt
cites, plus related rows at depth one; `logBlock` (`:1385`) the headers of the log entries matching `Depends:` and
`Front:`, and the `Depends:` entries in full. Both are keyed by IDs the prompt names; neither reads a source file nor a
sha. The log entry's `Files touched` says which files a lane wrote, not what was found in them or whether they changed
since. Separately, 252 of 1426 prompt files carry a hand-written `## Contesto`/`## Context` section (template
HARNESS-DOCS §4.1 `## Contesto (non rifare l'analisi)`): the chat already caches findings by hand, unversioned.

**What the cache adds:** code findings selected by path, not by ID; a mechanical staleness verdict per finding; and a
replacement for the hand-written `Contesto` that cannot go stale silently.

## 6. Q5: the design

### 6.1 Index format

One file per report, `docs/discovery/index/<report-basename>.jsonl`, rather than one `docs/discovery/index.jsonl`:
parallel lanes append to it, and `isUnion` (`lane-run.mjs:2323`, «`p === 'docs/decisions.md' ||
/^docs\/log-inbox\/[^/]+\.md$/.test(p)`») would refuse every concurrent merge of a single file. If Alfonso prefers the
single file, Phase 2 adds it to `isUnion`. One line per finding:

```
{"id":"P-2026-12-13-1856#F3","report":"docs/discovery/discovery_….md","date":"2026-12-13",
 "hypothesis":"…","outcome":"holds|falsified|partly","kind":"read|measured|inferred",
 "rests_on":[{"path":"frontend/…/simBoardClock.ts","blob":"8e27252ab…","lines":"90-91"}],
 "depends_on":[{"path":"frontend/…/simBridge.ts","blob":"…"}],"quote":"…","reusable":true}
```

`blob` is `git hash-object <path>` at read time (content-addressed, valid across branches, §4.3). `reusable` is false
when `depends_on` is empty (H5) or `kind` is `inferred` (§4.1).

### 6.2 Where findings are extracted

By the executor at report time: the `discovery-report` skill (`.claude/skills/discovery-report/SKILL.md`) adds a
fenced `findings` block at the end of the report and writes the sidecar from it, computing every blob with
`git hash-object`. Not parsed from P4 prose: 108 of 241 reports have no full-path `file:line`, and findings cite
basenames (`reducer.ts:1290`, §4.2). A gate (`npm run findings -- --check <report>`) refuses a block whose paths do not
exist or whose blobs do not match the committed file, so the index cannot point at content nobody read. No back-fill
(as §21.3 for log fields).

### 6.3 How `lane-run start` injects them

A third block after AM-5, `## Findings in scope (injected by lane-run, discovery cache)`: select findings whose
`rests_on ∪ depends_on` paths intersect the prompt's DOVE targets (`targetsOf`, `:872`) and every repo path the prompt
names; compute the worktree blobs with one `git ls-files -s` plus `git hash-object` for dirty files; print each
`verified` reusable finding with its quote, `path:lines` and report; list `stale` ones by id and changed path only, one
line each. Fail closed like `injectionFailed` (`:1288`); count it into `INJECT_MAX`, the findings block trimmed before
the decisions. A verified finding lets the lane skip rereading **its window**, not the file (§4.2).

### 6.4 The Phase 1 skip

Off. DOVE (`:843-870`) lists what a lane writes, not what its Phase 1 must read, so "the index covers the DOVE" does not
mean "the discovery is done"; the 5 covered lanes of §3 were thin citers; pair 4.1 is covered and wrong. The rule stays
in the design as `skip: never` until the sampling check shows agreement (6.5).

### 6.5 The sampling check

On a lane whose block has at least one verified finding, `lane-run start` draws (pattern of the RC-45 draw,
`drawEligibility` `:1057`) 1 lane in 4: that lane starts **without** the findings block, writes its report blind, and
after the report commit `lane-run` resumes it with the block and the instruction to add `confirms: <id>` or
`contradicts: <id>` per cached finding whose window it read. The result goes to `~/.jjodel-lanes/<id>/cache-check.json`;
a `contradicts` opens a ticket. After 20 checks: contradiction rate per `kind`; the skip may be proposed only for a kind
at 0 contradictions.

### 6.6 Amendments

- **P4**: a report carries a `findings` block (6.2); «Chi lo usa a valle rilegge i file reali» becomes «rilegge i file
  reali, salvo le finestre dei finding verificati iniettati da lane-run (P16)». Same sentence in HARNESS-DOCS §4.2.
- **P16**: one bullet for the findings block (6.3) and the sampling check (6.5); Phase 1 is never skipped until a row
  of `docs/decisions.md` says otherwise.

### 6.7 Files Phase 2 would touch (more than 5: CLAUDE.md rule 19 applies)

1. `frontend/scripts/gates/findings-index.ts` (new): parse the block, check blobs, query by paths.
2. `frontend/scripts/gates/__tests__/findings-index.test.ts` (new).
3. `frontend/scripts/lane-run.mjs`: `injection()` third block, the sampling draw, `cache-check.json` (after
   P-2026-12-13-1855, which touches the same file).
4. `frontend/package.json`: script `findings` (no dependency).
5. `.claude/skills/discovery-report/SKILL.md`: emit the block and the sidecar.
6. `docs/PROTOCOL.md` P4 and P16; `docs/HARNESS-DOCS.md` §4.2; `docs/decisions.md` one row.
7. `docs/discovery/index/` (new folder; or `index.jsonl` plus `isUnion` at `lane-run.mjs:2323`).

## 7. Files read

- `docs/PROTOCOL.md` :32-44 (P4), :51-64 (P6), :398-476 (P16); `docs/HARNESS-DOCS.md` :176-202 (§4.2)
- `frontend/scripts/lane-run.mjs` :1255-1433 (AM-5 injection, start), :1035-1057, grep hits at :843-957, :2323, :1474, :1504
- `docs/discovery/discovery_2026-11-08_canvas_create_undo_682.md` :33-104; `discovery_2026-11-09_lost_containment_write.md` (grep, :20-158);
  `discovery_2026-12-05_opsem_simulator.md` :20-23, :104-110 (+grep); `discovery_2026-12-05_ol_nucleus.md` :18-23, :104-112 (+grep);
  `discovery_2026-12-04_dcn_empty_tick.md` :26-28, :150-153, :169-172 (+grep); `discovery_2026-12-04_dcn_tick_clock_board.md` :23-26 (+grep)
- git: `eeb5f10c4` (reducer hunk), `2eb74325d..b7b4817b1` diff of `action.ts`, blobs of the pair-3 files, ancestry of `369249219`
- `~/.jjodel-lanes/*/runs.jsonl` and `log.jsonl` of 224 lanes, through the two scripts; all 241 reports through the extraction regex

## 8. Dependencies and risks

- Phase 2 depends on P-2026-12-13-1855 (same file, `lane-run.mjs`).
- The injected block rides every turn of the lane: a block larger than the windows it spares costs more than it saves;
  the cap of 6.3 is the guard, its size to be measured on the first lanes.
- A finding's `depends_on` is the executor's judgement; pair 4.2 shows it will be incomplete. The sampling check is the
  only measure of that, so it is not optional.
- Not measured: Bash reads (`sed`, `grep`) of files, absent from the Read attribution of §3.

## Decisions taken (unattended)

1. Q1 and Q2 measured on files named in reports, not on files read, because P4 reports name what they read only in prose; the gap is stated in §2.
2. Phase 1 = the first run of lanes that ended `hard-stop`; lanes ending `done` in one session are excluded from the range.
3. Index as one sidecar per report instead of one `index.jsonl`, for the union-merge reason of §6.1.
4. Phase 1 skip designed but off; `inferred` findings never reused; sampling rate 1 in 4, review after 20 checks.
5. Measurement scripts kept in `/tmp/disccache/`, outside the repo, per "read-only except the report"; no log entry in this lane (the prompt allows only the report and its commit).
6. CLAUDE.md rule 16 log read replaced by the AM-5 injected log block of the prompt.

## Decisions awaiting Alfonso

None: nothing in this report falls in the list RC-26 keeps after RC-57.
