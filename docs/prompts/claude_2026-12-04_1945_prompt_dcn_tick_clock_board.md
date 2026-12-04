# Board: a Clock can press dcn-tick on a DCN run, with the empty-tick rule (R-DCN-69, R-SIM-151)

Prompt-ID: P-2026-12-04-1945
Chat: C-2026-11-30-2155
Front: simulator
Lane: full (board editor, board context, clock test; no critical zone)
Status: eseguito 2026-12-04 · lane dcn-tick-clock · 5475aa206 · Clock and Button press dcn-tick on a DCN run, empty ticks idle; gates green except the 3 reds also on the tip; closed by chat C-2026-12-01-2232 on Alfonso's 23:51 request, visual check owed after the merge
Request: Alfonso, chat C-2026-11-30-2155, 2026-12-04 19:42: on 3001 a DCN model's Clock shows «Fires event: None in this model», «Not bound», nuXmv «–»; plan the lane that offers dcn-tick in «Fires event» when the run uses the DCN nucleus, with the empty-tick rule of R-DCN-69 and the tick kept as an environment input in the export; 19:45 «decidi tu su tutto»: the chat chose the guard-aware test for the DCN nucleus only (R-SIM-136 unchanged elsewhere), this chat runs the lane, and the unmerged branch `dcn-clock-monitors` is reused
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-dcntickclock`, branch `dcn-tick-clock`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-04-1945 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. Grep and read the parts you need. If
the session nears its context ceiling, write the handoff with the six headings. Stop every server and background task
you start before your final message. No push, no merge.

## WHAT

R-DCN-69 and R-SIM-151 (ratified 2026-12-04 15:39) say that `dcn-tick` is an ordinary board event a Clock can press.
Nothing implements it. The discovery `docs/discovery/discovery_2026-12-04_dcn_empty_tick.md` (§Q3) found why:

- the board editor's «Fires event» lists the M1 event instances only (`SimBoardEditor.tsx` around `:410`, the
  `choiceSelect` of the Clock), and the board context comes from `boardContextOf` (`simBoard.ts:158`), which returns
  `null` when the simulation roles make no Petri-style STC (`netStcFromRoles`), so a DCN model gets the empty
  context; `dcn-tick` is synthesized by the DCN compiler (`dcnCompile.ts:51`, `DCN_TICK_EVENT`) and never appears;
- `clockEnables` (`simBoardClock.ts:90`) asks only whether some transition accepts the event, not its guards (R-SIM-136
  took the structural test on purpose). On a DCN run it was true in all 2038 empty-tick states of the discovery, so a
  bound Clock would press every empty tick as a discard step, against R-DCN-69;
- the board's Button has the same gap (`SimulationPanel.tsx` around `:1462`), while the panel's manual Tick already
  follows the rule through `dcnInputOff` (`simBridge.ts:923`, used at `SimulationPanel.tsx:584`).

## Prior work to reuse

An unmerged branch, `dcn-clock-monitors` (P-2026-11-27-1905, worktree `~/jjodel-w-dcnclock`, do not touch that
worktree), already did most of this: commit `369249219` makes the DCN Tick a board input (`boardContextOf` falls back
to the run's alphabet through `dcnBoardEvents`, labelled «Tick»), makes a Clock tick on a DCN run idle when
`dcnInputOff` would grey the input, and adds a mutation bench (board context empty, run labelled by objectLabel, clock
structural test alone, clock never presses: all killed). It also adds a Monitors section to the M1 face (R-DCN-35)
and step contributions in `NetLabel`; those are out of this lane. R-DCN-34 and R-DCN-35 exist only on that branch;
R-DCN-69 and R-SIM-151 are the rules now. Read `git show 369249219` first; port by hand the board context, the clock
test, the Button test and their tests, adapted to the trunk (which has moved since 2026-11-27, including R-DCN-63's
step mode); do not merge or cherry-pick the branch; name in the log the hunks ported from `369249219`. If its fallback
offers `dcn-tick` only after Reset, keep that when offering it before Reset would need a compile of the DCN run in the
editor that the trunk cannot do cheaply, and say so in the report.

## Phase 1: verify (read-only, short)

Confirm the three findings above on the current trunk with file:line (lines move), and find: how the panel knows a run
uses the DCN nucleus (`nucleusOf`, the DCN branch of `simBridge.ts`); how a board binding stores its event (an id) and
how a stored id that is not an M1 element is shown (`(missing)`); how the nuXmv column of the Clock row is computed and
what it should read for `dcn-tick` (an environment input, as R-OL-1 and R-DCN-69 say: the Clock itself is never
exported). Save `docs/discovery/discovery_2026-12-04_dcn_tick_clock_board.md`. Stop with `Outcome: question` only if a
finding contradicts the plan below; otherwise go on.

## Phase 2: implement

1. **Board context for DCN.** When the model's simulation roles select the DCN nucleus, the board editor gets a context
   whose event list holds `dcn-tick` (label «dcn-tick», or the label the panel's Tick button uses: read it and reuse
   it), so «Fires event» offers it before any Reset. Do not change the Petri path of `boardContextOf`; add the DCN
   branch beside it (a DCN-specific function in `simBoard.ts` or in `model/simulation/dcn/`, your call, named in the
   report). The stored binding is the event id `dcn-tick`; a model that stops being DCN shows it as `(missing)` as any
   other stale id.
2. **Empty tick is not a step, for DCN.** A Clock bound to `dcn-tick` on a DCN run presses only when some tick
   contribution is enabled with its guards, the same test as the panel's manual Tick (`dcnInputOff` returns null).
   Otherwise the tick is counted `idle`, as R-SIM-136 does for a tick nobody listens to, and the clock goes on. Apply
   the same test to the board's Button bound to `dcn-tick`. For every other nucleus `clockEnables` stays structural,
   exactly as today (R-SIM-136 unchanged for Petri, ESM, microwave).
3. **nuXmv column.** For `dcn-tick` the row says it is an environment input (reuse the wording other inputs use), never
   «–»; nothing in the exporters changes.
4. **Tests.** Unit tests: the DCN board context lists `dcn-tick`; `clockEnables` (or the DCN-aware wrapper) is false in
   an empty-tick state of the drone and true where a monitor is enabled; with fake timers, a Clock on a DCN run counts
   idle ticks without advancing the step and steps when a monitor is enabled; a Petri/microwave clock test still passes
   unchanged (the R-SIM-136 numbers: step 0 after idle at Reset, step 9 for four presses and five ticks).
5. **Probe and crops.** A probe on the drone: open the board, add a Clock, choose `dcn-tick`, run with a short period;
   crops of the Clock row (Fires event, nuXmv column) and of the panel after a few ticks into
   `~/.jjodel-lanes/P-2026-12-04-1945/crops/`. The tips card covers the Simulation chip (ticket of P-2026-12-01-0700):
   dismiss it in the probe before the first click.

## Scope limits

Do not touch `model/objectLayer/`, the exporters, `useJjomSync.ts`, `portDistribution.ts`, `viewpoint/ir/`. Do not
change the semantics of `clockEnables` for non-DCN runs. No new dependency, no renamed identifier.

## Gates

`npm run typecheck`, the board and simulation tests, the full vitest (known reds named), `npm run build`, the drone
fixture (40/0) and the crossing fixture.

## Closure

Commits: discovery report alone; `feat(sim): a Clock can press dcn-tick on a DCN run, empty ticks idle (P-2026-12-04-1945)`
with the files by name; log entry per P16, front `simulator`, citing R-DCN-69, R-SIM-151 and the precision to R-SIM-136
(DCN only, guard-aware) for the chat to register after Alfonso's visual GO. Status flip after the chat's GO. Final
message: files and lines, test counts, crop paths.

## REFERENCES

- R-DCN-69, R-SIM-122, R-SIM-136, R-SIM-151, R-DCN-63 in `docs/decisions.md`
- `docs/discovery/discovery_2026-12-04_dcn_empty_tick.md` §Q2, §Q3
- `docs/ratifiche/claude_2026-12-04_memo_dcn_to_simulator_tick_clock_led.md`
