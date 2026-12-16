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
import { renameAnchors } from '../ebnfAnchors';
import type { TextMetamodel } from '../metamodel';

const FIXTURES = join(__dirname, '../../../model/opsem/__tests__/fixtures');
const TINY2 = readFileSync(join(FIXTURES, 'tiny2', 'tiny2.ebnf'), 'utf8');
const EXPR = readFileSync(join(FIXTURES, 'expr', 'expr.ebnf'), 'utf8');
const EMPTY: TextMetamodel = { classes: [], enumerations: [] };
/**
 * The inverse of a text, computed once per file and copied on each call (P-2026-12-14-1858): its record search is the
 * slow part of these tests, and they read the Tiny template and their edits many times over.
 */
const inverses = new Map<string, ReturnType<typeof inverseEbnf>>();
const inverseOf = (text: string): ReturnType<typeof inverseEbnf> => {
    let r = inverses.get(text);
    if (!r) inverses.set(text, (r = inverseEbnf(text)));
    return structuredClone(r);
};
const mm = (text: string): TextMetamodel => {
    const inv = inverseOf(text);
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

// P-2026-12-11-0030 (R-TXT-109, R-TXT-110, R-TXT-114): the lost and misassigned cases of
// docs/discovery/discovery_2026-12-10_ebnf_delta_identity.md §2.2, with the evidence of the stored text.
describe('ebnfDelta with rename anchors from the stored text', () => {
    const inv = inverseOf;
    const anchored = (base: string, edited: string) => {
        const b = inv(base);
        const a = inv(edited);
        expect(a.issues.filter(i => i.code !== 'shape' && i.code !== 'roundtrip')).toEqual([]);
        return ebnfDelta(b.metamodel, a.metamodel, renameAnchors({ text: base, occurrences: b.occurrences }, { text: edited, occurrences: a.occurrences }));
    };
    const UNTIL = 'Until     ::= "until" ["(" cond=Expr_ (* 1 *) ")"] ["do" body=Stmt_ (* 1 *)] ; (* extends Stmt *)\n';
    const loop = TINY2.replace(/\bWhile\b/g, 'Loop').replace('Loop | If', 'Loop | Until | If');
    const T3 = loop.replace(/^(If .*\n)/m, `${UNTIL}$1`);
    const T3b = loop.replace(/^(Loop .*\n)/m, `${UNTIL}$1`);
    const T4c = TINY2.replace('then=Stmt_', 'yes=Stmt_').replace('else=Stmt_', 'no=Stmt_');

    it.each([['T3', T3], ['T3b', T3b]])('%s: a class renamed while a class with its features is added keeps its identity', (_n, edited) => {
        const d = anchored(TINY2, edited);
        expect(d.renames).toEqual([{ element: 'class', from: 'While', to: 'Loop' }]);
        expect(d.deleted).toEqual({ classes: [], enumerations: [], features: [] });
        expect(d.entries).toContainEqual({ kind: 'added', element: 'class', name: 'Until' });
    }, 60_000);

    it('T3 with no evidence: the tie is a row of the preview that says so, not a silent deletion (R-TXT-114)', () => {
        const d = ebnfDelta(inv(TINY2).metamodel, inv(T3).metamodel);
        const row = d.entries.find(e => e.kind === 'deleted' && e.element === 'class' && e.name === 'While');
        expect(row?.detail).toMatch(/tie/);
        expect(row?.detail).toMatch(/Loop/);
        expect(row?.detail).toMatch(/Until/);
    }, 60_000);

    it('T4c: two features of one class renamed in one Apply are two renames', () => {
        const d = anchored(TINY2, T4c);
        expect(d.renames).toEqual([{ element: 'feature', from: 'If.then', to: 'yes' }, { element: 'feature', from: 'If.else', to: 'no' }]);
        expect(d.lines).toEqual([]);
        expect(d.sets).toEqual([]);
    }, 60_000);

    it('T4c with no evidence: each tied feature says so in its row', () => {
        const d = ebnfDelta(inv(TINY2).metamodel, inv(T4c).metamodel);
        const rows = d.entries.filter(e => e.kind === 'deleted' && e.element === 'feature');
        expect(rows.map(r => r.name)).toEqual(['If.then', 'If.else']);
        for (const r of rows) expect(r.detail).toMatch(/tie.*yes.*no|tie.*no.*yes/);
    }, 60_000);

    it('S1: two featureless abstract classes renamed are two renames', () => {
        const edited = TINY2.replace(/\bStmt_/g, 'S_').replace(/extends Stmt\b/g, 'extends S').replace(/\bType_/g, 'Ty_').replace(/extends Type\b/g, 'extends Ty');
        const d = anchored(TINY2, edited);
        expect(d.renames).toEqual([{ element: 'class', from: 'Stmt', to: 'S' }, { element: 'class', from: 'Type', to: 'Ty' }]);
        expect(d.lines).toEqual([]);
        expect(d.sets).toEqual([]);
    }, 60_000);

    it('T5: two class names swapped are two renames, identity follows the position (R-TXT-110)', () => {
        const edited = TINY2.replace(/^While(\s+)::=/m, '@@$1::=').replace(/^If(\s+)::=/m, 'While$1   ::=').replace(/^@@(\s+)::=/m, 'If$1   ::=');
        const d = anchored(TINY2, edited);
        expect(sorted(d.renames.map(r => `${r.from}>${r.to}`))).toEqual(['If>While', 'While>If']);
        expect(d.entries.filter(e => e.kind !== 'renamed')).toEqual([]);
        expect(d.lines).toEqual([]);
    }, 60_000);

    it('X4: a class renamed while a class with its features is added keeps its identity (expr)', () => {
        const edited = EXPR.replace(/\bLine\b/g, 'Let').replace(/^(IntLit .*\n)/m, 'Def     ::= "def" name=NAME ["=" value=Expr_ (* 1 *)] ;\n$1');
        const d = anchored(EXPR, edited);
        expect(d.renames).toEqual([{ element: 'class', from: 'Line', to: 'Let' }]);
        expect(d.deleted.classes).toEqual([]);
        expect(d.sets).toEqual([]);
        expect(d.entries).toContainEqual({ kind: 'added', element: 'class', name: 'Def' });
    }, 60_000);

    it('H1: a head-only rename keeps the class and its features (the dangling use is Q3)', () => {
        const d = anchored(TINY2, TINY2.replace(/^While(\s+)::=/m, 'Loop $1::='));
        expect(d.renames).toContainEqual({ element: 'class', from: 'While', to: 'Loop' });
        expect(d.deleted).toEqual({ classes: [], enumerations: [], features: [] });
        expect(d.lines.filter(l => /Loop\.|in Loop /.test(l))).toEqual([]);
    }, 60_000);

    it('H2: a head-only rename is a rename; its uses still name the old class, a type set Apply must not write as a string', () => {
        const d = anchored(TINY2, TINY2.replace(/^Decl(\s+)::=/m, 'Var $1::='));
        expect(d.renames).toEqual([{ element: 'class', from: 'Decl', to: 'Var' }]);
        expect(d.deleted.classes).toEqual([]);
        expect(d.sets.filter(s => s.prop === 'type').map(s => `${s.owner}.${s.feature}:${s.value}`)).toEqual(['Assign.target:Decl', 'VarRef.var:Decl']);
    }, 60_000);

    // R-TXT-126 (P-2026-12-15-1355): a defaulted feature stands at its non-terminal, so the rule's rename carries it.
    const SHORT = TINY2.replace('{vars+=Decl}', '{Decl}');

    it('a rule renamed in a text with {Decl} is two identity-preserving renames, the class and its defaulted feature', () => {
        const d = anchored(SHORT, SHORT.replace(/\bDecl\b/g, 'Declaration'));
        expect(sorted(d.renames.map(r => `${r.element} ${r.from}>${r.to}`))).toEqual(['class Decl>Declaration', 'feature Program.decls>declarations']);
        expect(d.deleted).toEqual({ classes: [], enumerations: [], features: [] });
        expect(d.lines).toEqual([]);
        expect(d.sets).toEqual([]);
    }, 60_000);

    it('the defaulted feature keeps its identity where the structure alone ties (kills: no default occurrence)', () => {
        const edited = SHORT.replace(/\bDecl\b/g, 'Declaration').replace('"program" name=NAME', '"program" name=NAME [main=Declaration]');
        const d = anchored(SHORT, edited);
        expect(d.renames).toContainEqual({ element: 'feature', from: 'Program.decls', to: 'declarations' });
        expect(d.deleted.features).toEqual([]);
        const plain = ebnfDelta(inv(SHORT).metamodel, inv(edited).metamodel);
        expect(plain.deleted.features).toEqual(['Program.decls']);
    }, 60_000);

    it('a literal typed over is a rename of the literal; with no evidence it stays a deletion and an addition', () => {
        const base = TINY2 + 'Color     ::= "red" | "green" ;\n';
        const edited = base.replace('"green"', '"blue"');
        const d = anchored(base, edited);
        expect(d.literalRenames).toEqual([{ from: 'Color.green', to: 'blue' }]);
        expect(d.entries).toEqual([{ kind: 'renamed', element: 'literal', name: 'Color.blue', from: 'Color.green' }]);
        expect(d.lines).toEqual([]);
        const plain = ebnfDelta(inv(base).metamodel, inv(edited).metamodel);
        expect(plain.lines).toEqual(['delete Color.green', 'create literal blue in Color']);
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
