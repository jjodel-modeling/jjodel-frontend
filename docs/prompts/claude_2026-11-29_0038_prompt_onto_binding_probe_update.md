# Prompt: the probe of the binding editor follows the catalog lane (ticket of P-2026-11-28-1200)

Prompt-ID: P-2026-11-29-0038
Chat: C-2026-11-27-1925
Request: https://claude.ai/code/session_01DQt9R4EocpAW69zEwue5e7 (Alfonso, 2026-11-29 00:01: «procedi in /lane auto»; the chat's smoke of the merge P-2026-11-28-2350 ran this probe and three checks failed on expectations the ticket of P-2026-11-28-1200 declares out of date)
Lane: light (one probe script, one log entry)
Depends: P-2026-11-28-2350 (the merge commit `31ae8e3fd`, waiting for its GO)
Front: instance-of
Status: eseguito 2026-11-29 · lane light · 34b7bd7ae

Worktree: `/Users/alfonso/jjodel-w-ostc`, branch `onto-literal-roles`, cut from `alfonso-frontend-jjtl` at
`31ae8e3fd`. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so.
Read `CLAUDE.md`.

No subagents, no background tasks. One probe run per tool call. No merge, no push. Do not touch the trunk
(`/Users/alfonso/jjodel-release`): a merge lane holds it.

## COSA

`frontend/scripts/probe/onto-binding-editor.ts` is the acceptance probe of the binding dialog of the
instantiation STC. Run by the chat on the merged tree (port 3093, 2026-11-29 00:30), it gave 7 PASS and 3 FAIL:

- **B-2**: the unsearched rows of `link` are now eight, not five: `lower`, `upper` and `visibility` are added
  (payload: `notFound: [link:generalization.via, link:generalization.general, link:abstractFlag,
  link:featureType, link:defaultValue, link:lower, link:upper, link:visibility]`; `missing: []`, `defects: []`).
- **B-3**: the defect appears on the row and Detect clears it (`afterDetect: 0`), but its text is now «... is
  owned by ..., which ... (the type of the slot container) neither is nor inherits. ... does not lead to ...», and
  the probe looks for `/defining feature is owned by/`.
- **B-4**: `equal: false`. The bag Confirm writes has the records `object` and `link`, with `lower`, `upper` and
  `visibility` on `object`; the expected table has none of the three, and Confirm now writes the
  `ontoParameters` key.

The ticket «probe onto-binding-editor is out of date after the catalog lane» (`docs/log-inbox/instance-of.md`,
found in P-2026-11-28-1200) says the same for B-2 and B-4. Bring the probe's expectations to the behaviour that
R-OI-32 to R-OI-42 ratify, and run it again. **No application source changes.**

## DOVE

- `frontend/scripts/probe/onto-binding-editor.ts`: the expectations of B-2, B-3 and B-4, and the header comment
  where it describes them.
- `docs/log-inbox/instance-of.md`: one entry at the end (it also says the ticket is closed; never edit an
  existing entry).
- Read, do not edit: `frontend/scripts/probe/onto-s2-instantiate.ts` (the console setup the expected table
  comes from), `frontend/src/components/editor-v2/onto/OntoBindingModal.tsx`,
  `frontend/src/model/ontological/bindingCheck.ts`, R-OI-32 to R-OI-42 in `docs/decisions.md`.

## COME

**Step 0, measure.** Run the probe as it is:
`node frontend/scripts/lane-run.mjs probe /Users/alfonso/jjodel-w-ostc frontend/scripts/probe/onto-binding-editor.ts --port 3094 --id P-2026-11-29-0038`.
Confirm the three FAILs above and read their payloads in the probe log.

**Step 1, judge each difference before changing anything.** For each of the three, name the decision row
(R-OI-32 to R-OI-42) or the section of `docs/discovery/discovery_2026-11-28_instantiation_stc_against_paper.md`
that makes the dialog's present behaviour the ratified one. If a difference is **not** explained by a ratified
row, do not change its expectation: finish the others, then end with `Outcome: question`, the payload and your
reading. That case is a regression of the merge, and the chat must know before its GO.

**Step 2, update.** Rules:

- Never remove a check, and never turn one into a condition that cannot fail.
- B-2: `LINK_UNSEARCHED` lists the eight rows, in the order the dialog lists them. Keep «none missing, no
  defect».
- B-3: keep the intent (a defining feature that the slot metaclass does not own shows a defect on its own row,
  naming the owner; Detect clears it). Match the stable part of the new message, not the whole sentence.
- B-4: the expected table follows the console setup and the ratified records, `lower`, `upper` and `visibility`
  included; say in a comment why the expected table and the written bag differed in their records. Add the
  check that `ontoParameters` is written, decodes, and holds the value kinds of the console setup. `+1 undo
  entry` and «the dialog closed» stay.

**Step 3, run again.** The same command. Expected: 10 PASS, `EXIT=0`. Then
`node frontend/scripts/lane-run.mjs probe /Users/alfonso/jjodel-w-ostc frontend/scripts/probe/onto-s2-instantiate.ts --port 3094 --id P-2026-11-29-0038`:
57 PASS, `EXIT=0` (measured by the chat on the merged tree). Report both counts.

**Gates.** `typecheck:scripts` exits 0. Commits, `git add` by file name, never `git add .`:

1. `chore(probe): onto-binding-editor follows the catalog lane (P-2026-11-29-0038)`: the probe.
2. `docs(log): probe of the binding editor updated, ticket closed (P-2026-11-29-0038)`: the log entry, after the
   docs gate. The entry lists each changed expectation with the row that justifies it, the two probe counts,
   and `Smoke visivo: non applicabile (probe script only)`.

## RIFERIMENTI

- The ticket in `docs/log-inbox/instance-of.md` («probe onto-binding-editor is out of date after the catalog
  lane»).
- RC-23 in `docs/decisions.md`: every item of a visual check is read from the DOM.
- Hard stops: wrong worktree or branch; any need to change a file under `frontend/src`; a FAIL that no ratified
  row explains.

End your last message with the line `Outcome: done`, `Outcome: hard-stop` or `Outcome: question`, as the harness
expects.
