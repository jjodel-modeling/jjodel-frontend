/**
 * Node-local side swap (P-2026-12-10-2250): two reference ends on different sides of a shared
 * node, whose pass-1 routes cross near that node, trade sides. Scenes from
 * docs/discovery/discovery_2026-12-10_node_local_repair.md (canvas = screenshot px / 2).
 */
import { describe, it, expect } from 'vitest';
import { computePortDistribution, type NodePosition } from '../portDistribution';
import { laneEdgesFromLayout, computeLaneShifts, applyLaneShifts } from '../edgeLanes';
import { distributeWithApproachSwitch, approachSideSwitches, nodeLocalSideSwaps } from '../approachSideSwitch';
import { chooseEdgeSides } from '../edgeRouting';

type Pt = { x: number; y: number };
type Ed = { id: string; source: string; target: string; type: string; sourceHandle: string; targetHandle: string };
type Pos = Map<string, NodePosition>;
type Scene = { pos: Pos; edges: Ed[] };

const R = (x: number, y: number, w: number, h: number): NodePosition => ({ centerX: x + w / 2, centerY: y + h / 2, width: w, height: h });
const half = (x: number, y: number, w: number, h: number) => R(x / 2, y / 2, w / 2, h / 2);
const S = (id: string, source: string, target: string, sh = 'bottom', th = 'top'): Ed => ({ id, source, target, type: 'reference', sourceHandle: sh, targetHandle: th });
const rectsOf = (pos: Pos) => [...pos.values()].map(p => ({ x: p.centerX - p.width! / 2, y: p.centerY - p.height! / 2, width: p.width!, height: p.height! }));
const apply = (edges: Ed[], h: Map<string, { sourceHandle: string; targetHandle: string }>): Ed[] =>
    edges.map(e => { const x = h.get(e.id); return x ? { ...e, ...x } : e; });

/** The pipeline result: handles of the shipped distribution. */
const distributed = (s: Scene) => apply(s.edges, distributeWithApproachSwitch(s.edges, [...s.pos.keys()], s.pos).edgeHandles as never);

/** The distribution before the node-local swap: first pass, approach switch, second pass. */
function withoutSwap(s: Scene) {
    const ids = [...s.pos.keys()];
    const first = computePortDistribution(s.edges, ids, s.pos);
    const d = apply(s.edges, first.edgeHandles as never);
    const sw = approachSideSwitches(d, s.pos);
    if (sw.size === 0) return first.edgeHandles;
    return computePortDistribution(d.map(e => (sw.has(e.id) ? { ...e, targetHandle: sw.get(e.id)! } : e)), ids, s.pos).edgeHandles;
}

/** The drawn polylines, lanes applied. */
function laned(d: Ed[], pos: Pos): { id: string; points: Pt[] }[] {
    const ps = laneEdgesFromLayout(d as never, pos, rectsOf(pos)) as { id: string; points: Pt[] }[];
    const sh = computeLaneShifts(ps as never);
    return ps.map(p => ({ id: p.id, points: applyLaneShifts(p.points, sh.get(p.id)) }));
}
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
function total(ps: { points: Pt[] }[]): number {
    let n = 0;
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) n += crossings(ps[i].points, ps[j].points);
    return n;
}
const pairCrossings = (s: Scene, a: string, b: string) => {
    const ps = laned(distributed(s), s.pos);
    return crossings(ps.find(p => p.id === a)!.points, ps.find(p => p.id === b)!.points);
};
const base = (h: string) => h.split('-')[0];
const sidesOf = (s: Scene, id: string) => { const e = distributed(s).find(x => x.id === id)!; return `${base(e.sourceHandle)}->${base(e.targetHandle)}`; };

// Petri net, P-2026-12-10-2250 scene 1.
const petri = (): Scene => ({
    pos: new Map([['Place', half(113, 580, 277, 120)], ['TPArc', R(418, 20, 139, 100)], ['PTArc', R(600, 220, 139, 83)], ['PetriNet', R(30, 120, 139, 90)]]),
    edges: [S('PTArc.input', 'PTArc', 'Place', 'left', 'top'), S('TPArc.output', 'TPArc', 'Place', 'left', 'right'), S('PetriNet.places', 'PetriNet', 'Place', 'bottom', 'top')],
});
// AssociationStateState / Transition, scene 2, with a node between them; ass3 renames the ids so they sort the other way.
const ass = (tId: string, aId: string): Scene => ({
    pos: new Map([['AssociationStateState', half(247, 1640, 313, 65)], ['Transition', half(215, 362, 278, 65)], ['Middle', half(200, 700, 516, 700)]]),
    edges: [S(tId, 'AssociationStateState', 'Transition', 'top', 'right'), S(aId, 'Transition', 'AssociationStateState', 'bottom', 'right')],
});

const FSM_EDGES: Ed[] = [
    S('FSM.ownedState', 'FSM', 'State'), S('FSM.initialState', 'FSM', 'State'),
    S('FSM.currentState', 'FSM', 'State'), S('FSM.finalState', 'FSM', 'State'),
    S('FSM.transition', 'FSM', 'Transition'),
    S('State.outgoingTransition', 'State', 'Transition'), S('State.incomingTransition', 'State', 'Transition'),
    S('State.owningFSM', 'State', 'FSM'),
    S('Transition.source', 'Transition', 'State'), S('Transition.target', 'Transition', 'State'),
];
const fsmShot = (tr: string): Ed[] => FSM_EDGES.map(e => e.id === 'FSM.transition' ? { ...e, sourceHandle: 'right', targetHandle: tr }
    : e.id === 'State.owningFSM' ? { ...e, sourceHandle: 'top', targetHandle: 'bottom' }
    : e.source === 'Transition' ? { ...e, sourceHandle: 'top', targetHandle: 'bottom' } : e);
const unchangedScenes: [string, Scene][] = [
    ['img1', { pos: new Map([['FSM', half(66, 78, 277, 158)], ['State', half(102, 563, 278, 170)], ['Transition', half(138, 1043, 277, 210)]]), edges: fsmShot('top') }],
    ['img2', { pos: new Map([['FSM', half(66, 78, 277, 158)], ['State', half(102, 563, 278, 170)], ['Transition', half(102, 1010, 278, 210)]]), edges: fsmShot('right') }],
    ['Automaton', {
        pos: new Map([['Automaton', R(-40, 40, 139, 88)], ['State', R(60, 200, 139, 70)], ['Transition', R(-24, 300, 139, 92)], ['AlphabetSymbol', R(146, 420, 139, 80)]]),
        edges: [S('Automaton.alphabet', 'Automaton', 'AlphabetSymbol'), S('Transition.symbol', 'Transition', 'AlphabetSymbol'),
            S('Automaton.states', 'Automaton', 'State', 'bottom', 'top'), S('Automaton.transitions', 'Automaton', 'Transition', 'left', 'left')],
    }],
    ['Statemachine', {
        pos: new Map([['Statemachine', R(20, 25, 139, 60)], ['State', R(130, 190, 139, 80)], ['Signal', R(230, 200, 139, 100)]]),
        edges: [S('Statemachine.states', 'Statemachine', 'State', 'right', 'top'), S('Statemachine.signals', 'Statemachine', 'Signal', 'right', 'top')],
    }],
];
// The section 11 x-table of discovery_2026-12-10_port_approach_order.md: Transition at x = tx, sides from chooseEdgeSides.
const X_TABLE = [100, 140, 170, 200, 220, 230, 236, 240, 260, 300];
function xScene(tx: number): Scene {
    const pos: Pos = new Map([['FSM', R(120, 40, 186, 110)], ['State', R(150, 270, 256, 110)], ['Transition', R(tx, 500, 200, 70)]]);
    const box = (id: string) => rectsOf(new Map([[id, pos.get(id)!]]))[0];
    const edges = FSM_EDGES.map(e => {
        const c = chooseEdgeSides(box(e.source), box(e.target));
        return { ...e, sourceHandle: c.sourceSide, targetHandle: c.targetSide };
    });
    return { pos, edges };
}

function grid(n: number, cols: number, seed: number): Scene {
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
    return { pos, edges };
}

describe('node-local side swap (P-2026-12-10-2250)', () => {
    it('Petri: input and output no longer cross near Place', () => {
        const s = petri();
        expect(pairCrossings(s, 'PTArc.input', 'TPArc.output')).toBe(0);
        expect(total(laned(distributed(s), s.pos))).toBe(0);
        expect(sidesOf(s, 'PTArc.input')).toBe('left->right');
        expect(sidesOf(s, 'TPArc.output')).toBe('left->top');
    });

    for (const [name, t, a] of [['ass2', 'AssociationStateState.transition', 'Transition.associationStateState'], ['ass3', 'e2.transition', 'e1.associationStateState']] as const) {
        it(`${name}: transition leaves AssociationStateState.right, associationStateState enters its top`, () => {
            const s = ass(t, a);
            expect(pairCrossings(s, t, a)).toBe(0);
            expect(total(laned(distributed(s), s.pos))).toBe(0);
            expect(sidesOf(s, t)).toBe('right->right');
            expect(sidesOf(s, a)).toBe('bottom->top');
        });
    }

    for (const [name, s] of unchangedScenes) {
        it(`${name}: distribution identical to the one without the swap`, () => {
            expect(distributeWithApproachSwitch(s.edges, [...s.pos.keys()], s.pos).edgeHandles).toEqual(withoutSwap(s));
        });
    }

    it('section 11 x-table: distribution identical to the one without the swap', () => {
        for (const tx of X_TABLE) {
            const s = xScene(tx);
            expect(distributeWithApproachSwitch(s.edges, [...s.pos.keys()], s.pos).edgeHandles, `x=${tx}`).toEqual(withoutSwap(s));
        }
    });

    it('grid10: crossings not above 63 (70 without the swap)', () => {
        const s = grid(10, 4, 7);
        expect(total(laned(distributed(s), s.pos))).toBeLessThanOrEqual(63);
    });

    it('grid40: above the cap, nothing swaps (1593 crossings, detours above the cap, P-2026-12-11-1935)', () => {
        const s = grid(40, 8, 11);
        expect(distributeWithApproachSwitch(s.edges, [...s.pos.keys()], s.pos).edgeHandles).toEqual(withoutSwap(s));
        expect(total(laned(distributed(s), s.pos))).toBe(1593);
    });

    it('no positions: no swap', () => {
        expect(nodeLocalSideSwaps(petri().edges).size).toBe(0);
    });
});
