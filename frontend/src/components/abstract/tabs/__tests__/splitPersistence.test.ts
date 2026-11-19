import { describe, it, expect } from 'vitest';
import { closePane, openPane, paneWeights, resizePanePair, singlePaneSplit, type TabSplit } from '../splitTabs';
import {
    fromPersisted, persistsTab, readModelSplit, splitStorageKey, toPersisted, writeModelSplit, type SplitCheck, type SplitStorage,
} from '../splitPersistence';

function memoryStorage(seed: Record<string, string> = {}): SplitStorage & { data: Record<string, string> } {
    const data = { ...seed };
    return {
        data,
        getItem: k => (k in data ? data[k] : null),
        setItem: (k, v) => { data[k] = v; },
        removeItem: k => { delete data[k]; },
    };
}

const check: SplitCheck = { modelExists: id => id === 'm', viewpointExists: id => id === 'vp1' || id === 'vp2' };
const three: TabSplit = openPane(openPane(singlePaneSplit('m'), 'm', 'vp1'), 'm', null, 'a');

describe('splitStorageKey', () => {
    it('is scoped by user and project, anon without a user, none without a project', () => {
        expect(splitStorageKey('u1', 'p1')).toBe('jjodel.tabSplits.u1.p1');
        expect(splitStorageKey('', 'p1')).toBe('jjodel.tabSplits.anon.p1');
        expect(splitStorageKey(undefined, 'p1')).toBe('jjodel.tabSplits.anon.p1');
        expect(splitStorageKey('u1', null)).toBeNull();
    });
});

describe('persistsTab (Q5)', () => {
    it('persists the bare tab of a model, never a further tab', () => {
        expect(persistsTab('m')).toBe(true);
        expect(persistsTab('m~tab2')).toBe(false);
    });
});

describe('toPersisted', () => {
    it('keeps the order, the viewpoints, the width fractions and the active pane as an index', () => {
        expect(toPersisted(three)).toEqual({
            panes: [
                { modelId: 'm', viewpointId: null, weight: 1 / 3 },
                { modelId: 'm', viewpointId: null, weight: 1 / 3 },
                { modelId: 'm', viewpointId: 'vp1', weight: 1 / 3 },
            ],
            active: 1,
        });
    });
    it('has no record for one pane', () => {
        expect(toPersisted(singlePaneSplit('m'))).toBeNull();
        expect(toPersisted(closePane(openPane(singlePaneSplit('m'), 'm', 'vp1'), 'b'))).toBeNull();
    });
});

describe('fromPersisted', () => {
    it('round-trips a split, weights included', () => {
        const dragged = resizePanePair(three, 1, 0.5, 0.1);
        const back = fromPersisted(toPersisted(dragged), check) as TabSplit;
        expect(back.panes.map(p => p.content)).toEqual([null, null, 'vp1']);
        expect(paneWeights(back).map(w => +w.toFixed(6))).toEqual(paneWeights(dragged).map(w => +w.toFixed(6)));
        expect(back.active).toBe(back.panes[1].key);
        expect(new Set(back.panes.map(p => p.key)).size).toBe(3);
    });
    it('falls back to abstract syntax for an unknown viewpoint (R-MT-7, Q8)', () => {
        const back = fromPersisted({ panes: [{ modelId: 'm', viewpointId: 'gone', weight: 1 }, { modelId: 'm', viewpointId: 'vp2', weight: 1 }], active: 0 }, check) as TabSplit;
        expect(back.panes.map(p => p.content)).toEqual([null, 'vp2']);
    });
    it('drops a pane whose model is gone, and no split is left below two panes', () => {
        const back = fromPersisted({ panes: [{ modelId: 'm', viewpointId: 'vp1', weight: 1 }, { modelId: 'x', viewpointId: null, weight: 1 }, { modelId: 'm', viewpointId: null, weight: 2 }], active: 2 }, check) as TabSplit;
        expect(back.panes.map(p => p.content)).toEqual(['vp1', null]);
        expect(paneWeights(back)).toEqual([1 / 3, 2 / 3]);
        expect(back.active).toBe(back.panes[1].key);
        expect(fromPersisted({ panes: [{ modelId: 'm', viewpointId: null, weight: 1 }, { modelId: 'x', viewpointId: null, weight: 1 }], active: 0 }, check)).toBeUndefined();
    });
    it('makes the first pane active when the active one was dropped or the index is bad', () => {
        const back = fromPersisted({ panes: [{ modelId: 'm', viewpointId: null, weight: 1 }, { modelId: 'm', viewpointId: null, weight: 1 }, { modelId: 'x', viewpointId: null, weight: 1 }], active: 2 }, check) as TabSplit;
        expect(back.active).toBe(back.panes[0].key);
        expect((fromPersisted({ panes: [{ modelId: 'm', viewpointId: null, weight: 1 }, { modelId: 'm', viewpointId: null, weight: 1 }], active: 'z' }, check) as TabSplit).active).toBe('a');
    });
    it('gives equal widths when a weight is missing or not a positive number', () => {
        const back = fromPersisted({ panes: [{ modelId: 'm', viewpointId: null, weight: -1 }, { modelId: 'm', viewpointId: null }], active: 0 }, check) as TabSplit;
        expect(paneWeights(back)).toEqual([0.5, 0.5]);
    });
    it('reads nothing from a record of the wrong shape', () => {
        expect(fromPersisted(undefined, check)).toBeUndefined();
        expect(fromPersisted({ panes: 'x' }, check)).toBeUndefined();
        expect(fromPersisted({ panes: [null, 3], active: 0 }, check)).toBeUndefined();
    });
});

describe('readModelSplit and writeModelSplit', () => {
    const key = 'jjodel.tabSplits.u.p';
    it('writes one record per model under one key, and reads it back', () => {
        const storage = memoryStorage();
        writeModelSplit(storage, key, 'm', three);
        writeModelSplit(storage, key, 'n', openPane(singlePaneSplit('n'), 'n', null));
        const stored = JSON.parse(storage.data[key]);
        expect(stored.v).toBe(1);
        expect(Object.keys(stored.models)).toEqual(['m', 'n']);
        expect(readModelSplit(storage, key, 'm', check)?.panes.map(p => p.content)).toEqual([null, null, 'vp1']);
    });
    it('removes the record of a split closed down to one pane, and the key with the last record', () => {
        const storage = memoryStorage();
        writeModelSplit(storage, key, 'm', three);
        writeModelSplit(storage, key, 'm', singlePaneSplit('m'));
        expect(storage.data[key]).toBeUndefined();
        expect(readModelSplit(storage, key, 'm', check)).toBeUndefined();
    });
    it('survives unreadable storage and a storage that throws', () => {
        expect(readModelSplit(memoryStorage({ [key]: '{not json' }), key, 'm', check)).toBeUndefined();
        expect(readModelSplit(memoryStorage({ [key]: JSON.stringify({ v: 99, models: { m: toPersisted(three) } }) }), key, 'm', check)).toBeUndefined();
        const throwing: SplitStorage = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); }, removeItem: () => {} };
        expect(readModelSplit(throwing, key, 'm', check)).toBeUndefined();
        expect(() => writeModelSplit(throwing, key, 'm', three)).not.toThrow();
    });
});
