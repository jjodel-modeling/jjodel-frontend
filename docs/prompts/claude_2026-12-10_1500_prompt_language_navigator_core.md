# Language navigator core (S1): pure module, one decoder of primary, navigate event

Prompt-ID: P-2026-12-10-1500
Chat: C-2026-12-10-1315
Front: multi-tab
Lane: full (two-phase: Phase 1 delta check with report and hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-10 · lane full · 56f5d2fbd · merged c0d19dd0d (P-2026-12-10-1528, resolved: load-induced vitest timeout) · log entry in docs/log-inbox/multi-tab.md
Depends: none (independent of P-2026-12-10-1501)
Request: https://claude.ai/code/session_01DQt9R41VBFzML3yyoUgmU6 · Alfonso, chat C-2026-12-10-1315, 2026-12-10 14:56 «Confermo le tue raccomandazioni» (R-LN-1..7, R-GEN-45)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
Worktree: `~/jjodel-w-lncore`, branch `language-navigator-core`, cut from `alfonso-frontend-jjtl` at the commit that adds this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: nothing in CLAUDE.md §3.2 may be modified. Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-10-1500 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks. No push, no merge. Time limit 90 minutes.

## Context (do not redo the analysis)

The discovery `docs/discovery/discovery_2026-12-10_language_navigator_run_pill.md` (P-2026-12-10-1322, branch `language-navigator-discovery`, commit `12f539668`; read it with `git show 12f539668:docs/discovery/discovery_2026-12-10_language_navigator_run_pill.md`) established: there is no language object; a language is a metamodel (`DModel` with `isMetamodel`) and its artifacts are keys of that metamodel's `_state` bag: `textSyntax` (syntax record, holds `primary`), `textEbnf` / `textEbnfDraft`, `textSemantics` (JjSem), `simProfile` / `simEnabled` and role keys (STC). Models reach it through `instanceof`. `primary` has two decoders today (one of them at `LeftBar.tsx:384`). No sibling-artifact function exists (§A4). Rows R-LN-1..7 and R-GEN-45 in `docs/decisions.md` are the ratified decisions; this lane implements slice S1 of the discovery's §8 and nothing else.

## What

Slice S1, no UI:

1. A bench-executable pure module, with no imports from React, the store or `codegen/` (same discipline as `modelTabId.ts`), that, given the data it needs passed in as plain values, returns the language of a tab and its four navigator entries (R-LN-1): Metamodel, EBNF, Syntax, Semantics. Each entry carries `present`, `role` (`primary` or `derived`), `definedOn` (the metamodel id the entry belongs to; for Semantics, the MM2 named by the R-LN-4 field when present, else the language's metamodel) and, when not present, the creation action id (`derive-ebnf`, `new-jjsem`, …). The Syntax entry is omitted when the EBNF is primary.
2. One decoder of `primary`, used by the module and by `LeftBar.tsx:384` in place of the second decoder (R-LN-6). Behaviour of the left bar must not change.
3. The optional field of R-LN-4 on the syntax record type (adding an optional property only; no existing property changed), read by the module, written by nobody yet.
4. The event `JjodelEvents.LANGUAGE_NAVIGATE`, spelled `jjodel:language-navigate` as the registry's convention requires (discovery §D2), registered but not yet dispatched by any UI.
5. Unit tests for the module with the mutation bench of CLAUDE.md §5: EBNF primary (Syntax absent), metamodel primary, missing EBNF and missing JjSem (creation actions), Semantics on an MM2, an M1 tab resolving through `instanceof`.

## Where

Phase 1 decides the module's path (next to `modelTabId.ts` unless the code suggests a better place) and lists every file it will touch. Expected: the new module and its test, the syntax record type, `LeftBar.tsx`, the events registry. Any other file is a question.

## How

- Read `CLAUDE.md`, `docs/PROTOCOL.md`, the R-LN rows and R-GEN-45 in `docs/decisions.md`, the discovery report and the latest entries of `docs/claude-code-log.md` first.
- **Phase 1** (read-only): check that the discovery's findings A1, A2, A4 and D2 still hold at this commit, decide the module path and API, and save the report as `docs/discovery/discovery_2026-12-10_language_navigator_core.md` (suffix `_N` if taken): goal, files read with full paths, deltas from the earlier discovery, the API in TypeScript, the file list, risks, questions. Commit only the report. **HARD STOP**.
- **Phase 2** (on GO with this Prompt-ID): implement with point edits, no refactoring, no renames, no new dependency. Check every new identifier with a global search before introducing it. `npm run build` and the unit tests must pass. Commit with pathspecs only, `feat: language navigator core (S1)`, and add the log entry in the canonical format.

## References

- R-LN-1, R-LN-4, R-LN-6, R-GEN-45 in `docs/decisions.md`
- Discovery §A1..A4, §D2, §8 S1 (`12f539668`)
- CLAUDE.md §5 (mutation bench)
