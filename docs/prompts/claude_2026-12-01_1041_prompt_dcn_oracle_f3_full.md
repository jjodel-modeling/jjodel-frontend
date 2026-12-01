# Prompt: context equivalence and the full product for the `dcn_to_esm` oracle (slice f3)

Prompt-ID: P-2026-12-01-1041
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (Alfonso, 2026-12-01 09:14: «decidi tu in /lane auto»; slice f3 of the plan in docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md §12)
Status: da eseguire
Lane: full (implementation)
Depends: P-2026-12-01-0926
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnf3`, branch `dcn-oracle-f3`, cut from `alfonso-frontend-jjtl` at the commit that
adds this prompt or later. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and
say so. Read `CLAUDE.md`, the last entries of `docs/log-inbox/dcn.md`, R-DCN-66..68 in `docs/decisions.md`,
`frontend/src/model/dcn/dcnOracle.ts` and `frontend/scripts/probe/dcn-oracle-probe.ts`. Read the discovery report only
in §6b, §7 and §8.

No subagents, no background tasks. One probe or test run per tool call. Commit as soon as each gate is green.

## COSA

Two things the paper needs before it can cite f1's numbers.

1. **Context equivalence.** f1 runs both nuclei with the stand-in context builder of `sim-verif-bench.ts`, not the
   app's `buildEvalContext` (which needs the store and does not load in node). That gap already hid the enumeration
   defect once. Measure it: in the browser, on the ranged drone export, build the context with `buildEvalContext` as
   `SimulationPanel.tsx` does, and in node build it with the stand-in; compare, for every name the drone's guards,
   preconditions, invariants and bodies read (the same 72 texts f1 scanned), the value each context gives at Reset and
   after a fixed sequence of 20 seeded steps. Report every difference. Zero differences lets the report call the
   stand-in equivalent on the drone; any difference is a finding, with the step and the name.
2. **The full product, as an artifact.** Add to `dcn-oracle-probe.ts` an opt-in mode that runs the BFS with no
   reduction, resumable: it checkpoints the visited set and the frontier to `.agent-logs/` every N states and resumes
   from the checkpoint, so it can run in slices of at most 8 minutes per invocation. Run it in this lane for two slices
   only, to prove the checkpoint and the resume agree (states and frontier after slice 2 equal a direct run to the
   same count). The full run (about 2.3 million states) is launched later by the project chat outside the lane.

## DOVE

New: `frontend/scripts/probe/dcn-oracle-context.ts` (node side) and, for the browser side, a probe in the style of the
existing Playwright probes under `frontend/scripts/probe/`. Changed: `frontend/scripts/probe/dcn-oracle-probe.ts`
(opt-in full mode only; its default behaviour and its f1 outputs must not change), `docs/log-inbox/dcn.md`. No change
to `dcnOracle.ts`, `dcnHandles.ts`, `guardContext.ts`, `eval.ts` or any critical-zone file; if one is needed, stop with
a question.

## COME

Gates: `npm run typecheck`, the repo's `check:scripts`, the default `dcn-oracle-probe.ts` run still giving f1's numbers
(walks 53,601 steps, 0 divergences), the two-slice resume check, the context comparison.

Commits: `test(dcn): stand-in and app evaluation contexts compared on the drone (P-2026-12-01-1041)`, then
`test(dcn): resumable full-product BFS for the oracle probe (P-2026-12-01-1041)`.

## Hard stop

After the commits, stop. The final message gives the context comparison (names compared, differences), the resume
check, the exact command the chat must run for the full product, the shas, and an `Outcome:` line.

## Closing

Entry in `docs/log-inbox/dcn.md` in the format of `CLAUDE.md` §21.2, committed by name. Do not merge, do not push.
