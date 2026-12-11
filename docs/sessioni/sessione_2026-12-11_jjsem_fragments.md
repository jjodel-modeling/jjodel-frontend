# Chat C-2026-12-10-2336: JjSem labels and Fragments, EBNF rename identity (2026-12-10 23:36 to 2026-12-11 02:00)

Session https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ. Fronts `object-layer` (JjSem) and `codegen` (EBNF). Lanes in `/lane auto`, Alfonso away from 23:47 («procedi fino a chiusura»), back once at 00:17.

## State at the end

- Trunk `alfonso-frontend-jjtl` at `d2f90c385` plus this checkpoint commit. Origin at `4f2a848a0` (pushed by the chat at 23:47 on Alfonso's yes); 33 commits ahead before this checkpoint, none pushed. The range also holds another chat's merge (`6a0842f9f`, node-local-repair, C-2026-12-10-1316).
- On the trunk: the Model view label fix, the Fragments view of a JjSem semantics (slice 2), the EBNF identity discovery and its Phase 2 slice 1, 32 registry rows.
- Worktrees to remove at the next cleanup: `~/jjodel-w-jjsemlabels`, `~/jjodel-w-jjsemfragview`, `~/jjodel-w-ebnfidentity`, `~/jjodel-w-ebnfanchors`, `~/jjodel-w-rtxtregistry`. Removed on Alfonso's request at 23:40: `~/jjodel-w-jjsemfrag`, `~/jjodel-w-jjsemmodel`.

## Decisions

- Chat, 2026-12-10 23:40, provisional (R-OPS-21): the residue on a Model view edge drops double negation and nothing else; `opsemDynInfix` stays the faithful printer. On gcd2 the edge to `done` reads `a == b`.
- Chat, 23:40: P-2026-12-05-2330 superseded by P-2026-12-10-2352. The state-based delta it asked to evaluate had landed on 2026-12-08 (`ebnfDelta.ts`, R-TXT-98); only identity on a rename, anchors and co-evolution were still open.
- Chat, 23:40: labels before Fragments (both touch `OpsemGraphView.tsx`), in two lanes.
- Alfonso, 2026-12-11 00:17 «Ok alle raccomandazioni»: the seven recommendations of the EBNF identity discovery, registered as R-TXT-109..115 (rename evidence from a token comparison of stored and edited text; a swap is two renames; block an Apply on dangling uses; R-TXT-94 widened, R-TXT-112 amends it; JjSem names rewritten on a rename; a replace that looks like a rename; the registry rows). The same answer covers the width-capped Fit of the Model view (scale 0.73 at a 600 px column), which replaced the floor of 1.
- Chat, provisional (R-OPS-22..24): a fragment per concrete class conforming to the control class and a frame per other owner of control-typed containments, exits wired by the owner's fragment; what the symbolic evaluator cannot decide is a ghost node; a card shows its rule lines, numbered, and links to attribute equations wait for spans on `attr`.
- Lane choices on Fragments, open to veto: numerals on solid edges are the global rule numbers; an exit is always abstract, so composition reports an error for a semantics where a subclass overrides the attribute.
- Registry: R-TXT-72..83 registered as provisional (the sources ratify the principles only), R-TXT-84..89 ratified 2026-12-06, R-TXT-90..96 ratified 2026-12-08 22:26; R-TXT-71 has no source and no row.

## Done

- **P-2026-12-10-2350, Model view labels** (`3b645b8f4`, merge `28d03fb48`). Measured: glyphs are narrower than the reserved box, so the clip was Fit's floor of 1; every label sat on its own edge. Now label boxes are measured, labels sit beside their edge in their own layer (class `opsem-graph__tag`, `data-edge`), curves pass through every dagre point, Fit is capped by the width. After: no label crossed by a path, all inside.
- **P-2026-12-10-2352, discovery** `docs/discovery/discovery_2026-12-10_ebnf_delta_identity.md` (`fa51a43cc`, merge `d43a25f8c`). The match by name and structure turns several renames into a deletion plus an addition (a class deletion removes the references typed by it and their values), pairs swaps wrongly, and a rename breaks the JjSem text with no confirmation.
- **P-2026-12-10-2351, Fragments view, slice 2** (`755f2d62f`, `02f7f2278`, `cde4be18e`, merge `d2f90c385`). `opsemFragments.ts` with the composition; the Tiny table exact; the cross-check against `opsemGraph` green on gcd2, gcd2_free, an inline program (empty blocks, a block of three, a while inside an if) and a variant with overlapping owner arms; four mutations killed. The view: cards per fragment with rule lines, selector entry enabled in both hosts.
- **P-2026-12-11-0041, registry rows** (`d8b6b76d3`, merge `52f55f8bd`): R-TXT-72..96 and R-TXT-109..115.
- **P-2026-12-11-0030, EBNF rename identity, Phase 2 slice 1** (`54d6ccaa1`, `7c7d816e0`, `472a3de8e`, merge `950af50ae`). `ebnfAnchors.ts` aligns rules first, then compares tokens inside each pair; `ebnfDelta` takes the evidence pairs before its own match and shows a tie as a preview row; `applyEbnf` renames in two passes through temporary names and reads each name back. Probe in the app: While to Loop keeps the id; a swap of two rule heads leaves each id with the other name; a head-only rename keeps id and features. Outside the letter of the prompt: `planEbnf` and `applyDeltaSets` also changed.
- Chat fix `20a70b064`: the R-OPS-21 row header carried free text and broke `docs-digest`; restored to the standard fields.

## Prompts

| Prompt-ID | What | Outcome |
|---|---|---|
| P-2026-12-10-2350 | Model view labels, R-OPS-21 | done, merged `28d03fb48` |
| P-2026-12-10-2351 | Fragments view, slice 2 | done after two context ceilings, merged `d2f90c385` |
| P-2026-12-10-2352 | discovery, identity and co-evolution on an EBNF Apply | done after one context ceiling, merged `d43a25f8c` |
| P-2026-12-11-0030 | EBNF rename identity, slice 1 | done after one context ceiling, merged `950af50ae` |
| P-2026-12-11-0041 | registry rows R-TXT-72..96, 109..115 | done (light tier, 2 min), merged `52f55f8bd` |
| P-2026-12-05-2330 | discovery, delta from EBNF text to metamodel | superseded by P-2026-12-10-2352 |
| P-2026-12-11-0010, -0022, -0122, -0136, -0149 | direct merges | all exited blocked on known reds, resolved by the chat |

## Open

1. Nobody has looked at the crops: `docs/discovery/crops/jjsem_model_labels_*.png` and `jjsem_fragments_view_*.png`. The chat could not view images; its GO rests on DOM measures and tests.
2. Veto still open on R-OPS-21..24, on the two lane choices on Fragments and on superseding P-2026-12-05-2330.
3. Fragments and Model hide the editor, so the mark a hovered rule puts in the text is out of sight. Ticket open for spans on `attr` declarations (links from dashed edges to their equations, as the mockup shows).
4. EBNF next slices, ratified and not yet prompted: block an Apply on dangling uses (a head-only rename leaves a phantom class from the use left in another rule, seen in the probe), widen R-TXT-94, rewrite names in the JjSem text. A rename that stops midway leaves the earlier renames in place, inside the same undo step.
5. Reds on the trunk: `ebnfInverse.test.ts` on seed 133 (new ticket), `dataManagerPicker`, `dcnToEsm`; `cascade`, `ebnfDelta`, `lowerBound` time out in the whole-suite run (`ebnfDelta` alone takes 90 s). `check:docs` B and E.
6. A duplicate merge prompt, P-2026-12-11-0009, sits in `~/.jjodel-lanes/pending/`, never launched.

## Lessons

- Three of the four code and discovery lanes hit the context ceiling, 2351 twice (the second time looping on one probe crop). A binding line added under `## Decisions taken` before sealing redirected the fresh session.
- `lane-run handoff` refused a `## Evidence` heading with a suffix again (ticket #1119).
- A registry row header takes only the standard fields, and `verified:` only `agent`, `none` or `probe`.
- Another chat's merge took a Prompt-ID this chat had written into two prompts minutes earlier (P-2026-12-11-0031): check the ID again at launch.
- A direct merge runs the whole vitest, about 9 minutes, with load averages of 30 to 70; every one of the five merges exited blocked on timeouts and pre-existing reds. 27 polls in the session.
