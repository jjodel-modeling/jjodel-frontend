/**
 * «New EBNF» without a dialog (P-2026-12-09-0655, R-TXT-108, amends R-TXT-102): the dashboard command creates a language
 * with primary `ebnf` and an empty text and opens its EBNF tab; the sources live in the tab, where a template or a file
 * puts its text in the editor as a draft, not applied; «Import from EBNF» still applies the text it is given. The app's
 * modules are fakes; the import, the record and the text writers are real. The tab's DOM is not in the bench (node
 * environment, no DOM library): its insert path is tested through the exported helpers it calls. Mutations each test
 * kills are in its name; the bench is in the commit body.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ dock: {} as any, open: vi.fn(async () => true), closeTab: vi.fn() }));
const state = vi.hoisted(() => ({ idlookup: {} as Record<string, any>, project: { metamodels: [] as { id: string }[] } }));
const created = vi.hoisted(() => [] as string[]);
const runs = vi.hoisted(() => [] as string[]);

vi.mock('../../../components/abstract/DockManager', () => ({ default: fake }));
vi.mock('../../../joiner', () => ({
    DUser: {}, U: {},
    L: { fromPointer: () => ({ project: state.project }) },
    LPointerTargetable: {
        fromPointer: (id: string) => ({
            set state(patch: Record<string, unknown>) {
                const o = state.idlookup[id];
                const next = { ...(o._state ?? {}) };
                for (const k of Object.keys(patch)) { if (patch[k] === undefined) delete next[k]; else next[k] = patch[k]; }
                o._state = next;
            },
        }),
    },
    store: { getState: () => state },
}));
vi.mock('../../../redux/action/action', () => ({ COMMIT: () => undefined }));
vi.mock('../../../redux/reducer/reducer', () => ({ beginUndoGroup: () => undefined, endUndoGroup: () => undefined }));
vi.mock('../../../jjscript/executor/planWorld', () => ({ buildPlanWorld: () => ({}) }));
vi.mock('../../../components/editor-v2/preview/PreviewBar', () => ({
    applyAsOneStep: async ({ script }: { script: string }) => { runs.push(script); return { applied: script.split('\n').length, failed: 0 }; },
}));
vi.mock('../../../pages/components/Navbar', () => ({
    createM1: () => null,
    // The next-free-name rule is createM2's (`U.increaseEndingNumber`): the fake records the name it is given.
    createM2: (_project: unknown, name: string) => {
        const id = `mm_${created.length + 1}`;
        created.push(name);
        state.idlookup[id] = { id, className: 'DModel', name, _state: {} };
        state.project.metamodels = [...state.project.metamodels, { id }];
    },
}));
vi.mock('../../../components/Toast/toastDispatch', () => ({ toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() } }));
vi.mock('../ui/TextualTab', () => ({ default: () => null, NewTextualTab: () => null, metamodelEbnf: () => '' }));
vi.mock('@monaco-editor/react', () => ({ default: () => null }));

import { ebnfTabId, importEbnf, newEbnfLanguage } from '../ui/openTextualTab';
import { ebnfEmptyState, insertDraft, loadEbnfFile } from '../ui/EbnfTab';
import { EBNF_TEMPLATES } from '../ui/ebnfTemplates';
import { TEXTUAL_EBNF_KEY } from '../ebnfDelta';
import { TEXTUAL_EBNF_DRAFT_KEY } from '../ebnfDrafts';
import { readSyntax } from '../syntaxRecord';

const TINY = 'Program ::= "program" name=ID ;';

// The import announces its run on `window` (JjScriptEvents); node has none. No `document`: no dialog can open.
vi.stubGlobal('window', { dispatchEvent: () => true });

beforeEach(() => {
    state.idlookup = {};
    state.project = { metamodels: [] };
    created.length = 0;
    runs.length = 0;
    fake.open.mockClear();
    fake.dock = {};
});

describe('newEbnfLanguage, «New EBNF» of the dashboard', () => {
    it('creates language_N with primary ebnf and an empty applied text, opens its tab, returns its id (mutants: the text not stored; the primary dropped; the tab not opened)', async () => {
        const id = await newEbnfLanguage();
        expect(id).toBe('mm_1');
        expect(created).toEqual(['language_1']);
        expect(state.idlookup.mm_1._state[TEXTUAL_EBNF_KEY]).toBe('');
        expect(state.idlookup.mm_1._state[TEXTUAL_EBNF_DRAFT_KEY]).toBeUndefined();
        expect(readSyntax(state.idlookup as any, 'mm_1').record?.primary).toBe('ebnf');
        expect(runs).toEqual([]);
        expect(fake.open).toHaveBeenCalledTimes(1);
        expect((fake.open.mock.calls[0] as unknown[])[1]).toMatchObject({ id: ebnfTabId('mm_1') });
    });

    it('opens no dialog: it runs where there is no document (mutant: it opens the old dialog)', async () => {
        expect(typeof (globalThis as any).document).toBe('undefined');
        await expect(newEbnfLanguage()).resolves.toBe('mm_1');
    });

    it('a second click while the first is creating creates nothing (mutant: the in-flight guard dropped)', async () => {
        const first = newEbnfLanguage();
        const second = await newEbnfLanguage();
        expect(second).toBeNull();
        expect(await first).toBe('mm_1');
        expect(created).toEqual(['language_1']);
        expect(await newEbnfLanguage()).toBe('mm_2');
    });

    it('null, and no tab, when the project is missing', async () => {
        (state as any).project = undefined;
        expect(await newEbnfLanguage()).toBeNull();
        expect(fake.open).not.toHaveBeenCalled();
    });
});

describe('«Import from EBNF» still applies', () => {
    it('a file text is run and stored as the applied text, no draft (mutant: the import stores a draft)', async () => {
        state.idlookup.mm = { id: 'mm', className: 'DModel', name: 'Tiny', _state: {} };
        const r = await importEbnf('mm', TINY);
        expect(r.ran).toBe(true);
        expect(runs.length).toBe(1);
        expect(runs[0]).toMatch(/Program/);
        expect(state.idlookup.mm._state[TEXTUAL_EBNF_KEY]).toBe(TINY);
        expect(state.idlookup.mm._state[TEXTUAL_EBNF_DRAFT_KEY]).toBeUndefined();
    });
});

/** A fake Monaco editor: the edits it receives and the text they leave. */
function fakeEditor(initial = '') {
    const ed = {
        value: initial,
        edits: [] as { range: unknown; text: string }[],
        focused: 0,
        getModel: () => ({ getFullModelRange: () => 'FULL', getValue: () => ed.value }),
        executeEdits: (_source: string, edits: { range: unknown; text: string }[]) => { ed.edits.push(...edits); ed.value = edits[0].text; return true; },
        pushUndoStop: () => true,
        focus: () => { ed.focused++; },
    };
    return ed;
}

describe('the sources in the tab', () => {
    it('the empty-state line shows on an empty text only (mutant: shown on a whitespace text)', () => {
        expect(ebnfEmptyState('')).toBe(true);
        expect(ebnfEmptyState('\n')).toBe(false);
        expect(ebnfEmptyState(TINY)).toBe(false);
    });

    it('a template is put in the editor and in the tab text, as an undoable edit: a draft, nothing applied (mutants: the tab text not set; setValue instead of an edit)', () => {
        const ed = fakeEditor();
        const texts: string[] = [];
        const tiny2 = EBNF_TEMPLATES.find(t => t.id === 'tiny2')!;
        insertDraft(ed as any, tiny2.text, t => texts.push(t));
        expect(ed.edits).toEqual([{ range: 'FULL', text: tiny2.text }]);
        expect(texts).toEqual([tiny2.text]);
        expect(ed.focused).toBe(1);
        expect(runs).toEqual([]);
        expect(tiny2.text.length).toBeGreaterThan(0);
    });

    it('a file is read and put in the editor the same way (mutant: the file text dropped)', async () => {
        const ed = fakeEditor();
        const texts: string[] = [];
        await loadEbnfFile({ text: async () => TINY } as any, ed as any, t => texts.push(t));
        expect(ed.value).toBe(TINY);
        expect(texts).toEqual([TINY]);
        expect(runs).toEqual([]);
    });

    it('no file, no edit', async () => {
        const ed = fakeEditor('x');
        await loadEbnfFile(undefined, ed as any, () => { throw new Error('no'); });
        expect(ed.edits).toEqual([]);
    });
});
