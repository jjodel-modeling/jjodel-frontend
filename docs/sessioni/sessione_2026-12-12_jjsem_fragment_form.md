# Chat C-2026-12-10-2336, second part: EBNF suffix rule and the fragment form of JjSem (2026-12-11 13:11 to 2026-12-12 02:30)

Session https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ. Fronts `object-layer` (JjSem) and `codegen` (EBNF). Design discussion with Alfonso on 2026-12-11 afternoon, then `/lane auto` from 2026-12-12 00:30 (his words: decidi tu in /lane auto; poi procedi in /lane auto). First part of this chat: `docs/sessioni/sessione_2026-12-11_jjsem_fragments.md`.

## State at the end

- Trunk `alfonso-frontend-jjtl` at `907bca3cc` plus this checkpoint. Origin at `0936e3172` (pushed by the chat at 00:29 on Alfonso's yes). Everything after it waits for a new yes.
- On the trunk since the first part: R-TXT-116 and R-TXT-117 (the suffix `_` of the EBNF dialect), the discovery of the fragment form, slices S1 (parser) and S2 (desugaring) of the form, rows R-OPS-25..36.
- The plan stops here: slice S3 waits for Alfonso's ratification of R-OPS-30.
- Worktrees to remove at the next cleanup, on his request: `~/jjodel-w-jjsemlabels`, `-jjsemfragview`, `-ebnfidentity`, `-ebnfanchors`, `-rtxtregistry`, `-ebnfsuffix`, `-ebnfalias`, `-jjsemform`, `-jjsemparse`, `-jjsemdesugar`.
- Design canvas https://claude.ai/artifact/AXx37Ntzr4DQrLsvksSUUW: two artboards added at y=1240 for the explicit condition (A, the expression as a position; B, an evaluation node inside the position's step), with UML initial and final symbols. The older artboards and the app's Fragments view still show the letters I and T. Not checked visually by the chat.

## Decisions

- Alfonso, 2026-12-11 18:39 to 18:42 (R-TXT-116): in the EBNF dialect a rule name ending in `_` is a choice rule (an abstract class) and only that; `_` on a rule with terminals or assignments is an error, and a pure choice without `_` is an error too. He confirmed the second case knowing his own first Tiny grammar used it.
- Chat on his delegation, provisional (R-TXT-117): an alias `A ::= B` and an expression rule also need `_`. Measured: `Expr` without it gave a class named `Exp`. R-TXT-74 (keep aliases of published grammars) is not implemented; the error stays until the lossless parser exists, then it becomes alias fusion.
- Premises of the fragment form, agreed with Alfonso on 2026-12-11 (F1..F9): fragments are sugar over the rule and attr core, one style per class; one anonymous initial and an implicit anonymous final, so `next` and `entry` disappear; named exits (`break`, `continue`) caught by an ancestor, resolved statically; `initial` and `final` reserved, `entry` and `exit` free (they keep the UML meaning of actions); a computed target as escape hatch; slots read from the containment features of the metamodel; the condition drawn, option B by default and A available; UML state machine symbols for initial and final, no box for the outside; the card is an editor and the text stays the source. Out of the first version: `finally`, procedure return, multiple entries.
- Chat on his delegation, provisional (R-OPS-25..35, he keeps a veto): the answers to the twelve questions of the discovery, as recommended. Owner equations as a core extension in S6; the initial may be omitted on a position class; a single slot must be wired, an unwired slot is an error; B is drawn as a pill and not as a diamond; editing renumbers rules in v1; layout automatic in v1; inheritance of fragments by source; a many-valued feature is a list slot only when typed by the control class; option A designed and not built; `finally` out.
- Alfonso, 2026-12-12 01:08 (R-OPS-36, ratified): the effect is written after `/`, as in a UML transition label; `do` belongs to JjEL.
- R-OPS-30 is a proposed amendment, not in force: R-OPS-14 would read `initial` and `final` are reserved and normative, `entry`, `exit`, `next` are free; R-OPS-17 would read fragments are editable, the text is the source, an edit is a text patch. The chat had read his go-ahead as approval; the lane held it back under RC-26, and the chat agrees. Asked to him at 01:55, no answer yet.

## Done

- **P-2026-12-11-1845, EBNF choice suffix** (R-TXT-116, merge `0936e3172`). Issue codes `choice-suffix` and `choice-unsuffixed`. Measured before: `Foo_` with terminals gave a concrete class `Foo_`; a choice without `_` gave an empty unrelated class. No forward-printed grammar violates the rule (132 texts, 200 seeds).
- **P-2026-12-12-0035, alias and expression rules** (R-TXT-117; `e117a7afe`, `12832ed9e`, `cf385399d`; merge `69ea78568`). Issue code `expr-unsuffixed`.
- **P-2026-12-12-0036, discovery of the fragment form** (`docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md`, 774 lines, merge `cce0d0548`). Syntax `fragment C x [raises E] { items }`, items `source -> target [guard] / effects`, test items `x -> test e { true -> T ; false -> T }`. Tiny in five fragments. All premises hold; the one limit is an owner that wires two slots differently, which needs owner equations. Option A on gcd2: 9 positions instead of 7, 14 steps instead of 9, configuration bound 18432 instead of 3584. Nine slices, none in the critical zone.
- **P-2026-12-12-0125, slice S1, parser** (`928ae41ae`, `783e7ca07`, `748298891`, `7fc601e6b`; merge `04c347660`). Fragment declarations with spans on every node; short form `start C p`; `pc :=` as an effect inside a fragment is an error; the new keywords are reserved by the parser and not yet coloured by Monaco. 24 parser tests, opsem 123/123, three mutations caught.
- **P-2026-12-12-0200, slice S2, desugaring, the gate** (`cf9dd0971`, `491a053f7`, `59c553993`, `e5f49d1ff`; merge `907bca3cc`). New `opsemDesugar.ts`, hooked before the check in `opsemCompile.ts` and `lintOpsem`. `tiny2.frag.opsem` and `tiny2.opsem` compile to deeply equal OlPrograms on gcd2, gcd2_free and an inline model (15 positions, 18 operations); only the line number in each operation's comment is dropped from the comparison. The nuXmv oracle passes on both texts. opsem 146/146, three mutations caught by the gate. Named exits, computed targets, inheritance and two-slot owners give a not supported yet diagnostic. `lintOpsem` still returns the parsed spec with its fragments.

## Prompts

| Prompt-ID | What | Outcome |
|---|---|---|
| P-2026-12-11-1845 | EBNF choice suffix, R-TXT-116 | done, merged `0936e3172` |
| P-2026-12-12-0035 | alias and expression rules, R-TXT-117 | done, merged `69ea78568` |
| P-2026-12-12-0036 | discovery, the fragment form of JjSem | done after one context ceiling, merged `cce0d0548` |
| P-2026-12-12-0125 | fragment form S1, parser | exited on a question (R-OPS-30), merged `04c347660` |
| P-2026-12-12-0200 | fragment form S2, desugaring | done, merged `907bca3cc` |
| P-2026-12-11-1940, P-2026-12-12-0051, -0119, -0151, -0216 | direct merges | all exited blocked on known reds, resolved by the chat |

## Open

1. Alfonso: ratify or reject R-OPS-30. S3 depends on it.
2. Alfonso: push of everything after `0936e3172`.
3. Veto open on R-OPS-25..35 and R-TXT-117, besides the items of the first part (R-OPS-21..24, the crops nobody has looked at).
4. Next slices of the fragment form, in order: S3 the Fragments view reads the form (with the origin map from generated declaration to item, as an optional field of the desugarer's result); S4 the views draw the form (initial not a static edge, the two rules of a test share an origin, dot, bull's eye, pill); S5 named exits with a `tiny3` fixture; S6 owner equations; S7 Monaco; S8a text patches, pure; S8b editing UI.
5. Two stale merge prompts in `~/.jjodel-lanes/pending/`: P-2026-12-12-0150 (first attempt refused on the Status line) and the older P-2026-12-11-0009.
6. Ticket: a quick fix for the EBNF suffix errors (no Monaco code-action provider exists).
7. EBNF later slices ratified and not prompted: block an Apply on dangling uses, widen R-TXT-94, rewrite names in the JjSem text.

## Lessons

- A discovery that commits its report section by section lost nothing at the context ceiling; the fresh session went on from the third question.
- Small slices (three to seven files) closed in 8 to 9 minutes with no ceiling.
- `lane-run merge --direct` refuses a branch whose prompt Status is not `eseguito`; a lane cannot run the status-flip skill by itself, so the prompt must authorise editing the line directly (done from S2 on).
- The S2 prompt named a fixture folder that does not exist (`fixtures/tiny2/` instead of `__tests__/fixtures/tiny2/`): check paths on the tree before writing them.
- Reds that appear only in the whole-suite run of a merge, under load: `cascade`, `ebnfDelta`, `lowerBound`, `ebnfDiagnostics`, `textDebug`. Each rerun alone was green.

## Morning of 2026-12-12 (10:25 to 11:55), added to this checkpoint

- Alfonso, 10:29 and 10:35: R-OPS-30 ratified (row updated in `13d5885ef`, pushed on his yes). Scope he asked for: the reserve covers `initial` and `final` standing alone or called; a metamodel feature of that name stays usable after a dot (`x.initial`), as do class names in another case and quoted literals. A metamodel class named exactly `initial` or `final` in lower case is not covered and not measured. Item 1 of Open above is closed.
- Alfonso, 10:48: go on in lane auto.
- **P-2026-12-12-1050, slice S3** (`09d9a3963`, `7e304bb41`, `b8b87852a`, `a20b70b02`; merge `c41f50cc9`). The desugarer returns an origin map (generated rule or arm to fragment item; the two rules of a test share one origin). `opsemFragments` reads a written fragment as written and derives the other classes as before; a mixed text is read class by class. Cross-check against the compiled program and equality with `tiny2.opsem` on gcd2, gcd2_free and the inline model (the only difference is the attribute name, `final` for `next`). Optional fields `written`, `tests`, `unsupported` on a fragment and `test` on an edge, type `OpsemFragTest`. opsem 165/165, three mutations caught.
- **P-2026-12-12-1110, slice S4** (`a218e7a94`, `7d5da1738`, `3f7a98980`, `6deceb6f1`, `3693142b1`; merge `443cce4f3`; one context ceiling). The view goes through `lintOpsem`, so a fragment text renders (before, it showed the does-not-check message). Model view: no dashed self-loop from the generated `initial`. Fragments view: filled dot for the initial and bull's eye for the final on every card, derived ones included; on a written fragment a pill with the test text, an unarrowed line from the position, arcs labelled with the rule number and `true` or `false`. New helper `frontend/src/codegen/textual/ui/opsemFragLayout.ts` with its test. New classes `opsem-graph__initial`, `__final`, `__final-ring`, `__final-dot`, `__test`, `__test-text`, `__edge--test`, `__unsupported`; `opsem-frag__exit-mark` is unused and kept with a TODO cleanup. Probe in the app green on both texts at two widths; 197 tests in opsem and ui.
- Direct merges P-2026-12-12-1101 and -1139 exited blocked on known reds and load timeouts, resolved by the chat.

Open after the morning:

1. Nobody has looked at the S4 crops: `docs/discovery/crops/jjsem_fragment_form_*.png` (five cards, the Model view, the While card on `tiny2.opsem`). The chat cannot view images; its GO rests on the DOM measures of the probe.
2. On a fragment text the tooltips of the Model view show no rule span and no guard: `opsemGraph` reads the generated rules. Pass the origin map to it in S5.
3. The demo project still holds the rule text; a fragment text must be pasted into its Semantics to see the pill in the app.
4. Next slices: S5 named exits with a `tiny3` fixture, S6 owner equations, S7 Monaco, S8a text patches, S8b editing UI. Start them from a fresh chat.
5. Veto still open on R-OPS-25..35 and R-TXT-117. Worktrees to add to the cleanup list: `~/jjodel-w-jjsemread`, `~/jjodel-w-jjsemdraw`.
