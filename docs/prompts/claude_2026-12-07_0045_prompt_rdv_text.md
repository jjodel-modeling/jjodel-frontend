# Run, Debug, Verify, lane L-C: breakpoints and reach queries in the Text tab, statement labels in Verify

Prompt-ID: P-2026-12-07-0045
Chat: C-2026-12-05-2352
Front: simulator
Lane: full (Phase 2, lane L-C of `docs/discovery/discovery_2026-12-06_run_debug_verify.md` §5, plus the label ticket of P-2026-12-07-0030)
Status: eseguito 2026-12-07 · lane rdv-text · 3deaac15c, bb20b62ff · verifica visiva passata 2026-12-07 (chat, RC-23)
Depends: P-2026-12-07-0030, P-2026-12-06-2335
Request: Alfonso, chat C-2026-12-05-2352, 2026-12-06 23:30 (kept locally in request.md)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-rdvtext`, branch `rdv-text`, cut from `alfonso-frontend-jjtl` at the commit that adds this prompt.
Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here.
Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-07-0045 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. One probe run per tool call. Commit as soon as the gates are green. Probe port 3018.
No push, no merge. Time limit 90 minutes. Read `TextualTab.tsx` by sections (grep first), never whole: it is large and
the previous lane on the panel hit the context ceiling three times. If the ceiling approaches, write the handoff with
exactly the six plain headings (`## Task`, `## Scope`, `## Decisions taken`, `## Evidence`, `## Current diff`,
`## Remaining checks`). Do not write the closure commit before the chat's visual GO.

## WHAT

1. Lane L-C of the report §5, its file list accepted here in advance (Rule 19): `TextualTab.tsx` (gutter breakpoints
   written to `runWatches` through `watchesPatch`; the «Can this be reached when…?» action on a statement line,
   dispatching `SIM_REACH_QUERY` from `frontend/src/events/registry.ts`; breakpoint glyphs), `TextualTab.scss`,
   `textDebug.ts` (new, pure: line to statement id through the carried spans, breakpoint list edits) and its test.
2. The ticket left by P-2026-12-07-0030 in `docs/log-inbox/simulation.md`: the Verify reach list and the «Unreachable»
   message show raw ids («If Pointer1796…», `at("Pointer…")`). Use the label of the «At» chip and the inspector
   (`olPositionLabel`, e.g. `while #1`, `if #1`) in the options and in the message, in `SimVerifyList.tsx` (and
   `simBridge.ts` only if the message is built there). Mark the ticket fixed.

The panel side (Run, Debug, Verify, the event handler, R-SIM-156) and the project-save guards (P-2026-12-06-2335) are
on the trunk; keep them.

## HOW

Tests first, red before the code (checked). Probe on 3018 with Tiny gcd2 (fixtures
`frontend/src/model/opsem/__tests__/fixtures/tiny2/`): a gutter breakpoint on the `if` line, Debug stops there with
the line lit; «Can this be reached when…?» on the same line with `b == 0` answers unreachable through the bridge
(`npm run nuxmv:bridge`); the Verify reach list showing `if #1`. Crops of each in the lane folder. Gates: typecheck,
build, vitest (expected reds: NAV2 mock, dcnToEsm timeout under load; name any other), `check:codegen-lazy`,
`check:addonly`. Then hard stop: log entry, provisional R-SIM row (no annotations in the header: only date,
provisional, unattended, evidence, verified, reversible) and Status flip go in one closure commit after the chat's GO.

## REFERENCES

`docs/discovery/discovery_2026-12-06_run_debug_verify.md` §3-§7, R-SIM-137, R-SIM-152..156.
