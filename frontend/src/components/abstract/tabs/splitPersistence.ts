/**
 * The split of a model's tab across reloads (R-MT-28, P-2026-11-19-0110, D6 of P-2026-11-18-2337). A user preference,
 * not project content: `localStorage`, one key per (user, project), one record per model. No dirty flag, no VersionFixer
 * entry, nothing sent to collaborators.
 *
 *     jjodel.tabSplits.<userId|anon>.<projectId> = { v: 1, models: { <modelId>: { panes: [{ modelId, viewpointId, weight }], active } } }
 *
 * - Keyed by model (Q5): the record belongs to the model's bare tab; a `~tabN` tab stays in memory.
 * - A tab closed keeps its record (Q6); a split closed down to one pane removes it.
 * - The active pane is one index (Q7).
 * - Validated at read: an unknown viewpoint falls back to abstract syntax (R-MT-7, Q8); a pane whose model is gone is
 *   dropped; weights are renormalised. The clamp to the minimum width (Q9) needs the row's width, so the stage does it.
 *
 * Imports only the bench-safe split rules: the bench executes it.
 */
import { freePaneKey, paneWeights, singlePaneSplit, type SplitPane, type TabSplit } from './splitTabs';
import { modelOfTabId } from './modelTabId';

export const SPLIT_STORAGE_VERSION = 1;

export interface PersistedPane {
    readonly modelId: string;
    /** Null for abstract syntax. */
    readonly viewpointId: string | null;
    /** The pane's share of the row. */
    readonly weight: number;
}

export interface PersistedSplit {
    readonly panes: readonly PersistedPane[];
    readonly active: number;
}

interface PersistedSplits {
    v: number;
    models: Record<string, PersistedSplit>;
}

export interface SplitCheck {
    modelExists(modelId: string): boolean;
    viewpointExists(viewpointId: string): boolean;
}

export type SplitStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** The key of a project's splits for a user, `anon` without one; none without a project. */
export function splitStorageKey(userId: string | null | undefined, projectId: string | null | undefined): string | null {
    return projectId ? `jjodel.tabSplits.${userId || 'anon'}.${projectId}` : null;
}

/** Only the bare tab of a model is kept across reloads (Q5). */
export const persistsTab = (tabId: string): boolean => modelOfTabId(tabId) === tabId;

/** The record of a split; none for one pane. */
export function toPersisted(split: TabSplit): PersistedSplit | null {
    if (split.panes.length < 2) return null;
    const weights = paneWeights(split);
    return {
        panes: split.panes.map((p, i) => ({ modelId: p.modelId, viewpointId: p.content ?? null, weight: weights[i] })),
        active: Math.max(0, split.panes.findIndex(p => p.key === split.active)),
    };
}

/** A split from a record, validated; undefined when the record is unreadable or fewer than two panes survive. */
export function fromPersisted(record: unknown, check: SplitCheck): TabSplit | undefined {
    const panesIn = (record as PersistedSplit | null)?.panes;
    if (!Array.isArray(panesIn)) return undefined;
    const activeIn = (record as PersistedSplit).active;
    const kept: Array<{ pane: PersistedPane; index: number }> = [];
    panesIn.forEach((pane, index) => {
        if (pane && typeof pane.modelId === 'string' && check.modelExists(pane.modelId)) kept.push({ pane, index });
    });
    if (kept.length < 2) return undefined;
    const valid = kept.every(({ pane }) => typeof pane.weight === 'number' && Number.isFinite(pane.weight) && pane.weight > 0);
    const panes: SplitPane[] = [];
    for (const { pane } of kept) {
        const viewpointId = typeof pane.viewpointId === 'string' && check.viewpointExists(pane.viewpointId) ? pane.viewpointId : null;
        const next: SplitPane = { key: freePaneKey(panes), modelId: pane.modelId, content: viewpointId };
        panes.push(valid ? { ...next, weight: pane.weight } : next);
    }
    const split: TabSplit = { ...singlePaneSplit(panes[0].modelId), panes };
    const weighted = valid ? { ...split, panes: panes.map((p, i) => ({ ...p, weight: paneWeights(split)[i] })) } : split;
    const at = kept.findIndex(({ index }) => index === activeIn);
    return { ...weighted, active: panes[at < 0 ? 0 : at].key };
}

function readAll(storage: SplitStorage, key: string): PersistedSplits | null {
    try {
        const parsed = JSON.parse(storage.getItem(key) ?? 'null');
        return parsed && parsed.v === SPLIT_STORAGE_VERSION && parsed.models && typeof parsed.models === 'object' ? parsed : null;
    } catch {
        return null;
    }
}

export function readModelSplit(storage: SplitStorage, key: string, modelId: string, check: SplitCheck): TabSplit | undefined {
    return fromPersisted(readAll(storage, key)?.models[modelId], check);
}

/** Writes the record of `modelId`, or removes it for one pane; the key goes with its last record. Never throws. */
export function writeModelSplit(storage: SplitStorage, key: string, modelId: string, split: TabSplit): void {
    try {
        const all = readAll(storage, key) ?? { v: SPLIT_STORAGE_VERSION, models: {} };
        const record = toPersisted(split);
        if (record) all.models[modelId] = record;
        else if (modelId in all.models) delete all.models[modelId];
        else return;
        if (Object.keys(all.models).length === 0) storage.removeItem(key);
        else storage.setItem(key, JSON.stringify(all));
    } catch {
        // Storage full or denied: the split lives on in memory.
    }
}
