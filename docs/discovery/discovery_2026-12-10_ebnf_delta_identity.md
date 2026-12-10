# Discovery — identity and co-evolution on an EBNF Apply (P-2026-12-10-2352)

Prompt: `docs/prompts/claude_2026-12-10_2352_prompt_ebnf_delta_identity_discovery.md` (Phase 1, read-only).
Supersedes P-2026-12-05-2330 for its design points 2 (anchors) and 5 (co-evolution). Measured on HEAD `724767020`.

Tags: **[read]** the code or a document says so, at the cited line; **[measured]** a scratch vitest run on HEAD
printed it (scratch files deleted before the commit, `git status --short` clean); **[worked]** derived from read
and measured facts, not run.

## 0. Answer in brief

1. **The state-based match keeps identity in every single-rename edit measured, and loses it whenever two
   candidates tie.** 34 edit scripts on `tiny2.ebnf` and `expr.ebnf` [measured]. Held: class + feature renamed
   together, class renamed + feature retyped/added/deleted, two classes renamed with distinct feature sets, a
   feature renamed and retyped, a consistent cascade rename (`Expr_` → `Ex_` with the `extends` comments).
   Lost (deletion + addition): a class renamed while a new class with overlapping features is added (T3, T3b, S3,
   X4); two features of one class renamed in one Apply (T4c, T4d); two featureless classes renamed together (S1,
   S2); a head-only rename whose uses still name the old class (H1); an inconsistent cascade rename (T7, X6).
   Misassigned: two class names swapped (T5, X2: matched by name, features move). Silent ambiguities: two
   feature names swapped give an empty delta (T5b, T5c); a rule replaced by a structurally identical one is read
   as a rename (S4, T9). Literals are never renamed: a renamed literal is always delete + add [read].
   Every loss is destructive on Apply: deleting a class deletes every reference typed by it and their M1 values,
   and orphans its instances (`Dummy.ts:196-204, 249-253`) [read].
2. **Anchors would decide most of these cases, and the cheap anchor is the stored text, not Monaco.**
   `ebnfParse.ts` keeps a span for every rule head and every node, assign nodes included [read];
   `ebnfInverse.ts` drops them: `TextMetamodel` carries no span and no id [read]. Monaco decorations survive
   typing and in-place replacement, collapse to an empty range on cut and on undo (detectable), and are not
   carried by paste [read, measured 2026-11-01]; they die with the tab, and drafts are text only. The smallest
   design: a token diff of the stored applied text against the edited text, both already persisted, with the
   defining occurrences read off the applied text's parse; a defining name token replaced in place is a rename
   by anchor, the rest falls back to `ebnfDelta`'s match. Not enough for a rule retyped whole or cut-and-pasted
   under a new name (T3/S3/X4 still lost there), and the swap reading is a decision, not evidence.
3. **Co-evolution today: M1 models follow renames (by id) and lose data on deletions; JjSem texts break on every
   rename and every feature deletion, and R-TXT-94 does not see it.** The five edits [measured]: rename `While`
   → `Loop` leaves `gcd2.tiny` intact and breaks `tiny2.opsem` (3× `unknown-class`, compile fails, nothing in
   the confirmation); adding an alternative is non-breaking; removing `If.else` breaks both (gcd2 re-parse
   error, JjSem `unknown-feature`), and R-TXT-94 counts only the M1 values; `Program.body` `{..}` → `[..]`
   parses but compile fails (`no-equation`); moving a rule is an empty delta. R-TXT-94 counts deletions only,
   never renames, and never scans JjSem or viewpoint text for deleted features [read].
4. **Registry gap.** R-TXT-72..96 have no row in `docs/decisions.md`; R-TXT-80 and R-TXT-90 are not mentioned
   there at all [measured].
5. **Not touched:** no code, no tests. The 11 trunk reds include `ebnfDelta` cases that are timeouts under load;
   alone the file is 20/20 green, and no test covers any lost or misassigned case of point 1 [measured].

## 1. Files read

| File | Lines |
|---|---|
| `frontend/src/codegen/textual/ebnfDelta.ts` | 1-297 (whole) |
| `frontend/src/codegen/textual/ui/openTextualTab.tsx` | 15-109 (grep: `TEXTUAL_SEMANTICS_KEY` :94, write :109), 420-680 (`importEbnf`, `writeTextualEbnf`, `baseEbnf`, `planEbnf` 543-551, `applyDeltaSets` 559-584, `applyEbnf` 593-645, `openEbnfTab`) |
| `frontend/src/codegen/textual/ui/EbnfTab.tsx` | 90-200 (the EBNF tab is this file, not `TextualTab.tsx` as the prompt says) |
| `frontend/src/codegen/textual/__tests__/ebnfDelta.test.ts` | 1-138 (whole) |
| `frontend/src/codegen/textual/ebnfParse.ts` | 1-130; grep of spans (:55 node `span`, :85/:413 rule `nameSpan`, :224-299 tokens with start/end) |
| `frontend/src/codegen/textual/ebnfInverse.ts` | 1-60, 145-274, 400-419, 480-559 |
| `frontend/src/codegen/textual/metamodel.ts` | 1-96 |
| `frontend/src/codegen/textual/ebnfDrafts.ts` | 1-30 + exports |
| `frontend/src/codegen/textual/textMatch.ts`, `textDiff.ts` | 1-15, 1-25 |
| `frontend/src/model/opsem/opsemCheck.ts` | 1-30; grep :59, :106 |
| `frontend/src/model/opsem/__tests__/tiny2.oracle.test.ts` | 1-60 |
| fixtures `tiny2.ebnf`, `expr.ebnf`, `tiny2.opsem`, `gcd2.tiny` | whole (21, 10, 21, 10 lines) |
| `frontend/src/joiner/classes.ts` | 2225-2279 (`set_name`) |
| `frontend/src/model/logicWrapper/LModelElement.tsx` | 3225-3235, 4468-4480 |
| `frontend/src/jjscript/executor/commands/delete.ts` | 95-165, 255-276 |
| `frontend/src/jjscript/executor/effectsPlanner.ts` | 930-976 |
| `frontend/src/common/Dummy.ts` | 53-127, 190-264, 333-347 |
| `docs/decisions.md` | 7436-7480 (R-TXT-18, R-TXT-22), 7787-7797 (R-TXT-98..108) |
| `docs/discovery/discovery_2026-11-01_textual_viewpoint.md` | 733-757 (Monaco decorations) |
| `docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md` | 1-97 |
| `docs/discovery/discovery_2026-12-08_ebnf_editable_artifact.md` | headings, :35, :69, :81 |
| `docs/log-inbox/codegen.md`, `docs/log-inbox/run-pill-everywhere.md` | 290-377; :29 |
| `monaco-editor` 0.52.2 `editor.api.d.ts` | :1978-1983, :2219, :2231, :2814 |

## 2. Point 1 — where the state-based match loses or misassigns identity

### 2.1 How the match works [read]

`ebnfDelta.ts:94-120` `pairNames`: same name first; if exactly one element is left on each side they pair
(a rename); otherwise a pair needs a similarity of at least `threshold` that is the strict best on both sides,
and a tie pairs nothing (:111-113). Classes score by `overlap` of feature names, the Jaccard ratio, **1 when
both sets are empty** (:80-88, :165). Features of a matched class score 1 for same kind and type, 0.5 for same
kind, and need threshold 1 (:203). Enumerations score by literal overlap (:137); literals are compared by name
only, so a renamed literal is a deletion plus an addition (:153-160). `applyEbnf` runs the renames first, then
the lines (deletions, creations, features), then `applyDeltaSets` (`openTextualTab.tsx:616-627`).

### 2.2 Results [measured, scratch runs on HEAD]

| Case | Edit | Result |
|---|---|---|
| T1 | `While`→`Loop`, `cond`→`test` | held: 2 renames |
| T1b/c/d | `While`→`Loop` + feature retyped / added / deleted | held |
| T1e | `Assign`→`Set`, `target`→`lhs`, `value`→`rhs` | held: 3 renames |
| T2, T2b, T2c, X1 | two classes renamed (While/If, BoolType/RangeType, IntLit/VarRef) | held |
| T4, T4b, X5 | feature renamed and retyped | held: rename + type set |
| T6, X3 | class renamed + one feature renamed | held |
| T8b, T7c, X6c | consistent abstract rename (`Stmt_`→`Statement_` with `extends` comments; `Expr_`→`Ex_` with `extends Ex`) | held: cascade classes renamed too |
| **T3, T3b** | `While`→`Loop` + new `Until` with `cond`/`body` (either order) | **lost**: tie at overlap 1 → `delete class While`, create `Loop`, `Until` |
| **S3** | `Assign`→`Set` + new `Let` with `target`/`value` | **lost**, same mechanism |
| **X4** | `Line`→`Let` + new `Def` with `name`/`value` | **lost**: `delete class Line`, plus type sets on `Calc.lines` and `VarRef.var` to `Let` |
| **T4c** | `If.then`→`yes`, `If.else`→`no` | **lost**: both containments of type Stmt, not unique → 2 deletes, 2 creates |
| **T4d** | `If.cond`→`c:Stmt_`, `If.then`→`t` | **lost**, same |
| **S1** | `Stmt`→`S`, `Type`→`Ty` (two featureless abstract classes) | **lost**: empty-set overlap is 1 for every pair → tie; 12 sets retarget types and supers to the new classes |
| **S2** | `BoolType`→`B`, `Stmt`→`S` | **lost**; emits `B extends Type` |
| **H1** | head only: `While ::=` → `Loop ::=`, `Stmt_` still says `While` | **lost**: issues `shape` + `roundtrip`, blocking 0; delta keeps a phantom featureless `While` (supertypes none), deletes `While.cond`/`While.body`, creates `Loop` with both. Apply would run |
| **T7, X6** | `Expr_`→`E_`/`Ex_` without updating `extends Expr` | **lost**: roundtrip issue only (non-blocking); `BinaryEx`/`UnaryEx` come out of the inverse with no features; deletes `BinaryExpr`, `UnaryExpr`, `Expr` |
| **T5** | class names swapped `While`↔`If` | **misassigned**: matched by name; the old `While` id gets `then`/`else`, the old `If` id gets `body`; 3 feature deletes, 3 creates |
| **X2** | `Calc`↔`Line` swapped (expr) | **misassigned**: features cross-renamed `Calc.lines`→`value`, `Line.value`→`lines`, with type and bound sets |
| **T5b, T5c** | feature names swapped (`then`↔`else`, `lo`↔`hi`) | **empty delta**: identity stays with the name. An anchor reading makes it a double rename. Ambiguous: Q2 |
| **S4, T9** | rule deleted and a structurally identical one added under another name | read as a **rename**: a false positive if the user meant replace |
| **H2** | head only: `Decl`→`Var`, `REF (* Decl *)` comments unchanged | inverse issues `[]` (an undefined `REF` type is not flagged); delta: rename + `type Decl` sets on `Assign.target`, `VarRef.var` |
| **T8** | `Stmt_`→`S_`, `extends Stmt` comments unchanged | rename `Stmt`→`S` plus `superTypes Stmt` sets on While/If/Assign/Block |

### 2.3 What Apply then does with them [read, worked]

- **H2**: `applyDeltaSets` resolves `type Decl` to no id and falls back to the string, `l.type = ... ?? s.value`
  (`openTextualTab.tsx:577`): a reference typed by the string `'Decl'`, with no missed line and no warning [read; not run in the app].
- **T8**: `superTypes Stmt` resolves to no class after the rename → `missed` (:573) → toast «Not set», text kept
  as a draft [worked].
- **Order hazard**: renames run before deletions (:616) with no check that they took. `set_name` refuses a name
  already taken in the package, with a toast, and keeps the old name (`classes.ts:2257-2262`) [read]. So the
  anchor-correct reading of a swap, or a rename into the name of an element deleted in the same Apply, would
  silently not rename; the record is then written keyed by names that resolve to nothing (:629), and if no set
  touches the element Apply reports ok [worked].
- **Cascade of a lost rename** [read, `Dummy.ts:196-204, 249-253, 339-345`]: deleting a class deletes every
  `DReference` typed by it, with its M1 values; turns every `DAttribute` typed by it into `EString`; orphans
  its `DObject` instances (`instanceof` cleared, not deleted); passes its supertypes to its subclasses. For S1
  that means `Program.body`, `While.body`, `If.then`, `If.else`, `Block.stmts` deleted before the sets that
  would retype them run; for X4, `Calc.lines` and `VarRef.var` deleted, the sets on them miss, the draft is kept
  and the Apply is partial [worked]. JjScript `delete` has no dependency check of its own
  (`delete.ts:255-276`, `// For now, return empty`) [read].

### 2.4 The reds of the trunk [measured]

`ebnfDelta.test.ts` alone: 20/20 green, 46.99 s. The `ebnfDelta` reds of the trunk
(`run-pill-everywhere.md:29`: «15 s timeouts under full-suite load that pass in isolation») are the tiny2 cases
without the 60 000 ms timeout; each takes 4-5 s alone, one `inverseEbnf` of tiny2 is 2.0-2.6 s (expr 139 ms).
They do not bear on point 1: the logic is green, and no test covers any lost or misassigned case above.

## 3. Point 2 — anchors

### 3.1 What the parse keeps and the inverse drops [read]

- `ebnfParse.ts` keeps: the rule head span (`nameSpan`, :85, :413); a `span` on every node (:55), so an assign
  node's span starts at the feature name and its length is known; quoted literal spans; comment spans
  (abstract lines, `extends`, `REF` type comments); tokens with start/end through the exported `ebnfTokens`
  (:224-299).
- `ebnfInverse.ts` maps rules to classes but emits no source map; `TextClass`, `TextAttribute`,
  `TextReference` carry neither span nor id (`metamodel.ts:1-96`).
- Elements with no defining occurrence of their own: the abstract class from a choice (`Stmt_`, name = head
  minus `_`, `ebnfInverse.ts:485`); an abstract class from a comment line; the cascade classes
  `Binary${cls}`/`Unary${cls}` derived from the `Expr_` head (:250, :410-415); groupBy-derived rules and
  enumerations. A feature can have several assign occurrences; the first defines.
- Uses are by name: choice alternatives, `extends` comments, `REF` type comments. An undefined `REF` type is not
  checked (H2).

### 3.2 Monaco decorations [read; measured 2026-11-01 on 0.52.2 headless]

From `discovery_2026-11-01_textual_viewpoint.md:735-750` and `editor.api.d.ts:1978-1983`:

| Operation | Decoration |
|---|---|
| typing inside the span | kept |
| replacing the name (select + type) | kept, but stays at the old width (`NeverGrowsWhenTypingAtEdges`) |
| cut of the rule | collapses to an empty range: detectable |
| paste | carries none: a new element |
| editor undo | restores the text, not the decoration (empty range): detectable |
| replace-all | not measured; [worked] it is `executeEdits` per match, so like replacement: kept, width stale |

`EbnfTab.tsx` has no decorations today: grep of `createDecorationsCollection|deltaDecorations` finds only
`TextualTab`, `ScriptTab`, `ScriptEditorView`; the positive control `setModelMarkers` finds `EbnfTab`
[measured]. `EbnfTab.tsx:121` `editorRef.current?.setValue(next)` after Apply or undo would wipe decorations
and the editor undo stack [read]. Drafts are text only (`textEbnfDraft`, `ebnfDrafts.ts`), project save applies
drafts first; decorations do not outlive the tab [read].

### 3.3 Smallest design that makes a typed-over name a rename with certainty [worked]

1. **Evidence from two stored texts, not from the editor.** The applied text (`_state.textEbnf`) and the edited
   text (or the draft) are both persisted, so a token diff between them survives a closed tab, a draft, an
   editor undo and a reload. The defining occurrences come from the applied text's parse (3.1).
2. **Rule.** A defining name token (rule head, assign feature name, enum literal) replaced one-for-one in
   place, inside an unchanged context, is a rename by anchor. These pairs go to `ebnfDelta` as pre-pairs; the
   name and structure match runs on the rest only (the order of R-TXT-22: span evidence first).
3. **Source map.** `ebnfInverse` returns `occurrences`: element → defining span, or → its derivation source
   (choice head for `Stmt`, `Expr_` head for the cascade classes), so a rename of `Expr_` renames the derived
   classes by anchor (fixes T7/X6 identity).
4. **Apply order.** Deletions before renames, or renames in two steps through temporary names, and a check
   after each `set_name` that the name took (fixes the swap and rename-into-deleted hazard of 2.3).
5. Decorations: optional, later, as extra evidence for edits the token diff cannot align.

Decided by it: T3, T3b, S3, X4, T4c, T4d, S1, S2 when the names were typed over in place; T5 and X2 as double
renames; T7/X6 through the source map; H1 and H2 as renames, which then expose dangling uses.

Not enough for: a rule retyped as a whole (select line, type anew) or cut, pasted and renamed — no in-place
token, so it falls back to structure and T3/S3/X4 stay lost there; S4/T9 (a replace that looks like a rename)
remain a structure call; the swap of two names (T5b/T5c) is a decision (Q2), not evidence; a head-only rename
still leaves the uses naming the old class (H1, H2, T8) unless those uses block Apply or are updated by one
action (spec §6, «identity follows the span, not the name») — Q3.

## 4. Point 3 — co-evolution on Apply

### 4.1 What happens today [read]

- **M1 models**: objects point to classes and features by id; renames keep the id (`applyEbnf` :616), so models
  follow. Deletions cascade as in 2.3. A changed bound or type is set through the L proxy with no conformance
  check of existing values.
- **JjSem text** (`_state.textSemantics`): resolved by name (`opsemCheck.ts:59` `no class '${cls}' in the
  metamodel`, :106 unknown feature). Its only writer is the user's save (`openTextualTab.tsx:109`); no Apply
  rewrites it.
- **Syntax record**: rewritten on every Apply from the text, keyed by names resolved to the new ids (:629), so
  it follows renames; the precedence cascade is keyed by class name (ticket `codegen.md:322`); the record is
  written even on an incomplete Apply (ticket `codegen.md:359`).
- **Viewpoints and diagrams**: by id, survive renames; an `oclCondition` naming a class by name breaks silently on
  a rename.
- **R-TXT-94** (`ebnfDelta.ts:274-297`): for deleted classes it counts instances, viewpoint rules (word match on
  `oclCondition`), semantics texts (word match on any `textSemantics`), and features of **other** metamodels
  typed by it (`!own.has(o.id)`, :287) — so the own features the cascade deletes, with their M1 values, are
  not counted; deleted enumerations: no instances row; deleted features: M1 values only, no scan of JjSem or
  viewpoint text. **Renames are counted nowhere.** So a JjSem text that names a deleted class is seen; one that
  names a renamed class, or a deleted feature, is not.

### 4.2 The five edits of `tiny2.ebnf` against `gcd2.tiny` and `tiny2.opsem` [measured]

Base: gcd2 parses to 28 objects, JjSem lint 0, compile ok. M1 simulated as identity-carried (class names follow
renames, values of deleted features dropped); JjSem text unchanged, as the code leaves it.

| Edit | Delta | gcd2 | JjSem | R-TXT-94 |
|---|---|---|---|---|
| E1 rename `While`→`Loop` | 1 class rename | re-parse 0 errors, 28 objects (keyword `while` unchanged) | 3× `unknown-class: no class 'While'`; compile fails | nothing (renames not counted) |
| E2 add `Skip` alternative | class added | ok | lint 0, compile ok | nothing |
| E3 remove `If.else` | feature deleted | re-parse error 9:9 `found name "else"`, 23 objects | `unknown-feature: no feature 'else' in If`; compile fails | M1 values of `If.else` only |
| E4 `Program.body` `{..}`→`[..]` | `upper 1` | ok (one statement) | lint 0; compile fails `no-equation: no equation of 'entry' for a null value` | nothing |
| E4b `If.else` lower 1→0 | `lower 0` | ok | ok | nothing |
| E5 move rule `If` after `Block` | empty | ok | ok | nothing |
| E5b reorder `then`/`else` in the text | empty (record only) | — | — | nothing |

### 4.3 Classification [worked from 2-4.2]

NB non-breaking; BR breaking and resolvable (by the rewrite named); BU breaking and unresolvable.

| Element | Delta | M1 models | JjSem texts |
|---|---|---|---|
| class | added | NB | NB |
| class | renamed | NB (id kept) | BR: rewrite the class name in `rule C`, `eval C`, `case … of C`, `state C`, attribute parameters |
| class | changed (abstract, supers) | becomes abstract with instances: BU; supers: NB unless inherited features vanish (then as feature deleted) | mostly NB; a `case` over a removed subtype: BR |
| class | deleted | BU (instances orphaned, typed references deleted) | BU |
| feature | added | NB if lower 0; lower ≥ 1: BR by a default value | NB |
| feature | renamed | NB (id kept) | BR: rewrite `.f` occurrences on that class and its subclasses |
| feature | changed type | BU in general (values may not conform) | BR only where the equations do not depend on the type |
| feature | changed bound | widened NB; narrowed BU for values beyond it | many → 1: breaking (E4), BU mechanically; 1 → many NB |
| feature | deleted | BU (values lost; text no longer parses, E3) | BU (E3) |
| enumeration | added / renamed | NB / NB | NB / BR (rewrite the name) |
| enumeration | deleted | BU | BU |
| literal | added | NB | NB (a `case` without it may be incomplete) |
| literal | renamed | today delete + add: values lost (BU); with anchors NB | BR: rewrite the literal in `case` |
| literal | deleted | BU for values holding it | BU |

## 5. Side table — R-TXT-72..96 in the registry [measured]

`docs/decisions.md` has `- **R-TXT-n**` rows from R-TXT-97 on (positive control: R-TXT-98 found).

| Ids | Row in `decisions.md` | Where they live |
|---|---|---|
| R-TXT-72..79 | none | `docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md` (draft, details «to be confirmed») |
| R-TXT-80..83 | none | `docs/spec/claude_spec_2026-12-06_primary_artifact_per_language.md` (provisional) |
| R-TXT-84..89 | none | same spec (ratified per its header) |
| R-TXT-90..96 | none | `docs/spec/claude_spec_2026-12-08_ebnf_editable_artifact.md` (draft; direction ratified 2026-12-08 22:19) |
| R-TXT-97..108 | rows (provisional) | `decisions.md` |

R-TXT-80 and R-TXT-90 have zero mentions in `decisions.md`; R-TXT-72, 77 and 94 are mentioned only inside rows
98 and later.

## 6. Questions for Alfonso

**Q1. Where does rename evidence come from?** A token diff of the stored applied text against the edited text
(pure, survives drafts and closed tabs), or Monaco decorations (live only while the tab is open)?
Recommended: the token diff of stored texts, with decorations left out of the first slice.

**Q2. Two names swapped in the text (T5, T5b, T5c, X2): which reading?** Identity follows the name (today:
features move, or an empty delta), or a double rename by anchor (identity follows the position)?
Recommended: a double rename by anchor, applied through temporary names, shown in the preview as two renames.

**Q3. A rename whose uses still name the old element (H1, H2, T8).** Apply today runs with a phantom class or a
string type. Block it, or offer to update the uses?
Recommended: block Apply on a dangling use or an undefined `REF` type, with one action «update all uses» that
rewrites them in the text before Apply.

**Q4. Should R-TXT-94 widen?** Today it sees deletions only, misses JjSem and viewpoint texts for deleted
features, and misses the own features the class cascade deletes.
Recommended: count renames and feature deletions against JjSem and viewpoint texts, and count the cascade's own
features and their values.

**Q5. JjSem on a rename.** Leave the text broken (E1), or rewrite it?
Recommended: rewrite class, feature and literal names in `textSemantics` mechanically in the same undo step as
the Apply; list deletions and type/bound changes for the user, never rewrite them.

**Q6. A replace that looks like a rename (S4, T9).** Accept the rename reading, or ask?
Recommended: keep the rename when an anchor confirms it; without an anchor, show the structural pair in the
preview with a toggle «treat as new».

**Q7. The registry gap of §5.**
Recommended: a docs lane that registers R-TXT-72..96 as rows in `decisions.md`, each with its status taken from
its spec.

## 7. Phase 2 — proposed first slice (7 files)

1. `frontend/src/codegen/textual/ebnfInverse.ts` — return `occurrences`: element → defining span or derivation
   source.
2. `frontend/src/codegen/textual/ebnfAnchors.ts` (new) — token diff of applied vs edited text → rename
   pre-pairs (classes, features, enumerations, literals).
3. `frontend/src/codegen/textual/ebnfDelta.ts` — accept pre-pairs; a tie surfaces as a question in the preview
   instead of a silent delete + add; literal renames.
4. `frontend/src/codegen/textual/ui/openTextualTab.tsx` — `applyEbnf`: deletions before renames or renames via
   temporary names; verify each name took; no string fallback for an unresolved reference type.
5. `frontend/src/codegen/textual/__tests__/ebnfAnchors.test.ts` (new).
6. `frontend/src/codegen/textual/__tests__/ebnfDelta.test.ts` — the lost and misassigned cases of §2.2 as
   red-first tests (T3, T4c, S1, T5, X4, H1, H2).
7. `docs/decisions.md` — one row for the anchor rule.

Left for later slices: R-TXT-94 widening and the JjSem rewrite (Q4, Q5), the dangling-use block (Q3).
