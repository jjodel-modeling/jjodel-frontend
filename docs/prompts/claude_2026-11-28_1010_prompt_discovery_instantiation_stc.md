# Prompt: discovery, the instantiation STC measured against the definitions of the STC paper

Prompt-ID: P-2026-11-28-1010
Chat: C-2026-11-27-1925
Request: https://claude.ai/code/session_01DQt9R4EocpAW69zEwue5e7 (Alfonso, 2026-11-28 10:04: «prepara la discovery»)
Lane: full (discovery, read-only)
Depends: none
Front: instance-of
Status: eseguito 2026-11-28 · discovery · efbf73ff8 (the HEAD measured; the report commit is its child)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`. Before anything else run `pwd` and
`git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md` and the last entries of
`docs/claude-code-log.md` first.

No subagents, no background tasks. One probe or test run per tool call.

## Context

Alfonso is writing a journal paper (SoSyM) on semantic type classes (STCs) as a general mechanism: a
catalog of roles is the interface a family of services requires of a metamodel, a binding stored outside
the metamodel says where a language supplies it, verdicts judge the binding before use, and services are
written once against the roles. The simulation STC is the instance the paper presents in full. The paper
needs a second catalog whose services are of a different nature, and the candidate is the instantiation
STC of the instance-of front (decisions R-OI, the «Ontological binding…» row of the metamodel's «Semantic
type class» section, `frontend/src/model/ontological/`). Alfonso said on 2026-11-16 that the
instantiation STC need not share anything with the simulator's.

The question is whether the instantiation STC is an instance of the paper's definitions as they stand,
an instance only after the definitions are widened, or an instance only after the code is brought closer.
This lane answers it with evidence and changes nothing.

## COSA

A read-only discovery that compares the instantiation STC with the simulation STC and with the
definitions of the paper, point by point, and states for each point what exists, where, and what would
be needed.

## DOVE

Read, do not modify:

- The definitions of the paper, outside the repository:
  `/Users/alfonso/jjodel-research/stc-papers/stc-ecmfa/sections/03-stc.tex` (Definitions of role catalog,
  binding, verdict, profile and closure, checkability, state declarations, semantics through an STC with
  services, metamodel independence). Read it whole. Treat it as the reference, not as code to change.
- Instantiation STC: `frontend/src/model/ontological/` (`bindingCodec.ts`, `bindingCheck.ts`,
  `bindingDetect.ts`, `bindingReader.ts`, `classRail.ts` and their tests),
  `frontend/src/components/editor-v2/onto/OntoBindingModal.tsx`, the «Ontological binding…» row in
  `frontend/src/components/editors/Info.tsx`, and every reader of the bag key `ONTO_BINDINGS_KEY` (find
  them with a global search).
- Simulation STC, for comparison: `frontend/src/model/simulation/roleCatalog.ts`, `simProfiles.ts`,
  `profileBinder.ts`, `stcChecks.ts`, `profileCodec.ts`, and `frontend/src/components/editor-v2/sim/metamodelSketch.ts`.
- Dynamic classification, only to see whether it reads the instantiation binding:
  `frontend/src/model/simulation/dcn/` and the R-DCN rows of `docs/decisions.md`.
- Decision rows R-OI and R-DCN in `docs/decisions.md`, and the instance-of spec in `docs/spec/` if
  present.

Write only the discovery report and the log entry (see Closing).

## COME

Answer the following, each with file and line references.

1. **Catalog.** List every role of the instantiation STC (records `object` and `link`, the multilevel
   roles `level` and `potency`, any other): name, sort (class, reference, attribute, value, table), context
   and target where they apply, cardinality, whether multi-valued and how values combine, dependencies
   between roles. Say where the catalog is declared: as data, as types, or spread over the checker and
   the detector.
2. **Binding.** The bag key, the codec, the stored shape, how a single value and a list are read, how
   unknown keys and older bags are treated. Compare with the simulation keys (`sim*`, `simProfile`).
3. **Verdicts.** What `checkBindings` reports and at what grain. Map its defects onto the paper's three
   verdicts (ok, warn, incompatible) and onto the five rule schemes of Section 3.4 (owner, reference type,
   containment, subclass, data type). For each scheme: present, present in another form, or absent.
   Say whether the instantiation STC has a graded outcome for the whole binding (the paper's
   checkable / checkable with warnings / not checkable) or only a list of defects.
4. **Profiles, shapes and closure.** Does the instantiation STC have anything playing the role of a
   profile, a shape or a closure (roles that cannot be left unbound)? If not, say whether the paper's
   definitions still apply with a single trivial profile.
5. **State declarations.** Does it declare any state? If not, confirm that Section 3.6 is optional in the
   definitions as written, or say where the text assumes it.
6. **Reading and services.** Which functions read the binding (`bindingReader.ts` and its callers), what
   structure they produce, and which services consume that structure: the «New instance of» menu, slot
   creation, the «Instances of» rail, conformance or validation, dynamic classification, anything else.
   For each service: does it see only the structure read through the binding, or does it also inspect
   the metamodel's own names or classes? The paper's independence proposition holds only in the first
   case; list every place where it does not.
7. **Shared machinery.** What the two STCs share today (for example `MetamodelSketch`,
   `sketchOfMetamodel`, generalisation closures, `isKindOf`) and what is duplicated. Note the ticket on
   `generalizationClosure` copied in `dcnCompile.ts` and `dcnHandles.ts`.
8. **Evidence.** The metamodels the instantiation STC is bound to in fixtures and tests (UML, clabject,
   drone or others), the tests that exercise the binding and its services, and their current state (run
   the ontological test files once; report counts and the commit).
9. **Fit.** For each definition of Section 3 of the paper, one row: fits as written / fits if the
   definition is widened (say how, in one sentence) / fits only if the code changes (say which files and
   roughly how much). Then a short verdict on the three options: (a) the instantiation STC is an instance
   as is; (b) the definitions are widened; (c) the code is aligned. Recommend one, with the reason, and
   list the decisions that would be Alfonso's.
10. **Risks.** Anything that would make a reviewer object that the two STCs are two unrelated mechanisms
    sharing a name.

Do not propose renames, refactorings or new features beyond what question 9 asks. Do not touch code,
tests, fixtures, `docs/decisions.md` or any spec.

## Hard stop

This is Phase 1 only. After the report is written and committed, stop. Phase 2 does not exist yet; it
will be a new prompt after Alfonso has read the report.

## Closing

1. Save the report as `docs/discovery/discovery_2026-11-28_instantiation_stc_against_paper.md`, in
   English. Minimum contents: objective, files read with full paths, the answers to questions 1 to 10,
   risks, open questions for Alfonso. Use tables where the content is tabular (questions 3 and 9).
2. Add the entry to `docs/claude-code-log.md` in the format of `CLAUDE.md` §21.2 (type `docs`, outcome,
   files touched: the report only).
3. Flip `Status:` of this prompt file to `eseguito <date> · discovery · <sha>`.
4. One commit with the three files, added by name, never `git add .`:
   `docs(stc): discovery of the instantiation STC against the paper definitions (P-2026-11-28-1010)`.
   Do not push.
5. End your last message with `Outcome: hard-stop`.
