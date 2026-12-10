# Language chip and navigator UI (S3)

Prompt-ID: P-2026-12-10-1730
Chat: C-2026-12-10-1315
Front: multi-tab
Lane: full (two-phase: Phase 1 delta check with report and hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-10 · lane multi-tab · 3ac9b9755 (visual GO owed)
Depends: P-2026-12-10-1500 (merged c0d19dd0d)
Request: https://claude.ai/code/session_01DQt9R41VBFzML3yyoUgmU6 · Alfonso, chat C-2026-12-10-1315, 2026-12-10 17:27 «vai» on S3 and S4
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
Worktree: `~/jjodel-w-lnui`, branch `language-navigator-ui`, cut from `alfonso-frontend-jjtl` at the commit that adds this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: nothing in CLAUDE.md §3.2 may be modified. Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-10-1730 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks. No push, no merge. Time limit 120 minutes.

## Context (do not redo the analysis)

Decisions R-LN-1..7 and R-GEN-45 in `docs/decisions.md`. The discovery `docs/discovery/discovery_2026-12-10_language_navigator_run_pill.md` (commit `12f539668`, read it with `git show`) and the S1 report `docs/discovery/discovery_2026-12-10_language_navigator_core.md` are the evidence. S1 is on the trunk: the pure module `frontend/src/components/abstract/tabs/languageOfTab.ts` (`languageOfTab`, `languageEntries`, `syntaxPrimaryOf`) and the event `JjodelEvents.LANGUAGE_NAVIGATE` (`jjodel:language-navigate`), registered and not yet dispatched. Today the M1 Text tab offers `EBNF | Syntax | Semantics` as modes of the same tab (`TextualTab.tsx:1078-1090`, `:2416`) and shows a `primary:` label; the EBNF tab (`EbnfTab.tsx:222`) does not use `EditorBar` (discovery R4); everything in `codegen/` is reached by lazy import only (R-GEN-2, discovery R5).

## What

Slice S3 of the discovery's §8:

1. A language chip in the left zone of the editor bar (R-LN-3), on the model canvas, the metamodel canvas, the M1 Text tab (replacing the `primary:` label) and the EBNF tab. Its popover lists the four entries from `languageEntries` (R-LN-1): name, primary or derived, the metamodel the entry is defined on when it differs from the language's, and the creation action when the artifact is missing. The Syntax entry is absent when the EBNF is primary. The syntax chip popover is unchanged (R-MT-31 holds).
2. Choosing an entry dispatches `jjodel:language-navigate`; one listener opens the artifact, reusing `openEbnfTab`, `openTextualTab` / `openTextualTabBeside`, `openSemantics`, `newEbnfLanguage`, all by lazy import. Plain click opens in the active group; the modifier the editor groups already use for "beside" opens it in Split Right (R-MT-34).
3. Syntax and Semantics open in a metamodel-level textual tab that needs no model (R-LN-2). Phase 1 decides whether this is a new tab kind or the existing Text tab opened with a metamodel id, and says which.
4. The EBNF tab adopts `EditorBar` so it can host the chip (discovery R4). Its current controls keep their behaviour; any visible change is listed in the report with crops.

Nothing here touches the simulation pill or code generation (that is S4).

## Where

Phase 1 lists every file. Expected: `EditorBar` and its SCSS, `TextualTab.tsx`, `EbnfTab.tsx`, the canvas bar host in `EditorV2.tsx`, a new chip component with its SCSS, the listener, tests. New identifiers checked by global search first (classes `language-chip*`, component names).

## How

- Read `CLAUDE.md`, `docs/PROTOCOL.md`, R-LN-1..7, R-MT-31, R-MT-34, R-MT-38..40 in `docs/decisions.md`, both reports, and the latest entries of `docs/claude-code-log.md` first.
- **Phase 1** (read-only): confirm §B1..B3 and R4, R5 at this commit, decide point 3, design the chip and listener API in TypeScript, list files, and save the report as `docs/discovery/discovery_2026-12-10_language_navigator_ui.md` (suffix `_N` if taken), with a mockup in ASCII of the chip and popover in the bar. Commit only the report. **HARD STOP**.
- **Phase 2** (on GO with this Prompt-ID): point edits, no refactoring, no renames, no new dependency. Build and tests green, unit tests for the listener's routing. Smoke on four hosts (model canvas, metamodel canvas, M1 Text tab, EBNF tab) and on a language created by New EBNF (no model), with crops kept in the lane folder for the visual check. Commit by pathspec, `feat: language chip and navigator (S3)`, log entry in `docs/log-inbox/multi-tab.md`, Status line flipped. Then stop: the merge waits for Alfonso's visual check.

## References

- R-LN-1, R-LN-2, R-LN-3, R-MT-31, R-MT-34 in `docs/decisions.md`
- Discovery §B1..B3, §D, R4, R5, §8 S3 (`12f539668`); S1 report
