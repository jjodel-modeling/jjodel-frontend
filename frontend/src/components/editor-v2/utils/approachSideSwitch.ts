/**
 * Approach coordinate of an edge end, and the target-side switch toward the corridor
 * (P-2026-12-10-1325; evidence in docs/discovery/discovery_2026-12-10_port_approach_order.md
 * §5, §6.2 and §11).
 *
 * When the straight Manhattan route between the two side centres of an edge is blocked by
 * a third node, the edge takes a detour, and its last run before an end lies on a corridor.
 * The coordinate of that run along the side axis (x for a top/bottom side, y for a
 * left/right one) is the end's approach coordinate. `computeSidePositions` orders the slots
 * of a side by it, so the edge lands at the end of the side it arrives from instead of the
 * end its partner's centre points to. For a direct edge there is no detour and the order
 * stays the partner centre, unchanged.
 *
 * `distributeWithApproachSwitch` runs the port distribution, then moves a target end whose
 * corridor lies outside the target's extent onto the side facing that corridor, then runs
 * the distribution again. The switch reads the sides AFTER the capacity spill
 * (portDistribution STEP 2bis): a switch decided before the spill regresses (§11).
 *
 * Pure: no React, no store. The side centre is computed here rather than imported from
 * edgeRouting, because edgeUtils imports this module and edgeRouting imports edgeUtils.
 */
import { avoidNodeRects, computeManhattanPath, parsePathPoints, pathBlockingRects } from './edgeUtils';
import {
    computePortDistribution,
    getBaseSide,
    sideCapacity,
    MAX_HANDLES_PER_SIDE,
    type EdgeMinimal,
    type NodePosition,
    type Side,
} from './portDistribution';

type Pt = { x: number; y: number };
type Box = { x: number; y: number; width: number; height: number };
type Positions = Map<string, NodePosition>;

/**
 * Same value as `avoidNodeRects`' AVOID_MAX_RECTS. Above it `avoidNodeRects` still routes detours
 * (A* on a local set, P-2026-12-11-1935), but the approach passes (KN, switch, swap) stay off:
 * there they cost more and add crossings (discovery_2026-12-11_avoid_above_cap.md H6).
 */
const MAX_OBSTACLES = 10;

function boxOf(p: NodePosition | undefined): Box | undefined {
    if (!p || typeof p.width !== 'number' || !(p.width > 0) || typeof p.height !== 'number' || !(p.height > 0)) return undefined;
    return { x: p.centerX - p.width / 2, y: p.centerY - p.height / 2, width: p.width, height: p.height };
}

/** Mirrors `edgeRouting.sideCentre`. */
function sideCentre(r: Box, side: Side): Pt {
    switch (side) {
        case 'top': return { x: r.x + r.width / 2, y: r.y };
        case 'bottom': return { x: r.x + r.width / 2, y: r.y + r.height };
        case 'left': return { x: r.x, y: r.y + r.height / 2 };
        case 'right': return { x: r.x + r.width, y: r.y + r.height / 2 };
    }
}

const isVertical = (side: Side) => side === 'top' || side === 'bottom';

type NodeBox = { box: Box; key: string };
type Geometry = {
    obstacles: Box[] | null;
    signature: string;
    /** Sized boxes by node id (empty above the cap). */
    nodes: Map<string, NodeBox>;
    /** Per-map memo of `approachCoordinate`. */
    approaches: Map<string, number | undefined>;
    /** Per-map memo of `approachRun`. */
    runs: Map<string, ApproachRun | undefined>;
};
type Route = { blocked: boolean; routed: Pt[] | null };

const boxKey = (b: Box) => `${b.x},${b.y},${b.width},${b.height}`;

/** Per positions map: the sized boxes (null above the cap), by id, and their order-free signature. */
const geometryCache = new WeakMap<Positions, Geometry>();
/** Shared geometry above the cap: no obstacles, so `approachCoordinate` returns before touching its maps. */
const NO_GEOMETRY: Geometry = { obstacles: null, signature: '', nodes: new Map(), approaches: new Map(), runs: new Map() };

function geometryOf(pos: Positions): Geometry {
    let g = geometryCache.get(pos);
    if (!g && pos.size > MAX_OBSTACLES) {
        // Above the cap nothing is routed: count the sized nodes without building their boxes.
        let sized = 0;
        for (const p of pos.values()) if (boxOf(p) && ++sized > MAX_OBSTACLES) break;
        if (sized > MAX_OBSTACLES) {
            g = NO_GEOMETRY;
            geometryCache.set(pos, g);
        }
    }
    if (!g) {
        const nodes = new Map<string, NodeBox>();
        for (const [id, p] of pos) {
            const b = boxOf(p);
            if (!b) continue;
            nodes.set(id, { box: b, key: boxKey(b) });
            if (nodes.size > MAX_OBSTACLES) break;
        }
        g = nodes.size > MAX_OBSTACLES
            ? NO_GEOMETRY
            : {
                obstacles: [...nodes.values()].map(n => n.box),
                signature: [...nodes.values()].map(n => n.key).sort().join(';'),
                nodes,
                approaches: new Map(),
                runs: new Map(),
            };
        geometryCache.set(pos, g);
    }
    return g;
}

/**
 * Routes by geometry (obstacle signature, both boxes, both sides), shared by every map with
 * the same geometry: DynamicHandles builds one map per node, the lanes and the switch another.
 * Bounded; cleared whole when full. The cached points are read only.
 */
const routeCache = new Map<string, Route>();
const ROUTE_CACHE_MAX = 4096;

/** Straight Manhattan route between two side centres. */
function straightRoute(src: Box, ss: Side, tgt: Box, ts: Side): Pt[] {
    const a = sideCentre(src, ss);
    const b = sideCentre(tgt, ts);
    return parsePathPoints(computeManhattanPath(a.x, a.y, ss, b.x, b.y, ts));
}

/**
 * The route of an edge over the obstacles: the straight route when it is not blocked; when it
 * is, the avoided route, or null when avoidance cannot help.
 */
function routeOf(g: Geometry & { obstacles: Box[] }, src: NodeBox, ss: Side, tgt: NodeBox, ts: Side): Route {
    const key = `${g.signature}|${src.key}|${ss}|${tgt.key}|${ts}`;
    const hit = routeCache.get(key);
    if (hit) return hit;
    const raw = straightRoute(src.box, ss, tgt.box, ts);
    let route: Route;
    if (raw.length < 2 || pathBlockingRects(raw, g.obstacles).length === 0) route = { blocked: false, routed: raw };
    else {
        const avoided = avoidNodeRects(raw, g.obstacles);
        route = { blocked: true, routed: avoided === raw ? null : avoided };
    }
    if (routeCache.size >= ROUTE_CACHE_MAX) routeCache.clear();
    routeCache.set(key, route);
    return route;
}

/** The detour of an edge, or undefined for a direct route or a failed avoidance. */
function detourOf(g: Geometry & { obstacles: Box[] }, src: NodeBox, ss: Side, tgt: NodeBox, ts: Side): Pt[] | undefined {
    const r = routeOf(g, src, ss, tgt, ts);
    return r.blocked && r.routed && r.routed.length >= 3 ? r.routed : undefined;
}

/** True when an approach coordinate can exist on this map: at most MAX_OBSTACLES sized nodes. */
export function approachEnabled(nodePositions: Positions): boolean {
    return geometryOf(nodePositions).obstacles !== null;
}

/**
 * Approach coordinate of one end of an edge: x of the last vertical run before a top/bottom
 * side, y of the last horizontal run before a left/right side. Undefined for a self-loop, an
 * unsized end, more than MAX_OBSTACLES sized nodes, or a direct (unblocked) route; callers
 * then keep the partner centre.
 */
export function approachCoordinate(
    nodePositions: Positions,
    role: 'source' | 'target',
    ownNodeId: string,
    ownSide: Side,
    oppositeNodeId: string,
    oppositeSide: Side,
): number | undefined {
    if (ownNodeId === oppositeNodeId) return undefined;
    const g = geometryOf(nodePositions);
    if (!g.obstacles) return undefined;
    const memo = `${role}|${ownNodeId}|${ownSide}|${oppositeNodeId}|${oppositeSide}`;
    if (g.approaches.has(memo)) return g.approaches.get(memo);
    let value: number | undefined;
    const own = g.nodes.get(ownNodeId);
    const opp = g.nodes.get(oppositeNodeId);
    if (own && opp) {
        const geo = g as Geometry & { obstacles: Box[] };
        const routed = role === 'source'
            ? detourOf(geo, own, ownSide, opp, oppositeSide)
            : detourOf(geo, opp, oppositeSide, own, ownSide);
        if (routed) {
            const p = role === 'source' ? routed[2] : routed[routed.length - 3];
            value = isVertical(ownSide) ? p.x : p.y;
        }
    }
    g.approaches.set(memo, value);
    return value;
}

/** The run of one end parallel to its own side: where it ends on the side's axis, and how far from the side. */
export type ApproachRun = { far: number; depth: number };

/**
 * P-2026-12-10-2010: the run parallel to the own side of one end, read on the route between
 * side centres for direct and detour routes alike. `far` is where that run ends on the side's
 * axis (x for top/bottom, y for left/right), `depth` the length of the perpendicular stub
 * before it. Undefined for a self-loop, an unsized end, more than MAX_OBSTACLES sized nodes,
 * a failed avoidance or a route of fewer than 3 points; callers then keep their order.
 */
export function approachRun(
    nodePositions: Positions,
    role: 'source' | 'target',
    ownNodeId: string,
    ownSide: Side,
    oppositeNodeId: string,
    oppositeSide: Side,
): ApproachRun | undefined {
    if (ownNodeId === oppositeNodeId) return undefined;
    const g = geometryOf(nodePositions);
    if (!g.obstacles) return undefined;
    const memo = `${role}|${ownNodeId}|${ownSide}|${oppositeNodeId}|${oppositeSide}`;
    if (g.runs.has(memo)) return g.runs.get(memo);
    let value: ApproachRun | undefined;
    const own = g.nodes.get(ownNodeId);
    const opp = g.nodes.get(oppositeNodeId);
    if (own && opp) {
        const geo = g as Geometry & { obstacles: Box[] };
        const routed = (role === 'source'
            ? routeOf(geo, own, ownSide, opp, oppositeSide)
            : routeOf(geo, opp, oppositeSide, own, ownSide)).routed;
        if (routed && routed.length >= 3) {
            const n = routed.length;
            const [p0, p1, p2] = role === 'source' ? [routed[0], routed[1], routed[2]] : [routed[n - 1], routed[n - 2], routed[n - 3]];
            value = isVertical(ownSide)
                ? { far: p2.x, depth: Math.abs(p1.y - p0.y) }
                : { far: p2.y, depth: Math.abs(p1.x - p0.x) };
        }
    }
    g.runs.set(memo, value);
    return value;
}

type SwitchEdge = EdgeMinimal & { data?: unknown };

/** An end drawn by something other than the Manhattan route: user waypoints or an ELK pin. */
function hasOwnRoute(data: unknown): boolean {
    const d = data as { waypoints?: unknown; irSourcePin?: unknown; irTargetPin?: unknown } | null | undefined;
    if (!d) return false;
    return (Array.isArray(d.waypoints) && d.waypoints.length > 0) || d.irSourcePin !== undefined || d.irTargetPin !== undefined;
}

/**
 * Target ends to move onto the side facing their corridor, read on distributed (post-spill)
 * edges. A reference target end moves when its detour's corridor lies outside the target's
 * extent along its side, the straight route to the facing side needs fewer points than the
 * detour, and the facing side has room. Inheritance, self-loops, pinned targets and edges with
 * their own route never move. Edges are read in id order, so the result does not depend on
 * the input order.
 */
export function approachSideSwitches(edges: SwitchEdge[], nodePositions?: Positions): Map<string, Side> {
    const out = new Map<string, Side>();
    if (!nodePositions) return out;
    const g = geometryOf(nodePositions);
    if (!g.obstacles) return out;
    const geo = g as Geometry & { obstacles: Box[] };

    const occupancy = new Map<string, number>();
    const pool = new Map<string, number>();
    const bump = (map: Map<string, number>, key: string, d: number) => map.set(key, (map.get(key) ?? 0) + d);
    for (const e of edges) {
        const ss = getBaseSide(e.sourceHandle);
        const ts = getBaseSide(e.targetHandle);
        bump(occupancy, `${e.source}:${ss}`, 1);
        bump(occupancy, `${e.target}:${ts}`, 1);
        bump(pool, `${e.source}:${ss}:source`, 1);
        bump(pool, `${e.target}:${ts}:target`, 1);
    }

    const ordered = [...edges].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    for (const e of ordered) {
        if (e.type === 'inheritance' || e.source === e.target || e.targetPinned || hasOwnRoute(e.data)) continue;
        const src = geo.nodes.get(e.source);
        const tgt = geo.nodes.get(e.target);
        if (!src || !tgt) continue;
        const ss = getBaseSide(e.sourceHandle);
        const ts = getBaseSide(e.targetHandle);
        const detour = detourOf(geo, src, ss, tgt, ts);
        if (!detour) continue;
        const p = detour[detour.length - 3];
        const k = isVertical(ts) ? p.x : p.y;
        const tb = tgt.box;
        const alt: Side | undefined = isVertical(ts)
            ? (k > tb.x + tb.width ? 'right' : k < tb.x ? 'left' : undefined)
            : (k > tb.y + tb.height ? 'bottom' : k < tb.y ? 'top' : undefined);
        if (!alt) continue;

        const next = routeOf(geo, src, ss, tgt, alt).routed;
        if (!next) continue; // the facing side cannot be reached cleanly either
        if (next.length >= detour.length) continue;

        const size = nodePositions.get(e.target);
        if ((occupancy.get(`${e.target}:${alt}`) ?? 0) + 1 > sideCapacity(alt, size)) continue;
        if ((pool.get(`${e.target}:${alt}:target`) ?? 0) + 1 > MAX_HANDLES_PER_SIDE) continue;
        bump(occupancy, `${e.target}:${ts}`, -1);
        bump(occupancy, `${e.target}:${alt}`, 1);
        bump(pool, `${e.target}:${ts}:target`, -1);
        bump(pool, `${e.target}:${alt}:target`, 1);
        out.set(e.id, alt);
    }
    return out;
}

/**
 * Node-local side swap (P-2026-12-10-2250). Two reference ends on different sides of a shared
 * node whose pass-1 routes cross within SWAP_SEGS segments of that node on both routes, or
 * overlap collinearly within SWAP_OVERLAP_SEGS, trade sides on that node. The swap is kept only
 * when the pair's conflicts (with each other and with every other route) strictly drop. At most
 * one pair per node and SWAP_MAX_TRIALS re-routes per run, in node-id order; pinned ends and
 * edges with their own route are left alone.
 */
const SWAP_SEGS = 2;
const SWAP_OVERLAP_SEGS = 3;
const SWAP_MIN_OVERLAP = 8;
const SWAP_MAX_TRIALS = 4;
type End = 'source' | 'target';
const horiz = (a: Pt, b: Pt) => Math.abs(a.y - b.y) < 0.5;
/** Segment index counted from the end at `end` (1 = the stub). */
const fromEnd = (i: number, len: number, end: End) => (end === 'source' ? i : len - i);
function pairConflicts(a: Pt[], b: Pt[], onEach?: (i: number, j: number, overlap: boolean) => void): number {
    let n = 0;
    for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) {
        const a0 = a[i - 1], a1 = a[i], b0 = b[j - 1], b1 = b[j];
        const aH = horiz(a0, a1), bH = horiz(b0, b1);
        if (aH !== bH) {
            const [h0, h1, v0, v1] = aH ? [a0, a1, b0, b1] : [b0, b1, a0, a1];
            const x = v0.x, y = h0.y;
            if (x > Math.min(h0.x, h1.x) + 0.5 && x < Math.max(h0.x, h1.x) - 0.5 &&
                y > Math.min(v0.y, v1.y) + 0.5 && y < Math.max(v0.y, v1.y) - 0.5) { n++; onEach?.(i, j, false); }
            continue;
        }
        if (!onEach) continue;
        if (aH ? Math.abs(a0.y - b0.y) >= 0.5 : Math.abs(a0.x - b0.x) >= 0.5) continue;
        const lo = Math.max(aH ? Math.min(a0.x, a1.x) : Math.min(a0.y, a1.y), aH ? Math.min(b0.x, b1.x) : Math.min(b0.y, b1.y));
        const hi = Math.min(aH ? Math.max(a0.x, a1.x) : Math.max(a0.y, a1.y), aH ? Math.max(b0.x, b1.x) : Math.max(b0.y, b1.y));
        if (hi - lo >= SWAP_MIN_OVERLAP) onEach(i, j, true);
    }
    return n;
}
export function nodeLocalSideSwaps(edges: SwitchEdge[], nodePositions?: Positions): Map<string, { source?: Side; target?: Side }> {
    const out = new Map<string, { source?: Side; target?: Side }>();
    if (!nodePositions) return out;
    const g = geometryOf(nodePositions);
    if (!g.obstacles) return out;
    const geo = g as Geometry & { obstacles: Box[] };
    const sides = new Map<string, { source: Side; target: Side }>();
    const routes = new Map<string, Pt[]>();
    const eligible: SwitchEdge[] = [];
    const routeFor = (e: SwitchEdge, ss: Side, ts: Side) => routeOf(geo, geo.nodes.get(e.source)!, ss, geo.nodes.get(e.target)!, ts).routed;
    for (const e of [...edges].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
        if (e.type === 'inheritance' || e.source === e.target || hasOwnRoute(e.data)) continue;
        if (!geo.nodes.get(e.source) || !geo.nodes.get(e.target)) continue;
        const s = { source: getBaseSide(e.sourceHandle), target: getBaseSide(e.targetHandle) };
        const r = routeFor(e, s.source, s.target);
        if (!r || r.length < 2) continue;
        sides.set(e.id, s); routes.set(e.id, r); eligible.push(e);
    }
    const pinned = (e: SwitchEdge, end: End) => (end === 'source' ? e.sourcePinned : e.targetPinned);
    type Pair = { node: string; a: SwitchEdge; b: SwitchEdge; endA: End; endB: End };
    const pairs: Pair[] = [];
    for (let i = 0; i < eligible.length; i++) for (let j = i + 1; j < eligible.length; j++) {
        const a = eligible[i], b = eligible[j];
        for (const node of [a.source, a.target]) {
            if (node !== b.source && node !== b.target) continue;
            const endA: End = a.source === node ? 'source' : 'target', endB: End = b.source === node ? 'source' : 'target';
            if (sides.get(a.id)![endA] === sides.get(b.id)![endB] || pinned(a, endA) || pinned(b, endB)) continue;
            const ra = routes.get(a.id)!, rb = routes.get(b.id)!;
            let hit = false;
            pairConflicts(ra, rb, (si, sj, overlap) => {
                const lim = overlap ? SWAP_OVERLAP_SEGS : SWAP_SEGS;
                if (fromEnd(si, ra.length, endA) <= lim && fromEnd(sj, rb.length, endB) <= lim) hit = true;
            });
            if (hit) pairs.push({ node, a, b, endA, endB });
        }
    }
    pairs.sort((x, y) => (x.node < y.node ? -1 : x.node > y.node ? 1 : 0));
    const score = (ra: Pt[], rb: Pt[], ia: string, ib: string) => {
        // Crossings and overlaps of the pair with each other: one callback per conflict.
        let s = 0;
        pairConflicts(ra, rb, () => { s++; });
        for (const [id, rc] of routes) if (id !== ia && id !== ib) s += pairConflicts(ra, rc) + pairConflicts(rb, rc);
        return s;
    };
    const done = new Set<string>();
    let trials = 0;
    for (const p of pairs) {
        if (trials >= SWAP_MAX_TRIALS) break;
        if (done.has(p.node) || out.has(p.a.id) || out.has(p.b.id)) continue;
        done.add(p.node);
        const sa = sides.get(p.a.id)!, sb = sides.get(p.b.id)!;
        const na = { ...sa, [p.endA]: sb[p.endB] }, nb = { ...sb, [p.endB]: sa[p.endA] };
        const ra2 = routeFor(p.a, na.source, na.target), rb2 = routeFor(p.b, nb.source, nb.target);
        trials++;
        if (!ra2 || !rb2 || ra2.length < 2 || rb2.length < 2) continue;
        const before = score(routes.get(p.a.id)!, routes.get(p.b.id)!, p.a.id, p.b.id);
        const after = score(ra2, rb2, p.a.id, p.b.id);
        if (after >= before) continue;
        sides.set(p.a.id, na); sides.set(p.b.id, nb); routes.set(p.a.id, ra2); routes.set(p.b.id, rb2);
        out.set(p.a.id, { [p.endA]: na[p.endA] }); out.set(p.b.id, { [p.endB]: nb[p.endB] });
    }
    return out;
}

/**
 * `computePortDistribution`, then the target-side switch on its output, then a second
 * distribution only when something switched. With no switch the first result is returned
 * as is, so a scene without detours is distributed exactly as before. Then the node-local
 * side swap (`nodeLocalSideSwaps`) on the current sides, and one more distribution only
 * when a pair swapped.
 */
export function distributeWithApproachSwitch<E extends SwitchEdge>(
    edges: E[],
    nodeIds: string[],
    nodePositions?: Positions,
): ReturnType<typeof computePortDistribution> {
    const first = computePortDistribution(edges, nodeIds, nodePositions);
    if (!nodePositions || !approachEnabled(nodePositions)) return first;
    const distributed = edges.map(e => {
        const h = first.edgeHandles.get(e.id);
        return h ? { ...e, ...h } : e;
    });
    const switches = approachSideSwitches(distributed, nodePositions);
    let result = first;
    let current = distributed;
    if (switches.size > 0) {
        const second = distributed.map(e => {
            const side = switches.get(e.id);
            return side ? { ...e, targetHandle: side } : e;
        });
        result = computePortDistribution(second, nodeIds, nodePositions);
        current = second.map(e => { const h = result.edgeHandles.get(e.id); return h ? { ...e, ...h } : e; });
    }
    const swaps = nodeLocalSideSwaps(current, nodePositions);
    if (swaps.size === 0) return result;
    const third = current.map(e => {
        const w = swaps.get(e.id);
        return w ? { ...e, ...(w.source ? { sourceHandle: w.source } : {}), ...(w.target ? { targetHandle: w.target } : {}) } : e;
    });
    return computePortDistribution(third, nodeIds, nodePositions);
}
