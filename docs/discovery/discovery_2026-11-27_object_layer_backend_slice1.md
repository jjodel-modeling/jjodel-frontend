# Discovery: object layer slice 1, the OL-Core IR and the `.smv` back end

- **Prompt-ID**: P-2026-11-27-1630 (`docs/prompts/claude_2026-11-27_1630_prompt_object_layer_backend.md`)
- **Chat**: C-2026-11-27-1430. **Session**: https://claude.ai/code/session_01DQt9R6Nqck63bNfjwzaS2Q
- **Tree**: worktree `/Users/alfonso/jjodel-w-olbackend`, branch `object-layer-backend`, HEAD `0706e5f3f`
- **Executor**: Claude Opus 5.5 (`claude-opus-5-5`)
- **Phase**: 1 of an in-session two-phase lane (RC-21, RC-25); Phase 2 follows in cascade.

This report is a set of hypotheses with evidence, not a reference. Whoever uses it downstream rereads the real files.
Claims are tagged **[read]** or **[measured]** (a run in this phase, HEAD `0706e5f3f`, nuXmv 2.2.0).

## 0. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The fixtures can be written as JjEL text and parsed with the D1 entry points | **holds**, with one gap: `+=` has no parser form (§1) |
| H2 | `bvToSmv` can be wrapped, not edited, for enums, strings, conditionals and implication (R-OL-7) | **holds**: the leaves hook is asked first at every node (§2) |
| H3 | The nuXmv forms the back end needs are accepted by nuXmv 2.2.0 | **holds** on a probe (§4) |
| H4 | `frontend/src/model/objectLayer/` and the new identifiers are free | **holds** (§5) |
| H5 | The pilot properties can be written in the IR | **partly**: JjEL has no temporal operators, so `OlSpec` needs its own temporal tree (§3) |

## 1. Parser entry points

- [read] `frontend/src/jjel/parser/parser.ts:1186`, «`export function parseExpressionStrict(source: string): JjelParserResult`»: guards, right-hand sides, targets of `+=`, and property atoms.
- [read] `parser.ts:1258`, «`export function parseAction(source: string, options?: JjelActionParseOptions): JjelActionParserResult`», whose doc reads «Parse an action, `<target>.[attribute] := <expression>`»: the `:=` actions of the fixtures.
- [read] `frontend/src/jjel/types/ast.ts:427-431`: «the target is a state access whose attribute is never `marked` or `tokens` (R-SIM-30)». The Petri marking is a `tokens` attribute written with `+=` (R-OL-4), which `parseAction` does not know. The fixture helper therefore parses a `+=` action as two `parseExpressionStrict` calls, target and value. `OlAssign` stores both as `JjelExpression`, the target always a `StateAccess`.

## 2. AST node kinds and the `SmvLeaves` contract

- [read] `frontend/src/model/simulation/bvToSmv.ts:244-246`: «`export function bvToSmv(e: JjelExpression, leaves: SmvLeaves): SmvText { const leaf = leaves(e); if (leaf) return leaf;`». The hook is asked at every node, root included, so the wrapper can take over any subtree.
- [read] `bvToSmv.ts:21-24`: `SmvType` is `word | integer | boolean`. An enumeration cannot be returned through the hook.
- [read] `bvToSmv.ts:247-275`: it prints `Literal` (integer, boolean), `FunctionCall` `bits`/`sbits`, `Unary`, `Binary`, `MethodCall`, `MemberAccess` (`.width`, `.signed`, zero-argument methods); anything else is a `SmvTranslationDefect`.

Contract adopted by `olExprToSmv.ts`:

1. The flattener (`olFlatten.ts`) first resolves every expression against the frozen structure. `self`, bound variables, frozen references and frozen attributes fold away; state reads, inputs and parameters become a synthetic leaf node `OlLeaf` (outside the `JjelExpression` union, cast at the boundary); the boolean quantifiers `coll.all(x => p)`, `coll.any`, `coll.none` and `exists x in coll such that p` unroll over frozen collections (§3.5). JjEL's `forall` is a set comprehension (`ast.ts:255-262`), not a quantifier, and stays a defect.
2. The wrapper handles itself: `OlLeaf`, string `Literal`, `IfThenElse` (printed `(c ? a : b)`), `Implies` (`(a -> b)`), and `Binary` `==`/`!=` when an operand is an enumeration. Its type union is `SmvType` plus `{ kind: 'enum', literals }`.
3. Everything else goes to `bvToSmv` with a hook that returns the wrapper's translation for the node kinds of (2) and `null` for the node being delegated. An enumeration reaching `bvToSmv` (arithmetic on an enum) is a defect.
4. Range attributes read as `integer`, as `bvToSmv` already types integers without range (`bvToSmv.ts:21-24`).

Constant folding beyond frozen navigation, boolean constants and object identity is not done in slice 1: the parity test against the JS printer's fold (R-OL-7) needs `codegen/`, which this lane may not import, and belongs to slice 2 (front end C).

## 3. IR choices not fixed by the note

- References between IR elements are by name (`supers: string[]`, `class: string`), as fixtures are plain values.
- State attributes are read and written as `x.[a]`, frozen features as `x.f`, as in R-SIM-40. The other form is a defect.
- Inputs read as `input.x`; parameters as the bare identifier of the parameter.
- `OlSpec.formula` is an `OlFormula`: a tree of `G F X U` (and `AG EF AX EX` for CTL), `not and or implies`, whose atoms are JjEL expressions where object names resolve to objects. [read] JjEL has no temporal operator (`ast.ts:83-104`).
- Extension triggers: an extending operation with a non-empty trigger list different from the base is a defect.
- Cross-contribution overlap is a defect for `+=` too (R-OL-2 reads «a contribution may not write a target written by an inherited contribution»); `+=` sums only within one contribution (R-OL-4).

## 4. The nuXmv forms

[measured] `/tmp/ol-s1/probe.smv`, run with `go; check_fsm; check_invar; quit`, exit 0: `IVAR ev : {eps, a}`, a `DEFINE` reading it, `(x + 1) in 0..3`, the ternary `(TRUE ? x + 1 : x)`, `ASSIGN next(x) := case halted | halting : x; en : ...; TRUE : x; esac` with `x : 0..3`, and an absorbing `halted`. Verbatim output: «`-- invariant x <= 3  is true`», and `INVARSPEC !halted` false with a trace ending «`halted = TRUE`». The out-of-range value is only tested, never assigned, so nuXmv raises no range error (discovery D3 (c)).

## 5. Name mangling and its inverse

- State variable: `<object>_<attribute>`; input: `input_<name>`; parameter: `<object>_<operation>_<param>`; selector value: `<object>_<operation>`; enabledness `en_<object>_<operation>`; halting condition `halt_<object>_<operation>` (Interleave) or `halting` (Sync); fixed names `sel`, `ev`, `eps`, `idle`, `halted`, `any_enabled`.
- Components must match `[A-Za-z][A-Za-z0-9_]*` and avoid the nuXmv keywords. `_` inside a name makes the scheme non-injective in general (`a_b`.`c` against `a`.`b_c`), so the back end checks every generated identifier against every other and against every enum literal, and a collision is a defect. The inverse is the table the back end returns with the text (`names: Map<smvName, OlSmvName>`), total over the identifiers it emits.
- [measured] `command grep -rlw` over `frontend/src` and `frontend/scripts` for `OlProgram OlClass OlOperation OlObject OlAction OlAssign OlForEach OlType OlSpec OlFormula OlDefect OlFlatProgram OlFlatOperation OlWrite OlLeaf OlSmvResult OlSmvName olFlatten olToSmv olExprToSmv olPrint olPrintExpression smvName objectLayer`: 0 files each. Positive control through the same command: `bvToSmv`, 3 files. `ls frontend/src/model/objectLayer`: «No such file or directory».

## 6. Risks

1. Sync obligations over guards that read an `IVAR` (events, inputs, parameters): nuXmv refuses an input in `INVARSPEC`; the back end emits `LTLSPEC G !(en_a & en_b)` instead. To confirm in Phase 2 with a probe.
2. The `OlLeaf` cast outside the `JjelExpression` union is invisible to the type checker; it is confined to `olFlatten.ts` and `olExprToSmv.ts`.
3. No pilot uses events, parameters, `replaces` or Sync obligations, so those rules are covered by unit fixtures only, plus ad hoc nuXmv runs recorded in the closing report.
4. The goldens pin the printer's layout; a layout change rewrites four files.

## Decisions taken (unattended)

1. `+=` actions are parsed as two `parseExpressionStrict` calls in the fixture helper (§1).
2. `OlSpec` carries its own temporal tree with JjEL atoms (§3).
3. `halted` and `INVARSPEC !halted` are emitted in every program, also where no step can leave a domain, so every golden has the same shape.
4. The `ev` `IVAR` is emitted only when the program declares events (discovery D2, 1).
5. Name collisions are defects, and the inverse map is returned, not derived (§5).
6. Constant-folding parity with the JS printer moves to slice 2 (§2).

## Decisions awaiting Alfonso

None: no item of the RC-26 list is touched.

## 7. Phase 2 results (code commit `b0f76a11d`)

### 7.1 nuXmv on the goldens

[measured] nuXmv 2.2.0, each golden copied to `/tmp`, commands `go; check_fsm; check_invar; check_ltlspec; quit`. Every verdict matches `docs/pilots/nuxmv-object-layer/README.md`; no finding.

| golden | `check_fsm` | properties |
|---|---|---|
| `petri.smv` | total, no deadlock | `!halted` true; `p1_tokens + p2_tokens = 1` true; `G F p2_tokens = 1` true; `F G p1_tokens = 1` false, with counterexample |
| `counter_word.smv` | total | `!halted` true; both invariants true; `G (c_n = 0ud8_255 -> X c_n = 0ud8_0)` true |
| `shift_interleave.smv` | total | `!halted` true; `G (s1_v = 0ud8_5 -> X s2_v = 0ud8_5)` false, with counterexample |
| `shift_sync.smv` | total | `!halted` true; the same LTL true |

The Petri capacity case now goes through `halted`: the bound is not in `en_t1_fire`, it is `halt_t1_fire`, and `!halted` is true on the pilot net.

### 7.2 Ad hoc probes (Risk 1 and halted reachability)

[measured] Generated by `olToSmv` from a throwaway test, deleted after the run, and checked with the same commands.

- Over-bound net (`p1 = 3`, `p2 = 3`, `t1 : p1 -> p2`, capacity 3): total; `INVARSPEC !halted` false, with counterexample. `halted` is reachable and absorbing, so the stutter branch keeps the relation total.
- Sync, two writers of `r.v` in one object, `up` triggered by event `go`: the obligation is printed as `LTLSPEC G !(en_r_up & en_r_down)`, accepted, true; total. Risk 1 is closed.

### 7.3 Mutation bench

23 mutations over `olFlatten.ts` (18) and `olToSmv.ts` (5), each applied alone, `vitest run src/model/objectLayer`, source restored: 23 killed. Two survived the first run (a `for` writing only its first object, an extension write printed without its guard); a fan-out `for` test and a guarded-extension printer test were added. The list is in the commit message.

### 7.4 Decisions taken in Phase 2 (unattended)

7. A Sync obligation is printed as `LTLSPEC G !(en_a & en_b)` when the guards read an `IVAR` (events, inputs, parameters), else as `INVARSPEC` (§7.2).
8. A `+=` of an extending contribution on a target of an inherited contribution is a defect too (`inherited-target`, R-OL-2 read strictly); `+=` sums only within one contribution.
9. An extension that declares different non-empty triggers, or any parameter, is a defect (`extension-triggers`, `extension-params`): it must `replaces`.
