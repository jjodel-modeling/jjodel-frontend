/**
 * Language navigator core (P-2026-12-10-1500, R-LN-1, R-LN-4, R-LN-6): the language of a tab and its entries,
 * executed on plain D-layer lookups. The copied keys are pinned against their owners where those import in the bench;
 * the `txt_` tab-id spellings are not (openTextualTab.tsx imports DockManager), a gap stated in the log.
 */
import { describe, it, expect } from 'vitest';
import { languageEntries, languageOfTab, languageTabTarget, syntaxPrimaryOf } from '../languageOfTab';
import type { LanguageEntry, LanguageInput } from '../languageOfTab';
import { decodeSyntax, encodeSyntax } from '../../../../codegen/textual/syntaxRecord';
import { TEXTUAL_EBNF_KEY } from '../../../../codegen/textual/ebnfDelta';
import { TEXTUAL_EBNF_DRAFT_KEY } from '../../../../codegen/textual/ebnfDrafts';
import { PROFILE_KEY, SIM_ENABLED_KEY } from '../../../editor-v2/sim/simRoleStatus';
import type { SyntaxAnnotations } from '../../../../codegen/textual/annotations';

const MM = 'Pointer1_USER_1';
const MM2 = 'Pointer2_USER_2';
const M = 'Pointer3_USER_3';
const syntax = (r: Omit<SyntaxAnnotations, 'v'>) => encodeSyntax({ v: 1, ...r });
const mm = (state: Record<string, unknown> = {}) => ({ className: 'DModel', isMetamodel: true, _state: state });
const model = (of: string) => ({ className: 'DModel', isMetamodel: false, instanceof: of, _state: {} });
const input = (lookup: Record<string, any>, transformations?: LanguageInput['transformations']): LanguageInput => ({ lookup, transformations });
const entry = (es: readonly LanguageEntry[], kind: LanguageEntry['kind']) => es.find(e => e.kind === kind);

describe('copied keys agree with their owners', () => {
    it('reads the EBNF and simulation keys under the names their owners write', () => {
        const es = languageEntries(MM, input({ [MM]: mm({ [TEXTUAL_EBNF_KEY]: 'a ::= b;', [SIM_ENABLED_KEY]: true }) }));
        expect(entry(es, 'ebnf')!.present).toBe(true);
        expect(entry(es, 'semantics')!.parts).toEqual({ jjsem: false, roles: true });
        const draft = languageEntries(MM, input({ [MM]: mm({ [TEXTUAL_EBNF_DRAFT_KEY]: 'x ::= y;', [PROFILE_KEY]: 'opsem' }) }));
        expect(entry(draft, 'ebnf')!.present).toBe(true);
        expect(entry(draft, 'semantics')!.parts).toEqual({ jjsem: false, roles: true });
    });
});

describe('syntaxPrimaryOf, the one decoder of primary (R-LN-6)', () => {
    const strings: unknown[] = [
        undefined, null, '', 'not json', '[]', '{"primary":"ebnf"}', '{"v":2,"primary":"ebnf"}', '{"v":1}',
        syntax({}), syntax({ primary: 'ebnf' }), syntax({ primary: 'metamodel' }), syntax({ language: 'L', primary: 'ebnf' }),
        syntax({ language: '"primary":"ebnf"' }), syntax({ desugaring: 't1', primary: 'ebnf' }), 42,
    ];

    it('agrees with decodeSyntax on every input, the reading of TextualTab.tsx and openTextualTab.tsx', () => {
        for (const s of strings) {
            const viaDecode = typeof s === 'string' || s === undefined || s === null ? (decodeSyntax(s).record?.primary ?? 'metamodel') : 'metamodel';
            expect(syntaxPrimaryOf(s), String(s)).toBe(viaDecode);
        }
    });

    it('agrees with the left bar regex it replaces on every string encodeSyntax writes', () => {
        for (const s of strings.filter((x): x is string => typeof x === 'string' && decodeSyntax(x).record !== null)) {
            const regex = /"primary":"ebnf"/.test(s) ? 'ebnf' : 'metamodel';
            expect(syntaxPrimaryOf(s), s).toBe(regex);
        }
    });

    it('reads ebnf from a primary-ebnf record and metamodel otherwise', () => {
        expect(syntaxPrimaryOf(syntax({ primary: 'ebnf' }))).toBe('ebnf');
        expect(syntaxPrimaryOf('{"v":2,"primary":"ebnf"}')).toBe('metamodel');
        expect(syntaxPrimaryOf(syntax({}))).toBe('metamodel');
    });
});

describe('desugaring survives the record codec (R-LN-4)', () => {
    it('is written by encodeSyntax and read back by decodeSyntax', () => {
        const s = syntax({ primary: 'metamodel', desugaring: 't1' });
        expect(JSON.parse(s).desugaring).toBe('t1');
        expect(decodeSyntax(s).record?.desugaring).toBe('t1');
    });
});

describe('languageEntries (R-LN-1)', () => {
    it('EBNF primary: Metamodel derived, EBNF primary, no Syntax entry', () => {
        const es = languageEntries(MM, input({ [MM]: mm({ textSyntax: syntax({ primary: 'ebnf', classes: {} }), textEbnf: 'a ::= b;' }) }));
        expect(es.map(e => e.kind)).toEqual(['metamodel', 'ebnf', 'semantics']);
        expect(entry(es, 'metamodel')!.role).toBe('derived');
        expect(entry(es, 'ebnf')).toEqual({ kind: 'ebnf', present: true, role: 'primary', definedOn: MM });
    });

    it('metamodel primary: four entries, the metamodel the only primary one', () => {
        const es = languageEntries(MM, input({ [MM]: mm({ textSyntax: syntax({ language: 'L' }), textEbnf: 'a ::= b;', textSemantics: 'rule x' }) }));
        expect(es.map(e => e.kind)).toEqual(['metamodel', 'ebnf', 'syntax', 'semantics']);
        expect(es.map(e => e.role)).toEqual(['primary', 'derived', 'derived', 'derived']);
        expect(es.every(e => e.present && e.create === undefined && e.definedOn === MM)).toBe(true);
    });

    it('missing EBNF, Syntax and JjSem show their creation actions', () => {
        const es = languageEntries(MM, input({ [MM]: mm({ textSyntax: '{"v":1}', textEbnf: '   ', textSemantics: '' }) }));
        expect(entry(es, 'metamodel')).toEqual({ kind: 'metamodel', present: true, role: 'primary', definedOn: MM });
        expect(entry(es, 'ebnf')).toMatchObject({ present: false, create: 'derive-ebnf' });
        expect(entry(es, 'syntax')).toMatchObject({ present: false, create: 'new-syntax' });
        expect(entry(es, 'semantics')).toEqual({ kind: 'semantics', present: false, role: 'derived', definedOn: MM, create: 'new-jjsem', parts: { jjsem: false, roles: false } });
    });

    it('Semantics is present on the JjSem text alone, on the roles alone, and says which', () => {
        const jj = entry(languageEntries(MM, input({ [MM]: mm({ textSemantics: 'rule x' }) })), 'semantics')!;
        expect(jj).toMatchObject({ present: true, parts: { jjsem: true, roles: false } });
        expect(jj.create).toBeUndefined();
        const on = entry(languageEntries(MM, input({ [MM]: mm({ simEnabled: true }) })), 'semantics')!;
        expect(on).toMatchObject({ present: true, parts: { jjsem: false, roles: true } });
        const off = entry(languageEntries(MM, input({ [MM]: mm({ simEnabled: false, simProfile: '' }) })), 'semantics')!;
        expect(off).toMatchObject({ present: false, create: 'new-jjsem', parts: { jjsem: false, roles: false } });
    });

    it('Semantics on an MM2: the target of the desugaring transformation, presence read there', () => {
        const lookup = { [MM]: mm({ textSyntax: syntax({ desugaring: 't1' }), textSemantics: 'on MM1' }), [MM2]: mm({ textSemantics: 'rule on MM2' }) };
        const ts = [{ id: 't0', targetMetamodelId: MM }, { id: 't1', targetMetamodelId: MM2 }];
        expect(entry(languageEntries(MM, input(lookup, ts)), 'semantics')).toMatchObject({ present: true, definedOn: MM2, parts: { jjsem: true, roles: false } });
        const empty = { ...lookup, [MM2]: mm({}) };
        expect(entry(languageEntries(MM, input(empty, ts)), 'semantics')).toMatchObject({ present: false, definedOn: MM2, create: 'new-jjsem' });
        // Every other entry stays on the language.
        expect(languageEntries(MM, input(lookup, ts)).filter(e => e.kind !== 'semantics').every(e => e.definedOn === MM)).toBe(true);
    });

    it('a desugaring that does not resolve falls back to the language metamodel', () => {
        const lookup = { [MM]: mm({ textSyntax: syntax({ desugaring: 'gone' }), textSemantics: 'rule' }) };
        expect(entry(languageEntries(MM, input(lookup, [{ id: 't1', targetMetamodelId: MM2 }])), 'semantics')!.definedOn).toBe(MM);
        expect(entry(languageEntries(MM, input(lookup, [{ id: 'gone' }])), 'semantics')!.definedOn).toBe(MM);
        expect(entry(languageEntries(MM, input(lookup)), 'semantics')!.definedOn).toBe(MM);
    });
});

describe('languageOfTab: the tab to its language', () => {
    const lookup = { [MM]: mm({ textSyntax: syntax({ primary: 'ebnf' }), textEbnf: 'a ::= b;' }), [M]: model(MM) };

    it('an M1 canvas tab and its further tabs resolve through instanceof', () => {
        for (const id of [M, `${M}~tab2`]) {
            const l = languageOfTab(id, input(lookup))!;
            expect(l.metamodelId).toBe(MM);
            expect(l.modelId).toBe(M);
            expect(l.primary).toBe('ebnf');
            expect(l.entries.map(e => e.kind)).toEqual(['metamodel', 'ebnf', 'semantics']);
        }
    });

    it('an M1 Text tab resolves through instanceof', () => {
        expect(languageTabTarget(`txt_${M}`, lookup)).toEqual({ metamodelId: MM, modelId: M });
    });

    it('metamodel, EBNF and new-model Text tabs name the metamodel', () => {
        for (const id of [MM, `${MM}~tab2`, `txt_ebnf_${MM}`, `txt_new_${MM}`]) expect(languageTabTarget(id, lookup), id).toEqual({ metamodelId: MM, modelId: null });
    });

    it('any other tab, or an unknown id, has no language', () => {
        for (const id of ['doc_x', `jjtl_${M}`, 'Pointer9_USER_9', `txt_ebnf_${M}`, `txt_Pointer9_USER_9`]) expect(languageOfTab(id, input(lookup)), id).toBeNull();
        expect(languageOfTab(M, input({ [M]: model('Pointer9_USER_9') }))).toBeNull();
    });
});
