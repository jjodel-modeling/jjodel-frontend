# Discovery — simulator roles for the machines `dcn_to_esm` will generate (variables, halting state)

- Prompt-ID: P-2026-11-28-2245, prompt `docs/prompts/claude_2026-11-28_2245_prompt_sim_dcn_esm_roles_discovery.md`
- Chat: C-2026-10-10-1620. Front: simulator. Lane: full, Phase 1 (read-only on sources).
- Session: 7e8669bc-9d88-4ce8-b2f8-3a06b987661c, continued after a context ceiling (verified handoff).
- Tree: `~/jjodel-w-dcnroles`, branch `sim-dcn-roles`, base HEAD `c575cb43f`; probe committed as `e2f6fdac6`.
- Executor model: Claude Opus 5.5 (`claude-opus-5-5`).
- This report is a set of hypotheses with evidence, not a definitive reference: whoever uses it re-reads the files.
- Tags: **measured** = a run of `frontend/scripts/probe/sim-dcn-esm-roles.ts` on `e2f6fdac6` (output in
  `docs/discovery/assets/sim-dcn-esm-roles/probe-output.txt`, ALL GREEN, 0 failures, exit 0); **read** = a file read
  on base `c575cb43f`.

## 0. Answer in brief

1. **Variables.** Model globals already enter a run through one function, `mergeDeclarations`
   (`stateAttributesCodec.ts:292-312`), called at **four** sites plus a copy in the JS codegen target. A `Variable`
   metaclass read by a new class role can feed the same merge as extra model globals, so the compiler's existing
   checks give `reserved`, `twice` and `bounds` for free. Recommended encoding: **(i)**, one domain string
   (`boolean`, `0..3`, `{A, B}`) and a JjEL initial literal. That means three roles, but it needs a small new
   parser: no domain-text parser exists today, since the State page edits domains as structured fields. A slot edit of
   a model object already moves `runSignature` (**measured**), so editing a variable interrupts the run with no change.
   The board, watches and State page do **not** see the new globals unless their merge call sites go through one
   shared helper. The drone's `distance` has no range, so the generator refuses it unless the source declares a
   range (dcn discovery A2). It is not handled in the simulator.
2. **Halting state.** Recommended: **H1**, a new class role `halting` in the node sort. A firing whose post-marking
   marks a halting place returns `halted` with a new reason `{ kind: 'halting', place }`. σ and the marking stay
   pre-step, exactly the DCN form (`dcnStep.ts:391-396`). Option T (the activity final turned on in the ESM profile)
   gives `Terminated`, a completion, and puts the post-step σ in the trace.
3. **Bisimilarity by hand (measured).** Tank DCN against the hand-built ESM on the path fill, fill, drain, fill,
   fill, fill. DCN halts at step 5 with `unclassified`, keeping level 2. The emulated H1 halts at step 5 with `halted`,
   level 2, unlocked still marked. T and the plain profile (B) fire into `off` at step 5 with level 3 and end
   `Terminated`. A trace oracle that compares the kind and the observation per step (`codegen/oracle/oracle.ts:154`)
   therefore agrees with H1 and diverges from T at step 5.
4. **Shared simulator since 2026-10-10.** There are 39 commits: 33 from R-DCN (2026-11-07..09), 2 from R-SIM-147,
   1 from R-BV-7, 1 JjEL commit of 2026-11-02 and 2 JjEL fixes of 2026-11-13. Six R-SIM rows now read wrong or
   incomplete and need a cross-reference: R-SIM-54, R-SIM-48, R-SIM-68, R-SIM-29, R-SIM-19/67 and R-SIM-16 (for DCN
   runs). A side finding (read): a DCN run reads `ontoBindings` from the M2 bag, which `runSignature` does not cover.
5. **Parity.** System profiles are stored as their id (**measured**), so DemoESM and the four scenes keep their bytes.
   The risk is stored **user** profiles: a JSON missing the mode of one role does not decode (**measured**: `null`,
   then «Custom», unreadable). Each new RoleId needs a fill-in in `decodeProfile` like `DCN_OFF`, stripped again by
   `encodeProfile`.
6. **Slice plan and draft rows** R-SIM-148 (variables) and R-SIM-149 (halting state) are in §6. R-SIM-145 stays
   reserved.

The memo's sentence «one machine in a Terminal state does not stop it» holds only for a marking with several tokens.
With one token, a Terminal does end the run (**measured**, B). With two tokens, a Terminal does not and an activity
final does (**measured**). The real reason for H over T is the one the owner chat gave: error versus completion.

## Hypotheses under test

| # | Hypothesis (owner chat) | Verdict |
|---|---|---|
| a | R-SIM-94 lets an M1 model declare globals in its own bag, the model's record overriding the metamodel's by name, globals only | **Holds** (read): `stateAttributesCodec.ts:303` «`if (decl.metaclass !== null) defects.push({ index, name: decl.name, code: 'record', message: 'a model declares globals only' });`», 307-309 shadowing by name |
| b | `simActivityFinal` is active only in Flowchart / Activity; a marked one terminates whatever else is alive | **Holds** (read `simProfiles.ts:184`, `netStep.ts:79-80`; measured: under the system ESM profile `runBag` drops the key and `net.activityFinal` is `null`; two tokens {off, locked} → `terminated` true under T, false under B) |
| c | The DCN nucleus halts on unclassified/ambiguous and keeps σ; a halt is `Halted`, an error; `Terminated` is a completion | **Holds** (read `dcnStep.ts:391-396`; measured: DCN step 5 halted `unclassified`, level 2 kept) |
| d | Since 2026-10-10 the `dcn` front changed shared simulator files; a maintenance chat added R-SIM-147 | **Holds** (§4, 39 commits) |
| D1 | Direction (1): a role reading M1 instances of a bound metaclass as globals, merged with the R-SIM-94 globals | **Holds, with a cost**: the merge has four call sites plus a codegen copy (§1.1); one helper is needed |
| D2 | Direction (2): a halting role with its own `HaltReason`, not the activity final | **Holds** (measured §3: H1 matches DCN step by step, T diverges at the halting step) |

## Files read (full paths)

`/Users/alfonso/jjodel-w-dcnroles/` +
`docs/ratifiche/claude_2026-11-28_memo_dcn_esm_simulator_roles.md` (whole, 22 lines);
`docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md` §4 (126-155), §8-§10 and closing sections (250-342);
`docs/decisions.md` R-SIM-19, 29, 42, 48, 53, 54, 55, 68, 94, 147, R-DCN-53 (windows at the rows' lines);
`frontend/src/model/simulation/stateAttributesCodec.ts` 40-130, 186-248, 292-312;
`frontend/src/model/simulation/netTypes.ts` 44-82, 355-389;
`frontend/src/model/simulation/netStep.ts` 70-95, 274-345;
`frontend/src/model/simulation/netCompile.ts` 452-500, 555-620;
`frontend/src/model/simulation/simProfiles.ts` 140-215;
`frontend/src/model/simulation/profileCodec.ts` 40-60, 95-140;
`frontend/src/model/simulation/roleCatalog.ts` (grep of `activityFinal`, 34, 100-101);
`frontend/src/model/simulation/stcFromRoles.ts` (grep, 26);
`frontend/src/model/simulation/dcn/dcnStep.ts` 380-400; `.../dcn/__tests__/dcnStep.test.ts` 1-330;
`frontend/src/components/editor-v2/sim/simBridge.ts` 195-232, 739-760, 840-856, 938-975, 1028-1052, 1358-1361,
1628-1700; `.../sim/simNucleus.ts` 1-55; `.../sim/simRoleStatus.ts` 240-280; `.../sim/SimRolesModal.tsx` (grep 180-217,
432-438); `.../sim/simBoard.ts` 488-496; `.../sim/simStateUsage.ts` 82-92;
`frontend/src/components/editor-v2/problems/dcnToProblems.ts` 118-157;
`frontend/src/jjel/stateReserved.ts` 22; `frontend/scripts/probe/sim-verif-bench.ts` 1-230.
Read in the first half of the session (before the ceiling, windows recorded in the handoff): `olToSmv.ts` 7-22,
264, 281-303, 365-366; the spec `docs/spec/claude_spec_2026-09-13_computational_model.md` 212-236; `simRunState.ts`
369-460; `simBridge.ts` 1721-1731, 1954-2000; `simProfiles.ts` 319-353.

## 1. Variables as model objects

### 1.1 Where model globals enter the run today (read)

- The key: `stateAttributesCodec.ts:44` «`export const STATE_ATTRIBUTES_KEY = 'simStateAttributes';`». The record:
  50-59 (`name, metaclass, space, domain, initial, equation?, input?`). The domains are `domainOf` 62-83, four kinds
  (boolean, range, enum, word since R-BV-7). The initial is a JjEL literal: `parseInitialLiteral` 112-129.
- The model's own bag: `simBridge.ts:213-220` `modelRunBag` copies the model's `sim*` keys and drops the
  declarations when the profile turns them off: «`if (storedProfile(configRaw ?? {}).profile.modes.stateAttributes.mode === 'off') delete bag[STATE_ATTRIBUTES_KEY];`» (219).
- The merge: `stateAttributesCodec.ts:292-312`. A model global shadows a metaclass global of the same name:
  «`decls: [...metamodel.decls.filter(d => d.metaclass !== null || !shadowed.has(d.name)), ...globals],`» (309).
- The call sites (grep `mergeDeclarations(` outside tests, 5 lines, one of them the definition):
  `simBridge.ts:759` (startRun), `simBoard.ts:168`, `SimWatchesModal.tsx:69`, `codegen/target/js/access.ts:214`.
  The last one has its **own copy** of `modelRunBag` (`access.ts:132`). The State page goes through
  `simStateUsage.ts:91` `modelDeclarationScope(rows, metamodel)`, which mirrors the merge on records.
- Duplicate names inside the model are not checked by the merge. The compiler checks them:
  `netCompile.ts:568` «`index, name: decl.name, code: twoSpaces ? 'two-spaces' : 'twice',`».
- Reserved names: the compiler rejects only `marked` and `tokens`. `jjel/stateReserved.ts:22`
  «`readOnlyAttributes: Object.freeze(['marked', 'tokens'])`», `netCompile.ts:481` «`if (STATE_RESERVED.readOnlyAttributes.includes(decl.name)) defect('reserved', 'reserved name');`».
  R-SIM-42 lists the roots `self`, `event`, `model` and `node` beside them, but as roots, not attribute names. A
  global named `self` is declared and read as `model.[self]`. That is legal today, not a defect.
- The per-instance form exists: `netTypes.ts:65` `instance?` («the M1 id of the one instance that carries the
  attribute ... (the DCN nucleus, R-DCN-3)»). A generated ESM has no object of the source class, though, only states,
  so its variables are globals (`dji_battery`), not per-instance declarations.

### 1.2 Two encodings of a `Variable` instance

| | (i) domain string + JjEL initial | (ii) structured attributes |
|---|---|---|
| Metaclass | `Variable { name: EString; domain: EString; initial: EString }` | `Variable { name; kind: EString; min: EInt [0..1]; max: EInt [0..1]; literals: EString [0..*]; initial: EString }` |
| Roles (names in the style of `roleCatalog.ts`) | `variable` (kind `class`, key `simVariable`), `variableDomain` (`simVariableDomain`), `variableInitial` (`simVariableInitial`); name = the instance's `name` | `variable`, `variableKind`, `variableMin`, `variableMax`, `variableLiterals`, `variableInitial` |
| New code | a parser of `boolean` / `m..n` / `{A, B}`. None exists: the State page edits domains as fields (`SimRolesModal.tsx:180` «`type DeclField = 'name' \| ... \| 'kind' \| 'min' \| 'max' \| 'literals' ...`»); the syntax exists only as printers, `simBoard.ts:488-495` (`boolean`, `0..3`, `{A, B}`) and `netCompile.ts:452-458` (boolean as `{true, false}`) | none: a record is assembled field by field, as `SimRolesModal.tsx:205-217` does |
| Defects per record (R-SIM-68: one bad instance, the others compile) | `record` (domain text unreadable, name empty), `no-domain`, `bounds`, `initial`, plus `reserved` and `twice` from the compiler | the same, plus `record` for `kind` unknown or `min`/`max` missing on a range, `literals` set on a non-enum |
| What a JjTL rule writes | three strings, e.g. `domain = '0..' + max` (string concatenation in JjTL **not verified**) | integers and a list; no string building |
| Roles added to every profile (each needs a codec fill-in, §5) | 3 | 6 |

Recommended (i). It needs fewer roles and fewer profile fields. The text is the one the board already prints, the
initial goes through `parseInitialLiteral` unchanged, and the parser is a small pure function with its own test.
Only boolean, enumeration and integer range are allowed (Alfonso's decision). `word` and unbounded domains are not
writable, and a `Variable` without a parseable domain is `no-domain`.

`distance` of the drone (dcn discovery §8.3) has no range and grows at each `drain`. No encoding can host it: any
range is eventually left and the ESM halts with `domain` (`netStep.ts:312-313`) while DCN continues. That is a
precondition of the transformation (dcn discovery A2, recommended there), not a simulator role. The generator
refuses a slot without a range, so the simulator never sees one.

### 1.3 The merge cases (proposed)

1. **A variable instance and a bag global of the same model with the same name.** Both are «declared by the model»,
   and neither has a precedence today. Proposed: `twice` on the second one, reusing the compiler's check
   (`netCompile.ts:568`) by appending the variables after the model's bag globals. The element is the variable
   instance, so the problems registry can name the object.
2. **A variable and a metaclass global of the same name.** The variable shadows it, as a bag global does
   (R-SIM-94 unchanged).
3. **A variable named `marked` or `tokens`.** `reserved` (`netCompile.ts:481`, as is). `self`/`event`/`model`/`node`
   stay legal, as for any global (§1.1).
4. **Two instances with one name.** `twice`, the first one wins.
5. Declaration defects today carry a record index (`index`). For a variable instance the useful pointer is its id:
   `element` already exists on `DeclarationDefect` (used at `netCompile.ts:568-569`).

### 1.4 Run, board, watches, State page

- **runSignature.** It covers every model object and every slot value: `simBridge.ts:950-957` «`for (const id of
  collectModelObjectIds(lookup, modelId)) { ... sig += \`v${valueId}=${JSON.stringify(lookup[valueId]?.values ?? null)};\`;`».
  **Measured**: a slot edit of a model object moves the signature, and so does an edit of a model global (K). A
  variable instance is a model object, so an edit interrupts the run **with no change**.
- **Board, watches, State page.** They do **not** see the variables with no change. Each builds its declarations
  from the two bags (§1.1 call sites). One helper (`modelGlobals(lookup, modelId, configRaw)`, decoded bag globals +
  variable instances) used by the four call sites and the codegen copy keeps them in step. Without it the codegen
  oracle's σ0 lacks the variables and diverges at step 0.
- **JjEL context.** A `Variable` instance is a model object, so the instance record of `buildEvalContext` binds its
  unique name (`level`). Guards read `model.[level]`, so the bare name `level` resolves to the object, not the value.
  That is harmless but can confuse a reader; a test should pin it.

### 1.5 Profiles

- The role depends on `stateAttributes`: when that is `off`, the model's declarations are dropped
  (`simBridge.ts:219`), and the variables must be dropped with them.
- `edit` in the profiles where `stateAttributes` is `edit`: Flowchart / Activity (`simProfiles.ts:184`) and Extended
  state machine (192). `off` («Not used by X») in the others, as `systemProfileOf` writes by default
  (`simProfiles.ts:157`).
- Checkability: an optional role (not in `addedRequired`) does not change `checkability` (`simProfiles.ts:319-353`,
  read before the ceiling). The binder proposes bindings from the metamodel sketch (`profileBindings`). Whether it
  proposes `Variable` by name is not measured and goes to Phase 2.

## 2. A halting state

### 2.1 Options

- **H1, refuse.** The step that would mark a halting place returns `halted`, with `next` = the configuration before
  the step and σ and the marking kept, and an empty label for consumed, produced and assignments. This is the DCN
  form: `dcnStep.ts:391-396` «`const halt = classifyState(m, snapshot, out.next.state).halt; if (halt === null) return out; return { kind: 'halted', reason: halt, next: { state: cfg.state, event: null }, label: { ...out.label, consumed: [], produced: [], assignments: [] } };`».
- **H2, enter and halt.** `halted` with σ′ and the place marked. It breaks the invariant of `netTypes.ts:379`
  («`halted` leaves σ as it was»). Rejected.
- **H3, status from the marking.** The step fires and `netRunStatus` reads Halted when a halting place is marked. It
  needs a reason synthesized from the marking, and σ′ is the DCN-divergent one. Rejected.
- **T.** `simActivityFinal` made `edit` in the ESM row. `terminated` reads «`if (activityFinal) for (const [place, n]
  of state.marking) if (n !== 0 && activityFinal.has(place)) return true;`» (`netStep.ts:80`), so the result is
  Terminated.

| Aspect | H1 | T |
|---|---|---|
| Files | `roleCatalog.ts` (id `halting`, kind `class`, `dependsOn: ['node']`), `stcFromRoles.ts:26` (node sort), `netCompile.ts:50` (key pair) and ~602 (set `halting`), `netTypes.ts` (`NetStc.halting?`, `CompiledNet.halting`, `HaltReason` `halting`), `netStep.ts` step (one check after the derived block, before `fired`), `simProfiles.ts:192`, `simBridge.ts` `haltMessage` (new case), `profileCodec.ts` (fill-in) | `simProfiles.ts:192` only (add `activityFinal`) |
| Step / status | step: `halted`, σ kept; status Halted (measured) | step: `fired` into the place, σ′; status Terminated (measured) |
| Panel line | `haltMessage` needs a case: the switch has no default and returns `undefined` for an unknown kind (measured); proposed «`Halted: <state> is a halting state.`». Last step: «`coin: ts (unlocked → off) halted the run`» (measured) | «`coin: ts (unlocked → off) fired`», status Terminated (measured) |
| Play, Clocks | stop on Halted as on any stop (`playTick`, simBridge.ts 1721-1731, read); inputs off: `panelInputs` «`if (structural === null \|\| status === 'Not started' \|\| STOPPED.has(status)) return NO_INPUTS;`» (simBridge.ts:1359), measured step 6 `input off` | the same on Terminated (measured step 6 `input off`) |
| Watches | the halting place is **never** marked in a σ, so `off.[marked]` never holds; the error shows as status, trace kind and reason, as for DCN | `off.[marked]` holds in the last σ |
| Scenario replay, divergence | `configAt` replays through the run's nucleus; measured on the emulation: every step replays | unchanged |
| Step back | drops the halt with its step: measured, status back to Running, trace 5 | unchanged |
| Coverage | `ts` and `off` read as never fired / never visited (label emptied): a false gap. Count a halted label's selector as «reached the halting state», or accept and document | `off` visited, `ts` fired |
| `.smv` (spec §8, no halt row today) | `VAR halted : boolean`, `DEFINE halt_off := sel in {ts}`, `next(halted) := halted \| halt_off`, every variable kept on a halting step; `INVARSPEC !halted` («no DCN failure») beside `terminated`. Precedent: `olToSmv.ts` 281-303, 365-366 (read) | the place joins the R-SIM-53 disjunct of `DEFINE terminated`; «never reaches off» is still writable as `INVARSPEC !marked_off`. Under T the difference from H is in the status, σ and trace, not in what a property can say |

### 2.2 The cases

1. **A halting place marked in the initial configuration.** DCN never halts at Reset: «`σ0 is not classified
   (Reset never halts)`» (`simBridge.ts:847`). Proposed: H1 behaves the same way. Reset does not halt, the defect
   `halting-initial` goes on the declarations line, and the first step that leaves the place marked halts. The
   generator never writes such a machine when σ0 is classified.
2. **A firing that marks a halting place and another place in the same step** (a fork). It halts, with no partial
   marking, «whatever else is marked» as R-SIM-53. Not buildable on DemoESM: the ESM row has no fork, and
   `singleToken` is declared and enforced nowhere (dcn discovery §4). Measured only the status side: two tokens
   {off, locked} are not terminated with off as Terminal and are terminated with off as activity final.
3. **A halting place in a profile without events** (Flowchart). H1 is a step rule, so ε steps halt the same way.
   Proposed `off` there: the activity final already covers completion, and no generator targets that profile.

### 2.3 Overlap of roles

`stcFromRoles.ts:26` «`{ sort: 'node', keys: ['simNode', 'simInitial', 'simTerminal', 'simAccepting',
'simActivityFinal', 'simFork', 'simJoin'] }`». The disjointness of R-SIM-16 holds between sorts, not within one, so
`simHalting` in the node sort can share a metaclass with Terminal, Accepting or Activity final. Under H1 a halting
place is never marked after a step, so it is never judged by `terminated`. The only overlap with an effect is the
initial case (§2.2.1). Proposed: no defect, the halting role is checked in the step and wins.

## 3. Bisimilarity check, by hand (measured)

Probe `frontend/scripts/probe/sim-dcn-esm-roles.ts` (`e2f6fdac6`), run from `frontend/` with
`npx --no-install tsx scripts/probe/sim-dcn-esm-roles.ts`: exit 0, 22 PASS, 0 FAIL, «ALL GREEN». Output:
`docs/discovery/assets/sim-dcn-esm-roles/probe-output.txt`.

- **DCN**: Tank, `level` Integer 0..3, `fill`/`drain`, viewpoint Mode complete and non-overlapping, Low (`level <= 1`)
  and High (`level == 2`). Built in the form of `dcnStep.test.ts` (copied, not imported).
- **ESM**: DemoESM's M1 objects rewritten in place. locked (Initial) = Low, unlocked (State) = High, off
  (Terminal) = Unclassified. coin = fill, push = drain. Guards `model.[level] + 1 <= 1` (tc locked→locked),
  `== 2` (tp locked→unlocked), `== 3` (ts unlocked→off), tu unlocked→locked on push. Effects `model.[level] := model.[level] ± 1`.
  `level` is a model global, range 0..3, initial 0.
- **Positive control**: DemoESM as committed, step 10 reads «coin: tc (locked → locked) halted the run» (PASS).

| Step | input | DCN | H1 (emulated) | T (user profile) | B (system ESM) |
|---|---|---|---|---|---|
| 1 | fill / coin | fired, 1, Low | fired, 1, locked | fired, 1, locked | fired, 1, locked |
| 2 | fill / coin | fired, 2, High | fired, 2, unlocked | fired, 2, unlocked | fired, 2, unlocked |
| 3 | drain / push | fired, 1, Low | fired, 1, locked | fired, 1, locked | fired, 1, locked |
| 4 | fill / coin | fired, 2, High | fired, 2, unlocked | fired, 2, unlocked | fired, 2, unlocked |
| 5 | fill / coin | **halted `unclassified`, 2** | **halted, 2, unlocked, Halted** | fired, 3, off, Terminated | fired, 3, off, Terminated |
| 6 | fill / coin | (stopped) | input off | input off | input off |

The H1 emulation is a nucleus that wraps `petriNucleus` and refuses a firing that marks `off`, with the reason
`{ kind: 'halting', place }`, a kind `HaltReason` does not have (cast). It is not the role. It measures what the run
record, the status, step back and replay do with such a halt.

Also measured: DCN `drain` at level 0 is a `domain` halt. The ESM has no push transition from locked, so the press
is a discard: the generator must write the domain halts too (or a transition that leaves the range, which the ESM
halts as `domain`). Under T, `net.activityFinal` is `["off"]`. Under the system ESM profile, `runBag` drops
`simActivityFinal` and the net's set is `null` (the negative control of T).

Absence claims and their controls. «haltMessage has no line for an unknown kind» is measured as `undefined` on the
H1 record. «`simBridge.ts` does not read `ontoBindings`» rests on `grep -n "onto"` over `simBridge.ts`, which
returned nothing, with the positive control that the same `command grep -rn ONTO_BINDINGS_KEY` over `frontend/src`
found 14 lines in `dcnToProblems.ts`, `OntoBindingModal.tsx`, `instantiate.ts` and `Info.tsx`.

## 4. What changed in the shared simulator since 2026-10-10

`git log --since=2026-10-10 --no-merges -n 30 [--skip=30] -- frontend/src/model/simulation/ frontend/src/components/editor-v2/sim/`:
**39** commits (30 + 9).

| Group | Commits | R-SIM rows that now read wrong or incomplete (cross-reference, not edited) |
|---|---|---|
| R-SIM-147 (2026-10-20) | `c341ffbd3`, `024dfb142` | none; R-SIM-31(3) and R-SIM-144 stay true (optional cross-reference) |
| R-BV-7 (2026-10-21) | `9b4ded919` word domains | **R-SIM-19 / R-SIM-67**: the domain kinds are now four (`word`), `stateAttributesCodec.ts:76-79` |
| JjEL (2026-11-02, 2026-11-07) | `fd13ba517` forall/exists over several variables; `0125bae93`, `969aa0b3d` `self.in(V::D)`; `5d86470c9` slot writes in a DCN action mode | none found |
| R-DCN shape and profile (2026-11-07) | `8de3f6ae8` nucleus field; `f6b918db1` dcn group + Dynamic classification; `a5bef0684` DCN compiler + `netTypes`; `839affc1a` | **R-SIM-54** «Otto» profili: now nine (`simProfiles.ts:213` «`The eight system profiles of R-SIM-54 and «Dynamic classification» (R-DCN-8)`»). **R-SIM-48** «i gruppi Control flow e Petri net si escludono (forma da `simArc`)»: a third shape `dcn`; `startRun` picks Petri first, DCN when the Petri roles are incomplete (`simBridge.ts:748-750`) |
| R-DCN step and run (2026-11-07..08) | `dfcd795c3`, `f5b80a816`, `2b28fc242`, `70c5174c8`, `b7bffda4c`, `b4bb4c04c`, `1af6fc775`, `fe041980c`, `69d4a4da7`, `040f431ee`, `4a7b147c6` | **R-SIM-29** Halted list («unsafe, violazione di dominio, doppio assegnamento, difetto d'azione»): now also `unclassified`/`ambiguous` (`netTypes.ts:374-376`), besides `derived`, `undeclared`, `read-only` from earlier rows. **R-SIM-16 / R-SIM-29** «I pulsanti restano strutturali»: `69d4a4da7` «an input is on only when admissible» for DCN runs (from the subject and files; the diff was not read) |
| R-DCN run card, snapshot (2026-11-08..09) | `d614f6dde`, `b109e1479`, `da677a25f`, `73476ef3f`, `3cc93959d`, `f26b6faa6`, `31db26323`, `220791eb5`, `0e71ec074`, `57a7fc6da`, `10b207546`, `b42ddc837` | none (dcn-only files and panel additions) |
| R-DCN coherence (2026-11-09) | `d6e051d6c`, `ae14c5fa9`, `31744a717` | **R-SIM-68** «Emenda la decodifica tutto-o-niente di `decodeProfile` solo per questa chiave»: `decodeProfile` now also fills `DCN_OFF` and `COHERENCE_OFF` (`profileCodec.ts:117-118`) |
| JjEL fixes (2026-11-13) | `1daf90c86` and/or short-circuit, `a065ce9c0` `is` kind-of (both `subsetChecker.ts` among their files) | none: no `docs/decisions.md` row cites P-2026-11-13-1246 or -1305 (grep, empty; positive control: the same grep for `R-SIM-42` finds line 1942). To be cited when R-SIM-145 (guard evaluation errors) is written: `a and <error>` no longer raises when `a` is false |

Side finding (read). `dcnInputOf` reads the binding from the metamodel's bag: `dcnToProblems.ts:125,128`
«`const raw = mm ? lookup[mm]?._state : undefined;` ... `decodeOntoBindings(raw[ONTO_BINDINGS_KEY])`». `runSignature`
hashes only that bag's `sim*` keys: `simBridge.ts:945` «`for (const key of Object.keys(bag).filter(k => k.startsWith('sim')).sort())`».
`dcnSignature` adds it for the problems only (`dcnToProblems.ts:148-155`, «the bindings, which the run signature does
not carry»). An edit of the binding therefore does not interrupt a running DCN run: a likely gap of R-SIM-34 for DCN
runs, a ticket for the `dcn` front. The probe measured only that a non-`sim` key of the **model** bag does not move
the signature (K).

## 5. Parity

- System profiles are stored as their id: `encodeProfile(esm) === 'extendedStateMachine'` (**measured**, P). A
  scene's `simProfile` therefore decodes through `systemProfile(id)` and receives the new modes with no write. The
  four demo scenes have no `simVariable*` or `simHalting` key. DemoESM's export has an empty bag (dcn discovery §4),
  and the bench writes only the presets' keys (control bag keys, measured). So `net.halting` is `null`, no variables
  merge, and the step is identical. No scene file is rewritten, so the bytes stay the same.
- Stored user profiles are the risk. **Measured**: removing the mode of one role from an encoded user profile makes
  `decodeProfile` return `null`, and `storedProfile` falls back to «Custom» with `readable: false` (the «not readable»
  warning). The loop is `profileCodec.ts:115-120`: «`const mode = modes[r] === undefined && shape !== 'dcn' && roleDescriptor(r).group === 'dcn' ? DCN_OFF : ... : readMode(modes[r]); if (!mode) return null;`».
  Each new RoleId (3 for variables (i), 1 for halting) needs a fill-in `VARIABLES_OFF` / `HALTING_OFF`, written by
  the decoder when the mode is missing and stripped by `encodeProfile` (`profileCodec.ts:49-56`, as `isDcnOff`). A
  profile re-encoded after a decode then keeps its old bytes.
- `systemProfileOf`'s output changes for the ESM row (new modes), but it is computed, never persisted.
- Gates for a slice: `sim-verif-bench.ts` ALL GREEN with its controls unchanged, this probe with the H1 emulation
  replaced by the role, and the round-trip `encodeProfile(decodeProfile(old)) === old` over a profile JSON saved
  before the slice.

## 6. Slice plan and draft rows

| Slice | Content | Files | Tests | Gate |
|---|---|---|---|---|
| S1 | Codec fill-ins for new roles (no role yet): the generic `missing → OFF` for a declared list of late roles | `profileCodec.ts` | old JSON round-trips byte-identical; a missing late role decodes `off` | typecheck, test |
| S2 | Halting role H1 | `roleCatalog.ts`, `stcFromRoles.ts`, `netCompile.ts`, `netTypes.ts` (additive literal, Rule 11), `netStep.ts`, `simProfiles.ts` (ESM `edit`), `simBridge.ts` (`haltMessage`), coverage reader | the Tank of this probe as a fixture: step 5 `halted`, σ kept; initial-marked defect; fork case on a Flowchart-shaped fixture with the role forced on; mutants: σ′ kept, the check before the domain halt | typecheck, test, both benches |
| S3 | Domain-text parser (i) as a pure module | `stateAttributesCodec.ts` or a sibling | `boolean`, `0..3`, `{A, B}`, rejects `word`, reals and unbounded | test |
| S4 | Variable roles and the shared helper `modelGlobals` | `roleCatalog.ts`, `simBridge.ts`, `simBoard.ts`, `SimWatchesModal.tsx`, `simStateUsage.ts`, `codegen/target/js/access.ts`, `simProfiles.ts` | defects `record`, `twice` (bag vs instance, two instances), `reserved`, `bounds`; runSignature on an instance edit; the codegen oracle agreeing on σ0 | typecheck, test, benches, codegen oracle |
| S5 | `.smv` halt mapping | the nuXmv exporter (spec §8 amendment by the owner chat) | `INVARSPEC !halted` emitted iff the role is bound | test |

Order: S1, S2, S3, S4, S5. S2 alone unblocks the `dcn` front's halting state. S4 is needed before the drone.

**Draft R-SIM-148 (variables).** The model declares variables as M1 objects too. The class role `variable`
(`simVariable`), with `variableDomain` and `variableInitial`, reads each instance of the bound metaclass as a model
global: name = the instance's name, domain = the text `boolean`, `m..n` or `{A, B}` (no word, no unbounded integer,
no real), initial = a JjEL literal as R-SIM-67. The variables join the model's bag globals of R-SIM-94 in one helper
read by the run, the board, the watches, the State page and the JS codegen target. They shadow a metaclass global of
the same name. Against a bag global or another variable of the same name they are `twice`, the first one kept,
named by the instance (`element`). A malformed instance is a defect of that record and the others compile
(R-SIM-68). The role depends on `stateAttributes` and is `edit` in Flowchart / Activity and Extended state machine,
`off` elsewhere. An edit of an instance moves `runSignature` as any slot does (R-SIM-34). A user profile saved
before the role decodes it `off` and re-encodes without it.

**Draft R-SIM-149 (halting state).** The class role `halting` (`simHalting`, node sort) names the states that stop
the run as an error. A step whose post-marking marks a halting place is `halted` with the reason
`{ kind: 'halting', place }`. σ and the marking stay as they were (spec §3.2, the DCN form of R-DCN-2), and the
status is `Halted` until Reset (R-SIM-29), never `Terminated`. The check follows every other halt of the step
(unsafe, action, domain, derived). Reset never halts: a halting place marked in σ0 is a declaration defect, and the
first step that leaves it marked halts. The role is `edit` in Extended state machine and `off` elsewhere. It shares
the node sort with Terminal, Accepting and Activity final without a defect. The panel line reads
`Halted: <state> is a halting state.`. In the nuXmv export the role adds `halted` (absorbing) and
`INVARSPEC !halted`. A user profile saved before the role decodes it `off`. The activity final (R-SIM-53) is not
made active in the ESM.

R-SIM-145 stays reserved for guard evaluation errors.

## Dependencies and risks

- Rule 5 (core): S2 touches `netStep.ts`, shared by every profile. A nucleus wrapper (as `dcnNucleus`) is the
  non-core alternative, but it would make the role a property of the run start, not of the net, and the codegen
  target would not see it.
- Rule 11: `HaltReason` and `DeclarationDefectCode` get additive literals. `haltMessage` without a default is a
  typecheck guard that forces the new case.
- Coverage false gap under H1 (§2.1), to be decided in S2.
- `singleToken` is enforced nowhere: a generated machine with several Initial instances runs as several tokens
  (dcn discovery M2), and the halting role then halts whatever else is marked.

## Open questions

1. Encoding (i) or (ii) for a `Variable` instance?
2. A variable and a bag global with the same name: `twice`, or the variable wins?
3. H1 (refuse, σ kept) or T (activity final in the ESM, `Terminated`)?
4. A halting place marked in σ0: declaration defect and halt at the first step, or `Halted` at Reset?
5. Coverage under H1: count a halted step's selector as reaching the halting state, or document the gap?
6. The halting role in Flowchart / Activity too, or ESM only?
7. Does the DCN run's `ontoBindings` belong in `runSignature` (ticket to the `dcn` front)?

## Decisions taken (unattended)

- U1: H was split into H1/H2/H3; H2 and H3 are rejected on the invariant «a halt leaves σ as it was»
  (`netTypes.ts:379`) and on DCN parity.
- U2: H1 is measured by emulation (a wrapper nucleus with a cast reason), not by a role, because no file under
  `frontend/src/` may change in Phase 1.
- U3: the generated ESM is built by rewriting DemoESM's M1 objects in place in memory. The fixture file is not
  changed.
- U4: the fork case is measured only on the status function (`terminated` on a two-token marking), not as a run,
  because DemoESM's ESM row has no fork role.
- U5: the log entry goes to `docs/log-inbox/simulation.md` as the prompt says.
- U6: the probe's K check uses the model bag. The M2-bag gap of `ontoBindings` is reported as read, not measured.

## Decisions awaiting Alfonso

- A1: encoding of a variable instance. Recommended: (i), domain text + JjEL initial, three roles, one small parser.
- A2: a variable and a bag global with the same name. Recommended: `twice` on the later one, named by the instance.
- A3: the halting state. Recommended: H1, a new role `halting`, `Halted` with reason `halting`, σ kept, as DCN.
- A4: a halting place marked in σ0. Recommended: a declaration defect, Reset never halts (as DCN).
- A5: coverage under H1. Recommended: count the halted step's selector as reaching the halting state.
- A6: profiles of the halting role. Recommended: ESM `edit` only, `off` elsewhere.
- A7: the six R-SIM cross-references of §4. Recommended: one docs lane adds them as dated notes, no row rewritten.
