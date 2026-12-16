/**
 * P-2026-12-10-1325 Phase 2: port order by approach coordinate, and the target-side
 * switch run between two port-distribution passes (after the capacity spill).
 * Scenes and numbers: docs/discovery/discovery_2026-12-10_port_approach_order.md §11.
 */
import { describe, expect, it } from 'vitest';
import { computePortDistribution, getBaseSide, type NodePosition } from '../portDistribution';
import { computeSideEndpoints, computeSidePositions } from '../handlePosition';
import { laneEdgesFromLayout, computeLaneShifts, applyLaneShifts } from '../edgeLanes';
import { chooseEdgeSides } from '../edgeRouting';
import { distributeWithApproachSwitch } from '../approachSideSwitch';

type Pt = { x: number; y: number };
type Ed = {
    id: string; source: string; target: string; type: string;
    sourceHandle: string; targetHandle: string;
    sourcePinned?: boolean; targetPinned?: boolean;
};
type Pos = Map<string, NodePosition>;

const R = (x: number, y: number, w: number, h: number): NodePosition =>
    ({ centerX: x + w / 2, centerY: y + h / 2, width: w, height: h });
const rectOf = (p: NodePosition) =>
    ({ x: p.centerX - p.width! / 2, y: p.centerY - p.height! / 2, width: p.width!, height: p.height! });
const ref = (id: string, source: string, target: string): Ed =>
    ({ id, source, target, type: 'reference', sourceHandle: 'right', targetHandle: 'left' });

/** Orthogonal crossings between two polylines (a horizontal segment strictly crossing a vertical one). */
function crossings(a: Pt[], b: Pt[]): number {
    let n = 0;
    for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) {
        const [a0, a1, b0, b1] = [a[i - 1], a[i], b[j - 1], b[j]];
        const aH = Math.abs(a0.y - a1.y) < 0.5, bH = Math.abs(b0.y - b1.y) < 0.5;
        if (aH === bH) continue;
        const h = aH ? [a0, a1] : [b0, b1], v = aH ? [b0, b1] : [a0, a1];
        const x = v[0].x, y = h[0].y;
        if (x > Math.min(h[0].x, h[1].x) + 0.5 && x < Math.max(h[0].x, h[1].x) - 0.5 &&
            y > Math.min(v[0].y, v[1].y) + 0.5 && y < Math.max(v[0].y, v[1].y) - 0.5) n++;
    }
    return n;
}

/** The render pipeline: distribution (with the switch), lane polylines, lane shifts, total crossings. */
function render(edges: Ed[], pos: Pos): { distributed: Ed[]; total: number } {
    const { edgeHandles } = distributeWithApproachSwitch(edges, [...pos.keys()], pos);
    const distributed = edges.map(e => ({ ...e, ...edgeHandles.get(e.id)! }));
    const ps0 = laneEdgesFromLayout(distributed, pos, [...pos.values()].map(rectOf));
    const shifts = computeLaneShifts(ps0);
    const ps = ps0.map(p => ({ id: p.id, points: applyLaneShifts(p.points, shifts.get(p.id)) }));
    let total = 0;
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) total += crossings(ps[i].points, ps[j].points);
    return { distributed, total };
}

/** FSM / State / Transition stacked vertically, Transition at `tx`; sides from the load path (chooseEdgeSides). */
function fsmScene(tx: number): { pos: Pos; edges: Ed[] } {
    const pos: Pos = new Map([
        ['FSM', R(120, 40, 186, 110)],
        ['State', R(150, 270, 256, 110)],
        ['Transition', R(tx, 500, 200, 70)],
    ]);
    const raw = [
        ref('FSM.ownedState', 'FSM', 'State'), ref('FSM.initialState', 'FSM', 'State'),
        ref('FSM.currentState', 'FSM', 'State'), ref('FSM.finalState', 'FSM', 'State'),
        ref('FSM.transition', 'FSM', 'Transition'),
        ref('State.outgoingTransition', 'State', 'Transition'), ref('State.incomingTransition', 'State', 'Transition'),
        ref('State.owningFSM', 'State', 'FSM'),
        ref('Transition.source', 'Transition', 'State'), ref('Transition.target', 'Transition', 'State'),
    ];
    const edges = raw.map(e => {
        const c = chooseEdgeSides(rectOf(pos.get(e.source)!), rectOf(pos.get(e.target)!));
        return { ...e, sourceHandle: c.sourceSide, targetHandle: c.targetSide };
    });
    return { pos, edges };
}

/** Synthetic grid of the report (§6.3): seeded edges, sides by dominant axis. */
function grid(n: number, cols: number, seed: number): { pos: Pos; edges: Ed[] } {
    const pos: Pos = new Map();
    for (let i = 0; i < n; i++) pos.set(`N${i}`, R(80 + (i % cols) * 260, 60 + Math.floor(i / cols) * 200, 160, 80));
    let r = seed;
    const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
    const edges: Ed[] = [];
    for (let k = 0; k < n * 3; k++) {
        const a = Math.floor(rnd() * n), b = Math.floor(rnd() * n);
        if (a === b) continue;
        const pa = pos.get(`N${a}`)!, pb = pos.get(`N${b}`)!;
        const dx = pb.centerX - pa.centerX, dy = pb.centerY - pa.centerY;
        const [sh, th] = Math.abs(dx) >= Math.abs(dy)
            ? (dx > 0 ? ['right', 'left'] : ['left', 'right'])
            : (dy > 0 ? ['bottom', 'top'] : ['top', 'bottom']);
        edges.push({ ...ref(`e${k}`, `N${a}`, `N${b}`), sourceHandle: sh, targetHandle: th });
    }
    return { pos, edges };
}

const sortedEntries = (m: Map<string, unknown>) => JSON.stringify([...m.entries()].sort(([a], [b]) => (a < b ? -1 : 1)));

describe('approach order and target-side switch (P-2026-12-10-1325)', () => {
    it('(1) Transition at x=220, real spill: transition enters Transition on its right side, 0 crossings in total', () => {
        const { pos, edges } = fsmScene(220);
        const { distributed, total } = render(edges, pos);
        const t = distributed.find(e => e.id === 'FSM.transition')!;
        expect(getBaseSide(t.targetHandle)).toBe('right');
        expect(total).toBe(0);
    });

    it('(1b) approach sort alone: after the spill, transition takes the right end of Transition.top', () => {
        const { pos, edges } = fsmScene(220);
        const { edgeHandles } = computePortDistribution(edges, [...pos.keys()], pos);
        const d = edges.map(e => ({ ...e, ...edgeHandles.get(e.id)! }));
        const t = d.find(e => e.id === 'FSM.transition')!;
        expect(getBaseSide(t.sourceHandle)).toBe('right'); // the spill of §11
        expect(getBaseSide(t.targetHandle)).toBe('top');
        const fr = computeSidePositions(computeSideEndpoints(d, 'Transition', 'top'), pos);
        const mine = fr.get(`${t.targetHandle}:target`)!;
        expect(Math.max(...fr.values())).toBe(mine);
    });

    // §11 table: [today, expected after the change (switch after the spill)]
    const TABLE: [number, number, number][] = [
        [140, 1, 0], [170, 3, 0], [200, 4, 0], [228, 4, 0], [236, 4, 0], [260, 5, 0], [300, 4, 0],
    ];
    it.each(TABLE)('(2) Transition at x=%i: total crossings never above today (%i), equal to %i', (tx, today, expected) => {
        const { pos, edges } = fsmScene(tx);
        const { total } = render(edges, pos);
        expect(total).toBeLessThanOrEqual(today);
        expect(total).toBe(expected);
    });

    it('(3) synthetic grids: 10 nodes <= 73 crossings, 40 nodes == 1593 (detours above the cap, P-2026-12-11-1935)', () => {
        const g10 = grid(10, 4, 7);
        const g40 = grid(40, 8, 11);
        expect(render(g10.edges, g10.pos).total).toBeLessThanOrEqual(73);
        expect(render(g40.edges, g40.pos).total).toBe(1593);
    });

    it('a pinned target is never switched', () => {
        const { pos, edges } = fsmScene(220);
        const pinned = edges.map(e => (e.id === 'FSM.transition' ? { ...e, targetPinned: true } : e));
        const { edgeHandles } = distributeWithApproachSwitch(pinned, [...pos.keys()], pos);
        expect(getBaseSide(edgeHandles.get('FSM.transition')!.targetHandle)).toBe('top');
    });

    it('no switch → bit-identical to computePortDistribution (40-node grid above the rect cap; direct fan)', () => {
        // East fan of portDistribution.test.ts: a hub and four leaves, every route direct.
        const fan: Pos = new Map([['hub', R(0, 180, 140, 53)]]);
        const fanEdges: Ed[] = [];
        for (let i = 0; i < 4; i++) {
            fan.set(`leaf${i}`, R(600, i * 120, 140, 53));
            fanEdges.push({ ...ref(`e${i}`, 'hub', `leaf${i}`), sourceHandle: 'right-0', targetHandle: 'left-0' });
        }
        for (const s of [grid(40, 8, 11), { pos: fan, edges: fanEdges }]) {
            const ids = [...s.pos.keys()];
            const a = distributeWithApproachSwitch(s.edges, ids, s.pos);
            const b = computePortDistribution(s.edges, ids, s.pos);
            expect(sortedEntries(a.edgeHandles)).toBe(sortedEntries(b.edgeHandles));
        }
    });

    it('(5) determinism: same input same handles, reversed edge order same handles', () => {
        for (const s of [fsmScene(220), fsmScene(170), grid(10, 4, 7)]) {
            const ids = [...s.pos.keys()];
            const a = distributeWithApproachSwitch(s.edges, ids, s.pos).edgeHandles;
            const b = distributeWithApproachSwitch(s.edges, ids, s.pos).edgeHandles;
            const c = distributeWithApproachSwitch([...s.edges].reverse(), ids, s.pos).edgeHandles;
            expect(sortedEntries(b)).toBe(sortedEntries(a));
            expect(sortedEntries(c)).toBe(sortedEntries(a));
            const fa = computeSidePositions(computeSideEndpoints(s.edges.map(e => ({ ...e, ...a.get(e.id)! })), ids[ids.length - 1], 'top'), s.pos);
            const fc = computeSidePositions(computeSideEndpoints([...s.edges].reverse().map(e => ({ ...e, ...c.get(e.id)! })), ids[ids.length - 1], 'top'), s.pos);
            expect(sortedEntries(fc)).toBe(sortedEntries(fa));
        }
    });
});
