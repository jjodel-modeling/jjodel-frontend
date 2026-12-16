# Discovery: JjSem `div` and `mod`, with Pascal-0 as a fixture

- Prompt-ID: P-2026-12-16-1709 (`docs/prompts/` entry of commit `06cc30989`), chat C-2026-12-16-1112
- Session: 2156f5aa-5f79-48ea-aab3-d1fd3a3db7f0
- Tree: `~/jjodel-w-jjsemdiv`, branch `jjsem-div-mod`, HEAD `06cc3098981318534bdcfc099e399d1a71fcb43d`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- nuXmv: `~/.local/bin/nuXmv`, banner «This is nuXmv 2.2.0 (compiled on Fri May 29 13:28:37 2026)»
- This report is a set of hypotheses with evidence, not a definitive reference. Read only: no file of the tree was
  changed. The probes live in `/tmp/p1709/` (`.smv`, `.cmd`, `jjel.mts`), outside the repo.

## Hypotheses under test

| # | Hypothesis (chat's starting point) | Verdict |
|---|---|---|
| H1 | nuXmv `/` truncates towards zero and `mod` is the remainder that goes with it | holds (measured, §1) |
| H2 | a zero divisor can be made a halt «like the domain one», through `haltWhen`/`haltUnless` | partly: a halt yes, `haltWhen` no (§2.3) |
| H3 | the compiler can report a constant zero at once | holds (§2.4) |
| H4 | `div` and `mod` can be reserved without a clash | holds on what exists (§4) |
| H5 | the OL already carries integer division down to the `.smv` | falsified (§2.2) |

## 1. Q1, the value on negative operands

**Measured, nuXmv 2.2.0, BDD engine (`go`, `check_invar`), `/tmp/p1709/signs.smv`.** All eleven invariants true:

```
-- invariant 7 / 3 = 2  is true
-- invariant -7 / 3 = -2  is true
-- invariant 7 / -3 = -2  is true
-- invariant -7 / -3 = 2  is true
-- invariant 7 mod 3 = 1  is true
-- invariant -7 mod 3 = -1  is true
-- invariant 7 mod -3 = 1  is true
-- invariant -7 mod -3 = -1  is true
-- invariant (y != 0 -> x = (x / y) * y + x mod y)  is true                     (x : -7..7, y : -3..3)
-- invariant (y != 0 -> x / y = <truncated |x| / |y| with the sign rule>)  is true
-- invariant (y != 0 -> (x mod y = 0 | (x mod y > 0 <-> x > 0)))  is true
```

The MSAT engine (`go_msat`, `msat_check_invar_bmc`) gives the same eight constant verdicts.

**Measured, JjEL evaluator on HEAD** (`npx tsx /tmp/p1709/jjel.mts`, the real `JjelEvaluator`):

| a | b | `/` | `%` | `.div()` | `.mod()` | `(a - a % b) / b` | `if b == 0 then 0 else a % b` |
|---|---|---|---|---|---|---|---|
| 7 | 3 | 2.333… | 1 | 2 | 1 | 2 | 1 |
| -7 | 3 | -2.333… | -1 | -3 | 2 | -2 | -1 |
| 7 | -3 | -2.333… | 1 | -3 | -2 | -2 | 1 |
| -7 | -3 | 2.333… | -1 | 2 | -1 | 2 | -1 |
| 7 | 0 | null | null | null | null | null | 0 |

Python (`python3 -I`), for the independent interpreter: `//` and `%` floor, as `.div()` and `.mod()`.

Readings:
- JjEL `%` is the nuXmv `mod` on all four sign pairs (JS remainder, sign of the dividend).
- `.div()` floors (`numbers.ts:259-260`, «`return Math.floor(num / divisor);`»). `.mod()` takes the sign of the
  divisor (`numbers.ts:252-253`, «`return ((num % divisor) + divisor) % divisor;`»). Its comment «always
  positive» (`numbers.ts:250`) is wrong for a negative divisor: `7.mod(-3)` is `-2`, measured.
- JjEL `/` is real division and is `null` at zero (`evaluator.ts:516-519`, «`if (right === 0) return null;`»);
  `%` likewise (`evaluator.ts:523-526`).
- `(a - a % b) / b` gives the truncated quotient exactly (`a - a % b` is a multiple of `b`).
- JS yields `-0` for `-6 % 3` and `Math.trunc(-1/3)` (measured, `node -e`: `Object.is(-6%3,-0)` true). `-0 === 0`
  holds, but vitest's `toEqual(0)` fails on `-0`: the Phase 2 tests and the static fold must normalise.

**Pascal (read, not measured; fpc is not installed, `which fpc` exit 1).** ISO 7185 §6.7.2.2, recalled: `div`
truncates; `i mod j` is an error for `j <= 0` and otherwise lies in `0 .. j-1`. Turbo and Free Pascal: `mod` is the
truncated remainder. Pascal-0's programs have non-negative operands, where all conventions agree.

**Recommended (Q1):** JjSem `div` truncates and `mod` is the truncated remainder, the nuXmv operators as they are.
The JjEL text: `%` for `mod`, `(a - (a % b)) / b` for `div`. A language with another convention, ISO `mod` included,
writes it in its own `eval`.

## 2. Q2, zero

### 2.1 What nuXmv does (measured, BDD engine)

| probe | form | result |
|---|---|---|
| z1 | `INVARSPEC (x / 0) = 0` | `file z1.smv: line 3: Division by zero`, exit 255 |
| z2 | `DEFINE q := x / y` with `y : -3..3` | `line 3: Division by zero`, exit 255 |
| z5 | `next(x) := (x / y) mod 8` | `line 5: Division by zero`, exit 255 |
| z6 | `next(x) := case pc = b : x / (y - y); TRUE : x; esac`, with `pc = b` unreachable | `line 5: Division by zero`, exit 255 |
| z3, t11 | `y != 0 & x mod y = 0` | accepted (verdict computed) |
| z7, t12 | `y = 0 \| x mod y = 0` | accepted |
| z4, t4 | `case y != 0 : x / y; TRUE : 0; esac` | accepted |
| t1..t3, t13, t14 | `(y = 0 ? 0 : x / y)`, also in `ASSIGN next(x)` and in `TRANS` | accepted |

So in nuXmv a zero divisor is not a run-time value. It is a refusal of the whole model at `go`. The refusal comes
whenever some valuation of the encoded domain, reachable or not (z6), reaches a division whose divisor is 0 and
that no enclosing `&`, `|`, `->`, `case` or `?:` masks on the divisor's own value.

MSAT engine (`go_msat`, `msat_check_invar_bmc`): it refuses z3, t11, t12, t13 and t14 as well, and accepts only
`?:`/`case` inside a `DEFINE` (t1..t5, u1, u4). The project drives nuXmv only through the BDD engine. Measured over
`frontend/src` and `frontend/scripts`: `'go'` 157 times, `'check_invar'` 7, `'check_ltlspec'` 6, `go_msat` 0;
positive control: the same `grep -rhoE` finds the three BDD commands.

### 2.2 What the tree does today (read)

- The `.smv` printer refuses `/` and `%` outright. `bvToSmv.ts:136-147` takes only `+ - *`, the comparisons and
  `and/or`, else «``throw new SmvTranslationDefect(`${label} has no nuXmv translation`);``». `olExprToSmv.ts:156-157`
  delegates every binary but `==`/`!=` to it: «`if (e.operator !== '==' && e.operator !== '!=') return delegate(e);`».
  **H5 falsified.**
- The closures compile `/` and `%` through the evaluator (`olCompileExpr.ts:41`, `BINARY` lists them; `default:` at
  `:76` calls `apply`), and `IfThenElse` (`:113-118`). So a JjEL text with `%`, `/` and `if then else` does not fall
  back.
- `subsetChecker.ts:234-235` (T-DIV, T-MOD) belongs to the net and guard path. No file under `model/objectLayer`
  imports it (`grep -rln subsetChecker model components`: six files in `model/simulation`, none in
  `objectLayer`). It stays as it is.
- The nucleus checks the halts in this order: explicit `halt` first (`olNucleus.ts:459-460`), then the writes'
  domain (`:472-473`, «`return halted({ kind: 'domain', ...`»), then `haltWhen` (`:482-485`).

### 2.3 How to make zero a halt on both sides

`haltWhen` does not do it. The writes are evaluated before `haltWhen` (`olNucleus.ts:465-487`). At a zero divisor
JjEL gives `null`, so the step would stop as `domain` or `action-defect`, not for its own reason. A `haltWhen` that
comes first would mean reordering the OL nucleus, which is a core change.

Proposed instead, entirely in the opsem compiler:

1. **Undefinedness predicate** `Z(e)` over `OpsemDyn`, built at compile time, left to right (Q3):
   `Z(a div b) = Z(a mod b) = Z(a) | Z(b) | b = 0`; `Z(a & b) = Z(a) | (a & Z(b))`; `Z(a | b) = Z(a) | (!a & Z(b))`;
   otherwise the disjunction over the operands; `Z(constant) = Z(var) = false`. `b = 0` is dropped statically when
   `b` is an integer constant other than 0, or a state variable whose range excludes 0 (in `goldbach.pas`,
   `d : 2..6`).
2. **Per position** `p`, `Zp` is the disjunction over the rule instances at `p` of `Z(g_r) | (g_r & Z(w_r))`.
   Here `g_r` is the guard and `w_r` the values written.
3. When `Zp` is not `false`, every instance at `p` gets `pre := (pc = p & !Zp) & g_r`, with `!Zp` first. A new
   operation `z_<id>` gets `pre := pc = p & Zp` and `halt: true`. Its comment reads «division by zero at `<id>`»,
   and its trace gives the rule and line of the first dividing expression.
4. **Printing**: every `a div b` and `a mod b` goes into the JjEL already total:
   `(if b == 0 then 0 else (a % b))` and `(if b == 0 then 0 else ((a - (a % b)) / b))`. The mask is never taken on
   a step, because the guard excludes it. It is there so that BDD encoding accepts the `ASSIGN`/`TRANS` branches
   and the over-bound tests of `outOfDomain` (`olToSmv.ts:197-200`), whose `case` is guarded by `sel`, an `IVAR`
   that does not mask the divisor.
5. **`olExprToSmv`**: `%` between integers becomes `mod`. `/` becomes the nuXmv `/` only in the exact shape
   `(x - (x % y)) / y`, structurally equal `x` and `y`; any other `/` stays a defect, as today. Programs with `%`
   are refused today, so no existing `.smv` changes.

The two sides then state the same fact. In the nucleus, `z_<id>` is the only enabled instance and its explicit halt
comes first (`olNucleus.ts:459-460`): the outcome is `ol-halt` with cause `halt` on `ol:<object>.z_<id>`. The panel
says «Halted: ol:main.z_… halts.» (`simBridge.ts:1289`). In nuXmv the same instance sets `halted`, so
`INVARSPEC !halted` is false with a trace of the same length.

Alternative B: a `HaltReason` kind of its own, `division`, in `netTypes.ts`, `olNucleus.ts`, `olToSmv.ts` and
`simBridge.ts`. That is the OL core and the D/L-neutral net types: a new member of an exported union (rule 11 allows
only optional properties) and a core change (rule 5). It would give every OL front end the halt, not only JjSem.
Not recommended for this lane.

**Recommended (Q2):** option A, a halting operation per position, compiled from `Z`, with masked JjEL. No OL
core change.

### 2.4 Constant zero (read)

The static fold is `opsemCompile.ts:515-527`. Both sides are already evaluated (`:490-493`, «`const r =
this.ev(e.right, env);`»). A static `div`/`mod` by `0` throws a located `CompileError` `division-by-zero`, in
`eval`, in equations and in domains alike (`domain()` folds at `:553-557`). This applies even under a static
`false &`, since a literal division by zero is a defect of the text (Free Pascal rejects it at compile time too;
read, not measured). **H3 holds.**

## 3. Q3, the other operand

On the nucleus, `&` and `|` already short-circuit left to right, on all three readers:

- `opsemDynEval` (`opsemCompile.ts:202-203`, «`case '&': return (a as boolean) && (b as boolean);`», with `b`
  evaluated eagerly at `:197` but on total values);
- the closures (`olCompileExpr.ts:48-53`, «`if (a === false || ...) return false;`» before `r(v)`);
- the JjEL evaluator (`evaluator.ts:457-462`, «`and`/`or` short-circuit (SPEC §Operators): a non-bit-vector left
  operand that decides the result leaves the right one unevaluated»).

nuXmv BDD accepts `y != 0 & x mod y = 0` (z3) and `y = 0 | x mod y = 0` (z7), so the masking agrees.

**Recommended (Q3):** left to right, short-circuit, written into `Z` (§2.3, step 1). `(d <> 0) and (n mod d = 0)`
does not divide when `d` is 0, on the nucleus and in nuXmv alike, since `Z` is printed explicitly and not left to
the engine. Pascal-0's `eval` maps `and` to `&` (`pascal0.frag.opsem:15`), so the rule reaches Pascal.

## 4. Q4, reserved words

- The reserve would go in `OPSEM_KEYWORDS` (`opsemTypes.ts:183-186`). Three readers pick it up with no change of
  their own:
  - the parser's `KEYWORDS` (`opsemParse.ts:24`);
  - the binder generator of the desugarer (`opsemDesugar.ts:315`, «`const reserved = new Set([...OPSEM_KEYWORDS,
    ...OPSEM_FRAGMENT_KEYWORDS]);`»);
  - Monaco (`opsemMonaco.ts:157`, «`keywords: [...OPSEM_KEYWORDS, ...OPSEM_FRAGMENT_KEYWORDS],`»).

  So `src/codegen/textual`, owned by P-2026-12-16-1708, is not touched.
- R-OPS-30's scope carries over. After a dot, `member()` takes keywords (`opsemParse.ts:102-106`), so `x.mod` and
  `x.[div]` stay free. Quoted literals stay free (`"mod":` in a `case op of`), and so do class names in another case
  (`Mod`).
- **Clashes, measured:**
  - `grep -rnwE "div|mod" model/opsem` finds nothing (exit 1). Positive control: the same command on
    `codegen/textual/__tests__/oracle.ts` finds `mod` at :244.
  - The binders of every fixture under `model/opsem/__tests__/fixtures` are single letters (count by `awk` over the
    declaration heads: `p`, `w`, `i`, `v`, `k`, `a`, `f`, `b`).
  - The generated binders are the class's initial (`opsemFragLayout.ts:1224`, `opsemPatch.ts:516`,
    `opsemFragments.ts:511`, `opsemDesugar.ts:298`).
  - In `docs/` and `frontend/src`, no `<head> <Class> div|mod` and no `div|mod` followed by `.` or `:=` (the
    matches are prose).
  - Not measured: user texts outside the repo, and a metaclass named `div` or `mod` in lower case.
- `/` is not a candidate: it is already the effect separator (`opsemParse.ts:22`, `PUNCT` holds `'/'`;
  `pascal0.frag.opsem:28`, `a -> final / ...`).

**Recommended (Q4):** reserve `div` and `mod` in `OPSEM_KEYWORDS`, with R-OPS-30's scope.

## 5. Q5, everything that walks an operator

| site | what changes |
|---|---|
| `opsemTypes.ts:38` `OpsemBinaryOp` | `\| 'div' \| 'mod'` (a union widened, not an interface) |
| `opsemParse.ts:71-73` `BINARY_LEVELS`, `:425` | level 4 takes `div`, `mod`; the loop tests `kind === 'p'` and must accept the two words |
| `opsemCompile.ts:37` `DynOp`; `:140-142` `JJEL_OP`; `:157-160` `INFIX_OP`/`INFIX_PREC`; `:179` associativity (neither is); `:193-211` `opsemDynEval`; `:515-527` fold; `:762` `isBooleanDyn` | the `Record<DynOp, …>` tables fail typecheck until filled; `opsemDynText` prints the masked form (§2.3, step 4) |
| `opsemCompile.ts:725-752` `instance`, `:630-651` operations | `Z`, `!Zp`, `z_<id>` |
| `opsemCompile.ts:805-821` `overlap` | reads the guards as printed. With `!Zp` first and `&&`, no spurious nondeterminism between the two arms of a `test` when both would divide by zero |
| `opsemFragments.ts:169` `PREC` | `div: 5, mod: 5`; a missing entry gives `undefined` and wrong parentheses |
| `opsemFragments.ts:309`, `opsemRename.ts:121`, `opsemCheck.ts:37,133`, `opsemGraph.ts:62-102` | generic over `binary`/`bin`: no change (read) |
| `olExprToSmv.ts:156-166` | `%` → `mod`, the quotient shape → `/` (§2.3, step 5) |
| `olPrint.ts:26` | prints any JjEL: no change |
| `opsemMonaco.ts:157` | colours them through `OPSEM_KEYWORDS`: no change |

The «domain analysis of writes» is the OL's `outOfDomain` (`olToSmv.ts:197-200`). It tests the printed value,
masked, so it needs no change.

## 6. Phase 2 file list

Code (6):
1. `frontend/src/model/opsem/opsemTypes.ts`
2. `frontend/src/model/opsem/opsemParse.ts`
3. `frontend/src/model/opsem/opsemCompile.ts`
4. `frontend/src/model/opsem/opsemFragments.ts`
5. `frontend/src/model/objectLayer/olExprToSmv.ts`
6. `frontend/src/model/opsem/__tests__/pascal0.test.ts` (new): the acceptance tests 1 to 6 and an independent
   interpreter

Fixtures (data, not code):
- `pascal0.ebnf`: `Term` takes `"div"` and `"mod"`.
- `pascal0.frag.opsem`: two arms, `"div": eval(left) div eval(right)` and `"mod": eval(left) mod eval(right)`.
- `goldbach.pas`: the two `r` loops become `n mod d`.
- New `divzero.pas` and `guarded.pas`, for Q2 and Q3.

Possibly a case in the existing `objectLayer` test of `olExprToSmv`. Layers reached: opsem and the OL's `.smv`
printer, both named by the prompt («down to the .smv»). No critical-zone file (§3.1).

## Questions

1. Q1: is truncation, the nuXmv convention, the convention of JjSem `div`/`mod`? Recommended: yes; another
   convention goes in the language's `eval`.
2. Q2: is the zero halt an explicit-halt operation `z_<id>` per position, compiled by opsem (A), rather than a new
   `HaltReason` in the OL core (B)? Recommended: A.
3. Q2b: is a constant zero divisor a compile error even where it is statically unreachable? Recommended: yes.
4. Q3: left to right, with `&` and `|` short-circuiting, the same in the nucleus and nuXmv through the printed
   `Z`? Recommended: yes.
5. Q4: are `div` and `mod` reserved in `OPSEM_KEYWORDS` with R-OPS-30's scope? Recommended: yes.
6. Q5: does Phase 2 touch the six code files of §6 plus the fixtures, `codegen/textual` untouched? Recommended: yes.
7. Side note: the `.mod()` comment «always positive» in `numbers.ts:250` is wrong for a negative divisor. A ticket,
   or leave it? Recommended: a ticket, out of this lane.

```findings
{"id":"P-2026-12-16-1709#F1","hypothesis":"JjEL % equals nuXmv mod on the four sign pairs; nuXmv / truncates","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/jjel/evaluator/evaluator.ts","blob":"7d84b7b3cc33f9ba244fafea9651d2dbd8e517a2","lines":"516-528"}],"depends_on":[{"path":"frontend/src/jjel/evaluator/evaluator.ts","blob":"7d84b7b3cc33f9ba244fafea9651d2dbd8e517a2"}],"quote":"if (right === 0) return null;"}
{"id":"P-2026-12-16-1709#F2","hypothesis":"JjEL .div() floors and .mod() takes the sign of the divisor","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/jjel/evaluator/builtins/numbers.ts","blob":"32123f88d31c54d798308cffad123cf494a7b705","lines":"250-261"}],"depends_on":[{"path":"frontend/src/jjel/evaluator/builtins/numbers.ts","blob":"32123f88d31c54d798308cffad123cf494a7b705"}],"quote":"return Math.floor(num / divisor);"}
{"id":"P-2026-12-16-1709#F3","hypothesis":"the OL .smv printer already translates / and %","outcome":"falsified","kind":"read","rests_on":[{"path":"frontend/src/model/simulation/bvToSmv.ts","blob":"013a15ac2bae6bb5e433b5b61bb6acd019c88c5f","lines":"136-147"}],"depends_on":[{"path":"frontend/src/model/simulation/bvToSmv.ts","blob":"013a15ac2bae6bb5e433b5b61bb6acd019c88c5f"},{"path":"frontend/src/model/objectLayer/olExprToSmv.ts","blob":"12e1f0088242e7be3476711af6f6d11d59314571"}],"quote":"throw new SmvTranslationDefect(`${label} has no nuXmv translation`);"}
{"id":"P-2026-12-16-1709#F4","hypothesis":"a haltWhen for zero would be reported as its own reason by the nucleus","outcome":"falsified","kind":"read","rests_on":[{"path":"frontend/src/model/objectLayer/olNucleus.ts","blob":"f7078db9bc2cec2fe3c6aac3f8235ddf7172af24","lines":"459-487"}],"depends_on":[{"path":"frontend/src/model/objectLayer/olNucleus.ts","blob":"f7078db9bc2cec2fe3c6aac3f8235ddf7172af24"}],"quote":"return halted({ kind: 'domain', element: w.element, attr: w.attr, value: w.value });"}
{"id":"P-2026-12-16-1709#F5","hypothesis":"the parser's binary loop accepts only punctuation operators","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemParse.ts","blob":"cf354ba36771595a07b64a7d4da48b5a02f2a977","lines":"71-73"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemParse.ts","blob":"cf354ba36771595a07b64a7d4da48b5a02f2a977"}],"quote":"['|'], ['&'], ['=', '!=', '<', '<=', '>', '>='], ['+', '-'], ['*'],"}
{"id":"P-2026-12-16-1709#F6","hypothesis":"reserving in OPSEM_KEYWORDS reaches parser, desugarer binders and Monaco without touching codegen/textual","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemDesugar.ts","blob":"3f97b17367358e4f69594cc956827e34d5e33f16","lines":"315"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemTypes.ts","blob":"82e368bdb059d40bd569c9e2865319e7b05c5120"},{"path":"frontend/src/codegen/textual/ui/opsemMonaco.ts","blob":"d82c8a161e54efce8c86d920b11bce35f5ac954f"},{"path":"frontend/src/model/opsem/opsemParse.ts","blob":"cf354ba36771595a07b64a7d4da48b5a02f2a977"}],"quote":"const reserved = new Set([...OPSEM_KEYWORDS, ...OPSEM_FRAGMENT_KEYWORDS]);"}
{"id":"P-2026-12-16-1709#F7","hypothesis":"the fragment printer's precedence table must learn div and mod","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"a3615928beb7c93c5bc4dc649fb1361a07abf7e0","lines":"169"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"a3615928beb7c93c5bc4dc649fb1361a07abf7e0"}],"quote":"const PREC: Record<string, number> = { '??': 0, '|': 1, '&': 2, '=': 3, '!=': 3, '<': 3, '<=': 3, '>': 3, '>=': 3, '+': 4, '-': 4, '*': 5 };"}
{"id":"P-2026-12-16-1709#F8","hypothesis":"the OL closures compile %, / and if-then-else without falling back","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/objectLayer/olCompileExpr.ts","blob":"c3840576810023d18b140e1dae5f56d43e985c5a","lines":"41"}],"depends_on":[{"path":"frontend/src/model/objectLayer/olCompileExpr.ts","blob":"c3840576810023d18b140e1dae5f56d43e985c5a"}],"quote":"const BINARY = new Set<string>(['+', '-', '*', '/', '%', '==', '!=', '<', '>', '<=', '>=', 'and', 'or']);"}
{"id":"P-2026-12-16-1709#F9","hypothesis":"the over-bound test of a write prints the written value as is, so a division in it must be masked","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/objectLayer/olToSmv.ts","blob":"fe98a62aa8ec4b9bb1855d156954da7526fb4005","lines":"197-200"}],"depends_on":[{"path":"frontend/src/model/objectLayer/olToSmv.ts","blob":"fe98a62aa8ec4b9bb1855d156954da7526fb4005"}],"quote":"return `!(${value} in ${w.type.lo}..${w.type.hi})`;"}
{"id":"P-2026-12-16-1709#F10","hypothesis":"the static fold of the compiler evaluates both operands before folding","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemCompile.ts","blob":"14c8529e869c64cfe9e15e08d983e96874a9cdfc","lines":"490-493"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemCompile.ts","blob":"14c8529e869c64cfe9e15e08d983e96874a9cdfc"}],"quote":"const r = this.ev(e.right, env);"}
```
