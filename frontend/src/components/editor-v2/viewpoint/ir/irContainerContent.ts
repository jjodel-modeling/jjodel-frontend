/**
 * irContainerContent — the measured content of a `partitions` container that declares `content: 'above'` (R-GV-19,
 * R-DCN-39): its name and rows, read in the DOM by its node and handed to `applyContainerLayout`, which starts the
 * partitions under it.
 *
 * Module singleton (per session, not persisted): the last reading per vertex id, a version counter, and a React
 * subscription hook, as irCollapseState.ts. A reading is published only when it moves by half a pixel or more, so the
 * layout pass it feeds, which resizes the node, does not feed it back: the reading is taken at `max-content`, so it does
 * not depend on the box it determines (useContentSize.ts, measured fact 1). A reading outlives its node's unmount: a
 * node scrolled out of the viewport keeps the place it had.
 */

import { useLayoutEffect, useSyncExternalStore, type RefObject } from 'react';

export interface ContentSize { w: number; h: number }

/** A reading that moves by less than this, px, on both axes is not published. */
export const CONTENT_EPSILON = 0.5;

const readings = new Map<string, ContentSize>();
let version = 0;
const listeners = new Set<() => void>();

function bump() {
    version++;
    for (const l of listeners) l();
}

/** The last published reading of a container's content, by vertex id; undefined before its node measured it. */
export function containerContentOf(vertexId: string): ContentSize | undefined {
    return readings.get(vertexId);
}

/** Records a reading; true, and the subscribers told, when it is new or moved by CONTENT_EPSILON or more. */
export function publishContainerContent(vertexId: string, size: ContentSize): boolean {
    if (!Number.isFinite(size.w) || !Number.isFinite(size.h) || size.w < 0 || size.h < 0) return false;
    const was = readings.get(vertexId);
    if (was && Math.abs(was.w - size.w) < CONTENT_EPSILON && Math.abs(was.h - size.h) < CONTENT_EPSILON) return false;
    readings.set(vertexId, { w: size.w, h: size.h });
    bump();
    return true;
}

export function getContainerContentVersion(): number {
    return version;
}

function subscribe(fn: () => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

/** React hook: re-renders the consumer when any reading is published. */
export function useContainerContentVersion(): number {
    return useSyncExternalStore(subscribe, getContainerContentVersion, getContainerContentVersion);
}

/**
 * The content element at its intrinsic size, border box, put back as it was. The same procedure as `measureIntrinsic`
 * in useContentSize.ts: `max-content` on `.ir-node-content` itself, the floors neutralised, `offsetWidth` and
 * `offsetHeight` so the zoom does not enter the reading.
 */
function measureContent(el: HTMLElement): ContentSize {
    const s = el.style;
    const saved = { width: s.width, height: s.height, minWidth: s.minWidth, minHeight: s.minHeight };
    s.width = 'max-content';
    s.height = 'max-content';
    s.minWidth = '0';
    s.minHeight = '0';
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    s.width = saved.width;
    s.height = saved.height;
    s.minWidth = saved.minWidth;
    s.minHeight = saved.minHeight;
    return { w, h };
}

/**
 * Reads the content of a container's node after every commit, when `enabled` (its view declares `content: 'above'`),
 * and publishes it. Inert otherwise: no reading, no style touched, nothing published.
 */
export function useContainerContentReading(vertexId: string, enabled: boolean, ref: RefObject<HTMLElement | null>): void {
    useLayoutEffect(() => {
        if (!enabled) return;
        const el = ref.current;
        if (!el) return;
        publishContainerContent(vertexId, measureContent(el));
    });
}
