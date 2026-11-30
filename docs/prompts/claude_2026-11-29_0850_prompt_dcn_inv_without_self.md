# Prompt: the «DCN class diagram» shows invariants without `self.`

Prompt-ID: P-2026-11-29-0850
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-29 08:43: «ok alle raccomandazioni»; the proposal of 2026-11-28 20:34)
Front: dcn
Lane: full (two phases; Phase 2 outside the critical zone unless the discovery says otherwise)
Status: eseguito 2026-11-29 · lane full · 8bec617ea · verifica visiva della chat passata 2026-11-29 (RC-23 10:35 on crops 5-mode-viewpoint and 1b-aspect-viewpoint: inv rows without self., no clipping, weight 400 vs 500 barely visible; drone 40/0 15/0, crossing 34/0 31/32, C-27 replay fixed on dcn-replay)

Worktree: `/Users/alfonso/jjodel-w-invself`, branch `inv-self`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-invself` on `inv-self`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-0850 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground. No push.

## COSA

In the viewpoint «DCN class diagram» (both fixtures: `frontend/scripts/probe/dcn-drone-fixture.ts` and `frontend/scripts/probe/dcn-crossing-fixture.ts`), the `inv:` row of a dynamic class shows the invariant without the `self.` prefix: `self.battery == 0` is shown as `battery == 0`, `self.opposite.color == 'R'` as `opposite.color == 'R'`. The model keeps `self.`; simulator, W1..W6 and exports read the stored text unchanged. Preconditions, operation and monitor bodies, and coherence-constraint rows keep `self.` as they are.

Rule: remove `self.` where it is followed by an identifier character, outside string literals. Nothing else changes in the text.

**Phase 1 (read-only, short).** Find how the `inv:` row is built (the `DynamicClass` view in the fixtures, the IR row template and its sources). Answer: can the row show a transformed text with what the IR already offers (an expression in the template, a JjEL string function, a derived source), with no change under `frontend/src/`? Save the report as `docs/discovery/discovery_2026-11-29_dcn_inv_without_self.md` (goal, files read, findings, the option you will use, risks) and commit it. If the only way needs a change under `frontend/src/components/editor-v2/viewpoint/ir/` (critical zone, CLAUDE.md §3.1) or any other file under `frontend/src/`, stop there with `Outcome: hard-stop` and the options, with a single `Recommended:`.

**Phase 2 (only when no `frontend/src/` change is needed).** Apply it in both fixtures, re-run them to rewrite the exports in `~/jjodel-demo-exports/dcn/` (drone 40/0, crossing 34/0), and extend the acceptance probes: `dcn-class-viewpoint-probe.ts` and `dcn-crossing-probe.ts` each get one check that no `inv:` row contains `self.` and that one known row reads exactly as expected (drone `Empty`: `inv: battery == 0`; crossing `Red`: `inv: color == 'R'`). Then the other checks of both probes must still pass (14/0 plus the new one; 30/31 plus the new one, the known replay failure unchanged). Crops under `~/.jjodel-lanes/P-2026-11-29-0850/crops/`: the drone «Mode» viewpoint box and the crossing «Aspect» box.

Dev servers of your own on free 30xx ports other than 3000, 3001, 3003, 3005, one at a time; `uptime` before browser runs, wait above 40. If you approach the context ceiling, write the handoff (sections exactly `## Task`, `## Scope`, `## Decisions taken`, `## Evidence`, `## Current diff`, `## Remaining checks`) and stop before it.

## Gates

typecheck:scripts, check:docs, check:agents, check:scripts, check:addonly (no `frontend/src/` change, so no full vitest or build).

## Hard stop

Commits, each with its own `git add <files>`: the discovery report; the fixture and probe changes; the log entry in `docs/log-inbox/dcn.md`. Stop with `Outcome: hard-stop`, the probe tables and the crop paths. Wait for the GO.

## RIFERIMENTI

`docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md` (R-DCN-38..44); `docs/spec/claude_spec_2026-11-28_dcn_traffic_light_example.md` §7; R-GV-19..R-GV-23; CLAUDE.md §3.1.
