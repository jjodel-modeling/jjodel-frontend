# Prompt for Claude Code: JjSem, the Fragments view opens in seconds

Prompt-ID: P-2026-12-20-0055
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-20 · lane object-layer · db3a6a1ed, 2a3e51405, bf5475146, 229d6b30d, 152e5303e, 9209b2176 · verifica visiva in attesa (drawing and run probes ALL GREEN, crops compared by the agent; Alfonso not yet)
Lane: full (single phase: the chat made the discovery, figures below)
Front: object-layer
Depends: P-2026-12-18-1555, P-2026-12-18-2335, R-OPS-90..94
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-20 00:42 («quando voglio visualizzare i frammenti in sematinca ce qualcosa che ne ritarda pesantemente la visualizzazione»). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-fragslow`, branch `jjsem-fragments-open-slow`, cut from the trunk at `8b2ba17e7`; this prompt is its next commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone.

Every reply opens with `[P-2026-12-20-0055 · session <id>]`; the final message ends with `Outcome: done | hard-stop | question | blocked`. No subagents, no background tasks, no push, no merge. Never `git add .`. Dev server never on 3000, 3001, 3003. Read functions, not whole files above 400 lines. Commit after every step.

## The defect, measured in the browser (headless Chromium, idle Mac, 2026-12-20)

| | click to cards | long tasks |
|---|---|---|
| Pascal-0, first opening | 8.0 s | 7.7 s + 8.5 s |
| Pascal-0, opened again | 18.4 s | 10.1 s + 8.2 s |
| Pascal-0 open, a store change that has nothing to do with the language | | 8.5 s |
| tiny4 in the rules form, first opening | 54 s | 54 s + 67 s |

CPU profile: 99% is `getComputedTextLength` in `measureLines` (`OpsemGraphView.tsx`), called by `labelText` / `onV` / `onH` in `placeLabels` of `opsemFragRoute.ts` for every candidate place of every label, plus a little from `fragNodeWidth`. The search itself (`astar`) is 20 to 500 ms. The figures of the earlier lanes (268 ms at most) came from the test runner, where the measure is a formula. Three causes multiply:

1. the same few texts are measured thousands of times in the DOM, with no cache;
2. every card is laid out twice, because `fontsLoaded` goes from 0 to 1 even when the fonts were ready before;
3. `mm` (`TextualTab.tsx`, `metamodelGrammar(lookup, metamodelId)`) is a new object at every change of the store, so `built`, the fragments and every route are computed again, and opening the view again starts from zero.

## COSA

1. **Measure each text once.** One cache, text to width per font class, beside `measureLines`, emptied only when the fonts finish loading after a measure was taken. Same numbers as today.
2. **One layout, not two.** If the fonts are ready when the view mounts, the first layout is the only one.
3. **A change that is not of the language does not lay out again.** The fragments and their routes are kept while the semantics text, the EBNF and the part of the metamodel they read have the same content, whatever object carries it; also after Text, Model and back to Fragments. Choose the smallest change: a content key of `mm` in the view, or a module cache of the last built result. Do not change `metamodelGrammar` nor its callers. Say what the key reads and why nothing the cards show is outside it.
4. Look whether the Model view measures in the same way; if cause 1 fixes it too, good; nothing more there.

The drawing does not change: the routes of every card are the same as before, held by the existing test of identical routes and by the crops.

## DOVE

`frontend/src/codegen/textual/ui/OpsemGraphView.tsx`; `opsemFragRoute.ts` and `opsemFragDraw.ts` only if a repeated wrap costs more than 20 ms once the cache is in; their tests; `frontend/scripts/probe/jjsem-fragment-drawing-probe.ts` (a timing check); `docs/decisions.md` (one new row, next free R-OPS number), `docs/log-inbox/object-layer.md`, the Status of this prompt. `TextualTab.tsx`: no. Any other file: stop and ask.

## COME

`frontend/scripts/probe/_tmp_slow-probe.ts` (gitignored, made by the chat) gives the table above: run it with `node ~/jjodel-release/frontend/scripts/lane-run.mjs probe ~/jjodel-w-fragslow <file> --port 3772`; the log is in `~/.jjodel-lanes/probe-<date>/`. Do NOT run it before the fix (the tiny4 part takes over ten minutes); do not commit it. Put in the committed probe a check that fails on the old code: the sum of the long tasks from the click to the cards, and the count of `getComputedTextLength` calls (wrap the prototype in the page).

## Acceptance (in the browser, dev server, idle)

1. Pascal-0: first opening with no long task above 400 ms, total under 600 ms; opened again under 150 ms; a store change not of the language: no card laid out again.
2. tiny4 rules form: first opening under 2.5 s in all, the routing budget included.
3. `getComputedTextLength`: at most one call per distinct text and class.
4. Editing a card, Undo, and a change of the metamodel (a class or a reference renamed) still redraw what they must: the drawing probe and the run probe all green, 0 page errors, crops unchanged but for antialiasing.
5. Tests of `src/codegen/textual` and `src/model/opsem`, typecheck, build, check:scripts green (known reds: five of `requiredRepeats`; Check B of check:docs).

## Final message

The table before and after, the content key, commits, what was not verified. Under 40 lines.
