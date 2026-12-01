/**
 * useJjomSync — Incremental bidirectional sync between JjOM/Redux and React Flow.
 *
 * Replaces the Phase 2 `useJjomData` hook with an efficient, cache-based approach:
 *
 * 1. On mount: full transformation from JjOM → rfCache
 * 2. On Redux changes: per-element reference equality check → re-transform only
 *    changed elements (O(1) per change instead of O(n))
 * 3. Anti-bounce: elements recently written from canvas are skipped
 *
 * The hook receives setNodes/setEdges from the parent so it can update RF state
 * directly when JjOM changes externally.
 */

import { useEffect, useLayoutEffect, useRef, useCallback, useState } from 'react';
import { useSelector } from 'react-redux';
import type { Node, Edge } from '@xyflow/react';
import {
    DState,
    DGraph,
    LGraph,
    LPointerTargetable,
    SetFieldAction,
    SetRootFieldAction,
    DeleteElementAction,
    DVertex,
    DEdge,
    DVoidEdge,
    GraphSize,
    TRANSACTION,
    store,
} from '../../../joiner';
import { jjomVertexToRFNode, jjomEdgeToRFEdge } from '../utils/jjomTransformers';
import {
    isCanvasUpdated,
    purgeExpired,
    consumeDropCreated,
    hasCanvasEdgePair,
    markCanvasEdgePair,
    clearCanvasEdgePair,
    isSingletonSuppressed,
    acquirePopulateOwner,
    releasePopulateOwner,
    releaseModelRegistries,
    isPopulateOwner,
} from '../sync/syncState';
import { elementSnapshotsOf, snapshotUnchanged, layoutKeyOnlyChange, rekeyedNode } from '../sync/vertexSnapshot';
import { getLayoutKeyOf, getLayoutKeyFor } from '../viewpoint/layout/vertexLayoutAdapter';
import { collectPendingVertexObjects, collectMissingM1Edges } from '../sync/m1EdgeGate';
import {
    classifyRefEdgeReconcile,
    isM2ReferenceEdge,
    type RefEdgeSnapshot,
} from '../utils/refEdgeReconcile';
import { samePlainData, mergeSyncedEdge } from '../utils/syncPatchIdentity';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface UseJjomSyncResult {
    /** True when modelid is provided and a matching graph exists in Redux. */
    isJjomMode: boolean;
    /** True when a graph was found for the modelid. */
    hasGraph: boolean;
    /** The JjOM graph ID (DGraph pointer), available when isJjomMode is true. */
    graphId: string | null;
    /** Ref that is true when the graph was just auto-created (consumed once by EditorV2 for auto-layout). */
    justCreatedGraphRef: React.MutableRefObject<boolean>;
}

/** Layout options for auto-created graph vertices. */
export interface AutoLayoutOptions {
    /** Number of columns in the grid (default: 3). */
    cols?: number;
    /** Horizontal spacing between columns in px (default: 420). */
    colWidth?: number;
    /** Vertical spacing between rows in px (default: 300). */
    rowHeight?: number;
}

const DEFAULT_LAYOUT: Required<AutoLayoutOptions> = {
    cols: 3,
    colWidth: 420,
    rowHeight: 300,
};

type SetNodes = React.Dispatch<React.SetStateAction<Node[]>>;
type SetEdges = React.Dispatch<React.SetStateAction<Edge[]>>;

// Empty array constant to avoid re-creating on every render
const EMPTY_ARRAY: string[] = [];

// Delay of the re-run after an id was skipped by the anti-bounce check: the window of
// `syncState.ts` (BOUNCE_WINDOW_MS, 300 ms, not exported) plus a margin.
const ANTI_BOUNCE_RERUN_MS = 350;

// ---------------------------------------------------------------------------
// Custom equality for per-element selectors
// ---------------------------------------------------------------------------

/**
 * Compares two Maps by size and per-key reference equality.
 * Only returns true if all keys and values (by reference) are identical.
 */
function mapReferenceEqual(
    a: Map<string, any> | null,
    b: Map<string, any> | null,
): boolean {
    if (a === b) return true;
    if (!a || !b) return false;
    if (a.size !== b.size) return false;
    for (const [key, val] of a) {
        if (b.get(key) !== val) return false;
    }
    return true;
}

/** Shallow array comparison (for subElements pointer arrays). */
function shallowArrayEqual(a: string[], b: string[]): boolean {
    if (a === b) return true;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i]) return false;
    }
    return true;
}

/**
 * Shallow comparison of React Flow node data objects.
 * Returns true if all top-level primitive values match and arrays have the
 * same length + same element references.  This avoids creating a new node
 * reference (and triggering RF re-measurement) when only the DClass Redux
 * reference changed but the derived RF data is semantically identical.
 */
/**
 * Two-level shallow comparison for RF node `data` objects.
 * Level 1: compare each top-level key by identity.
 * Level 2: for arrays, compare elements shallowly (keys + primitive values).
 * This handles FeatureValueRow[] and similar arrays whose objects are recreated
 * by jjomVertexToRFNode on every call — without this, every incremental sync
 * cycle considers object-node data "changed" even when values are identical,
 * causing setNodes → StoreUpdater → re-measurement → infinite loop.
 */
function shallowDataEqual(a: any, b: any): boolean {
    if (a === b) return true;
    if (!a || !b) return false;
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    for (const key of keysA) {
        const va = a[key];
        const vb = b[key];
        if (va === vb) continue;
        if (Array.isArray(va) && Array.isArray(vb)) {
            if (va.length !== vb.length) return false;
            for (let i = 0; i < va.length; i++) {
                if (va[i] === vb[i]) continue;
                // One level deeper: compare object properties shallowly
                if (va[i] && vb[i] && typeof va[i] === 'object' && typeof vb[i] === 'object') {
                    const ka = Object.keys(va[i]);
                    const kb = Object.keys(vb[i]);
                    if (ka.length !== kb.length) return false;
                    let objEqual = true;
                    for (const ok of ka) {
                        const oa = va[i][ok];
                        const ob = vb[i][ok];
                        if (oa !== ob) {
                            // Deepest level: arrays of primitives (e.g. enumLiterals)
                            if (Array.isArray(oa) && Array.isArray(ob)) {
                                if (oa.length !== ob.length) { objEqual = false; break; }
                                for (let j = 0; j < oa.length; j++) {
                                    if (oa[j] !== ob[j]) { objEqual = false; break; }
                                }
                                if (!objEqual) break;
                                continue;
                            }
                            objEqual = false;
                            break;
                        }
                    }
                    if (!objEqual) return false;
                    continue;
                }
                return false;
            }
            continue;
        }
        return false;
    }
    return true;
}

// ---------------------------------------------------------------------------
// Helper: classify D-object as vertex or edge
// ---------------------------------------------------------------------------

function isVertexClassName(className: string | undefined): boolean {
    if (!className) return false;
    return className.includes('Vertex');
}

function isEdgeClassName(className: string | undefined): boolean {
    if (!className) return false;
    return className.includes('Edge');
}

/**
 * Remove duplicate inheritance edges (same source→target).
 * A class can only extend another class once, so duplicate inheritance
 * edges are always erroneous. Keeps the first occurrence.
 */
function deduplicateInheritanceEdges(edges: Edge[]): Edge[] {
    const seen = new Set<string>();
    const kept = edges.filter(e => {
        if (e.type !== 'inheritance') return true;
        const key = `inh:${e.source}→${e.target}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
    // The input itself when nothing was dropped, so a patch that changes nothing
    // hands back the array it received (P-2026-10-02-1450, T9).
    return kept.length === edges.length ? edges : kept;
}

// ---------------------------------------------------------------------------
// Open settle gate (P-2026-11-04-1500)
// ---------------------------------------------------------------------------
// The creators of a populate run reach the store through an async TRANSACTION
// and a setTimeout(0) dispatch (action.ts:210-226, :349), after the init effect
// of the same commit has pushed what the graph held. `onInitialized` (EditorV2's
// open-time layout decision) therefore waits until the open has settled.
// See docs/discovery/lir_2026-11-04_elk_open_race.md.

/** Re-check interval while the open has not settled. */
const OPEN_SETTLE_POLL_MS = 50;
/** Past this time from the init push the open-time layout is given up: it would move nodes the user may be looking at. */
export const OPEN_SETTLE_DEADLINE_MS = 10_000;

export type OpenSettleVerdict = 'wait' | 'settled' | 'touched' | 'deadline';

export interface OpenSettleInput {
    /** Ids the populate runs of this mount got back from DVertex.new / DVoidEdge.new2. */
    created: readonly string[];
    idlookup: Record<string, unknown>;
    /** The graph's subElements in the store. */
    listed: readonly string[];
    /** The subElements the last canvas push processed (init effect or incremental sync). */
    processed: readonly string[];
    /** A React Flow patch is queued or its flush is scheduled. */
    patchQueued: boolean;
    /** Objects of the model Step 2bis has still to give a vertex (collectPendingVertexObjects):
     *  the creating populate run can come in a later commit than the init push. */
    unplacedObjects: number;
    /** A canvas write-back marked an element of the graph: the user has started working. */
    touched: boolean;
    elapsedMs: number;
    deadlineMs: number;
}

/**
 * Settled: every object of the model has a vertex, every created element is in the store,
 * every one the graph lists has been pushed to the canvas, no patch is queued. `pending` is
 * the created ids still awaited.
 */
export function openSettleVerdict(i: OpenSettleInput): { verdict: OpenSettleVerdict; pending: string[] } {
    const listed = new Set(i.listed);
    const processed = new Set(i.processed);
    const pending = i.created.filter(id => !(id in i.idlookup) || (listed.has(id) && !processed.has(id)));
    if (i.touched) return { verdict: 'touched', pending };
    if (i.unplacedObjects === 0 && pending.length === 0 && !i.patchQueued) return { verdict: 'settled', pending };
    return { verdict: i.elapsedMs >= i.deadlineMs ? 'deadline' : 'wait', pending };
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useJjomSync(
    modelid: string | undefined,
    setNodes: SetNodes,
    setEdges: SetEdges,
    onInitialized?: () => void,
    layoutOptions?: AutoLayoutOptions,
    viewpointId?: string | null,
): UseJjomSyncResult {
    const layout = layoutOptions
        ? { ...DEFAULT_LAYOUT, ...layoutOptions }
        : DEFAULT_LAYOUT;

    // ── Debounced push to React Flow ─────────────────────────────────
    // The Jjodel action system dispatches via setTimeout(fn, 0) (action.ts:349),
    // which means every COMMIT exits React's render batch. The periodic
    // setInterval → COMMIT in reducer.ts:1381 can fire multiple rapid
    // dispatches during editing. Without debouncing, each dispatch triggers
    // a separate incremental sync → setNodes → StoreUpdater → re-measure
    // → infinite loop.
    //
    // We accumulate patch operations and flush them in a single
    // requestAnimationFrame callback, coalescing multiple rapid syncs.
    const pendingNodePatchRef = useRef<((prev: Node[]) => Node[])[]>([]);
    const pendingEdgePatchRef = useRef<((prev: Edge[]) => Edge[])[]>([]);
    const rafIdRef = useRef<number>(0);

    // ── Open settle gate state, keyed by modelid (see openSettleVerdict) ──
    const openGateRef = useRef<{
        modelid?: string; graphId?: string; created: string[];
        active: boolean; done: boolean; startedAt: number; timer?: ReturnType<typeof setTimeout>;
    }>({ created: [], active: false, done: false, startedAt: 0 });
    const openSettleCheckRef = useRef<() => void>(() => {});
    const onInitializedRef = useRef(onInitialized);
    onInitializedRef.current = onInitialized;
    const openGateFor = (id: string) => {
        const gate = openGateRef.current;
        if (gate.modelid !== id) {
            if (gate.timer !== undefined) clearTimeout(gate.timer);
            openGateRef.current = { modelid: id, created: [], active: false, done: false, startedAt: 0 };
        }
        return openGateRef.current;
    };

    const applyPendingPatches = useCallback(() => {
        const nodeFns = pendingNodePatchRef.current.splice(0);
        const edgeFns = pendingEdgePatchRef.current.splice(0);
        if (nodeFns.length > 0) {
            setNodes(prev => nodeFns.reduce((acc, fn) => fn(acc), prev));
        }
        if (edgeFns.length > 0) {
            setEdges(prev => edgeFns.reduce((acc, fn) => fn(acc), prev));
        }
        openSettleCheckRef.current();
    }, [setNodes, setEdges]);

    const scheduleFlush = useCallback(() => {
        if (rafIdRef.current) return; // already scheduled
        rafIdRef.current = requestAnimationFrame(() => {
            rafIdRef.current = 0;
            applyPendingPatches();
        });
    }, [applyPendingPatches]);

    // The same flush, now: the queued patches, earlier ones included, in order; the pending frame
    // is cancelled. Called only by the layout-key pass (P-2026-11-28-2310), from a layout effect,
    // so a viewpoint switch reaches React Flow before the first paint.
    const flushNow = useCallback(() => {
        if (rafIdRef.current) {
            cancelAnimationFrame(rafIdRef.current);
            rafIdRef.current = 0;
        }
        applyPendingPatches();
    }, [applyPendingPatches]);

    // Cleanup raf on unmount
    useEffect(() => () => { if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current); }, []);
    // ── rfCache: Map<elementId, RF Node | RF Edge> ─────────────────────
    const rfNodeCache = useRef<Map<string, Node>>(new Map());
    const rfEdgeCache = useRef<Map<string, Edge>>(new Map());

    // ── Previous D-object references for diffing ───────────────────────
    const prevElementsRef = useRef<Map<string, any>>(new Map());
    // The layout key prevElementsRef's entries were built under (P-2026-11-07-0555).
    const prevLayoutKeyRef = useRef<string>('');
    const prevSubElementsRef = useRef<string[]>(EMPTY_ARRAY);

    // ── Anti-bounce re-run: one tick after the window when a run skipped a changed id ──
    const [antiBounceTick, setAntiBounceTick] = useState(0);
    const antiBounceTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    // ── Initialization flag ────────────────────────────────────────────
    const initializedRef = useRef(false);
    const prevModelidRef = useRef<string | undefined>(undefined);

    // ── Selector 1: Find the v2-flow DGraph for this modelid ────────────
    // Returns the graphId and subElements pointer array.
    // Only triggers when the graph itself or its subElements change.
    const graphInfo = useSelector((state: DState) => {
        if (!modelid) return null;
        try {
            const dGraphs: DGraph[] = DGraph.fromPointer(state.graphs);
            const matching = dGraphs.find(g => g?.model === modelid && (g as any).graphStyle === 'v2-flow');
            if (!matching) return null;
            // Return the fresh DGraph from idlookup (not the stale one from fromPointer)
            const freshGraph = state.idlookup[matching.id] as any;
            return {
                graphId: matching.id,
                subElements: (freshGraph?.subElements ?? EMPTY_ARRAY) as string[],
            };
        } catch {
            return null;
        }
    }, (a, b) => {
        if (a === b) return true;
        if (!a || !b) return false;
        return a.graphId === b.graphId &&
            shallowArrayEqual(a.subElements, b.subElements);
    });

    const hasGraph = graphInfo !== null;
    const isJjomMode = !!modelid && hasGraph;
    const subElementIds = graphInfo?.subElements ?? EMPTY_ARRAY;

    // ── Selector: watch M1 object count (triggers edge auto-population
    //    for transformation-generated models) ──────────────────────────
    const modelObjectCount = useSelector((state: DState) => {
        if (!modelid) return 0;
        const rawModel = state.idlookup?.[modelid] as any;
        return (rawModel?.objects ?? []).length;
    });

    // ── Selector: watch model's class count (triggers repopulation when
    //    model data arrives in store after script execution) ──────────
    const modelClassCount = useSelector((state: DState) => {
        if (!modelid) return 0;
        const rawModel = state.idlookup?.[modelid] as any;
        if (!rawModel) return 0;
        let count = 0;
        for (const pkgId of (rawModel.packages ?? [])) {
            const pkg = state.idlookup?.[pkgId] as any;
            if (!pkg) continue;
            count += (pkg.classes ?? []).length + (pkg.enumerators ?? []).length;
        }
        return count;
    });

    // ── Selector: watch total reference count across all classes
    //    (triggers repopulation when JjScript adds a reference) ──────
    const modelRefCount = useSelector((state: DState) => {
        if (!modelid) return 0;
        const rawModel = state.idlookup?.[modelid] as any;
        if (!rawModel) return 0;
        let count = 0;
        for (const pkgId of (rawModel.packages ?? [])) {
            const pkg = state.idlookup?.[pkgId] as any;
            if (!pkg) continue;
            for (const clsId of (pkg.classes ?? [])) {
                const cls = state.idlookup?.[clsId] as any;
                if (!cls) continue;
                count += (cls.references ?? []).length;
            }
        }
        return count;
    });

    // ── Selector: hash of (refId, type) pairs across all M2 references.
    //    Makes the auto-populate effect re-fire on a DReference.type change
    //    (e.g. from the Property Panel), which `modelRefCount` above does NOT
    //    detect because the reference count is unchanged. Without this dep
    //    the effect would miss the LIVE half of the orphan-edges bug — see
    //    docs/discovery/2026-05-28_reference_type_change_orphan_edges.md §3.3.
    //
    //    Traversal mirrors `modelRefCount` (top-level packages → classes →
    //    references; no subpackages) for consistency; the hash formula
    //    mirrors `elementSnapshots` (`:773-776` below) and operates on string
    //    pointers (`type` is read as a string at the Step 3 reference loop),
    //    so identical (refId, type) sets produce identical numbers and the
    //    selector is idempotent across runs (HS-IDEMPOT).
    const modelRefTypeSig = useSelector((state: DState) => {
        if (!modelid) return 0;
        const rawModel = state.idlookup?.[modelid] as any;
        if (!rawModel) return 0;
        let h = 0;
        const mix = (s: string) => {
            for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
        };
        for (const pkgId of (rawModel.packages ?? [])) {
            const pkg = state.idlookup?.[pkgId] as any;
            if (!pkg) continue;
            for (const clsId of (pkg.classes ?? [])) {
                const cls = state.idlookup?.[clsId] as any;
                if (!cls) continue;
                for (const refId of (cls.references ?? [])) {
                    if (typeof refId !== 'string') continue;
                    const ref = state.idlookup?.[refId] as any;
                    if (!ref) continue;
                    const t = typeof ref.type === 'string'
                        ? ref.type
                        : (ref.type?.id ?? '');
                    mix(refId);
                    mix('→');
                    mix(t);
                    if (ref.hideRelation) mix('#hidden');   // #225: re-fire Step 3 on a hide/unhide toggle
                    h = (h * 31 + 7) | 0;
                }
            }
        }
        return h;
    });

    // ── Selector: hash of (classId, extends[]) pairs across all M2 classes.
    //    Makes the auto-populate effect re-fire on a DClass.extends change
    //    (JjScript `B extends A` / `remove extends from B`), which none of the
    //    other deps detect: `modelClassCount` is unchanged by an extends write
    //    and `elementSnapshots` does not hash `extends`. Without this dep the
    //    effect would miss the LIVE half of the D-first inheritance sync — see
    //    docs/discovery/discovery_2026-07-11_dfirst_live_sync_dead.md §3.1.
    //
    //    Traversal mirrors `modelRefTypeSig` above (top-level packages →
    //    classes → extends; no subpackages) and the hash formula is identical,
    //    operating on string pointers in array order (no sort — mirror of the
    //    refTypeSig style). `classId` is mixed per class so a retarget
    //    (A extends B ⇒ A extends C) is disambiguated; identical (classId,
    //    extends) sets produce identical numbers, so the selector is idempotent
    //    across runs (HS-IDEMPOT).
    const modelExtendsSig = useSelector((state: DState) => {
        if (!modelid) return 0;
        const rawModel = state.idlookup?.[modelid] as any;
        if (!rawModel) return 0;
        let h = 0;
        const mix = (s: string) => {
            for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
        };
        for (const pkgId of (rawModel.packages ?? [])) {
            const pkg = state.idlookup?.[pkgId] as any;
            if (!pkg) continue;
            for (const clsId of (pkg.classes ?? [])) {
                if (typeof clsId !== 'string') continue;
                const cls = state.idlookup?.[clsId] as any;
                if (!cls) continue;
                mix(clsId);
                for (const supId of (cls.extends ?? [])) {
                    if (typeof supId !== 'string') continue;
                    mix('→');
                    mix(supId);
                }
                h = (h * 31 + 7) | 0;
            }
        }
        return h;
    });

    // ── Populate owner (multi-tab L4, R-MT-17) ───────────────────────
    // With several instances mounted on one model, the first mounted owns the
    // populate below and hands it over on unmount; the others render only. This
    // effect is declared before the populate effect so that it runs first in every
    // commit. A model switch releases the old model without clearing anything (the
    // unmount effect never cleared on a switch); the unmount effect releases the
    // held model and clears the registries on the last release.
    // See docs/discovery/lir_2026-11-07_l4_populate_owner.md.
    const populateTokenRef = useRef<object>({});
    const heldModelRef = useRef<string | undefined>(undefined);
    useEffect(() => {
        if (heldModelRef.current === modelid) return;
        if (heldModelRef.current !== undefined) releasePopulateOwner(heldModelRef.current, populateTokenRef.current);
        heldModelRef.current = modelid;
        if (modelid !== undefined) acquirePopulateOwner(modelid, populateTokenRef.current);
    }, [modelid]);

    // ── Auto-create / populate v2-flow graph ─────────────────────────
    const creatingGraphRef = useRef(false);
    const justCreatedGraphRef = useRef(false);

    useEffect(() => {
        if (!modelid || creatingGraphRef.current) return;

        // A non-owner runs the analysis below and keeps the canvas-only halves of the
        // stale-edge deletes; every D-layer write of the run is the owner's (L4).
        const ownsPopulate = isPopulateOwner(modelid, populateTokenRef.current);

        // If no v2-flow graph exists yet, create one (even for empty metamodels).
        // Previously we waited for modelClassCount > 0, which caused a chicken-
        // and-egg problem: the graph is needed for JjOM mode, but JjOM mode is
        // needed to create classes, which populate classCount. We only wait for
        // classCount when the graph already exists (for incremental population).
        const needsNewGraph = !hasGraph;
        if (needsNewGraph && !ownsPopulate) return;
        if (!needsNewGraph && modelClassCount === 0 && modelObjectCount === 0) return;

        // ── Determine what needs to be created ──────────────────────────
        // This effect is IDEMPOTENT: it checks existing graph elements and
        // only creates what's missing. This handles the case where the model
        // is built incrementally (e.g. Jjodie adds classes one at a time)
        // and the effect runs multiple times with growing modelClassCount.

        let graphId: any = graphInfo?.graphId ?? null;

        // Read FRESH store state (raw D-objects, not LProxy)
        const idlookup = store.getState()?.idlookup;
        if (!idlookup) return;

        const rawModel = idlookup[modelid] as any;
        if (!rawModel) return;

        // Recursively collect all classes/enums from model packages.
        // Raw DModel has "packages", raw DPackage has "classes"/"enumerators"/"subpackages".
        const classifierEntries: Array<{ id: string; raw: any }> = [];
        const visited = new Set<string>();

        const visitElement = (elemId: string) => {
            if (!elemId || typeof elemId !== 'string' || visited.has(elemId)) return;
            visited.add(elemId);
            const elem = idlookup[elemId] as any;
            if (!elem) return;

            if (elem.className === 'DPackage') {
                for (const classId of (elem.classes ?? [])) visitElement(classId);
                for (const enumId of (elem.enumerators ?? [])) visitElement(enumId);
                for (const subPkgId of (elem.subpackages ?? [])) visitElement(subPkgId);
            } else if (elem.className === 'DClass' || elem.className === 'DEnumerator') {
                classifierEntries.push({ id: elemId, raw: elem });
            }
        };

        for (const pkgId of (rawModel.packages ?? [])) visitElement(pkgId);

        // If no classifiers AND no M1 objects AND graph exists → nothing to do.
        const hasM1Objects = (rawModel.objects ?? []).length > 0;
        if (classifierEntries.length === 0 && !hasM1Objects && !needsNewGraph) return;

        // ── Check existing graph elements ───────────────────────────────
        // Build maps of what already exists so we only create missing items.
        const vertexIdByModelId = new Map<string, string>();
        const existingEdgeKeys = new Set<string>();
        // Reconcile pool for M2 reference edges only, keyed by the DReference id
        // they back. Populated from the persisted DGraph.subElements (NOT from
        // the RF-cache / idlookup-scan safety nets) so we operate on actual
        // graph state. Consumed by Step 3 to retarget stale `edge.end` or to
        // collapse historical duplicates accumulated by prior sessions.
        // M1 instance edges (Step 4 / useM1ReferenceEdges territory) and
        // inheritance edges are excluded by `isM2ReferenceEdge` (HS-M1-CONTAMINATION).
        const existingRefEdgesByRefId = new Map<string, RefEdgeSnapshot[]>();
        // Persisted inheritance (isExtend) edges keyed by their start vertex.
        // Used by Step 3 to reconcile-delete edges whose backing DClass.extends
        // no longer references the end vertex's class (D-first extends removal /
        // retarget). Parallel to existingRefEdgesByRefId but for inheritance —
        // it does NOT feed the M2 reference reconcile. See discovery 2026-07-11 §5.3.
        const existingExtendEdgesByStartVertex = new Map<string, Array<{ edgeId: string; startVertex: string; endVertex: string }>>();

        // Reference edges use a composite key (refId:src→tgt) so multiple
        // refs between the same src/tgt pair (e.g. Family→Member: father,
        // mother, sons, daughters) each get their own edge. Inheritance
        // edges keep the pair-only key (a class extends another at most once).
        const edgeKeyForD = (se: any): string => {
            const refIdPtr = typeof se?.model === 'string' ? se.model : null;
            return refIdPtr
                ? `${refIdPtr}:${se.start}→${se.end}`
                : `${se.start}→${se.end}`;
        };

        if (graphId) {
            const rawGraph = idlookup[graphId] as any;
            for (const seId of (rawGraph?.subElements ?? [])) {
                const se = idlookup[seId] as any;
                if (!se) continue;
                if (se.className?.includes('Vertex') && se.model) {
                    vertexIdByModelId.set(se.model, seId);
                }
                if (se.className?.includes('Edge') && se.start && se.end) {
                    existingEdgeKeys.add(edgeKeyForD(se));
                    // Build the M2 reference-edge reconcile pool. The filter
                    // excludes M1 instance edges (vertex.model → DObject) and
                    // inheritance edges (model === undefined) so this map only
                    // ever drives Step 3's M2 branch — Step 4 stays untouched.
                    if (isM2ReferenceEdge(se, idlookup as Record<string, unknown>)) {
                        const endVertex = idlookup[se.end] as any;
                        const endClassId = typeof endVertex?.model === 'string'
                            ? endVertex.model as string
                            : undefined;
                        const refId = se.model as string;
                        const entry: RefEdgeSnapshot = {
                            edgeId: seId,
                            endVertexId: se.end as string,
                            endClassId,
                        };
                        const list = existingRefEdgesByRefId.get(refId);
                        if (list) list.push(entry);
                        else existingRefEdgesByRefId.set(refId, [entry]);
                    }
                    // Collect persisted inheritance (isExtend) edges for Step 3's
                    // reconcile-delete. Keyed by start vertex. Excluded from the M2
                    // reference reconcile pool above (isM2ReferenceEdge is false for
                    // inheritance: model === undefined), so HS-M1-CONTAMINATION and
                    // the reference reconcile stay untouched. See discovery
                    // 2026-07-11 §5.3.
                    if (se.isExtend === true) {
                        const startV = se.start as string;
                        const extEntry = { edgeId: seId, startVertex: startV, endVertex: se.end as string };
                        const extList = existingExtendEdgesByStartVertex.get(startV);
                        if (extList) extList.push(extEntry);
                        else existingExtendEdgesByStartVertex.set(startV, [extEntry]);
                    }
                }
            }
        }

        // Also check RF edge cache for existing edges. This handles the case
        // where canvas-created DVoidEdges aren't yet in the graph's subElements
        // (e.g. due to TRANSACTION nesting timing).
        for (const [, rfEdge] of rfEdgeCache.current) {
            if (!rfEdge.source || !rfEdge.target) continue;
            const refId = (rfEdge.data as any)?.jjomRefId ?? (rfEdge.data as any)?.referenceId;
            existingEdgeKeys.add(refId && rfEdge.type !== 'inheritance'
                ? `${refId}:${rfEdge.source}→${rfEdge.target}`
                : `${rfEdge.source}→${rfEdge.target}`);
        }

        // Race-window safety net: scan idlookup for DEdges whose endpoints are
        // this graph's vertices but that may not yet be linked into subElements
        // (canvasToJjom flows mark pair-based hasCanvasEdgePair, but composite
        // keys make that guard incompatible — the scan replaces it for refs).
        const ourVertexIds = new Set(vertexIdByModelId.values());
        for (const eid in idlookup) {
            const se = idlookup[eid] as any;
            if (!se?.className?.includes('Edge')) continue;
            if (!se.start || !se.end) continue;
            if (!ourVertexIds.has(se.start) || !ourVertexIds.has(se.end)) continue;
            existingEdgeKeys.add(edgeKeyForD(se));
        }

        // Which classifiers still need vertices?
        const missingClassifiers = classifierEntries.filter(e => !vertexIdByModelId.has(e.id));

        // Which edges are missing? (check BEFORE creating vertices — we need
        // vertex IDs for edges, and some may not exist yet)
        let missingEdgeCount = 0;
        // Stale edges to delete on a cross-MM retarget. A cross-metamodel target
        // produces no edge (it's an in-node ghostTargets overlay), so it never
        // increments missingEdgeCount — without this counter the early-exit below
        // would skip Step 3 and the stale self-loop would never be deleted.
        let staleCrossMMEdgeCount = 0;
        for (const entry of classifierEntries) {
            if (entry.raw.className !== 'DClass') continue;
            for (const supId of (entry.raw.extends ?? [])) {
                if (typeof supId !== 'string' || supId === entry.id) continue;
                const s = vertexIdByModelId.get(entry.id);
                const t = vertexIdByModelId.get(supId);
                const ek = s && t ? `${s}→${t}` : '';
                // #225: a hidden inheritance never gets its arrow back (ghost-parent chip instead).
                if (s && t && (idlookup[s] as any)?.hiddenExtends?.includes(supId)) continue;
                if (s && t && !existingEdgeKeys.has(ek) && !hasCanvasEdgePair(ek)) missingEdgeCount++;
            }
            // #225: hiddenExtends entries whose extends no longer exists are stale (the inheritance was
            // deleted, then possibly re-created): Step 3 prunes them so a re-created inheritance is an arrow.
            {
                const hiddenSv = vertexIdByModelId.get(entry.id);
                const hiddenList: any[] = (hiddenSv && (idlookup[hiddenSv] as any)?.hiddenExtends) || [];
                if (hiddenList.some(h => !(entry.raw.extends ?? []).includes(h))) staleCrossMMEdgeCount++;
            }
            for (const refId of (entry.raw.references ?? [])) {
                const refObj = typeof refId === 'string' ? idlookup[refId] as any : null;
                if (!refObj) continue;
                // #225: a hidden relation is drawn as a ghost-target chip, never as an edge. It is never
                // "missing", and a leftover persisted edge is stale (Step 3 deletes it).
                if (refObj.hideRelation) {
                    if (typeof refId === 'string' && (existingRefEdgesByRefId.get(refId)?.length ?? 0) > 0) staleCrossMMEdgeCount++;
                    continue;
                }
                // Cross-MM retarget with a leftover persisted edge → mark it for
                // deletion in Step 3. Detection mirrors Step 3 (get_type via L-proxy,
                // not raw type); computed only when a persisted edge actually exists.
                if (typeof refId === 'string' && (existingRefEdgesByRefId.get(refId)?.length ?? 0) > 0) {
                    const sMM = (LPointerTargetable.fromPointer(entry.id) as any)?.model?.id;
                    const tMM = (LPointerTargetable.fromPointer(refId) as any)?.type?.model?.id;
                    if (sMM && tMM && sMM !== tMM) staleCrossMMEdgeCount++;
                }
                const targetId = typeof refObj.type === 'string' ? refObj.type : null;
                if (!targetId) continue;
                const s = vertexIdByModelId.get(entry.id);
                const t = vertexIdByModelId.get(targetId);
                if (!s || !t) continue;
                // Composite key allows sibling references; pair-based
                // hasCanvasEdgePair would block them, so it's omitted here.
                const ek = `${refId}:${s}→${t}`;
                if (!existingEdgeKeys.has(ek)) missingEdgeCount++;
            }
        }

        // Objects Step 2bis is ABOUT to give a vertex to, and the M1 tuples that
        // still need an edge. Both are pure functions over plain data, in
        // `sync/m1EdgeGate.ts`, so the gate in front of Step 4 can be executed by a
        // test instead of read: the defect it exists for was a COUNT that came out
        // 0 on a graph whose vertices were all still to be made, which is exactly
        // the kind of thing reading does not catch. See that file's header for the
        // measurement (2026-09-02: two M1 edges lost, zero warnings).
        const pendingVertexObjects = collectPendingVertexObjects({
            objects: rawModel.objects ?? [],
            idlookup: idlookup as any,
            vertexByObject: vertexIdByModelId,
            isSuppressed: isSingletonSuppressed,
        });
        const missingObjectsCount = pendingVertexObjects.size;
        const missingM1EdgeCount = collectMissingM1Edges({
            objects: rawModel.objects ?? [],
            idlookup: idlookup as any,
            vertexByObject: vertexIdByModelId,
            pendingVertexObjects,
            existingEdgeKeys,
        }).length;

        // Count stale inheritance edges (D-first extends removal / retarget):
        // persisted isExtend edges whose end vertex's class is no longer in the
        // start class's `extends`. Mirrors staleCrossMMEdgeCount below — without
        // this a PURE `remove extends` produces zero missing elements, so the
        // early-exit would skip Step 3 and the orphan edge would linger (zombie).
        // See discovery 2026-07-11 §5.3.
        let staleInheritanceEdgeCount = 0;
        for (const entry of classifierEntries) {
            if (entry.raw.className !== 'DClass') continue;
            const sV = vertexIdByModelId.get(entry.id);
            if (!sV) continue;
            const persisted = existingExtendEdgesByStartVertex.get(sV) ?? [];
            if (persisted.length === 0) continue;
            const currentSupIds = new Set(
                (entry.raw.extends ?? []).filter((s: any) => typeof s === 'string') as string[]
            );
            const hiddenSupIds: any[] = (idlookup[sV] as any)?.hiddenExtends ?? [];   // #225
            for (const pe of persisted) {
                const endV = idlookup[pe.endVertex] as any;
                const endClassId = typeof endV?.model === 'string' ? endV.model as string : undefined;
                if (!(endClassId && currentSupIds.has(endClassId) && !hiddenSupIds.includes(endClassId))) staleInheritanceEdgeCount++;
            }
        }

        // Nothing to do? Early exit.
        // staleCrossMMEdgeCount keeps Step 3 reachable when a cross-MM retarget
        // left a stale edge to delete (no missing element would otherwise fire).
        // staleInheritanceEdgeCount does the same for a D-first extends removal.
        if (!needsNewGraph && missingClassifiers.length === 0
            && missingObjectsCount === 0
            && missingEdgeCount === 0 && missingM1EdgeCount === 0
            && staleCrossMMEdgeCount === 0
            && staleInheritanceEdgeCount === 0) return;

        // ── Create missing elements ─────────────────────────────────────
        // Each DVertex.new / DVoidEdge.new2 has its own internal TRANSACTION,
        // so they must NOT be wrapped in an outer TRANSACTION (nesting
        // causes x/y coordinates to be lost).
        if (ownsPopulate) {
            creatingGraphRef.current = true;
            justCreatedGraphRef.current = true;
        }
        // The open settle gate waits for what this run creates.
        const openGate = openGateFor(modelid);
        const recordCreated = (id: string | undefined) => { if (id && !openGate.done) openGate.created.push(id); };

        try {
            // Step 1: Create graph if needed
            if (needsNewGraph) {
                const dGraph = DGraph.new(0, modelid);
                graphId = dGraph.id;
                TRANSACTION('Tag v2-flow graph', () => {
                    SetFieldAction.new(graphId, 'graphStyle', 'v2-flow', '', false);
                    SetRootFieldAction.new('graphs', graphId, '+=', true);
                });
            }

            // Step 2: Create missing vertices
            if (ownsPopulate && missingClassifiers.length > 0) {
                const existingCount = vertexIdByModelId.size;
                const COLS = layout.cols;
                const COL_W = layout.colWidth;
                const ROW_H = layout.rowHeight;

                for (let i = 0; i < missingClassifiers.length; i++) {
                    const entry = missingClassifiers[i];
                    const globalIdx = existingCount + i;
                    const col = globalIdx % COLS;
                    const row = Math.floor(globalIdx / COLS);
                    const x = 50 + col * COL_W;
                    const y = 50 + row * ROW_H;

                    const size = new GraphSize(x, y, 200, 120);
                    const dv = DVertex.new(0, entry.id, graphId, graphId, undefined, size);
                    if (dv?.id) {
                        vertexIdByModelId.set(entry.id, dv.id);
                        recordCreated(dv.id);
                    }
                }
            }

            // Step 2bis: Create missing M1 object vertices.
            // JjScript and JjTL transformations create DObject instances directly,
            // without creating their corresponding DVertex in the flow graph. This
            // step ensures every DObject in the model is represented in the graph.
            if (ownsPopulate && missingObjectsCount > 0) {
                const existingCount = vertexIdByModelId.size;
                const COLS = layout.cols;
                const COL_W = layout.colWidth;
                const ROW_H = layout.rowHeight;
                let createdSoFar = 0;

                for (const objId of (rawModel.objects ?? [])) {
                    if (typeof objId !== 'string') continue;
                    const dObj = idlookup[objId] as any;
                    if (!dObj) continue;
                    if (vertexIdByModelId.has(objId)) continue;
                    if (isSingletonSuppressed(objId)) continue;

                    const globalIdx = existingCount + createdSoFar;
                    const col = globalIdx % COLS;
                    const row = Math.floor(globalIdx / COLS);
                    const x = 50 + col * COL_W;
                    const y = 50 + row * ROW_H;

                    const size = new GraphSize(x, y, 200, 120);
                    const dv = DVertex.new(0, objId, graphId, graphId, undefined, size);
                    if (dv?.id) {
                        vertexIdByModelId.set(objId, dv.id);
                        recordCreated(dv.id);
                        createdSoFar++;
                    }
                }
            }

            // Step 3: Create missing edges (inheritance + references).
            // Re-read store to get vertex IDs that were just created.
            if (missingClassifiers.length > 0) {
                const freshLookup = store.getState()?.idlookup;
                if (freshLookup) {
                    const freshGraph = freshLookup[graphId] as any;
                    for (const seId of (freshGraph?.subElements ?? [])) {
                        const se = freshLookup[seId] as any;
                        if (!se) continue;
                        if (se.className?.includes('Vertex') && se.model && !vertexIdByModelId.has(se.model)) {
                            vertexIdByModelId.set(se.model, seId);
                        }
                        if (se.className?.includes('Edge') && se.start && se.end) {
                            existingEdgeKeys.add(edgeKeyForD(se));
                        }
                    }
                }
            }

            for (const entry of classifierEntries) {
                if (entry.raw.className !== 'DClass') continue;

                // Extends (inheritance) — reconcile-DELETE stale edges first.
                // For each persisted isExtend edge starting at this class's vertex,
                // if the end vertex's class is no longer in this class's `extends`
                // (D-first `remove extends` or retarget), the edge is stale → delete
                // it. Done BEFORE the ADD loop so a retarget (A→B ⇒ A→C) drops the
                // old edge and re-adds the new one in a single pass. Delete idiom
                // mirrors the cross-MM stale-edge cleanup below (:779-793): a
                // TRANSACTION whose body has only DeleteElementAction (no `.new()`
                // creator, so §3.3's coordinate-loss hazard does not apply);
                // DeleteElementAction cascades via pointedBy (edgesIn/edgesOut
                // reciprocals). See discovery 2026-07-11 §5.3.
                const extSrcVertex = vertexIdByModelId.get(entry.id);
                if (extSrcVertex) {
                    const persistedExtendEdges = existingExtendEdgesByStartVertex.get(extSrcVertex) ?? [];
                    if (persistedExtendEdges.length > 0) {
                        const currentSupIds = new Set(
                            (entry.raw.extends ?? []).filter((s: any) => typeof s === 'string') as string[]
                        );
                        const hiddenSupIds: any[] = (idlookup[extSrcVertex] as any)?.hiddenExtends ?? [];   // #225
                        const staleExtendEdges = persistedExtendEdges.filter(pe => {
                            const endV = idlookup[pe.endVertex] as any;
                            const endClassId = typeof endV?.model === 'string' ? endV.model as string : undefined;
                            return !(endClassId && currentSupIds.has(endClassId) && !hiddenSupIds.includes(endClassId));
                        });
                        if (staleExtendEdges.length > 0) {
                            if (ownsPopulate) TRANSACTION('Delete stale inheritance edge (extends removed)', () => {
                                for (const pe of staleExtendEdges) {
                                    const staleRaw = idlookup[pe.edgeId];
                                    if (staleRaw) DeleteElementAction.new(staleRaw);
                                }
                            });
                            const removedExtendIds = new Set(staleExtendEdges.map(pe => pe.edgeId));
                            for (const rid of removedExtendIds) rfEdgeCache.current.delete(rid);
                            setEdges(prev => prev.filter(e => !removedExtendIds.has(e.id)));
                            for (const pe of staleExtendEdges) {
                                // Free the pair marker so a later legitimate re-add of the
                                // same inheritance is not blocked by a stale mark, and drop
                                // the edge key so an ADD in this same pass (retarget) can
                                // recreate the edge. clearCanvasEdgePair is symmetric to the
                                // markCanvasEdgePair set at ADD time below.
                                clearCanvasEdgePair(pe.startVertex, pe.endVertex);
                                existingEdgeKeys.delete(`${pe.startVertex}→${pe.endVertex}`);
                            }
                        }
                    }
                }

                // #225: prune hiddenExtends entries whose extends was deleted, so that re-creating the
                // inheritance gives a normal arrow again. Pure SetFieldAction (no creator): §3.3-safe.
                const hiddenOwnerVertex = vertexIdByModelId.get(entry.id);
                const hiddenExtendsList: string[] = (hiddenOwnerVertex && (idlookup[hiddenOwnerVertex] as any)?.hiddenExtends) || [];
                if (ownsPopulate && hiddenOwnerVertex && hiddenExtendsList.some(h => !(entry.raw.extends ?? []).includes(h))) {
                    const keptHidden = hiddenExtendsList.filter(h => (entry.raw.extends ?? []).includes(h));
                    TRANSACTION('Prune stale hidden inheritance', () => {
                        SetFieldAction.new(hiddenOwnerVertex, 'hiddenExtends' as any, keptHidden as any, '', false);
                    });
                    hiddenExtendsList.splice(0, hiddenExtendsList.length, ...keptHidden);
                }

                // Extends (inheritance)
                for (const supId of (entry.raw.extends ?? [])) {
                    if (typeof supId !== 'string' || supId === entry.id) continue;
                    // #225: hidden inheritance = ghost-parent chip, no arrow.
                    if (hiddenExtendsList.includes(supId)) continue;
                    const srcVertex = vertexIdByModelId.get(entry.id);
                    const tgtVertex = vertexIdByModelId.get(supId);
                    if (srcVertex && tgtVertex && srcVertex !== tgtVertex) {
                        const ek = `${srcVertex}→${tgtVertex}`;
                        if (ownsPopulate && !existingEdgeKeys.has(ek) && !hasCanvasEdgePair(ek)) {
                            recordCreated(DVoidEdge.new2(
                                undefined, graphId, graphId, undefined,
                                srcVertex, tgtVertex,
                                (d: DEdge) => { d.isExtend = true; }
                            )?.id);
                            existingEdgeKeys.add(ek);
                            // Register pair so subsequent auto-populate runs
                            // won't recreate this edge even if DVoidEdge.new2
                            // didn't add it to the graph's subElements yet.
                            markCanvasEdgePair(srcVertex, tgtVertex, modelid);
                        }
                    }
                }

                // References — reconcile-or-create (β').
                // For each (srcClass, refId), classify the persisted M2 edges
                // sharing this refId against the *current* DReference.type and
                // either: create (none persisted yet — the original Branch 0
                // path), do nothing (already coherent, T8 idempotence), or
                // retarget the kept edge + collapse historical duplicates.
                // See docs/discovery/2026-05-28_reference_type_change_orphan_edges.md.
                for (const refId of (entry.raw.references ?? [])) {
                    if (typeof refId !== 'string') continue;
                    const refObj = idlookup[refId] as any;
                    if (!refObj) continue;
                    const targetId = typeof refObj.type === 'string' ? refObj.type : null;
                    if (!targetId) continue;

                    // Cross-metamodel target: rendered as an in-node `ghostTargets`
                    // overlay (jjomTransformers), never as an edge. Use the SAME
                    // source of truth as that overlay (jjomTransformers.ts:130): the
                    // reference's resolved `type` via the L-proxy get_type, NOT the
                    // raw `DReference.type` field. A cross-MM retarget updates the
                    // effective get_type target but can leave the raw `type` pointing
                    // at the old (self) class, so reading `targetId` (raw) would miss
                    // the cross-MM case. Also NOT `!tgtVertex` — a same-MM class not
                    // yet on the canvas would also lack a vertex but is not cross-MM.
                    // Any persisted DVoidEdge for this refId is therefore stale
                    // (e.g. the leftover self-loop from the default self-target) and
                    // must be deleted. See discovery 2026-05-30_self_loop_crossmm_retarget.md.
                    const srcModelId = (LPointerTargetable.fromPointer(entry.id) as any)?.model?.id;
                    const tgtModelId = (LPointerTargetable.fromPointer(refId) as any)?.type?.model?.id;
                    // #225: a hidden relation takes the same path — no edge, any persisted one is deleted.
                    const targetCrossMM = !!refObj.hideRelation || !!(srcModelId && tgtModelId && srcModelId !== tgtModelId);
                    if (targetCrossMM) {
                        const staleEdges = existingRefEdgesByRefId.get(refId) ?? [];
                        const crossDecision = classifyRefEdgeReconcile(staleEdges, null, { targetCrossMM: true });
                        if (crossDecision.action === 'delete-all' && crossDecision.deleteEdgeIds.length > 0) {
                            // Same delete idiom as the reconcile branch's extras
                            // cleanup below: resolve the raw edge by id and
                            // DeleteElementAction.new inside a TRANSACTION. Safe in
                            // this sync-adjacent file because the body has no creator
                            // (.new2) — §3.3's coordinate-loss hazard does not apply.
                            // DeleteElementAction cascades via pointedBy, which
                            // maintains the edgesIn/edgesOut reciprocals (same as the
                            // reconcile extras delete and syncDeleteEdge).
                            if (ownsPopulate) TRANSACTION('Delete stale DReference edge (cross-metamodel retarget)', () => {
                                for (const staleId of crossDecision.deleteEdgeIds) {
                                    const staleRaw = idlookup[staleId];
                                    if (staleRaw) DeleteElementAction.new(staleRaw);
                                }
                            });
                            // Remove the RF edge from the canvas + cache immediately.
                            // The D-layer delete alone does not refresh live: the
                            // incremental sync does not observe the subElements change
                            // in time, so the self-loop would linger until a full
                            // rebuild (reopen). setEdges is safe here — unlike setNodes
                            // it does not trigger the re-measure loop (see :135).
                            const removedEdgeIds = new Set(crossDecision.deleteEdgeIds);
                            for (const staleId of removedEdgeIds) rfEdgeCache.current.delete(staleId);
                            setEdges(prev => prev.filter(e => !removedEdgeIds.has(e.id)));
                        }
                        continue;   // cross-MM = overlay, never an edge
                    }

                    const srcVertex = vertexIdByModelId.get(entry.id);
                    const tgtVertex = vertexIdByModelId.get(targetId);
                    if (!srcVertex || !tgtVertex) continue;

                    const existingForRef = existingRefEdgesByRefId.get(refId) ?? [];
                    const decision = classifyRefEdgeReconcile(existingForRef, targetId);
                    const ek = `${refId}:${srcVertex}→${tgtVertex}`;

                    if (decision.action === 'create') {
                        // Branch 0 — original create path preserved verbatim.
                        // Composite key allows sibling references between the
                        // same pair (Family→Member: father, mother, sons, ...).
                        // hasCanvasEdgePair is pair-based and would block siblings,
                        // so it's not consulted here — race-window protection is
                        // provided by the idlookup scan above.
                        if (ownsPopulate && !existingEdgeKeys.has(ek)) {
                            recordCreated(DVoidEdge.new2(
                                refId, graphId, graphId, undefined,
                                srcVertex, tgtVertex,
                                (d: DEdge) => { d.isReference = true; }
                            )?.id);
                            existingEdgeKeys.add(ek);
                            markCanvasEdgePair(srcVertex, tgtVertex, modelid);
                        }
                    } else if (decision.action === 'reconcile') {
                        // Branch 1 / ≥2 — atomic retarget + duplicate cleanup.
                        //
                        // The retarget is 3 writes: `edge.end` ← new target,
                        // `oldEndVertex.edgesIn -= edge`, `newTargetVertex.edgesIn += edge`.
                        // The reciprocals MUST be maintained manually because the
                        // L-proxy `set_end` setter (GraphDataElements.tsx:2193-2202)
                        // only fires SetFieldAction on `end` — it does NOT touch
                        // the named edgesIn/edgesOut arrays, which are stored
                        // (not derived) and were originally populated by the
                        // builder's explicit `setExternalPtr` (classes.ts:1017-1018).
                        // The reducer's generic pointer path maintains only
                        // `pointedBy` (reducer.ts:410-411), which does not include
                        // edgesIn/edgesOut (PointedBy.list, classes.ts:1827-1830).
                        // See discovery doc §3.1.2 / §4 and the HS-RECIP analysis.
                        //
                        // Grouping the 3 writes + N deletes in a single TRANSACTION
                        // is safe in this sync-adjacent file because the body
                        // contains no `.new()` creator — §3.3's coordinate-loss
                        // hazard targets nested DVertex.new / DVoidEdge.new2
                        // specifically. This mirrors the standalone
                        // TRANSACTION('Tag v2-flow graph') above at the graph-tag
                        // step and syncDeleteEdge's pattern (canvasToJjom.ts:333-341).
                        // The grouping prevents the classic editor's relationships
                        // panel (NodeEditor.tsx) and the default-view onDataUpdate
                        // (views.ts) from observing a transient (end, edgesIn)
                        // mismatch between the writes.
                        //
                        // Atomicity is verified by the §4.6 smoke test, not by
                        // unit tests (no mock-store harness exists for this layer).
                        if (ownsPopulate) TRANSACTION('Reconcile DReference edge endpoint', () => {
                            if (decision.retargetNeeded) {
                                // `as any` casts match the existing convention in
                                // this file (e.g. `graphId: any` at the
                                // SetFieldAction call in the graph-tag step):
                                // SetFieldAction.new's overloads narrow the
                                // `field` check to `keyof DPointerTargetable`
                                // when the first arg is a plain `string`, which
                                // would reject 'end' / 'edgesIn' (those belong
                                // to DVoidEdge / DVertex specifically).
                                SetFieldAction.new(decision.keepEdgeId as any, 'end', tgtVertex, '', true);
                                SetFieldAction.new(decision.oldEndVertexId as any, 'edgesIn', decision.keepEdgeId, '-=', true);
                                SetFieldAction.new(tgtVertex as any, 'edgesIn', decision.keepEdgeId, '+=', true);
                            }
                            for (const extraId of decision.deleteEdgeIds) {
                                const extraRaw = idlookup[extraId];
                                if (extraRaw) DeleteElementAction.new(extraRaw);
                            }
                        });
                        existingEdgeKeys.add(ek);
                    }
                    // decision.action === 'nothing' → pure short-circuit, 0 dispatch.
                }
            }

            // Step 4: Create missing M1 instance reference edges.
            // For each DObject in the model, scan its reference features and
            // create DVoidEdge for every (sourceVertex, targetVertex) pair that
            // doesn't have an edge yet. This makes reference values written by
            // JjTL transformations (or by STEP 8b in ProjectEditor) visible as
            // edges in the flow diagram.
            if (ownsPopulate && missingM1EdgeCount > 0) {
                // Re-read store in case Step 2 just created vertices
                const freshLookup = store.getState()?.idlookup;
                if (freshLookup) {
                    const freshGraph = freshLookup[graphId] as any;
                    for (const seId of (freshGraph?.subElements ?? [])) {
                        const se = freshLookup[seId] as any;
                        if (!se) continue;
                        if (se.className?.includes('Vertex') && se.model && !vertexIdByModelId.has(se.model)) {
                            vertexIdByModelId.set(se.model, seId);
                        }
                        if (se.className?.includes('Edge') && se.start && se.end) {
                            existingEdgeKeys.add(edgeKeyForD(se));
                        }
                    }
                }
                for (const objId of (rawModel.objects ?? [])) {
                    if (typeof objId !== 'string') continue;
                    const dObj = (freshLookup ?? idlookup)[objId] as any;
                    if (!dObj) continue;
                    const srcVertex = vertexIdByModelId.get(objId);
                    if (!srcVertex) continue;
                    for (const featId of (dObj.features ?? [])) {
                        if (typeof featId !== 'string') continue;
                        const dFeat = (freshLookup ?? idlookup)[featId] as any;
                        if (!dFeat) continue;
                        const metaId = dFeat.instanceof;
                        if (!metaId) continue;
                        const meta = (freshLookup ?? idlookup)[metaId] as any;
                        if (!meta || meta.className !== 'DReference') continue;
                        for (const tgtObjId of (dFeat.values ?? [])) {
                            if (typeof tgtObjId !== 'string') continue;
                            const tgtVertex = vertexIdByModelId.get(tgtObjId);
                            if (!tgtVertex) continue;
                            // Composite key (metaId:src→tgt): same metaref can
                            // appear in multiple object pairs; each pair gets
                            // its own edge.
                            const ek = `${metaId}:${srcVertex}→${tgtVertex}`;
                            if (!existingEdgeKeys.has(ek)) {
                                recordCreated(DVoidEdge.new2(
                                    metaId, graphId, graphId, undefined,
                                    srcVertex, tgtVertex,
                                    (d: DEdge) => { d.isReference = true; }
                                )?.id);
                                existingEdgeKeys.add(ek);
                                markCanvasEdgePair(srcVertex, tgtVertex, modelid);
                            }
                        }
                    }
                }
            }
        } catch (err) {
            console.warn('[useJjomSync] Failed to create/populate v2-flow graph:', err);
        } finally {
            // Reset after a tick so selectors can pick up the new graph.
            // The 150ms delay ensures React has time to process Redux updates
            // before the effect can run again (avoids stale snapshots).
            setTimeout(() => { creatingGraphRef.current = false; }, 150);
        }
    }, [modelid, hasGraph, subElementIds.length, modelClassCount, modelRefCount, modelRefTypeSig, modelExtendsSig, modelObjectCount]);

    // ── Selector 2: Per-element D-object references ────────────────────
    // For each ID in subElements, select state.idlookup[id].
    // Custom comparator ensures we only trigger when an individual
    // D-object reference changes (not when unrelated objects change).
    // Plus, per element with a model element, a content hash of everything else the
    // vertex's node renders, the layout key in force included (R-MT-19): a single number
    // entry per vertex — avoids infinite re-render loops. See sync/vertexSnapshot.ts.
    // The key is the tab's (multi-tab L3): `viewpointId` is the viewpoint of the tab that owns this
    // canvas, `undefined` when none does, which reads the root as before. A parameter and not the
    // EditorContext: EditorV2Inner calls this hook above the provider it renders.
    const layoutKeyIn = (state: DState): string => viewpointId === undefined
        ? getLayoutKeyOf(state) : getLayoutKeyFor(state, viewpointId);
    const elementSnapshots = useSelector((state: DState) =>
        elementSnapshotsOf(state.idlookup as any, subElementIds, layoutKeyIn(state)), mapReferenceEqual);
    // The key that snapshot was built under, read off the same state: the incremental sync compares
    // it with prevLayoutKeyRef to patch a vertex the key alone moved (P-2026-11-07-0555), and hands
    // it to every transform below.
    const layoutKey = useSelector((state: DState) => layoutKeyIn(state));

    // ── Open settle check: fires onInitialized once (openSettleVerdict) ──
    // Called by the init push, by the flush after its patches, and by its own poll.
    // The two exits other than a settled open lower justCreatedGraphRef first, so
    // no open-time layout runs over the user's work or late.
    openSettleCheckRef.current = () => {
        const gate = openGateRef.current;
        if (!gate.active || !gate.graphId) return;
        const idlookup = (store.getState()?.idlookup ?? {}) as Record<string, any>;
        const listed: string[] = idlookup[gate.graphId]?.subElements ?? EMPTY_ARRAY;
        const vertexByObject = new Map<string, string>();
        for (const id of listed) {
            const se = idlookup[id];
            if (se?.className?.includes('Vertex') && se.model) vertexByObject.set(se.model, id);
        }
        const unplacedObjects = collectPendingVertexObjects({
            objects: idlookup[gate.modelid ?? '']?.objects ?? [],
            idlookup,
            vertexByObject,
            isSuppressed: isSingletonSuppressed,
        }).size;
        const { verdict, pending } = openSettleVerdict({
            created: gate.created,
            idlookup,
            listed,
            processed: prevSubElementsRef.current,
            patchQueued: rafIdRef.current !== 0 || pendingNodePatchRef.current.length > 0 || pendingEdgePatchRef.current.length > 0,
            unplacedObjects,
            touched: listed.some(id => isCanvasUpdated(id)),
            elapsedMs: Date.now() - gate.startedAt,
            deadlineMs: OPEN_SETTLE_DEADLINE_MS,
        });
        gate.created = pending;
        if (verdict === 'wait') {
            if (gate.timer === undefined) {
                gate.timer = setTimeout(() => { gate.timer = undefined; openSettleCheckRef.current(); }, OPEN_SETTLE_POLL_MS);
            }
            return;
        }
        if (gate.timer !== undefined) clearTimeout(gate.timer);
        gate.timer = undefined;
        gate.active = false;
        gate.done = true;
        gate.created = [];
        if (verdict !== 'settled') justCreatedGraphRef.current = false;
        const cb = onInitializedRef.current;
        if (cb) requestAnimationFrame(() => cb());
    };

    // ── Initialization: full transform on mount or modelid change ──────
    useEffect(() => {
        if (!isJjomMode || !modelid) {
            // Clear caches if no longer in JjOM mode
            if (initializedRef.current) {
                rfNodeCache.current.clear();
                rfEdgeCache.current.clear();
                prevElementsRef.current.clear();
                prevSubElementsRef.current = EMPTY_ARRAY;
                initializedRef.current = false;
            }
            return;
        }

        // Reset if modelid changed
        if (modelid !== prevModelidRef.current) {
            rfNodeCache.current.clear();
            rfEdgeCache.current.clear();
            prevElementsRef.current.clear();
            prevSubElementsRef.current = EMPTY_ARRAY;
            initializedRef.current = false;
            prevModelidRef.current = modelid;
        }

        if (initializedRef.current) return;

        try {
            // Full transform using L-proxies
            const lGraph: any = LGraph.fromPointer(graphInfo!.graphId);
            if (!lGraph) return;

            const vertices: any[] = lGraph.nodes ?? [];
            const edges: any[] = lGraph.edges ?? [];

            const nodeCache = new Map<string, Node>();
            const edgeCache = new Map<string, Edge>();

            for (const v of vertices) {
                if (isSingletonSuppressed(v.id)) continue;
                const rfNode = jjomVertexToRFNode(v, layoutKey);
                if (rfNode) nodeCache.set(rfNode.id, rfNode);
            }
            for (const e of edges) {
                const rfEdge = jjomEdgeToRFEdge(e, layoutKey, heldModelRef.current);
                // Skip orphan edges (source/target vertex not in graph)
                if (rfEdge && nodeCache.has(rfEdge.source) && nodeCache.has(rfEdge.target)) {
                    edgeCache.set(rfEdge.id, rfEdge);
                }
            }

            rfNodeCache.current = nodeCache;
            rfEdgeCache.current = edgeCache;

            // Snapshot current D-object references
            if (elementSnapshots) {
                prevElementsRef.current = new Map(elementSnapshots);
                prevLayoutKeyRef.current = layoutKey;
            }
            prevSubElementsRef.current = subElementIds;

            // Push to React Flow state
            const rfNodesToSet = Array.from(nodeCache.values());
            setNodes(rfNodesToSet);

            const rfEdgesToSet = deduplicateInheritanceEdges(Array.from(edgeCache.values()));
            setEdges(rfEdgesToSet);

            initializedRef.current = true;

            // Notify caller (e.g. to fitView) once the open has settled — the check
            // delays by a frame to let RF measure nodes, as before.
            const gate = openGateFor(modelid);
            gate.graphId = graphInfo!.graphId;
            gate.startedAt = Date.now();
            gate.active = true;
            gate.done = false;
            openSettleCheckRef.current();
        } catch (err) {
            console.warn('[useJjomSync] Initialization error:', err);
        }
    }, [isJjomMode, modelid, graphInfo, elementSnapshots, setNodes, setEdges, subElementIds]);

    // ── Incremental sync: JjOM → Canvas ────────────────────────────────
    // `immediate` flushes the patches at once instead of in the next frame: only the layout-key
    // pass below passes it.
    const runIncrementalSync = (immediate: boolean): void => {
        if (!isJjomMode || !initializedRef.current || !elementSnapshots) return;

        purgeExpired();

        const currentIds = new Set(subElementIds);
        const prevIds = new Set(prevSubElementsRef.current);

        // Track what changed so we can do surgical updates
        const addedNodes: Node[] = [];
        const addedEdges: Edge[] = [];
        const removedNodeIds = new Set<string>();
        const removedEdgeIds = new Set<string>();
        // Map of nodeId → new data for property-changed nodes
        const patchedNodeData = new Map<string, any>();
        const patchedNodePositions = new Map<string, { x: number; y: number }>();
        const patchedNodeStyles = new Map<string, Record<string, any>>();
        // Top-level width/height, which class/enum/object nodes carry (packageNode uses
        // style.width/height and goes through patchedNodeStyles instead). A value patches the
        // size on; `null` drops it so the card hugs its content again. Presence is tested with
        // `has()`, never with the truthiness of the value: `null` IS an instruction.
        const patchedNodeSizes = new Map<string, { width: number; height: number } | null>();
        const patchedEdges = new Map<string, Edge>();

        // --- Structural changes: additions ---
        for (const id of currentIds) {
            if (!prevIds.has(id)) {
                const isDropCreated = consumeDropCreated(id);

                try {
                    const lProxy: any = LPointerTargetable.fromPointer(id);
                    if (!lProxy) continue;
                    const className = lProxy.className ?? lProxy.__raw?.className;

                    if (isVertexClassName(className)) {
                        // Skip suppressed singleton vertices
                        if (isSingletonSuppressed(id)) continue;
                        // Skip if already in cache (previous cycle's consumeDropCreated)
                        if (!isDropCreated && rfNodeCache.current.has(id)) continue;

                        const rfNode = jjomVertexToRFNode(lProxy, layoutKey);
                        if (rfNode) {
                            if (isDropCreated) {
                                rfNode.data = { ...rfNode.data, autoEdit: true };
                            }
                            rfNodeCache.current.set(rfNode.id, rfNode);
                            if (!isDropCreated) addedNodes.push(rfNode);
                        }
                    } else if (isEdgeClassName(className)) {
                        // Skip if already in cache (from a previous cycle's
                        // consumeDropCreated or ID replacement in setEdges).
                        const inCache = rfEdgeCache.current.has(id);
                        if (inCache) {
                            continue;
                        }

                        const rfEdge = jjomEdgeToRFEdge(lProxy, layoutKey, heldModelRef.current);
                        // Guard: skip orphan edges (source/target vertex deleted)
                        if (rfEdge && currentIds.has(rfEdge.source) && currentIds.has(rfEdge.target)) {
                            // Deduplicate: skip if an RF edge with the same
                            // source→target and type already exists in the cache.
                            // This prevents duplicate edges caused by DVoidEdge.new2
                            // not reliably adding edges to graph subElements.
                            let isDuplicate = false;
                            if (rfEdge.type === 'inheritance') {
                                for (const [, existing] of rfEdgeCache.current) {
                                    if (existing.source === rfEdge.source &&
                                        existing.target === rfEdge.target &&
                                        existing.type === 'inheritance') {
                                        isDuplicate = true;
                                        break;
                                    }
                                }
                            }
                            if (isDuplicate) continue;

                            rfEdgeCache.current.set(rfEdge.id, rfEdge);
                            if (!isDropCreated) {
                                addedEdges.push(rfEdge);
                            }
                        }
                    }
                } catch { /* skip */ }
            }
        }

        // --- Structural changes: removals ---
        for (const id of prevIds) {
            if (!currentIds.has(id)) {
                if (rfNodeCache.current.delete(id)) removedNodeIds.add(id);
                if (rfEdgeCache.current.delete(id)) removedEdgeIds.add(id);
            }
        }

        // --- Property changes on existing elements ---
        const prevElements = prevElementsRef.current;
        let antiBounceDeferred = false;
        for (const id of subElementIds) {
            if (!prevIds.has(id)) continue;

            const unchanged = snapshotUnchanged(prevElements, elementSnapshots, id);

            if (isCanvasUpdated(id)) { // anti-bounce (drag positions only)
                // Its old entries stay in prevElements (below), so the re-run scheduled after
                // the window compares it again.
                if (!unchanged) antiBounceDeferred = true;
                continue;
            }
            if (unchanged) continue;

            try {
                // A vertex the layout key alone moved (P-2026-11-07-0555): the transformer would give
                // back the cached node with the new key's geometry, so rekeyedNode builds that node and
                // the proxy reads are skipped. Any other change takes the full transform.
                const cached = rfNodeCache.current.get(id);
                const rekeyed = cached && layoutKeyOnlyChange(prevElements, elementSnapshots, id, prevLayoutKeyRef.current, layoutKey)
                    ? rekeyedNode(cached, elementSnapshots.get(id), layoutKey) : null;
                const lProxy: any = rekeyed ? null : LPointerTargetable.fromPointer(id);
                if (!rekeyed && !lProxy) continue;
                const className = rekeyed ? elementSnapshots.get(id).className : (lProxy.className ?? lProxy.__raw?.className);

                if (isVertexClassName(className)) {
                    const rfNode = rekeyed ?? jjomVertexToRFNode(lProxy, layoutKey);
                    if (rfNode) {
                        const existing = rfNodeCache.current.get(id);
                        if (existing) {
                            // Check if position changed in JjOM (external update)
                            const posChanged = rfNode.position.x !== existing.position.x
                                            || rfNode.position.y !== existing.position.y;
                            // Check if size changed (packageNode uses style.width/height)
                            const newW = (rfNode.style as any)?.width;
                            const newH = (rfNode.style as any)?.height;
                            const oldW = (existing.style as any)?.width;
                            const oldH = (existing.style as any)?.height;
                            const sizeChanged = (newW !== undefined || oldW !== undefined)
                                             && (newW !== oldW || newH !== oldH);
                            // Per-layout size (slice 1c): manualSizeOf puts width/height
                            // top-level on the transformer output, and nothing here used to
                            // compare or patch them — so at a layout change the position
                            // followed and the size stayed at whatever the last gesture left,
                            // under every key. Compare transformer against cache, like
                            // position: rfNodeCache only ever holds transformer output (never
                            // a measured RF node), so this fires exactly when the layout in
                            // force changes the effective size, and never during a NodeResizer
                            // drag or a content-driven write.
                            const newSize = rfNode.width !== undefined && rfNode.height !== undefined
                                ? { width: rfNode.width, height: rfNode.height } : null;
                            const oldSize = existing.width !== undefined && existing.height !== undefined
                                ? { width: existing.width, height: existing.height } : null;
                            const topSizeChanged = (newSize === null) !== (oldSize === null)
                                || (newSize !== null && oldSize !== null
                                    && (newSize.width !== oldSize.width || newSize.height !== oldSize.height));

                            if (!posChanged) rfNode.position = existing.position;
                            if (!sizeChanged && existing.style) rfNode.style = existing.style;

                            if (posChanged) patchedNodePositions.set(id, rfNode.position);
                            if (sizeChanged && rfNode.style) patchedNodeStyles.set(id, rfNode.style as Record<string, any>);
                            if (topSizeChanged) patchedNodeSizes.set(id, newSize);
                        }
                        rfNodeCache.current.set(id, rfNode);
                        // Only patch data if something actually changed — avoids
                        // creating a new node reference that triggers RF re-measurement
                        // and cascading re-renders (the "rename loop" bug).
                        // The structural test reaches what the shallow one cannot (a
                        // reference's `type`, an object's `features`): without it, an
                        // unchanged vertex was patched after every render (T9).
                        if (!existing || !(shallowDataEqual(existing.data, rfNode.data) || samePlainData(existing.data, rfNode.data))) {
                            patchedNodeData.set(id, rfNode.data);
                        }
                    }
                } else if (isEdgeClassName(className)) {
                    const rfEdge = jjomEdgeToRFEdge(lProxy, layoutKey, heldModelRef.current);
                    if (rfEdge) {
                        // Preserve distribution indexes for edges without persisted
                        // endpoint pins. A persisted pin must provide the logical
                        // side again, otherwise a stale cached handle wins when a
                        // later selection update refreshes the edge.
                        const existing = rfEdgeCache.current.get(id);
                        if (existing) {
                            const data = (rfEdge.data as any) ?? {};
                            if (data.sourceAnchor?.mode !== 'pinned') {
                                rfEdge.sourceHandle = existing.sourceHandle;
                            }
                            if (data.targetAnchor?.mode !== 'pinned') {
                                rfEdge.targetHandle = existing.targetHandle;
                            }
                        }
                        rfEdgeCache.current.set(id, rfEdge);
                        patchedEdges.set(id, rfEdge);
                    }
                }
            } catch { /* skip */ }
        }

        // Save prev state (preserve anti-bounced entries)
        const nextPrev = new Map(elementSnapshots);
        for (const id of subElementIds) {
            if (isCanvasUpdated(id)) {
                const prev = prevElementsRef.current;
                const oldElem = prev.get(id);
                if (oldElem !== undefined) nextPrev.set(id, oldElem);
                const oldModel = prev.get(`model:${id}`);
                if (oldModel !== undefined) nextPrev.set(`model:${id}`, oldModel);
                const oldHash = prev.get(`ch:${id}`);
                if (oldHash !== undefined) nextPrev.set(`ch:${id}`, oldHash);
            }
        }
        prevElementsRef.current = nextPrev;
        prevLayoutKeyRef.current = layoutKey;
        prevSubElementsRef.current = subElementIds;

        // One re-run after the anti-bounce window for the ids skipped above (no run per render).
        if (antiBounceDeferred && antiBounceTimerRef.current === undefined) {
            antiBounceTimerRef.current = setTimeout(() => {
                antiBounceTimerRef.current = undefined;
                setAntiBounceTick(t => t + 1);
            }, ANTI_BOUNCE_RERUN_MS);
        }

        // ── Surgical push to React Flow ──────────────────────────────
        // Instead of replacing ALL nodes (which triggers re-measurement
        // of every node → dimension changes → infinite loop), we patch
        // only what actually changed.

        const hasNodeChanges = addedNodes.length > 0 || removedNodeIds.size > 0
            || patchedNodeData.size > 0 || patchedNodePositions.size > 0 || patchedNodeStyles.size > 0
            || patchedNodeSizes.size > 0;
        const hasEdgeChanges = addedEdges.length > 0 || removedEdgeIds.size > 0 || patchedEdges.size > 0;

        if (hasNodeChanges) {
            // Capture patch data in closure for the deferred callback.
            // Spread into local copies since the Maps are reused across effect runs.
            const _addedNodes = [...addedNodes];
            const _removedNodeIds = new Set(removedNodeIds);
            const _patchedNodeData = new Map(patchedNodeData);
            const _patchedNodePositions = new Map(patchedNodePositions);
            const _patchedNodeStyles = new Map(patchedNodeStyles);
            const _patchedNodeSizes = new Map(patchedNodeSizes);

            pendingNodePatchRef.current.push(prev => {
                let result = prev;

                if (_removedNodeIds.size > 0) {
                    result = result.filter(n => !_removedNodeIds.has(n.id));
                }

                if (_patchedNodeData.size > 0 || _patchedNodePositions.size > 0
                    || _patchedNodeStyles.size > 0 || _patchedNodeSizes.size > 0) {
                    result = result.map(n => {
                        const newData = _patchedNodeData.get(n.id);
                        const newPos = _patchedNodePositions.get(n.id);
                        const newStyle = _patchedNodeStyles.get(n.id);
                        // `has()`, not the value: `null` means "drop the size".
                        const hasSize = _patchedNodeSizes.has(n.id);
                        const newSize = hasSize ? _patchedNodeSizes.get(n.id)! : undefined;
                        if (!newData && !newPos && !newStyle && !hasSize) return n;
                        const patched = {
                            ...n,
                            ...(newData ? { data: newData } : {}),
                            ...(newPos ? { position: newPos } : {}),
                            ...(newStyle ? { style: newStyle } : {}),
                        };
                        // `measured` goes in BOTH branches, and it is not optional:
                        // getNodeDimensions (@xyflow/system) prefers measured over
                        // width/height, so a stale one would keep the edges anchored on the
                        // previous size. Dropping it also resets handleBounds (parseHandles
                        // returns undefined without it), which is what makes React Flow's own
                        // ResizeObserver recompute them — no updateNodeInternals needed here.
                        // The `null` branch drops the same three keys resetNodeSize does
                        // (EditorV2.tsx:2334-2335), so the card hugs its content again.
                        if (!hasSize) return patched;
                        if (newSize === null) {
                            const { width, height, measured, ...rest } = patched as any;
                            return rest as Node;
                        }
                        return { ...patched, ...newSize, measured: undefined };
                    });
                }

                if (_addedNodes.length > 0) {
                    result = [...result, ..._addedNodes];
                }

                return result;
            });
            if (!immediate) scheduleFlush();
        }

        if (hasEdgeChanges) {
            const _addedEdges = [...addedEdges];
            const _removedEdgeIds = new Set(removedEdgeIds);
            const _patchedEdges = new Map(patchedEdges);

            pendingEdgePatchRef.current.push(prev => {
                let result = prev;

                if (_removedEdgeIds.size > 0) {
                    result = result.filter(e => !_removedEdgeIds.has(e.id));
                }

                if (_patchedEdges.size > 0) {
                    // The merge (handles, local routing, jjomRefId, kind) lives in
                    // syncPatchIdentity.ts and hands back `e` itself when it would
                    // change nothing; the array is kept when no edge changed, so an
                    // identical patch does not re-render the editor (T9).
                    let changed = false;
                    const mapped = result.map(e => {
                        const newEdge = _patchedEdges.get(e.id);
                        if (!newEdge) return e;
                        const merged = mergeSyncedEdge(e, newEdge);
                        if (merged !== e) changed = true;
                        rfEdgeCache.current.set(e.id, merged);
                        return merged;
                    });
                    if (changed) result = mapped;
                }

                if (_addedEdges.length > 0) {
                    result = [...result, ..._addedEdges];
                }

                return deduplicateInheritanceEdges(result);
            });
            if (!immediate) scheduleFlush();
        }
        if (immediate) flushNow();
    };
    useEffect(() => {
        runIncrementalSync(false);
    }, [isJjomMode, elementSnapshots, subElementIds, scheduleFlush, antiBounceTick]);
    // A change of the layout key in force (a viewpoint switch) runs the same pass in a layout
    // effect and flushes it at once (P-2026-11-28-2310): the rAF flush landed after the first
    // paint, so the new viewpoint was painted one frame at the old key's positions. The pass
    // updates prevLayoutKeyRef, so the passive run of the same commit finds nothing to do.
    useLayoutEffect(() => {
        if (initializedRef.current && prevLayoutKeyRef.current !== layoutKey) runIncrementalSync(true);
    }, [layoutKey]);

    // ── Cleanup on unmount ─────────────────────────────────────────────
    useEffect(() => {
        return () => {
            if (antiBounceTimerRef.current !== undefined) clearTimeout(antiBounceTimerRef.current);
            antiBounceTimerRef.current = undefined;
            if (openGateRef.current.timer !== undefined) clearTimeout(openGateRef.current.timer);
            openGateRef.current.timer = undefined;
            openGateRef.current.active = false;
            // The registries are module-level and shared by every instance: they clear
            // only when the last instance of the held model unmounts (L4, R-MT-17), and
            // then only the entries of that model and of the shared bucket (L4c, R-MT-29).
            // An instance that holds no model releases nothing and clears nothing (L4d).
            const heldModel = heldModelRef.current;
            heldModelRef.current = undefined;
            releaseModelRegistries(heldModel, populateTokenRef.current);
            rfNodeCache.current.clear();
            rfEdgeCache.current.clear();
            prevElementsRef.current.clear();
            initializedRef.current = false;
        };
    }, []);

    return { isJjomMode, hasGraph, graphId: graphInfo?.graphId ?? null, justCreatedGraphRef };
}
