# Memo: qualify bare slot names before the R-DCN-45 `translate`

From: project chat C-2026-11-27-2037 (front `dcn`, lane P-2026-11-29-1810). To: chat C-2026-11-28-1305 (front `dcn`,
transformation `dcn_to_esm`). Date: 2026-11-29. Basis: R-DCN-54, discovery
`docs/discovery/discovery_2026-11-29_dcn_bare_names.md` §1.4 and §5 («Impact on the dcn_to_esm slices»).

## R-DCN-54 in short

A bare feature name in an expression attached to a DCN class (`battery == 0`) is qualified to `self.<name>` at
parse time by one pure AST walker. A feature of the class beats a unique M1 element of the same name; arguments,
variables bound by `forall`, `exists` and lambdas, the reserved roots and the builtins beat a feature. The stored
text stays as typed and is qualified at every parse. A bare name that resolves to nothing is an error, never a
silent element. In DCN mode an action may have a bare target (`battery := battery - 1`), parsed as `self.battery`.

## The walker

`frontend/src/jjel/transform/qualify.ts`, re-exported by `frontend/src/jjel/transform/index.ts`:

```ts
export interface BareNameScope {
    readonly features: ReadonlySet<string>;   // feature names of the class the term is attached to
    readonly bound: ReadonlySet<string>;      // the operation's arguments
    readonly builtins?: ReadonlySet<string>;
    readonly elements?: ReadonlySet<string>;  // unique element names: left as written, not reported
}
export interface QualifiedBareNames<T> { readonly ast: T; readonly unresolved: readonly string[] }
export function qualifyBareNames(ast: JjelExpression, scope: BareNameScope): QualifiedBareNames<JjelExpression>;
export function qualifyBareNames(ast: JjelAction, scope: BareNameScope): QualifiedBareNames<JjelAction>;
```

Pure, no input mutated. The bare action target is a parser option: `parseAction(text, { dcn: true, bareTarget: true })`;
with `{ dcn: true }` alone the parser behaves as today. For a term over a DCN source model,
`frontend/src/model/dcn/dcnBareNames.ts` builds the same scope the simulator and W1 read
(`dcnBareNameScopes(view, binding, stc)`: `ownerOf(element)` and `scope(owner, bound)`), so the three agree on what a
name means.

## The request

Call `qualifyBareNames` at the two JjTL parse sites of `parseTerm` (`executor.ts:3737`, the expression;
`executor.ts:3740`, the action), on the source-side term, before `translate`, with the scope of the source class the
term is attached to; and treat a non-empty `unresolved` as a defect of the term, as a name with no image is under
R-DCN-45.

The measured reason (report §1.4): today `translate` reads a free name as the name of a source model element and
renames it along the trace (`executor.ts:3902-3905`). A user's bare `battery` is therefore translated as the Property
element `battery`, not as the slot `self.battery`, with no error. Once the term is qualified, `translate` sees
`self.battery`, whose root `self` has an image (`executor.ts:3895-3900`), and the existing path is right.

This lane does not edit `executor.ts`, which is your lane area. Nothing changes for your terms until you add the call.
