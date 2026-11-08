/**
 * The split of a dock tab (multi-tab L6f, P-2026-11-08-2235): every model and metamodel tab holds one pane or two.
 * The state is here and not in a component, so a tab moved between dock panels finds it again; a reload loses it (R-MT-27 Q7).
 * Every rule returns the same object when nothing changes, so a subscriber does not re-render.
 *
 * No imports: the bench executes it.
 */

export interface SplitPane {
    /** Stable across toggles: it keys the pane's element, so a toggle never remounts a canvas. */
    readonly key: string;
    readonly modelId: string;
    /** The viewpoint id, null for abstract syntax. Undefined: the tab decides, on a tab that was never split. */
    readonly content?: string | null;
}

export interface TabSplit {
    /** One or two, left to right. */
    readonly panes: readonly SplitPane[];
    /** The left pane's share of the width. */
    readonly ratio: number;
    /** The `key` of the active pane. */
    readonly active: string;
}

const PANE_KEYS = ['a', 'b'];
const DEFAULT_RATIO = 0.5;
const MIN_RATIO = 0.15;
const MAX_RATIO = 0.85;

export function singlePaneSplit(modelId: string): TabSplit {
    return { panes: [{ key: PANE_KEYS[0], modelId }], ratio: DEFAULT_RATIO, active: PANE_KEYS[0] };
}

/** A second pane at the right of the first, active; a tab already split stays as it is. */
export function openPane(split: TabSplit, modelId: string, content: string | null): TabSplit {
    if (split.panes.length > 1) return split;
    const key = PANE_KEYS.find(k => k !== split.panes[0].key) as string;
    return { ...split, panes: [split.panes[0], { key, modelId, content }], active: key };
}

/** Closes the pane `key`: the other one stays, and is active. The last pane of a tab does not close. */
export function closePane(split: TabSplit, key: string): TabSplit {
    if (split.panes.length < 2 || !split.panes.some(p => p.key === key)) return split;
    const panes = split.panes.filter(p => p.key !== key);
    return { ...split, panes, active: panes[0].key };
}

/** Closes the pane that is not active: the toggle's second click. */
export function closeInactivePane(split: TabSplit): TabSplit {
    const inactive = split.panes.find(p => p.key !== split.active);
    return inactive ? closePane(split, inactive.key) : split;
}

export function activatePane(split: TabSplit, key: string): TabSplit {
    return split.active === key || !split.panes.some(p => p.key === key) ? split : { ...split, active: key };
}

export function resizeSplit(split: TabSplit, ratio: number): TabSplit {
    const next = Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio));
    return Number.isNaN(next) || next === split.ratio ? split : { ...split, ratio: next };
}

/** What a pane shows now, for its next mount. A tab that was never split records nothing: the tab decides, as ever. */
export function recordPaneContent(split: TabSplit, key: string, content: string | null): TabSplit {
    const pane = split.panes.find(p => p.key === key);
    if (!pane || pane.content === content || (split.panes.length < 2 && pane.content === undefined)) return split;
    return { ...split, panes: split.panes.map(p => (p === pane ? { ...p, content } : p)) };
}

const splits = new Map<string, TabSplit>();
const listeners = new Set<() => void>();

function write(tabId: string, next: TabSplit): void {
    if (splits.get(tabId) === next) return;
    splits.set(tabId, next);
    listeners.forEach(listener => listener());
}

export const subscribeSplitTabs = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

/** Undefined on a tab with no entry yet, one pane by definition. */
export const getTabSplit = (tabId: string): TabSplit | undefined => splits.get(tabId);

export function openTabPane(tabId: string, modelId: string, content: string | null): void {
    write(tabId, openPane(splits.get(tabId) ?? singlePaneSplit(modelId), modelId, content));
}

function update(tabId: string, rule: (split: TabSplit) => TabSplit): void {
    const split = splits.get(tabId);
    if (split) write(tabId, rule(split));
}

export const closeTabPane = (tabId: string, key: string): void => update(tabId, s => closePane(s, key));
export const closeInactiveTabPane = (tabId: string): void => update(tabId, closeInactivePane);
export const activateTabPane = (tabId: string, key: string): void => update(tabId, s => activatePane(s, key));
export const resizeTabSplit = (tabId: string, ratio: number): void => update(tabId, s => resizeSplit(s, ratio));
export const recordTabPaneContent = (tabId: string, key: string, content: string | null): void => update(tabId, s => recordPaneContent(s, key, content));

/** A closed tab leaves no state behind, so a tab reopened under its id starts with one pane. */
export function retainTabSplits(openTabIds: readonly string[]): void {
    const closed = [...splits.keys()].filter(tabId => !openTabIds.includes(tabId));
    closed.forEach(tabId => splits.delete(tabId));
    if (closed.length > 0) listeners.forEach(listener => listener());
}
