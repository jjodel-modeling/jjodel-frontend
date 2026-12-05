# Prompt: an LED of the board can be bound to a dynamic class (R-DCN-70)

Prompt-ID: P-2026-12-05-0035
Chat: C-2026-12-01-2232
Request: https://claude.ai/code/session_01DQt9R4MnKEBfh2e5hR1RMG (Alfonso, 2026-12-05 00:30: «oltre agli stati o alle espressioni, devo poter selezionare anche una sottoclasse dinamica che corrisponde al suo invariante»)
Status: eseguito (2026-12-05, branch led-dynamic-class, visual GO owed)
Lane: full (two-phase in one lane: short discovery with a report, then the implementation; hard stop only if a step leaves DOVE)
Depends: R-DCN-70 and R-DCN-71 (ratified 2026-12-04 15:39), R-SIM-151; `dcn-tick-clock` on the trunk (`9481b346d`)
Front: simulator

Worktree: `/Users/alfonso/jjodel-w-ledclass`, branch `led-dynamic-class`, created from the trunk at the commit of this prompt. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`, the last entries of `docs/log-inbox/dcn.md` and `docs/log-inbox/dcn-tick-clock.md`, and R-DCN-69..71 and R-SIM-151 in `docs/decisions.md`.

## COSA

In the board editor (`frontend/src/components/editor-v2/sim/SimBoardEditor.tsx`), an LED's «Binding» offers «A state is marked» and «Expression over σ». On a DCN model add a third choice, **«A dynamic class»**: a picker, object first, then one of the dynamic classes of that object's static class grouped by viewpoint (`V::D`). The LED is on exactly when the object is classified in that dynamic class, that is when the class invariant holds (R-DCN-70). In an `ambiguous` configuration two LEDs bound to two classes of the same viewpoint are both on, by design.

Design constraints:

1. **No new evaluation path.** The binding is stored as an expression binding over the existing classification accessor `o.in(V::D)` (R-DCN-7), so the LED is evaluated by the code that already evaluates expression bindings. Keep a marker in the stored binding (for instance a `source: 'class'` field, additive and optional) so the editor reopens the picker and not the text field. Do not implement R-DCN-71's bare `o.D` syntax in JjEL in this lane; if the existing accessor cannot be used from a board binding, stop and report why.
2. **Shown only where it makes sense.** The choice appears only when the model is a DCN model (the same test the board uses to offer `dcn-tick`). Objects without dynamic classes are not offered.
3. **Readable.** The collapsed row and the «Reads state» line show `ns · Aspect::Green` (object, viewpoint, class), not the raw expression. A binding whose object or class no longer exists shows `(missing)`, as other stale bindings do.
4. **nuXmv column.** Show the DEFINE that the exporter uses for that classification (R-DCN-2), or the same wording the column uses for other expression bindings; never a dash for a valid binding.
5. **Persistence additive.** No migration; existing state and expression bindings unchanged.

## DOVE

`frontend/src/components/editor-v2/sim/SimBoardEditor.tsx`, `simBoard.ts`, `simBridge.ts` (only if the list of objects and dynamic classes of the run must be exposed there), their tests under `frontend/src/components/editor-v2/sim/__tests__/`, the discovery report, `docs/log-inbox/dcn-tick-clock.md` (append), this prompt's `Status:` line. Nothing in `src/model/simulation/dcn/` or the JjEL parser. If another file must change, stop and say which and why.

## COME

1. Discovery, read-only, then the report `docs/discovery/discovery_2026-12-05_led_dynamic_class_binding.md` (mandatory: path `docs/discovery/`, naming `discovery_<YYYY-MM-DD>_<description>.md`): how LED bindings are stored and evaluated, how the editor knows a DCN model, where the run's objects and dynamic classes can be read, whether `o.in(V::D)` evaluates in a board binding context, what the nuXmv column shows for an expression binding. Commit it.
2. If everything stays in DOVE, implement without stopping. Grep before introducing any new identifier (field name, CSS class, label).
3. Tests: the picker lists objects and `V::D` classes of a DCN model and nothing on a non-DCN model; the stored binding round-trips; the LED is on in a state classified in D and off otherwise; two LEDs on two classes of the same viewpoint are both on in an ambiguous state; a stale binding shows `(missing)`.
4. Live check on a dev server of the worktree (a port outside 3000, 3001, 3003): the drone (`~/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel`, ranged) and the crossing; Reset, bind an LED to `ns · Aspect::Green` on the crossing, step until it turns on. Crops of the LED row in the editor and of the board after the step into `~/.jjodel-lanes/P-2026-12-05-0035/crops/`. Stop the dev server at the end.
5. Gates, one at a time: `npm run typecheck`, the tests of `src/components/editor-v2/sim`, `npm run build`, `npm run check:docs` (reds that predate the branch are recorded, not fixed).
6. Status flip, log entry, commit, exit. No merge; the visual GO is Alfonso's.

Commit after each step that changes files. `git add <specific files>`, never `git add .`. Commit messages in English, conventional type, one line. No em dashes in code, labels, comments or docs.

## RIFERIMENTI

- `docs/ratifiche/claude_2026-12-04_memo_proposta_dcn_tick_clock_class_predicates.md` part B
- `docs/decisions.md`: R-DCN-2, R-DCN-7, R-DCN-69..71, R-SIM-151
- Lane P-2026-12-04-1945 (`dcn-tick-clock`): how the board learns it is on a DCN run

## Amendment (2026-12-05 00:48, chat C-2026-12-01-2232, RC-21)

Approved as the lane recommended after the discovery: `frontend/src/components/editor-v2/sim/simBoardFace.ts` joins DOVE, `readExpr` only, binding through `bindDcn` as `dcnCoherence.ts` does; Petri runs unchanged (a test shows it). No marker in the stored binding: the editor recognises text of the form `<o>.in(<V>::<D>)` and reopens the picker; `boardCodec.ts` stays untouched.
