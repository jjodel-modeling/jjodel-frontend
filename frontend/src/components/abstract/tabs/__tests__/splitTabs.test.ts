import { describe, it, expect, beforeEach } from 'vitest';
import {
    activatePane, activateTabPane, closeInactivePane, closePane, closeTabPane, getTabSplit, openPane, openTabPane,
    recordPaneContent, resizeSplit, retainTabSplits, singlePaneSplit, subscribeSplitTabs,
} from '../splitTabs';

const single = singlePaneSplit('m');
const split = openPane(single, 'm', 'vp');

describe('openPane', () => {
    it('adds a second pane at the right, active, the first one untouched', () => {
        expect(split.panes.map(p => p.key)).toEqual(['a', 'b']);
        expect(split.panes[0]).toBe(single.panes[0]);
        expect(split.panes[1]).toEqual({ key: 'b', modelId: 'm', content: 'vp' });
        expect(split.active).toBe('b');
    });
    it('never opens a third pane', () => {
        expect(openPane(split, 'm', null)).toBe(split);
    });
    it('reopens on the free key when the first pane was the one closed', () => {
        const alone = closePane(split, 'a');
        const again = openPane(alone, 'm', null);
        expect(again.panes.map(p => p.key)).toEqual(['b', 'a']);
        expect(again.panes[0]).toBe(alone.panes[0]);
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
});

describe('closeInactivePane', () => {
    it('keeps the active pane, whichever side it is on', () => {
        expect(closeInactivePane(split).panes.map(p => p.key)).toEqual(['b']);
        expect(closeInactivePane(activatePane(split, 'a')).panes.map(p => p.key)).toEqual(['a']);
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

    it('has no entry until a tab is split, and the rules of a missing tab are no-ops', () => {
        activateTabPane('t', 'a');
        closeTabPane('t', 'a');
        expect(getTabSplit('t')).toBeUndefined();
    });
    it('notifies once per change and keeps a tab until it is forgotten', () => {
        let calls = 0;
        const off = subscribeSplitTabs(() => { calls++; });
        openTabPane('t', 'm', 'vp');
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
    it('keeps tabs apart', () => {
        openTabPane('t', 'm', 'vp');
        expect(getTabSplit('other')).toBeUndefined();
    });
});
