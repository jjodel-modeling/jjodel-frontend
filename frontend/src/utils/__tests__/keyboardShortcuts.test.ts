/**
 * R-OPS-64 (P-2026-12-16-1444): the Undo and Redo keys inside an element marked with OWN_UNDO_ATTR belong to it, not to
 * the Navbar's project undo. Pure: the events are plain objects, the target a stub of `closest`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isOwnUndoKey, matchesUndoRedo, OWN_UNDO_ATTR } from '../keyboardShortcuts';

/** A target whose ancestors carry the given attributes, `closest` answering only `[attr]` selectors. */
const target = (attrs: readonly string[]) => ({
    closest: (sel: string) => {
        const m = /^\[([^\]=]+)\]$/.exec(sel);
        return m && attrs.includes(m[1]) ? {} : null;
    },
});
const key = (k: string, mods: { meta?: boolean; ctrl?: boolean; shift?: boolean; alt?: boolean } = {}, t: unknown = target([OWN_UNDO_ATTR])) => ({
    key: k, code: `Key${k.toUpperCase()}`, metaKey: !!mods.meta, ctrlKey: !!mods.ctrl, shiftKey: !!mods.shift, altKey: !!mods.alt, target: t,
}) as unknown as KeyboardEvent;

describe('keyboardShortcuts, own undo (R-OPS-64)', () => {
    describe('on a Mac', () => {
        beforeEach(() => { vi.stubGlobal('navigator', { platform: 'MacIntel' }); });
        afterEach(() => { vi.unstubAllGlobals(); });

        it('reads Cmd+Z as undo, Cmd+Shift+Z and Cmd+Y as redo', () => {
            expect(matchesUndoRedo(key('z', { meta: true }))).toBe('undo');
            expect(matchesUndoRedo(key('Z', { meta: true, shift: true }))).toBe('redo');
            expect(matchesUndoRedo(key('y', { meta: true }))).toBe('redo');
        });
        it('reads no other key as undo or redo', () => {
            expect(matchesUndoRedo(key('z'))).toBeNull();
            expect(matchesUndoRedo(key('z', { ctrl: true }))).toBeNull();
            expect(matchesUndoRedo(key('z', { meta: true, alt: true }))).toBeNull();
            expect(matchesUndoRedo(key('s', { meta: true }))).toBeNull();
        });
        it('lets Undo and Redo through inside a marked element', () => {
            expect(isOwnUndoKey(key('z', { meta: true }))).toBe(true);
            expect(isOwnUndoKey(key('z', { meta: true, shift: true }))).toBe(true);
            expect(isOwnUndoKey(key('y', { meta: true }))).toBe(true);
        });
        it('keeps every other shortcut inside a marked element', () => {
            expect(isOwnUndoKey(key('s', { meta: true }))).toBe(false);
            expect(isOwnUndoKey(key('b', { meta: true }))).toBe(false);
            expect(isOwnUndoKey(key('z'))).toBe(false);
        });
        it('keeps Undo and Redo outside a marked element', () => {
            expect(isOwnUndoKey(key('z', { meta: true }, target([])))).toBe(false);
            expect(isOwnUndoKey(key('z', { meta: true }, target(['data-other'])))).toBe(false);
            expect(isOwnUndoKey(key('z', { meta: true }, null))).toBe(false);
            expect(isOwnUndoKey(key('z', { meta: true }, {}))).toBe(false);
        });
    });

    describe('elsewhere', () => {
        beforeEach(() => { vi.stubGlobal('navigator', { platform: 'Win32' }); });
        afterEach(() => { vi.unstubAllGlobals(); });

        it('reads Ctrl+Z as undo, Ctrl+Y and Ctrl+Shift+Z as redo, inside a marked element', () => {
            expect(matchesUndoRedo(key('z', { ctrl: true }))).toBe('undo');
            expect(matchesUndoRedo(key('y', { ctrl: true }))).toBe('redo');
            expect(matchesUndoRedo(key('Z', { ctrl: true, shift: true }))).toBe('redo');
            expect(isOwnUndoKey(key('z', { ctrl: true }))).toBe(true);
            expect(isOwnUndoKey(key('z', { meta: true }))).toBe(false);
        });
    });
});
