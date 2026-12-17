// P-2026-12-17-0820: `then` and `else` of If cross twice on Alfonso's gcd2 after Auto layout.
// One crossing comes from the tree detour column (nearest clear one, blind to the other edge
// ends), the other from the pair's turn levels, out of the slot swaps' reach.
// Discovery: docs/discovery/discovery_2026-12-17_tree_detour.md.
import { afterEach, describe, expect, it } from 'vitest';
import { computeTreeConnectorPath, parsePathSubPaths, type NodeRect, type TreeBranch } from '../edgeUtils';
import { applyLaneShifts, laneEdgesFromLayout, type LaneOffset } from '../edgeLanes';
import { laneShiftsWithSlotSwaps, levelSwaps } from '../routeSlotSwaps';
import { setSlotSwaps } from '../handlePosition';
import type { NodePosition } from '../portDistribution';

type Pt = { x: number; y: number };

/** Crossings of two orthogonal polylines (interior points only, as the probe counts them). */
function crossings(a: Pt[], b: Pt[]): number {
    let n = 0;
    for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) {
        const aH = Math.abs(a[i - 1].y - a[i].y) < 0.5, aV = Math.abs(a[i - 1].x - a[i].x) < 0.5;
        const bH = Math.abs(b[j - 1].y - b[j].y) < 0.5, bV = Math.abs(b[j - 1].x - b[j].x) < 0.5;
        const hv = aH && bV ? [a[i - 1], a[i], b[j - 1], b[j]] : aV && bH ? [b[j - 1], b[j], a[i - 1], a[i]] : undefined;
        if (!hv) continue;
        const [h0, h1, v0, v1] = hv;
        const x = v0.x, y = h0.y;
        if (x > Math.min(h0.x, h1.x) + 0.5 && x < Math.max(h0.x, h1.x) - 0.5
            && y > Math.min(v0.y, v1.y) + 0.5 && y < Math.max(v0.y, v1.y) - 0.5) n++;
    }
    return n;
}

// gcd2 (fixture alfonso_tiny_gcd2.jjodel) after the second toolbar Auto layout on trunk a445e5045:
// node boxes and the handles applyDistribution assigned, from the page snapshot. Node and edge ids
// are renamed keeping their original sort order, which the slot ties read.
const NODES: Array<[string, number, number, number, number]> = [
    ['n00_Program', 48, 48, 140, 60], ['n01_Decl', 472, 1112, 140, 60], ['n02_BoolType', 632, 1408, 140, 34],
    ['n03_RangeType', 448, 1408, 140, 80], ['n04_While', 240, 520, 140, 34], ['n05_If', 472, 520, 140, 34],
    ['n06_Assign', 648, 512, 140, 34], ['n07_Block', 832, 512, 140, 34], ['n08_IntLit', 280, 856, 140, 60],
    ['n09_VarRef', 464, 872, 140, 34], ['n10_BinaryExpr', 616, 976, 140, 60], ['n11_UnaryExpr', 120, 976, 140, 60],
    ['n12_Stmt', 416, 256, 140, 34], ['n13_Type', 472, 1320, 140, 34], ['n14_Expr', 472, 712, 140, 34],
    ['n15_Break', 408, 416, 140, 34], ['n16_Continue', 120, 416, 140, 34],
];
const EDGES: Array<[string, string, string, 'ref' | 'inh', string, string]> = [
    ['e00_ref', 'Program', 'Decl', 'ref', 'bottom-1', 'left-0'],
    ['e01_inh', 'BoolType', 'Type', 'inh', 'top-0', 'bottom-0'],
    ['e02_inh', 'RangeType', 'Type', 'inh', 'top-0', 'bottom-0'],
    ['e03_inh', 'While', 'Stmt', 'inh', 'top-0', 'bottom-0'],
    ['e04_inh', 'If', 'Stmt', 'inh', 'top-0', 'bottom-0'],
    ['e05_inh', 'Assign', 'Stmt', 'inh', 'top-0', 'bottom-0'],
    ['e06_inh', 'Block', 'Stmt', 'inh', 'top-0', 'bottom-0'],
    ['e07_inh', 'IntLit', 'Expr', 'inh', 'top-0', 'bottom-0'],
    ['e08_inh', 'VarRef', 'Expr', 'inh', 'top-0', 'bottom-0'],
    ['e09_inh', 'BinaryExpr', 'Expr', 'inh', 'top-0', 'bottom-0'],
    ['e10_inh', 'UnaryExpr', 'Expr', 'inh', 'top-0', 'bottom-0'],
    ['e11_ref', 'Program', 'Stmt', 'ref', 'bottom-0', 'left-0'],
    ['e12_ref', 'Decl', 'Type', 'ref', 'bottom-0', 'top-0'],
    ['e13_ref', 'Decl', 'Expr', 'ref', 'top-0', 'bottom-1'],
    ['e14_ref', 'While', 'Expr', 'ref', 'right-0', 'top-0'],
    ['e15_ref', 'While', 'Stmt', 'ref', 'top-1', 'left-1'],
    ['e16_cond', 'If', 'Expr', 'ref', 'bottom-0', 'top-1'],
    ['e17_else', 'If', 'Stmt', 'ref', 'top-1', 'bottom-1'],
    ['e18_then', 'If', 'Stmt', 'ref', 'top-2', 'bottom-2'],
    ['e19_ref', 'Assign', 'Decl', 'ref', 'left-0', 'top-1'],
    ['e20_ref', 'Assign', 'Expr', 'ref', 'bottom-0', 'right-0'],
    ['e21_ref', 'Block', 'Stmt', 'ref', 'left-0', 'bottom-3'],
    ['e22_ref', 'VarRef', 'Decl', 'ref', 'bottom-0', 'top-0'],
    ['e23_ref', 'BinaryExpr', 'Expr', 'ref', 'top-1', 'bottom-2'],
    ['e24_ref', 'BinaryExpr', 'Expr', 'ref', 'top-2', 'bottom-3'],
    ['e25_ref', 'UnaryExpr', 'Expr', 'ref', 'top-1', 'left-0'],
    ['e26_inh', 'Break', 'Stmt', 'inh', 'top-0', 'bottom-0'],
    ['e27_inh', 'Continue', 'Stmt', 'inh', 'top-0', 'bottom-0'],
];

function gcd2() {
    const idOf = new Map(NODES.map(([id]) => [id.slice(4), id]));
    const positions = new Map<string, NodePosition>(NODES.map(([id, x, y, w, h]) => [id, { centerX: x + w / 2, centerY: y + h / 2, width: w, height: h } as NodePosition]));
    const rects = NODES.map(([, x, y, w, h]) => ({ x, y, width: w, height: h }));
    const treeRects: NodeRect[] = NODES.map(([id, x, y, w, h]) => ({ id, type: 'classNode', rect: { x, y, width: w, height: h } }));
    const edges = EDGES.map(([id, s, t, k, sh, th]) => ({
        id, source: idOf.get(s)!, target: idOf.get(t)!, type: k === 'ref' ? 'reference' : 'inheritance', sourceHandle: sh, targetHandle: th,
        data: { sourceAnchor: { mode: 'auto', side: sh.split('-')[0] }, targetAnchor: { mode: 'auto', side: th.split('-')[0] } },
    }));
    return { positions, rects, treeRects, edges };
}

/** The scene as UnifiedEdge draws it after applyDistribution: lane polylines plus the shifts of the full pass. */
function drawGcd2() {
    const { positions, rects, treeRects, edges } = gcd2();
    const shifts = laneShiftsWithSlotSwaps(edges, positions, rects, treeRects, true);
    const lane = laneEdgesFromLayout(edges, positions, rects, treeRects);
    return lane.map(l => ({ id: l.id, tree: !!l.tree, points: l.tree ? l.points : applyLaneShifts(l.points, shifts.get(l.id)) }));
}

afterEach(() => setSlotSwaps([]));

describe('tree detour column (P1)', () => {
    // A child whose vertical to the bar is blocked by B: the nearer clear column is on the
    // right (338 against 252).
    const branches = (ports?: number[]): TreeBranch[] => [
        { childX: 300, childY: 400, childBottom: 434, edgeId: 'a', childId: 'C1', ports },
        { childX: 600, childY: 400, childBottom: 434, edgeId: 'b', childId: 'C2' },
    ];
    const rects: NodeRect[] = [
        { id: 'P', type: 'classNode', rect: { x: 380, y: 66, width: 140, height: 34 } },
        { id: 'B', type: 'classNode', rect: { x: 260, y: 320, width: 70, height: 34 } },
        { id: 'C1', type: 'classNode', rect: { x: 230, y: 400, width: 140, height: 34 } },
        { id: 'C2', type: 'classNode', rect: { x: 530, y: 400, width: 140, height: 34 } },
    ];
    const branchOf = (ports?: number[]) => {
        const geo = computeTreeConnectorPath(450, 100, branches(ports), [], new Set(['P', 'C1', 'C2']), { detour: { rects, parentId: 'P' } });
        return parsePathSubPaths(geo.barAndBranchesPath).find(p => p.some(q => q.x === 300 && q.y === 400))!;
    };

    it('without ports, or with as many on each side, the nearer column', () => {
        expect(branchOf().some(q => q.x === 338)).toBe(true);
        expect(branchOf([320, 280]).some(q => q.x === 338)).toBe(true);
    });

    it('takes the column whose jog crosses fewer of the child\'s other edge ends', () => {
        const p = branchOf([320]);
        expect(p.some(q => q.x === 252)).toBe(true);
        expect(p.some(q => q.x === 338)).toBe(false);
    });

    it('gcd2: If\'s branch jogs left of Break, away from else\'s end', () => {
        const { positions, treeRects, edges } = gcd2();
        const trees = laneEdgesFromLayout(edges, positions, [], treeRects).filter(l => l.tree).map(l => l.points);
        // The If branch leaves If's top at x 507; trunk jogs right to 556, across else's end at 542.
        const branch = trees.find(p => p.some(q => Math.abs(q.x - 507) < 0.5 && Math.abs(q.y - 516) < 0.5))!;
        expect(branch).toBeDefined();
        expect(branch.some(q => Math.abs(q.x - 400) < 0.5)).toBe(true);
        expect(branch.some(q => Math.abs(q.x - 556) < 0.5)).toBe(false);
    });
});

describe('turn-level swap (P2)', () => {
    // then and else of gcd2 as trunk draws them: two crossings, one on each pair's horizontal.
    const THEN = [{ x: 577, y: 516 }, { x: 577, y: 390 }, { x: 500, y: 390 }, { x: 500, y: 294 }];
    const ELSE = [{ x: 542, y: 516 }, { x: 542, y: 492 }, { x: 557, y: 492 }, { x: 557, y: 335 }, { x: 472, y: 335 }, { x: 472, y: 294 }];
    const pair = (target2 = 'Stmt') => [
        { id: 'else', source: 'If', target: 'Stmt' },
        { id: 'then', source: 'If', target: target2 },
    ];
    const lane = (extra: { id: string; points: Pt[]; tree?: boolean }[] = []) => [{ id: 'else', points: ELSE }, { id: 'then', points: THEN }, ...extra];
    const drawn = (out: Map<string, LaneOffset[]>, id: string) => applyLaneShifts(id === 'then' ? THEN : ELSE, out.get(id));

    it('swaps the levels of a same-ends pair that crosses twice: the pair stops crossing', () => {
        expect(crossings(THEN, ELSE)).toBe(2);
        const out = levelSwaps(pair(), lane(), new Map(), []);
        expect(drawn(out, 'then').map(q => q.y)).toEqual([516, 335, 335, 294]);
        expect(drawn(out, 'else').map(q => q.y)).toEqual([516, 492, 492, 390, 390, 294]);
        expect(crossings(drawn(out, 'then'), drawn(out, 'else'))).toBe(0);
    });

    it('leaves a pair with different ends alone', () => {
        expect(levelSwaps(pair('Other'), lane(), new Map(), []).size).toBe(0);
    });

    // After the swap `then` runs at y 335 over x 500-577: a segment at y 330 over x 560-575 is
    // 5 px from it, and near nothing before.
    const NEAR = [{ x: 560, y: 330 }, { x: 575, y: 330 }];

    it('near-parallels to a tree do not block the swap (P2N)', () => {
        const out = levelSwaps(pair(), lane([{ id: 'tree_Stmt', points: NEAR, tree: true }]), new Map(), []);
        expect(crossings(drawn(out, 'then'), drawn(out, 'else'))).toBe(0);
    });

    it('a near-parallel to another edge blocks it', () => {
        const edges = [...pair(), { id: 'other', source: 'X', target: 'Y' }];
        expect(levelSwaps(edges, lane([{ id: 'other', points: NEAR }]), new Map(), []).size).toBe(0);
    });

    it('a swap that takes an edge into a body is rejected', () => {
        expect(levelSwaps(pair(), lane(), new Map(), [{ x: 450, y: 380, width: 40, height: 20 }]).size).toBe(0);
    });
});

describe('gcd2 after Auto layout', () => {
    it('then and else do not cross', () => {
        const d = drawGcd2();
        const get = (id: string) => d.find(x => x.id === id)!.points;
        expect(crossings(get('e18_then'), get('e17_else'))).toBe(0);
    });
});
