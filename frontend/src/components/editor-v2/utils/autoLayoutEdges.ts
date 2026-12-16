// The edges after the toolbar Auto layout (P-2026-12-13-2021): which edges the layout owns, which sides they take,
// and what is left in the session store of ELK's routes. Called by EditorV2.handleAutoLayout (full branch).
import type { Edge } from '@xyflow/react';
import type { AnchorConfig } from '../types';
import { computeGeometricAnchorsForAllEdges } from '../hooks/useAutoAnchor';
import { setElkRoutes, type ElkRoute } from './elkLayout';

type Rect = { x: number; y: number; width: number; height: number; centerX: number; centerY: number };
type Sides = { sourceHandle: string; targetHandle: string };

export interface AutoLayoutEdgePlan {
    /** The edges the layout owns: neither end pinned. */
    unpinned: Set<string>;
    /** The routes left in the store for the renderer to draw. */
    routed: Map<string, ElkRoute>;
    /** The side pair of every owned edge that has one. */
    sides: Map<string, Sides>;
}

/** A viewpoint derived with a layout profile (its DERIVED_LAYOUT_KEY value): a JSON object. */
export function isDerivedLayout(stored: unknown): boolean {
    if (typeof stored !== 'string') return false;
    try {
        const p = JSON.parse(stored);
        return typeof p === 'object' && p !== null;
    } catch {
        return false;
    }
}

/**
 * Plans the edges of a full auto-layout and writes the route store for every edge of the canvas.
 * Option A (P-2026-12-13-2021): ELK places the nodes, the router draws every edge, so the canvas after a layout is the
 * one a drag gives: no route is stored (a route left by an earlier layout is cleared too) and the sides come from
 * geometry on the placed rects. A derived IR notation (`derived`) keeps ELK's routes and their sides, as before.
 */
export function planAutoLayoutEdges(
    edges: Edge[],
    rects: Map<string, Rect>,
    routes: Map<string, ElkRoute>,
    opts: { derived: boolean },
): AutoLayoutEdgePlan {
    const unpinnedEdges = edges.filter(e => {
        const d = e.data as { sourceAnchor?: AnchorConfig; targetAnchor?: AnchorConfig } | undefined;
        return d?.sourceAnchor?.mode !== 'pinned' && d?.targetAnchor?.mode !== 'pinned';
    });
    const routed = new Map<string, ElkRoute>();
    if (opts.derived) for (const e of unpinnedEdges) {
        const r = routes.get(e.id);
        const wps = (e.data as { waypoints?: unknown } | undefined)?.waypoints;
        if (r && !(Array.isArray(wps) && wps.length > 0)) routed.set(e.id, r);
    }
    setElkRoutes(edges.map(e => e.id), routed);
    const geometric = computeGeometricAnchorsForAllEdges(unpinnedEdges.filter(e => !routed.has(e.id)), rects);
    const sides = new Map<string, Sides>();
    for (const e of unpinnedEdges) {
        const route = routed.get(e.id);
        const a = route ? { sourceHandle: route.sourceSide, targetHandle: route.targetSide } : geometric.get(e.id);
        if (a) sides.set(e.id, a);
    }
    return { unpinned: new Set(unpinnedEdges.map(e => e.id)), routed, sides };
}

/** The planned sides on the edges, index 0 (applyDistribution re-indexes); a side change drops manual waypoints. */
export function applyAutoLayoutSides(eds: Edge[], plan: AutoLayoutEdgePlan): Edge[] {
    return eds.map(edge => {
        if (!plan.unpinned.has(edge.id)) return edge;
        const a = plan.sides.get(edge.id);
        if (!a) return edge;
        const sidesChanged = edge.sourceHandle?.split('-')[0] !== a.sourceHandle || edge.targetHandle?.split('-')[0] !== a.targetHandle;
        return {
            ...edge,
            sourceHandle: `${a.sourceHandle}-0`,
            targetHandle: `${a.targetHandle}-0`,
            data: {
                ...edge.data,
                sourceAnchor: { mode: 'auto', side: a.sourceHandle } as AnchorConfig,
                targetAnchor: { mode: 'auto', side: a.targetHandle } as AnchorConfig,
                ...(sidesChanged ? { waypoints: [] } : {}),
            },
        };
    });
}
