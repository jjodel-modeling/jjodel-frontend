# JjEL — Jjodel Expression Language Specification

## 1. Objectives and Design Principles

JjEL is a declarative expression language designed for navigating, querying, and transforming models within the Jjodel ecosystem.

### Design Criteria

1. **Maximum declarativity** — The user describes *what* they want, never *how* to compute it. No assignment, no loops, no mutation. Every expression is pure and produces a value without side-effects.

2. **Minimum cognitive load** — Few rules to remember, minimal syntax, no boilerplate. The most frequent MDE operations (naming convention conversion, hierarchy navigation, type filtering) are available as native methods.

3. **Maximum intuitiveness** — Textual logical operators (`and`, `or`, `not`), natural-language-like constructs (`forall`, `exists`, `implies`), and null-safe navigation (`?.`, `??`) that reads almost like prose.

### What JjEL Is NOT

| JjEL is not... | Because... |
|-----------------|------------|
| A constraint language (like OCL) | It does not assert what must be true — it computes values and selects sets. A validation rule (§8.4) is what asserts: it requires a JjEL boolean to hold on each instance |
| A programming language (like JS) | No variables, no loops, no side-effects, no I/O |
| A transformation language (like JjTL) | It does not define rules — it provides expressions *inside* rules |
| A query language (like SQL) | It does not query a database — it navigates a model graph in memory |

### Positioning

```
Formal constraints    Set-theoretic expressions    Scripting models         Programming
◄────────────────────────────────────────────────────────────────────────────────────────►
OCL                   JjEL                         EOL                      JavaScript

"what must             "which elements,             "manipulate the          "general-purpose
 be true"               which values"                model"                   computation"
```

JjEL has a **set-theoretic** semantics: its core construct (`forall`) selects and transforms sets of elements. It is more computational than OCL, more declarative than EOL, and specifically designed for the MDE domain.

**Scope boundary:** JjEL provides expressions for JjTL (Model-to-Model transformations). JjTL does not cover Model-to-Text generation (M2T). M2T has two homes that coexist: the legacy `DState.languages` subsystem (`doM2T`, with engines such as Handlebars), left as it is, and the code generator in `frontend/src/codegen/`, whose templates are JjEL interpolated strings (§9.4; R-GEN-10, R-GEN-13).

---

## 2. Types and Values

### Primitive Types

| Type | Literals | Examples |
|------|----------|---------|
| `EString` | Double-quoted strings | `"hello"`, `"Customer"` |
| `EInt` | Integer numbers | `0`, `42`, `-7` |
| `EDouble` | Decimal numbers | `3.14`, `.5`, `-2.7` |
| `EBoolean` | Boolean keywords | `true`, `false` |
| `null` | Null keyword | `null` |

### Composite Types

| Type | Literal | Examples |
|------|---------|---------|
| Array | `[elements]` | `[]`, `[1, 2, 3]`, `["a", "b"]` |
| Object | `{key: value, ...}` | `{}`, `{name: "hello", count: 42}` |
| Function | Lambda expressions | `a => a.name` |
| BitVector | none yet; built by `bits(w, v)` / `sbits(w, v)` | `bits(8, 255)`, `sbits(4, -1)` (§7.5) |

### Type Hierarchy (for `is` operator)

The `is` operator checks type membership including supertypes:
- Primitive aliases: `EString`/`String`, `EInt`/`Integer`, `EDouble`/`Double`/`Number`, `EBoolean`/`Boolean`
- Collection aliases: `Array`/`List`/`Collection`
- `Object`, `Null`
- `BitVector` (not an `Object`)
- JjOM types: `DClass`, `DPackage`, `DEnumerator`, etc.
- Model classes: a model instance is a `T` when its class (`instanceOf`), or a class it inherits from transitively (`superTypes`, or `extends` on an L proxy), is named `T`. Source elements matched by a JjTL rule are still checked by exact class for now. `x is Null` does not parse: write `x == null`.

---

## 3. Lexical Elements

### Keywords

| Category | Keywords |
|----------|----------|
| Set-theoretic | `forall`, `exists` |
| Logical | `and`, `or`, `not`, `implies` |
| Conditional | `if`, `then`, `else` |
| Type checking | `is` |
| Context | `with` |
| Imperative | `do` |
| Qualifier | `such`, `that` |
| Literals | `true`, `false`, `null` |

### Operators

| Category | Symbols |
|----------|---------|
| Arithmetic | `+`, `-`, `*`, `/`, `%` |
| Comparison | `==`, `!=`, `<`, `>`, `<=`, `>=` |
| Navigation | `.` (member access), `?.` (null-safe), `.[` (state access, §5.10) |
| Null handling | `??` (null coalesce) |
| Lambda | `=>` |
| Grouping | `(`, `)`, `[`, `]`, `{`, `}` |
| Separator | `:`, `,` |
| Assignment | `:=` (actions only, §5.10; an error in an expression) |

### Operator Semantics

- `+` is **polymorphic**: numeric addition, string concatenation, or array concatenation
- `*` with string and number: string repetition (`"ab" * 3` → `"ababab"`)
- Division by zero returns `null`
- `and`/`or` are **short-circuit**: right operand is not evaluated if the result is determined by the left operand

---

## 4. Grammar

### Precedence (lowest to highest)

| Level | Construct | Associativity |
|-------|-----------|--------------|
| 1 | `if ... then ... else ...` | right |
| 2 | `??` (null coalesce) | left |
| 3 | `implies` | right |
| 4 | `or` | left |
| 5 | `and` | left |
| 6 | `==`, `!=` | left |
| 7 | `<`, `>`, `<=`, `>=` | left |
| 8 | `is` | — |
| 9 | `+`, `-` | left |
| 10 | `*`, `/`, `%` | left |
| 11 | `not`, `-` (unary) | right |
| 12 | `.`, `?.` (postfix), `.[attr]`, `[index]` | left |

### Productions

```
expression     = forallExpr | existsExpr | withExpr | ifThenElse

forallExpr     = 'forall' bindings
                   ('such' 'that' expression)?
                   (':' expression)?
                   ('do' expression)?

existsExpr     = 'exists' bindings
                   (':' | 'such' 'that') expression

bindings       = names 'in' expression (',' names 'in' expression)*   -- §5.1.1
names          = IDENT (',' IDENT)*

withExpr       = 'with' expression 'do' expression

ifThenElse     = 'if' expression 'then' expression ('else' expression)?
               | nullCoalesce

nullCoalesce   = implies (?? implies)*

implies        = logicalOr ('implies' logicalOr)?

logicalOr      = logicalAnd ('or' logicalAnd)*

logicalAnd     = equality ('and' equality)*

equality       = comparison (('==' | '!=') comparison)*

comparison     = isType (('<' | '>' | '<=' | '>=') isType)*

isType         = addition ('is' IDENT)?

addition       = multiplication (('+' | '-') multiplication)*

multiplication = unary (('*' | '/' | '%') unary)*

unary          = 'not' unary
               | '-' unary
               | postfix

postfix        = primary (
                   '.' memberName ('(' argList ')')?
                 | '?.' memberName ('(' argList ')')?
                 | '.[' IDENT ']'
                 | '[' expression ']'
                 )*

primary        = literal
               | IDENT
               | lambda
               | arrayLiteral
               | objectLiteral
               | '(' expression ')'

lambda         = IDENT '=>' expression
               | '(' IDENT (',' IDENT)* ')' '=>' expression

arrayLiteral   = '[' (expression (',' expression)*)? ']'

objectLiteral  = '{' (objectEntry (',' objectEntry)*)? '}'
objectEntry    = (IDENT | STRING) ':' expression

memberName     = IDENT | keyword              -- any keyword but 'true', 'false', 'null'

argList        = (expression (',' expression)*)?

literal        = STRING | NUMBER | 'true' | 'false' | 'null'

action         = postfix ':=' expression      -- parseAction only (§5.10)
```

---

## 5. Core Constructs

### 5.1 `forall` — Set Comprehension

`forall` is the **fundamental construct** of JjEL. It has set-theoretic semantics: it selects and optionally transforms elements from a collection.

**Syntax:**
```
forall <var> in <collection> [such that <condition>] [: <projection>]
```

**Forms:**

| Form | Returns | Description |
|------|---------|-------------|
| `forall x in S such that P` | Collection | Filter: elements where P is true |
| `forall x in S: expr` | Collection | Map: transform each element |
| `forall x in S such that P: expr` | Collection | Filter then transform |
| `forall x in S do action` | — | Not JjEL: a JjScript command, run once per element (JjScript only) |

The `do` form is JjScript's. The JjEL parser rejects it (`forall requires 'such that' / '|' clause, ':' projection, or both`), and JjTL does not run it: in a rule body its parser rejects it (`Expected '->' for object creation in forall`), and JjTL creates per element with `forall x in S -> Class { ... }` instead.

The set comprehension is how a `forall` is read; its value is a collection in the order of the collection it ranges over, repetitions kept (`forall s in State.instances : s.isFinal` on three non-final states is `[false, false, false]`). `distinct()` gives the set when a set is wanted.

**The separator roles:**

| Separator | Role | Introduces |
|-----------|------|-----------|
| `such that` | Filter | A boolean condition |
| `:` | Projection | A value expression |
| `do` | Action | A JjScript command run per element (JjScript only) |

Note: `such that` and `:` are **not** synonyms. They have distinct roles.

**Examples:**
```
-- filter only: public attributes
forall a in attributes such that a.isPublic

-- map only: attribute names
forall a in attributes: a.name

-- filter + map: names of public attributes in camelCase
forall a in attributes such that a.isPublic: a.name.camelCase()

-- complex projection
forall a in attributes: a.name + " " + a.type.toUpper()

-- filter + map + chaining
(forall a in attributes such that a.isPublic: a.salary).sum()

-- not JjEL: the do form is a JjScript command
forall c in classes do set c.abstract = true

-- not JjEL: JjTL creates per element with ->
forall a in attributes -> Column { name := a.name }
```

#### 5.1.1 Several variables

A binding list binds several variables at once; the result ranges over their combinations, the first variable outermost.

| Form | Means |
|------|-------|
| `forall x, y in S ...` | `x` and `y` both range over `S` (every ordered pair, `(a, a)` included) |
| `forall x in A, y in B ...` | `x` ranges over `A`, `y` over `B` |
| `forall x in A, y, z in B ...` | the two spellings mix |
| `forall p in S, k in p.children ...` | a later collection may read an earlier variable |

Rules of the list:
- A name bound twice in one list is a parse error (`forall x, x in S`, `forall x in S, x in T`).
- The collection of `x, y in S` is shared by the names of its list, so it may not read any of them but the last (`forall x, y in x.children` is a parse error: rename the variable). A lambda or a nested `forall` / `exists` that rebinds the name hides it.
- After a collection, `,` continues the list only if `IDENT (',' IDENT)* 'in'` follows; otherwise it stays the separator of the enclosing call or array (`f(forall x in S : x, y)` has two arguments).
- The filter and the projection see every variable. Without a projection the result is the list of records `{x: x, y: y, ...}`, read as `p.x`, `p.y`.
- An empty collection anywhere gives `[]`; a collection that is not an array (null, an object, a string) gives `[]`, as with one variable.

The parser desugars the list; there is no AST node of its own:

| Source | Desugared |
|--------|-----------|
| `forall x in A, <rest>` | `(forall x in A : forall <rest>).flatten()` |
| `forall x, y in S such that P : E` | `(forall x in S : forall y in S such that P : E).flatten()` |
| `forall x, y in S such that P` | `(forall x in S : forall y in S such that P : {x: x, y: y}).flatten()` |

`flatten()` and not `A.flatMap(x => ...)`: `flatMap` throws on a collection that is not an array, where `forall` gives `[]`. `flatten()` removes one level only, so a projection that is itself an array stays one element (`forall x in [1, 2], y in [3] : [x, y]` is `[[1, 3], [2, 3]]`).

```
-- ordered pairs of distinct classes with the same name
forall x, y in classes such that x != y and x.name == y.name : x.name

-- every class with each of its attributes
forall c in classes, a in c.attributes : c.name + "." + a.name

-- records, without a projection
forall p in (forall x, y in S such that x.p < y.p) : p.x.name + p.y.name
```

### 5.2 `exists` — Existential Check

`exists` checks whether at least one element in a collection satisfies a condition. It always returns a **boolean**.

**Syntax:**
```
exists <var> in <collection> such that <condition>
exists <var> in <collection> | <condition>
```

Note: `|` is an alias for `such that`. The `:` separator is **NOT** accepted for `exists` — it is reserved exclusively for `forall` projections. This avoids ambiguity in nested expressions like `forall c in classes | (exists a in c.attrs | a.isPublic) : c.name`.

**Semantics:**
`exists x in S such that P` is equivalent to `(forall x in S such that P).isNotEmpty`

With several variables (§5.1.1) the list nests, and the equivalence holds unchanged: `exists x in A, <rest> such that P` is `exists x in A such that (exists <rest> such that P)`, and `exists x, y in S such that P` is `(forall x, y in S such that P).isNotEmpty`.

**Examples:**
```
exists a in attributes such that a.type == "String"
exists a in attributes | a.isPublic and not a.isDerived

-- two distinct classes with the same name
exists x, y in classes such that x != y and x.name == y.name

-- some class has an attribute named "id"
exists c in classes, a in c.attributes | a.name == "id"
```

### 5.3 `implies` — Logical Implication

**Syntax:**
```
<antecedent> implies <consequent>
```

**Semantics:**
`P implies Q` is equivalent to `not P or Q`, but reads as natural language.

**Examples:**
```
c.isAbstract implies c.subclasses.isNotEmpty
self.right != null implies self.left != self.right
```

### 5.4 `with...do` — Context Binding

Establishes a context object whose properties are directly accessible in the body expression.

**Syntax:**
```
with <expression> do <body>
```

**Semantics:** `with` opens a scope holding the properties of the context object, which hide outer bindings of the same name in the body. Variables bound inside the body (quantifiers, lambdas, a nested `with`) hide them in turn; builtins win over both (§6.1). Useful in the Console where there is no implicit source.

**Examples:**
```
-- Console: explicit context (data is the selected element)
with data do name.pascalCase()

with data do forall a in attributes: a.name

-- Nested
with data do
  with attributes.first do name + ": " + type
```

### 5.5 `if...then...else` — Conditional

**Status: UNDER REVIEW** — The `if/then/else` syntax works but has a procedural flavor that may conflict with JjEL's declarative goals. It is retained for now pending evaluation of alternatives.

**Syntax:**
```
if <condition> then <trueExpr> [else <falseExpr>]
```

If `else` is omitted, the expression returns `null` when the condition is false.

**Examples:**
```
if isAbstract then "abstract" else "concrete"
if lowerBound == 0 then "NULL" else "NOT NULL"
(if attributes.size > 5 then "tbl_" else "") + name.snakeCase()
```

### 5.6 Lambda Expressions

Lambda expressions define anonymous functions, primarily used with collection methods that are not covered by `forall` (e.g., `sortBy`, `groupBy`).

**Syntax:**
```
<param> => <body>
(param1, param2) => <body>
```

**Examples:**
```
(forall c in classes: c).sortBy(c => c.name)
(forall a in attributes: a.type).groupBy(t => t)
```

### 5.7 Null-Safe Navigation

**Operators:**

| Operator | Behavior |
|----------|----------|
| `?.` | Returns `null` if left side is null (no error) |
| `??` | Returns right side if left side is null |

**Examples:**
```
parent?.name                     -- null if parent is null
parent?.name ?? "no parent"      -- "no parent" if parent or name is null
element?.container?.package?.name ?? "default"
```

### 5.8 Type Checking

**Syntax:**
```
<expression> is <TypeName>
```

Checks whether the value is an instance of the given type, including subtypes (kind-of semantics). On a model instance the check walks `instanceOf` and then its supertypes by name, so an instance of a subclass satisfies `is`; JjTL source elements are still exact, and `x is Null` does not parse (§2).

**Examples:**
```
element is DClass
element is DPackage
```

### 5.9 Index Access

**Syntax:**
```
<collection>[<index>]
```

Equivalent to `.at(index)`.

**Examples:**
```
attributes[0]                    -- first attribute
attributes[attributes.size - 1]  -- last attribute
```

### 5.10 State Access `.[x]` and Actions

Ratified in `docs/decisions.md` R-SIM-18, R-SIM-30 and R-SIM-39..43.

**Syntax:**
```
<path>.[<attribute>]                     -- read
<path>.[<attribute>] := <expression>     -- an action (parseAction only)
```

`e.f` is always navigation on the model, `e.[x]` is always state: the two never collide.
`.[` is one token (`. [` is not state access); the attribute is an identifier, never a
keyword; `?.[` is a lexer error (in JavaScript it is a computed access).

**Reading.** The path locates an element, the last segment is the attribute. The value
comes from the state hook of the evaluation context, which only the simulator sets:
anywhere else (Console, Jodie, validation) `.[x]` throws, never a silent `null`. A left
side that is not an element, and an attribute the hook does not know, throw as well.
`node.[x]` is the presentation state of the element the expression is attached to:
`node` is recognized by syntax there and never evaluated as a variable (elsewhere `node`
is the selected graph vertex). `x.[marked]` and `x.[tokens]` are read-only.

**Actions.** An action is not an expression: `parseAction` returns a separate type
(`JjelAction`), so no evaluator meets an assignment. Its target ends in `.[attribute]`
and is never `marked` or `tokens`. `:=` is lexed only by `parseAction`; in an expression
it stays an error.

**Strict parse.** `parseExpressionStrict` and `parseAction` require the end of the input;
`parseExpression` still drops trailing tokens (`a b` is `a`), a known defect with a ticket.

**Reserved names** (one list, `stateReserved.ts`, no lexer keyword): the roots `self`,
`event`, `model`, `node`; the attributes `marked`, `tokens`.

**Examples:**
```
self.target.[visits] + 1 < 3                           -- a guard
p.[tokens] < 2 and q.[marked]                          -- a guard over the marking
self.target.[visits] := self.target.[visits] + 1       -- an action
model.[i] := 0                                         -- a global attribute
```

---

## 6. Evaluation Rules

### 6.1 Identifier Resolution

A bare identifier is resolved in this order:
1. A JjTL helper parameter with the name of a builtin, inside the helper's body, when it is bound
2. Built-in functions (`now()`, `String()`, etc.)
3. Lexical scopes, innermost first
4. `null`

`with...do`, quantifiers (`forall`, `exists`) and lambdas each open a lexical scope, and the innermost binding of a name wins. So `with self do (exists battery in [5] such that battery == 5)` is `true` even when `self` has a `battery` property: the quantifier variable hides the `with` property, and the `with` property hides what is bound outside it (roots, instance names, operation arguments).

In a JjTL rule the source element's properties are not a step of their own. The executor binds `source`, `self`, `it`, the alias, `parent` and the element's properties in one scope, a child of the root context, so they hide the root bindings (`data`, for example) and are hidden by `let`, `forall` and lambda variables inside the rule. Builtins win over them, as over any scope.

An identifier that resolves to nothing evaluates to `null`. Where the context collects diagnostics, a warning is recorded; elsewhere the `null` is silent.

In expressions attached to a DCN class, a bare name that is a feature of the owning static class is qualified to `self.<name>` at parse time (`frontend/src/jjel/transform/qualify.ts`, scope from `frontend/src/model/dcn/dcnBareNames.ts`), so the evaluator sees the qualified form. Names bound by operation arguments, quantifiers and lambdas, the reserved roots (`self`, `event`, `model`, ...) and builtins win over a slot of the same name. A bare name that resolves to nothing is a W1 problem and a defect at run time, never a silent `null`. See R-DCN-54 in `docs/decisions.md`.

### 6.2 Truthiness

| Value | Truthy? |
|-------|:-------:|
| `null` | No |
| `false` | No |
| `0` | No |
| `""` (empty string) | No |
| `[]` (empty array) | No |
| a bit-vector | none: a defect (§7.5) |
| Everything else | Yes |

### 6.3 Binary Operator Semantics

- `+`: string concatenation if either operand is string; numeric addition if both numbers; array concatenation if both arrays
- `*`: string repetition if string × number; numeric multiplication if both numbers
- `/`, `%`: return `null` on division by zero
- `==`, `!=`: by value for primitives; element by element for arrays; key by key for records. Two **model objects** are equal when they are the same object of the model, whatever path each reference came from: `self.parent.father == self` is true on the father, and so is `m == self` for the `m` of a `forall` that reaches the selected element. The comparison reads the identifier of the underlying object, never its features: two objects with the same class and the same values are different, and a model object is equal to no record, primitive or `null`. A model object is an element of a model or metamodel (an instance, a class, a JjTL source object or a reference to one); a record written in an expression is not one, even with an `id` key, and an object a JjTL rule is still creating compares key by key
- `and`, `or`: **short-circuit** evaluation; return boolean
- `implies`: short-circuit; `P implies Q` ≡ `not P or Q`

### 6.4 Error Handling Policy

| Situation | Behavior |
|-----------|----------|
| Undefined variable | `null` (silent) |
| Property not found on object | `null` + console warning with typo suggestions |
| Method not found | `throw JjelEvaluationError` with suggestions |
| `.property` on `null` | `throw` error (use `?.` instead) |
| `?.property` on `null` | `null` (silent) |
| Division by zero | `null` (silent) |
| Type mismatch in arithmetic | `null` (silent) |

### 6.5 Model Elements in the Evaluation Context

What an expression sees of a model is built by `buildEvalContext` (`jjscript/executor/commands/eval.ts`), the one builder behind the Console, the JjScript `eval` command, Jodie and validation. Its shape, as of #221 (2026-11-19):

**Globals.** `classes`, `attributes`, `references`, `packages`, `enumerations` (of the target metamodel), `instances` (every object of its models, or of the one model under validation), `metamodel`, `project`, `data` and `node` (the selected element and its graph vertex, when there is a selection). Each class is also bound by its name (`Entity`), and an instance by its name when that name is unique in the pool. A name bound twice is left unbound and the evaluator suggests the qualified form.

**A class** (`Entity`) has `name`, `className` (`"DClass"`), `isAbstract`, `isInterface`, `attributes`, `references`, `operations`, `superTypes`, `subTypes` and their counts. The evaluator adds `superclass`, `superclasses`, `extends`, `allSuperclasses`, `subclass`, `subclasses`, `allSubclasses` (§9.3), all lowercase after `super`/`sub`: `subClasses` is a missing property and reads `null`. These seven exist only after a `.` (`Entity.subclasses`): read as bare names inside `with Entity do`, they are undefined identifiers. It also has:
- `instances`: the **direct** instances of the class only, never those of its subclasses. On an abstract class it is always empty.
- `allInstances`: the instances of the class and of all its subclasses.
- `Entity.Person`: the direct instance named `Person`, when that name is unique among the direct instances and does not collide with a structural key.

**An instance** has `id`, `name`, `instanceOf` (the shared class object, so `x.instanceOf == Entity` compares by identity; `instanceof` is a deprecated alias), one key per feature of its class, and `parent`:
- An attribute holds its value; an enumeration literal reads as its name (a string). An empty single-valued attribute reads as its declared default, else as the type default when the lower bound is at least 1 (`false`, `0`, `""`, the first literal), else `null`. A multi-valued attribute is always an array.
- A single-valued reference holds the target instance or `null`; a multi-valued one is always an array (`[]` when empty), never `null`. A target is the same object as in the pool, so `==` between them is identity (§6.3).
- `parent` is the containing object (the eContainer), or `null` at the root. A user feature named `parent` (or `name`) shadows the built-in.
- `className` on an instance is an error that points to `x.instanceOf.name`.

A feature the instance's class does not declare is a missing property: it reads `null` and emits the property-not-found warning (§6.4). A declared feature that is empty is **not** missing: it reads `null` or `[]` with no warning. The difference matters in validation, where the warning makes the evaluation not evaluable (§8.4).

---

## 7. Built-in Methods

### 7.1 String Methods (33)

**Case:** `toUpper()`, `toLower()`, `capitalize()`, `uncapitalize()`
**Naming:** `camelCase()`, `pascalCase()`, `snakeCase()`, `kebabCase()`
**Whitespace:** `trim()`, `trimStart()`, `trimEnd()`, `padStart(n, char)`, `padEnd(n, char)`
**Search:** `contains(str)`, `startsWith(str)`, `endsWith(str)`, `indexOf(str)`, `lastIndexOf(str)`, `matches(regex)`
**Transform:** `replace(old, new)`, `replaceAll(old, new)`, `substring(start, end?)`, `slice(start, end?)`, `split(sep)`, `repeat(n)`, `reverse()`
**Info:** `length`, `isEmpty`, `isNotEmpty`, `isBlank`, `isNotBlank`, `charAt(i)`
**Conversion:** `toNumber()`, `toInt()`
**Format:** `quote()`, `format(pattern)`

Parentheses: on a string, only `length`, `size`, `isEmpty`, `isNotEmpty`, `toUpper`, `toLower`, `trim`, `trimStart` and `trimEnd` also read as properties (the evaluator's string switch). Every other method needs `()`: `name.isNotBlank` and `name.capitalize` read as a missing property and give `null`, while `name.isNotBlank()` gives the boolean. Measured 2026-11-19 (#221); the general rule is still open (§9.2).

### 7.2 Number Methods (30)

**Math:** `abs()`, `round()`, `floor()`, `ceil()`, `trunc()`, `sign()`, `sqrt()`, `pow(exp)`, `exp()`, `log()`, `log10()`, `log2()`
**Trigonometry:** `sin()`, `cos()`, `tan()`, `asin()`, `acos()`, `atan()`
**Format:** `toFixed(digits)`, `toPrecision(digits)`, `toExponential(digits)`, `toString()`, `toHex()`, `toBinary()`, `toOctal()`
**Check:** `isInteger()`, `isFinite()`, `isNaN()`, `isPositive()`, `isNegative()`, `isZero()`
**Range:** `clamp(min, max)`, `between(min, max)`, `mod(divisor)`, `div(divisor)`

### 7.3 Collection Methods (28)

`forall` is the preferred form for filtering and mapping; the methods remain for chaining:

**Aggregation:** `sum()`, `avg()`, `min()`, `max()`, `count()`, `count(fn)` (the elements for which `fn` holds)
**Access:** `first`, `last`, `at(index)`, `indexOf(item)`
**Info:** `size`, `length`, `isEmpty`, `isNotEmpty`, `contains(item)`
**Structure:** `distinct()`, `distinctBy(fn)`, `sortBy(fn)`, `sortByDescending(fn)`, `reverse()`, `flatten()`, `flatMap(fn)`, `groupBy(fn)`
**Slicing:** `take(n)`, `skip(n)`, `takeWhile(fn)`, `skipWhile(fn)`
**Join:** `join(separator)`
**Boolean:** `all(fn)`, `any(fn)`, `none(fn)`
**Filter and map:** `filter(fn)`, `map(fn)`

`contains`, `indexOf`, `distinct`, `distinctBy` and `groupBy` use the equality of `==` (§6.3): a model object is found, and counted once, by its identity. `members.contains(self)` is true when `self` is one of them; `[self, self.parent.father].distinct()` has one element on the father.

Note: `filter` and `map` were planned for removal in favour of `forall` (§10), but they are still registered (`getCollectionMethod`, `evaluator/builtins/collections.ts`) and the code generator templates use `map(...).join(...)` (§9.4). They stay available; `forall` remains the idiomatic form.

**Global function:** `range(n)` is the list `[0, 1, ..., n-1]` and `range(a, b)` is `[a, ..., b-1]`; both are empty when the end is not above the start (`range(0)`, `range(-2)`, `range(5, 2)`, `range(2, 2)`). It iterates numbers where `forall` iterates model elements: `forall i in range(nregs) -> Register { name := "x" + i }`. Integers only: a fraction, a string, `null`, a boolean, a list or a bit-vector is an error naming `range()`, as is a wrong number of arguments or a result above 1,000,000 elements; nothing is truncated or converted. Being a builtin, `range` shadows a context variable of the same bare name, like `bits`: read a model feature called `range` as `self.range`. Available wherever `JjelEvaluator` registers its globals (expressions, code generator templates) and in JjTL; not in the simulator's guard context, which takes the bit-vector constructors only (R-BV-8).

### 7.4 Date Methods (34 + 5 constructors)

Dates are represented as ISO 8601 strings.

**Accessors:** `year()`, `month()`, `day()`, `hour()`, `minute()`, `second()`, `millisecond()`, `dayOfWeek()`, `dayOfYear()`, `weekOfYear()`, `quarter()`
**Predicates:** `isLeapYear()`, `daysInMonth()`, `isBefore(date)`, `isAfter(date)`, `isSameDay(date)`
**Arithmetic:** `addDays(n)`, `addMonths(n)`, `addYears(n)`, `addHours(n)`, `addMinutes(n)`, `addSeconds(n)`
**Boundaries:** `startOfDay()`, `endOfDay()`, `startOfMonth()`, `endOfMonth()`, `startOfYear()`, `endOfYear()`
**Differences:** `diffDays(date)`, `diffMonths(date)`, `diffYears(date)`
**Format:** `timestamp()`, `toISOString()`, `toDateString()`, `toTimeString()`, `format(pattern)`

**Global constructors:** `now()`, `today()`, `date(y, m, d)`, `datetime(y, m, d, h, min, s)`, `parseDate(str)`

### 7.5 Bit-vector Values (R-BV)

A bit-vector is a fixed-width, two-state value: a width `w` from 1 to 1024, a signedness, and `w` bits, with no `X` and no `Z` (R-BV-2). The bits are stored unsigned; signedness is an interpretation, used by comparisons, `sext`, `toNumber` and printing. The semantics lives in one module, `evaluator/builtins/bitvectors.ts`. A vector is printed in Verilog form, hex padded to the width: `8'hff`, `8'sh80`, `16'h0034`. Model data holds the width as an `EInt` and the value as an `EInt` or an `EString`; an expression builds the vector: `bits(self.width, self.value)`. A vector never enters the model data.

**Global constructors:** `bits(w, v)` (unsigned) and `sbits(w, v)` (signed), the only bit-vector globals. `v` is a safe integer or a decimal string (`'-12'`), which is a value and must be in range (`0 ≤ v < 2^w` for `bits`, `-2^(w-1) ≤ v < 2^(w-1)` for `sbits`); or a `0x`/`0b` string, which is a bit pattern that must fit in `w` bits (`sbits(8, '0xff')` is -1). Anything else is a defect, never a truncation. Being builtins, `bits` and `sbits` shadow a context variable of the same bare name: read a model feature called `bits` as `self.bits`.

**Operators.** `+`, `-`, `*` compute modulo 2^w; `<`, `<=`, `>`, `>=` follow the signedness; `==`, `!=` compare the bits; unary `-` negates modulo 2^w. Both operands must be vectors of the same width **and** the same signedness (stricter than Verilog, R-BV-3); widen with `zext`/`sext`/`trunc` and cast with `asSigned()`/`asUnsigned()`. Any other operand is a defect naming both kinds: `bits(8, 1) + 1` gives `'+' needs two bit-vectors of the same width and signedness, got 8-bit unsigned and number`; write `bits(8, 1) + bits(8, 1)`. Exceptions: `x == null` is `false` and `x != null` is `true`; `+` with a string concatenates the Verilog form. `/` and `%` are defects (R-BV-4). A vector has no truth value: `not x`, `if x`, `x and y`, `Boolean(x)` and a lambda predicate returning a vector are defects (an operand of `and`/`or` only when it is reached: `false and x` is `false`, `true or x` is `true`, by short-circuit); bitwise is the method `x.and(y)`; compare explicitly, `x != bits(8, 0)`. Inside a collection, `==` of two vectors of different width or signedness is `false`, not a defect.

**Methods** (dispatched on the vector, like string and number methods):

| Method | Result |
|--------|--------|
| `width`, `signed` | the width; whether it is read signed |
| `slice(hi, lo)` | bits `hi..lo` inclusive, `0 ≤ lo ≤ hi < w` (Verilog `x[hi:lo]`), unsigned. Not the string `slice`, which is half-open |
| `bit(i)` | bit `i`, a 1-bit unsigned vector |
| `concat(y, ...)` | Verilog `{x, y, ...}`, the receiver in the high bits, unsigned |
| `replicate(n)` | Verilog `{n{x}}`, `n ≥ 1`, unsigned |
| `zext(w2)`, `sext(w2)` | extend to `w2 ≥ w` with zeros, or with copies of the top bit; signedness kept |
| `trunc(w2)` | the low `w2 ≤ w` bits; signedness kept. Not the number `trunc` |
| `and(y)`, `or(y)`, `xor(y)`, `not()` | bitwise, same pair rule as the operators |
| `shl(n)`, `shr(n)` | shifts with zero fill; `n` a non-negative integer or a vector read unsigned; a shift of `w` or more gives 0 |
| `ashr(n)` | arithmetic right shift: copies the top bit whatever the signedness |
| `asSigned()`, `asUnsigned()` | the same bits, read signed or unsigned (`$signed`, `$unsigned`) |
| `toNumber()` | the value as a number; a defect beyond ±(2^53-1) |
| `toVerilog()` | the Verilog form as a string |

Zero-argument methods also read without parentheses (`x.asSigned.toNumber`). `and`, `or` and `not` are keywords, and a keyword is a valid member name after `.` and `?.`, so `x.and(y)`, `x.or(y)` and `x.not()` parse as method calls; as operators the keywords stay boolean (`not x` is a defect). `x[i]`, `with x do` and `.[x]` on a vector are not defined.

**Collections.** `distinct`, `distinctBy`, `groupBy`, `contains`, `indexOf` compare width, signedness and bits; `sortBy`, `min`, `max` order vectors under the pair rule; `join` and string interpolation print the Verilog form; `sum` and `avg` refuse vectors.

**Oracle** (R-BV-10). The operator semantics is checked against Verilator, not against itself. `npm run oracle:bv` (from `frontend/`, Verilator on the `PATH`) runs `scripts/oracle/bv-cases.mjs`, which writes the inputs of `src/jjel/__tests__/fixtures/bv-cases.json` (every operator and method above except the casts and conversions, widths 1 to 128, both signednesses, edge and seeded random operands, shift amounts `0, 1, w-1, w, w+1`), then `scripts/oracle/bv-verilator.mjs`, which emits one SystemVerilog module per operator family with two-state operands sized and signed explicitly, builds and runs it with `verilator --binary` under `.vite-cache/bv-oracle/`, and writes each `expected` back into the table; the Verilog form of each operator is recorded in the table's `oracle.mapping` (`x.ashr(n)` on an unsigned `x` is `$signed(x) >>> n`), and a row Verilog cannot express identically is listed in `oracle.inexpressible`, never dropped. `bitvectorOracle.test.ts` evaluates every row through JjEL against the committed values and runs in the normal suite without Verilator.

---

## 8. Contexts of Use

### 8.1 JjTL Guard Conditions

Guards select which source elements a transformation rule applies to. The source is **implicit** (declared by `from:`).

```
rule ClassToTable {
  from: DClass
  guard: not isAbstract
         and exists a in attributes | not a.isDerived
         and forall r in references such that r.target != null
}
```

### 8.2 JjTL Mapping Expressions

Mapping expressions compute values for target model properties.

```
rule ClassToTable {
  from: DClass
  mapping:
    tableName := name.snakeCase()
    columns := forall a in attributes: a.name + " " + a.type.toUpper()
    foreignKeys := forall r in references such that r.upperBound == 1: r.name.snakeCase() + "_id"
}
```

### 8.3 Console REPL

Interactive exploration and debugging. No implicit source — context must be explicit via `with...do` or qualified access. `data` is the selected element (§6.5).

```
> with data do name
"CustomerOrder"

> forall a in Customer.attributes such that not a.isDerived: a.name
["id", "name", "email"]

> NamedElement.isAbstract implies NamedElement.subclasses.isNotEmpty
true
```

### 8.4 Validation / Invariants

A validation rule (R-VAL) is a JjEL body attached to a context class, evaluated once per instance of that class and of its subclasses in the model under validation (`model/validation/`). The evaluator binds `self` to the instance, its features under their bare names (`self` wins on a clash), and the globals of §6.5 with the extent restricted to that model (R-VAL-16): `Entity.instances` ranges over the validated model, not the project.

The body must return a boolean; nothing is converted (`model/jjelTriState.ts`). Each evaluation ends in one of:

| Outcome | When |
|---------|------|
| satisfied | the body returned `true` |
| violation | the body returned `false` |
| not evaluable, `exception` | the evaluation threw, e.g. `.name` on a `null` reference |
| not evaluable, `absent-identifier` | a missing identifier or property was read (§6.4 warning), even if the result is a boolean |
| not evaluable, `non-boolean` | any other value: a collection from `forall`, `null` from a missing method's parentheses (§7.1), a number |
| rule defect | the body does not parse; the rule runs on no instance |

So the quantifiers of a rule are the boolean collection methods, not `forall`, and a nullable reference is guarded with `implies` or `?.`:

```
-- on Relationship: guard the optional end, then compare by identity
self.right != null implies self.left != self.right

-- on Entity: at least one key attribute
self.ownedAttributes.any(a => a.isKey)

-- on NamedElement (abstract): applies to every subclass instance
self.name.isNotBlank()

-- on Entity: names unique among the entities of the model
Entity.allInstances.all(e => e == self or e.name != self.name)

-- on Attribute: contained by an entity
self.parent is Entity

-- metamodel-level checks are Console queries, not rules
(forall c in classes: c.name).distinct().size == classes.size
```

`forall x in S : P` returns a collection and is never a verdict (§5.1); `exists` does return a boolean.

### 8.5 Derived Attributes

```
fullName = firstName + " " + lastName
requiredCount = (forall a in attributes such that a.lowerBound > 0).size
qualifiedName = package?.name + "." + name ?? name
isLeaf = subClasses.isEmpty
```

### 8.6 Value Expressions for Code Fragments

JjEL can compute string values that represent code fragments within M2M transformations. Full code generation (M2T) belongs to the code generator in `frontend/src/codegen/`, with JjEL templates (§9.4); the legacy `DState.languages` subsystem coexists (R-GEN-13).

```
forall a in attributes: "public " + a.type + " get" + a.name.pascalCase() + "()"
(forall r in references such that r.target.package != package: r.target.qualifiedName).distinct()
```

### 8.7 View Filters / UI Conditions

```
-- filterable elements
forall c in classes such that not c.isAbstract and c.isPublic

-- conditional label
label = name + if isAbstract then " (abstract)" else ""

-- conditional visibility
visible = attributes.isNotEmpty or references.isNotEmpty
```

### 8.8 Queries and Metrics

```
-- anti-pattern detection
forall c in classes such that c.isAbstract and c.subclasses.isEmpty
forall c in classes such that c.attributes.size > 10

-- metrics
(forall c in classes: c.attributes.size).avg()
(forall c in classes: c.allSuperclasses.size).max()
```

---

## 9. Open Points

### 9.1 `if/then/else` — Procedural flavor

The conditional `if P then A else B` works correctly but has an imperative connotation. Alternatives discussed:
- `when P then A otherwise B` — more declarative
- `A given P, B otherwise` — value-first (parsing challenges)
- Keep as-is — familiar, unambiguous, works inside larger expressions

**Status:** Retained for now. May be revisited.

### 9.2 Property Access Without Parentheses

Some string methods work as properties (no parentheses): `name.toUpper`, `name.trim`. Others require parentheses: `name.capitalize()`. This inconsistency is confusing.

**Proposal:** Methods with zero arguments may be invoked without parentheses. Methods with arguments require parentheses. This is a simple, memorable rule.

**Status:** To be decided. Today the property forms are the fixed list in §7.1 (strings) plus the zero-argument methods of a bit-vector (§7.5). Elsewhere a missing `()` is silent: `name.isNotBlank` is `null`, which in a validation rule is a non-boolean, not a violation (§8.4).

### 9.3 DClass-Specific Properties in the Evaluator

`superclass`, `superclasses`, `allSuperclasses`, `subclass`, `subclasses`, `allSubclasses` are hardcoded in the evaluator. This is domain-specific logic inside the generic engine.

**Proposal:** Move to virtual property registration or implement a generic `closure` method (like EOL) for transitive navigation:
```
class.closure(c => c.superclass)     -- replaces allSuperclasses
class.closure(c => c.subclasses)     -- replaces allSubclasses
```

**Status:** To be decided.

### 9.4 String Interpolation

**Status:** Implemented, opt-in (R-GEN-10, 2026-10-10).

`"public ${a.type} ${a.name}"` interpolates only where interpolation is turned on: the lexer option `interpolation` (off by default, like `actionMode`) and the entry point `parseTemplate(source)`, the twin of `parseAction`, with a strict end of input. Through `parseExpression`, `parseExpressionStrict` and `parseAction` a string with a hole still fails to parse, so no expression that works elsewhere changes meaning.

- A hole holds any expression, lambdas whose bodies are interpolated strings included: `"${xs.map(x => "<${x.name}>").join(", ")}"`. Locations inside a hole are absolute in the template's source.
- `\$` writes a literal `$`, so `"\${x}"` is the text `${x}`. Single-quoted strings never interpolate.
- Without a Text host the value is a string: `null` renders as `''`, a collection as its items joined by `", "`, numbers and booleans with `String`.
- Two optional fields of the evaluation context serve the code generator (`frontend/src/codegen/`) and nothing else, both inherited by child scopes: `textHost`, a `JjelTextHost` that builds Text values from interpolations and takes over `+`, `join` and the rendering of a hole when a Text is involved; and `readObserver`, called with target, property and value on every member read that finds its property, `o.p` and `o.p()`.
- Under a text host, a member read that is an operand of `+`, or an item of `map(...).join(...)`, carries its model origin as it does alone in a hole, also when no operand is a Text (P-2026-10-31-1341): the value stays a plain string, and the origins land where it is written, a hole or the body of an expression template. In `"${"logic " + r.name + ";"}"` the read `r.name` is attributed to `r`, and so is each `r.name` of `rs.map(r => r.name).join(", ")`; the literals and the separator stay opaque. Values are unchanged, and without a text host `+` and `join` are plain string operations. The host sees these through four optional members of `JjelTextHost`: `evaluateConcat`, `evaluatePart`, `mapItems` and `evaluateJoin`.

### 9.5 `forall` Nesting

Nested `forall` expressions need validation:
```
forall a in (forall p in packages: p.attributes) such that a.isPublic: a.name
```

**Status:** Needs grammar validation and readability assessment.

---

## 10. Summary of Changes from Current Implementation

| Aspect | Current | New |
|--------|---------|-----|
| Lambda syntax | `a: expr` | `a => expr` |
| Set comprehension | — | `forall x in S such that P: expr` |
| Existential check | — | `exists x in S such that P` (or `exists x in S \| P`) |
| Implication | — | `P implies Q` |
| Context binding | — | `with obj do expr` |
| Index access | `.at(index)` only | `collection[index]` (+ `.at()`) |
| `and`/`or` | Not short-circuit | **Short-circuit** |
| `filter()` / `map()` | Collection methods | `forall` preferred; the methods remain (§7.3) |
| `:` role | Lambda parameter separator | Projection in `forall`, predicate in `exists` |
| `such that` | — | Filter condition in `forall` |
| `do` | — | Body in `with`; the `forall ... do` command is JjScript's |
