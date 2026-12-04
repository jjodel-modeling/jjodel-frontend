# Make `context-binding.test.ts` testable: extract the context construction of the JjTL executor into a pure module

Prompt-ID: P-2026-12-01-2222
Chat: C-2026-12-01-1207
Status: eseguito 2026-12-01 · lane full · 8c9d12f2e
Lane: full (two-phase: Phase 1 discovery with hard stop, then the extraction; no critical zone)
Depends: P-2026-12-01-1227 (report merged, eeda15bdc)
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (Alfonso, 2026-12-01 22:12: «ok alle raccomandazioni», §6 Q1 of the flakes report: three lanes, this is the third)
Front: harness

Worktree: `/Users/alfonso/jjodel-w-ctxbind`, branch `ctx-binding-pure`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-2222 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks.

## Context (do not redo the analysis)

`docs/discovery/discovery_2026-12-01_test_flakes.md` §1.4: `src/jjscript/__tests__/context-binding.test.ts` cannot load the executor in the node bench (ES imports hoisted above the in-file `window` stub; past `window`, `location.href`, then `HTMLElement` in `redux/reducer/reducer.ts:1533` through the `joiner` barrel). The report's fix, not measured: extract the context construction and the singleton-rebuild rule from `executor.ts` into a pure module and test that, following the `nameLookup.ts` pattern of CLAUDE.md §5.

## Phase 1 (read-only, hard stop)

Write `docs/discovery/discovery_2026-12-01_context_binding_pure.md`, opening with `## 0. Answer in brief`: which functions of `executor.ts` build the context and apply the singleton-rebuild rule, their dependencies (each one: pure, or reaching the store, `joiner`, the DOM), the proposed module and its exports, the call sites in `executor.ts`, how `context-binding.test.ts` would import the module instead of the executor, and what the test would then no longer cover. Commit it, stop with `Outcome: hard-stop`.

## Phase 2 (only after the chat's GO)

The extraction as approved, with edits; `executor.ts` calls the new module; the test imports the module. Behaviour unchanged: the JjTL test suites stay green. Gates: typecheck, `typecheck:scripts`, build, vitest of `src/jjtl` and `src/jjscript`, `check:scripts`, `check:addonly`. Closure: log entry in `docs/log-inbox/harness.md`, Status flip, `check:docs`, `Outcome: done`.

## HARD STOP

`Outcome: question` with `Recommended:` if the context construction cannot be made pure without changing its behaviour, or if more than five product files would change.

## NON FARE

No change to the executor's semantics, SPEC or other suites. No refactor beyond the extraction.
