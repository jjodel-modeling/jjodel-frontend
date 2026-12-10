# Discovery 2026-12-10 — building the book's projects in the app (P-2026-12-10-1400)

Read-only phase of the lane that turns the book *Model-Driven Engineering with Jjodel* into gallery
projects with most of each chapter ready, plus a per-chapter guide for the rest. Juri's choices
(2026-12-10): define the Ch11 metamodels that exist nowhere (UML_MM/JavaMM, ERD/Relational) from what
the listings use; proceed with the four projects and the full guide; tag the book templates `book`.

## 1. What each chapter needs (measured on the book sources, jjodel_book/author)

| Ch. | Artifact | Source in the book |
|---|---|---|
| 9 | 3 rules on `State` (outgoing transition; exactly one initial; unique names) + rule 4 in two forms, kept disabled | part2/ch-validation.tex:72-105, 231-263 |
| 10 | STC binding to the State machine profile: Node=State, Transition=Transition, Owned transitions=State.ownedTransitions, Next state=Transition.nextState, Trigger=Transition.event, Initial=InitialState | part2/ch07-computational-model.tex:361-410 |
| 11 | PetriNetMM (Place.tokens; Transition.name, inputArcs, outputArcs; Arc.weight, source, target) + StateMachine2PetriNet; SimpleUML/SimpleRDBMS + UmlToRdbms; ERD/Relational + ER_to_Relational; UML_MM/JavaMM + UML2Java | part2/ch09-jjtl.tex:937-947, listings at 956, 1067, 1159, 1217 |
| 12 | generator StateMachineJs (machine.js) | author/examples/StateMachine.StateMachineJs.generator.json |
| 13 | 9 `jjscript` listings; 8 and 9 rebuild StateMachine and TrafficLight from scratch | part3/ch13-jjscript.tex:86-610 |
| 14 | environment: top-level State, Event; profile Operator: State, Transition read, Event edit | part2/ch-datamanager.tex:534-545 |
| 16 | metamodel Timing: Timer extends NamedElement (cross-extend), duration, state→State, fires→Event (cross references); Timing depends on StateMachine; model TrafficLightTiming depends on TrafficLight; three timers (redTimer, duration 30, ...) | part3/ch12-multiview-collaborative.tex:155-300 |
| 17 | 3 `jjscript` + 3 `jjel` listings; Suggested Mappings need a source/target pair | part3/ch14-jjodie.tex:368-439 |

## 2. The app's own write paths (worktree at staging fb9bcd7bd)

- Metamodel / model: `createM2(project, name)`, `createM1(project, mm, open, name)` (pages/components/Navbar.tsx:82, 113), the New metamodel / New model gestures.
- Classes, features, objects: `executeScript(text, projectId, modelId, targetMetamodelId, level)` (jjscript/executor/executor.ts:510), the Console's executor. JjScript has no handler that creates a metamodel or a model, and none for metamodel dependencies (the book says so, Ch16:174).
- Rules: `createValidationRule(contextClassId)` then `updateValidationRule(id, {name, body, message, enabled})` (model/validation/validationAuthoring.ts:57, 83).
- Saved scripts: `openScriptAsFile(text, name, modelId)`, `createProjectRefactoring({name, level, metamodelId})` (components/scripts/scriptFiles.ts:109, 122), on `DProject.scripts`.
- Transformations: `SetFieldAction.new(project.id, 'transformations', list)`, as ProjectEditor.tsx:264 writes them; entry shape `JjtlTransformation` (jjtl/types/transformation.ts:11).
- Generator: `decodeGeneratorFile` → `planImport(generators, targets, storedGenerators, {})` → `applyImportPlan` (codegen/ui/GeneratorImportDialog.tsx:67-83).
- Environment: `DEnvironmentConfig.getOrCreate(projectId)`, `SetFieldAction(cfg,'topLevelTypes',ids,'',true)`, `DProfile.new(cfg.id,name)` + `SetFieldAction(cfg,'profiles',...)`, `SetFieldAction(profile,'typePermissions',{classId: perm},'',false)` (components/envgen/steps/MetaclassesStep.tsx:53, ProfilesStep.tsx:84-111).
- STC binding: `SimRolesModal` Apply = `draftApply(input)` then `lmm.state = patch` (components/editor-v2/sim/SimRolesModal.tsx:595-672); the input needs the metamodel sketch and the binder's proposals, so the build drives the modal (profile select `aria-label="Simulation profile"`) rather than rebuilding the input.
- Export: Navbar File → «Download Project» (build-gallery.ts `DOWNLOAD_ENTRY`).

## 3. Constraints of gallery.test.ts on a package

One project named as the catalog label; metamodels and models exactly as `EXPECTED`; object counts per
model; no id prefix clash; own viewpoints exactly as `VIEWPOINTS[id]`, each with views, the first one
active. A project therefore needs at least one hand-written viewpoint. The views of the v1 viewpoint
`Traffic Light` are matched by metaclass name (IR `metaclasses: ['State']`), so they can be rebuilt in a
new project; `authoringMetaclassPins` carry class ids and are dropped there.

## 4. Plan

1. `book-traffic-light@2`: v1 + Ch9 rules, Ch12 generator, Ch14 environment, Ch16 Timing, saved scripts for the variants (Ch12 pedestrianButton, Ch15 co-evolution) to run on a copy. The build runs the 11 Ch7 `jjel` listings against it and compares the `-- =>` results; a difference moves Timing to its own project.
2. `book-traffic-light-initial-state@2`: v1 + the Ch10 binding.
3. `book-transformations@1`: StateMachine + TrafficLight (Ch13 listings 8-9), PetriNetMM, SimpleUML/SimpleRDBMS, ERD/Relational, UML_MM/JavaMM with a sample model each, the four transformations.
4. `book-jjscript@1`: an empty StateMachine and TrafficLight with the Ch13 and Ch17 listings as saved scripts.
5. Catalog `tags: ["book"]` on the four entries, a card pill and the search (Templates.tsx, optional field).
6. BOOK-PROJECTS.md as a per-chapter walkthrough: what is ready where, and for the rest the path in the app, the snippet, the setting.
