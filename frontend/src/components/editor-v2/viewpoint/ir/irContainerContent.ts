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

/*
 * The children of a layout container (P-2026-11-28-0205): each one's node box, read in the DOM right after its commit,
 * which `applyContainerLayout` prefers to React Flow's `measured`. That one arrives a round trip later (absent at a
 * reload, the previous viewpoint's at a switch), so a container laid out on it is painted at a size it then leaves.
 * Same version and listeners as the content readings, so the decoration memo needs no new dep. Only the vertices a
 * canvas declares wanted are read; with no layout container on the canvas nothing is.
 */

const childReadings = new Map<string, ContentSize>();
const wantedBy = new Map<object, ReadonlySet<string>>();

/** The last published box of a layout container's child, by vertex id; undefined before its node read it. */
export function childSizeOf(vertexId: string): ContentSize | undefined {
    return childReadings.get(vertexId);
}

/** Records a child's box; true, and the subscribers told, when it is new or moved by CONTENT_EPSILON or more. */
export function publishChildSize(vertexId: string, size: ContentSize): boolean {
    if (!Number.isFinite(size.w) || !Number.isFinite(size.h) || size.w <= 0 || size.h <= 0) return false;
    const was = childReadings.get(vertexId);
    if (was && Math.abs(was.w - size.w) < CONTENT_EPSILON && Math.abs(was.h - size.h) < CONTENT_EPSILON) return false;
    childReadings.set(vertexId, { w: size.w, h: size.h });
    bump();
    return true;
}

/** Whether some canvas lays out this vertex as a child of a container, so its node reads its box. */
export function isChildSizeWanted(vertexId: string): boolean {
    for (const ids of wantedBy.values()) if (ids.has(vertexId)) return true;
    return false;
}

/**
 * The vertices a canvas (`owner`, one token per hook instance) lays out as children of a layout container; null when it
 * has none or unmounts. Written during render, so it notifies no one. A reading no canvas wants any more is dropped.
 */
export function setChildSizeWanted(owner: object, ids: ReadonlySet<string> | null): void {
    if (ids && ids.size > 0) wantedBy.set(owner, ids);
    else wantedBy.delete(owner);
    for (const k of [...childReadings.keys()]) if (!isChildSizeWanted(k)) childReadings.delete(k);
}

/** The React Flow node box around a node's content: the quantity React Flow stores as `measured`. */
function wrapperOf(ref: RefObject<HTMLElement | null>): HTMLElement | null {
    return (ref.current?.closest('.react-flow__node') as HTMLElement | null) ?? null;
}

/**
 * Reads the node box of a wanted vertex after every commit of its content, and on every change a ResizeObserver
 * reports (the child's DOM can settle in a commit its content component is not part of). Inert on a vertex no canvas
 * wants: no reading, no observer.
 */
export function useChildSizeReading(vertexId: string, ref: RefObject<HTMLElement | null>): void {
    const wanted = isChildSizeWanted(vertexId);
    useLayoutEffect(() => {
        if (!isChildSizeWanted(vertexId)) return;
        const el = wrapperOf(ref);
        if (el) publishChildSize(vertexId, { w: el.offsetWidth, h: el.offsetHeight });
    });
    useLayoutEffect(() => {
        if (!wanted || typeof ResizeObserver === 'undefined') return;
        const el = wrapperOf(ref);
        if (!el) return;
        const ro = new ResizeObserver(() => {
            if (isChildSizeWanted(vertexId)) publishChildSize(vertexId, { w: el.offsetWidth, h: el.offsetHeight });
        });
        ro.observe(el);
        return () => ro.disconnect();
    }, [vertexId, wanted, ref]);
}
