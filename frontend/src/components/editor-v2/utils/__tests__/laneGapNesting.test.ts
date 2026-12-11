/**
 * Parallel corridors: gap and nesting (P-2026-12-11-1050).
 *
 * The scene is Alfonso's Petri net metamodel of 2026-12-11 (canvas = screenshot px / 2):
 * PetriNet on top, ArcPT / Transition / ArcTP stacked below it on the left, the other
 * classes of a typical Petri metamodel to the right (8 sized nodes, under the 10-node cap).
 * Two containments leave PetriNet's bottom side and enter the left side of Transition and
 * ArcTP through a shared vertical corridor on the left of the column.
 *
 * Before the fix the two corridors ran 4.5 px apart and, with the swapped ids, `arcTP`
 * took the inner one and crossed `transition` three times. The test runs both id orders,
 * because the ladder order falls back on the edge id when positions tie.
 *
 * Full account: `docs/discovery/discovery_2026-12-11_lane_gap_nesting.md`.
 */
import { describe, it, expect } from 'vitest';
import { distributeWithApproachSwitch } from '../approachSideSwitch';
import { laneEdgesFromLayout, computeLaneShifts, applyLaneShifts, LANE_MIN_GAP, type Point } from '../edgeLanes';
import type { NodePosition } from '../portDistribution';

type Edge = { id: string; source: string; target: string; type: string; sourceHandle: string; targetHandle: string };

const R = (x: number, y: number, w: number, h: number): NodePosition =>
    ({ centerX: x + w / 2, centerY: y + h / 2, width: w, height: h });
const half = (x: number, y: number, w: number, h: number) => R(x / 2, y / 2, w / 2, h / 2);
const S = (id: string, source: string, target: string, sh: string, th: string, type = 'reference'): Edge =>
    ({ id, source, target, type, sourceHandle: sh, targetHandle: th });

function petriScene(ids: 'plain' | 'swapped') {
    const pos = new Map<string, NodePosition>([
        ['PetriNet', half(140, 68, 190, 117)],
        ['ArcPT', half(188, 1028, 190, 122)],
        ['Transition', half(188, 1460, 190, 115)],
        ['ArcTP', half(188, 1925, 190, 115)],
        ['Place', half(620, 1240, 190, 115)],
        ['Arc', half(620, 1700, 190, 100)],
        ['Token', half(620, 800, 190, 90)],
        ['NamedElement', half(620, 300, 190, 90)],
    ]);
    const tid = ids === 'plain' ? 'PetriNet.transition' : 'a.transition';
    const aid = ids === 'plain' ? 'PetriNet.arcTP' : 'z.arcTP';
    const edges: Edge[] = [
        S(tid, 'PetriNet', 'Transition', 'bottom', 'left'),
        S(aid, 'PetriNet', 'ArcTP', 'bottom', 'left'),
        S('PetriNet.arcPT', 'PetriNet', 'ArcPT', 'bottom', 'top'),
        S('PetriNet.places', 'PetriNet', 'Place', 'right', 'top'),
        S('ArcPT.source', 'ArcPT', 'Place', 'right', 'left'),
        S('ArcPT.target', 'ArcPT', 'Transition', 'bottom', 'top'),
        S('ArcTP.source', 'ArcTP', 'Transition', 'top', 'bottom'),
        S('ArcTP.target', 'ArcTP', 'Place', 'right', 'left'),
        S('Place.tokens', 'Place', 'Token', 'top', 'bottom'),
        S('ArcPT.ext', 'ArcPT', 'Arc', 'right', 'left', 'inheritance'),
        S('ArcTP.ext', 'ArcTP', 'Arc', 'right', 'left', 'inheritance'),
    ];
    return { pos, edges, tid, aid };
}

/** The real chain: distribution with the switch, rebuilt polylines, lanes applied. */
function laned(ids: 'plain' | 'swapped') {
    const { pos, edges, tid, aid } = petriScene(ids);
    const handles = distributeWithApproachSwitch(edges, [...pos.keys()], pos).edgeHandles;
    const d = edges.map(e => { const h = handles.get(e.id); return h ? { ...e, ...h } : e; });
    const rects = [...pos.values()].map(p =>
        ({ x: p.centerX - p.width! / 2, y: p.centerY - p.height! / 2, width: p.width!, height: p.height! }));
    const raw = laneEdgesFromLayout(d, pos, rects);
    const shifts = computeLaneShifts(raw);
    const out = new Map(raw.map(e => [e.id, applyLaneShifts(e.points, shifts.get(e.id))]));
    return { t: out.get(tid)!, a: out.get(aid)! };
}

/**
 * x of the last vertical segment: both edges end with a horizontal run into a left side,
 * so the vertical before it is the corridor on the left of the column. Not the longest
 * vertical: with the swapped ids the drop out of PetriNet ties it in length.
 */
function corridorX(points: Point[]): number {
    for (let i = points.length - 1; i > 0; i--) {
        const [p, q] = [points[i - 1], points[i]];
        if (Math.abs(p.x - q.x) < 0.5 && Math.abs(q.y - p.y) > 0.5) return p.x;
    }
    return NaN;
}

function crossings(a: Point[], b: Point[]): number {
    let n = 0;
    for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) {
        const [a0, a1, b0, b1] = [a[i - 1], a[i], b[j - 1], b[j]];
        const aH = Math.abs(a0.y - a1.y) < 0.5, bH = Math.abs(b0.y - b1.y) < 0.5;
        if (aH === bH) continue;
        const [h0, h1] = aH ? [a0, a1] : [b0, b1];
        const [v0, v1] = aH ? [b0, b1] : [a0, a1];
        if (v0.x > Math.min(h0.x, h1.x) + 0.5 && v0.x < Math.max(h0.x, h1.x) - 0.5 &&
            h0.y > Math.min(v0.y, v1.y) + 0.5 && h0.y < Math.max(v0.y, v1.y) - 0.5) n++;
    }
    return n;
}

describe('Petri corridors: gap and nesting', () => {
    for (const ids of ['plain', 'swapped'] as const) {
        it(`${ids} ids: the corridors are at least 16 px apart`, () => {
            const { t, a } = laned(ids);
            expect(LANE_MIN_GAP).toBe(16);
            expect(Math.abs(corridorX(t) - corridorX(a))).toBeGreaterThanOrEqual(LANE_MIN_GAP);
        });

        it(`${ids} ids: arcTP, which goes further, takes the outer corridor`, () => {
            const { t, a } = laned(ids);
            expect(corridorX(a)).toBeLessThan(corridorX(t));
        });

        it(`${ids} ids: transition and arcTP do not cross`, () => {
            const { t, a } = laned(ids);
            expect(crossings(t, a)).toBe(0);
        });
    }
});
