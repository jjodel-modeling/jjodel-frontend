# Semantics drafts and project save: flush or warn on Cmd+S and File > Save, ask before closing

Prompt-ID: P-2026-12-06-2335
Chat: C-2026-12-05-2352
Front: simulator
Lane: full (two-phase in cascade: Phase 1 discovery, Phase 2 after the chat's GO in the same session)
Status: eseguito 2026-12-06, lane semantics-project-save, 359df95d3, verifica visiva passata 2026-12-07 (chat, RC-23)
Depends: none
Request: Alfonso, chat C-2026-12-05-2352, 2026-12-06 23:30 (kept locally in request.md)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-semsave4`, branch `semantics-project-save`, cut from `alfonso-frontend-jjtl` at the commit that adds
this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-06-2335 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. One probe run per tool call. Commit as soon as the gates are green. Probe port 3015.
No push, no merge. Time limit 90 minutes across both phases. Parallel lanes run on the simulation panel (P-2026-12-06-2336)
and on test oracles (P-2026-12-06-2337): do not touch `SimulationPanel.tsx`, `SimInspector.tsx`, their scss, or oracle tests.

## WHAT

Fix 4 of `docs/discovery/discovery_2026-12-05_opsem_semantics_save.md` §7 (on branch `opsem-semantics-save`; read it with
`git show opsem-semantics-save:docs/discovery/discovery_2026-12-05_opsem_semantics_save.md`). The draft registry
`frontend/src/components/editor-v2/sim/semanticsDrafts.ts` (P-2026-12-06-0002) already knows which metamodels have an
unsaved Semantics draft.

1. Project save (Cmd+S outside Monaco, File > Save) with an unsaved Semantics draft: the draft is saved first, exactly as
   the editor's Save does, then the project. If the draft has lint errors, save it anyway (it is text) and say so in the
   usual save toast; never block the project save.
2. Closing a Text tab whose Semantics mode holds an unsaved draft asks first (Save, Discard, Cancel), with the same dialog
   style the app already uses for unsaved changes.
3. Closing or reloading the page with any unsaved Semantics draft triggers the browser's `beforeunload` prompt.

## Phase 1 (discovery, read-only)

Find the project save command(s), the tab close path, any existing `beforeunload` handler and the existing unsaved-changes
dialog. List files, risks, critical-zone status (expected: none). Save the report as
`docs/discovery/discovery_2026-12-06_semantics_project_save.md` with `## 0. Answer in brief` first, commit it, stop with
`Outcome: hard-stop`.

## Phase 2 (after the chat's GO, same session)

Tests first, red before the code (this is checked). Then the code. Files: those in the report and accepted in the GO; any
other file: ask first. Probe on 3015: paste a semantics, do not save, Cmd+S on the canvas (draft stored), close the Text
tab with a new unsaved edit (dialog), crops of both in the lane folder. Gates: typecheck, build, vitest (expected reds:
NAV2 mock; name any other), `check:codegen-lazy`, `check:addonly`, `check:docs`. Log entry in
`docs/log-inbox/simulation.md` and Status flip in one closure commit after the chat's visual GO. `git add <file>` only.
Hard stop before merge.

## REFERENCES

R-SIM-152, R-GEN-2, P-2026-12-06-0002 (`docs/prompts/claude_2026-12-06_0002_prompt_opsem_semantics_fix.md`).
