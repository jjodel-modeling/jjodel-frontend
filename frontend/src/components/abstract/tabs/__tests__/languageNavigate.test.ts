/**
 * Language navigator routing (P-2026-12-10-1730, slice S3, R-LN-1, R-LN-2, R-LN-4): the route of a
 * `jjodel:language-navigate` detail and the rows of the chip's popover, executed on plain D-layer lookups.
 * The opener side (`codegen/textual/ui/openTextualTab.tsx`) does not import in the bench (it imports DockManager):
 * a stated gap, not covered by a source-text test.
 */
import { describe, it, expect } from 'vitest';
import { EXPORT_NEEDS_MODEL, EXPORT_NEEDS_SEMANTICS, languageChipRows, languageOutputRoute, languageOutputRows, languageRoute } from '../languageNavigate';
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

describe('languageOutputRows (S4, R-GEN-45, R-LN-7)', () => {
    const gens = [{ id: 'g1', name: 'Java' }, { id: 'g2', name: 'Docs' }];
    const rows = (o: Partial<Parameters<typeof languageOutputRows>[1]>) =>
        languageOutputRows(MM, { generators: [], opsem: false, jjsem: false, modelId: null, ...o }, 'tab1');

    it('one row per generator, the default one when the metamodel stores none, none when codegen is not shown', () => {
        expect(rows({ generators: gens }).map(r => [r.key, r.label, r.detail.generatorId])).toEqual([['generator:g1', 'Java', 'g1'], ['generator:g2', 'Docs', 'g2']]);
        expect(rows({ generators: [] }).map(r => [r.key, r.detail.generatorId])).toEqual([['generator:default', 'default']]);
        expect(rows({ generators: null })).toEqual([]);
    });

    it('carries the model and the tab of the chip in the detail, only when given', () => {
        expect(rows({ modelId: M })[0].detail).toEqual({ metamodelId: MM, modelId: M, fromTabId: 'tab1', output: 'generator', generatorId: 'default' });
        expect(languageOutputRows(MM, { generators: [], opsem: false, jjsem: false, modelId: null })[0].detail).toEqual({ metamodelId: MM, output: 'generator', generatorId: 'default' });
    });

    it('lists Export to nuXmv only on an opsem profile, disabled with the reason, never hidden', () => {
        expect(rows({ generators: null, modelId: M, jjsem: true }).map(r => r.key)).toEqual([]);
        const ok = rows({ generators: null, opsem: true, jjsem: true, modelId: M });
        expect(ok.map(r => [r.key, r.disabled])).toEqual([['export-smv', undefined]]);
        expect('disabled' in ok[0]).toBe(false);
        expect(rows({ generators: null, opsem: true, jjsem: true, modelId: null })[0].disabled).toBe(EXPORT_NEEDS_MODEL);
        expect(rows({ generators: null, opsem: true, jjsem: false, modelId: M })[0].disabled).toBe(EXPORT_NEEDS_SEMANTICS);
        expect(rows({ generators: null, opsem: true, jjsem: false, modelId: null })[0].disabled).toBe(EXPORT_NEEDS_MODEL);
    });

    it('puts the generators before the export', () => {
        expect(rows({ generators: gens, opsem: true, jjsem: true, modelId: M }).map(r => r.key)).toEqual(['generator:g1', 'generator:g2', 'export-smv']);
    });
});

describe('languageOutputRoute (S4)', () => {
    const OTHER = 'Pointer4_USER_4';
    const lookup = { [MM]: mm({}, 'Tiny'), [MM2]: mm({}, 'Other'), [M]: model(MM), [OTHER]: model(MM2) };

    it('a generator opens on its id, default without one, on the model only when it is an instance of the language', () => {
        expect(languageOutputRoute({ metamodelId: MM, output: 'generator', generatorId: 'g1', modelId: M }, lookup))
            .toEqual({ kind: 'generator', metamodelId: MM, metamodelName: 'Tiny', generatorId: 'g1', modelId: M });
        expect(languageOutputRoute({ metamodelId: MM, output: 'generator', generatorId: '' }, lookup))
            .toEqual({ kind: 'generator', metamodelId: MM, metamodelName: 'Tiny', generatorId: 'default' });
        expect(languageOutputRoute({ metamodelId: MM, output: 'generator', modelId: OTHER }, lookup))
            .toEqual({ kind: 'generator', metamodelId: MM, metamodelName: 'Tiny', generatorId: 'default' });
        expect(languageOutputRoute({ metamodelId: MM, output: 'generator', modelId: MM2 }, lookup))
            .toEqual({ kind: 'generator', metamodelId: MM, metamodelName: 'Tiny', generatorId: 'default' });
    });

    it('export-smv needs a model of the language', () => {
        expect(languageOutputRoute({ metamodelId: MM, output: 'export-smv', modelId: M }, lookup)).toEqual({ kind: 'export-smv', modelId: M });
        expect(languageOutputRoute({ metamodelId: MM, output: 'export-smv' }, lookup)).toEqual({ kind: 'none', reason: 'no model of the language' });
        expect(languageOutputRoute({ metamodelId: MM, output: 'export-smv', modelId: OTHER }, lookup)).toEqual({ kind: 'none', reason: 'no model of the language' });
    });

    it('returns none on a malformed detail, a model as metamodel, an unknown id or output', () => {
        for (const d of [undefined, null, 'x', 42, {}, { output: 'generator' }, { metamodelId: '', output: 'generator' }, { metamodelId: 7, output: 'generator' }]) {
            expect(languageOutputRoute(d, lookup).kind, JSON.stringify(d)).toBe('none');
        }
        expect(languageOutputRoute({ metamodelId: M, output: 'generator' }, lookup)).toEqual({ kind: 'none', reason: 'not a metamodel' });
        expect(languageOutputRoute({ metamodelId: 'Pointer9_X', output: 'generator' }, lookup)).toEqual({ kind: 'none', reason: 'not a metamodel' });
        expect(languageOutputRoute({ metamodelId: MM, output: 'code' }, lookup)).toEqual({ kind: 'none', reason: 'unknown output' });
    });
});
