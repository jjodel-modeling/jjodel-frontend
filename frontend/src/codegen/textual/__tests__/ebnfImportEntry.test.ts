/**
 * ebnfImportEntry — the enabling rule of «Import from EBNF» at its entries outside the new model tab (P-2026-12-04-1640):
 * setting.ts `ebnfImportEntryBlocker`, read eagerly by the Megamodel tree's row menu and by Tools. It must refuse what
 * openTextualTab.tsx `importEbnf` refuses (syntaxRecord.ts `elementIdsOf` finds a class or an enumeration) and accept
 * what it accepts, with the messages of TextualTab.tsx `ebnfImportBlocker`. Each case is run against `elementIdsOf` on
 * the same lookup. Mutations each test kills are in its name; the bench is in the commit body.
 */

import { describe, expect, it } from 'vitest';
import { ebnfImportEntryBlocker } from '../../setting';
import { elementIdsOf } from '../syntaxRecord';

const NOT_EMPTY = 'Import from EBNF builds a metamodel: this one already has classes or enumerations.';
const UNREADABLE = 'The metamodel cannot be read.';

const mm = (packages: string[]) => ({ id: 'mm', className: 'DModel', isMetamodel: true, packages });
const pkg = (id: string, more: Record<string, unknown> = {}) => ({ id, className: 'DPackage', classes: [], enumerators: [], subpackages: [], ...more });

/** True when `importEbnf` would refuse the metamodel `mm` of `lookup` as not empty. */
const importRefuses = (lookup: Record<string, any>): boolean => {
    const ids = elementIdsOf(lookup as any, 'mm');
    return Object.keys(ids.classes).length > 0 || Object.keys(ids.enums).length > 0;
};

describe('ebnfImportEntryBlocker', () => {
    it('accepts an empty metamodel, a package with no classifier (kills: always blocked)', () => {
        const lookup = { mm: mm(['p']), p: pkg('p') };
        expect(ebnfImportEntryBlocker(lookup, 'mm')).toBeNull();
        expect(importRefuses(lookup)).toBe(false);
    });

    it('accepts a metamodel with no package at all (kills: packages required)', () => {
        const lookup = { mm: mm([]) };
        expect(ebnfImportEntryBlocker(lookup, 'mm')).toBeNull();
        expect(importRefuses(lookup)).toBe(false);
    });

    it('blocks a class in a root package (kills: classes not read)', () => {
        const lookup = { mm: mm(['p']), p: pkg('p', { classes: ['c'] }), c: { id: 'c', className: 'DClass', name: 'A' } };
        expect(ebnfImportEntryBlocker(lookup, 'mm')).toBe(NOT_EMPTY);
        expect(importRefuses(lookup)).toBe(true);
    });

    it('blocks an enumeration listed as enumerator (kills: enumerators not read)', () => {
        const lookup = { mm: mm(['p']), p: pkg('p', { enumerators: ['e'] }), e: { id: 'e', className: 'DEnumerator', name: 'E' } };
        expect(ebnfImportEntryBlocker(lookup, 'mm')).toBe(NOT_EMPTY);
        expect(importRefuses(lookup)).toBe(true);
    });

    it('blocks a classifier in a state saved as classifiers (kills: legacy classifiers not read)', () => {
        const lookup = { mm: mm(['p']), p: { id: 'p', className: 'DPackage', classifiers: ['c'] }, c: { id: 'c', className: 'DClass', name: 'A' } };
        expect(ebnfImportEntryBlocker(lookup, 'mm')).toBe(NOT_EMPTY);
        expect(importRefuses(lookup)).toBe(true);
    });

    it('blocks a class in a subpackage (kills: subpackages not walked)', () => {
        const lookup = {
            mm: mm(['p']), p: pkg('p', { subpackages: ['q'] }), q: pkg('q', { classes: ['c'] }),
            c: { id: 'c', className: 'DClass', name: 'A' },
        };
        expect(ebnfImportEntryBlocker(lookup, 'mm')).toBe(NOT_EMPTY);
        expect(importRefuses(lookup)).toBe(true);
    });

    it('ends on a package cycle and ignores dangling pointers (kills: no seen set)', () => {
        const lookup = { mm: mm(['p', 'gone']), p: pkg('p', { subpackages: ['q'], classes: ['missing'] }), q: pkg('q', { subpackages: ['p'] }) };
        expect(ebnfImportEntryBlocker(lookup, 'mm')).toBeNull();
        expect(importRefuses(lookup)).toBe(false);
    });

    it('refuses a missing element and a model that is not a metamodel (kills: isMetamodel not checked)', () => {
        expect(ebnfImportEntryBlocker({}, 'mm')).toBe(UNREADABLE);
        expect(ebnfImportEntryBlocker({ mm: { ...mm([]), isMetamodel: false } }, 'mm')).toBe(UNREADABLE);
        expect(ebnfImportEntryBlocker({ mm: { ...mm([]), className: 'DClass' } }, 'mm')).toBe(UNREADABLE);
    });
});
