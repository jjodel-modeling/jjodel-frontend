/**
 * managerReveal — «open the Data manager on THIS object» (#240).
 *
 * `DockManager.openManager` opens the manager tab of a model and nothing more: the tab
 * chooses its own collection on arrival. A request to show one object has two receivers,
 * depending on whether the tab exists yet:
 *  - an open tab hears `JjodelEvents.MANAGER_REVEAL` and selects the object at once;
 *  - a tab that mounts after the request reads the pending slot on mount.
 * Both read the same slot, so whichever arrives first consumes it and the other finds
 * nothing to do.
 *
 * One slot per model: a second request before the tab consumes the first replaces it,
 * which is the latest double-click winning.
 */

import { JjodelEvents } from '../../../events/registry';

export interface ManagerRevealDetail {
    modelId: string;
    objectId: string;
}

const pending: Record<string, string> = {};

/** Record the object to show in `modelId`'s manager and tell an open manager about it. */
export function requestManagerReveal(modelId: string, objectId: string): void {
    if (!modelId || !objectId) return;
    pending[modelId] = objectId;
    window.dispatchEvent(new CustomEvent<ManagerRevealDetail>(JjodelEvents.MANAGER_REVEAL, { detail: { modelId, objectId } }));
}

/** The pending object of `modelId`'s manager, removed from the slot; null when there is none. */
export function takeManagerReveal(modelId: string): string | null {
    const objectId = pending[modelId];
    if (!objectId) return null;
    delete pending[modelId];
    return objectId;
}
