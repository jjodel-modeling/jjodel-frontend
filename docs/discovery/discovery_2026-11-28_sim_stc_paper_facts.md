# Discovery: STC paper, seven facts from the code and the two verdict rules of request 5, measured

- Prompt-ID: P-2026-11-28-2355
- Prompt: `docs/prompts/claude_2026-11-28_2355_prompt_sim_stc_paper_facts_discovery.md`
- Session: f8b5c6c4-da8d-4245-8ab3-c6b244fefac0 (continued after a context ceiling)
- Tree: `~/jjodel-w-stcfacts`, branch `sim-stc-facts`. Sources read at `9b9773ef8`; probe committed as `689f86d7b`
  (no file under `frontend/src/` differs between the two).
- Executor model: claude-opus-5-5
- This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream re-reads the
  real files.

Probe: `frontend/scripts/probe/sim-stc-verdicts.ts`, run from `frontend/` with
`npx --no-install tsx scripts/probe/sim-stc-verdicts.ts`. Exit 0, `ALL GREEN`, 36 PASS. Full output:
`docs/discovery/assets/sim-stc-facts/probe-output.txt` (the three node `ExperimentalWarning` lines at the top were
removed, nothing else). In what follows, "measured" means a line of that output and "read" means a reading of the
source at `9b9773ef8`.

## 0. Answer in brief

1. **The seven facts.** Two confirmed (1, the bound; 5, fused outputs). One confirmed with a precision (2, initial
   marking). Four corrected: 3 (a compile defect does not always leave out "its element": `bad-weight` drops only the
   arc, so the transition fires from an empty place, and `else-position` drops the whole fork/join); 4 (for actions
   only a parse error or E-NODE is a compiled defect); 6 (a model global replaces a metamodel global of the same name
   with no defect, also across spaces); 7 (Source off alone is **valid**, and sources are read per edge, not per role).
   The P-2026-11-28-2245 doubt is settled by measurement. The merge does not catch two model globals of one name, but
   the compiler does: the first holds and the second is `twice`.
2. **Request 5.** Today every "mixin" case (unrelated to the target, with a common concrete descendant) is
   `incompatible` in both tests, for all ten roles: seven of SUBCLASS_OF and three of VALUES_OF. I forced each one in
   the bag and ran it. The instance that is not of the target class gets the same treatment as in today's `warn` case,
   or a milder one. Per role, it is a silent skip (initial, terminal, accepting, activity final, and fork/join in a
   conformant M1), a listed compile defect (`bad-arc`, `not-a-place`, `no-target`, `pseudo-open`), or the loss of
   place status for an owned Node, which is also listed. There was **no crash and no wrong token** anywhere. On the
   four demo metamodels the paper's rule would move **0** of 94 judged candidates. Both conditions R-SIM-89 set
   before widening a verdict now hold by measurement.
3. **Numbers.** The tip has 48 roles, 3 shapes and 9 system profiles. Without the `dcn` group it has 28 roles, 2
   shapes and 8 profiles, which is what the paper prints. The `dcn` front asks for **four** role ids, not two:
   `variable`, `variableDomain` and `variableInitial` (R-SIM-148), plus `halting` (R-SIM-149). They need no new
   shape and no new profile. With them, the STC part has 32 roles.
4. **Request 6.** One of the four conditions holds at the tip: the printed numbers are true at it. Three are open:
   request 5 is not settled, `onto-stc-graded` is not merged (11 commits ahead), and there is no decision on the dcn
   roles. Proposed tag name: `stc-paper-eval-1`.

## 1. Hypotheses under test

| # | Hypothesis (from the memo, addendum «2026-11-28 (night)») | Verdict |
|---|---|---|
| H1 | Facts 1 to 7 of «Request 4, extended» are what the code does | partly: 1, 2, 5 hold; 3, 4, 6, 7 corrected (§2) |
| H2 | Widening the two tests as R-SIM-89 widened the owner test exposes no engine failure on a forced binding | holds (§3) |
| H3 | No demo binding changes under the paper's rule | holds, 0 of 94 (§3.4) |
| H4 | The paper's "28 roles, two shapes, eight profiles" is the tip | partly: true of the STC part, the tip also carries the dcn group (§4) |

## 2. The seven facts

The paper's wording is quoted from the memo, lines 193-210.

### Fact 1, the bound: **confirmed** (measured and read)

`frontend/src/model/simulation/netCompile.ts:42-45`:
> `if (raw === undefined || raw === null || raw === '') return undefined;` … `return Number.isInteger(n) && n >= 1 ? n : null;`

`netCompile.ts:88-92`: `if (bound === null) return null;` … `bound: bound ?? 1,`. Measured (F1): unset or `""` gives
k=1, `" 3 "` gives k=3, and `0`, `-1`, `"1.5"`, `2.5` and `abc` give no STC. "No net" in the panel is
`startRun` refusing, at `components/editor-v2/sim/simBridge.ts:747-750`:
`?? { kind: 'refused', reason: 'The simulation roles are incomplete.' }`. The number `2.0` is accepted as 2
(it is an integer in JS).

### Fact 2, initial marking: **confirmed, with one precision** (measured and read)

`netCompile.ts:535-545`:
> `if (stc.initialMarking) { … if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 0 || raw > stc.bound) { defects.push({ … code: 'initial-over-bound', … }); continue; } … } else if (kind(p, stc.initial)) { marking.set(p, 1); }`

The precision: "a value outside 0..k" is really "a value that is not an integer in 0..k". The string `"1"` and `1.5`
are `initial-over-bound` too (measured F2: `initial-over-bound@c: initial marking 1: an integer in 0..1 is required`).
With Initial marking set, Initial is not read at all (measured: the NInit with no value starts empty).

### Fact 3, compile defects: **corrected** (measured and read)

"Does not stop compilation" holds: the control edge compiles beside every defect (F3, five PASS), and `startRun`
returns `started` with `compileDefects`. "Leaves its element out" holds for only some of the codes:

| Code | What goes | Evidence |
|---|---|---|
| `bad-weight` | the **arc** only. The transition stays with a smaller preset and fires from an empty place | `netCompile.ts:400-403` `defects.push({ element: a, code: 'bad-weight', … }); continue;`; measured `t1(→p2)`, `t1 fired → p2:1` with σ0 = ∅ |
| `else-twice` | **every** `else` edge of the sibling group, while the siblings stay | `:213-215`; measured defects `else-twice@e1, else-twice@e2`, transitions `tk, e3` |
| `else-position` | the **whole fork/join node** with all its edges, not only the stray edge | `:353-356`; measured transitions `tk` only |
| `pseudo-chain` | the edge. The fork/join it leaves without in or out edges then cascades into `pseudo-open` | `:293-299`, `:341-344`; measured `pseudo-chain@e1, pseudo-open@f, pseudo-open@j` |
| `pseudo-open` | the node and its edges | `:341-344` |
| `initial-over-bound` | nothing goes: the place stays, empty | `:538-540` |

Proposed wording: «a compile defect is listed and compilation goes on; `bad-weight` drops the arc (its transition
keeps a smaller preset), `else-twice` drops every `else` of the group, `else-position` and `pseudo-open` drop the
fork/join node with its edges, `pseudo-chain` drops the edge». Further codes the paper does not list: `no-target`,
`no-source`, `not-a-place` and `bad-arc` (all measured in §3).

### Fact 4, guards and actions: **confirmed for guards, corrected for actions** (measured and read)

Guards, `model/simulation/guardEvaluator.ts:65-80`: a parse error gives `defect: { reason: 'parse-error', … }`, and a
subset error gives `defect: error ? { reason: 'subset', … } : null`. `netStep.ts:216`: `if (g.kind !== 'true') continue;`.
Measured (F4): `x ==` is a parse error, and `now() == 1` (E-CALL) and `node.[x] == 1` (E-NODE) are subset defects.

Actions, `actionEvaluator.ts:87-102`: the compiled defect covers only a parse error, plus
`checkGuardSubset(parsed.action.value, text).some(d => d.code === 'E-NODE')`. Every other action returns
`defect: null`. The header (`:5-10`) says: «The bridge lists both at Reset (lane C1), and the transition stays a
candidate». `netStep.ts:302`: `if (out.kind === 'defect') return halted({ kind: 'action-defect', … })`. Measured:
`model.[x] := now()` and `model.[x] := if true then 1` give **no defect**, so they are evaluated and halt only if
evaluation fails.

Proposed wording: «… an action that does not parse, or whose semantic assignment reads `node`, halts the step that
would run it; other subset errors of an action are listed at Reset and do not stop it».

### Fact 5, fused outputs: **confirmed, order made precise** (measured and read)

`netCompile.ts:608-610`: `outputsOf(transitions.map(t => [t.id, t.actionSites.filter(s => s.role === 'transition').map(s => s.element)] …`.
The action sites are `[e.id, ...edgeIdsOf(outs)]` for a fork (`:361-362`) and `[...edgeIdsOf(ins), e.id]` for a join
(`:368-369`). Measured (F5): fork `f` gives `["in","x","y","x"]`, which is the edge in, then the edges out in the order
the owner lists them (`e2`, `e1`). Duplicates are kept. Join `j` gives `["p","q","out"]`. The multiset reading in the
paper is correct.

### Fact 6, declarations: **corrected** (measured and read)

`model/simulation/stateAttributesCodec.ts:307-310`:
> `const shadowed = new Set(globals.map(d => d.name));` … `decls: [...metamodel.decls.filter(d => d.metaclass !== null || !shadowed.has(d.name)), ...globals],`

`netCompile.ts:562-569`: `const first = byName.get(decl.name); if (first) { … code: twoSpaces ? 'two-spaces' : 'twice', …`.
Measured (F6):

- A model global over a metamodel global of the same name: the merge keeps the model one, with no defect at all
  (`coins=2`).
- The same across spaces (presentation over semantic): the metamodel one is dropped by the merge, so there is
  **no** `two-spaces`.
- Two model globals of one name: the merge keeps both, and the compiler keeps the first and lists `twice@M`
  (`coins=1`).
- Two metamodel globals of one name: also `twice`, and the first holds.

So the P-2026-11-28-2245 doubt is answered: the merge does not catch the duplicate, but the compiler does. Proposed
wording: «… the first holds and the second is a defect, except that a model global replaces a metamodel global of the
same name, silently».

### Fact 7, sources: **corrected** (measured and read)

`netCompile.ts:286-287`:
> `const declared = stc.source ? view.references(t, stc.source) : [];` / `const sources = declared.length > 0 ? declared : owner.has(t) ? [owner.get(t) as string] : [];`

The fallback is **per edge**: Source is read when the edge has a value, otherwise the owner. Measured (F7): presets
`e1:a` (no Source value, takes its owner), `e2:b` (the Source value wins over the owner) and `e3:b` (unowned, with a
Source). The profile half is wrong. `simProfiles.ts:69` gives the closure as `{ anyOf: ['source', 'ownedTransitions'] }`,
and `:265-270` adds `closureRoleOff` only when every role of the item is off. Measured: Source off alone `[]` (valid),
Owned transitions off alone `[]` (valid), both off `closureRoleOff`. Both are `edit` in all seven control-flow
system profiles.

Proposed wording: «the sources of an edge are its values of `simSource` when it has any, else its owner through
`simOwnedTransitions`; a profile must keep at least one of the two active».

## 3. Request 5, measured

### 3.1 The tests and the roles

`model/simulation/bindingCompat.ts:93-96`, SUBCLASS_OF: `initial: 'node', terminal: 'node', accepting: 'node', activityFinal: 'node', fork: 'node', join: 'node', inhibitorArc: 'arc'`.
`:108-110`, VALUES_OF: `ownedTransitions: 'transition', source: 'node', nextState: 'node'`.
Subclass test, `:222-226`: `if (ix.isKind(ctx, id)) warn(…) else if (!ix.isKind(id, ctx)) bad(\`${name} is not a kind of …\`)`.
Reference-type test, `:249-253`: `if (ix.isKind(values, r.type)) warn(…wider than…) else bad(\`${name} does not lead to …\`)`.
Owner test with R-SIM-89, `:235-236`: `} else if (ix.hasCommonConcreteSubclass(owner, feature.owner)) { warn(…) }`.
`hasCommonConcreteSubclass` (`:160-165`) is already present and would serve both tests.

"Forced" means the key written in the bag. The dialog never offers an incompatible candidate unless it is the
current binding (`components/editor-v2/sim/simRolesDraft.ts:433`:
`compat.candidates.filter(c => c.verdict !== 'incompatible' || c.id === current)`), so a forced binding reaches the
engine only through a bag written by hand or by an older profile.

### 3.2 Per role: today's verdict and what the engine does

The fixtures are hand-built (probe lines 143-172). X, Y and Z are classes unrelated to Node and Tr. XN, YN and ZN are
Nodes that are also X, Y and Z, and ZT is a Tr that is also Z. In each row, "the outsider" is the instance of the
mixin class that is not of the target.

| Role := mixin | Verdict today (measured) | Outsider in the run (measured) | Today's `warn` case, same run (measured) |
|---|---|---|---|
| initial := X | `incompatible («X is not a kind of Node»)` | silent skip: only the XN gets a token, no defect | Element: **every** Node gets a token, `tab halted` (overflow at k=1) |
| terminal := X | incompatible | silent skip: final = `b` | Element: final = all Nodes, terminated at σ0 |
| accepting := X | incompatible | silent skip: accepting = `b` | Element: accepting = all Nodes |
| activityFinal := X | incompatible | silent skip: activityFinal = `b` | Element: all Nodes, terminated at σ0 |
| fork := X | incompatible | conformant M1: no effect. Non-conformant M1 (an edge into the outsider): `pseudo-open@c`, where XN gives `not-a-place` | Element: every Node is a fork, every edge is `pseudo-chain`, **the net is empty** |
| join := X | incompatible | as fork | as fork: the net is empty |
| inhibitorArc := X | `incompatible («X is not a kind of Arc»)` | `bad-arc@x`, and the XA is an inhibitor as intended | ArcBase: every Arc is an inhibitor, `bad-arc@a2`, `bad-arc@ab`, t1 has no preset |
| nextState := Tr.nextY | `incompatible («Tr.nextY does not lead to Node»)` | `not-a-place@t2`, the edge is left out, the edge into the YN fires | Tr.nextE: identical outcome |
| source := Tr.srcY | incompatible | `not-a-place@t2`, the edge from the YNI fires | Tr.srcE: identical |
| ownedTransitions := Node.outZ | `incompatible («Node.outZ does not lead to Tr»)` | the owned Z is `no-target@z`. The owned ZN, a Node, is taken as an edge and **stops being a place** (`no-target@zn`). The ZT fires | Node.outB: `no-target@tbase`. Node.outR (Root): an owned Node stops being a place too (`no-target@en`) |

Read: the outsider is skipped because places are filtered by `simNode`
(`netCompile.ts:269-270`, `&& (stc.node ? kind(x, stc.node) : idSet.has(x))`). Fork/join is not filtered by Node
(`:244`, `const isPseudo = (id: string) => kind(id, stc.fork) || kind(id, stc.join);`). `compilePetri` takes every
instance of the inhibitor class as an arc (`:394`). Every owned value becomes an edge whatever its class
(`:259-261`).

### 3.3 Reading

In every role, the mixin outsider is treated no worse than the outsider of today's `warn` case. In the subclass roles
it is treated strictly better: a mixin binding narrows to the Nodes (or Arcs) that are also of the bound class, while
a superclass binding widens to all of them. The one effect that is not a silent skip or a listed defect of the
outsider itself is the ownedTransitions case. There, an owned instance of a mixin type that is also a Node is consumed
as an edge and stops being a place. It still carries a `no-target` defect, and today's `warn` (a type wider than
both) produces the same. Of the probe's 36 checks, 11 pin §3.2.

### 3.4 R5D, the demo metamodels

The probe configures each scene as `sim-verif-bench` does and counts the incompatible candidates of the ten roles
that the paper's rule would move: not a kind either way, a common concrete descendant, and incompatible for that test
alone. Measured: PEST 19 judged, Petri 10, ESM 19, FlowB 46, total 94, and **0** would move. The change would leave
RQ2's judged bindings on the demo metamodels unchanged. It would show only on a metamodel with multiple inheritance
across the role targets.

## 4. What the paper prints

Read and measured (N):

- Roles: `model/simulation/roleCatalog.ts:33-44`, `ROLE_IDS`, with 48 ids. The groups are general 8, controlFlow 5,
  petri 5, events 3, data 5, output 2, which makes **28**, plus dcn 20 (`'staticClass'` … `'responseBound'`,
  `:40-43`).
- Shapes: `simProfiles.ts:19`, `export type ProfileShape = 'controlFlow' | 'petri' | 'dcn';`, so **3** (2 without
  dcn).
- System profiles: `simProfiles.ts:181-210` lists **9**: petri, flowchart, stateMachine, extendedStateMachine, dfa,
  nfa, moore, mealy (8), plus `dynamicClassification` (`:210`, shape `dcn`).

So «28 roles, two shapes and eight profiles» is true of the STC part and false of the catalog as a whole. The paper
needs one sentence saying the dcn group is out of its scope, or it must print 48/3/9.

The `dcn` front, read on `sim-dcn-roles` at `609c49599`
(`docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md:308-327`), asks for **four** ids under two decisions:

- Draft R-SIM-148: `variable` (`simVariable`), `variableDomain` and `variableInitial`, set to edit in Flowchart /
  Activity and in Extended state machine.
- Draft R-SIM-149: `halting` (`simHalting`, node sort), set to edit in Extended state machine.

They need no new shape or profile. With them the STC part has **32 roles**, two shapes and eight profiles. Note that
the draft R-SIM-148 has variables «against a bag global … `twice`, the first one kept», which would change the
wording of fact 6 again if it lands.

## 5. Request 6, a commit to freeze

Conditions, from the memo lines 180-186:

| Condition | At the tip (`9b9773ef8` trunk side of this lane) |
|---|---|
| (a) after request 5 is settled | **open**: answer 1 or 2 has not been given (§7) |
| (b) after `onto-stc-graded` is merged (Alfonso's decision) | **open**: `git merge-base --is-ancestor onto-stc-graded HEAD` gives exit 1, with 11 commits ahead (`git rev-list --count HEAD..onto-stc-graded` = 11, tip `f2e7eb4b2`) |
| (c) after the owner says whether the dcn roles enter the catalog | **open** |
| (d) the printed numbers are true at that commit | **holds** for the STC part (28/2/8), as long as the paper scopes out the dcn group (§4) |
| replaces `8dbba62ff` | `8dbba62ff` is an ancestor of HEAD (exit 0) |

Proposed tag: `stc-paper-eval-1`. It is versioned, so a revised freeze can be `-2` without renaming the first. No tag
was created.

## 6. Dependencies and risks

- If answer 1 is taken, the change touches ratified behaviour (R-SIM-89), and the bindings of RQ2 must be judged
  after it. On the demo metamodels nothing moves (§3.4), so the risk is limited to metamodels with multiple
  inheritance.
- The ownedTransitions outcome (an owned Node that stops being a place) is real under today's `warn` as well. Any new
  warning text for the mixin case should say that the outsider values become edges with no target.
- If the dcn draft R-SIM-148 lands before the freeze, fact 6's wording changes.
- A source-text test is not involved: every claim in §2-§3 is pinned by an executed check.

## 7. Questions

1. Request 5: answer 1 (extend R-SIM-89 to the subclass and the reference-type tests) or answer 2 (keep the code)?
2. Do the four dcn role ids (R-SIM-148, R-SIM-149) enter the catalog before the freeze?
3. Should the paper scope out the dcn group explicitly (28/2/8), or print the full catalog (48/3/9)?
4. Tag name: `stc-paper-eval-1`?

## Decisions taken (unattended)

- I worked below the panel: the bag goes through `runBag`, `compileNet` and `candidates`/`step` with an all-true
  guard oracle and a no-assignment action oracle. "Forced" means written in the bag, because the dialog does not
  offer an incompatible candidate.
- For each role I took three bindings: an ok control, the mixin case, and today's `warn` case, so that the R-SIM-89
  condition is compared with an existing treatment.
- After the first run I corrected one guessed expectation in the probe. I had expected fork := Element to give a
  `pseudo-open` on the non-Node Element. The measurement shows the whole net collapsing into `pseudo-chain`. The check
  now pins what was measured, and the probe commit says so.
- The F4 action check pins "no compiled defect" for `now()` and `if true then 1`. Whether Reset lists them (R-SIM-70
  R4) was read, not run.

## Decisions awaiting Alfonso

- Request 5. Recommended: answer 1, since the measurement shows the mixin outsider treated no worse than today's
  `warn` case and 0 of 94 demo candidates move.
- dcn roles before the freeze. Recommended: decide them first (in or out), because the freeze must print the number
  true at the tag (28 or 32).
- Paper scope of the catalog. Recommended: scope out the dcn group in one sentence and print 28/2/8 (or 32/2/8).
- Tag name. Recommended: `stc-paper-eval-1`.
