/**
 * R-TXT-64, R-TXT-60 §2 (P-2026-12-05-0018): the forward printer refuses, with an issue located on the element, a
 * grammar the EBNF text cannot carry: two rules of one name, or a literal the dialect cannot quote. A refused grammar
 * prints no text, so the inverse never reads a text that names another grammar (A1).
 */
import { describe, it, expect } from 'vitest';
import type { ElementIds } from '../annotations';
import type { TextMetamodel } from '../metamodel';
import { concreteGrammarEbnf, concreteGrammarEbnfSpans } from '../concreteGrammar';
import { textualNotation } from '../syntaxRecord';

const NO_IDS = { classes: {}, features: {}, enums: {} } as unknown as ElementIds;

const cls = (name: string, extra: Record<string, unknown> = {}) => ({ name, isAbstract: false, attributes: [{ name: 'name', type: 'EString', many: false }], references: [], ...extra });

/** The refusals of a metamodel with no record, as `textualNotation` reports them. */
function refused(mm: TextMetamodel): { where: string; message: string }[] {
    const n = textualNotation(mm, { record: null, issues: [] } as any, NO_IDS);
    expect(concreteGrammarEbnf(n.grammar)).toBe('');
    expect(concreteGrammarEbnfSpans(n.grammar).refused?.length).toBeGreaterThan(0);
    return n.issues.filter(i => i.level === 'error').map(i => ({ where: i.where, message: i.message }));
}

describe('EBNF forward guards (R-TXT-64)', () => {
    it('a class named Model is refused on the class (mutant: no duplicate-rule check, two Model rules printed)', () => {
        const issues = refused({ classes: [cls('Model'), cls('Item')], enumerations: [] } as any);
        expect(issues).toEqual([expect.objectContaining({ where: 'class Model', message: expect.stringContaining('two rules named Model') })]);
    });

    it('a class X_ beside an abstract X is refused on both rules (mutant: no duplicate-rule check)', () => {
        const mm = {
            classes: [
                { name: 'X', isAbstract: true, attributes: [{ name: 'name', type: 'EString', many: false }], references: [] },
                cls('A', { supers: ['X'] }), cls('B', { supers: ['X'] }),
                cls('X_'),
                cls('Holder', { references: [{ name: 'xs', type: 'X', many: true, containment: true }] }),
            ],
            enumerations: [],
        } as any;
        const issues = refused(mm);
        expect(issues.map(i => i.where)).toEqual(expect.arrayContaining(['class X_']));
        expect(issues.every(i => i.message.includes('two rules named X_'))).toBe(true);
    });

    it('a class and an enumeration of one name are refused on both (mutant: no duplicate-rule check)', () => {
        const mm = {
            classes: [cls('Color'), cls('Pen', { attributes: [{ name: 'name', type: 'EString', many: false }, { name: 'ink', type: 'Color', many: false }] })],
            enumerations: [{ name: 'Color', literals: ['red', 'blue'] }],
        } as any;
        const issues = refused(mm);
        expect(issues.map(i => i.where).sort()).toEqual(['class Color', 'enumeration Color']);
    });

    it('an enumeration literal holding a quote is refused on the enumeration (mutant: no literal check, a broken quoted literal printed)', () => {
        const mm = {
            classes: [cls('Pen', { attributes: [{ name: 'name', type: 'EString', many: false }, { name: 'tip', type: 'Tip', many: false }] })],
            enumerations: [{ name: 'Tip', literals: ['fine', 'say"hi'] }],
        } as any;
        expect(refused(mm)).toEqual([{ where: 'enumeration Tip', message: expect.stringContaining('holds a quote') }]);
    });

    it('a grammar with none of these prints its text and no refusal (mutant: every grammar refused)', () => {
        const n = textualNotation({ classes: [cls('Item')], enumerations: [{ name: 'Tip', literals: ['fine'] }] } as any, { record: null, issues: [] } as any, NO_IDS);
        expect(concreteGrammarEbnfSpans(n.grammar).refused).toBeUndefined();
        expect(concreteGrammarEbnf(n.grammar)).toContain('Item');
    });
});
