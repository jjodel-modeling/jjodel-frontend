/**
 * R-TXT-127 (P-2026-12-15-1355): the inlay hints of the EBNF editor (ebnfHints.ts) name, before each bare non-terminal,
 * the binding the reading supplies; the preview marks a rename to such a name `(derived)`.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf } from '../ebnfInverse';
import { renameAnchors } from '../ebnfAnchors';
import { ebnfDelta } from '../ebnfDelta';
import { ebnfInlayHints, firstDifferenceModuloDefaults, markDerived } from '../ebnfHints';
import { firstDifference } from '../ebnfImport';
import { forwardEbnf } from '../ebnfInverse';

const TINY2 = readFileSync(join(__dirname, '../../../model/opsem/__tests__/fixtures/tiny2/tiny2.ebnf'), 'utf8');
/** tiny2 with two bindings dropped: `{Decl}` (many) and `["=" Expr_]` (one). */
const SHORT = TINY2.replace('{vars+=Decl}', '{Decl}').replace('["=" init=Expr_]', '["=" Expr_]');

/** `text` with each hint written in at its place. */
const writeIn = (text: string): string => {
    const lines = text.split('\n');
    const hints = [...ebnfInlayHints(text)].sort((a, b) => b.line - a.line || b.column - a.column);
    for (const h of hints) {
        const l = lines[h.line - 1];
        lines[h.line - 1] = l.slice(0, h.column - 1) + h.label + l.slice(h.column - 1);
    }
    return lines.join('\n');
};

describe('ebnfInlayHints', () => {
    it('`decls+=` before `Decl`, `expr=` before `Expr_`, at their tokens (kills: offsets off by one, the op dropped)', () => {
        const hints = ebnfInlayHints(SHORT);
        const lines = SHORT.split('\n');
        expect(hints.map(h => h.label)).toEqual(['decls+=', 'expr=']);
        expect(hints.map(h => lines[h.line - 1].slice(h.column - 1, h.column - 1 + 5))).toEqual(['Decl}', 'Expr_']);
        expect(hints.map(h => h.line)).toEqual([2, 3]);
    });

    it('the hints written in read as the same metamodel (kills: a label naming another feature)', () => {
        const written = writeIn(SHORT);
        expect(written).toContain('{decls+=Decl}');
        expect(written).toContain('["=" expr=Expr_]');
        expect(inverseEbnf(written).metamodel).toEqual(inverseEbnf(SHORT, { record: false }).metamodel);
    });

    it('the operand of an operator alternative: `expr=` before its bare `Expr_` (kills: the operand path left out)', () => {
        const neg = 'Model ::= {Line} ;\nLine ::= "line" value=Expr_ ;\nExpr_ ::= "-" Expr_ (* Neg, prefix, precedence 1 *)\n      | Lit\n      | "(" Expr_ ")" ;\nLit ::= v=INT ;\n';
        expect(ebnfInlayHints(neg)).toEqual([{ line: 3, column: 15, label: 'expr=' }]);
    });

    it('a text with every binding written: no hint; a text the inverse refuses: no hint, no throw', () => {
        expect(ebnfInlayHints(TINY2)).toEqual([]);
        expect(ebnfInlayHints('Model ::= ;; "')).toEqual([]);
    });
});

describe('markDerived', () => {
    it('a defaulted feature renamed with its rule is derived, an explicit rename is not (kills: marking every feature rename)', () => {
        const base = TINY2.replace('{vars+=Decl}', '{Decl}');
        const edited = base.replace(/\bDecl\b/g, 'Declaration').replace(/^(While .*)cond=/m, '$1test=');
        const before = inverseEbnf(base), after = inverseEbnf(edited);
        const anchors = renameAnchors({ text: base, occurrences: before.occurrences }, { text: edited, occurrences: after.occurrences });
        const entries = markDerived(ebnfDelta(before.metamodel, after.metamodel, anchors).entries, after.occurrences);
        const renamed = entries.filter(e => e.kind === 'renamed' && e.element === 'feature').map(e => [e.from, e.name, !!e.derived]);
        expect(renamed).toEqual(expect.arrayContaining([['Program.decls', 'Program.declarations', true], ['While.cond', 'While.test', false]]));
    }, 60_000);
});

describe('firstDifferenceModuloDefaults: the import\'s informational diff (P-2026-12-15-1355, follow-up of P-2026-12-15-1235)', () => {
    const inv = inverseEbnf(TINY2);
    /** The print the import compares the input with: bindings equal to their default dropped (R-TXT-124). */
    const SHORT_PRINT = forwardEbnf(inv.metamodel, inv.record);
    /** An old tiny2 text, every binding written out. */
    const EXPLICIT = forwardEbnf(inv.metamodel, inv.record, { explicit: true });

    it('tiny2 with every binding written: the short print drops `stmts+=`, no difference modulo it (kills: the plain token diff)', () => {
        expect(SHORT_PRINT).toContain('{Stmt_}');
        expect(EXPLICIT).toContain('{stmts+=Stmt_}');
        expect(firstDifference(SHORT_PRINT, EXPLICIT)).not.toBeNull();
        expect(firstDifferenceModuloDefaults(SHORT_PRINT, EXPLICIT)).toBeNull();
    }, 60_000);

    it('a real difference still shows, at its place in the print (kills: dropping every binding)', () => {
        const edited = EXPLICIT.replace(/^(While .*)cond=/m, '$1test=');
        const d = firstDifferenceModuloDefaults(SHORT_PRINT, edited);
        expect(d).not.toBeNull();
        const line = SHORT_PRINT.split('\n')[d!.line - 1];
        expect(line.startsWith('While')).toBe(true);
        expect(line.slice(d!.column - 1, d!.column - 1 + 5)).toBe('cond=');
    }, 60_000);
});
