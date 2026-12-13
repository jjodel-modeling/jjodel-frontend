# Discovery 2026-12-13: trunk reds that are not load timeouts

- Prompt-ID: P-2026-12-13-1210, `docs/prompts/claude_2026-12-13_1210_prompt_trunk_reds_fix.md`
- Session: lane session of P-2026-12-13-1210 (id not exposed to the agent)
- Tree: `~/jjodel-w-trunkreds`, branch `trunk-reds-fix`, HEAD at start `4959e46d8`
- Executor: Anthropic Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Re-read the real files.

## 1. `requiredRepeats.test.ts`: four reds

### Hypotheses

1. H1: the expectations are stale, because a commit after slice 3 changed the counts on purpose. **Falsified.**
2. H2: the code regressed, because a commit after slice 3 changed the behaviour slice 3 pinned. **Falsified.**
3. H3: the seeded corpus the test builds depends on the node/V8 version that runs it. The pins were measured on node 26 and the trunk gates run on node 22/23. **Holds.**

### Evidence

- Measured: `git diff --stat db3f1591e HEAD -- src/codegen/` is empty. Positive control: the same command without the path lists 13 files (`lane-run.mjs`, hook tests, docs). `git log db3f1591e..HEAD -- src/codegen/textual/` is empty too, and `db3f1591e` is an ancestor of HEAD. So nothing under `src/codegen/` changed after slice 3, and H1 and H2 have no commit to point at. Bisect was not needed.
- Read: the test file's own generator, `frontend/src/codegen/textual/__tests__/requiredRepeats.test.ts:121` `const lits = [...LITERAL_POOL].sort(() => r() - 0.5)...` and `:125` `const features = [...FEATURE_POOL].sort(() => r() - 0.5);`. A random comparator is inconsistent, so the spec leaves the resulting order to the implementation. The same lines are in `ebnfInverse.test.ts` (`command grep -rln "sort(() => r() - 0.5)" frontend/src frontend/scripts` finds exactly these two files).
- Measured: a standalone probe (`/tmp/trunkreds/sortprobe.mjs`: mulberry32 plus the two sorts for seeds 1..200, then sha256 of the orders) gives `25dd8eb18a072fae` on node v18.20.8, v22.23.3 and v23.3.0, and `466f36dddf9604a9` on v26.8.1.
- Measured: the same test file on the same tree (`4959e46d8`):
  - node v23.3.0 (the PATH node of this shell): 4 failed, 23 passed, 167 s. The failures are `{ rewritten: 76 }` vs 81, a seen list of 62+3 vs 67+3 (seeds 14, 17, 22, 62, 69, 91, 133, 143 in; 26, 43, 77, 85, 104, 109, 111, 152, 160, 162, 178, 187, 198 out), 65 vs 70, and 0 vs 2. Log: `.agent-logs/req-before-20261213-120729.log`.
  - node v26.8.1 (`~/.local/bin/node`): 27 passed, 74 s. Log: `.agent-logs/req-node26-20261213-121129.log`.
- Read: `frontend/scripts/lane-run.mjs:355-356` says "the child's PATH starts with the directory of the node running this script", and `:371` says "Run by: ~/.local/bin/node". So a lane run that way gates on node 26. Root `.nvmrc` pins `22.12.0`.
- Read: the slice 3 lane (`~/.jjodel-lanes/P-2026-12-13-0608/log.jsonl`) shows `ebnfInverse.test.ts` red on seed 133 ("seed 133 known red", "Tests 2 failed | 3 passed"). Its log entry (`docs/log-inbox/codegen.md:524`) says "A1 seeds {133} before and after". The 1055 merge lane gated in `~/jjodel-release` with homebrew npm, whose log shows the node-23 `ExperimentalWarning`. It listed `requiredRepeats` red and did not list `ebnfInverse` red. So `ebnfInverse.test.ts` pins seeds measured on node 22/23, and `requiredRepeats.test.ts` pins seeds measured on node 26 (slice 3, `b38c9a478`/`38aaa8380`/`db3f1591e`). No single node makes both files green. This is inferred from the two lane logs; the two files were not run side by side on both nodes in this phase.

### Root cause

`b38c9a478` (P-2026-12-13-0608) copied the generator of `ebnfInverse.test.ts`. The generator shuffles with `sort(() => r() - 0.5)`, and the counts and digests were pinned on node v26.8.1, whose V8 orders an inconsistent comparator differently from v18 to v23. The code is fine and the expectations are right for node 26. The corpus is engine-dependent.

### Why this lane does not fix it (hard stop on point 1)

A fix means choosing the reference engine or re-basing the corpus. Either choice changes the evidence of R-TXT-118 slice 3: `PINNED` was taken on `9c270bf22`, before slice 3, and `REFUSED_LINE` names seeds 43/58 by analysis, both of the node-26 corpus. Options:

- (a) Replace the random-comparator sort with a seeded Fisher-Yates shuffle in both generators, ideally one shared module. Then re-measure `PINNED`, `REFUSED_LINE` and the canonical list of `requiredRepeats` (pre-slice digests from a temporary worktree at `9c270bf22`) and `SEED_LOSSES` of `ebnfInverse`. This is engine-independent but re-bases both files.
- (b) Make node 26 the gate engine everywhere (`.nvmrc`, the release tree, the merge gates). This keeps `requiredRepeats` and turns `ebnfInverse` A1/A2 red, so its pins need re-measuring anyway.
- (c) Re-pin `requiredRepeats` on node 22/23. This keeps the engine dependence and only moves the red to node-26 lanes.

## 2. `dataManagerPicker.test.ts`: selected state

- Hypothesis: `34cfb9217` removed the bar on purpose. **Holds.**
- Read: `git show 34cfb9217 -- frontend/src/components/editor-v2/EditorV2.scss` drops `box-shadow: inset 3px 0 0 var(--color-selection-bar);` from `.toolbar-viewpoint-menu__option[aria-selected='true']` and adds the comment "No left selection bar (dropped by Alfonso on 2026-12-04): ground and check mark carry the selection." The block today is at `EditorV2.scss:791-798`, with background, color and the icon opacity.
- Fix `5ad8b52b4`: the test (`dataManagerPicker.test.ts:406`) now asserts that the block has no `box-shadow` and no `--color-selection-bar`. The ground and text assertions stay, and the check mark keeps its own test (`:391`). Measured after the fix: 39/39 on node 23.

## 3. `check:docs` B and E

- B, measured before the fix: `docs/claude-code-log.md:18` and `:28` lacked both `**Corregge**` and `**Causa**`, which B requires together. Both entries are direct chat requests, not corrections of a prompt, so both get `—` (`7bb8018ed`). `check:addonly` passes: 1 commit checked, 0 rewriting.
- E: `docs/prompts/claude_2026-12-05_2330_prompt_ebnf_text_delta_discovery.md:7` read `Front: codegen (textual)` and now reads `Front: codegen`, the open slug in `docs/harness/fronts.json` (`b77df1c19`).
- Measured after the fixes: A, C, D and E pass. B is still red, on two errors outside the scope: `docs/log-inbox/simulation.md:205` (2026-12-07, P-2026-12-07-0045) carries prose in `**Corregge**` and `**Causa**`. That entry was already red in the before run (7 errors before, 2 after).

## 4. Load-dependent timeouts (out of scope, listed only)

The test timeout is 15 s for each of these. The source is the 1055 merge lane, not re-run here.

- `dcnToEsm.test.ts` (2): times out under load and passes alone.
- `ebnfDelta.test.ts` (up to 7): heavy inverse/forward round trips that exceed 15 s at load ~50.
- `cascade.test.ts`: times out under load only.
- `lowerBound.test.ts`: times out under load only.
- `requiredParts.test.ts`: corpus sweep that times out under load only.
- `ebnfDiagnostics.test.ts`: times out only under load.

## Questions

1. Point 1: which option, (a), (b) or (c)? Recommended: (a), a seeded Fisher-Yates shuffle in one shared generator, with both files re-pinned in a codegen lane.
2. Should the `simulation.md:205` B error get a lane of its own (the maintenance inbox), or wait for the simulation front?
