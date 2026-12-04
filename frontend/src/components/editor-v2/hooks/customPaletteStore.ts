import { useSyncExternalStore } from 'react';
import type { CustomColorScheme } from '../types';
import { CUSTOM_PALETTE_PREFIX } from '../types';
import { AS_RAMP_STEPS, deriveColorSetRamps } from '../utils/derivePalette';

// ============================================================
// customPaletteStore (P-2026-11-30-1750)
//
// One list of the user's palettes for every canvas, in place of a useState per
// EditorV2: a palette made, renamed or deleted in one group is seen by every
// other at once. It reads and writes the key `jjodel.customPalettes` (record
// shape `CustomColorScheme`, unchanged) and follows the `storage` event.
//
// It also owns the one <style id="jjodel-custom-palettes">: created on first
// use, its text rewritten on every change, never removed when a canvas
// unmounts. A custom palette is a color set: one flat block per palette,
// `.editor-v2.colorset-<id>`, with the specificity of the SCSS set blocks of
// `styles/tokens/_as-ramps.scss`, declaring the same three ramps.
// ============================================================

export const CUSTOM_PALETTES_KEY = 'jjodel.customPalettes';
export const CUSTOM_PALETTES_STYLE_ID = 'jjodel-custom-palettes';

export interface CustomPaletteStoreEnv {
    readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null;
    readonly document: Pick<Document, 'getElementById' | 'createElement' | 'head'> | null;
    readonly window: Pick<Window, 'addEventListener' | 'removeEventListener'> | null;
}

export interface CustomPaletteStore {
    getSnapshot(): CustomColorScheme[];
    subscribe(listener: () => void): () => void;
    /** Adds a palette and returns its id. */
    create(name: string, seed: string): string;
    rename(id: string, name: string): void;
    remove(id: string): void;
    exists(id: string): boolean;
}

const isRecord = (p: unknown): p is CustomColorScheme =>
    !!p && typeof p === 'object'
    && typeof (p as CustomColorScheme).id === 'string'
    && typeof (p as CustomColorScheme).name === 'string'
    && typeof (p as CustomColorScheme).seed === 'string';

function parse(raw: string | null): CustomColorScheme[] {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter(isRecord) : [];
    } catch { return []; }
}

/** The CSS of the palettes: one flat `.editor-v2.colorset-<id>` block each, primary, accent and neutral ramps. */
export function buildCustomPaletteCss(palettes: readonly CustomColorScheme[]): string {
    const blocks: string[] = [];
    for (const p of palettes) {
        if (!p?.id || !p?.seed) continue;
        const ramps = deriveColorSetRamps(p.seed);
        const lines: string[] = [];
        for (const role of ['primary', 'accent', 'neutral'] as const) {
            for (const step of AS_RAMP_STEPS) lines.push(`  --as-${role}-${step}: ${ramps[role][step]};`);
        }
        blocks.push(`.editor-v2.colorset-${p.id} {\n${lines.join('\n')}\n}`);
    }
    return blocks.join('\n\n');
}

function newId(): string {
    const uuid = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    return `${CUSTOM_PALETTE_PREFIX}${uuid}`;
}

export function createCustomPaletteStore(env: CustomPaletteStoreEnv): CustomPaletteStore {
    let palettes: CustomColorScheme[] | null = null;
    const listeners = new Set<() => void>();

    const readStorage = (): CustomColorScheme[] => {
        try { return parse(env.storage?.getItem(CUSTOM_PALETTES_KEY) ?? null); } catch { return []; }
    };

    const writeStyle = (): void => {
        const doc = env.document;
        if (!doc) return;
        let style = doc.getElementById(CUSTOM_PALETTES_STYLE_ID) as HTMLStyleElement | null;
        if (!style) {
            style = doc.createElement('style') as HTMLStyleElement;
            style.id = CUSTOM_PALETTES_STYLE_ID;
            doc.head.appendChild(style);
        }
        style.textContent = buildCustomPaletteCss(palettes ?? []);
    };

    const getSnapshot = (): CustomColorScheme[] => {
        if (palettes === null) palettes = readStorage();
        return palettes;
    };

    const emit = (): void => { writeStyle(); listeners.forEach(l => l()); };

    const commit = (next: CustomColorScheme[]): void => {
        palettes = next;
        try { env.storage?.setItem(CUSTOM_PALETTES_KEY, JSON.stringify(next)); } catch { /* quota / private mode */ }
        emit();
    };

    const onStorage = (e: Event): void => {
        const key = (e as StorageEvent).key;
        if (key !== null && key !== CUSTOM_PALETTES_KEY) return;
        palettes = readStorage();
        emit();
    };

    return {
        getSnapshot,
        subscribe(listener) {
            if (listeners.size === 0) {
                // Another tab may have written while nobody listened; an unchanged list keeps its reference.
                const fresh = readStorage();
                if (palettes === null || JSON.stringify(fresh) !== JSON.stringify(palettes)) palettes = fresh;
                env.window?.addEventListener('storage', onStorage);
            }
            listeners.add(listener);
            writeStyle();
            return () => {
                listeners.delete(listener);
                if (listeners.size === 0) env.window?.removeEventListener('storage', onStorage);
            };
        },
        create(name, seed) {
            const id = newId();
            commit([...getSnapshot(), { id, name, seed }]);
            return id;
        },
        rename(id, name) {
            commit(getSnapshot().map(p => (p.id === id ? { ...p, name } : p)));
        },
        remove(id) {
            commit(getSnapshot().filter(p => p.id !== id));
        },
        exists(id) {
            return getSnapshot().some(p => p.id === id);
        },
    };
}

let pageStore: CustomPaletteStore | null = null;

/** The store of the page, on its localStorage, document and window. */
export function customPaletteStore(): CustomPaletteStore {
    if (!pageStore) {
        const hasWindow = typeof window !== 'undefined';
        let storage: Storage | null = null;
        try { storage = hasWindow ? window.localStorage : null; } catch { /* no storage */ }
        pageStore = createCustomPaletteStore({
            storage,
            document: typeof document !== 'undefined' ? document : null,
            window: hasWindow ? window : null,
        });
    }
    return pageStore;
}

export const createCustomPalette = (name: string, seed: string): string => customPaletteStore().create(name, seed);
export const renameCustomPalette = (id: string, name: string): void => customPaletteStore().rename(id, name);
export const deleteCustomPalette = (id: string): void => customPaletteStore().remove(id);
export const customPaletteExists = (id: string): boolean => customPaletteStore().exists(id);
export const isCustomPaletteId = (id: string): boolean => id.startsWith(CUSTOM_PALETTE_PREFIX);

/** The user's palettes, the same list in every canvas; re-renders on every create, rename and delete. */
export function useCustomPalettes(): CustomColorScheme[] {
    const store = customPaletteStore();
    return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
