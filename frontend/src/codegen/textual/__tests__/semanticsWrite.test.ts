/**
 * Lane L4 (P-2026-12-05-0343): the semantics text is stored on the metamodel beside the syntax record (OPS-10), written
 * by one `state` assignment holding its key alone (one `set_state`, one undo step), read back as written; and
 * `openSemantics`, the target of `jjodel:open-semantics`, asks the model's Text tab for the Semantics mode.
 * The app's modules are fakes, as in openTextualTab.test.ts. Mutations each test kills are in its name.
 */

import { beforeEach, describe, it, expect, vi } from 'vitest';

const fake = vi.hoisted(() => ({ dock: {} as any, open: vi.fn(async () => true), closeTab: vi.fn() }));
const state = vi.hoisted(() => ({ idlookup: {} as Record<string, any> }));
const writes = vi.hoisted(() => [] as { id: string; value: Record<string, unknown> }[]);
const toasts = vi.hoisted(() => [] as string[]);

vi.mock('../../../components/abstract/DockManager', () => ({ default: fake }));
vi.mock('../../../joiner', () => ({
    DUser: {}, L: {}, U: {},
    // The `state` setter merges the patch into `_state`, as the L-layer's does, so a read after the write sees it.
    LPointerTargetable: {
        fromPointer: (id: string) => ({
            set state(value: Record<string, unknown>) {
                writes.push({ id, value });
                state.idlookup[id] = { ...state.idlookup[id], _state: { ...state.idlookup[id]?._state, ...value } };
            },
        }),
    },
    store: { getState: () => state },
}));
vi.mock('../../../redux/action/action', () => ({ COMMIT: () => undefined }));
vi.mock('../../../redux/reducer/reducer', () => ({ beginUndoGroup: () => undefined, endUndoGroup: () => undefined }));
vi.mock('../../../jjscript/executor/planWorld', () => ({ buildPlanWorld: () => ({}) }));
vi.mock('../../../components/editor-v2/preview/PreviewBar', () => ({ applyAsOneStep: async () => ({ applied: 0, failed: 0 }) }));
vi.mock('../../../pages/components/Navbar', () => ({ createM1: () => null }));
vi.mock('../../../components/Toast/toastDispatch', () => ({ toast: { warning: (m: string) => { toasts.push(m); } } }));
vi.mock('../ui/TextualTab', () => ({ default: () => null, NewTextualTab: () => null }));

import { openSemantics, semanticsRequests, storedSemantics, TEXTUAL_SEMANTICS_KEY, textualTabId, writeTextualSemantics } from '../ui/openTextualTab';
import { TEXTUAL_SYNTAX_KEY } from '../syntaxRecord';

const SEMANTICS = 'control Stmt\nstart Program p = entry(p.body)\n';

beforeEach(() => {
    writes.length = 0;
    toasts.length = 0;
    fake.open.mockClear();
    fake.dock = { find: () => undefined, getLayout: () => ({ dockbox: { children: [] } }), updateTab: () => true, dockMove: () => undefined };
    state.idlookup = {
        mm: { id: 'mm', name: 'Tiny', _state: { [TEXTUAL_SYNTAX_KEY]: 'kept' } },
        m: { id: 'm', className: 'DModel', name: 'gcd', instanceof: 'mm' },
        lone: { id: 'lone', name: 'Lone', _state: {} },
    };
});

describe('writeTextualSemantics, the store of the Semantics mode', () => {
    it('round-trips the text in one state assignment holding its key alone (mutants: the whole state written; two writes; the syntax key reused)', () => {
        expect(storedSemantics(state.idlookup, 'mm')).toBe('');
        expect(writeTextualSemantics('mm', SEMANTICS)).toBe(true);
        expect(writes).toEqual([{ id: 'mm', value: { [TEXTUAL_SEMANTICS_KEY]: SEMANTICS } }]);
        expect(storedSemantics(state.idlookup, 'mm')).toBe(SEMANTICS);
        expect(state.idlookup.mm._state[TEXTUAL_SYNTAX_KEY]).toBe('kept');
        expect(TEXTUAL_SEMANTICS_KEY).not.toBe(TEXTUAL_SYNTAX_KEY);
    });

    it('the stored text writes nothing (mutant: the no-op check dropped)', () => {
        writeTextualSemantics('mm', SEMANTICS);
        writeTextualSemantics('mm', SEMANTICS);
        expect(writes).toHaveLength(1);
    });

    it('a metamodel not in the store is false, and nothing is written', () => {
        expect(writeTextualSemantics('gone', SEMANTICS)).toBe(false);
        expect(writes).toEqual([]);
    });

    it('a stored value that is no string reads as no text (mutant: the type check dropped)', () => {
        state.idlookup.mm._state[TEXTUAL_SEMANTICS_KEY] = 42;
        expect(storedSemantics(state.idlookup, 'mm')).toBe('');
    });
});

describe('openSemantics, the target of jjodel:open-semantics', () => {
    it('opens the model\'s Text tab, which takes the mode on mount (mutants: the request not kept; the tab not opened)', () => {
        expect(openSemantics('mm')).toBe(true);
        expect((fake.open.mock.calls[0] as unknown[])[1]).toMatchObject({ id: textualTabId('m') });
        const open = vi.fn();
        const unsubscribe = semanticsRequests.subscribe(textualTabId('m'), open);
        expect(open).toHaveBeenCalledTimes(1);
        unsubscribe();
    });

    it('an open tab switches at once, and a later mount takes no stale request (mutant: the request kept after it was served)', () => {
        const open = vi.fn();
        const unsubscribe = semanticsRequests.subscribe(textualTabId('m'), open);
        expect(open).not.toHaveBeenCalled();
        openSemantics('mm');
        expect(open).toHaveBeenCalledTimes(1);
        unsubscribe();
        const later = vi.fn();
        semanticsRequests.subscribe(textualTabId('m'), later)();
        expect(later).not.toHaveBeenCalled();
    });

    it('a language with no model opens nothing and says why (mutant: the empty case falls through)', () => {
        expect(openSemantics('lone')).toBe(false);
        expect(fake.open).not.toHaveBeenCalled();
        expect(toasts).toHaveLength(1);
    });
});
