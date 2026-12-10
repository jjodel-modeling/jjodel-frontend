# log-inbox — lane «book-templates»

Entries written by the book-templates lane while sessions share this tree (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---

## 2026-12-10 — feat: the book's two traffic light projects in the gallery Starters
**Prompt**: publish the book's projects as templates on app.jjodel.io, with a chapter mapping and a short how-to in English; Juri chose: the two existing book files as version 1, tier template (Starters), Alfonso ratifies before merge, then staging and the PR to production
**Files touched**: docs/library/catalog.json (40c45ef6f); frontend/public/library/catalog.json, gallery/book-traffic-light/1.jjodel + 1.preview.png, gallery/book-traffic-light-initial-state/1.jjodel + 1.preview.png, frontend/src/library/__tests__/gallery.test.ts (5aba631e3); outside the repo: jjodel_book author/examples/BOOK-PROJECTS.md (not committed)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: 7 files, above five, none named by the prompt (RC-11). gallery 74/74, typecheck 0, build 0. snap-gallery ALL GREEN on both. Clone smoke (gitignored _tmp_ probe): deep link, Starters card, Clone & open, reload, StateMachine, TrafficLight 7 objects in order, viewpoint, editor nodes, no page error. A page.goto on the same page right after the in-app navigation hung 300 s once (shapes did not); a fresh page does not; read as a probe artifact. Not merged or pushed: Alfonso ratifies first.
**Prompt document name**: 2026-12-10 11:00

## 2026-12-10 — feat: book projects v2 (rules, generator, environment, Timing, scripts, Chapter 11 transformations), book tag
**Prompt**: the two projects are a base and miss most chapters: ship validation rules, transformations with the other metamodels, JjScript examples, and a detailed guide (app paths, snippets, settings) for what is not shipped; Juri chose to derive the Chapter 11 metamodels from the listings and to proceed with everything; then tag the templates with book
**Files touched**: docs/discovery/discovery_2026-12-10_book_projects_build.md (4d19e4e61); docs/library/catalog.json (ab0bbb4f8); frontend/src/pages/Templates.tsx (0d77e3a8b); frontend/public/library/catalog.json, gallery/book-traffic-light/2.jjodel + 2.preview.png, gallery/book-transformations/1.jjodel + 1.preview.png, frontend/scripts/library/build-book.ts, frontend/scripts/library/gallery/book/sources.ts, frontend/scripts/library/snap-gallery.ts, frontend/src/library/__tests__/gallery.test.ts (b67ea58b7); outside the repo: jjodel_book author/examples/BOOK-PROJECTS.md (not committed)
**Outcome**: ✅ completed
**Corregge**: 2026-12-10 11:00
**Causa**: (a)
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: 13 files, above five, confirmed by Juri (RC-11); Templates.tsx gains an optional tags field. gallery 81/81, typecheck 0, build 0, check:scripts PASS. Clone smoke of both new versions from the deep link, reloaded: counts as built, no page error; 3 Book pills. Transformations run in the UI: 12/8/7 objects, UML2Java blocked (ticket). Timer durations 25 and 5 invented. Starters copy says «nothing else attached», v2 attaches more. Detail: the discovery report.
**Prompt document name**: 2026-12-10 14:00

## 2026-12-10 — ticket: JjScript batch resolves a parent to a same-named class of another metamodel
**Ticket**: a Console JjScript batch that creates classes and then runs `X extends Y` (or a reference typed by Y) resolves Y to a class of the same name in another metamodel of the project when the batch runs in one go; the same lines run one at a time with a pause resolve correctly. Seen building book-transformations (SimpleUML, ERD, UML_MM, JavaMM share Attribute, Class, Column, Table). build-book.ts works around it line by line; BOOK_BATCH=1 reproduces it.
**Priority**: medium
**Found in**: P-2026-12-10-1400
**Detail**: docs/discovery/discovery_2026-12-10_book_projects_build.md

## 2026-12-10 — ticket: JjTL target-class check reads a feature named isAbstract as the class flag
**Ticket**: UML2Java (book Chapter 11) fails with «Cannot use abstract class 'JavaClass'» although JavaClass is concrete. In frontend/src/jjtl/executor/executor.ts, validateTargetClasses and collectTargetClassElements read `c.isAbstract` on the class proxy, and JavaClass has an attribute named isAbstract that shadows the class flag. Any target metamodel with an isAbstract feature is refused.
**Priority**: medium
**Found in**: P-2026-12-10-1400
**Detail**: docs/discovery/discovery_2026-12-10_book_projects_build.md
