/**
 * P-2026-12-10-2010 Phase 2: rule KN in computeSidePositions. An end is keyed by the far end
 * of its run parallel to the side (direct and detour routes alike); an end whose run ends
 * beyond the own side's extent goes into a band at that end, shallowest turn outermost, so
 * the runs nest instead of crossing.
 * Scenes and numbers: docs/discovery/discovery_2026-12-10_side_switch_extent.md §3, §6.
 * Canvas = screenshot px / 2; Automaton and Statemachine are reconstructions (§3.3).
 */
import { describe, expect, it } from 'vitest';
import { getBaseSide, type NodePosition, type Side } from '../portDistribution';
import { computeSideEndpoints, computeSidePositions } from '../handlePosition';
import { laneEdgesFromLayout, computeLaneShifts, applyLaneShifts } from '../edgeLanes';
import { chooseEdgeSides } from '../edgeRouting';
import { distributeWithApproachSwitch } from '../approachSideSwitch';

type Pt = { x: number; y: number };
type Ed = { id: string; source: string; target: string; type: string; sourceHandle: string; targetHandle: string };
type Pos = Map<string, NodePosition>;

const R = (x: number, y: number, w: number, h: number): NodePosition =>
    ({ centerX: x + w / 2, centerY: y + h / 2, width: w, height: h });
const half = (x: number, y: number, w: number, h: number) => R(x / 2, y / 2, w / 2, h / 2);
const rectOf = (p: NodePosition) =>
    ({ x: p.centerX - p.width! / 2, y: p.centerY - p.height! / 2, width: p.width!, height: p.height! });
const S = (id: string, source: string, target: string, sh = 'bottom', th = 'top'): Ed =>
    ({ id, source, target, type: 'reference', sourceHandle: sh, targetHandle: th });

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

/** Distribution as the canvas runs it: port distribution, the switch, the second pass. */
function distribute(edges: Ed[], pos: Pos): Ed[] {
    const h = distributeWithApproachSwitch(edges, [...pos.keys()], pos).edgeHandles;
    return edges.map(e => ({ ...e, ...(h.get(e.id) ?? {}) }));
}

/** Laned polylines as drawn, and the crossing counts. */
function drawn(d: Ed[], pos: Pos) {
    const ps0 = laneEdgesFromLayout(d, pos, [...pos.values()].map(rectOf));
    const shifts = computeLaneShifts(ps0);
    const ps = ps0.map(p => ({ id: p.id, points: applyLaneShifts(p.points, shifts.get(p.id)) }));
    const get = (id: string) => ps.find(p => p.id === id)!.points;
    let total = 0;
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) total += crossings(ps[i].points, ps[j].points);
    return {
        total,
        pair: (a: string, b: string) => crossings(get(a), get(b)),
        of: (a: string) => ps.reduce((n, p) => n + (p.id === a ? 0 : crossings(get(a), p.points)), 0),
    };
}

/** Fraction of each end on one side, by edge id. */
function sideFractions(d: Ed[], nodeId: string, side: Side, pos: Pos): Map<string, number> {
    const eps = computeSideEndpoints(d, nodeId, side);
    const f = computeSidePositions(eps, pos);
    return new Map(eps.map(ep => [ep.edgeId!, f.get(`${ep.handleId}:${ep.role}`)!] as const));
}

const FSM_EDGES: Ed[] = [
    S('FSM.ownedState', 'FSM', 'State'), S('FSM.initialState', 'FSM', 'State'),
    S('FSM.currentState', 'FSM', 'State'), S('FSM.finalState', 'FSM', 'State'),
    S('FSM.transition', 'FSM', 'Transition'),
    S('State.outgoingTransition', 'State', 'Transition'), S('State.incomingTransition', 'State', 'Transition'),
    S('State.owningFSM', 'State', 'FSM'),
    S('Transition.source', 'Transition', 'State'), S('Transition.target', 'Transition', 'State'),
];
/** Load sides of Alfonso's screenshots: `transition` leaves FSM.right, the back references go up. */
const fsmShot = (transitionTarget: Side): Ed[] => FSM_EDGES.map(e =>
    e.id === 'FSM.transition' ? { ...e, sourceHandle: 'right', targetHandle: transitionTarget }
        : e.id === 'State.owningFSM' || e.source === 'Transition' ? { ...e, sourceHandle: 'top', targetHandle: 'bottom' }
            : e);

const IMG1: Pos = new Map([['FSM', half(66, 78, 277, 158)], ['State', half(102, 563, 278, 170)], ['Transition', half(138, 1043, 277, 210)]]);
const IMG2: Pos = new Map([['FSM', half(66, 78, 277, 158)], ['State', half(102, 563, 278, 170)], ['Transition', half(102, 1010, 278, 210)]]);

describe('KN: img1, the corridor of FSM.transition runs inside Transition extent', () => {
    it('transition takes the rightmost slot of Transition.top and crosses nothing', () => {
        const d = distribute(fsmShot('top'), IMG1);
        expect(getBaseSide(d.find(e => e.id === 'FSM.transition')!.targetHandle)).toBe('top');
        const f = sideFractions(d, 'Transition', 'top', IMG1);
        expect(f.size).toBe(5);
        expect(f.get('FSM.transition')).toBe(Math.max(...f.values()));
        expect(drawn(d, IMG1).of('FSM.transition')).toBe(0);
    });
});

describe('KN: img2, Alfonso layout, unchanged', () => {
    it('transition stays right->right, the drawing has no crossing', () => {
        const d = distribute(fsmShot('right'), IMG2);
        const t = d.find(e => e.id === 'FSM.transition')!;
        expect([getBaseSide(t.sourceHandle), getBaseSide(t.targetHandle)]).toEqual(['right', 'right']);
        expect(drawn(d, IMG2).total).toBe(0);
    });
});

describe('KN: ends that approach one side from the same direction nest', () => {
    it('Automaton: symbol takes the slot left of alphabet on AlphabetSymbol.top, no crossing between them', () => {
        const pos: Pos = new Map([['Automaton', R(-40, 40, 139, 88)], ['State', R(60, 200, 139, 70)],
            ['Transition', R(-24, 300, 139, 92)], ['AlphabetSymbol', R(146, 420, 139, 80)]]);
        const d = distribute([S('Automaton.alphabet', 'Automaton', 'AlphabetSymbol'), S('Transition.symbol', 'Transition', 'AlphabetSymbol'),
            S('Automaton.states', 'Automaton', 'State'), S('Automaton.transitions', 'Automaton', 'Transition', 'left', 'left')], pos);
        const f = sideFractions(d, 'AlphabetSymbol', 'top', pos);
        expect(f.get('Transition.symbol')!).toBeLessThan(f.get('Automaton.alphabet')!);
        expect(drawn(d, pos).pair('Automaton.alphabet', 'Transition.symbol')).toBe(0);
    });

    it('Statemachine: states takes the slot below signals on Statemachine.right, no crossing between them', () => {
        const pos: Pos = new Map([['Statemachine', R(20, 25, 139, 60)], ['State', R(130, 190, 139, 80)], ['Signal', R(230, 200, 139, 100)]]);
        const d = distribute([S('Statemachine.states', 'Statemachine', 'State', 'right', 'top'),
            S('Statemachine.signals', 'Statemachine', 'Signal', 'right', 'top')], pos);
        const f = sideFractions(d, 'Statemachine', 'right', pos);
        expect(f.get('Statemachine.states')!).toBeGreaterThan(f.get('Statemachine.signals')!);
        expect(drawn(d, pos).pair('Statemachine.states', 'Statemachine.signals')).toBe(0);
    });
});

describe('KN: no regression on the earlier fixtures', () => {
    it('the x-table of discovery_2026-12-10_port_approach_order.md §11 stays at 0 crossings', () => {
        for (const tx of [100, 140, 170, 200, 220, 230, 236, 240, 260, 300]) {
            const pos: Pos = new Map([['FSM', R(120, 40, 186, 110)], ['State', R(150, 270, 256, 110)], ['Transition', R(tx, 500, 200, 70)]]);
            const loaded = FSM_EDGES.map(e => {
                const c = chooseEdgeSides(rectOf(pos.get(e.source)!), rectOf(pos.get(e.target)!));
                return { ...e, sourceHandle: c.sourceSide, targetHandle: c.targetSide };
            });
            expect({ tx, total: drawn(distribute(loaded, pos), pos).total }).toEqual({ tx, total: 0 });
        }
    });

    it('grids do not cross more than before KN (grid10 73, grid40 1593 with detours above the cap, P-2026-12-11-1935)', () => {
        const grid = (n: number, cols: number, seed: number) => {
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
                const [sh, th] = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? ['right', 'left'] : ['left', 'right']) : (dy > 0 ? ['bottom', 'top'] : ['top', 'bottom']);
                edges.push(S(`e${k}`, `N${a}`, `N${b}`, sh, th));
            }
            return drawn(distribute(edges, pos), pos).total;
        };
        expect(grid(10, 4, 7)).toBeLessThanOrEqual(73);
        expect(grid(40, 8, 11)).toBeLessThanOrEqual(1593);
    });
});
