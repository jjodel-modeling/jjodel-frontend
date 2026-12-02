# Session 2026-12-01: dcn trace oracle (chat C-2026-12-01-0710)

Continues C-2026-11-28-1305 (dcn_to_esm). Goal: (f), the trace oracle that runs the DCN model and the generated ESM side
by side and compares them step by step. It replaces the probe's own conformance check and the one-Tick comparison, and
it is the core of the evaluation of the paper (SoSyM, or TOSEM with a corpus). Alfonso set /lane auto at 09:14 («decidi
tu») and came back at 22:12 («riprendi»).

## State at end of session

On the trunk: discovery, f0 (enum literals), f1 (oracle), f1b (event mapping), f3 (context equivalence and resumable full
mode), f2 (mutation bench with BFS on the survivors), the event operator rerun (merged 3f815904b). The full product run ended on 2026-12-02 at 01:06: exhausted, 0 divergences, certified (see Results).

## Decisions

- R-DCN-66: the DCN binding resolves an enum literal `E.L` to the literal's name. The fix sits in the core binding
  (`dcnHandles.ts`, `bindDcn`), not in the model. Without it the drone's sensor operations halted on `SensorStatus.Fault`.
- R-DCN-67: the oracle reads correspondences from the generated model's own fields (`Machine.object/viewpoint`,
  `State.classes`, `Variable.object/feature`, `Transition.dcnEntry`), not from the JjTL `TraceModel` (names only, not
  serializable). Objects are resolved by name with a uniqueness check; planner defects make it refuse to certify. At each
  configuration enabled sets must correspond one to one, then outcome, halt reason, classifications and variables are
  compared. Modes: walks, BFS with a reduction checked mechanically, resumable full product.
- R-DCN-68: the crossing waits for a dedicated discovery after f3; R-DCN-50 stays.

## Results on the drone

- Walks: 200 walks, 53,601 steps, 0 divergences.
- Reduced BFS (four sensor status slots dropped, reduction checked): 142,974 states, 1,572,664 edges, depth 136,
  exhausted, 0 divergences.
- Context equivalence (f3): 53 pairs, 0 differences, negative control 39; two resumed slices equal a direct run
  (104,294 states, same digests).
- Full product (unreduced, ended 2026-12-02 01:06): stop «exhausted», 2,287,584 states, 25,162,624 edges (647,984
  halting: 76,224 unclassified, 571,760 domain), 0 deadlocks, depth 140, 0 divergences, 7,971 s over 52 resumable slices;
  the oracle certifies the full product. Report archived in `~/.jjodel-lanes/agent-logs-archive/dcnf3/`.

Mutation bench (killed / equivalent / walk survivors):

| Operator | Mutants | Killed | Equivalent | Walk survivors |
|---|---|---|---|---|
| effect | 21 | 20 | 1 | 0 |
| guard | 149 | 37 | 110 | 2 |
| target | 55 | 40 | 10 | 5 |
| halting | 2 | 1 | 1 | 0 |
| classes | 21 | 15 | 4 | 2 |
| event | 209 | 209 | 0 | 0 |

All 9 walk survivors are killed by the reduced BFS at step 120 or 121 (about 141,467 states each). Total: 331 killed of
331 non-equivalent; the 126 equivalents are proven over the 142,974 reachable configurations. The rows other than event
come from runs before the event fix; the fix can only add kills, and they are all killed already.

## Bugs fixed

- Enum literals in DCN guards and effects were unbound: root cause `bindDcn` bound no enumerations; fix f0 (69fe724bc).
- The oracle did not compare events: found by f2 (event mutants all survived), fixed by f1b (`eventOf` mapping, divergence
  kind `event`).
- Slots that nothing writes and that have no ESM variable are treated as constants (ccc5ef5ad).

## Open items and tickets

- Unknown literal in guards names only the literal, not the enumeration (`guardEvaluator.ts`).
- Stale comment at `guardContext.ts:87`.
- `docs/claude-code-log.md` above the 40-entry limit: rotation owed.
- 382 pre-existing errors under the scripts tsconfig; no tsconfig for `scripts/probe/` (ticket from the previous session).
- Inherited containments in the target descriptor (warn in the executor); e3 probe (c) reads `~/jjodel-demo-exports`.
- Later: the crossing discovery (R-DCN-68), e5 preview, ATL Zoo kappa when `rater2_sheet.csv` returns.

## Prompts

| Prompt-ID | Slice | Outcome |
|---|---|---|
| P-2026-12-01-0710 | discovery | ✅ 6ff3fc945 |
| P-2026-12-01-0925 | f0 enum literals | ✅ e44aef05d |
| P-2026-12-01-0926 | f1 oracle | ✅ 682726dea |
| P-2026-12-01-1040 | f2 mutants | ⚠️ ran 3.5 h without committing, continued by 1450 and 2215 |
| P-2026-12-01-1041 | f3 full and context | ✅ 78c329e28 |
| P-2026-12-01-1450 | f2 close | ⚠️ died at 268 min with the BFS mode uncommitted |
| P-2026-12-01-1451 | f1b event mapping | ✅ 3fb11c8b5 |
| P-2026-12-01-1518 | merge f1b | ❌ blocked (missing Status flip), superseded by 1538 |
| P-2026-12-01-2215 | f2 closure | ✅ 0aa3df2ea, merged f808f36a2 (P-2026-12-01-2246) |
| P-2026-12-01-2318 | event operator rerun | ✅ 45c51c495, merged 3f815904b (P-2026-12-01-2348) |

## Harness lessons

- Discovery, f0, f1 and f3 hit the 200k context ceiling after 10 to 13 minutes; each went through handoff (the six exact
  headings) and `resume --fresh`.
- f2 ran about 7 probes in parallel (load 245) and left orphan probes; prompts now say one probe at a time, foreground.
- A lane's foreground loop longer than 600 s is moved to the background by the Bash tool (event rerun); it stayed
  sequential, but prompts should keep each command under 10 minutes.
- Merges are refused when a branch prompt lacks its Status flip.
- Vitest Chromium tests time out at setup when the load is above 40; they pass when rerun alone.
- The Mac bridge was lost from 17:01 to 22:12.

## Next steps

1. Crossing discovery (R-DCN-68).
2. Tickets above.
