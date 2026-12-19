# Chat C-2026-12-16-1112, third part: the visual syntax of the JjSem fragments (2026-12-17 22:36 to 2026-12-19 22:00)

Front `object-layer` (JjSem). Alfonso asked to rethink the visual syntax of the fragments, in a form as close as possible to extended state machines. Designed with him on a canvas one point at a time (https://claude.ai/artifact/XcYCNqfs9jR73aS3bwNbvT, static copy in `docs/design/jjsem-fragments-visual/`), then built by lanes and merged with his yes. Next theme, in a new chat: static semantics.

## State at the end

- Trunk and origin `alfonso-frontend-jjtl` at `8cfec0430` before this checkpoint commit. No lane of this chat is running.
- The whole mockup is in the app: the fragment cards drawn and edited in the new notation, the EBNF rule in the band, and the run shown inside the fragments.

## The notation (R-OPS-73 to R-OPS-80, ratified by Alfonso 2026-12-17)

White node: what is done (`eval(w.cond)`, `a.target.[value] := eval(a.value)`). Grey node with two joined circles: a part that runs its own fragment; a list is one grey node with `0..*` or `1..*`. An arc with no label: the node has finished. Outcomes `true` and `false` without brackets; guards `[g]`, effects `/ e`, `[else]`. If: `true`, `false & i.else != null`, `false & i.else = null`. A small empty circle is a connector, drawing only: its arcs leave the part before it. Band: the EBNF rule, `extends Stmt` or `frame`, `variable f.[limit]`. During a run: the open constructs side by side, one filled node, open parts with an accent border, the arcs of the current turn in the accent, `2 of 5`, the piece of program in the band, the path above, the last three cards.

## Done

| What | Prompt | Merge |
|---|---|---|
| Discovery: fragments as extended state machines (slices B0 to C1) | P-2026-12-17-2347 | P-2026-12-18-0811 |
| A Compound is its list: `initial -> c.stmts` (R-OPS-81) | P-2026-12-17-2346 | P-2026-12-18-0902 |
| `else` of an optional slot drawn in the rules form (R-OPS-82) | P-2026-12-18-0815 | P-2026-12-18-0839 |
| Guards, effects and `[else]` on arcs out of a part; For without `f.[active]` (R-OPS-83..85) | P-2026-12-18-0816 | P-2026-12-18-1106 |
| A breakpoint on a For stops at every turn (R-OPS-86, 87) | P-2026-12-18-1350 | P-2026-12-18-1415 |
| EBNF band on each card (R-OPS-88, 89) | P-2026-12-18-1351 | `d528482fd` (P-2026-12-18-1548) |
| Router of the fragments, pure module `opsemFragRoute.ts` (R-OPS-90, 91) | P-2026-12-18-1352 | `e71a64973` (P-2026-12-18-1623) |
| New drawing, editable from the card (R-OPS-92..94) | P-2026-12-18-1555, P-2026-12-18-2335 | `a3420b2a8` (P-2026-12-19-0011) |
| One colour for every arc (R-OPS-53 amended) | P-2026-12-19-0705 | `5ed04527f` (P-2026-12-19-0722) |
| The run inside the fragments, `opsemFragRun.ts` (R-OPS-95..100) | P-2026-12-19-1342, P-2026-12-19-1415 | `b396fe056` (P-2026-12-19-1547) |

Measured: goldbach ends in 710 steps (825 before); over its 711 positions exactly one node is current and it is the statement the Text tab marks; one step of the run view takes about 140 ms in the browser (median), 250 ms at most; no fragment card takes more than 268 ms to route, idle.

## Decisions on earlier rows

Alfonso, 2026-12-18 23:04 («decidi tu») and 23:05 («si»): R-OPS-24, 28, 54, 70 retired, R-OPS-14 and 52 amended (solid arcs on the cards, no rule numeral, tooltip instead). 2026-12-19 07:03 («Si»): R-OPS-53 amended. R-OPS-57 and 62 stay. Provisional with his veto: R-OPS-81..100.

## Next: static semantics

Set aside by R-OPS-80 until the visual language was settled; it is settled now. Open question to start from: how a language written with EBNF and JjSem says its static conditions (the condition of an If is boolean, the two sides of an assignment agree, a variable is declared), and where a violation is shown before a run. Known so far: JjSem has no type check of guards, tests and effects (open since 2026-12-13); expressions are read by `eval` equations; Montages (Kutter and Pierantonio, JUCS 1997) puts a `condition` beside each construct, and Alfonso recognised it as the static semantics (2026-12-17 22:56). Start with a discussion and a mockup on Pascal-0, one point at a time, then a read-only discovery.

## Open

1. Veto of Alfonso on the provisional rows above and on R-OPS-63..72, R-TXT-128..130.
2. In the rules form the cards are crowded: `Program` of tiny4 is 5285 px wide with 4 defects (price of the routing budget). Written fragments are clean.
3. The run view was measured on goldbach only, in light mode; in a pane under about 1000 px the outer cards slide out on the left.
4. `fragmentLayout` (the old dagre layout of the cards) is still in the code, marked `TODO: cleanup`: 26 old tests call it.
5. Type of a slot in its node (`i.then : Stmt`): proposed by the chat, not decided.
6. Seen in the app: the first declared variable (`k`) is last; red «not LL(1)» lines over a grammar that works. Subset not covered: `downto`, `var a, b:`, `case`, arrays. Tickets of the section below still stand.
7. Worktrees of this chat to remove on Alfonso's word, branches kept: `~/jjodel-w-compound`, `-fragesm`, `-elsedrawn`, `-partexit`, `-bpturn`, `-fragband`, `-fragroute`, `-fragdraw`, `-fragrun`.
8. A `trace-monitor.ts` process (pid 30714, started around 2026-12-13) was using up to 78% of a core on 2026-12-19. Not started by this chat, not stopped.

## Lessons

- The Mac asleep stops lanes and merges; they resume by themselves, but a suite run across the sleep fills with timeouts. Before closing a merge, the reds called inherited were rerun alone at low load: only `requiredRepeats` (5 tests) is a real red.
- A lane that stops with `question` after the context ceiling can be neither resumed nor handed off: a new Prompt-ID on the same worktree is the way.
- A lane that draws is checked by looking at its crops beside the mockup: the first router had zero measured defects and arrows off centre.
- Two parallel lanes took the same R-OPS numbers twice: the prompt must reserve them.
