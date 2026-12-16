/**
 * Route-aware slot swap (P-2026-12-13-2327). The slots of a side are ordered before any path is
 * drawn: by the partner centre above the 10-node cap of approachSideSwitch, by the side-centre
 * route below it. After auto-layout a drawn path often leaves the other way (avoidance takes it
 * round a third node), and two ends of the same side cross right at the node. This pass reads
 * the drawn polylines (after the lane shifts), finds those pairs (a crossing within SEGS
 * segments of the shared end on both paths), registers their swaps in handlePosition and
 * rebuilds. A set of swaps is kept only when, scene-wide, collinear overlaps and near-parallels
 * do not rise and crossings plus collinear overlaps strictly drop; when the whole batch fails,
 * up to MAX_SINGLE_TRIALS pairs are tried one at a time under the same guard.
 * Discovery: docs/discovery/discovery_2026-12-13_route_aware_slots.md.
 */
import { getBaseSide } from './portDistribution';
import type { NodePosition } from './portDistribution';
import { setSlotSwaps } from './handlePosition';
import { applyLaneShifts, computeLaneShifts, laneEdgesFromLayout, type LaneInputEdge, type LaneOffset } from './edgeLanes';
import type { NodeRect } from './edgeUtils';

type Pt = { x: number; y: number };
export type SlotEdge = { id: string; source: string; target: string; sourceHandle?: string | null; targetHandle?: string | null; type?: string | null; data?: unknown };
export type Drawn = { id: string; points: Pt[]; tree?: boolean };

const SEGS = 2;
type Role = 'source' | 'target';

/** Crossings of two orthogonal polylines; with `at`, each one's segment indices. */
function crossings(a: Pt[], b: Pt[], at?: (i: number, j: number) => void): number {
    let n = 0;
    for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) {
        const a0 = a[i - 1], a1 = a[i], b0 = b[j - 1], b1 = b[j];
        const aH = Math.abs(a0.y - a1.y) < 0.5, bH = Math.abs(b0.y - b1.y) < 0.5;
        const aV = Math.abs(a0.x - a1.x) < 0.5, bV = Math.abs(b0.x - b1.x) < 0.5;
        let h0: Pt, h1: Pt, v0: Pt, v1: Pt;
        if (aH && bV) { h0 = a0; h1 = a1; v0 = b0; v1 = b1; } else if (aV && bH) { h0 = b0; h1 = b1; v0 = a0; v1 = a1; } else continue;
        const x = v0.x, y = h0.y;
        if (x > Math.min(h0.x, h1.x) + 0.5 && x < Math.max(h0.x, h1.x) - 0.5 && y > Math.min(v0.y, v1.y) + 0.5 && y < Math.max(v0.y, v1.y) - 0.5) {
            n++; at?.(i, j);
        }
    }
    return n;
}

/** An end the user pinned by hand (EndpointHandles) keeps its place. */
function isPinned(e: SlotEdge, role: Role): boolean {
    const d = e.data as { sourceAnchor?: { mode?: string }; targetAnchor?: { mode?: string } } | undefined;
    return (role === 'source' ? d?.sourceAnchor?.mode : d?.targetAnchor?.mode) === 'pinned';
}

type Pair = { a: string; b: string; ka: string; kb: string };

/** Same-side pairs whose drawn paths cross within SEGS segments of the shared end, on both paths. */
export function nodeCrossingPairs(edges: SlotEdge[], drawn: Drawn[]): Pair[] {
    const pts = new Map(drawn.filter(d => !d.tree && d.points.length >= 2).map(d => [d.id, d.points]));
    const ends = new Map<string, { e: SlotEdge; role: Role }[]>();
    for (const e of edges) {
        if (e.type === 'inheritance' || e.source === e.target || !pts.has(e.id)) continue;
        for (const role of ['source', 'target'] as Role[]) {
            const h = role === 'source' ? e.sourceHandle : e.targetHandle;
            if (!h || isPinned(e, role)) continue;
            const k = `${role === 'source' ? e.source : e.target}:${getBaseSide(h)}`;
            if (!ends.has(k)) ends.set(k, []);
            ends.get(k)!.push({ e, role });
        }
    }
    const out: Pair[] = [];
    const used = new Set<string>();
    for (const k of [...ends.keys()].sort()) {
        const list = ends.get(k)!.sort((x, y) => (x.e.id < y.e.id ? -1 : x.e.id > y.e.id ? 1 : x.role < y.role ? -1 : 1));
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
            const x = list[i], y = list[j];
            if (x.e.id === y.e.id) continue;
            const ka = `${x.e.id}:${x.role}`, kb = `${y.e.id}:${y.role}`;
            if (used.has(ka) || used.has(kb)) continue;
            const pa = pts.get(x.e.id)!, pb = pts.get(y.e.id)!;
            const fromEnd = (s: number, len: number, role: Role) => (role === 'source' ? s : len - s);
            let hit = false;
            crossings(pa, pb, (si, sj) => {
                if (fromEnd(si, pa.length, x.role) <= SEGS && fromEnd(sj, pb.length, y.role) <= SEGS) hit = true;
            });
            if (!hit) continue;
            used.add(ka); used.add(kb);
            out.push({ a: x.e.id, b: y.e.id, ka, kb });
        }
    }
    return out;
}

/** Collinear overlaps of two polylines: parallel segments under 1.5 px apart sharing more than 6 px. */
function overlaps(a: Pt[], b: Pt[], dMin = 0, dMax = 1.5): number {
    let n = 0;
    for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) {
        const a0 = a[i - 1], a1 = a[i], b0 = b[j - 1], b1 = b[j];
        const aH = Math.abs(a0.y - a1.y) < 0.5, bH = Math.abs(b0.y - b1.y) < 0.5;
        if (aH !== bH) continue;
        if (!aH && (Math.abs(a0.x - a1.x) >= 0.5 || Math.abs(b0.x - b1.x) >= 0.5)) continue;
        const d = aH ? Math.abs(a0.y - b0.y) : Math.abs(a0.x - b0.x);
        if (d < dMin || d >= dMax) continue;
        const lo = Math.max(aH ? Math.min(a0.x, a1.x) : Math.min(a0.y, a1.y), aH ? Math.min(b0.x, b1.x) : Math.min(b0.y, b1.y));
        const hi = Math.min(aH ? Math.max(a0.x, a1.x) : Math.max(a0.y, a1.y), aH ? Math.max(b0.x, b1.x) : Math.max(b0.y, b1.y));
        if (hi - lo > 6) n++;
    }
    return n;
}
const conflicts = (a: Pt[], b: Pt[]) => crossings(a, b) + overlaps(a, b);

/** The pair's crossings and collinear overlaps with each other and with every other drawn edge (trees included). */
function pairScore(p: Pair, drawn: Map<string, Pt[]>, others: Drawn[]): number {
    const pa = drawn.get(p.a), pb = drawn.get(p.b);
    if (!pa || !pb) return Infinity;
    let s = conflicts(pa, pb);
    for (const o of others) if (o.id !== p.a && o.id !== p.b) s += conflicts(pa, o.points) + conflicts(pb, o.points);
    return s;
}

/** Scene-wide crossings, collinear overlaps (d < 1.5 px) and near-parallels (1.5 <= d < 16 px) between different drawn edges (trees as one side only). */
type Score = { x: number; col: number; near: number };
function sceneScore(drawn: Drawn[]): Score {
    const e = drawn.filter(d => d.points.length >= 2);
    let x = 0, col = 0, near = 0;
    for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length; j++) {
        if (e[i].tree && e[j].tree) continue;
        x += crossings(e[i].points, e[j].points);
        col += overlaps(e[i].points, e[j].points);
        near += overlaps(e[i].points, e[j].points, 1.5, 16);
    }
    return { x, col, near };
}
const MAX_SINGLE_TRIALS = 4;

/**
 * Runs the pass. `build` returns the drawn polylines for the current registry. Clears the
 * registry first, and leaves it holding the kept pairs. Returns the kept pairs and the
 * polylines built with them.
 */
export function routeSlotSwaps(edges: SlotEdge[], build: () => Drawn[], first?: Drawn[]): { pairs: Array<[string, string]>; drawn: Drawn[] } {
    setSlotSwaps([]);
    const before = first ?? build();
    const pairs = nodeCrossingPairs(edges, before);
    if (pairs.length === 0) return { pairs: [], drawn: before };
    const better = (a: Score, b: Score) => a.col <= b.col && a.near <= b.near && a.x + a.col < b.x + b.col;
    let base = sceneScore(before);
    setSlotSwaps(pairs.map(p => [p.ka, p.kb]));
    const trial = build();
    const mapB = new Map(before.map(d => [d.id, d.points]));
    const mapT = new Map(trial.map(d => [d.id, d.points]));
    const local = pairs.filter(p => pairScore(p, mapT, trial) < pairScore(p, mapB, before));
    if (local.length === pairs.length && better(sceneScore(trial), base)) return { pairs: local.map(p => [p.ka, p.kb]), drawn: trial };
    let kept: Pair[] = [];
    let drawn = before;
    for (const p of local.slice(0, MAX_SINGLE_TRIALS)) {
        setSlotSwaps([...kept, p].map(q => [q.ka, q.kb]));
        const t = build();
        const sc = sceneScore(t);
        if (better(sc, base)) { kept = [...kept, p]; drawn = t; base = sc; }
    }
    setSlotSwaps(kept.map(q => [q.ka, q.kb]));
    return { pairs: kept.map(q => [q.ka, q.kb]), drawn };
}

/**
 * The lane shifts of `applyDistribution`, with the pass in between: builds the lane polylines
 * as UnifiedEdge draws them, runs routeSlotSwaps on them, and returns the shifts that match the
 * swaps it kept. With `enabled` false (a drag in progress) it only clears the registry.
 */
export function laneShiftsWithSlotSwaps(
    edges: LaneInputEdge[],
    positions: Map<string, NodePosition>,
    rects: Array<{ x: number; y: number; width: number; height: number }>,
    treeRects: NodeRect[] | undefined,
    enabled = true,
): Map<string, LaneOffset[]> {
    const shiftsOf = new WeakMap<Drawn[], Map<string, LaneOffset[]>>();
    const build = (): Drawn[] => {
        const lane = laneEdgesFromLayout(edges, positions, rects, treeRects);
        const shifts = computeLaneShifts(lane, rects);
        const drawn = lane.map(l => ({ id: l.id, points: l.tree ? l.points : applyLaneShifts(l.points, shifts.get(l.id)), tree: !!l.tree }));
        shiftsOf.set(drawn, shifts);
        return drawn;
    };
    if (!enabled) { setSlotSwaps([]); return shiftsOf.get(build())!; }
    return shiftsOf.get(routeSlotSwaps(edges, build).drawn)!;
}
