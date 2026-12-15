// Route-aware slot swaps (P-2026-12-13-2327): two ends of the same side whose drawn paths cross
// next to the node trade slots. Discovery: docs/discovery/discovery_2026-12-13_route_aware_slots.md.
import { afterEach, describe, expect, it } from 'vitest';
import { allScenes, distReal, loadSides, R, rectsOf, type Ed, type Pos } from './treeCorridorScenes';
import { audit, render } from './overlapAudit';
import { setSlotSwaps } from '../handlePosition';
import { laneShiftsWithSlotSwaps, nodeCrossingPairs } from '../routeSlotSwaps';
import type { NodeRect } from '../edgeUtils';

// Case 2 of the prompt: Tiny form 2 as the EBNF importer derives it, after the toolbar Auto
// layout on the page (probe scene tiny2ebnf, 2026-12-14). On Decl top, `init` (Decl->Expr)
// leaves left round the other nodes and crosses `var` (VarRef->Decl) 28 px above Decl.
const NODES: Array<[string, number, number, number, number]> = [
    ['Stmt', 488, 256, 140, 34], ['Type', 368, 1280, 140, 34], ['Expr', 480, 664, 140, 34], ['Program', 48, 48, 140, 60],
    ['Decl', 368, 1080, 140, 60], ['BoolType', 344, 1376, 140, 34], ['RangeType', 520, 1376, 140, 80], ['While', 304, 488, 140, 34],
    ['If', 480, 488, 140, 34], ['Assign', 664, 488, 140, 34], ['Block', 840, 488, 140, 34], ['IntLit', 200, 816, 140, 60],
    ['VarRef', 376, 824, 140, 34], ['BinaryExpr', 488, 936, 140, 60], ['UnaryExpr', 672, 936, 140, 60],
];
const REFS: Array<[string, string, string]> = [
    ['p26_89', 'If', 'Stmt'], ['p25_88', 'If', 'Expr'], ['p24_86', 'While', 'Stmt'], ['p22_79', 'Program', 'Stmt'],
    ['p22_78', 'Program', 'Decl'], ['p22_80', 'Decl', 'Type'], ['p23_81', 'Decl', 'Expr'], ['p24_85', 'While', 'Expr'],
    ['p26_90', 'If', 'Stmt'], ['p27_92', 'Assign', 'Decl'], ['p28_93', 'Assign', 'Expr'], ['p29_95', 'Block', 'Stmt'],
    ['p31_98', 'VarRef', 'Decl'], ['p32_100', 'BinaryExpr', 'Expr'], ['p32_101', 'BinaryExpr', 'Expr'], ['p33_103', 'UnaryExpr', 'Expr'],
];
const SUPERS: Record<string, string> = {
    BoolType: 'Type', RangeType: 'Type', While: 'Stmt', If: 'Stmt', Assign: 'Stmt', Block: 'Stmt',
    IntLit: 'Expr', VarRef: 'Expr', BinaryExpr: 'Expr', UnaryExpr: 'Expr',
};
const INIT = 'p23_81', VAR = 'p31_98';

function tiny2ebnf(): { edges: Ed[]; pos: Pos } {
    const pos: Pos = new Map(NODES.map(([n, x, y, w, h]) => [n, R(x, y, w, h)]));
    const edges: Ed[] = REFS.map(([id, s, t]) => ({ id, source: s, target: t, type: 'reference', sourceHandle: 'bottom', targetHandle: 'top' }));
    for (const [c, sup] of Object.entries(SUPERS)) edges.push({ id: `inh_${c}`, source: c, target: sup, type: 'inheritance', sourceHandle: 'top', targetHandle: 'bottom' });
    return { edges, pos };
}

/** Runs the pass as applyDistribution does (`enabled` false: the code before it), then measures the canvas as drawn. */
function measure(edges: Ed[], pos: Pos, enabled: boolean) {
    const d = distReal(loadSides(edges, pos, 'auto'), pos);
    const nodeRects: NodeRect[] = [...pos.entries()].map(([id, p]) => ({ id, type: 'Class', rect: { x: p.centerX - p.width! / 2, y: p.centerY - p.height! / 2, width: p.width!, height: p.height! } }));
    laneShiftsWithSlotSwaps(d as any, pos, rectsOf(pos), nodeRects, enabled);
    const r = render(edges, pos);
    const drawn = r.paths.filter(p => p.kind === 'edge').map(p => ({ id: p.id, points: p.points }));
    const pairs = nodeCrossingPairs(r.d as any, drawn);
    const a = audit(r.paths);
    return { pairs: pairs.map(p => [p.a, p.b].sort().join('|')), nodeX: pairs.length, x: a.x, col: a.col, near: a.near };
}

afterEach(() => setSlotSwaps([]));

describe('routeSlotSwaps', () => {
    it('case 2 (tiny2ebnf, Decl top): init and var cross by the node without the pass', () => {
        const { edges, pos } = tiny2ebnf();
        const m = measure(edges, pos, false);
        expect(m.pairs).toEqual([[INIT, VAR].sort().join('|')]);
    });

    it('case 2 (tiny2ebnf, Decl top): the pass swaps their slots and removes the crossing', () => {
        const { edges, pos } = tiny2ebnf();
        const before = measure(edges, pos, false);
        const after = measure(edges, pos, true);
        expect(after.pairs).toEqual([]);
        expect(after.x).toBe(before.x - 1);
        expect(after.col).toBeLessThanOrEqual(before.col);
        expect(after.near).toBeLessThanOrEqual(before.near);
    });

    // Audit scenes of the discovery replay (§5), deterministic: nodeX / x / col / near, without ⇒ with the pass.
    // Scenes not listed are all zero, with and without the pass.
    const PINS: Record<string, [number[], number[]]> = {
        tiny: [[1, 12, 1, 6], [0, 11, 1, 6]],
        img2: [[0, 1, 0, 0], [0, 1, 0, 0]],
        automaton: [[1, 2, 0, 0], [0, 1, 0, 0]],
        petri: [[0, 1, 0, 0], [0, 1, 0, 0]],
        p12sw: [[1, 3, 0, 0], [1, 2, 0, 0]],
        grid10: [[1, 62, 9, 6], [1, 62, 9, 6]],
        grid20: [[14, 420, 55, 79], [12, 417, 55, 79]],
        mm30: [[6, 119, 22, 11], [4, 114, 22, 11]],
        mm40: [[5, 112, 15, 16], [2, 109, 14, 16]],
        grid40: [[25, 1660, 223, 170], [23, 1653, 223, 170]],
    };
    for (const sc of allScenes()) {
        it(`audit scene ${sc.name}: no count rises`, () => {
            const b = measure(sc.edges, sc.pos, false), a = measure(sc.edges, sc.pos, true);
            const pin = PINS[sc.name] ?? [[0, 0, 0, 0], [0, 0, 0, 0]];
            expect([b.nodeX, b.x, b.col, b.near]).toEqual(pin[0]);
            expect([a.nodeX, a.x, a.col, a.near]).toEqual(pin[1]);
            expect(a.nodeX).toBeLessThanOrEqual(b.nodeX);
            expect(a.x).toBeLessThanOrEqual(b.x);
            expect(a.col).toBeLessThanOrEqual(b.col);
            expect(a.near).toBeLessThanOrEqual(b.near);
        });
    }
});
