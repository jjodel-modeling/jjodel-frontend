/**
 * Handle positioning — single source of truth for "where the handle ${side}-${i}
 * physically sits on a node".
 *
 * The percentage formula previously lived only inside DynamicHandles.tsx. The
 * inheritance tree connector (useTreeLayout) no longer reads it: since
 * P-2026-12-10-1610 it starts each branch at the handle React Flow measured
 * (handleBounds, through `treeBranchHandleAnchor` in edgeUtils.ts), which is
 * where DynamicHandles drew it, and falls back to the side centre until then.
 *
 * Pure: no DOM, no React, no ReactFlow internals — testable in isolation.
 */
import { getBaseSide, MAX_HANDLES_PER_SIDE, type Side, type NodePosition } from './portDistribution';
import { approachCoordinate, approachEnabled, approachRun } from './approachSideSwitch';

/** Parse a handle id ("top-0", "left-2") into its side and numeric index. */
function parseHandleId(handleId: string): { side: Side; index: number } {
    const side = getBaseSide(handleId);
    const m = handleId.match(/-(\d+)$/);
    const index = m ? parseInt(m[1], 10) : 0;
    return { side, index };
}

/**
 * Active same-role handle IDs on one side of a node, in ascending index order.
 *
 * @deprecated Superseded by computeSideEndpoints + computeSidePositions (cross-role
 * global ordering). No longer referenced; kept to avoid removing verified code —
 * delete in a follow-up cleanup.
 *
 * Mirrors how DynamicHandles derives `sourceHandlesOnSide`/`targetHandlesOnSide`:
 * a handle counts for a role when some edge uses it in that role on this side.
 * The returned arrays are the canonical input for the single-role rank used by
 * computeHandlePercent (rank = indexOf within the matching array).
 */
export function computeSideRoleHandles(
    edges: { source: string; target: string; sourceHandle?: string | null; targetHandle?: string | null }[],
    nodeId: string,
    side: Side,
): { sourceHandles: string[]; targetHandles: string[] } {
    const sourceRoles = new Set<string>();
    const targetRoles = new Set<string>();
    for (const e of edges) {
        if (e.source === nodeId && e.sourceHandle) sourceRoles.add(e.sourceHandle);
        if (e.target === nodeId && e.targetHandle) targetRoles.add(e.targetHandle);
    }
    const sourceHandles: string[] = [];
    const targetHandles: string[] = [];
    for (let i = 0; i < MAX_HANDLES_PER_SIDE; i++) {
        const hid = `${side}-${i}`;
        if (sourceRoles.has(hid)) sourceHandles.push(hid);
        if (targetRoles.has(hid)) targetHandles.push(hid);
    }
    return { sourceHandles, targetHandles };
}

/**
 * Fraction (0..1) along a side at which a handle physically sits.
 *
 * @deprecated Superseded by computeSidePositions (cross-role global ordering with
 * inheritance pinned at center). No longer referenced; kept to avoid removing
 * verified code — delete in a follow-up cleanup.
 *
 * Ported 1:1 from DynamicHandles.tsx:228-242:
 * - both roles active on the side → segregated layout: source in the first half,
 *   target in the second half, indexed by the handle's own numeric index;
 * - a single role active → uniform distribution (rank+1)/(count+1), where rank is
 *   the handle's position among same-role active handles (0.5 when absent).
 */
export function computeHandlePercent(params: {
    handleId: string;
    role: 'source' | 'target';
    hasBothRoles: boolean;
    roleRank: number;
    roleCount: number;
}): number {
    const { handleId, role, hasBothRoles, roleRank, roleCount } = params;
    if (hasBothRoles) {
        const { index } = parseHandleId(handleId);
        const base = (index + 0.5) / (2 * MAX_HANDLES_PER_SIDE);
        return role === 'source' ? base : 0.5 + base;
    }
    return roleCount > 0 && roleRank >= 0
        ? (roleRank + 1) / (roleCount + 1)
        : 0.5;
}

/** Minimal edge shape consumed by the cross-role positioning functions. */
interface EndpointEdge {
    id?: string;
    source: string;
    target: string;
    sourceHandle?: string | null;
    targetHandle?: string | null;
    type?: string | null;
    /** Read for `irSourcePin` / `irTargetPin` only (P-2026-10-03-1920, D-B): where an ELK route meets the side. */
    data?: unknown;
}

/** A pin is a fraction along the side, 0 to 1; anything else is no pin. */
function pinOf(data: unknown, role: 'source' | 'target'): number | undefined {
    const v = (data as { irSourcePin?: unknown; irTargetPin?: unknown } | null | undefined)?.[role === 'source' ? 'irSourcePin' : 'irTargetPin'];
    return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1 ? v : undefined;
}

/**
 * A single active endpoint on one side of a node: the (handleId, role) pair an
 * edge attaches to, tagged with the kind of edge using it. `edgeType` is retained
 * as informational metadata; since S7 it no longer changes positioning —
 * inheritance and references share one geometry-aware order in computeSidePositions.
 */
export interface SideEndpoint {
    handleId: string;            // e.g. 'top-0'
    role: 'source' | 'target';
    edgeType: 'reference' | 'inheritance';
    /** Node at the other end of the edge using this endpoint; drives the
     *  geometry-aware ordering in computeSidePositions. Optional only for
     *  backward-compat of the exported interface — always set by
     *  computeSideEndpoints in practice. */
    oppositeNodeId?: string;
    /** Id of the edge using this endpoint. Identical viewed from either endpoint,
     *  so it is the pair-stable tiebreak in computeSidePositions: the same edge
     *  ranks identically on both facing sides → matched fractions → aligned paths.
     *  Optional only for backward-compat of the exported interface — always set by
     *  computeSideEndpoints in practice. */
    edgeId?: string;
    /**
     * Where the endpoint sits along the side, 0 to 1, when its edge is drawn on an ELK route (P-2026-10-03-1920, D-B):
     * the route's end, written by the IR synthesis on the edge's data. computeSidePositions puts it there.
     */
    pin?: number;
}

/**
 * Own node, and opposite side of the edge behind each endpoint (aligned by index), keyed by
 * the array that computeSideEndpoints returns: what the approach coordinate needs and
 * SideEndpoint does not carry. Kept off the exported interface (P-2026-12-10-1325); an array
 * built elsewhere has no entry and keeps the partner-centre order.
 */
const endpointRoutes = new WeakMap<SideEndpoint[], { ownNodeId: string; oppositeSides: (Side | undefined)[] }>();

/**
 * Slot swaps decided on the drawn paths by routeSlotSwaps (P-2026-12-13-2327), `${edgeId}:${role}`
 * both ways. Written by applyDistribution, read by computeSidePositions; the revision is the memo
 * key DynamicHandles uses to notice a swap that changes no handle id.
 */
const slotSwaps = new Map<string, string>();
let slotSwapRevision = 0;
export function setSlotSwaps(pairs: Array<[string, string]>): number {
    slotSwaps.clear();
    for (const [a, b] of pairs) { slotSwaps.set(a, b); slotSwaps.set(b, a); }
    return ++slotSwapRevision;
}
export function slotSwapsRevision(): number { return slotSwapRevision; }

/**
 * Collect every active endpoint on one side of a node from the current edge set.
 *
 * Shared builder so every caller of computeSidePositions (DynamicHandles for
 * rendering, computeHandlePositionForNode) feeds it the exact same input —
 * otherwise a computed slot would differ from where the handle is drawn. The tree
 * connector reads the drawn handle itself (handleBounds, P-2026-12-10-1610).
 *
 * An endpoint is keyed by `${handleId}:${role}`; its edgeType is read from the
 * edges using it. Per portDistribution bucketing a given (handleId, role) maps to
 * one homogeneous PortGroup, so the type is unambiguous; should a mix ever be seen,
 * inheritance wins (kept deterministic, though edgeType no longer affects position).
 */
export function computeSideEndpoints(
    edges: EndpointEdge[],
    nodeId: string,
    side: Side,
): SideEndpoint[] {
    const byKey = new Map<string, SideEndpoint>();
    const oppositeSides: (Side | undefined)[] = [];
    const note = (handleId: string, role: 'source' | 'target', type: string | null | undefined, oppositeNodeId: string, edgeId: string | undefined, pin: number | undefined, oppositeHandle: string | null | undefined) => {
        const edgeType: SideEndpoint['edgeType'] = type === 'inheritance' ? 'inheritance' : 'reference';
        const key = `${handleId}:${role}`;
        const existing = byKey.get(key);
        if (!existing) {
            const endpoint: SideEndpoint = { handleId, role, edgeType, oppositeNodeId, edgeId, ...(pin !== undefined ? { pin } : {}) };
            byKey.set(key, endpoint);
            oppositeSides.push(oppositeHandle ? getBaseSide(oppositeHandle) : undefined);
        } else if (edgeType === 'inheritance') existing.edgeType = 'inheritance';
    };
    for (const e of edges) {
        if (e.source === nodeId && e.sourceHandle && getBaseSide(e.sourceHandle) === side) {
            note(e.sourceHandle, 'source', e.type, e.target, e.id, pinOf(e.data, 'source'), e.targetHandle);
        }
        if (e.target === nodeId && e.targetHandle && getBaseSide(e.targetHandle) === side) {
            note(e.targetHandle, 'target', e.type, e.source, e.id, pinOf(e.data, 'target'), e.sourceHandle);
        }
    }
    const endpoints = Array.from(byKey.values());
    if (endpoints.length > 0) endpointRoutes.set(endpoints, { ownNodeId: nodeId, oppositeSides });
    return endpoints;
}

/**
 * Cross-role global ordering for one side.
 *
 * All endpoints on a side — source and target, reference and inheritance alike —
 * are placed in a single geometry-aware pass, so the side reads as one balanced
 * strip instead of two role-segregated halves:
 *
 * - every endpoint is ordered by byGeometry (the opposite/parent centroid along the
 *   side axis) and distributed uniformly at (k+1)/(N+1);
 * - inheritance no longer owns the center (S7): it takes its geometric slot like any
 *   reference. A side carrying only inheritance still yields 0.5 (N=1), but when
 *   references share the side the generalization sorts by its parent's centroid, so
 *   its lateral tree bus stops crossing references between the center and the parent.
 *
 * The dense bidirectional case (e.g. Families.ecore Member.left, 4 source + 4 target
 * = 8 endpoints) is the same uniform distribution.
 *
 * Collision-freedom is by construction: N endpoints on N distinct uniform slots.
 *
 * Determinism: byGeometry falls back to a pair-stable edge-id tiebreak, then to
 * (role, handle index), so equal or absent centroids stay deterministic — preserving
 * the anti-crossing spatial sort that portDistribution encoded in the handle indices.
 *
 * Returns a map keyed by `${handleId}:${role}` (top-0/source and top-0/target are
 * distinct ReactFlow entities and may sit at different positions). Inactive handles
 * are absent from the map; callers fall back to 0.5.
 */
export function computeSidePositions(
    endpoints: SideEndpoint[],
    nodePositions?: Map<string, NodePosition>,
): Map<string, number> {
    const result = new Map<string, number>();
    const N = endpoints.length;
    if (N === 0) return result;

    // Side axis: left/right order references by the opposite centroid's Y,
    // top/bottom by X. The side is read from the handle ids (every endpoint on
    // one call shares a side).
    const side = parseHandleId(endpoints[0].handleId).side;
    const useY = side === 'left' || side === 'right';
    const oppositeCoord = (e: SideEndpoint): number | undefined => {
        if (!nodePositions || !e.oppositeNodeId) return undefined;
        const p = nodePositions.get(e.oppositeNodeId);
        if (!p) return undefined;
        return useY ? p.centerY : p.centerX;
    };

    // Role-primary order: deterministic fallback for degenerate inputs that carry
    // no geometry (missing centroid) or no edge id.
    const bySortKey = (a: SideEndpoint, b: SideEndpoint) => {
        const ra = a.role === 'source' ? 0 : 1;
        const rb = b.role === 'source' ? 0 : 1;
        if (ra !== rb) return ra - rb;
        return parseHandleId(a.handleId).index - parseHandleId(b.handleId).index;
    };

    // Pair-stable tiebreak for references when the opposite centroid ties — i.e. the
    // two endpoints share the same opposite node (a bidirectional pair, or two edges
    // to the same node). The edge id is identical viewed from either endpoint, so the
    // same edge ranks identically on BOTH facing sides → matched fractions → aligned
    // (straight/parallel) paths. This replaces the old role-primary tiebreak, which
    // ordered source-before-target on each side and therefore inverted the matched
    // edge across the two facing sides, producing the diagonal jog (defects 2 & 3).
    // A non-self-loop edge contributes at most one endpoint per side, so the ids are
    // distinct here; when an id is absent (degenerate input) we fall back to
    // bySortKey (the degenerate no-position fallback).
    const byPairStable = (a: SideEndpoint, b: SideEndpoint) => {
        if (a.edgeId && b.edgeId && a.edgeId !== b.edgeId) return a.edgeId < b.edgeId ? -1 : 1;
        return bySortKey(a, b);
    };

    // Geometry-aware order for every endpoint (references and inheritance):
    // opposite/parent centroid first, then the pair-stable tiebreak. A missing or
    // equal centroid falls to byPairStable.
    // P-2026-12-10-1325: a reference whose route detours around a third node is ordered by
    // its approach coordinate (the corridor it arrives from), not by the partner centre.
    // Direct routes, inheritance and endpoints without route data keep the partner centre.
    // P-2026-12-10-2010 (rule KN): a reference whose route has a run parallel to this side,
    // direct or detour, is keyed by where that run ends. A run that ends beyond the own side's
    // extent puts the end into a band at that end of the side, ordered by turn depth with the
    // shallowest end outermost, so the runs nest instead of crossing. The key is the tuple
    // (band, value): band -1 low, 0 none, 1 high.
    const routes = nodePositions && approachEnabled(nodePositions) ? endpointRoutes.get(endpoints) : undefined;
    let coordOf = oppositeCoord;
    const band = new Map<SideEndpoint, number>();
    // P-2026-12-11-1050: band 0 ends that tie on `run.far` are ordered by depth, so the
    // run that turns away first stays inner. Ascending below the centre, descending above.
    const tieDepth = new Map<SideEndpoint, number>();
    if (nodePositions && routes) {
        const coord = new Map<SideEndpoint, number | undefined>();
        const own = nodePositions.get(routes.ownNodeId);
        endpoints.forEach((e, i) => {
            const oppositeSide = routes.oppositeSides[i];
            const run = oppositeSide && e.oppositeNodeId && e.edgeType !== 'inheritance'
                ? approachRun(nodePositions, e.role, routes.ownNodeId, side, e.oppositeNodeId, oppositeSide)
                : undefined;
            if (run && own) {
                const centre = useY ? own.centerY : own.centerX;
                const halfExtent = (useY ? own.height ?? 0 : own.width ?? 0) / 2;
                if (run.far < centre - halfExtent) {
                    band.set(e, -1);
                    coord.set(e, run.depth);
                } else if (run.far > centre + halfExtent) {
                    band.set(e, 1);
                    coord.set(e, -run.depth);
                } else {
                    coord.set(e, run.far);
                    if (run.far !== centre) tieDepth.set(e, run.far < centre ? run.depth : -run.depth);
                }
                return;
            }
            const approach = oppositeSide && e.oppositeNodeId && e.edgeType !== 'inheritance'
                ? approachCoordinate(nodePositions, e.role, routes.ownNodeId, side, e.oppositeNodeId, oppositeSide)
                : undefined;
            coord.set(e, approach ?? oppositeCoord(e));
        });
        coordOf = (e: SideEndpoint) => coord.get(e);
    }
    // P-2026-12-10-1610: two endpoints that tie on the partner centre share the partner.
    // They are ordered by where each one ends on it, projected on this side's axis: a
    // right-side end counts as the partner's right edge, a bottom-side end as its
    // centre on a horizontal axis. Facing pairs project equal and keep byPairStable.
    const info = nodePositions ? endpointRoutes.get(endpoints) : undefined;
    const indexOf = info ? new Map(endpoints.map((e, i) => [e, i] as const)) : undefined;
    const proj = (e: SideEndpoint): number | undefined => {
        if (!info || !indexOf || !nodePositions || !e.oppositeNodeId) return undefined;
        const p = nodePositions.get(e.oppositeNodeId);
        const partnerSide = info.oppositeSides[indexOf.get(e) ?? -1];
        if (!p || !partnerSide) return undefined;
        if (useY) {
            return partnerSide === 'top' ? p.centerY - (p.height ?? 0) / 2
                : partnerSide === 'bottom' ? p.centerY + (p.height ?? 0) / 2
                : p.centerY;
        }
        return partnerSide === 'left' ? p.centerX - (p.width ?? 0) / 2
            : partnerSide === 'right' ? p.centerX + (p.width ?? 0) / 2
            : p.centerX;
    };
    const byGeometry = (a: SideEndpoint, b: SideEndpoint) => {
        const ca = coordOf(a);
        const cb = coordOf(b);
        if (ca !== undefined && cb !== undefined) {
            const ba = band.get(a) ?? 0;
            const bb = band.get(b) ?? 0;
            if (ba !== bb) return ba - bb;
            if (ca !== cb) return ca - cb;
            const da = tieDepth.get(a);
            const db = tieDepth.get(b);
            if (da !== undefined && db !== undefined && da !== db) return da - db;
        }
        if (ca !== undefined && ca === cb) {
            const pa = proj(a);
            const pb = proj(b);
            if (pa !== undefined && pb !== undefined && pa !== pb) return pa - pb;
        }
        return byPairStable(a, b);
    };

    const key = (e: SideEndpoint) => `${e.handleId}:${e.role}`;

    // S7: inheritance and references share ONE geometry-aware order (byGeometry:
    // opposite/parent centroid → pair-stable edge id → role/index fallback) with a
    // uniform (k+1)/(N+1) distribution. Inheritance no longer owns the center — a
    // side with only inheritance still lands at 0.5 (N=1), but when references share
    // the side the generalization takes its geometric slot by the parent's centroid,
    // so its lateral tree bus no longer crosses references between the center and the
    // parent. Collision-free by construction (N distinct slots). With no positions the
    // order degrades to byPairStable → bySortKey, unchanged from before.
    const ordered = [...endpoints].sort(byGeometry);
    ordered.forEach((e, k) => result.set(key(e), (k + 1) / (N + 1)));
    // P-2026-12-13-2327: two ends of this side whose drawn paths cross next to the node trade slots.
    if (slotSwaps.size > 0) {
        const byEdge = new Map<string, SideEndpoint>();
        for (const e of endpoints) if (e.edgeId) byEdge.set(`${e.edgeId}:${e.role}`, e);
        const seen = new Set<string>();
        for (const [k, e] of byEdge) {
            const o = slotSwaps.get(k);
            if (!o || seen.has(k)) continue;
            const f = byEdge.get(o);
            if (!f) continue;
            seen.add(k); seen.add(o);
            const a = result.get(key(e))!, b = result.get(key(f))!;
            result.set(key(e), b); result.set(key(f), a);
        }
    }
    // D-B (P-2026-10-03-1920): an endpoint drawn on an ELK route sits where the route meets the side; every other one
    // keeps the slot above. After a toolbar Auto layout every routed end of a side is pinned, so they do not meet.
    for (const e of endpoints) if (e.pin !== undefined) result.set(key(e), e.pin);

    return result;
}

/**
 * Physical position (canvas coordinates) of `handleId` on a node.
 *
 * Callers MUST build the side's endpoints with computeSideEndpoints and pass the
 * same `nodePositions` map DynamicHandles uses — otherwise they resolve to a
 * different fraction than the handle drawn there. useTreeLayout no longer calls
 * this: since P-2026-12-10-1610 it reads the measured handle from React Flow's
 * handleBounds through `treeBranchHandleAnchor` (edgeUtils.ts), so a branch
 * starts where the dot is drawn.
 */
export function computeHandlePositionForNode(params: {
    edges: EndpointEdge[];
    nodeId: string;
    nodeX: number;
    nodeY: number;
    nodeWidth: number;
    nodeHeight: number;
    handleId: string;
    role: 'source' | 'target';
    /** Centroid map for the geometry-aware ordering — must be the SAME map
     *  DynamicHandles feeds computeSidePositions, or the tree branch lands at a
     *  different fraction than the drawn handle (S7 threading). */
    nodePositions?: Map<string, NodePosition>;
}): { x: number; y: number } {
    const { edges, nodeId, nodeX, nodeY, nodeWidth, nodeHeight, handleId, role, nodePositions } = params;
    const { side } = parseHandleId(handleId);
    const positions = computeSidePositions(computeSideEndpoints(edges, nodeId, side), nodePositions);
    const percent = positions.get(`${handleId}:${role}`) ?? 0.5;

    // top/bottom: percent maps to X; left/right: percent maps to Y
    // (mirrors DynamicHandles' positionProp).
    const x = side === 'right' ? nodeX + nodeWidth
        : side === 'left' ? nodeX
        : nodeX + percent * nodeWidth;
    const y = side === 'bottom' ? nodeY + nodeHeight
        : side === 'top' ? nodeY
        : nodeY + percent * nodeHeight;
    return { x, y };
}
