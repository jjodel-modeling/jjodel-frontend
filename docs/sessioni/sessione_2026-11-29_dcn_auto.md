# Session 2026-11-29: DCN fronts in `/lane auto` (viewpoint switch, scenario replay, inv rows without `self.`)

Chat C-2026-11-27-2037, session https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf, front `dcn`. `/lane auto` from
08:45 to 12:00 (Rome) on Alfonso's «procedi in /lane auto» and «ok alle raccomandazioni». Follows
`docs/sessioni/sessione_2026-11-29_dcn_crossing.md` (`dbadaa4e6`).

## State at the end

- Trunk `alfonso-frontend-jjtl`, nothing pushed by the chat. Landed this morning, in order:
  - `vp-switch`: stale children at a viewpoint switch, critical zone `useJjomSync.ts` (go-ahead 2026-11-28 23:07).
    Merge `f955ecbb4`, closure `bc51bf715`.
  - `dcn-replay`: scenario replay reads the press's own candidates (fix A). Merge `91fc983e6`, closure `314698afa`.
  - `inv-self`: `omitSelf` on an IR row value piece; the `inv:` rows of the «DCN class diagram» show the invariant
    without `self.`, the model keeps it (critical zone `viewpoint/ir/`, go-ahead 2026-11-29 08:54). Branch took the
    trunk first (`3ed2061af`, closure `53e6cd3a1`, RC-14 on `dcn-crossing-probe.ts`), merge `b4918115c`, closure `c22099bf2`.
- Measured on the merged trees: drone fixture 40/0 and probe 15/0; crossing fixture 34/0 and probe 32/32 with nothing
  known-failing (ψ2 hit at step 27 on run and on replay); vitest 16971 passed with the 3 known import reds; hook tests
  990; build 0.
- Worktrees `~/jjodel-w-vpswitch`, `~/jjodel-w-replay`, `~/jjodel-w-invself` can be retired; branches kept.
- The demo exports in `~/jjodel-demo-exports/dcn/` were rewritten by the inv-self fixtures (previous copies in
  `/tmp/P-2026-11-29-0850-exports/`).

## Decisions

- Alfonso 08:43: vp-switch crops approved (fix and nofix first frames).
- Alfonso 08:5x «Ok A»: inv rows without `self.` through an IR flag (option A of
  `discovery_2026-11-29_dcn_inv_without_self.md`), critical-zone go-ahead.
- Alfonso 09:17 «La prima»: the replay fix (A) launched from the dcn front, with a memo to the simulation front
  (`docs/ratifiche/claude_2026-11-29_memo_scenario_replay_candidates.md`); option B (a `candidates` method on the
  exported `SimNucleus`) stays open for them with `explain` and `enabledElements`.
- Adopted unattended (RC-21), 09:48: fix 1 for `omitSelf`. `IRNodeContent.tsx` skips `renderRowValue` when the value
  piece carries the flag; `ObjectNode.tsx` untouched. Cost measured: these rows lose the inner `mm-object__scalar`
  span, weight 500 becomes 400, colour slate-900 becomes slate-800, and the tooltip with the full stored text.
- Chat RC-23 at 10:35 on `5-mode-viewpoint.png` and `1b-aspect-viewpoint.png`: no `self.`, no clipping.

## Lanes and commits

| Lane | Prompt-ID | Commits | Result |
|---|---|---|---|
| Replay discovery | P-2026-11-29-0855 | `5ea3a50bc`, flip `d3a25dc60` (committed by the chat) | cause: generic candidates miss a static op with pre `false` |
| Replay fix A | P-2026-11-29-0920 | `f3a8f3ce1` memo, `b5a71b0d7` fix, `380f2f593` probe, `d59cc22ad` log, `1bd277c4a` close | DCN test fails with line 86 restored; Petri case added |
| Inv without `self.` | P-2026-11-29-0850 | `a18a45683` discovery, `643db9f9a` LIR, `8bec617ea` code, `85ac1ae4d` log, `892f11410` flip | one context-ceiling handoff, decision written into `handoff.md` |
| Merge vp-switch | P-2026-11-29-0933 | `f955ecbb4`, `bc51bf715` | first attempt (0854) stopped when another chat's merge landed |
| Merge dcn-replay | P-2026-11-29-1019 | `91fc983e6`, `314698afa` | green |
| inv-self takes trunk | P-2026-11-29-1048 | `3ed2061af`, `53e6cd3a1` | probes rerun on the merged tree before the GO |
| Merge inv-self | P-2026-11-29-1136 | `b4918115c`, `c22099bf2` | green, no conflicts |

## Tickets

1. Petri replay of a `quiescence` step recorded in Deadlock diverges («the run is Deadlock»); comes from the replay
   rules of R-SIM-139 (simulation front, low).
2. `inv:` rows lose the tooltip with the full stored text (dcn, low).
3. `/status-flip` via `resume --text` on P-2026-11-29-0855 changed the Status line but did not commit it (harness, low).
4. P-2026-11-29-0920 ran the crossing probe without `DCN_CROPS` and overwrote the crops of P-2026-11-28-2025
   (regenerated identically); it also started a fixture above load 40 (harness note).
5. Still open from before: self-association end labels (`UnifiedEdge.tsx:729-743`), empty box under `x1` in the
   crossing object diagram, drone fixture 39 vs 40 checks without `GV_SAVE`, UML R-O1 flaky.

## Next (for Alfonso)

1. Look on 3001 (hard refresh): «DCN class diagram» of the drone and the crossing, `inv:` rows without `self.`;
   double-click an `inv:` row and check that the editor shows the stored text with `self.`.
2. Push when satisfied.
3. Open, only on Alfonso's word: the DCN to nuXmv exporter (`dcnToSmv.ts`).

## Lessons

- `lane-run merge --trunk-into <branch>` must be run from the branch's worktree.
- `resume --fresh` takes no text: write the decision into `handoff.md` before `lane-run handoff`.
- After a take-trunk merge, ask the lane to rerun the visual probes on the merged tree before the GO; the merge lane's
  gates do not include them.

## Addendum 2026-11-30: bare slot names in DCN expressions (R-DCN-54)

- Alfonso 2026-11-29 13:56-18:07: `inv:` rows drop `self.` only in the view; he asked that the text itself may omit it. Discovery P-2026-11-29-1400 (`c502ef60c`) measured that today a bare slot name in a DCN guard or invariant silently reads the Property element of the same name (`false`, no warning), and that `with self do` breaks the guard compiler, the classification space, `wp` and the JjTL translate. Alfonso 18:07 «ok»: shape P and the nine recommendations, recorded as R-DCN-54.
- Lane P-2026-11-29-1810 (three sessions, two context ceilings, then killed by a Mac DNS failure after the gates; the chat committed the log `ee7400791` and the Status flip `a3ca8f3b5`): row `3b3c41afe`, memo to C-2026-11-28-1305 `c649b1243`, walker `qualifyBareNames` in `jjel/transform/qualify.ts` `d121bd6bf`, parser option `bareTarget` and the DCN funnels with the shared scope helper `dcnBareNames.ts` `e6d03e5bd`, probes `99150a05b`. A bare name resolves on the owning static class's feature closure; bound names and roots win (OCL order); an unresolved name is a W1 problem and a run defect. C1/C2/C5/C6 now equal the `self.` form. Drone 40/0 and 16/0, crossing 34/0 and 33/33.
- Merge P-2026-11-30-1206: `722113ef6`, closure `51458dafb`; vitest 17050 passed, 0 failed, hook tests 990.
- Worktrees `~/jjodel-w-vpswitch`, `-replay`, `-invself`, `-barenames` removed on Alfonso's «decidi tu» (2026-11-30 13:15); branches kept.
- Open: SPEC §6.1 of JjEL describes a resolution order the evaluator does not apply (lexical scopes, innermost first); docs-only lane, not launched. The JjTL call of `qualifyBareNames` before `translate` belongs to C-2026-11-28-1305 (memo). Tickets as above.

## Addendum 2026-11-30: the row editor opens without `self.` (option A)

- Alfonso 2026-11-30 13:24, on a screenshot of the DCN class diagram where editing an `inv:` row showed `self.`: «procedi con A ... vai a chiudere in /lane auto», with the critical-zone go-ahead for `viewpoint/ir/`.
- Lane P-2026-11-30-1350 (three sessions, two context ceilings; the chat committed the Status flip `c2e3e1055`): LIR `5ec816f4f`; `omitSelfKeepsMeaning` in `viewpoint/ir/omitSelf.ts` `a7685313a` (the stripped text is offered only when it parses and gives the same tree after `qualifyBareNames`; 16/16 tests, 8/10 mutants killed, the other two equivalent); the editor opens on the stripped text and a commit of the untouched seed writes the stored text back `8decb9ba9`; φ rows of both fixtures with `omitSelf`, probes K-12b/K-13b `939d140b7`; log `f89e1075b`. Drone 40/0 and 17/0, crossing 34/0 and 34/34; RC-23 by the chat on the crops.
- Merge P-2026-11-30-1725: `e20f87169`, closure `6877903db`; vitest 17143 in 661 files, hook tests 990/990 at low load (earlier reds were timeouts at load 56-550 from other chats' lanes). Worktree `~/jjodel-w-invedit` removed; branch kept.
- Next: push; look on 3001 (hard refresh): double-click an `inv:` or φ row, the editor shows the text without `self.`.
- New ticket: the viewpoint chip checks (A-1 and older) read the chip's visible text, which lists every viewpoint name; they should read its `aria-label`.
