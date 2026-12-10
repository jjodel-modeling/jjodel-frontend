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
