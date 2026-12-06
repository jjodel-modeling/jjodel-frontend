/**
 * tabCloseGuards — the checks a dock tab runs before it closes (P-2026-12-06-2335, fix 2; report
 * docs/discovery/discovery_2026-12-06_semantics_project_save.md §3 F4).
 *
 * Every close of a dock tab (rc-dock's close button, the app bar's `requestClose`, `DockManager.closeTab`) reaches
 * `PinnableDock.dockMove(tab, null, 'remove')`, which asks `tabCloseAllowed` first. A tab holding unsaved work registers
 * a check that opens its dialog and refuses; the dialog's Save and Discard close through `closeUnguarded`, which the
 * check does not see. No imports: the dock reads it without loading the tabs that register.
 */

/** True: the tab may close now. False: it stays (the check has asked the user). */
export type TabCloseGuard = () => boolean;

const guards = new Map<string, TabCloseGuard>();
const bypassed = new Set<string>();

/** Registers the check of `tabId`; the function returned removes it, and only it. */
export function setTabCloseGuard(tabId: string, guard: TabCloseGuard): () => void {
    guards.set(tabId, guard);
    return () => { if (guards.get(tabId) === guard) guards.delete(tabId); };
}

/** Whether `tabId` may close: no check, a close in `closeUnguarded`, or a check that allows. */
export function tabCloseAllowed(tabId: string | undefined): boolean {
    if (!tabId || bypassed.has(tabId)) return true;
    const guard = guards.get(tabId);
    return guard ? guard() : true;
}

/** Runs `close` for `tabId` past its check, for the dialog that already asked. */
export function closeUnguarded(tabId: string, close: () => void): void {
    bypassed.add(tabId);
    try {
        close();
    } finally {
        bypassed.delete(tabId);
    }
}
