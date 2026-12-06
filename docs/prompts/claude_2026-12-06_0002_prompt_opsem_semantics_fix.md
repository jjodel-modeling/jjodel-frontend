# Opsem semantics: name the unsaved draft at Reset, clear the stale refusal, close «Simulation roles» on Edit semantics

Prompt-ID: P-2026-12-06-0002
Chat: C-2026-12-04-0035
Front: simulator
Lane: full (Phase 2 of `docs/discovery/discovery_2026-12-05_opsem_semantics_save.md`, fixes 1, 2, 3 of its §7)
Status: da eseguire
Request: Alfonso, chat C-2026-12-04-0035, 2026-12-06 00:01: «Si» to fixes 1-3 in one lane, fix 4 in a separate one
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
Worktree: `~/jjodel-w-opsemsavefix`, branch `opsem-semantics-fix`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-06-0002 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. Probe port 3012. No push, no merge.
The discovery report of P-2026-12-05-2231 is on branch `opsem-semantics-save`; read it with
`git show opsem-semantics-save:docs/discovery/discovery_2026-12-05_opsem_semantics_save.md`.

## WHAT

Alfonso ratified, 2026-12-06 00:01, report §9 answers 3 and 4 as recommended:

1. **Fix 1.** When Reset refuses for a missing or empty semantics and an open Semantics editor of that metamodel holds
   unsaved changes, the refusal reads «The semantics has unsaved changes: save it in the Semantics mode (Save, or Cmd+S in
   the editor).» instead of «The metamodel has no semantics: open the Semantics mode.». A module-level registry of dirty
   drafts keyed by metamodel id, written by the Semantics editor (set on dirty, cleared on save, discard and unmount),
   read by the refusal path. The panel reads a plain map in a module that does not import `TextualTab` (R-GEN-2: the
   codegen stays lazy); verify with `check:codegen-lazy`.
2. **Fix 2.** On the Ask path of Reset (`SimulationPanel.tsx` about 730-735), clear the run error and warning before
   opening «Initial values», so a previous refusal never shows under the dialog. A Cancel leaves no stale line either.
3. **Fix 3.** «Edit semantics…» (`SimRolesModal.tsx` about 1030) closes the modal after dispatching the event, so the
   Text tab is visible. If the modal has unapplied changes, apply them first exactly as Apply does; if that is not a
   one-call reuse, stop with a question.

## WHERE and HOW

Files: `frontend/src/codegen/textual/ui/TextualTab.tsx`, `frontend/src/codegen/textual/ui/openTextualTab.tsx` (or a new
small module for the registry, name grepped first), `frontend/src/components/editor-v2/sim/simBridge.ts`,
`frontend/src/components/editor-v2/sim/SimulationPanel.tsx`, `frontend/src/components/editor-v2/sim/SimRolesModal.tsx`,
their tests. Any other file: ask first.

Tests first: the registry (set, clear on save, discard, unmount), the refusal text with and without a dirty draft, the Ask
path clearing the error, the modal closing on Edit semantics. Then the code. Then one probe (port 3012) replaying the
report's scenario A (pasted, not saved, Reset: the new text), C (Cmd+S in the editor, Reset: «Initial values» with no red
line under it) and the modal flow (Edit semantics closes it, the Text tab is in front). Crops of the three moments for
Alfonso's visual check, in the lane folder.

Gates: typecheck, build, vitest (the three pre-existing reds, NAV2 mock and two dcnToEsm, are expected and not yours),
`check:codegen-lazy`, `check:addonly`. Commits: tests, code, log entry, Status flip, `git add <file>` only. Hard stop
before merge for Alfonso's visual check on the crops.

## REFERENCES

The discovery report above (§5 root cause, §6 F2 and F3, §7, §8 risks), R-SIM-152, R-GEN-2.
