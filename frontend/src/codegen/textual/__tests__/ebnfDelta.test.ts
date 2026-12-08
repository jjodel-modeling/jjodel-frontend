/**
 * The EBNF as an editable artifact (P-2026-12-08-2230; R-TXT-90..95): the delta between the metamodels of two EBNF
 * texts (ebnfDelta.ts), on the two templates of «New EBNF». A2 (typing from empty, Apply at the end, gives the import's
 * metamodel), A3 (a deleted rule's class with instances is listed for confirmation), A4 (a rename keeps identity).
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf } from '../ebnfInverse';
import { metamodelScript } from '../ebnfImport';
import { deletionReferences, ebnfDelta, isEmptyDelta, storedEbnf, TEXTUAL_EBNF_KEY } from '../ebnfDelta';
import type { TextMetamodel } from '../metamodel';

const FIXTURES = join(__dirname, '../../../model/opsem/__tests__/fixtures');
const TINY2 = readFileSync(join(FIXTURES, 'tiny2', 'tiny2.ebnf'), 'utf8');
const EXPR = readFileSync(join(FIXTURES, 'expr', 'expr.ebnf'), 'utf8');
const EMPTY: TextMetamodel = { classes: [], enumerations: [] };
const mm = (text: string): TextMetamodel => {
    const inv = inverseEbnf(text);
    expect(inv.issues.filter(i => i.code !== 'shape' && i.code !== 'roundtrip')).toEqual([]);
    return inv.metamodel;
};
const sorted = (xs: readonly string[]): string[] => [...xs].sort();
let tiny2Mm: TextMetamodel | undefined;
/** The metamodel of the Tiny template, read once (the inverse is the slow part of these tests). */
const tiny2 = (): TextMetamodel => (tiny2Mm ??= mm(TINY2));

describe('ebnfDelta', () => {
    it.each([['tiny2', TINY2], ['expr', EXPR]])('the templates parse with no error (%s)', (_n, text) => {
        expect(mm(text).classes.length).toBeGreaterThan(0);
    });

    it.each([['tiny2', TINY2], ['expr', EXPR]])('A2: from empty to the final text, the lines are the import\'s (%s)', (_n, text) => {
        const d = ebnfDelta(EMPTY, mm(text));
        expect(d.issues).toEqual([]);
        expect(d.renames).toEqual([]);
        expect(sorted(d.lines)).toEqual(sorted(metamodelScript(mm(text)).lines));
        expect(d.entries.every(e => e.kind === 'added')).toBe(true);
    });

    it.each([['tiny2', TINY2], ['expr', EXPR]])('the same text is an empty delta (%s)', (_n, text) => {
        expect(isEmptyDelta(ebnfDelta(mm(text), mm(text)))).toBe(true);
    });

    it('A4: a class renamed in the text is a rename, not a delete and an add', () => {
        const edited = TINY2.replace(/\bAssign\b/g, 'Assignment');
        const d = ebnfDelta(mm(TINY2), mm(edited));
        expect(d.renames).toEqual([{ element: 'class', from: 'Assign', to: 'Assignment' }]);
        expect(d.deleted.classes).toEqual([]);
        expect(d.lines).toEqual([]);
    });

    it('A4: a feature renamed in the text is a rename of that feature', () => {
        const edited = TINY2.replace('"while" ["(" cond=Expr_', '"while" ["(" test=Expr_');
        const d = ebnfDelta(mm(TINY2), mm(edited));
        expect(d.renames).toEqual([{ element: 'feature', from: 'While.cond', to: 'test' }]);
        expect(d.entries).toEqual([{ kind: 'renamed', element: 'feature', name: 'While.test', from: 'While.cond' }]);
        expect(d.lines).toEqual([]);
    });

    it('a rule removed is a deletion of its class, by name, and its referrers lose a supertype member only', () => {
        const edited = TINY2.replace(/^Block .*\n/m, '').replace('While | If | Assign | Block', 'While | If | Assign');
        const d = ebnfDelta(mm(TINY2), mm(edited));
        expect(d.deleted.classes).toEqual(['Block']);
        expect(d.lines).toContain('delete class Block');
        expect(d.entries).toContainEqual({ kind: 'deleted', element: 'class', name: 'Block' });
    });

    it('a rule added is a class with its features, after the existing ones', () => {
        const edited = TINY2.replace('Stmt_     ::= While | If | Assign | Block ;', 'Skip      ::= "skip" ; (* extends Stmt *)\nStmt_     ::= While | If | Assign | Block | Skip ;');
        const d = ebnfDelta(mm(TINY2), mm(edited));
        expect(d.entries).toEqual([{ kind: 'added', element: 'class', name: 'Skip' }]);
        expect(d.lines.join('\n')).toMatch(/create class Skip/);
        expect(d.lines.join('\n')).toMatch(/Skip extends Stmt|create class Skip extends Stmt/);
    });

    it('a bound changed is a change of the feature, kept by identity', () => {
        const edited = TINY2.replace('[lo=INT (* 1 *)]', '[lo=INT]');
        const d = ebnfDelta(mm(TINY2), mm(edited));
        expect(d.renames).toEqual([]);
        expect(d.entries).toEqual([{ kind: 'changed', element: 'feature', name: 'RangeType.lo', detail: 'lower 0' }]);
        expect(d.lines).toEqual([]);
        expect(d.sets).toEqual([{ owner: 'RangeType', feature: 'lo', prop: 'lowerBound', value: 0 }]);
    });

    // The property changes are sets for the L proxy, never JjScript `set` lines: those do not run on M2 (lane probe).
    it.each([
        ['upperBound', TINY2.replace('{body+=Stmt_}', '[body=Stmt_]'), { owner: 'Program', feature: 'body', prop: 'upperBound', value: 1 }],
        ['type', TINY2.replace('var=REF (* Decl *)', 'var=REF (* Program *)'), { owner: 'VarRef', feature: 'var', prop: 'type', value: 'Program' }],
        ['containment', TINY2.replace('[":" type=Type_ (* 1 *)]', '[":" type=REF (* Type 1 *)]'), { owner: 'Decl', feature: 'type', prop: 'containment', value: false }],
        ['superTypes', TINY2.replace(/^(Block .*;) \(\* extends Stmt \*\)$/m, '$1').replace('While | If | Assign | Block ;', 'While | If | Assign ;'), { owner: 'Block', prop: 'superTypes', value: [] }],
        ['abstract', TINY2 + '(* abstract Block extends Stmt *)\n', { owner: 'Block', prop: 'abstract', value: true }],
    ])('a %s change is a set of the matched element, no line', (_k, edited, set) => {
        const d = ebnfDelta(tiny2(), mm(edited));
        expect(d.sets).toEqual([set]);
        expect(d.lines.filter(l => l.startsWith('set '))).toEqual([]);
    }, 60_000);
});

describe('deletionReferences (R-TXT-94)', () => {
    const ids = { classes: { c1: 'Block', c2: 'While' }, enums: {}, features: { f1: { owner: 'While', name: 'cond' } } };
    const lookup = {
        o1: { id: 'o1', className: 'DObject', instanceof: 'c1' },
        o2: { id: 'o2', className: 'DObject', instanceof: 'c1' },
        o3: { id: 'o3', className: 'DObject', instanceof: 'c2' },
        v1: { id: 'v1', className: 'DViewElement', oclCondition: 'context DObject inv: self.instanceof.name = \'Block\'' },
        v2: { id: 'v2', className: 'DViewElement', oclCondition: 'BlockX' },
        m1: { id: 'm1', className: 'DModel', _state: { textSemantics: 'rule Block: seq' } },
        val: { id: 'val', className: 'DValue', instanceof: 'f1', values: ['x'] },
        val0: { id: 'val0', className: 'DValue', instanceof: 'f1', values: [] },
    };

    it('A3: a deleted class lists its instances, the viewpoint rules and the semantics that name it', () => {
        expect(deletionReferences(lookup, { classes: ['Block'], enumerations: [], features: [] }, ids)).toEqual([
            { element: 'Block', what: 'instances', count: 2 },
            { element: 'Block', what: 'viewpoint rules', count: 1 },
            { element: 'Block', what: 'semantics', count: 1 },
        ]);
    });

    it('a deleted feature lists the instances that hold a value in it', () => {
        expect(deletionReferences(lookup, { classes: [], enumerations: [], features: ['While.cond'] }, ids)).toEqual([
            { element: 'While.cond', what: 'values', count: 1 },
        ]);
    });

    it('nothing referenced, nothing listed', () => {
        expect(deletionReferences({}, { classes: ['Block'], enumerations: [], features: [] }, ids)).toEqual([]);
    });
});

describe('storedEbnf', () => {
    it('reads the text of the key, null when absent', () => {
        expect(storedEbnf({ m: { _state: { [TEXTUAL_EBNF_KEY]: 'X ::= ;' } } }, 'm')).toBe('X ::= ;');
        expect(storedEbnf({ m: { _state: {} } }, 'm')).toBeNull();
    });
});
