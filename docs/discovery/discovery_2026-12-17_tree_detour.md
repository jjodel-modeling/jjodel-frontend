# Discovery 2026-12-17 — then/else still cross on gcd2: the tree detour column ignores edges (item 5)

- Prompt-ID: P-2026-12-17-0820 (Phase 1, read-only), prompt `docs/prompts/claude_2026-12-17_0820_prompt_tree_detour_crossing.md`
- Sessions: 90db0992-e1dc-4db3-9297-d56ee8d57bcb (causes, probe rebuilt, prototypes on gcd2; context ceiling),
  15534df9-c89d-444f-a603-5c446cdc87b7 (continuation: baseline and prototypes on every scene, offline grid, report)
- Tree: `~/jjodel-w-treedetour`, branch `tree-detour`, HEAD a445e5045; executor model Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Measures were taken on HEAD a445e5045 (tags `base`,
  `base2`, `base3`) and on HEAD plus the uncommitted prototype diff (tags `P1a`..`P1c` with flag P1, `P12a`..`P12c` with
  flags P1, P2, P2N), saved as `~/.jjodel-lanes/P-2026-12-17-0820/proto.diff`, reverted before this commit (`git status`
  clean at report time). Raw outputs (`<tag>_probe.json`, `<tag>_<scene>_<state>.json/.png`, `probe-_tmp_tree_detour.log`)
  are in the same directory.

## 1. Hypotheses under test

| # | Hypothesis (from the prompt and item 5 of discovery_2026-12-15_stacked_edges.md) | Verdict |
|---|---|---|
| H1 | then/else cross because the tree detour column (`edgeUtils.ts` ~1538) ignores the other edges | **partly**: it makes one of the two crossings (F1); the other comes from the turn levels of then and else, which the tree detour does not set (F2) |
| H2 | Choosing the detour column with the other edges as occupants, or its side by crossing count, brings then/else crossings to 0 | **falsified alone** (P1, F3: te stays 2, the crossings move); **holds** with a level swap for pairs that cross twice (P1+P2+P2N, F5: te 0 cold and warm) |
| H3 | The tree detour is the root of the If dogleg (item 2), so fixing it removes the dogleg | **partly**: it decides the dogleg's side, not its existence: Break sits over If's branch slot, so every column needs a jog (F1, F6) |
| H4 | The fix raises no routing count on any scene | **partly**: x, xT, col, near, graze not higher anywhere under P1 or P1+P2+P2N; P1 alone raises labTree on tiny2ebnf stored (3 of 3 runs); P1+P2+P2N raises no count but moves a slot order there (F4) |

## 2. Goal

Name the code lines that make `then` and `else` of If cross on Alfonso's project after Auto layout, prototype the fix the
prompt names (detour column aware of edges, or side by crossing count), measure it on gcd2 and the audit scenes against
a trunk baseline (three runs on tiny2ebnf and fsm).

## 3. Files read (windows, HEAD a445e5045)

- `frontend/src/components/editor-v2/utils/edgeUtils.ts` lines 1364-1380, 1453-1495, 1531-1610, 1725-1745 (blob ba710c341810451e31915771f2e6063778751a29)
- `frontend/src/components/editor-v2/hooks/useTreeLayout.ts` lines 139-215 (blob 98d8e537baae076e35a29c799159d1a6e1958692)
- `frontend/src/components/editor-v2/utils/routeSlotSwaps.ts` lines 20-60, 70-80, 128-270 (blob 771b034f74373f024fca7f62f1c85f17c7cbf890)
- `frontend/src/components/editor-v2/utils/edgeLanes.ts` lines 594-658 (blob e1b167de61c4f4d6805f6db1142ab56082e4a2b1)
- `frontend/src/components/editor-v2/utils/__tests__/overlapAudit.ts` lines 1-80 (blob 8a6fe98286a0b31168f9629a47bac960c6db0e76)
- `docs/discovery/discovery_2026-12-15_stacked_edges.md` (item 5, lines 103-107), `docs/log-inbox/stacked-edges.md` (S1 entry),
  `docs/discovery/discovery_2026-12-17_edge_labels.md` (probe and scenes), `docs/decisions.md` R-VP-61 (line 5356)

## 4. Method

- Page probe `frontend/scripts/probe/_tmp_tree_detour.ts` (gitignored, kept untracked): the probe of P-2026-12-15-1032
  went with its worktree, so it was rebuilt on the same measures (definitions in its `measure` doc comment; label owner
  from the React fiber). Per scene, a fresh context: import, open the metamodel, `stored`, toolbar Auto layout -> `cold`,
  again -> `warm`, drag a node -> `drag` (frame p50). Run through `lane-run probe` on port 3127, load < 20, foreground.
  Prototype flags through `TD_FLAGS` -> `window.__TD_<flag>`.
- Positive control: tag `smoke` and tag `base` (trunk) reproduce S1's gcd2 numbers and geometry exactly (x 4/5/5, xT
  9/12/12, `else` 542,516 542,499 593.5,499 593.5,335 472,335 472,294).
- `te` = crossings between `then` and `else` of If (edges `_USER_70` and `_USER_69`).
- Offline replay of a page snapshot through `laneShiftsWithSlotSwaps` (temporary test, deleted): 0 of 16 paths differ
  from the page on gcd2 warm (fidelity control); it was used to check P2's decisions.
- Offline grid: the S1 grid test (`_tmp_stackedReplay`) on `treeCorridorScenes` with `overlapAudit.treePaths` passing the
  ports (temporary, reverted). The grid's `render` runs `computeLaneShifts`, not the slot swaps, so it measures P1 only.

## 5. Findings

### F1 — the detour column is the nearest clear one, edges unseen (read, measured on base)

`edgeUtils.ts:1589-1591`:

```ts
    const col = right === undefined ? left!
        : left === undefined ? right
        : Math.abs(left - cx) < Math.abs(right - cx) ? left : right;
```

gcd2 warm geometry (trunk): If 472-612 x 520-554, slots on its top: tree branch 507, `else` 542, `then` 577. Break
408-548 x 416-450 sits over the branch slot, so `treeDetourColumn` finds a blocker and two columns: right 556 (Break 548
+ 8) and left 400; 556 is nearer, so the branch runs 507,516 507,483 556,483 556,353. The jog 507 -> 556 at y 483 lies
across `else`'s port (542). `else`'s avoidance column (557) lands on the riser 556; S1's tree ladder pushes it to 593.5,
past `then`'s port, and `else`'s jog 542 -> 593.5 at y 499 crosses `then`'s terminal at (577,499): crossing #1.

### F2 — the second crossing is the turn levels, not the tree (measured on base, read)

`then` turns at y 390.3 (the Manhattan midpoint), `else` at 335 (its avoidance lane next to Stmt at 318, moved to 335 by
the tree ladder off the bar and Block.stmts). Slot order is `else` < `then` on both ends (If top 542 < 577; Stmt bottom 472
< 500) and both go left, so zero crossings needs `then`'s horizontal above `else`'s; trunk has it below: crossing #2 at
(500,335). The slot swaps cannot see it: they only take crossings within two segments of an end,
`routeSlotSwaps.ts:23` `const SEGS = 2;` and `routeSlotSwaps.ts:78`
`if (fromEnd(si, pa.length, x.role) <= SEGS && fromEnd(sj, pb.length, y.role) <= SEGS) hit = true;`; `else`'s riser
crossing is its third segment. A target slot swap leaves 1 crossing at best (worked out by hand: inferred, not measured).

### F3 — P1: the detour side by ports crossed (measured, P1a..P1c)

P1: `TreeBranch.ports` (the xs of the other edge ends on the child's branch side, from `useTreeLayout` and
`treeConnectorPolylines`); when both columns exist, `treeDetourColumn` takes the side whose jog crosses fewer ports
(tie: nearest, as trunk). gcd2: the jog goes 507 -> 400, `else` keeps its column 557 (no ladder push), xT 12 -> 11 cold
and warm, 9 -> 8 stored. te stays 2: the crossings move to (557,390.3) and (500,335). graze16 +1 on stored, cold, warm.

### F4 — P1 changes a slot order on tiny2ebnf stored (measured, P1a..P1c)

tiny2ebnf stored, BinaryExpr top (y 1006): trunk 100@768, 101@803, tree branch@838, both edges straight up to Expr;
under P1 tree@768, 100@803, 101@838, and both edges get a dogleg (803,1006 803,890 768,890 768,808 and 838,1006 838,886
803,886 803,808). The branch itself draws no detour in either. labTree 0 -> 1 in 3 of 3 runs; x, xT, col, near unchanged.
Under P1+P2+P2N the order moves too, to 100@768, tree@803, 101@838: one dogleg on 101, counts identical to trunk (3 of 3
runs). Every variant gives the same order in all its runs. Mechanism not traced: the slot order on that side follows
something the detour choice (and P2's offsets) change in an earlier pass; the consumer was not found in this phase.

### F5 — P2: level swap for a pair that crosses twice (measured, P12a..P12c)

P2 (`routeSlotSwaps.ts`, after the slot swaps): a pair crossing each other exactly twice, one crossing on each pair's
parallel horizontal, swaps the two horizontals' levels through lane offsets; kept only if the pair's crossings become 0,
scene x + col drops, col and near not higher, no new body hit. Strict: same source and target node. Alone it cannot act on
trunk geometry (both crossings sit on `else`'s horizontals, F1). With trees counted in `near`, the gcd2 swap is rejected
(`else`'s last vertical 472 runs 6 px from Break's branch 478); P2N counts `near` edge-edge only. P1+P2+P2N on gcd2:
`then` 577,516 577,335 500,335 500,294; `else` 542,516 542,492 557,492 557,390.3 472,390.3 472,294; te 0 cold and warm.

On every other scene and state P1+P2+P2N measures as trunk, except the counts in section 6 (P2 found no other pair).

### F6 — the If dogleg stays (measured)

In every variant the If branch keeps a jog (trunk 507 -> 556, P1 507 -> 400), because Break covers x 507 between If and
the bar: `treeDetourColumn` returns no detour only when `if (blockerBottom + M >= cy) return undefined;`
(edgeUtils.ts:1574), and the jog is drawn at `const jogY = (cy + blockerBottom) / 2;` (edgeUtils.ts:1575). Removing it needs a different branch slot on If (portDistribution,
critical zone, not in scope) or a different layout; only its side is in this lane's reach.

### F7 — trunk variance (measured)

tiny2ebnf cold/warm nearTT 2/1/2 over three trunk runs, everything else identical; fsm identical over three trunk runs.
Under P1 and under P1+P2+P2N, fsm cold/warm nearTT is 1 in one run of three: fsm has no inheritance tree (xT 0 in every
run), so P1 has no branch to act on; read as run variance, which the prompt reports for fsm on trunk (inferred: P2 on fsm
was not traced).

## 6. Measures

Probe counts; `a / b` = distinct values over the runs of a tag family; only the counts that differ from base are listed
(full lines in `probe-_tmp_tree_detour.log`).

Runs: base 1 run on every scene plus base2, base3 on tiny2ebnf and fsm; P1 = P1a (every scene) + P1b, P1c (tiny2ebnf,
fsm); P12 = P12a (every scene) + P12b, P12c (tiny2ebnf, fsm). P12b tiny2ebnf drag failed its snapshot (1-min load spiked
to 50 from another lane during that run), so P12 tiny2ebnf drag has 2 runs. Rows not listed are identical in all three.

| scene state | base | P1 | P1+P2+P2N |
|---|---|---|---|
| gcd2 stored | xT 9, graze16 4, te 1 | xT 8, graze16 5, te 1 | xT 8, graze16 5, te 1 |
| gcd2 cold | x 5, xT 12, nearTree 0, graze16 5, te 2 | x 5, xT 11, nearTree 0, graze16 6, te 2 | x 3, xT 12, nearTree 1, graze16 6, **te 0** |
| gcd2 warm | as cold | as cold | as cold (te 0) |
| tiny2ebnf stored | labTree 0 | labTree 1 (3/3) | labTree 0 |
| tiny2ebnf cold, warm | nearTT 2/1, nearTree 1, labTree 0 | nearTT 1, nearTree 0, labTree 1/0 | nearTT 1, nearTree 1, labTree 0 |
| tiny2ebnf drag | nearTT 2/1, nearTree 2, labTree 1 | nearTT 1, nearTree 1, labTree 2/1 | nearTT 1, nearTree 2, labTree 1 |
| fsm cold, warm | nearTT 0 | nearTT 0/1 | nearTT 0/1 |

col, near, graze, onTree, body, labLab, labNode, labEdge: identical to base on every scene and state in every run. Drag
frame p50: 16.6-16.7 ms on every scene in every variant (base 16.7). gcd2 cold and warm are identical within every
variant (both runs of Auto layout).

Offline grid (treeCorridorScenes, `render` without slot swaps):

29 scenes, flags none vs P1: every count identical (totals x 2392, xT 27, col 325, onTree 4, near 288, nearTree 8,
nearTT 82, body 3, graze 134, graze16 62 in both), render 233 vs 246 ms total. Positive control: a counter in the P1 branch
of `treeDetourColumn` read 0 calls with ports and two columns, so the grid never exercises P1; the identity says nothing
about it. P2 is not in the grid's path (no slot swaps there).

## 7. Dependencies and risks

- P1 reads handle bounds of the other edges in `useTreeLayout` and adds `allEdges` to its memo deps: a tree recomputes on
  any edge change of the canvas. Drag p50 unchanged (16.7 ms on every scene), but the dependency is wider.
- F4: P1 moves a slot order on tiny2ebnf stored (2 new doglegs, labTree +1); with P2 the order still moves (1 dogleg),
  counts equal. A Phase 2 with P1 must find the consumer of the detour choice in the slot order, or accept that move.
- The offline grid does not cover P1 (0 activations): Phase 2 tests must build a scene where a branch has ports and two
  columns (gcd2's If branch), or the red-on-trunk test cannot be written offline.
- P2 is a new pass after the slot swaps; it rebuilds the lane edges once more (cost measured within drag p50) and only
  swaps horizontals of same-ends pairs. P2N narrows `near` to edge-edge for that decision only.
- The probe is rebuilt: its label counts are not comparable one to one with P-2026-12-15-1032's.
- portDistribution.ts and useJjomSync.ts are not needed by any variant.

## 8. Questions

1. GO slice: P1 alone, P1+P2 (with P2N), or none? Recommended: P1+P2+P2N, the only variant with te 0 and no count higher.
2. F4 (a slot order moves on tiny2ebnf stored, one new dogleg, counts equal): trace the consumer in Phase 2 first, or accept? Recommended: trace it first; stop if it lies in portDistribution.
3. P2N: count `near` edge-edge only for the level swap (gcd2 nearTree 0 -> 1, graze16 +1)? Recommended: yes, both are under the 16 px band and outside the acceptance counts.
4. P2 scope: strict (same source and target) or any pair? Recommended: strict; the general form was not measured.
5. "The If dogleg goes": it stays (F6), only its side changes; is the side change enough for this lane? Recommended: yes; the dogleg itself needs a slot move in portDistribution, a separate prompt.
6. Stored state: P1+P2 leaves te 1 on gcd2 stored (saved sides); acceptance names only Auto layout. Keep it out? Recommended: yes.

```findings
{"id": "P-2026-12-17-0820#F1", "hypothesis": "the tree detour column is the nearest clear column, chosen without the other edges, and on gcd2 it pushes else past then's port (crossing 1)", "outcome": "holds", "kind": "measured", "rests_on": [{"path": "frontend/src/components/editor-v2/utils/edgeUtils.ts", "blob": "ba710c341810451e31915771f2e6063778751a29", "lines": "1589-1591"}], "depends_on": [{"path": "frontend/src/components/editor-v2/utils/edgeUtils.ts", "blob": "ba710c341810451e31915771f2e6063778751a29"}, {"path": "frontend/src/components/editor-v2/utils/edgeLanes.ts", "blob": "e1b167de61c4f4d6805f6db1142ab56082e4a2b1"}], "quote": ": Math.abs(left - cx) < Math.abs(right - cx) ? left : right;"}
{"id": "P-2026-12-17-0820#F2", "hypothesis": "the second then/else crossing comes from the turn levels, out of the slot swaps' reach (two segments from an end)", "outcome": "holds", "kind": "measured", "rests_on": [{"path": "frontend/src/components/editor-v2/utils/routeSlotSwaps.ts", "blob": "771b034f74373f024fca7f62f1c85f17c7cbf890", "lines": "23"}, {"path": "frontend/src/components/editor-v2/utils/routeSlotSwaps.ts", "blob": "771b034f74373f024fca7f62f1c85f17c7cbf890", "lines": "78"}], "depends_on": [{"path": "frontend/src/components/editor-v2/utils/routeSlotSwaps.ts", "blob": "771b034f74373f024fca7f62f1c85f17c7cbf890"}, {"path": "frontend/src/components/editor-v2/utils/edgeLanes.ts", "blob": "e1b167de61c4f4d6805f6db1142ab56082e4a2b1"}], "quote": "const SEGS = 2;"}
{"id": "P-2026-12-17-0820#F3", "hypothesis": "choosing the detour side by ports crossed (P1) removes the then/else crossings on gcd2", "outcome": "falsified", "kind": "measured", "rests_on": [{"path": "frontend/src/components/editor-v2/utils/edgeUtils.ts", "blob": "ba710c341810451e31915771f2e6063778751a29", "lines": "1589-1591"}], "depends_on": [{"path": "frontend/src/components/editor-v2/utils/edgeUtils.ts", "blob": "ba710c341810451e31915771f2e6063778751a29"}, {"path": "frontend/src/components/editor-v2/hooks/useTreeLayout.ts", "blob": "98d8e537baae076e35a29c799159d1a6e1958692"}, {"path": "frontend/src/components/editor-v2/utils/edgeLanes.ts", "blob": "e1b167de61c4f4d6805f6db1142ab56082e4a2b1"}], "quote": ": Math.abs(left - cx) < Math.abs(right - cx) ? left : right;"}
{"id": "P-2026-12-17-0820#F4", "hypothesis": "P1 leaves every scene's slot order unchanged", "outcome": "falsified", "kind": "measured", "rests_on": [{"path": "frontend/src/components/editor-v2/hooks/useTreeLayout.ts", "blob": "98d8e537baae076e35a29c799159d1a6e1958692", "lines": "139-215"}], "depends_on": [{"path": "frontend/src/components/editor-v2/hooks/useTreeLayout.ts", "blob": "98d8e537baae076e35a29c799159d1a6e1958692"}, {"path": "frontend/src/components/editor-v2/utils/edgeUtils.ts", "blob": "ba710c341810451e31915771f2e6063778751a29"}], "quote": "tiny2ebnf stored BinaryExpr top: trunk 100@768 101@803 tree@838, P1 tree@768 100@803 101@838"}
{"id": "P-2026-12-17-0820#F5", "hypothesis": "P1 plus a level swap for same-ends pairs crossing twice (P2, near edge-edge only) brings gcd2 then/else to 0 after Auto layout with no routing count higher", "outcome": "holds", "kind": "measured", "rests_on": [{"path": "frontend/src/components/editor-v2/utils/routeSlotSwaps.ts", "blob": "771b034f74373f024fca7f62f1c85f17c7cbf890", "lines": "20-60"}], "depends_on": [{"path": "frontend/src/components/editor-v2/utils/routeSlotSwaps.ts", "blob": "771b034f74373f024fca7f62f1c85f17c7cbf890"}, {"path": "frontend/src/components/editor-v2/utils/edgeUtils.ts", "blob": "ba710c341810451e31915771f2e6063778751a29"}, {"path": "frontend/src/components/editor-v2/utils/edgeLanes.ts", "blob": "e1b167de61c4f4d6805f6db1142ab56082e4a2b1"}, {"path": "frontend/src/components/editor-v2/hooks/useTreeLayout.ts", "blob": "98d8e537baae076e35a29c799159d1a6e1958692"}], "quote": "gcd2 cold and warm: te 2 -> 0, x 5 -> 3"}
{"id": "P-2026-12-17-0820#F6", "hypothesis": "fixing the detour column removes the If dogleg", "outcome": "falsified", "kind": "read", "rests_on": [{"path": "frontend/src/components/editor-v2/utils/edgeUtils.ts", "blob": "ba710c341810451e31915771f2e6063778751a29", "lines": "1574-1575"}], "depends_on": [{"path": "frontend/src/components/editor-v2/utils/edgeUtils.ts", "blob": "ba710c341810451e31915771f2e6063778751a29"}], "quote": "if (blockerBottom + M >= cy) return undefined;"}
```
