/**
 * Language navigator routing (P-2026-12-10-1730, slice S3, R-LN-1, R-LN-2, R-LN-4): the route of a
 * `jjodel:language-navigate` detail and the rows of the chip's popover, executed on plain D-layer lookups.
 * The opener side (`codegen/textual/ui/openTextualTab.tsx`) does not import in the bench (it imports DockManager):
 * a stated gap, not covered by a source-text test.
 */
import { describe, it, expect } from 'vitest';
import { languageChipRows, languageRoute } from '../languageNavigate';
import { languageOfTab } from '../languageOfTab';
import type { LanguageInput } from '../languageOfTab';
import { encodeSyntax } from '../../../../codegen/textual/syntaxRecord';
import { TEXTUAL_EBNF_KEY } from '../../../../codegen/textual/ebnfDelta';
import type { SyntaxAnnotations } from '../../../../codegen/textual/annotations';

const MM = 'Pointer1_USER_1';
const MM2 = 'Pointer2_USER_2';
const M = 'Pointer3_USER_3';
const syntax = (r: Omit<SyntaxAnnotations, 'v'>) => encodeSyntax({ v: 1, ...r });
const mm = (state: Record<string, unknown> = {}, name = 'L') => ({ className: 'DModel', isMetamodel: true, name, _state: state });
const model = (of: string) => ({ className: 'DModel', isMetamodel: false, instanceof: of, _state: {} });
const input = (lookup: Record<string, any>, transformations?: LanguageInput['transformations']): LanguageInput => ({ lookup, transformations });

const plain = input({ [MM]: mm(), [M]: model(MM) });
const ebnfPrimary = input({ [MM]: mm({ textSyntax: syntax({ primary: 'ebnf' }), [TEXTUAL_EBNF_KEY]: 'a ::= "x";' }) });
const desugared = input(
    { [MM]: mm({ textSyntax: syntax({ language: 'Fam', desugaring: 't1' }) }, 'Families'), [MM2]: mm({}, 'FamilyCore') },
    [{ id: 't1', targetMetamodelId: MM2 }],
);

describe('languageRoute', () => {
    it('routes each entry to where it opens, in the active group by default', () => {
        expect(languageRoute({ metamodelId: MM, entry: 'metamodel' }, plain)).toEqual({ kind: 'metamodel', metamodelId: MM, beside: false });
        expect(languageRoute({ metamodelId: MM, entry: 'ebnf' }, plain)).toEqual({ kind: 'ebnf', metamodelId: MM, beside: false });
        expect(languageRoute({ metamodelId: MM, entry: 'syntax' }, plain)).toEqual({ kind: 'language-text', metamodelId: MM, mode: 'syntax', beside: false });
        expect(languageRoute({ metamodelId: MM, entry: 'semantics' }, plain)).toEqual({ kind: 'language-text', metamodelId: MM, mode: 'semantics', beside: false });
    });

    it('opens beside only when the detail says beside: true', () => {
        for (const entry of ['metamodel', 'ebnf', 'syntax', 'semantics'] as const) {
            const r = languageRoute({ metamodelId: MM, entry, beside: true }, plain);
            expect(r.kind === 'none' ? null : r.beside, entry).toBe(true);
            const truthy = languageRoute({ metamodelId: MM, entry, beside: 'yes' }, plain);
            expect(truthy.kind === 'none' ? null : truthy.beside, entry).toBe(false);
        }
    });

    it('has no Syntax route when the EBNF is primary', () => {
        expect(languageRoute({ metamodelId: MM, entry: 'syntax' }, ebnfPrimary)).toEqual({ kind: 'none', reason: 'entry not in the language' });
        expect(languageRoute({ metamodelId: MM, entry: 'ebnf' }, ebnfPrimary).kind).toBe('ebnf');
    });

    it('opens Semantics on the MM2 of the desugaring (R-LN-4), Syntax on the language', () => {
        expect(languageRoute({ metamodelId: MM, entry: 'semantics' }, desugared)).toEqual({ kind: 'language-text', metamodelId: MM2, mode: 'semantics', beside: false });
        expect(languageRoute({ metamodelId: MM, entry: 'syntax' }, desugared)).toEqual({ kind: 'language-text', metamodelId: MM, mode: 'syntax', beside: false });
    });

    it('routes each creation action where its entry opens, the same as without it', () => {
        const cases = [['ebnf', 'derive-ebnf'], ['syntax', 'new-syntax'], ['semantics', 'new-jjsem']] as const;
        for (const [entry, create] of cases) {
            expect(languageRoute({ metamodelId: MM, entry, create }, plain), create).toEqual(languageRoute({ metamodelId: MM, entry }, plain));
        }
    });

    it('returns none on a malformed detail, an unknown entry, a model id or an unknown id', () => {
        for (const d of [undefined, null, 'x', 42, {}, { entry: 'ebnf' }, { metamodelId: '', entry: 'ebnf' }, { metamodelId: 7, entry: 'ebnf' }]) {
            expect(languageRoute(d, plain).kind, JSON.stringify(d)).toBe('none');
        }
        expect(languageRoute({ metamodelId: MM, entry: 'jjsem' }, plain)).toEqual({ kind: 'none', reason: 'unknown entry' });
        expect(languageRoute({ metamodelId: M, entry: 'ebnf' }, plain)).toEqual({ kind: 'none', reason: 'not a metamodel' });
        expect(languageRoute({ metamodelId: 'Pointer9_X', entry: 'ebnf' }, plain)).toEqual({ kind: 'none', reason: 'not a metamodel' });
    });

    it('does not write the lookup', () => {
        const lookup = { [MM]: mm() };
        const before = JSON.stringify(lookup);
        languageRoute({ metamodelId: MM, entry: 'ebnf', create: 'derive-ebnf' }, input(lookup));
        expect(JSON.stringify(lookup)).toBe(before);
    });
});

describe('languageChipRows', () => {
    const nameOf = (id: string) => (id === MM2 ? 'FamilyCore' : 'Families');

    it('lists the entries in navigator order with primary, derived or the creation label', () => {
        const rows = languageChipRows(languageOfTab(`${M}~tab1`, plain)!, null, nameOf);
        expect(rows.map(r => [r.label, r.state, r.current])).toEqual([
            ['Metamodel', 'primary', false], ['EBNF', 'Derive EBNF', false], ['Syntax', 'New syntax', false], ['Semantics', 'New JjSem', false],
        ]);
    });

    it('drops Syntax and marks the EBNF primary when the EBNF is primary, checking the current entry', () => {
        const rows = languageChipRows(languageOfTab(`txt_ebnf_${MM}`, ebnfPrimary)!, 'ebnf', nameOf);
        expect(rows.map(r => [r.label, r.state, r.current])).toEqual([
            ['Metamodel', 'derived', false], ['EBNF', 'primary', true], ['Semantics', 'New JjSem', false],
        ]);
    });

    it('says primary, not «Derive EBNF», for a primary EBNF still empty (a language just made by New EBNF)', () => {
        const fresh = input({ [MM]: mm({ textSyntax: syntax({ primary: 'ebnf' }) }) });
        const rows = languageChipRows(languageOfTab(`txt_ebnf_${MM}`, fresh)!, 'ebnf', nameOf);
        expect(rows.map(r => [r.label, r.state])).toEqual([['Metamodel', 'derived'], ['EBNF', 'primary'], ['Semantics', 'New JjSem']]);
    });

    it('says «on <MM2>» only for an entry defined on another metamodel', () => {
        const rows = languageChipRows(languageOfTab(MM, desugared)!, 'metamodel', nameOf);
        expect(rows.map(r => r.on)).toEqual([undefined, undefined, undefined, 'on FamilyCore']);
        expect(rows.find(r => r.label === 'Syntax')!.state).toBe('derived');
        expect(rows[0].current).toBe(true);
    });

    it('reads the metamodel-level text tab txt_<mm> as the language of that metamodel (R-LN-2, Q1)', () => {
        const lang = languageOfTab(`txt_${MM}`, plain)!;
        expect(lang).toMatchObject({ metamodelId: MM, modelId: null });
        expect(languageChipRows(lang, 'semantics', nameOf).filter(r => r.current).map(r => r.label)).toEqual(['Semantics']);
    });
});
