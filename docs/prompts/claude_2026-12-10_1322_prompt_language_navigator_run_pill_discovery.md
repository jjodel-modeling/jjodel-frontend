# Language navigator and run pill: discovery (read-only)

Prompt-ID: P-2026-12-10-1322
Chat: C-2026-12-10-1315
Front: multi-tab
Lane: discovery (read-only, Phase 1 only, hard stop)
Status: da eseguire
Depends: none
Request: https://claude.ai/code/session_01DQt9R41VBFzML3yyoUgmU6 · Alfonso, chat C-2026-12-10-1315, 2026-12-10 13:20 («si» to the discovery), launch approved 14:27
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
Worktree: `~/jjodel-w-langnav`, branch `language-navigator-discovery`, cut from `alfonso-frontend-jjtl` at the commit that adds this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: nothing in CLAUDE.md §3.2 may be modified. Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-10-1322 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks. No push, no merge. Time limit 60 minutes. Read-only on code: the only files written are the discovery report and the log entry.

## Context (do not redo the design discussion)

In Jjodel the unit of work is becoming the language, not the single artifact. Each language declares its primary artifact, metamodel or EBNF (R-TXT-80..83), and an EBNF can be created and edited inside Jjodel (R-TXT-90..96). Navigation is still artifact-centric: opening a metamodel gives no uniform way to reach its EBNF, its textual syntax record and its semantics, and vice versa. Execution commands (simulator, debugger) and derivation commands (code generation, export) go through the pill at the bottom left of the canvas, and it is unclear whether the pill appears in the textual tabs of the same model.

Design direction discussed with Alfonso, to be checked against the code (not yet ratified as R- rows):

1. **Language navigator.** Every editor belonging to a language exposes the same four entries: Metamodel, EBNF, Syntax (the textual syntax record: style plus annotations), Semantics (JjSem and STC roles). Each entry says whether the artifact is primary or derived. When the EBNF is primary the Syntax entry is not shown, because the text owns its own form. When the semantics is defined on a different metamodel (MM1 → MM2 chain), the entry says so. Missing artifacts become creation actions (Derive EBNF, New JjSem).
2. **Pill as the model's execution surface.** The pill holds only execution verbs (Run/Debug/Verify for textual languages, Simulate for system models), appears identically in every tab showing that model, graphical or textual, and reflects the run state, which belongs to the model (R-MT). A verb with no semantics defined stays visible but disabled, with the reason.
3. **Derivations out of the pill.** Code generation, Verilog and .smv export become output viewpoints (consistent with R-GEN: generators are viewpoints), reachable from the language navigator and from the tab's syntax selector.

## What

A read-only discovery answering the questions below with paths, line numbers and code quotes. No code changes.

**A. The language as an entity**
- A1. Is there a persisted "language" object after R-TXT-80..83, or is the primary artifact only a flag or key on the metamodel or EBNF? Where is it read and written?
- A2. How are metamodel, EBNF, textual syntax record, JjSem text and simulation STC linked in the data today? For each pair: direct reference, lookup by name, convention, or no link.
- A3. How is the MM1 → MM2 chain (dormant rules) represented, and how do you get from a JjSem text to the metamodel it is defined on?
- A4. Given an artifact open in a tab, is there already a function returning the sibling artifacts of the same language? If not, where is the most natural place to add it?

**B. Opening and navigation**
- B1. How each of the four artifacts is opened today (project dashboard, menus, commands, tabs), with which components and actions.
- B2. Tab headers and the per-group syntax selector (R-MT-39, R-MT-40): where they are mounted, and where a language chip could go without bringing back the toolbar crowding solved by R-MT-39.
- B3. Is there an API to open an artifact in Split Right from another one (R-MT-34)? Signature and callers.

**C. The bottom-left pill**
- C1. Full inventory: component, file, mount point, items, visibility and enablement conditions of each item.
- C2. Does the pill appear in the model's textual tabs? In metamodel tabs? In the EBNF editor? If not, why (explicit choice or simply not mounted).
- C3. For each item: is it a mode with state (run, step, pause, counterexample) or a stateless derivation? Where the state lives.
- C4. How the simulator run, owned by the model (R-MT), is observed by the tabs: mechanism, subscriptions, and whether a textual tab can already observe it.
- C5. Where code generation, .smv export and Verify/nuXmv counterexamples are invoked today, and how they relate to the R-GEN output viewpoints.

**D. Risks**
- D1. Critical-zone files a later Phase 2 would touch (notably `useJjomSync.ts`, `portDistribution.ts`): list them with the reason.
- D2. New identifiers, SCSS classes, custom events and context keys a Phase 2 would introduce: check with a global search that the candidates (`language-navigator`, `languageChip`, `run-pill`, `jj:language-navigate`) are not already in use.

## Where

Repo `jjodel-frontend`, this worktree. Likely starting points, to be confirmed: shell and editor-group components, the EBNF editor, the model text editor, the simulator, code generation panels, the project dashboard. Use `grep -r` to locate the pill and the execution commands rather than assuming paths.

## How

- Read `CLAUDE.md`, `docs/PROTOCOL.md`, `docs/decisions.md` (R-TXT, R-MT, R-SIM, R-GEN, R-OL series) and the latest entries of `docs/claude-code-log.md` first.
- Read-only. No code file modified, no refactoring, no new dependency.
- **Discovery report MANDATORY**: save it in `docs/discovery/` as `discovery_2026-12-10_language_navigator_run_pill.md` (suffix `_N` if the name exists). Minimum content: goal, files read with full paths, point-by-point answers to A1..D2, dependencies and risks, open questions for Alfonso. The hard stop is not complete until the report is written.
- For every answer, separate what is verified in the code from what is inferred.
- End with a slicing recommendation for Phase 2 (at most four slices, ordered), without implementing it.
- Commit only the report and the log entry: `git add docs/discovery/discovery_2026-12-10_language_navigator_run_pill.md docs/claude-code-log.md`, message `docs: discovery language navigator and run pill`. Log entry in the canonical format.
- **HARD STOP** after the commit. No Phase 2 without a GO carrying this Prompt-ID.

## References

- R-TXT-80..83 (primary artifact per language), R-TXT-90..96 (New EBNF, delta on Apply)
- R-MT-34 (Split Right), R-MT-39 and R-MT-40 (toolbar and per-tab syntax selector), R-MT rows on the run owned by the model
- R-GEN (generators as viewpoints)
- Run/Debug/Verify vocabulary for textual languages and Simulate for system models (decision of 2026-12-06)
- Simulator computational model spec: `docs/spec/claude_spec_2026-09-13_computational_model.md`
