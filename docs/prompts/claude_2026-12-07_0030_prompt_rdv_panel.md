# Run, Debug, Verify, lane L-B: the simulation panel for textual languages

Prompt-ID: P-2026-12-07-0030
Chat: C-2026-12-05-2352
Front: simulator
Lane: full (Phase 2, lane L-B of `docs/discovery/discovery_2026-12-06_run_debug_verify.md` §5; no new discovery)
Status: eseguito 2026-12-07 · lane rdv-panel · a89fa641d · verifica visiva passata 2026-12-07 (chat, RC-23)
Depends: P-2026-12-06-2350, P-2026-12-06-2336
Request: Alfonso, chat C-2026-12-05-2352, 2026-12-06 23:30 (kept locally in request.md)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-rdvpanel`, branch `rdv-panel`, cut from `alfonso-frontend-jjtl` at the commit that adds this prompt.
Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here.
Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-07-0030 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. One probe run per tool call. Commit as soon as the gates are green. Probe port 3017.
No push, no merge. Time limit 120 minutes. If the context ceiling approaches, write the handoff with exactly the six
plain headings (`## Task`, `## Scope`, `## Decisions taken`, `## Evidence`, `## Current diff`, `## Remaining checks`).

## WHAT

Lane L-B of the report §5, exactly its file list (accepted here in advance, Rule 19): `SimulationPanel.tsx`,
`simBridge.ts`, `nuxmvClient.ts` (new), `SimVerifyList.tsx` and `.scss` (new), `SimWatchesModal.tsx`,
`simulation-panel.scss`, `frontend/src/events/registry.ts` (one event, the Text tab's reach query), the new test
`simRunDebugVerify.test.ts`. The core of L-A is on the trunk: `opsemProps.ts`, `olVerify.ts`, `watchCodec.ts` kinds
`ltl`/`ctl`, the bridge `tools/nuxmv-bridge/bridge.mjs` (`npm run nuxmv:bridge`), R-SIM-155. The panel layout of
P-2026-12-06-2336 (`simPanelPlace`, panel over the palette at narrow widths) is on the trunk too: keep it.

Answers to the report §7 adopted as recommended (RC-21/RC-25, unattended): 5. Run with free variables under Ask asks
for the values first, then runs to the end ignoring breakpoints; 6. a Run | Debug | Verify switch in the panel header
and a closed chip reading «Run» when the model's profile is `opsem` (`modelOpsem`), Petri and DCN keep «Simulation»;
7. Verify re-checks automatically 1.5 s after an edit while the bridge answers `/health`; otherwise verdicts are shown as
out of date with a «Check» button and the Export/paste fallback.

Debug: breakpoints and invariants evaluate on the OL run (the `watchResults` OL branch); stepping stops at a breakpoint
or a violated invariant; the symbolic mode takes a reach query (from the Verify list or the new event), asks the bridge,
loads the witness as a scenario and replays it in the concrete debugger; «unreachable» is reported as such.
Verify: the list of `ltl`/`ctl`/invariant properties of the model with verdicts per property; a failing one opens its
counterexample in Debug.

## HOW

Tests first, red before the code (checked). The bridge is mocked in unit tests; one live probe on 3017 with
`npm run nuxmv:bridge` running: Tiny gcd2 (fixtures `frontend/src/model/opsem/__tests__/fixtures/tiny2/`), Run to
`a = b = 4`; Debug with a breakpoint on the `if`; Verify with `F (pc = done & a = b)` true, then on gcd2_free false with
the counterexample opened in Debug; a reach query `b = 0` unreachable on gcd2. Crops of each in the lane folder, plus
the header switch at 1280 and 2400 px. Gates: typecheck, build, vitest (expected reds: NAV2 mock, dcnToEsm timeout under
load; name any other), `check:codegen-lazy`, `check:addonly`. Log entry in `docs/log-inbox/simulation.md`, provisional
R-SIM row, Status flip in one closure commit after the chat's visual GO. `git add <file>` only. Hard stop before merge.

## REFERENCES

`docs/discovery/discovery_2026-12-06_run_debug_verify.md` §3-§7, R-SIM-137, R-SIM-152..155, memo
`docs/ratifiche/claude_2026-12-05_memo_textual_languages_olcore.md` §9.
