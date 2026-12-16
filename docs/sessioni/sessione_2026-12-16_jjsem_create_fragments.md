# Chat C-2026-12-16-1112: JjSem, Create fragments and the To complete list (2026-12-16 09:56 to 16:20)

Front `object-layer` (JjSem). Opened by Alfonso's questions on a visual editor for the fragments (09:56) and on deriving their list from the EBNF (09:58). `/lane auto` on his «si» of 11:10; pushes authorised at 11:40 («procedi anche con il push») and at 13:16 («si», second lane with merge and push). Repo copy: `docs/sessioni/sessione_2026-12-16_jjsem_create_fragments.md`.

## State at the end

- Trunk and origin at `145d7e93c` before this checkpoint commit. No lane of this chat is running.
- On an empty semantics the Fragments view offers the candidate control classes and one button, Create fragments. It writes `control K`, `start F f` when there is exactly one frame, and every empty fragment, as one undo step. Every card draws all its slots and lists under To complete the lines still to write.

## Done

| Lane | Prompt | Merge | Closure |
|---|---|---|---|
| Create fragments (discovery `docs/discovery/discovery_2026-12-16_jjsem_fragment_scaffold.md`, then code) | P-2026-12-16-1112 | `690eb52d6` (P-2026-12-16-1238, blocked, resolved) | `ee6293245` |
| To complete list, missing initial arc | P-2026-12-16-1318 | `efc720afb` (P-2026-12-16-1359, green) | `1a4d9e076` |
| An arc into a list slot not wired yet keeps the card editable | P-2026-12-16-1437 | `ede381d3c` (P-2026-12-16-1453, green) | `ae9c10f0c` |
| Cmd+Z and redo on the Fragments view (slice S8b-5) | P-2026-12-16-1444 | `1fdeb26b8` (P-2026-12-16-1512, green) | `cdc1a52dd` |
| `-> final` accepted before any slot is wired | P-2026-12-16-1457 | `3d0617dfd` (P-2026-12-16-1540, green) | `145d7e93c` |

## Decisions

R-OPS-55 to R-OPS-62 ratified by Alfonso at 14:35 (`51ffeb651`). R-OPS-63 (arc into an unwired list), R-OPS-64 (undo and redo keys, closes Q2 (c) of R-OPS-41) and R-OPS-65 (`final` pending until a slot is wired) are provisional, with his veto.

- R-OPS-55 Create fragments; R-OPS-56 candidates from the metamodel, ranked undominated, recursive, more concrete classes, metamodel order; R-OPS-57 every control slot drawn; R-OPS-58 `start` written with one frame, tolerated when missing; R-OPS-59 error `fragment-no-step`; R-OPS-60 leaves named in the idle bar; R-OPS-61 error `fragment-no-initial`; R-OPS-62 the To complete list.

## Open

1. Low: a list wired to itself (`final(p.body) -> p.body`) is rightly refused, but the read-only card shows another reason than the real one (`opsemFragments.ts`). The only 4 of the 72 operations offered on a fresh tiny3 that still make a card read-only.
2. Not built: a click on an entry of the list that starts its operation.
3. Worktrees of this chat all removed, branches kept.
4. Still open from C-2026-12-12-1200: `state`, `eval` and `where` are written only in the Text view.

## Lessons

- The Prompt-ID of a prompt that waits for an answer can be taken meanwhile by another chat: P-2026-12-16-1005 was. Check it again at the launch, not only at the writing.
- The parenthesis of a provisional row holds only the date, `provisional`, `unattended` and the keyed fields, with `verified` one of agent, none, probe. The first lane put the request and `verified: test` in it and the merge blocked on `decisionsQuery` and `docsDigest`. A prompt that registers rows must give the shape and have the lane run the two tests.
- A suffix after `## Decisions taken` in the handoff refuses the automatic continuation after a ceiling.
- One trap found by hand (`initial -> p.body`) hid two more. Enumerating every operation of the edit bar on a fresh text found them at once: a UI that offers operations deserves that test from the first slice.
- osascript calls: one step each, under 25 s. A call that timed out had done all but its last test; check the state before repeating.
