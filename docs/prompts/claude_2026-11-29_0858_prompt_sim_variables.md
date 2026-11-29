# Variables declared as model objects: domain-text parser and the variable roles (R-SIM-148)

Prompt-ID: P-2026-11-29-0858
Chat: C-2026-10-10-1620
Request: https://claude.ai/code/session_01CjZSPxRbbXhjGTtAKkf96c
Front: simulator
Lane: full (slices S3 and S4 of P-2026-11-28-2245)
Depends: none
Status: da eseguire

Protocollo: docs/PROTOCOL.md (clausole P1..P16 applicabili, tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-simvars`, branch `sim-variables`, created from the trunk commit that adds this file, `frontend/node_modules`
symlinked (P14). Before anything else, check four things. `pwd` is the worktree. The branch is `sim-variables`. `git status` is
clean. `git log -1 --format=%H` equals `git log -1 --format=%H -- <this prompt file>`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-11-29-0858 · session <id>]`. Every final message ends with
`Outcome: done | hard-stop | question | blocked`. Every question with a recommendation carries `Recommended: <one line>`.
Do not touch the `Status` line. The previous lane of this front hit the context ceiling every 9 to 15 minutes: read only
the lines each step needs (the report sections named below, `grep -n` before `sed -n`), and commit S3 before starting S4,
so a context stop leaves a usable handoff.

## COSA

Slices S3 and S4 of `docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md` §6, as R-SIM-148 fixes them. Read the row in
`docs/decisions.md` and §1.1 to §1.5 of the report first; the row wins where the report's draft differs.

1. **S3, domain-text parser.** A pure function, beside `stateAttributesCodec.ts` (a sibling module, or exported from it),
   that reads the domain text of encoding (i): `boolean`, `m..n` with integers `m <= n`, `{A, B}` with distinct
   identifiers. It returns the same domain value that `domainOf` produces today, or a typed failure. It rejects
   `word`, reals, unbounded ranges, an empty enumeration and malformed text. It prints back to the text the board
   already prints (`simBoard.ts:488-495`): parse then print is the identity on the accepted forms.
2. **S4, the variable roles.** Class role `variable` (`simVariable`) with `variableDomain` (`simVariableDomain`) and
   `variableInitial` (`simVariableInitial`) in `roleCatalog.ts`. Each instance of the bound metaclass is a model
   global: name = the instance's `name`, domain = the S3 parse of the domain slot, initial = a JjEL literal through
   `parseInitialLiteral` (R-SIM-67).
3. **One helper.** `modelGlobals(lookup, modelId, configRaw)` returns the decoded bag globals of R-SIM-94 followed by
   the variable instances, in model order. The run (`simBridge.ts` `startRun`), the board (`simBoard.ts`), the
   watches (`SimWatchesModal.tsx`), the State page (`simStateUsage.ts`) and the JS codegen target
   (`codegen/target/js/access.ts`, which keeps its own copy of `modelRunBag`) read it in place of their current
   declarations. When `stateAttributes` is `off` the variables are dropped with the bag globals (`simBridge.ts:219`).
4. **Merge and defects.** A variable shadows a metaclass global of the same name (R-SIM-94 unchanged). A variable with
   the name of a bag global or of an earlier variable is `twice`, the first one kept, named by the instance through
   `element` (the compiler's check at `netCompile.ts:568`, reached by appending the variables after the bag globals).
   `marked` and `tokens` are `reserved`. A malformed instance (domain text unreadable, empty name, initial outside the
   domain) is a defect of that record and the others compile (R-SIM-68): `record`, `no-domain`, `bounds`, `initial`.
5. **Profiles.** `edit` in Flowchart / Activity and in Extended state machine, `off` elsewhere (`simProfiles.ts`). The
   three roles join the late-role list of `profileCodec.ts` from S1: a stored user profile without them decodes `off`
   and re-encodes byte-identical.
6. **`simRoleStatus.ts`.** Add the rows of the three new roles and the missing `halting` row (ticket of P-2026-11-29-0056),
   so the panel's overlap check at Reset sees them.

DemoESM and the other demo models stay unchanged. Encoding (ii) and the `.smv` side (S5) are not in this lane.

## Tests and gates

Tests first, red at the base.

- **S3:** each accepted form and its print; rejection of `word`, `1.5..3`, `0..`, `{}`, `{A, A}`, `3..1`.
- **S4:** a fixture metamodel with a `Variable` metaclass (not a demo model) and a Tank-shaped machine reading
  `model.[level]` from an instance; σ0 holds the instance's initial; defects `record`, `no-domain`, `bounds`,
  `initial`, `reserved`, `twice` (bag global against instance, two instances), each named by its element, the other
  records compiling.
- **Profiles:** a stored profile without the roles round-trips byte-identical; the roles are `off` outside the two
  profiles.
- **Signature:** an edit of an instance's domain slot moves `runSignature`.
- **JjEL context:** pin that a bare `level` resolves to the instance object and `model.[level]` to the value (report §1.4).
- **Oracle and parity:** the codegen JS oracle agrees with the run on σ0 and on the first five steps of the fixture.
  The four demo scenes of `frontend/scripts/probe/sim-verif-bench.ts` stay byte-identical, and the simulation suites
  are unchanged apart from the new tests and count pins that grow with the catalog (list those in the commit message).
- **Mutants:** the variables placed before the bag globals; the `off` drop forgotten; the codegen copy bypassing the
  helper.

Then typecheck (baseline), vitest, build, `check:docs`, `check:addonly`.

## Visual contract

- Now: a variable can be declared only in the model's bag (the State page), not as an object of the model.
- Then: in the Extended state machine profile, a model with one `Variable` instance (`level`, `0..3`, initial `2`) shows
  `level` on the board's Watch list with value 2 after Reset, and its domain text on the State page.
- Probe on a port 3080-3099 (never 3000, 3001, 3003; check `lane-run ports`), at most two retries. Build the fixture in
  memory through the proxy on a copy of DemoESM (never saved), as the 0056 probe did for the Tank. Crops at 600 px in
  `~/.jjodel-lanes/P-2026-11-29-0858/crops/`: `watch_600.png` (the Watch list with `level`), `state_page_600.png`. The
  roles dialog is not required: no probe has reached `SimRolesModal` yet (ticket of 0056); do not spend retries on it.

## DOVE

New: the S3 module and its test, `frontend/scripts/probe/sim-variables.ts`. Changed: `roleCatalog.ts`,
`profileCodec.ts`, `simProfiles.ts`, `stateAttributesCodec.ts`, `netCompile.ts` only if the `element` path needs it
(all under `frontend/src/model/simulation/`); `simBridge.ts`, `simBoard.ts`, `SimWatchesModal.tsx`, `simStateUsage.ts`,
`simRoleStatus.ts` under `frontend/src/components/editor-v2/sim/` (check each path with `git ls-files` first);
`frontend/src/codegen/target/js/access.ts`; `bindingCompat.ts` only to add the new roles' context entries; their tests;
one entry in `docs/log-inbox/simulation.md` that also tells the codegen front about the `access.ts` change. List the
files before editing (P6).

## COME

Commits: `test(sim):` and `feat(sim):` for S3, then `test(sim):` and `feat(sim):` for S4, `chore(probe):`, then, after
the owner chat's GO, the closure docs commit with the log entry. Explicit pathspec and the `Model:` trailer on every
commit. No push, no merge.

## HARD STOP

If a step needs a file of CLAUDE.md §3.2 or `editor-v2/problems/`, or changes an exported signature used outside the
files above: stop before editing, `Outcome: question`. After the code commits and the probe: `Outcome: hard-stop`
(visual check due).

## RIFERIMENTI

`CLAUDE.md` §3 and §21. `docs/PROTOCOL.md` P6, P13, P16. In `docs/decisions.md`: R-SIM-34, R-SIM-42, R-SIM-67, R-SIM-68,
R-SIM-94, R-SIM-148, R-SIM-149. The report `docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md` §1 and §6.
