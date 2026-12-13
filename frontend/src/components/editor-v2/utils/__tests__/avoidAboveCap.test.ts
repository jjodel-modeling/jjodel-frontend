/**
 * Node avoidance above the 10-node cap (P-2026-12-11-1935, discovery_2026-12-11_avoid_above_cap.md §6).
 *
 * Above AVOID_MAX_RECTS `avoidNodeRects` routes with A* on a local set and a memo, and the lane pass,
 * given the node boxes, never shifts a segment into a body. The pipeline here is the app's: the
 * distribution (`distributeWithApproachSwitch`), the polylines (`laneEdgesFromLayout`), the lanes with
 * the boxes (`computeLaneShifts(ps, rects)`, as EditorV2 calls it), then `applyLaneShifts`.
 */

import { describe, it, expect } from 'vitest';
import type { NodePosition } from '../portDistribution';
import { laneEdgesFromLayout, computeLaneShifts, applyLaneShifts, collectLaneSegments } from '../edgeLanes';
import { distributeWithApproachSwitch } from '../approachSideSwitch';
import { avoidNodeRects, pathBlockingRects, __avoidAboveCapForTests as hooks } from '../edgeUtils';

type Pos = Map<string, NodePosition>;
type Pt = { x: number; y: number };
type Box = { x: number; y: number; width: number; height: number };
type Ed = { id: string; source: string; target: string; type: string; sourceHandle: string; targetHandle: string };
type Scene = { pos: Pos; edges: Ed[] };

const R = (x: number, y: number, w: number, h: number): NodePosition => ({ centerX: x + w / 2, centerY: y + h / 2, width: w, height: h });
const half = (x: number, y: number, w: number, h: number) => R(x / 2, y / 2, w / 2, h / 2);
const S = (id: string, source: string, target: string, sh = 'bottom', th = 'top', type = 'reference'): Ed => ({ id, source, target, type, sourceHandle: sh, targetHandle: th });
const rectsOf = (pos: Pos): Box[] => [...pos.values()].map(p => ({ x: p.centerX - p.width! / 2, y: p.centerY - p.height! / 2, width: p.width!, height: p.height! }));
const sidesToward = (pa: NodePosition, pb: NodePosition): [string, string] => {
    const dx = pb.centerX - pa.centerX, dy = pb.centerY - pa.centerY;
    return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? ['right', 'left'] : ['left', 'right']) : (dy > 0 ? ['bottom', 'top'] : ['top', 'bottom']);
};

/** The synthetic grid of nodeLocalSwap.test.ts / sideNestingOrder.test.ts. */
function grid(n: number, cols: number, seed: number): Scene {
    const pos: Pos = new Map();
    for (let i = 0; i < n; i++) pos.set(`N${i}`, R(80 + (i % cols) * 260, 60 + Math.floor(i / cols) * 200, 160, 80));
    let r = seed;
    const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
    const edges: Ed[] = [];
    for (let k = 0; k < n * 3; k++) {
        const a = Math.floor(rnd() * n), b = Math.floor(rnd() * n);
        if (a === b) continue;
        const [sh, th] = sidesToward(pos.get(`N${a}`)!, pos.get(`N${b}`)!);
        edges.push(S(`e${k}`, `N${a}`, `N${b}`, sh, th));
    }
    return { pos, edges };
}

/** Metamodel-like: n classes in 6 columns, varied heights, about 1.5 references per class, mostly to near classes. */
function mm(n: number, seed = 5): Scene {
    const pos: Pos = new Map();
    for (let i = 0; i < n; i++) pos.set(`C${i}`, R(60 + (i % 6) * 240, 60 + Math.floor(i / 6) * 220, 150, 60 + (i * 37) % 70));
    let r = seed;
    const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
    const edges: Ed[] = [];
    for (let k = 0; k < Math.round(n * 1.5); k++) {
        const a = Math.floor(rnd() * n);
        let b = a + 1 + Math.floor(rnd() * 8);
        if (b >= n) b = Math.floor(rnd() * a);
        if (a === b) continue;
        const [sh, th] = sidesToward(pos.get(`C${a}`)!, pos.get(`C${b}`)!);
        edges.push(S(`m${k}`, `C${a}`, `C${b}`, sh, th));
    }
    return { pos, edges };
}

/** The Petri scene of P-2026-12-11-1050 with four filler classes (12 nodes), edge ids swapped. */
function p12sw(): Scene {
    const pos: Pos = new Map([
        ['PetriNet', half(140, 68, 190, 117)], ['ArcPT', half(188, 1028, 190, 122)],
        ['Transition', half(188, 1460, 190, 115)], ['ArcTP', half(188, 1925, 190, 115)],
        ['Place', half(620, 1240, 190, 115)], ['Arc', half(620, 1700, 190, 100)],
        ['Token', half(620, 800, 190, 90)], ['NamedElement', half(620, 300, 190, 90)],
    ]);
    for (let i = 0; i < 4; i++) pos.set(`Extra${i}`, half(1000 + (i % 2) * 300, 200 + Math.floor(i / 2) * 260, 190, 90));
    const edges: Ed[] = [
        S('a.transition', 'PetriNet', 'Transition', 'bottom', 'left'), S('z.arcTP', 'PetriNet', 'ArcTP', 'bottom', 'left'),
        S('PetriNet.arcPT', 'PetriNet', 'ArcPT', 'bottom', 'top'), S('PetriNet.places', 'PetriNet', 'Place', 'right', 'top'),
        S('ArcPT.source', 'ArcPT', 'Place', 'right', 'left'), S('ArcPT.target', 'ArcPT', 'Transition', 'bottom', 'top'),
        S('ArcTP.source', 'ArcTP', 'Transition', 'top', 'bottom'), S('ArcTP.target', 'ArcTP', 'Place', 'right', 'left'),
        S('Place.tokens', 'Place', 'Token', 'top', 'bottom'),
        S('ArcPT.ext', 'ArcPT', 'Arc', 'right', 'left', 'inheritance'), S('ArcTP.ext', 'ArcTP', 'Arc', 'right', 'left', 'inheritance'),
    ];
    return { pos, edges };
}

/** A* / Dijkstra tie-breaks on the four scenes: 1 of 202 blocked edges, measured 2026-12-12 (grid20 e30). */
const TIES_MEASURED = 1;

const SCENES: Array<[string, () => Scene]> = [
    ['grid20', () => grid(20, 5, 3)], ['grid40', () => grid(40, 8, 11)],
    ['mm30', () => mm(30)], ['mm40', () => mm(40)], ['p12sw', p12sw],
];

function distributed(s: Scene): Ed[] {
    const h = distributeWithApproachSwitch(s.edges as never, [...s.pos.keys()], s.pos).edgeHandles as Map<string, { sourceHandle: string; targetHandle: string }>;
    return s.edges.map(e => { const x = h.get(e.id); return x ? { ...e, ...x } : e; });
}

/** The polylines before the lanes and after them, as the app draws them. */
function drawn(s: Scene, withBounds = true): { before: { id: string; points: Pt[] }[]; after: { id: string; points: Pt[] }[] } {
    const rects = rectsOf(s.pos);
    const before = laneEdgesFromLayout(distributed(s) as never, s.pos, rects) as { id: string; points: Pt[] }[];
    const shifts = withBounds ? computeLaneShifts(before as never, rects) : computeLaneShifts(before as never);
    return { before, after: before.map(p => ({ id: p.id, points: applyLaneShifts(p.points, shifts.get(p.id)) as Pt[] })) };
}

const inside = (p: Pt, r: Box, m = 0) => p.x > r.x - m && p.x < r.x + r.width + m && p.y > r.y - m && p.y < r.y + r.height + m;

/** True when a segment runs inside a body that is not one of the edge's two ends (6 px end windows excluded). */
function throughBody(q: Pt[], rects: Box[]): boolean {
    const s = q[0], t = q[q.length - 1];
    return rects.some(r => {
        if (inside(s, r, 6) || inside(t, r, 6)) return false;
        for (let i = 1; i < q.length; i++) {
            const a = q[i - 1], b = q[i];
            if (Math.max(a.x, b.x) > r.x + 0.5 && Math.min(a.x, b.x) < r.x + r.width - 0.5
                && Math.max(a.y, b.y) > r.y + 0.5 && Math.min(a.y, b.y) < r.y + r.height - 0.5) return true;
        }
        return false;
    });
}

function crossings(a: Pt[], b: Pt[]): number {
    let n = 0;
    for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) {
        const [a0, a1, b0, b1] = [a[i - 1], a[i], b[j - 1], b[j]];
        const aH = Math.abs(a0.y - a1.y) < 0.5, bH = Math.abs(b0.y - b1.y) < 0.5;
        if (aH === bH) continue;
        const h = aH ? [a0, a1] : [b0, b1], v = aH ? [b0, b1] : [a0, a1];
        const x = v[0].x, y = h[0].y;
        if (x > Math.min(h[0].x, h[1].x) + 0.5 && x < Math.max(h[0].x, h[1].x) - 0.5
            && y > Math.min(v[0].y, v[1].y) + 0.5 && y < Math.max(v[0].y, v[1].y) - 0.5) n++;
    }
    return n;
}
const total = (ps: { points: Pt[] }[]) => {
    let n = 0;
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) n += crossings(ps[i].points, ps[j].points);
    return n;
};

describe('avoidance above the cap (P-2026-12-11-1935)', () => {
    it.each(SCENES)('%s: no edge runs through a node body, before or after the lanes', (_name, make) => {
        hooks.clearMemo();
        const s = make();
        const rects = rectsOf(s.pos);
        const { before, after } = drawn(s);
        expect(before.filter(p => throughBody(p.points, rects)).map(p => p.id)).toEqual([]);
        expect(after.filter(p => throughBody(p.points, rects)).map(p => p.id)).toEqual([]);
    });

    it('grid40: without the lane bounds the lanes move detours back into bodies (kills: bounds dropped)', () => {
        hooks.clearMemo();
        const s = grid(40, 8, 11);
        const rects = rectsOf(s.pos);
        expect(drawn(s, false).after.filter(p => throughBody(p.points, rects)).length).toBeGreaterThan(0);
        expect(drawn(s, true).after.filter(p => throughBody(p.points, rects)).length).toBe(0);
    });

    it('crossings pinned: grid40 1583, mm30 123, mm40 140 (local set at 96 px)', () => {
        hooks.clearMemo();
        expect(total(drawn(grid(40, 8, 11)).after)).toBe(1583);
        expect(total(drawn(mm(30)).after)).toBe(123);
        expect(total(drawn(mm(40)).after)).toBe(140);
    });

    it('A* returns a route of the Dijkstra\'s length and bends on every blocked edge of grid20, grid40, mm30, mm40', () => {
        // A* reaches the same optimum; where two routes cost the same it may pick the other one
        // (grid20 e30: the vertical at x 331 instead of 249). Up to 10 rects the Dijkstra stays.
        const len = (q: Pt[]) => q.reduce((a, p, i) => (i ? a + Math.abs(p.x - q[i - 1].x) + Math.abs(p.y - q[i - 1].y) : 0), 0);
        let compared = 0, ties = 0;
        const worse: string[] = [];
        for (const [name, make] of SCENES.slice(0, 4)) {
            const s = make();
            const rects = rectsOf(s.pos);
            // The polylines before avoidance: with no rects `avoidNodeRects` returns them as they are.
            const raw = laneEdgesFromLayout(distributed(s) as never, s.pos, []) as { id: string; points: Pt[] }[];
            for (const p of raw) {
                if (pathBlockingRects(p.points, rects).length === 0) continue;
                compared++;
                const a = hooks.aStar(p.points, rects), d = hooks.dijkstra(p.points, rects);
                if (JSON.stringify(a) === JSON.stringify(d)) continue;
                if (a && d && a.length === d.length && Math.abs(len(a) - len(d)) < 1e-6) ties++;
                else worse.push(`${name} ${p.id}`);
            }
        }
        expect(worse).toEqual([]);
        expect(compared).toBeGreaterThan(150);
        expect(ties, `${ties} ties of ${compared}`).toBeLessThanOrEqual(TIES_MEASURED);
    });

    it('up to 10 rects the router is the Dijkstra (grid10: every blocked edge equals it)', () => {
        hooks.clearMemo();
        const s = grid(10, 4, 7);
        const rects = rectsOf(s.pos);
        const raw = laneEdgesFromLayout(distributed(s) as never, s.pos, []) as { id: string; points: Pt[] }[];
        let compared = 0;
        for (const p of raw) {
            if (pathBlockingRects(p.points, rects).length === 0) continue;
            const routed = hooks.dijkstra(p.points, rects);
            if (!routed) continue;
            compared++;
            const out = avoidNodeRects(p.points, rects);
            if (out !== p.points) expect(out.map(q => [q.x, q.y])).toEqual(routed.map(q => [q.x, q.y]));
        }
        expect(compared).toBeGreaterThan(0);
        expect(hooks.memoSize()).toBe(0);
    });

    it('memo: after moving one node every route equals a fresh computation (kills: region check dropped)', () => {
        const s = grid(40, 8, 11);
        const d = distributed(s);
        hooks.clearMemo();
        laneEdgesFromLayout(d as never, s.pos, rectsOf(s.pos));
        expect(hooks.memoSize()).toBeGreaterThan(0);
        for (const [id, dx, dy] of [['N13', 0, 120], ['N20', 130, 0], ['N27', -130, 100]] as const) {
            const p = s.pos.get(id)!;
            const moved: Pos = new Map(s.pos);
            moved.set(id, { ...p, centerX: p.centerX + dx, centerY: p.centerY + dy });
            const warm = laneEdgesFromLayout(d as never, moved, rectsOf(moved));
            hooks.clearMemo();
            const fresh = laneEdgesFromLayout(d as never, moved, rectsOf(moved));
            expect(warm, id).toEqual(fresh);
            laneEdgesFromLayout(d as never, s.pos, rectsOf(s.pos));
        }
    });

    it('memo: a body placed on a detour outside the start region is seen', () => {
        // Three blockers in a column across the edge, nine fillers far away (12 rects, above the cap).
        // The detour runs around the column's top, outside the start region; a body dropped on it must
        // reroute the edge, which only the region check can notice.
        const rects: Box[] = [];
        for (let k = 0; k < 3; k++) rects.push({ x: 400, y: 400 + k * 100, width: 60, height: 90 });
        for (let k = 0; k < 9; k++) rects.push({ x: 2000 + (k % 3) * 200, y: (k / 3 | 0) * 200, width: 100, height: 60 });
        const pts: Pt[] = [{ x: 200, y: 545 }, { x: 700, y: 545 }];
        hooks.clearMemo();
        const first = avoidNodeRects(pts, rects);
        expect(first).not.toBe(pts);
        const detourY = first.map(p => p.y).reduce((a, y) => (Math.abs(y - 545) > Math.abs(a - 545) ? y : a), 545);
        expect(Math.abs(detourY - 545)).toBeGreaterThan(140);
        const blocker: Box = { x: 380, y: detourY - 20, width: 100, height: 40 };
        const withBlocker = [...rects, blocker];
        const warm = avoidNodeRects(pts, withBlocker);
        hooks.clearMemo();
        const fresh = avoidNodeRects(pts, withBlocker);
        expect(fresh).not.toBe(pts);
        expect(warm).toEqual(fresh);
        expect(pathBlockingRects(warm, withBlocker)).toEqual([]);
    });

    it('deterministic: two cold passes and a warm one draw the same polylines', () => {
        const s = grid(40, 8, 11);
        hooks.clearMemo();
        const a = drawn(s).after;
        const b = drawn(s).after;
        hooks.clearMemo();
        const c = drawn(s).after;
        expect(b).toEqual(a);
        expect(c).toEqual(a);
    });
});

describe('lane bounds from the bodies (P-2026-12-11-1935)', () => {
    // A Z-shaped edge whose middle corridor runs at y = 50, 2 px above a body.
    const z = (id: string): { id: string; points: Pt[] } => ({ id, points: [{ x: 0, y: 0 }, { x: 0, y: 50 }, { x: 200, y: 50 }, { x: 200, y: 100 }] });
    const body: Box = { x: 50, y: 52, width: 100, height: 38 };

    it('a body beside a movable segment bounds its offset at 0.5 px; without rects no such bound', () => {
        const free = collectLaneSegments([z('a')]).find(s => !s.fixed)!;
        const bound = collectLaneSegments([z('a')], [body]).find(s => !s.fixed)!;
        expect(free.maxOffset).toBeGreaterThan(10);
        expect(bound.maxOffset).toBe(1.5);
        expect(bound.minOffset).toBe(free.minOffset);
    });

    it('a body not beside the segment, or one the segment already crosses, sets no bound', () => {
        const free = collectLaneSegments([z('a')]).find(s => !s.fixed)!;
        const away = collectLaneSegments([z('a')], [{ x: 300, y: 52, width: 100, height: 38 }]).find(s => !s.fixed)!;
        const through = collectLaneSegments([z('a')], [{ x: 50, y: 30, width: 100, height: 40 }]).find(s => !s.fixed)!;
        expect(away.maxOffset).toBe(free.maxOffset);
        expect(through.maxOffset).toBe(free.maxOffset);
        expect(through.minOffset).toBe(free.minOffset);
    });

    it('two edges sharing the corridor: no shifted segment enters the body', () => {
        const edges = [z('a'), z('b'), z('c')];
        const shifts = computeLaneShifts(edges, [body]);
        const moved = edges.map(e => applyLaneShifts(e.points, shifts.get(e.id)) as Pt[]);
        for (const q of moved) expect(throughBody(q, [body])).toBe(false);
        const unbounded = computeLaneShifts(edges);
        expect(edges.some(e => throughBody(applyLaneShifts(e.points, unbounded.get(e.id)) as Pt[], [body]))).toBe(true);
    });
});
