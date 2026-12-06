/**
 * The close checks of dock tabs (P-2026-12-06-2335, fix 2): `PinnableDock.dockMove` asks `tabCloseAllowed` before a
 * `'remove'`; a tab with unsaved work registers a check that opens its dialog and refuses; the dialog's Save and
 * Discard close through `closeUnguarded`, which the check does not see.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { closeUnguarded, setTabCloseGuard, tabCloseAllowed } from '../tabCloseGuards';

const releases: Array<() => void> = [];
afterEach(() => { for (const r of releases.splice(0)) r(); });
function guard(tabId: string, allow: boolean, log?: string[]) {
    const r = setTabCloseGuard(tabId, () => { log?.push(tabId); return allow; });
    releases.push(r);
    return r;
}

describe('tabCloseAllowed', () => {
    it('a tab with no check closes (mutant: refuses by default)', () => {
        expect(tabCloseAllowed('txt_A')).toBe(true);
        expect(tabCloseAllowed(undefined)).toBe(true);
    });

    it('a check that refuses keeps the tab, and it was asked (mutant: the check is not consulted)', () => {
        const log: string[] = [];
        guard('txt_A', false, log);
        expect(tabCloseAllowed('txt_A')).toBe(false);
        expect(log).toEqual(['txt_A']);
    });

    it('the check of one tab does not hold another', () => {
        guard('txt_A', false);
        expect(tabCloseAllowed('txt_B')).toBe(true);
    });

    it('a check that allows lets the close through', () => {
        guard('txt_A', true);
        expect(tabCloseAllowed('txt_A')).toBe(true);
    });

    it('released: the tab closes again; a stale release does not drop a newer check (mutant: delete by id)', () => {
        const first = guard('txt_A', false);
        first();
        expect(tabCloseAllowed('txt_A')).toBe(true);
        const stale = guard('txt_A', true);
        guard('txt_A', false);
        stale();
        expect(tabCloseAllowed('txt_A')).toBe(false);
    });
});

describe('closeUnguarded', () => {
    it('the dialog closes its own tab past the check, once (mutant: the check asked again)', () => {
        const log: string[] = [];
        guard('txt_A', false, log);
        let seen: boolean | undefined;
        closeUnguarded('txt_A', () => { seen = tabCloseAllowed('txt_A'); });
        expect(seen).toBe(true);
        expect(log).toEqual([]);
        expect(tabCloseAllowed('txt_A')).toBe(false);
    });

    it('the bypass is for that tab only, and ends even when the close throws', () => {
        guard('txt_A', false);
        guard('txt_B', false);
        let other: boolean | undefined;
        closeUnguarded('txt_A', () => { other = tabCloseAllowed('txt_B'); });
        expect(other).toBe(false);
        expect(() => closeUnguarded('txt_A', () => { throw new Error('dock gone'); })).toThrow('dock gone');
        expect(tabCloseAllowed('txt_A')).toBe(false);
    });
});
