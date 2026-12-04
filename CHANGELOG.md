# Changelog

All notable changes to the Jjodel project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [Unreleased]

## [3.2.1] - 2026-12-04

Patch of 3.2.0 on the branch `release/3.2.1-patch`, cut from the tag `3.2.0`.

### Fixed
- `frontend/package.json` declares `3.2.1`. The 3.2.0 build declared `3.2.0-beta`, so the sign-in page showed a beta version.
- Welcome screen: the side-by-side card describes editor groups (Split Right), as shipped in 3.2.0.

## [3.2.0] - 2026-12-04

Release of 3.2.0, tag `3.2.0` (merge of PR #232 from `staging`), live at app.jjodel.io. It contains 3.2.0-beta, the trunk `alfonso-frontend-jjtl` up to `734dbfcd9` (2026-12-01) and two editor fixes by Riccardo Belliato. The entries below are the changes after the beta. Project save format 2.231. Release notes: GitHub release `3.2.0`; user-facing summary: https://jjodel.io/whats-new/.

### Added

#### Editor
- Editor groups: Split Right, one tab strip per group, metamodels and models in two tabs at once, groups persisted per user and project (R-MT-29..34).
- Shared editor bar with a Diagram | Text switch and a syntax chip that gathers viewpoint, notation, textual syntax and Data manager; syntax and colors also in the View menu; bar overflow (R-MT-39, R-MT-40).
- Project dashboard full screen over the editor groups.
- One abstract syntax notation, `uml`, labelled «Abstract syntax», with retired notation ids mapped (R-MT-43, R-MT-50).
- Three node styles with their color sets, View › Style, custom palettes as color sets derived from a seed (R-MT-44..49).
- View › Show members, a per-tab view preference.
- Hide relation on M2 references and Hide inheritance in the M2 context menu (#225); save format 2.230 → 2.231.

#### JjScript
- Array literals as set values, vector forms on M1 attributes (#211).
- M1 cross-model reference links via `Model::instance`, recording the target model as a dependency (#213).

#### Simulation
- Simulation variables as model objects; the State page lists them read-only.
- Halting role and late-role fill-in.

#### Research work in the build, not announced
- Dynamic Classification Notation (`dcn_to_esm`, DCN class diagram viewpoint), the UML class and object editors on one metamodel, and the object layer on nuXmv. They are not listed in the What's new pages.

### Fixed
- Validate reads the instances of the model's own metamodel (#220).
- Extends bar always shown, multi-select chips stay in the box (#222).
- Editor-v2 arrow geometry preserved (#223).
- Jjodie JjEL console reads the active model's metamodel (#192).
- `create attribute` honors the multiplicity clause (#214); a single owner for the attribute row context menu (#216).
- JjTL: lexical scope for helper bodies, `parent` as a property of source objects, unique rules register their target before bindings.
- Metamodel layout ignores a model tab's viewpoint; unchecking composition or aggregation repaints the edge.

### Known issues
- `frontend/package.json` in the `3.2.0` tag still declares `3.2.0-beta`, so the version shown by the app reads as a beta.
- The in-app What's new and welcome screen still carry the beta text of 2026-11-18.

## [3.2.0-beta] - 2026-11-18

Beta of 3.2.0: the trunk `alfonso-frontend-jjtl` on 2026-11-18, handed over for the merge into `staging`. It covers the work after the beta of 2026-10-18 (`staging` at `3da1d6348`), which became 3.1.0.

### Added

#### Code generation
- Model-to-text code generation ships in this build: a Code panel with templates over the model, a JavaScript target, a Run of the generated code and «Check», which compares a run of the generated code with the Jjodel simulator on the stored scenarios. It is off by default: Settings → Advanced → Experimental → «Code generation» (R-GEN-18).
- Two lecture examples as importable project files: Petri producer-consumer and Turnstile.
- Bit-vector values in code generation and in the Code panel.
- Template authoring: the Code panel also opens on a metamodel, generating over a conforming model you choose; a Template Editor tab with live preview and completion; template bodies as text with `${...}` holes or as JjEL expressions. Generation is bounded (2000 ms, 1,000,000 characters) and the generated code runs in a locked-down worker.
- Known limit: templates can be edited both in the Code panel and in the Template Editor tab. From 3.3 the tab is the only authoring surface, with several generators per metamodel (R-GEN-39, R-GEN-40).

#### Templates and gallery
- Templates page under BROWSE: starter projects and worked examples you clone into your workspace, with search, concept and level filters, card previews and, in Advanced mode, a citable gallery id (`<id>@<n>`) with a deep link (R-LIB-9, R-LIB-13, R-LIB-15).
- Seven gallery projects (Library, Families and Persons, StateMachine, Graph, Shapes, Turnstile, Petri producer-consumer), each with hand-written viewpoints.
- File › New in the 3.2 structure: Project, Metamodel, Model, Viewpoint, Transformation and From template; the model entries are enabled only inside a project.
- New model dialog: choose the metamodel the model conforms to, with a name that gets a number when it is already in use.

#### Simulation
- Bit-vector word domains: a register's width is read per element at Reset.
- The IR predicate «sim active», true while a run shows an element's model; the Petri example hides its initial tokens during a run.
- Simulation guide and semantics reference in `docs/help/simulation/`.

#### JjEL
- Fixed-width bit-vector values in the evaluator (R-BV).


#### AI
- Settings rows of the AI providers show the connection state.

#### Textual syntax
- A model also opens as text: the viewpoint selector offers the model's textual syntax, which opens a Text tab beside the canvas, in a syntax derived from the metamodel and named after the language. Text and code generation are on by default in Advanced mode; Settings → Advanced turns them off.
- Edit an existing model from its text: the edit is compared with the model and applied, moves and reorders included. When objects are renamed or reordered, a confirm panel lists the planned pairings before anything is written.
- Language service in the Text tab: completion, a hover card that can be pinned, outline and breadcrumb, rename, Format Document and Format Selection, quick fixes for a misspelled keyword or an unknown reference, and validation and conformance problems as markers.
- Selection follows between canvas and text, and a click on a generated span reveals where it comes from.
- Syntax styles: C-like and Pascal/Ada, indentation, keyword overrides per token and per block in a Syntax form or in EBNF mode, head prefixes, and expressions written with operators.
- JjEL inside the text is highlighted, checked and completed.
- Export and Import of a model's text file; object ids travel as comments, so an imported text matches the objects it came from.

#### Editor
- Several tabs on one model: «Open in new tab» and «Open beside», each tab with its own viewpoint and named after it in the app bar. Two panes side by side share one palette, the active pane's; the divider has a grip, and the inactive pane runs no command.
- View panel: a control for each view property that was reachable only from the Source tab (vertex visibility, entry mark, bar thickness, compartment exclusions, literal and text styles, edge label, placement, curve and waypoints, partition separator, the shape keys, badges and compartments of a graphVertex), and a rules table on every conditional property.
- Dashboard: drop a `.jjodel` file to import it, with an import dialog and a report of what failed.
- Tips and announcements: a tips browser in the Help menu, a tips card beside the Jjodie button, an announcement banner, and «Show tips» under Settings → Notifications.

#### JjTL
- A run reads several source models of one metamodel; the run dialog lists the included models as pills, and the megamodel view draws one input edge per included model.
- Called, lazy and delegating rules, an environment of bound values, and `let` that keeps its value.
- Targets are placed inside their container through the trace, and the write-back finds targets by identity.
- `forall` over several variables, as a cartesian product.
- Clearer failures: a missing or abstract target class is an error, a failing builtin names the rule and the source element, and the output panel prints the warnings of a run.

#### JjEL and JjScript
- `forall` and `exists` over several variables, in JjEL and in JjScript's `forall ... do`.
- JjScript: rename to a JjEL expression, and move an M1 object between containment slots.

### Changed
- The shell (top bar, editor toolbar, left palette, rails, status bar, menus) uses one token layer: denser layout, 24 px targets, muted action icons in Advanced, rail titles in sentence case (R-SHELL-1..5).
- Sign in, registration and password reset have a new layout; registration no longer asks for the newsletter.
- Breaking for OCL/JjEL expressions: the runtime names `AI`, `AIConfig` and `JodieConfig` are no longer registered, so an expression that names them stops evaluating (R-AI-1). The AI provider layer is `src/services/ai` (one class per SDK family, a registry, the settings and catalog stores), and the frontend no longer calls the AI proxy Worker (#196).

### Fixed
- Large models: References lists are built only when the section is open, model names without a full scan, the canvas re-transforms only the vertices that changed, the intrinsic size of a node is measured once per content.
- A graphVertex container hides the edges it encloses (R-GV-18).
- The simulator compiles triggers by position, and fuses fork and join.
- A keyword is a valid member name after `.` and `?.` in JjEL.
- JjEL: two references to the same model object are equal, whatever path produced them (`self.parent.father == self`); `contains`, `indexOf`, `distinct`, `distinctBy` and `groupBy` agree. A JjTL guard comparing source objects now holds (Families2Persons).
- The Templates page keeps Advanced mode when you reach it from inside the app.
- A user view stays editable after the project is opened again or the page is reloaded (graphVertex F2).
- A click, Enter or Space on a palette entry creates the instance at the centre of the view (graphVertex F3).
- JjEL: `and` and `or` short-circuit, as the SPEC says; `x is T` on a model instance follows the class hierarchy.
- JjTL: a many-valued source feature is a collection; two creation blocks on one feature accumulate; a repeated parse no longer drops the pending one.
- Large models: no automatic layout on open above 500 nodes or edges, and no network-simplex placement above 1,000 dummy nodes.
- A reference to a nameless object is labelled `: <Class>` and no longer shown as broken.
- Undo: a creation on the canvas opens its own entry (#682); a change to the graph only writes none.
- XMI import types attribute values by the metamodel (#607).
- JjScript: creating an instance refuses a name the model already holds.

## [3.1.2] - 2026-11-07

A patch on top of 3.1.1 with one fix, released from `release/3.1.2-patch` (PR #210). Projects keep format 2.230.

### Fixed

- Switching between two viewpoints that store different layouts moves the nodes to the positions saved for the new viewpoint. Since 3.1.0 the nodes stayed where the previous viewpoint had them until the page was reloaded.

## [3.1.1] - 2026-11-02

The production build of `staging`, on top of 3.1.0. Projects keep format 2.230.

### Added

- Customize element in the Roles of an environment, and a Configurator panel that reads the presentation of each role (#186, #187).

### Changed

- The welcome screen also lists the Jjodie panel, Refactorings and Templates, and appears once more for users who dismissed the earlier one.

### Fixed

- The JjScript Console runs every line of a multi-line input.
- The Configurator remembers the instance of each type (#187).

### Removed

- Orphaned Jjodie code (#196).

## [3.1.0] - 2026-10-27

The build released on 2026-10-27 (tag `3.1.0`) also carries the trunk work listed under Unreleased above up to that date, the Jjodie panel and Refactorings. The code generator is included, off by default under Settings → Advanced → Experimental. The list below covers the rest.

This release covers the trunk `alfonso-frontend-jjtl` since `3.0.0` together with the fixes released on beta (`staging`) in the same period.

Projects: 3.1 saves projects in format 2.230 and opens projects saved in formats 2.228 (3.0), 2.229 and 2.230; an older save is migrated when it is opened. A project saved by 3.1 cannot be opened by an earlier version.

### Added

#### Simulation
- Simulation panel driven by a pure core: one step per press, run state on the canvas nodes, per-model run state.
- Events as M1 instances, one button per enabled event, ε for transitions without a trigger.
- Guards and actions: `Expression` and `Action` primitive types, guard evaluation on the run state, parallel assignments per step, state access with `.[x]` in JjEL.
- Petri core: weighted preset and postset, bound `k` with an «unsafe» halt, decision blocks with `else`.
- Five run states (Not started, Running, Terminated, Deadlock, Halted); the deadlock reason names the false guard.
- Simulation roles dialog with system presets and user profiles; roles match metaclasses with ancestry and may bind several attributes.
- DFA, NFA, Moore and Mealy faces: accepting mark, Output line, Mealy output in «Last step».
- State and input declarations: stored or derived attributes, a model's globals declared in its own Data dialog.
- Nondeterministic choice list, Random with a seeded draw, a per-model run policy (Ask or Random) and Play.
- A Simulation toggle in the metamodel's Semantic Type Class section gates the feature.
- State face of the simulator: the semantic state σ and the presentation state `node` shown as two spaces, a State page in the roles dialog, a Watch block with up to four pinned attributes, a run inspector with the whole σ and a navigable trace, an opt-in σ overlay per attribute on the canvas (R-SIM-102..107, R-SIM-109).
- `node.[x]` readable from viewpoints: view expressions read an element's presentation state, read-only (R-SIM-108).
- Event instances are hidden on the canvas while a run is active.
- I/O board: the machine's environment as a board of devices bound to events, inputs and expressions over σ (Button, Switch, Slider, Numeric keypad, LED, Pulse LED, 7-segment, Text display, Gauge), with a Board skin, a front Panel skin and an editor; saved with the model (R-SIM-110..121).
- Clock device on the I/O board: presses a bound event at a fixed period, from 100 ms to 60 s, so a countdown runs in real time without time in the model (R-SIM-122).
- Front panel styles: four themes (Graphite, Appliance, Instrument, Print) with an accent colour, button shapes and colour roles, a Bootstrap icon suggested from the event's name and overridable, display sizes and faces, devices spanning several cells, boards of 4, 6 or 8 columns with a floating window, keyboard shortcuts, silkscreen captions and a buzzer (R-SIM-123..133, D-UI-16).
- Clock auto-start: an auto-start Clock switches on with the run and keeps ticking with the board closed; a tick that no active state listens to is not a step (R-SIM-134..136).
- Step back, and scenarios: a run is recorded as a scenario and replayed from Reset.
- Invariants and breakpoints stop Play and the clocks.
- A timeline slider under the transport row.
- Coverage of the runs drawn on the canvas, behind a Coverage switch.
- Event reads are checked at Reset, and an event attribute left unset is reported.

#### Viewpoints and notation
- «Derive viewpoint» on a metamodel row: one IR view per class in a chosen notation (Generic, State machine (UML statechart), Petri net, Petri net (classic), Flowchart, Flowchart (ISO 5807), Activity (UML), ER (Chen)); the derived viewpoint is named after its notation.
- Activity (UML) and ER (Chen) notations for views: Activity decision and merge nodes and the final node, ER end labels.
- Edge ends: seven end glyphs, conditional ends and end roles on edge views.
- Colour by metaclass: a viewpoint option gives each metaclass its own pastel colour, derived from a base colour, with per-class overrides.
- Containers drawn as frames (graphVertex): partitions with header bands, containers that frame their children with dashed separators, drop targets shown while dragging, a containment section in the authoring panel; a frame follows a child that is dragged.
- Auto layout in the toolbar lays out the whole graph, containers and labels placed outside the symbol included.
- A path label that shows a single attribute is edited on the canvas.
- Symbol Editor 1b: conditional border per axis, `cornerRadius` as a conditional axis with a rules table, the Goal family with the cloud form, a three-instance preview, the Underline row.
- Vertex labels outside the symbol box (left, right, top, bottom); default width and height of a vertex view.
- Edge views and row views created from the v2 canvas menus; the viewpoint `+` asks what the new view applies to and seeds its IR.
- IR forms: the bar form, token markers, declared collapsed form, fill and badge.

#### JjScript and Jodie
- JjScript creates an M1 instance inside its container (`create instance of X "n" in Parent.ref`); Run waits for a line that names an instance created later in the script. Jodie's M1 scripts use the container form.
- Jodie refuses a generated script that uses a reserved word as a name, and says why.

#### Validation
- User-defined validation, first cut: validation viewpoints, minimal rule authoring, the «Validate» command, violation dots on instances (R-VAL).

#### Data Manager and environments
- Reference editor in the canvas rail with drill-in, inline edit and create-and-link for references (#142).
- Environment configuration and Configurator screen with role profiles and a restricted consumer shell (#157).
- Jodie in the Configurator: for the end user it answers without developer tools, follows the selected element, the drill-in and the role profile, and offers proposals the user can apply (#168).
- References in the Data Manager detail: a reference section that links, changes and removes, following the slot's rule (#172).
- Live model catalogs for Anthropic, OpenAI and Gemini; «Test connection» lists the models; the picker shows the newest model per family and the older ones on demand.
- Endpoints window from the app bar: the editable metaclasses and the roles of the stand-alone environment (#186, R-CFG-5).
- Configurator panel: the role chip beside the title, the panel rules and components (#187).

### Changed
- Project format 2.230: every instance, nested ones included, is listed by its model (#174). Format 2.229 introduces the `Expression` and `Action` types. Saves in an older format are migrated when they are opened.
- Deleting a container also deletes what its slots own, and a deleted element's vertices and edges leave the canvas; every open drops canvas elements that no longer show anything (#174).
- JjScript on M1: `=` on a single-valued reference replaces its target and `= null` empties it; `+=` appends while the slot has room and never replaces; `-=` and `remove y from x.ref` take a value out; a link must have the reference's type; `create instance of X name` refuses leftover words, and `rename x to "y"` reads a quoted name (#168, #175).
- Under a role profile JjScript refuses what the profile does not allow, read commands that would name a hidden type (`list`, `show`, `eval`, `validate`) and a `create ... in` whose container is read-only included (#168, #176, #178).
- In the Configurator the IR form, delete and move follow the role profile: hidden types are neither named nor offered, read-only elements cannot be moved or removed, and switching profile needs no reload (#157).
- The default notation of M2 and M1 canvases is more legible in the light theme (contrast of headers, edges and quiet text).
- The metamodel canvas refuses references and supertypes whose type is not a class.
- The authoring Form tab is labelled Layout; the Symbol tab opens the Symbol Editor directly.
- What's new screen for 3.1.

### Fixed
- Cmd+S saves the live project; a view IR never stores an L-proxy.
- A project that cannot be opened shows an error screen; a change of project id in the URL opens that project; an empty project state is never saved.
- JjScript: forward references refused, superclasses resolved before creating a class, enum types resolved, exact-case homonyms reported as ambiguous.
- JjScript: `delete instance` also deletes what its containment slots hold (#171); appending to a composition slot moves the element into it (#182); a `do` block whose body is not a command stops instead of freezing, and a `do` without its `end` is an error that names the open block.
- JjEL: names such as `constructor` and `toString` are read as plain identifiers.
- Data Manager and Configurator drill-in: the header, Delete and the «Add» bar act on the element on screen and respect its cardinality (#173).
- Gemini «Test connection» uses the same model as the chat (#179).
- Export embeds externally referenced M1 objects in JSON (#128).
- Custom AI provider accepts a free-text model name (#147).
- Two metaclasses with the same name in different metamodels are distinct for views (R-MCID).
- Default object view fill and chrome match the native view.
- Canvas export works for PNG, JPEG, SVG and the clipboard.
- The canvas no longer enters an update loop on size writes, on a hidden tab or while dragging a node; a loop that still occurs shows a recovery message instead of a blank canvas.
- Opening a model that has to create a vertex no longer re-lays out the nodes the user placed.
- Undo after an inline edit restores the previous value.
- A click on an edge shows the element the edge represents; deleting an M1 edge removes the link, not the reference; deleting an object drawn as an edge deletes the object; a stale M1 reference edge leaves the canvas.
- Drawing a subclass link, or switching a containment, updates the model canvas that is already open (M1 palette, «Add» and connect gestures).
- IR node corners, shadow and selection ring are no longer clipped; the loading overlay sits above the rail.
- A reference row shows «Open» once (#172).

### Removed
- The dark theme: Settings → Appearance no longer offers it, and a dark theme chosen earlier opens in light.

## [3.0.0] - 2026-09-15

The full list of user-facing changes is at https://docs.jjodel.io/whats-new/. The entries below are partial.

### Added

#### Unified AI Provider System (2026-02-11)

A standardized system for managing AI providers across all features of the application.

**New Components:**
- `ProviderSelector` component (`components/common/ProviderSelector.tsx`) - Reusable dropdown for selecting AI providers with distinctive icons for each provider
- `AIProviderPreferences` service (`services/AIProviderPreferences.ts`) - Centralized persistence for per-feature provider preferences
- `useAIProviderPreference` hook - React hook for accessing and updating provider preferences
- Global default provider setting in the Settings page (Providers section)

**Features Integrated:**
- Documentation generation - with "Local (Instant)" option
- Jjodie Chat assistant
- ScriptBlock AI assistance
- Suggested Mappings (JjTL) - with "Simple (Local)" option

**Provider Icons:**
Each AI provider now has a distinctive Bootstrap icon with brand-appropriate colors:
| Provider | Icon | Color |
|----------|------|-------|
| OpenAI | `bi-circle` | Green (#10a37f) |
| Anthropic | `bi-chat-square-text` | Amber (#d97706) |
| DeepSeek | `bi-search` | Blue (#4d6bfe) |
| Mistral | `bi-wind` | Orange (#ff7000) |
| Gemini | `bi-gem` | Google Blue (#4285f4) |
| Groq | `bi-speedometer2` | Red (#f55036) |
| Kimi | `bi-moon` | Purple (#6366f1) |
| Ollama | `bi-hdd-network` | Green (#10b981) |

**Provider Resolution:**
1. Feature-specific override (if set)
2. Global default (configurable in Settings)
3. First available configured provider

**UX Improvements:**
- "Configure in Settings" links now open the unified Settings page (Providers section)
- Keyboard shortcut `Cmd+,` (Mac) / `Ctrl+,` (Windows) opens Settings
- Compact mode for toolbar integration
- Dark mode support for all components

### Removed

- `AISettingsModal` component - Old overlay modal replaced by unified Settings page
- `AISettingsContext` - Context for old modal, no longer needed
- `AISettingsProvider` wrapper in App.tsx

### Changed

- `ProviderSelector` in Jodie chat now uses `SettingsModalContext` instead of `AISettingsContext`
- `DocumentationTab` now uses `useSettingsModalSafe()` for settings navigation
- `SuggestedMappingsPanel` replaced mode buttons with unified `ProviderSelector`

---

## [Unreleased] - 2026-03-17

### Added

#### MegamodelView — Interactive Project Diagram
- **MegamodelView** — React Flow-based diagram showing all project artifacts (metamodels, models, transformations) as rich node cards with semantic edges
- Rich node cards with 3-zone layout: badge + name, stat pills / preview bars, status dot
- Semantic edge types: structural (conformsTo, inputOf, outputOf), instance-level (generatedBy, sourceOf, instanceInputOf) with distinct colors and dash patterns
- Live artifact stats computed from LModel proxies (classes, attributes, references, instances)
- Context menu on nodes (Open, Rename, Duplicate, Delete, Run transformation) and canvas (New metamodel, New model, Import)
- Double-click node to open in editor tab
- Inline rename via F2, delete with confirmation dialog, keyboard shortcuts (Enter/F2/Del)
- Dagre-based synchronous layered layout (replaced ELK for simplicity)
- Snap-to-grid drag (20px), node position persistence in localStorage
- Legend with clickable edge type toggles (hide/show), persisted per-project
- Light theme default with CSS custom properties, overlay modal layout (92vw×88vh) with backdrop blur
- Auto-arrange button, center at 1:1 zoom on open

#### Properties Panel — Form System
- **Form system components**: `PropertiesToggle` (horizontal switch 36×20px), `NumberInput`, CSS helpers for consistent panel styling
- **CONTENTS section** in Metamodel Properties — clickable child lists (classes, enums, packages) with inline Add buttons
- **LITERALS section** in Enum Properties — clickable literal list with Add button
- Form system applied across Properties panel: toggles for boolean fields, number inputs, badges, field hints

#### UI Components
- Reusable `Badge`, `Button`, and `EmptyState` shared components extracted from duplicated inline implementations (~260 lines of duplicated SCSS removed)
- Branded **Jj icon** and tab styling for project/metamodel tabs
- **StatusBar**: contextual editor stats per type (classes/attributes/references for metamodels, instances/conforming type for models), selected element display
- `StatusBarRightZone` shared component (mode toggle, AI, bell, version)
- `NotificationCenter` and toast dispatch system
- `TreeViewSidebar`: transformations section with open/rename/delete actions
- Dock emits `jjodel:active-tab` event on layout change for StatusBar context
- Design system documentation (`docs/DESIGN-SYSTEM.md`)

### Fixed

- **Domain attributes filtered by system property blacklist** — Replaced blacklist (skip 'id', 'name', 'className') with whitelist built from target metamodel class attributes. Domain attributes named 'id' or 'name' were silently skipped during transformation execution.
- **Transformation lookup** — Use current transformation from closure instead of always picking the first one
- **CSS class conflict** between MegamodelView and EditorV2 (`.mm-node` renamed to `.megamodel-node`)
- **Properties panel width** — Removed `max-width: 1000px` and `margin: 0 auto` so panel fills available space
- **Tab navigation circular reference** — Simplified `handleTabClick` to use `dock.updateTab`, fixing circular ref for all tabs
- **Project tab navigation** — Project tab now navigates to project overview instead of allProjects
- **StatusBar visibility** — Fix StatusBar not reappearing after switching from JjTL transformation tab
- **MegamodelView dagre layout** — Reverse structural edges so metamodels rank at top; NaN/non-finite edge coordinate guard; passive wheel event for scroll-zoom
- **MegamodelView spotlight** — No longer activates when dragging a node

### Styled

- **MultiSelect (react-select) in Properties panel** — Applied design system styling via `classNamePrefix="jj-select"` and SCSS overrides. Consistent slate borders, 32px height, rounded dropdown, hover/selected states, and styled multi-value tags. Applies to DEPENDENCIES and INHERITANCE selects.
- Properties panel revisioned with design system tokens
- Tab styling refinements
- LeftBar and Dashboard layout cleanup

---

## Previous Changes

*Historical changes prior to this changelog are not documented here.*
