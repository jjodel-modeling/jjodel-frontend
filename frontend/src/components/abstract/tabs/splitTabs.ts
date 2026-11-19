/**
 * The split of a dock tab (multi-tab L6f, P-2026-11-08-2235): every model and metamodel tab holds one pane or more.
 * The state is here and not in a component, so a tab moved between dock panels finds it again. The split repeats (R-MT-28,
 * P-2026-11-19-0110): every split inserts a pane right of its source and gives every pane of the tab an equal width; a
 * persister, set from outside, keeps the bare tab of a model across reloads (`splitPersistence.ts`).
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
    /** The pane's share of the row (R-MT-28). Undefined on every pane: equal shares, as after a split. */
    readonly weight?: number;
}

export interface TabSplit {
    /** One or more, left to right. */
    readonly panes: readonly SplitPane[];
    /** The left pane's share of the width of a two-pane split (L6f). TODO: cleanup, superseded by `SplitPane.weight` (R-MT-28). */
    readonly ratio: number;
    /** The `key` of the active pane. */
    readonly active: string;
}

const PANE_KEYS = ['a', 'b'];
const DEFAULT_RATIO = 0.5;
const MIN_RATIO = 0.15;
const MAX_RATIO = 0.85;
/** R-MT-28: no pane of a split is narrower than this, in CSS px. */
export const MIN_PANE_WIDTH = 280;
/** The divider between two panes, in CSS px (`.split-stage__divider`). */
export const PANE_DIVIDER_WIDTH = 6;
const EPSILON = 1e-9;

export function singlePaneSplit(modelId: string): TabSplit {
    return { panes: [{ key: PANE_KEYS[0], modelId }], ratio: DEFAULT_RATIO, active: PANE_KEYS[0] };
}

/** The first key no pane holds: `a`, `b` as in L6f, then on through the alphabet, then `p<N>`. */
export function freePaneKey(panes: readonly SplitPane[]): string {
    for (let n = 0; ; n++) {
        const key = n < 26 ? String.fromCharCode(97 + n) : `p${n}`;
        if (!panes.some(p => p.key === key)) return key;
    }
}

const withoutWeight = ({ weight: _weight, ...pane }: SplitPane): SplitPane => pane;

/** A new pane right of `afterKey` (by default the active pane), active; every pane of the tab gets an equal width (R-MT-28). */
export function openPane(split: TabSplit, modelId: string, content: string | null, afterKey: string = split.active): TabSplit {
    const at = split.panes.findIndex(p => p.key === afterKey);
    if (at < 0) return split;
    const key = freePaneKey(split.panes);
    const panes = split.panes.map(p => (p.weight === undefined ? p : withoutWeight(p)));
    return { ...split, panes: [...panes.slice(0, at + 1), { key, modelId, content }, ...panes.slice(at + 1)], active: key };
}

/**
 * Closes the pane `key`. Its width goes to the left neighbour, or to the right one for the leftmost pane, and that
 * neighbour becomes active when the closed pane was. The last pane of a tab does not close.
 */
export function closePane(split: TabSplit, key: string): TabSplit {
    const at = split.panes.findIndex(p => p.key === key);
    if (split.panes.length < 2 || at < 0) return split;
    const heir = at > 0 ? at - 1 : 1;
    const weights = split.panes.some(p => p.weight !== undefined) ? paneWeights(split) : null;
    const panes = split.panes
        .map((p, i) => (weights && i === heir ? { ...p, weight: weights[heir] + weights[at] } : p))
        .filter(p => p.key !== key);
    const active = split.active === key ? split.panes[heir].key : split.active;
    return { ...split, panes: panes.length === 1 ? [withoutWeight(panes[0])] : panes, active };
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

/** The panes' shares of the row, left to right, summing to one; equal when no pane holds a weight. */
export function paneWeights(split: TabSplit): number[] {
    const raw = split.panes.map(p => (p.weight !== undefined && p.weight > 0 && Number.isFinite(p.weight) ? p.weight : NaN));
    if (raw.some(Number.isNaN)) return split.panes.map(() => 1 / split.panes.length);
    const total = raw.reduce((a, b) => a + b, 0);
    return raw.map(w => w / total);
}

const withWeights = (split: TabSplit, weights: readonly number[]): TabSplit =>
    ({ ...split, panes: split.panes.map((p, i) => ({ ...p, weight: weights[i] })) });

/**
 * Drags the divider before pane `index`: pane `index - 1` takes `share` of the row, pane `index` the rest of the pair,
 * and neither goes below `minShare`. The other panes keep their widths.
 */
export function resizePanePair(split: TabSplit, index: number, share: number, minShare: number): TabSplit {
    if (index < 1 || index >= split.panes.length || Number.isNaN(share)) return split;
    const weights = paneWeights(split);
    const pair = weights[index - 1] + weights[index];
    const left = pair < 2 * minShare ? pair / 2 : Math.min(pair - minShare, Math.max(minShare, share));
    if (Math.abs(left - weights[index - 1]) < EPSILON) return split;
    const next = weights.slice();
    next[index - 1] = left;
    next[index] = pair - left;
    return withWeights(split, next);
}

/**
 * Raises every share below `minShare` to it and takes the difference from the others in proportion, until none is below
 * (Q9 of P-2026-11-18-2337): no pane is dropped. When the minimum cannot hold for all, every pane gets an equal share.
 */
export function clampWeights(weights: readonly number[], minShare: number): number[] {
    const n = weights.length;
    if (n === 0) return [];
    if (minShare * n >= 1) return weights.map(() => 1 / n);
    const total = weights.reduce((a, b) => a + b, 0);
    let next = weights.map(w => w / total);
    const pinned = new Set<number>();
    for (;;) {
        next.forEach((w, i) => { if (w < minShare - EPSILON) pinned.add(i); });
        const free = next.reduce((acc, w, i) => (pinned.has(i) ? acc : acc + w), 0);
        const budget = 1 - minShare * pinned.size;
        const scaled = next.map((w, i) => (pinned.has(i) ? minShare : (w * budget) / free));
        if (scaled.every((w, i) => pinned.has(i) || w >= minShare - EPSILON)) return pinned.size === 0 ? weights.slice() : scaled;
        next = scaled;
    }
}

/** A split whose panes are narrower than `minShare` of the row, clamped; the same object when every pane fits. */
export function fitSplit(split: TabSplit, minShare: number): TabSplit {
    if (split.panes.length < 2) return split;
    const weights = paneWeights(split);
    if (weights.every(w => w >= minShare - EPSILON)) return split;
    return withWeights(split, clampWeights(weights, minShare));
}

/**
 * Whether a tab can take one more pane (R-MT-28): its pane row, less the dividers N + 1 panes would have, divided by N + 1,
 * is at least the minimum width. A row not measured yet (0) does not disable the split.
 */
export function roomForPane(rowWidth: number, paneCount: number): boolean {
    if (!(rowWidth > 0)) return true;
    return (rowWidth - paneCount * PANE_DIVIDER_WIDTH) / (paneCount + 1) >= MIN_PANE_WIDTH;
}

/** What a pane shows now, for its next mount. A tab that was never split records nothing: the tab decides, as ever. */
export function recordPaneContent(split: TabSplit, key: string, content: string | null): TabSplit {
    const pane = split.panes.find(p => p.key === key);
    if (!pane || pane.content === content || (split.panes.length < 2 && pane.content === undefined)) return split;
    return { ...split, panes: split.panes.map(p => (p === pane ? { ...p, content } : p)) };
}

const splits = new Map<string, TabSplit>();
const listeners = new Set<() => void>();
let persister: ((tabId: string, split: TabSplit) => void) | null = null;

/** Who keeps a split across reloads: called on every change, never on a forgotten tab (Q6). Null: no one. */
export function setSplitPersister(next: ((tabId: string, split: TabSplit) => void) | null): void {
    persister = next;
}

function write(tabId: string, next: TabSplit): void {
    if (splits.get(tabId) === next) return;
    splits.set(tabId, next);
    persister?.(tabId, next);
    listeners.forEach(listener => listener());
}

let restorer: ((tabId: string) => TabSplit | undefined) | null = null;

/** Who reads a split kept across reloads, for a tab with no entry in memory. Null: no one. */
export function setSplitRestorer(next: ((tabId: string) => TabSplit | undefined) | null): void {
    restorer = next;
}

/** The tab's split in memory, else the one the restorer keeps, seeded; undefined when neither has one. */
export function restoreTabSplit(tabId: string): TabSplit | undefined {
    const held = splits.get(tabId);
    if (held) return held;
    const restored = restorer?.(tabId);
    return restored && seedTabSplit(tabId, restored);
}

/**
 * A split restored from storage, set on a tab with no entry before its panes mount: silently, since no one subscribed to
 * this tab can exist yet, and with no write back. Returns the tab's split, the one it already held if any.
 */
export function seedTabSplit(tabId: string, split: TabSplit): TabSplit {
    const held = splits.get(tabId);
    if (held) return held;
    splits.set(tabId, split);
    return split;
}

export const subscribeSplitTabs = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

/** Undefined on a tab with no entry yet, one pane by definition. */
export const getTabSplit = (tabId: string): TabSplit | undefined => splits.get(tabId);

export function openTabPane(tabId: string, modelId: string, content: string | null, afterKey?: string): void {
    const split = splits.get(tabId) ?? singlePaneSplit(modelId);
    write(tabId, openPane(split, modelId, content, afterKey ?? split.active));
}

function update(tabId: string, rule: (split: TabSplit) => TabSplit): void {
    const split = splits.get(tabId);
    if (split) write(tabId, rule(split));
}

export const closeTabPane = (tabId: string, key: string): void => update(tabId, s => closePane(s, key));
export const closeInactiveTabPane = (tabId: string): void => update(tabId, closeInactivePane);
export const activateTabPane = (tabId: string, key: string): void => update(tabId, s => activatePane(s, key));
export const resizeTabSplit = (tabId: string, ratio: number): void => update(tabId, s => resizeSplit(s, ratio));
export const resizeTabPanes = (tabId: string, index: number, share: number, minShare: number): void => update(tabId, s => resizePanePair(s, index, share, minShare));
export const fitTabSplit = (tabId: string, minShare: number): void => update(tabId, s => fitSplit(s, minShare));
export const recordTabPaneContent = (tabId: string, key: string, content: string | null): void => update(tabId, s => recordPaneContent(s, key, content));

/** A closed tab leaves no state in memory, so a tab reopened under its id starts from what the persister kept, if anything. */
export function retainTabSplits(openTabIds: readonly string[]): void {
    const closed = [...splits.keys()].filter(tabId => !openTabIds.includes(tabId));
    closed.forEach(tabId => splits.delete(tabId));
    if (closed.length > 0) listeners.forEach(listener => listener());
}
