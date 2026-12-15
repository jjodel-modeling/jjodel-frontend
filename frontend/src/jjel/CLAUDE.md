# jjel — Expression Language working rules

Loaded only when working under `frontend/src/jjel/`. Moved verbatim out of the root
`CLAUDE.md` (§11) on 2026-09-19 (P-2026-09-18-1930 Phase 3).

---

## 11. JjEL — Expression Language

Expression evaluation engine, used by both JjTL and JjScript. Standalone language with its own lexer/parser/evaluator/type system.

**Full reference**: `frontend/src/jjel/SPEC.md` — core constructs, grammar and operator precedence, design decisions (incl. `forall`'s set-theoretic semantics), the 100+ built-in methods, evaluation rules, and contexts of use. Single source; not duplicated here.

---

The language-boundary table (§12.6, JjEL / JjTL / JjScript) and its measured notes on `forAll` are in
`frontend/src/jjtl/CLAUDE.md` §12.6 since 2026-12-15 (P-2026-12-15-2345 Phase 2, RC-67); the root `CLAUDE.md`
keeps the symbol-ownership list.
