# Split Right on every tab kind, textual tabs included: discovery

Prompt-ID: P-2026-12-04-1809
Chat: C-2026-12-04-2354 (continues C-2026-12-02-0953; the 18:09 draft never reached the repo, this is the rewrite)
Status: eseguito (discovery)
Lane: discovery (read-only on product code; one report and probe files)
Request: https://claude.ai/code/session_01DQt9R4Lg6MpGH2fqMdkMxu (Alfonso, 2026-12-04 18:09: Split Right on every possible tab, textual ones included)
Front: multi-tab
Coordinated with: P-2026-12-02-0953 (canvas overlays drifting in split view, discovery running in parallel in `~/jjodel-w-ovlsplit`). Overlay positioning belongs to that lane: here, only note where it interacts. The implementation slices of this front land after that fix is merged.

Worktree: `/Users/alfonso/jjodel-w-splitall`, branch `split-right-all-tabs`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1809 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit the report after each question answered. Run `uptime` before every test run or dev server; above 40, wait. Dev servers and probes on a port of the 30xx range other than 3000, 3001, 3003 (Alfonso's).

## Context

Behaviour kept from R-MT (2026-11-19): only Split Right, no split down; the new group opens the same artifact with the same syntax; repeatable; 280 px minimum group width; any model or metamodel opens in the group whose tab bar is active. New: Split Right must be available on every tab kind that can live in an editor group, textual tabs included.

Textual tabs follow VS Code: one shared Monaco `ITextModel` per document, two editor instances, each with its own cursor, selection, scroll, folding and find widget; dirty state, undo stack, diagnostics and save belong to the document; closing one editor does not dispose the model while another editor shows it. Main risk: editors that keep their text in React state, or create their own Monaco model per mount, need a document-ownership refactor before they can be split.

Alfonso's preference for the kinds NOT splittable: the project dashboard (he wants it full screen, 2026-11-20), settings, dialogs rendered as tabs. Verify it against the real list of tab kinds and argue any change.

## COSA

1. **Tab kinds.** Every kind of tab an editor group can host (canvas editors per syntax, textual model editor, syntax definitions such as EBNF, JjTL, JjScript, JjEL, viewpoint editors, dashboard, settings, others): file of the component, whether Split Right is offered today, and why not where it is not.
2. **Text ownership.** For each textual kind: where the text lives, who creates and disposes the Monaco model, where undo, dirty state, diagnostics and save are held. Mark which already allow one model and two editors and which need the ownership refactor.
3. **Shared document layer.** Design the smallest layer that gives one `ITextModel` per document with reference counting across groups, and how it meets the existing sync registers (R-MT 2026-11-19: closing an editor whose model is still open elsewhere must not empty them).
4. **Non-splittable kinds.** The final list with reasons, starting from Alfonso's preference above, and how the UI shows it (command hidden or disabled).
5. **Plan.** Slices with disjoint file sets, order, gates, the files shared with P-2026-12-02-0953 and the critical-zone files touched, if any (`useJjomSync.ts`, `portDistribution.ts`, `canvasToJjom.ts`). Questions for Alfonso.

## COME

Read-only on product code. Probes in `docs/discovery/harness/probe_2026-12-04_split_all_*.test.ts`, run from `frontend/`. Report `docs/discovery/discovery_2026-12-04_split_right_all_tabs.md` (discovery report rule of CLAUDE.md: objective, files read with full paths, findings, risks, open questions), opening with `## 0. Answer in brief`, then one section per question above, then questions for Alfonso each with `Recommended:`. Gates: `check:docs`.

## Closure

Log entry in `docs/log-inbox/multi-tab.md` (create it if missing, same format as the other inboxes), commit. `Outcome: hard-stop`.

## NON FARE

No product code, no tests outside `docs/discovery/harness/`, no decision row, no installs. No long dash anywhere except where the log format requires it.
