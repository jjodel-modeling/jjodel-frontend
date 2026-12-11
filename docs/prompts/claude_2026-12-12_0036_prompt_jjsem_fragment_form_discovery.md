# Prompt for Claude Code: discovery, the fragment form of JjSem and its editing

Prompt-ID: P-2026-12-12-0036
Chat: C-2026-12-10-2336
Status: da eseguire
Lane: full (Phase 1 discovery, read-only)
Front: object-layer
Depends: P-2026-12-10-2351 (Fragments view, merged as d2f90c385)
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (Alfonso's words kept locally by lane-run)

## COSA

Read-only discovery. Alfonso wants to edit the fragments of a JjSem semantics the way Montages are edited (2026-12-11 13:13), with the expression of a condition explicit in the drawing (14:58). Today a fragment is a read-only projection of `rule` and `attr` declarations (R-OPS-17), and the structural flow sits in global equations (`attr next(Stmt s) = ... case s.owner of ...`), so a dashed edge of one fragment is an arm of an equation every fragment shares. Full editing needs a form of the language in which each construct declares its own flow. This discovery designs that form and says what it costs. No code.

### Premises (agreed with Alfonso in the chat on 2026-12-11, or decided by the chat on his delegation of 2026-12-12 00:30; evaluate them, and say so where the code argues against one)

- F1. The fragment form is sugar over the core. `rule` and `attr` stay the kernel that compiles to OL; a fragment generates core declarations. One style per metaclass: a class has a fragment or hand-written rules, never both.
- F2. One anonymous initial per fragment, always. One anonymous final by default, implicit: nothing names where it leads, the owner wires it. `next` and `entry` disappear from a semantics written in fragments.
- F3. Named exit points for constructs that end in more than one way (`break`, `continue`). A construct declares the exits it has; a fragment declares the ones it catches from its children and where they go; a construct that does not catch lets them pass. Resolution is static, per instance, by walking the owners, as the composition of `opsemFragments.ts` already walks them. Two checks: on the language, a warning for containment paths where an exit can go uncaught; on a program, an error.
- F4. `initial` and `final` become reserved words (`initial(x)`, `final(x)`), usable in hand-written rules and in computed targets. This amends R-OPS-14 («no name normative»). `entry` and `exit` stay free.
- F5. Escape hatch: an arc may target a core expression instead of a node (`initial(g.target)` for a goto). It is the ghost node of R-OPS-23, edited as text.
- F6. Slots are read from the metamodel: a containment feature typed by a control class is a slot when single-valued and a list when many-valued. The card of a class starts with its slots, its initial and its final.
- F7. The condition is drawn. Default (option B): an evaluation node attached to the position, evaluated inside that position's step, with `true` and `false` on its outgoing arcs; it compiles to the two guarded rules of today and must be drawn so that nobody takes it for a position. Option A stays available: the expression is a position of its own when the language declares expressions as control elements. Tiny stays in B.
- F8. Notation: the initial and final of UML state machines (filled dot, bull's eye), no box for the outside.
- F9. Editing: the card is an editor and the text stays the source; an edit of the graph is a patch of the text. This amends R-OPS-17.

Mockups (not reachable from a lane): fragments with a dashed card per class; an initial dot with an arc into the position; slots as plain boxes; in B a pill `w.cond` joined to the position `w` by a thin line, arcs `true` to `w.body` and `false` to the final, the body's exit back to `w`; in A two positions, `w.cond` writing a value and `w` deciding on it.

### Questions

1. **Syntax.** Propose the concrete syntax of the fragment form, as an extension of the grammar `opsemParse.ts` reads. Write the whole Tiny semantics (`fixtures/tiny2/tiny2.opsem`) in it. Keywords, how an arc, a guard, an effect, a catch and a computed target are written, how a list slot is written.
2. **Desugaring.** For each construct of the form, the core declarations it generates. Show that Tiny in fragments desugars to declarations that compile to the same `OlProgram` as `tiny2.opsem` (same positions, operations, guards, writes). Worked by hand is the floor; a scratch test that builds the desugared text by hand and compares compile results is better, provided it is deleted before the commit. How `final(child)` is represented in the core (a generated attribute with one arm per owning fragment?), and what a hand-written class inside a fragment-style owner, and the reverse, must write.
3. **Lists.** Is sequential flow through a list slot implicit (each element's final to the next element's initial, the last one's final out of the slot, an empty list passed through), with only deviations written? Compare with writing it out, on `Block` and on the `Program` frame.
4. **Named exits.** Declaration, catch, propagation and the two checks, worked on Tiny extended on paper with `break` and `continue` (grammar lines and fragments, no code). What `finally` would need (state for the pending exit) and why it is out of a first version. Where the propagation meets the composition of `opsemFragments.ts`.
5. **The evaluation node.** Which expressions qualify for B (what «pure» means against the `eval` equations and `opsemCheck.ts`), how a language opts into A, and what A costs on gcd2 (positions, state variables, steps), measured or worked. How the Model view and a run should show a B node, given that `pc` never rests on it.
6. **Editing as text patches.** The list of edit operations (add, retarget, delete an arc; edit a guard or an effect; add a catch; add a computed target) and for each the text patch it is, with what the parser must keep to make it possible (spans on which declarations; the ticket on `attr` spans). Comments, order and layout written by hand must survive. Where node positions live: automatic layout only, or stored (in the text as annotations, or beside it), with the cost of each.
7. **Sharing.** How wiring common to many container constructs is written once (fragments on abstract classes, inherited?), and how that meets «rules apply to every conforming instance, equations to the most specific» (`opsemCompile.ts`).
8. **Code.** What is reused and what changes in `opsemTypes.ts`, `opsemParse.ts`, `opsemCheck.ts`, `opsemCompile.ts`, `opsemFragments.ts` (today it derives fragments from equations; with the form it reads them), `opsemGraph.ts`, `OpsemGraphView.tsx`, `TextualTab.tsx`, the Monaco language of JjSem. A plan in slices of fewer than ten files each, in order, with the test that closes each slice. Critical zone: confirm none.
9. **Risks and questions for Alfonso**, each with a `Recommended:`.

## DOVE

Read only. Starting points (confirm; list every file read with path and line ranges): `frontend/src/model/opsem/` (all modules and the tests of `opsemFragments` and `opsemGraph`), `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, the `SemanticsEditor` part of `ui/TextualTab.tsx` (grep windows), `docs/discovery/discovery_2026-12-10_jjsem_fragments_view.md`, `docs/decisions.md` R-OPS-1..24, `docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md`.

Write exactly one file: `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md`. It opens with `## 0. Answer in brief`, tags every claim as read, measured or worked, and carries the proposed syntax and the Tiny rewrite in full.

## COME

- Read `CLAUDE.md` and `docs/claude-code-log.md` first.
- Write the report as you go: commit its skeleton with §0 empty after the first reading, then commit after each question answered (`git add` of the report only). Earlier lanes on this front hit the context ceiling with nothing written; a report in commits survives it.
- No subagents, no background tasks. No edits outside the report, the log entry and the Status lines. Final commit subject: `docs(discovery): the fragment form of JjSem and its editing (P-2026-12-12-0036)`. Hard stop after it: Phase 2 needs new prompts.
- Seal a handoff before the context ceiling, with the headings `## Decisions taken` and `## Evidence` exactly (no suffix), saying which questions are answered in the committed report.
- Final line: `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-10_jjsem_fragments_view.md` (§3, §4); `docs/decisions.md` R-OPS-13..24; `frontend/src/model/opsem/__tests__/fixtures/tiny2/` (`tiny2.opsem`, `tiny2.ebnf`, `gcd2.tiny`); Kutter and Pierantonio, Montages, as the precedent for per-construct control-flow fragments.
