# Prompt: the binding checker of the instantiation STC names elements and causes

Prompt-ID: P-2026-11-29-1146
Chat: C-2026-11-27-1925
Request: https://claude.ai/code/session_01DQt9R4EocpAW69zEwue5e7 (Alfonso, 2026-11-29 11:44, on a screenshot of the binding dialog: «segnala gli errori ma non è informativo»; 11:46: «si lancia la lane in /lane auto»)
Lane: full (one source file of the checker, the dialog, two test files, the probe, one log entry)
Depends: P-2026-11-28-2352 (branch `onto-literal-roles` at `980c3f9e2`, not merged)
Front: instance-of
Status: eseguito 2026-11-29 · lane full · b07fa8824 · verifica visiva passata 2026-11-29 (Alfonso on 3094, «procedi in /lane auto» 12:36)

Worktree: `/Users/alfonso/jjodel-w-ostc`, branch `onto-literal-roles`, head `980c3f9e2` or later. Before anything
else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`.

No subagents, no background tasks. One test or probe run per tool call. No merge, no push. Alfonso has a dev
server of this worktree on port 3094: never stop it, never use that port; probes run on **3095**.

## COSA

Alfonso opened the binding dialog of the UML library on the branch, with Type reference set to
`Enumeration.ownedLiterals`. The dialog showed «not checkable: 5 problems» and four red rows (Feature container,
Generalization, Slot container, Abstract flag), each with a message like:

> Pointer1795948634038_USER_86 is owned by Pointer1795948634003_USER_18, whi…

Two defects:

1. **Identifiers instead of names.** `frontend/src/model/ontological/bindingCheck.ts` interpolates element ids
   (`f.id`, `f.owner`, `owner`, `nextHop.id`, `hop.type`, `featureContainer.owner`, `typeRef.owner`; lines 169,
   246, 257 at `980c3f9e2`, and any other message built the same way). The message is also cut by the row.
2. **No cause.** The four red rows all follow from one choice: Type reference resolves the derived instance class
   to `Enumeration`, and the features of the other rows are declared on classes that `Enumeration` is not. The row
   that is wrong, Type reference, shows nothing; the rows that are right are red.

The paper on semantic type classes promises that every verdict comes with its reason, and RQ4 of its evaluation
asks raters whether the explanation names the actual reason. Today it does not.

## DOVE

- `frontend/src/model/ontological/bindingCheck.ts`: the messages, and whatever it needs to know the origin of a
  derived class role.
- `frontend/src/components/editor-v2/onto/OntoBindingModal.tsx` (and its stylesheet, if the cut is CSS): the full
  message, and the warning on the source row.
- Tests: `frontend/src/model/ontological/__tests__/bindingCheck.test.ts`, and
  `frontend/src/components/editor-v2/hooks/__tests__/metamodelIndependence.test.ts` only if a message there
  changes.
- Probe: `frontend/scripts/probe/onto-binding-editor.ts`.
- `docs/decisions.md`: one decision block, next free R-OI number. `docs/log-inbox/instance-of.md`: one entry.
- Read, do not edit: `frontend/src/model/simulation/bindingCompat.ts` (shared rules; if a message comes from
  there, do NOT change it: list it in the report, it belongs to the simulator front).

## COME

**Step 0.** Reproduce: build the case of the screenshot in a test (the UML fixture of
`metamodelIndependence.test.ts`, `object.typeReference` set to `Enumeration.ownedLiterals`) and record every
message the checker gives. List every message string in `bindingCheck.ts` that interpolates an id. Tests first:
the new ones must fail for the right reason before the code changes.

**Step 1, names.** Every message names elements as a reader of the metamodel would: a class by its name, a
feature as `Owner.feature`, a path as its steps joined by dots. Use the sketch the checker already has. No id,
no `Pointer…`, no `_USER_` in any message the checker can produce.

**Step 2, causes.** When a rule fails against a class role that is **derived** (instance, classifier, feature,
slot, generalization link, literal), the message names the derivation, for example:

> Class.ownedAttributes is declared on Class; the instances of this record are Enumeration (from Type reference
> = Enumeration.ownedLiterals), which is not a kind of Class.

And the row of the source role (here Type reference) gets one finding of grade **warn**, unless it already has a
worse one: «N rows depend on this choice and fail: Feature container, Generalization, …». It must not change the
checkability of the record by itself (the failing rows already make it not checkable). Say in the decision block
why warn and not incompatible.

**Step 3, display.** The dialog shows each message in full: it wraps under the select, no ellipsis. Do not change
the layout of the rows otherwise.

**Tests.** In `bindingCheck.test.ts`: the reproduced case (each of the four rows names its feature, its class and
the derivation; Type reference carries the warn listing them); one test over every message the checker produces
on both fixtures of `metamodelIndependence.test.ts` and on the defective cases already in the file: none matches
`/Pointer\d|_USER_|\bid\b/`. Existing tests whose expected strings change are updated, never deleted.

**Probe.** Extend `onto-binding-editor.ts` with a check after the last one: set Type reference to
`Enumeration.ownedLiterals`, read every message in the dialog from the DOM: none contains an id, each red row
names `Enumeration`, Type reference shows the warn; Detect clears all. Run:
`node frontend/scripts/lane-run.mjs probe /Users/alfonso/jjodel-w-ostc frontend/scripts/probe/onto-binding-editor.ts --port 3095 --id P-2026-11-29-1146`
(all PASS, `EXIT=0`), then `onto-s2-instantiate.ts` the same way (57 PASS). `onto-s2-instantiate.ts` writes into
`docs/discovery/assets/onto-s2/`: put the tracked files back and delete the new ones before each commit.

**Gates.** Typecheck 0; build 0; the ontological folder and the five service files at their counts at
`980c3f9e2` (166 and 159) plus the new tests, totals stated before the run; `check:scripts`, `check:docs`.

**Commits**, `git add` by name, never `git add .`:
1. `fix(onto): binding findings name elements and the derivation behind them (P-2026-11-29-1146)`: code, tests,
   probe.
2. `docs(onto): R-OI row for informative binding findings (P-2026-11-29-1146)`.
3. `docs(log): informative binding findings (P-2026-11-29-1146)`.

Then stop with `Outcome: hard-stop` for Alfonso's visual check on 3094 (the same case: Type reference on
`Enumeration.ownedLiterals`).

## RIFERIMENTI

- R-OI-32 to R-OI-45 in `docs/decisions.md`; the log entries of P-2026-11-28-2352 and P-2026-11-29-0038.
- Hard stops: wrong worktree or branch; a change needed in `bindingCompat.ts`; port 3094 needed; a gate that fails
  for a reason other than the new tests.

End your last message with the line `Outcome: done`, `Outcome: hard-stop` or `Outcome: question`, as the harness
expects.
