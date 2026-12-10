import { describe, it, expect } from 'vitest';
import { computeManhattanPath, parsePathPoints } from '../edgeUtils';
import { computeSideEndpoints, computeSidePositions } from '../handlePosition';
import type { NodePosition, Side } from '../portDistribution';

// P-2026-12-10-1610, item 2: Alfonso's second screenshot (C-2026-12-10-1316). Two direct references
// between StateMachine and State share State.top and the same partner, so the partner centre ties.
// The tie is broken by where each one ends on the partner, projected on the side's axis.

type Box = { x: number; y: number; width: number; height: number };
type Pt = { x: number; y: number };
type E = { id: string; source: string; target: string; sourceHandle: string; targetHandle: string; type: string };

const posOf = (nodes: Record<string, Box>) => new Map<string, NodePosition>(Object.entries(nodes).map(([id, b]) =>
    [id, { centerX: b.x + b.width / 2, centerY: b.y + b.height / 2, width: b.width, height: b.height }]));

function fraction(edges: E[], pos: Map<string, NodePosition>, nodeId: string, handleId: string, role: 'source' | 'target'): number {
    const side = handleId.split('-')[0] as Side;
    return computeSidePositions(computeSideEndpoints(edges, nodeId, side), pos).get(`${handleId}:${role}`)!;
}

/** Point of a handle on its box, at the fraction the side gives it. */
function at(nodes: Record<string, Box>, edges: E[], pos: Map<string, NodePosition>, nodeId: string, handleId: string, role: 'source' | 'target'): Pt {
    const b = nodes[nodeId];
    const f = fraction(edges, pos, nodeId, handleId, role);
    switch (handleId.split('-')[0]) {
        case 'top': return { x: b.x + f * b.width, y: b.y };
        case 'bottom': return { x: b.x + f * b.width, y: b.y + b.height };
        case 'left': return { x: b.x, y: b.y + f * b.height };
        default: return { x: b.x + b.width, y: b.y + f * b.height };
    }
}

function route(nodes: Record<string, Box>, edges: E[], pos: Map<string, NodePosition>, e: E): Pt[] {
    const s = at(nodes, edges, pos, e.source, e.sourceHandle, 'source');
    const t = at(nodes, edges, pos, e.target, e.targetHandle, 'target');
    type S = Parameters<typeof computeManhattanPath>[2];
    return parsePathPoints(computeManhattanPath(s.x, s.y, e.sourceHandle.split('-')[0] as S, t.x, t.y, e.targetHandle.split('-')[0] as S));
}

/** Proper crossings: a horizontal run of one path through a vertical run of the other, ends excluded. */
function crossings(a: Pt[], b: Pt[]): number {
    const segs = (p: Pt[]) => p.slice(1).map((q, i) => [p[i], q] as const);
    let n = 0;
    for (const [p, q] of segs(a)) for (const [r, s] of segs(b)) {
        const hv: [Pt, Pt, Pt, Pt] | undefined = Math.abs(p.y - q.y) < 0.5 && Math.abs(r.x - s.x) < 0.5 ? [p, q, r, s]
            : Math.abs(r.y - s.y) < 0.5 && Math.abs(p.x - q.x) < 0.5 ? [r, s, p, q] : undefined;
        if (!hv) continue;
        const [h1, h2, v1, v2] = hv;
        if (v1.x > Math.min(h1.x, h2.x) && v1.x < Math.max(h1.x, h2.x)
            && h1.y > Math.min(v1.y, v2.y) && h1.y < Math.max(v1.y, v2.y)) n++;
    }
    return n;
}

describe('partner-side tie-break on State.top (screenshot scene)', () => {
    const NODES: Record<string, Box> = {
        StateMachine: { x: 0, y: 0, width: 134, height: 66 },
        State: { x: 60, y: 300, width: 180, height: 66 },
    };
    const POS = posOf(NODES);
    // Both id orders: the edge id tiebreak alone would put them one way in the first and the other way in the second.
    const ORDERS: [string, string][] = [['a_state', 'b_stateMachine'], ['b_state', 'a_stateMachine']];
    const edgesFor = ([stateId, smId]: [string, string]): E[] => [
        { id: stateId, source: 'StateMachine', target: 'State', sourceHandle: 'bottom-0', targetHandle: 'top-1', type: 'reference' },
        { id: smId, source: 'State', target: 'StateMachine', sourceHandle: 'top-0', targetHandle: 'right-0', type: 'reference' },
    ];

    for (const ids of ORDERS) {
        it(`the \`state\` slot sits left of the \`stateMachine\` slot (ids ${ids.join(', ')})`, () => {
            const edges = edgesFor(ids);
            expect(fraction(edges, POS, 'State', 'top-1', 'target')).toBeLessThan(fraction(edges, POS, 'State', 'top-0', 'source'));
        });

        it(`\`state\` and \`stateMachine\` do not cross (ids ${ids.join(', ')})`, () => {
            const edges = edgesFor(ids);
            expect(crossings(route(NODES, edges, POS, edges[0]), route(NODES, edges, POS, edges[1]))).toBe(0);
        });
    }

    it('deterministic: same fractions under reversed edges', () => {
        for (const ids of ORDERS) {
            const edges = edgesFor(ids);
            const side = (es: E[]) => computeSidePositions(computeSideEndpoints(es, 'State', 'top'), POS);
            expect([...side([...edges].reverse())].sort()).toEqual([...side(edges)].sort());
        }
    });
});

describe('partner-side tie-break: what it leaves alone, and a vertical side', () => {
    it('a facing pair projects equal and keeps matched fractions by edge id', () => {
        const nodes: Record<string, Box> = { A: { x: 0, y: 0, width: 100, height: 60 }, B: { x: 300, y: 0, width: 100, height: 60 } };
        const pos = posOf(nodes);
        const edges: E[] = [
            { id: 'e1', source: 'A', target: 'B', sourceHandle: 'right-0', targetHandle: 'left-0', type: 'reference' },
            { id: 'e2', source: 'B', target: 'A', sourceHandle: 'left-1', targetHandle: 'right-1', type: 'reference' },
        ];
        expect(fraction(edges, pos, 'A', 'right-0', 'source')).toBe(fraction(edges, pos, 'B', 'left-0', 'target'));
        expect(fraction(edges, pos, 'A', 'right-1', 'target')).toBe(fraction(edges, pos, 'B', 'left-1', 'source'));
        expect(fraction(edges, pos, 'A', 'right-0', 'source')).toBeLessThan(fraction(edges, pos, 'A', 'right-1', 'target'));
    });

    it('vertical side: on State.left the end on the partner right (its centre in y) sits above the end on its bottom', () => {
        const nodes: Record<string, Box> = {
            StateMachine: { x: 0, y: 0, width: 134, height: 66 },
            State: { x: 300, y: 60, width: 180, height: 66 },
        };
        const pos = posOf(nodes);
        for (const [stateId, smId] of [['a_state', 'b_stateMachine'], ['b_state', 'a_stateMachine']]) {
            const edges: E[] = [
                { id: stateId, source: 'StateMachine', target: 'State', sourceHandle: 'right-0', targetHandle: 'left-1', type: 'reference' },
                { id: smId, source: 'State', target: 'StateMachine', sourceHandle: 'left-0', targetHandle: 'bottom-0', type: 'reference' },
            ];
            expect(fraction(edges, pos, 'State', 'left-1', 'target')).toBeLessThan(fraction(edges, pos, 'State', 'left-0', 'source'));
        }
    });
});
