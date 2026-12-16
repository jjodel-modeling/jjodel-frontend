/**
 * P-2026-12-13-1650: a class with `layout: 'call'` and a name keyword keeps its name. The name part goes in the head,
 * `"A" ["called" name=NAME] "(" ... ")"`, as the head name of a call without a name keyword does (option A, Alfonso,
 * chat C-2026-12-13-0108, 2026-12-13 19:16). Before the fix the call branch of `objectBody` returned before the name
 * part was added: the EBNF printed `"A" "(" ")"`, the inverse lost the name keyword and the model text lost the name.
 */

import { describe, expect, it } from 'vitest';
import type { SyntaxAnnotations } from '../annotations';
import { resolveAnnotations, withStyleOptions } from '../annotations';
import { deriveBaseGrammar } from '../baseGrammar';
import { deriveConcreteGrammar } from '../concreteGrammar';
import { forwardEbnf, inverseEbnf, namedIds, spaces } from '../ebnfInverse';
import type { TextMetamodel } from '../metamodel';
import { parseText } from '../parser';
import { printTextModel } from '../printer';
import { styleOf } from '../style';

const grammarOf = (mm: TextMetamodel, record: SyntaxAnnotations) => {
    const resolved = resolveAnnotations(record, namedIds(mm), mm);
    return deriveConcreteGrammar(deriveBaseGrammar(mm), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
};

const NAME_ONLY: TextMetamodel = { classes: [{ name: 'A', attributes: [{ name: 'name', type: 'EString' }] }], enumerations: [] };
const WITH_X: TextMetamodel = { classes: [{ name: 'A', attributes: [{ name: 'name', type: 'EString' }, { name: 'x', type: 'EInt', lower: 1 }] }], enumerations: [] };
const CALLED: SyntaxAnnotations = { v: 1, classes: { A: { layout: 'call', name: { keyword: 'called' } } } };

describe('call layout with a name keyword (P-2026-12-13-1650)', () => {
    it('prints the name part in the head, the name the only feature', () => {
        expect(spaces(forwardEbnf(NAME_ONLY, CALLED))).toBe('Model ::= {A} ; A ::= "A" ["called" name=NAME] "(" ")" ;');
    });

    it('prints the name part in the head, before the arguments', () => {
        expect(spaces(forwardEbnf(WITH_X, CALLED))).toBe('Model ::= {A} ; A ::= "A" ["called" name=NAME] "(" x=INT ")" ;');
    });

    it('the inverse reads the name keyword back and A1 holds', () => {
        for (const mm of [NAME_ONLY, WITH_X]) {
            const g = forwardEbnf(mm, CALLED);
            const inv = inverseEbnf(g);
            expect(inv.record.classes?.A).toEqual({ layout: 'call', name: { keyword: 'called' } });
            expect(spaces(forwardEbnf(inv.metamodel, inv.record))).toBe(spaces(g));
        }
    });

    it('the model text keeps the name and reads it back', () => {
        const g = grammarOf(WITH_X, CALLED);
        const printed = printTextModel(g, [{ id: 'a', cls: 'A', slots: { name: 'foo', x: 3 } }]).text;
        expect(spaces(printed)).toBe('A called foo(3)');
        const read = parseText(printed, g);
        expect(read.errors).toEqual([]);
        expect(read.objects.map(o => o.slots)).toEqual([{ name: 'foo', x: 3 }]);
    });

    it('the model text without a name prints no name part', () => {
        const g = grammarOf(WITH_X, CALLED);
        expect(spaces(printTextModel(g, [{ id: 'a', cls: 'A', slots: { x: 3 } }]).text)).toBe('A(3)');
    });

    it('a call without a name keyword keeps its head name', () => {
        expect(spaces(forwardEbnf(NAME_ONLY, { v: 1, classes: { A: { layout: 'call' } } }))).toBe('Model ::= {A} ; A ::= "A" [name=NAME] "(" ")" ;');
    });
});
