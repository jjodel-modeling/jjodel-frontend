/**
 * The one store of the custom palettes (P-2026-11-30-1750): every canvas reads the same list, sees a create, a rename
 * and a delete made by another without a remount, follows the `storage` event, and shares one <style> element that no
 * single consumer removes. The suite runs in node, so the store is built on fakes of storage, document and window.
 */

import { describe, it, expect, vi } from 'vitest';
import { createCustomPaletteStore, CUSTOM_PALETTES_KEY, CUSTOM_PALETTES_STYLE_ID, buildCustomPaletteCss } from '../customPaletteStore';
import { readActiveColorSet } from '../../types';

class MemoryStorage {
    private m = new Map<string, string>();
    getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
    setItem(k: string, v: string) { this.m.set(k, String(v)); }
    removeItem(k: string) { this.m.delete(k); }
}

interface FakeElement { id: string; tagName: string; textContent: string; connected: boolean; remove(): void }

function fakeDocument() {
    const els: FakeElement[] = [];
    return {
        els,
        head: { appendChild(el: FakeElement) { el.connected = true; els.push(el); return el; } },
        getElementById(id: string) { return els.find(e => e.connected && e.id === id) ?? null; },
        createElement(tag: string): FakeElement {
            const el: FakeElement = { id: '', tagName: tag, textContent: '', connected: false, remove() { el.connected = false; } };
            return el;
        },
    };
}

function setup(initial?: string) {
    const storage = new MemoryStorage();
    if (initial !== undefined) storage.setItem(CUSTOM_PALETTES_KEY, initial);
    const doc = fakeDocument();
    const win = new EventTarget();
    const store = createCustomPaletteStore({
        storage: storage as unknown as Storage,
        document: doc as unknown as Document,
        window: win as unknown as Window,
    });
    const storageEvent = (key: string | null) => win.dispatchEvent(Object.assign(new Event('storage'), { key }));
    return { storage, doc, win, store, storageEvent };
}

describe('customPaletteStore: one list for every consumer', () => {
    it('reads the existing key and record shape', () => {
        const { store } = setup(JSON.stringify([{ id: 'custom-a', name: 'Mine', seed: '#123456' }]));
        expect(store.getSnapshot()).toEqual([{ id: 'custom-a', name: 'Mine', seed: '#123456' }]);
        expect(CUSTOM_PALETTES_KEY).toBe('jjodel.customPalettes');
    });

    it('reads an unparsable or non-array value as no palette, and drops malformed records', () => {
        expect(setup('{oops').store.getSnapshot()).toEqual([]);
        expect(setup('{"a":1}').store.getSnapshot()).toEqual([]);
        expect(setup(JSON.stringify([{ id: 'custom-a', name: 'A', seed: '#111111' }, { id: 3 }, null])).store.getSnapshot())
            .toEqual([{ id: 'custom-a', name: 'A', seed: '#111111' }]);
    });

    it('returns the same snapshot while nothing changes', () => {
        const { store } = setup(JSON.stringify([{ id: 'custom-a', name: 'Mine', seed: '#123456' }]));
        expect(store.getSnapshot()).toBe(store.getSnapshot());
    });

    it('create, rename and delete are seen by two subscribers without a remount, and written to the key', () => {
        const { store, storage } = setup();
        const a = vi.fn();
        const b = vi.fn();
        store.subscribe(a);
        store.subscribe(b);

        const id = store.create('Sea', '#0077aa');
        expect(id).toMatch(/^custom-/);
        expect(a).toHaveBeenCalledTimes(1);
        expect(b).toHaveBeenCalledTimes(1);
        expect(store.getSnapshot()).toEqual([{ id, name: 'Sea', seed: '#0077aa' }]);
        expect(JSON.parse(storage.getItem(CUSTOM_PALETTES_KEY)!)).toEqual([{ id, name: 'Sea', seed: '#0077aa' }]);
        expect(store.exists(id)).toBe(true);

        store.rename(id, 'Ocean');
        expect(a).toHaveBeenCalledTimes(2);
        expect(b).toHaveBeenCalledTimes(2);
        expect(store.getSnapshot()[0].name).toBe('Ocean');

        store.remove(id);
        expect(a).toHaveBeenCalledTimes(3);
        expect(b).toHaveBeenCalledTimes(3);
        expect(store.getSnapshot()).toEqual([]);
        expect(store.exists(id)).toBe(false);
        expect(JSON.parse(storage.getItem(CUSTOM_PALETTES_KEY)!)).toEqual([]);
    });

    it('the storage event updates the list and the style text', () => {
        const { store, storage, doc, storageEvent } = setup();
        const a = vi.fn();
        store.subscribe(a);
        storage.setItem(CUSTOM_PALETTES_KEY, JSON.stringify([{ id: 'custom-z', name: 'Other tab', seed: '#aa3300' }]));
        storageEvent(CUSTOM_PALETTES_KEY);
        expect(a).toHaveBeenCalled();
        expect(store.getSnapshot()).toEqual([{ id: 'custom-z', name: 'Other tab', seed: '#aa3300' }]);
        expect(doc.getElementById(CUSTOM_PALETTES_STYLE_ID)!.textContent).toContain('.editor-v2.colorset-custom-z');
    });

    it('ignores a storage event for another key', () => {
        const { store, storageEvent } = setup();
        const a = vi.fn();
        store.subscribe(a);
        storageEvent('editor-v2-color-set');
        expect(a).not.toHaveBeenCalled();
    });
});

describe('customPaletteStore: the one style element', () => {
    it('is created on first use, holds colorset-<id> and no scheme-custom-, and survives the unmount of one of two consumers', () => {
        const { store, doc } = setup(JSON.stringify([{ id: 'custom-a', name: 'Mine', seed: '#3d6fa8' }]));
        const offA = store.subscribe(() => {});
        const offB = store.subscribe(() => {});
        const style = doc.getElementById(CUSTOM_PALETTES_STYLE_ID)!;
        expect(style).not.toBeNull();
        expect(doc.els.filter(e => e.id === CUSTOM_PALETTES_STYLE_ID)).toHaveLength(1);
        expect(style.textContent).toContain('.editor-v2.colorset-custom-a {');
        expect(style.textContent).not.toContain('scheme-custom-');

        offA();
        expect(doc.getElementById(CUSTOM_PALETTES_STYLE_ID)).toBe(style);
        const id = store.create('Second', '#aa3300');
        expect(doc.getElementById(CUSTOM_PALETTES_STYLE_ID)!.textContent).toContain(`.editor-v2.colorset-${id} {`);
        offB();
        expect(doc.getElementById(CUSTOM_PALETTES_STYLE_ID)).toBe(style);
    });

    it('emits one flat block per palette with the thirty ramp variables', () => {
        const css = buildCustomPaletteCss([{ id: 'custom-a', name: 'A', seed: '#3d6fa8' }, { id: 'custom-b', name: 'B', seed: '#aa3300' }]);
        expect(css.match(/\.editor-v2\.colorset-custom-[ab] \{/g)).toHaveLength(2);
        for (const role of ['primary', 'accent', 'neutral']) {
            for (const step of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]) expect(css).toContain(`--as-${role}-${step}: #`);
        }
        expect(css.match(/--as-/g)).toHaveLength(60);
        expect(css).toContain('--as-neutral-500: #64748b;');
        expect(css).not.toContain('scheme-');
        expect(css).not.toContain('.theme-light');
    });
});

describe('readActiveColorSet', () => {
    const exists = (id: string) => id === 'custom-a';
    it('keeps a built-in set, keeps a custom id while it exists, otherwise reads the default set', () => {
        expect(readActiveColorSet('slate', exists)).toBe('slate');
        expect(readActiveColorSet('custom-a', exists)).toBe('custom-a');
        expect(readActiveColorSet('custom-gone', exists)).toBe('blue');
        expect(readActiveColorSet('monochrome', exists)).toBe('blue');
        expect(readActiveColorSet(null, exists)).toBe('blue');
        expect(readActiveColorSet(undefined, exists)).toBe('blue');
    });
});
