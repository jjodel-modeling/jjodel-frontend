# Opsem: the run says «The metamodel has no semantics» after the Semantics mode was filled (discovery)

Prompt-ID: P-2026-12-05-2231
Chat: C-2026-12-04-0035
Front: simulator
Lane: discovery (read-only plus one probe; no source change)
Status: da eseguire
Request: Alfonso, chat C-2026-12-04-0035, 2026-12-05 22:30, by hand on 3001 with the Tiny fixture
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
Worktree: `~/jjodel-w-opsemsave`, branch `opsem-semantics-save`, cut from `alfonso-frontend-jjtl` at the commit that adds
this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-05-2231 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 45 minutes. Grep and read the parts you need. Probe
port 3011. No push, no merge.

## WHAT

Alfonso, on 3001, from the files of `frontend/src/model/opsem/__tests__/fixtures/tiny/`:
1. new project, «Import from EBNF» with `tiny.ebnf` (metamodel `metamodel_1`);
2. model `model_1` of it, Text tab, pasted `gcd.tiny`, applied (24 instances, canvas shows every statement as a node);
3. «Simulation roles», profile «Operational semantics», «Edit semantics…»: the Text tab opened in Semantics mode behind
   the modal; he pasted `tiny.opsem`, the footer said «0 errors, 0 warnings · Unsaved changes» with Discard and Save;
4. he saved the project (top bar «Saved just now») and switched the tab back to Syntax; the Semantics mode now shows no
   Save button;
5. Simulation panel, Reset: «Run not started. The metamodel has no semantics: open the Semantics mode.»

The message comes from `compileOl` (`frontend/src/components/editor-v2/sim/simBridge.ts`, about line 865), which reads
`lookup[configModelId]._state.textSemantics`; `configModelId` is the model's `instanceof` (`SimulationPanel.tsx`, about
line 1828). The Semantics mode writes through `writeTextualSemantics` (`codegen/textual/ui/openTextualTab.tsx`, about line
96) on Save (`TextualTab.tsx`, about line 2339). Statically the two meet. Find where the text is lost.

## WHERE and HOW

1. Reproduce in a probe (`lane-run probe`, port 3011) following steps 1 to 5 literally, with and without pressing the
   footer Save of step 3, and with a mode switch before saving. Record `lookup[metamodelId]._state.textSemantics` after
   each step and the id the panel uses as `configModelId`.
2. Candidates to confirm or exclude, each with evidence (file:line, probe output): the footer Save not reached or not
   shown; the mode switch discarding unsaved text without a prompt; the `state` setter of the metamodel not merging into
   `_state` or writing elsewhere; the metamodel id of the tab differing from the model's `instanceof`; a stale run
   signature so Reset does not re-read; the project save or reload dropping the key.
3. Also note, without fixing: «Edit semantics…» opens the tab behind the open modal (the modal stays on top).
4. Write the report `docs/discovery/discovery_2026-12-05_opsem_semantics_save.md` (objective, files read with paths,
   probe steps and outputs, root cause, fix proposal with the files it would touch, risks, questions for Alfonso with a
   `Recommended:` each). Commit only the report and the Status flip of this prompt, `git add <file>`. Hard stop after it.

## REFERENCES

`docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md`, R-SIM-152 (Edit semantics), the Tiny fixtures.
