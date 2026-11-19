import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
    activatePane, activateTabPane, clampWeights, closeInactivePane, closePane, closeTabPane, fitSplit, getTabSplit, MIN_PANE_WIDTH,
    openPane, openTabPane, paneWeights, recordPaneContent, recordTabPaneContent, resizePanePair, resizeSplit, retainTabSplits,
    restoreTabSplit, roomForPane, seedTabSplit, setSplitPersister, setSplitRestorer, singlePaneSplit, subscribeSplitTabs, type TabSplit,
} from '../splitTabs';

const single = singlePaneSplit('m');
const split = openPane(single, 'm', 'vp');
const keys = (s: TabSplit) => s.panes.map(p => p.key);
const sum = (ws: readonly number[]) => ws.reduce((a, b) => a + b, 0);

describe('openPane', () => {
    it('adds a second pane at the right, active, the first one untouched', () => {
        expect(keys(split)).toEqual(['a', 'b']);
        expect(split.panes[0]).toBe(single.panes[0]);
        expect(split.panes[1]).toEqual({ key: 'b', modelId: 'm', content: 'vp' });
        expect(split.active).toBe('b');
    });
    it('opens any number of panes, each right of the source pane, on a fresh key', () => {
        const three = openPane(split, 'm', null, 'a');
        expect(keys(three)).toEqual(['a', 'c', 'b']);
        expect(three.active).toBe('c');
        const four = openPane(three, 'm', 'x', 'b');
        expect(keys(four)).toEqual(['a', 'c', 'b', 'd']);
        expect(four.panes[3]).toEqual({ key: 'd', modelId: 'm', content: 'x' });
    });
    it('splits the active pane when no source is given, and an unknown source changes nothing', () => {
        const three = openPane(activatePane(split, 'a'), 'm', null);
        expect(keys(three)).toEqual(['a', 'c', 'b']);
        expect(openPane(split, 'm', null, 'zz')).toBe(split);
    });
    it('reopens on the free key when the first pane was the one closed', () => {
        const alone = closePane(split, 'a');
        const again = openPane(alone, 'm', null);
        expect(keys(again)).toEqual(['b', 'a']);
        expect(again.panes[0]).toBe(alone.panes[0]);
    });
    it('redistributes every pane of the tab equally (R-MT-28)', () => {
        const dragged = resizePanePair(split, 1, 0.8, 0.1);
        expect(paneWeights(dragged)[0]).toBeCloseTo(0.8);
        const three = openPane(dragged, 'm', null, 'a');
        expect(three.panes.every(p => p.weight === undefined)).toBe(true);
        expect(paneWeights(three)).toEqual([1 / 3, 1 / 3, 1 / 3]);
    });
});

describe('closePane', () => {
    it('keeps the other pane, by its key, and makes it active', () => {
        const left = activatePane(split, 'a');
        const after = closePane(left, 'a');
        expect(after.panes).toEqual([split.panes[1]]);
        expect(after.active).toBe('b');
    });
    it('does not close the last pane, nor an unknown one', () => {
        expect(closePane(single, 'a')).toBe(single);
        expect(closePane(split, 'x')).toBe(split);
    });
    it('keeps the active pane when another one closes', () => {
        const three = activatePane(openPane(split, 'm', null, 'b'), 'a');
        const after = closePane(three, 'c');
        expect(keys(after)).toEqual(['a', 'b']);
        expect(after.active).toBe('a');
    });
    it('gives the closed width to the left neighbour, or to the right one for the leftmost pane', () => {
        const three = { ...openPane(split, 'm', null, 'b'), panes: openPane(split, 'm', null, 'b').panes.map((p, i) => ({ ...p, weight: [0.5, 0.3, 0.2][i] })) };
        const middle = closePane(three, 'b');
        expect(paneWeights(middle)).toEqual([0.8, 0.2]);
        const leftmost = closePane(three, 'a');
        expect(paneWeights(leftmost)).toEqual([0.8, 0.2]);
        expect(leftmost.active).toBe('c');
    });
    it('makes the neighbour that takes the width active when the active pane closes', () => {
        const three = openPane(split, 'm', null, 'b');
        expect(three.active).toBe('c');
        expect(closePane(three, 'c').active).toBe('b');
        expect(closePane(activatePane(three, 'a'), 'a').active).toBe('b');
    });
    it('leaves a single pane with no weight', () => {
        const dragged = resizePanePair(split, 1, 0.7, 0.1);
        expect(closePane(dragged, 'b').panes[0].weight).toBeUndefined();
    });
});

describe('closeInactivePane', () => {
    it('keeps the active pane, whichever side it is on', () => {
        expect(keys(closeInactivePane(split))).toEqual(['b']);
        expect(keys(closeInactivePane(activatePane(split, 'a')))).toEqual(['a']);
    });
    it('changes nothing on one pane', () => {
        expect(closeInactivePane(single)).toBe(single);
    });
});

describe('activatePane', () => {
    it('moves the active pane and returns the same object when nothing changes', () => {
        expect(activatePane(split, 'a').active).toBe('a');
        expect(activatePane(split, 'b')).toBe(split);
        expect(activatePane(split, 'x')).toBe(split);
    });
});

describe('resizeSplit', () => {
    it('clamps the ratio at both ends', () => {
        expect(resizeSplit(split, 0.01).ratio).toBe(0.15);
        expect(resizeSplit(split, 0.99).ratio).toBe(0.85);
        expect(resizeSplit(split, 0.3).ratio).toBe(0.3);
    });
    it('ignores a ratio that is not a number and an unchanged one', () => {
        expect(resizeSplit(split, Number.NaN)).toBe(split);
        expect(resizeSplit(split, split.ratio)).toBe(split);
    });
});

describe('paneWeights', () => {
    it('is equal shares when no pane has a weight, and sums to one', () => {
        expect(paneWeights(single)).toEqual([1]);
        expect(paneWeights(split)).toEqual([0.5, 0.5]);
    });
    it('normalises the stored weights', () => {
        const s = { ...split, panes: split.panes.map((p, i) => ({ ...p, weight: [2, 6][i] })) };
        expect(paneWeights(s)).toEqual([0.25, 0.75]);
    });
});

describe('resizePanePair', () => {
    const three = openPane(split, 'm', null, 'b');
    it('moves only the two panes beside the divider, keeping their sum', () => {
        const next = resizePanePair(three, 2, 0.5, 0.1);
        const ws = paneWeights(next);
        expect(ws[0]).toBeCloseTo(1 / 3);
        expect(ws[1]).toBeCloseTo(0.5);
        expect(ws[2]).toBeCloseTo(1 / 6);
        expect(sum(ws)).toBeCloseTo(1);
    });
    it('stops at the minimum share on either side', () => {
        const far = paneWeights(resizePanePair(three, 1, 0.01, 0.2));
        expect(far[0]).toBeCloseTo(0.2);
        expect(far[1]).toBeCloseTo(2 / 3 - 0.2);
        const near = paneWeights(resizePanePair(three, 1, 0.99, 0.2));
        expect(near[1]).toBeCloseTo(0.2);
    });
    it('returns the same object for a bad divider, a NaN, or no change', () => {
        expect(resizePanePair(three, 0, 0.3, 0.1)).toBe(three);
        expect(resizePanePair(three, 3, 0.3, 0.1)).toBe(three);
        expect(resizePanePair(three, 1, Number.NaN, 0.1)).toBe(three);
        const once = resizePanePair(three, 1, 0.25, 0.1);
        expect(resizePanePair(once, 1, 0.25, 0.1)).toBe(once);
    });
});

describe('clampWeights', () => {
    it('raises the panes below the minimum and takes it from the others in proportion', () => {
        const ws = clampWeights([0.1, 0.3, 0.6], 0.2);
        expect(ws[0]).toBeCloseTo(0.2);
        expect(ws[1]).toBeCloseTo(0.3 * 0.8 / 0.9);
        expect(ws[2]).toBeCloseTo(0.6 * 0.8 / 0.9);
        expect(sum(ws)).toBeCloseTo(1);
    });
    it('keeps every pane and goes equal when the minimum cannot hold for all', () => {
        expect(clampWeights([0.7, 0.2, 0.1], 0.4)).toEqual([1 / 3, 1 / 3, 1 / 3]);
    });
    it('repeats until no pane is below the minimum', () => {
        const ws = clampWeights([0.05, 0.2, 0.75], 0.25);
        ws.forEach(w => expect(w).toBeGreaterThanOrEqual(0.25 - 1e-9));
        expect(sum(ws)).toBeCloseTo(1);
    });
    it('changes nothing that is already above the minimum', () => {
        expect(clampWeights([0.25, 0.75], 0.2)).toEqual([0.25, 0.75]);
    });
});

describe('fitSplit', () => {
    it('clamps a split whose panes are below the minimum, and returns the same object otherwise', () => {
        const narrow = resizePanePair(split, 1, 0.1, 0.05);
        const fitted = fitSplit(narrow, 0.3);
        expect(paneWeights(fitted)[0]).toBeCloseTo(0.3);
        expect(fitSplit(fitted, 0.3)).toBe(fitted);
        expect(fitSplit(single, 0.9)).toBe(single);
    });
});

describe('roomForPane (R-MT-28: 280 px)', () => {
    it('is the pane row, less the dividers, divided by N + 1, against 280 px', () => {
        expect(MIN_PANE_WIDTH).toBe(280);
        // At 1600 the row of a split measures about 1198 px: 4 panes fit, a 5th does not.
        expect(roomForPane(1198, 3)).toBe(true);
        expect(roomForPane(1198, 4)).toBe(false);
        // At 1280, about 918 px: 3 panes fit, a 4th does not.
        expect(roomForPane(918, 2)).toBe(true);
        expect(roomForPane(918, 3)).toBe(false);
    });
    it('does not disable before the row is measured', () => {
        expect(roomForPane(0, 3)).toBe(true);
    });
});

describe('recordPaneContent', () => {
    it('records what a pane of a split shows', () => {
        expect(recordPaneContent(split, 'a', 'other').panes[0].content).toBe('other');
        expect(recordPaneContent(split, 'b', 'vp')).toBe(split);
    });
    it('records nothing on a tab that was never split', () => {
        expect(recordPaneContent(single, 'a', 'vp')).toBe(single);
    });
    it('keeps recording on the pane left alone after a split', () => {
        const alone = closePane(split, 'a');
        expect(recordPaneContent(alone, 'b', 'other').panes[0].content).toBe('other');
    });
});

describe('the store', () => {
    beforeEach(() => retainTabSplits([]));
    afterEach(() => { setSplitPersister(null); setSplitRestorer(null); });

    it('has no entry until a tab is split, and the rules of a missing tab are no-ops', () => {
        activateTabPane('t', 'a');
        closeTabPane('t', 'a');
        expect(getTabSplit('t')).toBeUndefined();
    });
    it('notifies once per change and keeps a tab until it is forgotten', () => {
        let calls = 0;
        const off = subscribeSplitTabs(() => { calls++; });
        openTabPane('t', 'm', 'vp');
        expect(calls).toBe(1);
        expect(getTabSplit('t')?.panes.length).toBe(2);
        retainTabSplits(['t']);
        expect(calls).toBe(1);
        retainTabSplits([]);
        expect(getTabSplit('t')).toBeUndefined();
        expect(calls).toBe(2);
        off();
        openTabPane('t', 'm', 'vp');
        expect(calls).toBe(2);
    });
    it('splits again on every call, right of the given pane', () => {
        openTabPane('t', 'm', 'vp');
        openTabPane('t', 'm', null, 'a');
        expect(getTabSplit('t')?.panes.map(p => p.key)).toEqual(['a', 'c', 'b']);
    });
    it('keeps tabs apart', () => {
        openTabPane('t', 'm', 'vp');
        expect(getTabSplit('other')).toBeUndefined();
    });
    it('hands every change to the persister, and a forgotten tab to none', () => {
        const seen: Array<[string, number]> = [];
        setSplitPersister((tabId, s) => seen.push([tabId, s.panes.length]));
        openTabPane('t', 'm', 'vp');
        recordTabPaneContent('t', 'a', 'other');
        closeTabPane('t', 'b');
        retainTabSplits([]);
        expect(seen).toEqual([['t', 2], ['t', 2], ['t', 1]]);
    });
    it('seeds a restored split silently, and only on a tab with no entry', () => {
        let calls = 0;
        const persisted: string[] = [];
        const off = subscribeSplitTabs(() => { calls++; });
        setSplitPersister(tabId => persisted.push(tabId));
        const restored = openPane(singlePaneSplit('m'), 'm', 'vp');
        expect(seedTabSplit('t', restored)).toBe(restored);
        expect(getTabSplit('t')).toBe(restored);
        expect(seedTabSplit('t', singlePaneSplit('m'))).toBe(restored);
        expect(calls).toBe(0);
        expect(persisted).toEqual([]);
        off();
    });
    it('restores through the restorer only a tab with no entry in memory', () => {
        const kept = openPane(singlePaneSplit('m'), 'm', 'vp');
        const asked: string[] = [];
        setSplitRestorer(tabId => { asked.push(tabId); return tabId === 'm' ? kept : undefined; });
        expect(restoreTabSplit('n')).toBeUndefined();
        expect(restoreTabSplit('m')).toBe(kept);
        expect(getTabSplit('m')).toBe(kept);
        expect(restoreTabSplit('m')).toBe(kept);
        expect(asked).toEqual(['n', 'm']);
    });
});
