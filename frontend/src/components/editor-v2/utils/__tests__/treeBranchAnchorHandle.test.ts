import { describe, it, expect } from 'vitest';
import {
    computeTreeConnectorPath,
    computeManhattanPath,
    parsePathPoints,
    parsePathSubPaths,
    treeBranchAnchor,
    treeBranchHandleAnchor,
    treeChildBox,
    TREE_DETOUR_CLEARANCE,
    type NodeRect,
    type TreeBranch,
    type TreeHandleBound,
} from '../edgeUtils';
import { computeSideEndpoints, computeSidePositions } from '../handlePosition';

// P-2026-12-10-1610: the scene of Alfonso's screenshot (C-2026-12-10-1316). MgaObject on top, Transition and
// StateMachine below it in one inheritance tree; StateMachine also holds the containment `transition`, which
// leaves its top side. The third reference on StateMachine.top is the assumption of the discovery (§3.4): the
// screenshot puts the inheritance dot at 3/4 of the side, which takes three endpoints there.

type Pt = { x: number; y: number };
type Box = { x: number; y: number; width: number; height: number };

const NODES: Record<string, Box> = {
    MgaObject: { x: 323, y: 50, width: 277, height: 158 },
    Transition: { x: 83, y: 531, width: 277, height: 66 },
    StateMachine: { x: 137, y: 1011, width: 277, height: 66 },
};
const EDGES = [
    { id: 'inh_SM', source: 'StateMachine', target: 'MgaObject', sourceHandle: 'top-1', targetHandle: 'bottom-0', type: 'inheritance' },
    { id: 'inh_T', source: 'Transition', target: 'MgaObject', sourceHandle: 'top-0', targetHandle: 'bottom-0', type: 'inheritance' },
    { id: 'ref_b_transition', source: 'StateMachine', target: 'Transition', sourceHandle: 'top-0', targetHandle: 'bottom-0', type: 'reference' },
    { id: 'ref_a_third', source: 'Transition', target: 'StateMachine', sourceHandle: 'bottom-1', targetHandle: 'top-2', type: 'reference' },
];
const POS = new Map(Object.entries(NODES).map(([id, b]) => [id, { centerX: b.x + b.width / 2, centerY: b.y + b.height / 2, width: b.width, height: b.height }]));
const HANDLE = 8;

/** Where the dot is drawn: the slot computeSidePositions gives the handle (DynamicHandles), on a top or bottom side. */
function slot(nodeId: string, handleId: string, role: 'source' | 'target'): Pt {
    const side = handleId.split('-')[0] as 'top' | 'bottom';
    const b = NODES[nodeId];
    const f = computeSidePositions(computeSideEndpoints(EDGES, nodeId, side), POS).get(`${handleId}:${role}`) ?? 0.5;
    return { x: b.x + f * b.width, y: side === 'top' ? b.y : b.y + b.height };
}

/** The bound React Flow measures for a source handle drawn at `slot`: relative to the node, centred on the slot. */
function bound(nodeId: string, handleId: string): TreeHandleBound {
    const p = slot(nodeId, handleId, 'source');
    const b = NODES[nodeId];
    return { id: handleId, position: 'top', x: p.x - b.x - HANDLE / 2, y: p.y - b.y, width: HANDLE, height: HANDLE };
}

const RECTS: NodeRect[] = Object.entries(NODES).map(([id, rect]) => ({ id, type: 'metaclass', rect }));
const MEMBERS = new Set(['MgaObject', 'Transition', 'StateMachine']);
const PARENT = slot('MgaObject', 'bottom-0', 'target');

function branchFor(nodeId: string, edgeId: string, handleId: string, withHandle = true): TreeBranch {
    const b = NODES[nodeId];
    const box = treeChildBox({ x: b.x, y: b.y, measuredWidth: b.width, measuredHeight: b.height });
    const a = (withHandle ? treeBranchHandleAnchor({ x: b.x, y: b.y }, [bound(nodeId, handleId)], handleId) : undefined)
        ?? treeBranchAnchor(box, 'top');
    return { childX: a.x, childY: a.y, childBottom: b.y + b.height, edgeId, childId: nodeId };
}
const BRANCHES = [branchFor('StateMachine', 'inh_SM', 'top-1'), branchFor('Transition', 'inh_T', 'top-0')];
const tree = (branches = BRANCHES, rects = RECTS) =>
    computeTreeConnectorPath(PARENT.x, PARENT.y, branches, [], MEMBERS, { detour: { rects, parentId: 'MgaObject' } });

const segs = (pts: Pt[]) => pts.slice(1).map((p, i) => [pts[i], p] as const);
/** Length run in parallel with `b` within `tol` px (two lines drawn on top of each other). */
function overlap(a: Pt[], b: Pt[], tol = 6): number {
    let t = 0;
    for (const [p, q] of segs(a)) for (const [r, s] of segs(b)) {
        if (Math.abs(p.x - q.x) < 0.5 && Math.abs(r.x - s.x) < 0.5 && Math.abs(p.x - r.x) < tol) {
            t += Math.max(0, Math.min(Math.max(p.y, q.y), Math.max(r.y, s.y)) - Math.max(Math.min(p.y, q.y), Math.min(r.y, s.y)));
        } else if (Math.abs(p.y - q.y) < 0.5 && Math.abs(r.y - s.y) < 0.5 && Math.abs(p.y - r.y) < tol) {
            t += Math.max(0, Math.min(Math.max(p.x, q.x), Math.max(r.x, s.x)) - Math.max(Math.min(p.x, q.x), Math.min(r.x, s.x)));
        }
    }
    return t;
}
/** Length of the polyline strictly inside the box. */
function inside(pts: Pt[], r: Box): number {
    let t = 0;
    for (const [p, q] of segs(pts)) {
        if (Math.abs(p.x - q.x) < 0.5 && p.x > r.x && p.x < r.x + r.width) {
            t += Math.max(0, Math.min(Math.max(p.y, q.y), r.y + r.height) - Math.max(Math.min(p.y, q.y), r.y));
        } else if (Math.abs(p.y - q.y) < 0.5 && p.y > r.y && p.y < r.y + r.height) {
            t += Math.max(0, Math.min(Math.max(p.x, q.x), r.x + r.width) - Math.max(Math.min(p.x, q.x), r.x));
        }
    }
    return t;
}
const allStrokes = (g: ReturnType<typeof tree>) => [parsePathPoints(g.trunkPath), ...parsePathSubPaths(g.barAndBranchesPath)];
const smSub = (g: ReturnType<typeof tree>) => parsePathSubPaths(g.barAndBranchesPath).find(p => p[0].y === NODES.StateMachine.y)!;
const barYOf = (g: ReturnType<typeof tree>) => parsePathPoints(g.trunkPath)[0].y;

const transitionRoute = () => {
    const s = slot('StateMachine', 'top-0', 'source');
    const t = slot('Transition', 'bottom-0', 'target');
    return parsePathPoints(computeManhattanPath(s.x, s.y, 'top', t.x, t.y, 'bottom'));
};

describe('treeBranchHandleAnchor: the point React Flow draws the handle at', () => {
    it('top handle: centre of its bound in x, top of the bound in y, in canvas coordinates', () => {
        expect(treeBranchHandleAnchor({ x: 100, y: 200 }, [{ id: 'top-0', position: 'top', x: 46, y: -4, width: 8, height: 8 }], 'top-0'))
            .toEqual({ x: 150, y: 196 });
    });

    it('bottom handle: the bottom of its bound', () => {
        expect(treeBranchHandleAnchor({ x: 100, y: 200 }, [{ id: 'bottom-2', position: 'bottom', x: 10, y: 62, width: 8, height: 8 }], 'bottom-2'))
            .toEqual({ x: 114, y: 270 });
    });

    it('picks the bound of the edge handle among the others', () => {
        const bounds: TreeHandleBound[] = [
            { id: 'top-0', position: 'top', x: 0, y: 0, width: 8, height: 8 },
            { id: 'top-1', position: 'top', x: 100, y: 0, width: 8, height: 8 },
        ];
        expect(treeBranchHandleAnchor({ x: 0, y: 0 }, bounds, 'top-1')).toEqual({ x: 104, y: 0 });
    });

    it('nothing known, nothing returned: no bounds, no handle id, no match, no position', () => {
        const b: TreeHandleBound[] = [{ id: 'top-0', position: 'top', x: 0, y: 0, width: 8, height: 8 }];
        expect(treeBranchHandleAnchor({ x: 0, y: 0 }, undefined, 'top-0')).toBeUndefined();
        expect(treeBranchHandleAnchor({ x: 0, y: 0 }, null, 'top-0')).toBeUndefined();
        expect(treeBranchHandleAnchor({ x: 0, y: 0 }, b, null)).toBeUndefined();
        expect(treeBranchHandleAnchor({ x: 0, y: 0 }, b, 'top-3')).toBeUndefined();
        expect(treeBranchHandleAnchor(undefined, b, 'top-0')).toBeUndefined();
    });
});

describe('inheritance tree on the screenshot scene (P-2026-12-10-1610)', () => {
    it('(1) the StateMachine branch starts at its distributed handle, the dot at 3/4 of the side', () => {
        expect(slot('StateMachine', 'top-1', 'source')).toEqual({ x: 344.75, y: 1011 });
        expect(smSub(tree())[0]).toEqual({ x: 344.75, y: 1011 });
    });

    it('(1b) with no handle known the branch falls back to the centre of the side', () => {
        const centre = [branchFor('StateMachine', 'inh_SM', 'top-1', false), branchFor('Transition', 'inh_T', 'top-0', false)];
        expect(smSub(tree(centre))[0]).toEqual({ x: 275.5, y: 1011 });
    });

    it('(2) no run of the tree lies on the containment `transition`', () => {
        const route = transitionRoute();
        // control: the centre branch, as drawn before, runs on it for its whole vertical
        const centre = [branchFor('StateMachine', 'inh_SM', 'top-1', false), branchFor('Transition', 'inh_T', 'top-0', false)];
        const before = computeTreeConnectorPath(PARENT.x, PARENT.y, centre, [], MEMBERS);
        expect(allStrokes(before).reduce((t, p) => t + overlap(p, route), 0)).toBe(414);
        expect(allStrokes(tree()).reduce((t, p) => t + overlap(p, route), 0)).toBe(0);
    });

    it('(3) no stroke of the tree crosses the Transition box; the sibling counts as an obstacle', () => {
        // control: the same branches without the detour run through it for its full height
        const straight = computeTreeConnectorPath(PARENT.x, PARENT.y, BRANCHES, [], MEMBERS);
        expect(allStrokes(straight).reduce((t, p) => t + inside(p, NODES.Transition), 0)).toBe(66);
        expect(allStrokes(tree()).reduce((t, p) => t + inside(p, NODES.Transition), 0)).toBe(0);
    });

    it('the detour is orthogonal: up to a jog halfway to the blocker, across to the clear column, up to the bar', () => {
        const right = NODES.Transition.x + NODES.Transition.width + TREE_DETOUR_CLEARANCE;
        const jog = (NODES.StateMachine.y + NODES.Transition.y + NODES.Transition.height) / 2;
        const g = tree();
        expect(smSub(g)).toEqual([
            { x: 344.75, y: 1011 }, { x: 344.75, y: jog }, { x: right, y: jog }, { x: right, y: barYOf(g) },
        ]);
        // the hit-test route follows the same corridor
        expect(parsePathPoints(g.branchPaths.get('inh_SM')!)).toEqual([
            { x: PARENT.x, y: PARENT.y }, { x: PARENT.x, y: barYOf(g) }, { x: right, y: barYOf(g) },
            { x: right, y: jog }, { x: 344.75, y: jog }, { x: 344.75, y: 1011 },
        ]);
    });

    it('the bar stays where it was: the rects drive the detours only, never the bar search', () => {
        const g = tree();
        expect(barYOf(g)).toBe(barYOf(computeTreeConnectorPath(PARENT.x, PARENT.y, BRANCHES)));
        // a node across the bar: findClearBarY would move it; the detour option does not wake it
        const across: NodeRect = { id: 'Other', type: 'metaclass', rect: { x: 380, y: 360, width: 60, height: 20 } };
        expect(barYOf(tree(BRANCHES, [...RECTS, across]))).toBe(barYOf(g));
    });

    it('(5) deterministic: same geometry under reversed branches and reversed rects', () => {
        const a = tree();
        const b = tree([...BRANCHES].reverse(), [...RECTS].reverse());
        expect(b.trunkPath).toBe(a.trunkPath);
        expect(b.barAndBranchesPath).toBe(a.barAndBranchesPath);
        expect([...b.branchPaths.entries()].sort()).toEqual([...a.branchPaths.entries()].sort());
        expect(b.junction).toEqual(a.junction);
    });
});

describe('detour: what does not move', () => {
    const P = { x: 500, y: 100 };
    const kids: TreeBranch[] = [
        { childX: 300, childY: 300, childBottom: 366, edgeId: 'e1', childId: 'A' },
        { childX: 700, childY: 300, childBottom: 366, edgeId: 'e2', childId: 'B' },
    ];
    const rects: NodeRect[] = [
        { id: 'Parent', type: 'metaclass', rect: { x: 400, y: 0, width: 200, height: 100 } },
        { id: 'A', type: 'metaclass', rect: { x: 200, y: 300, width: 200, height: 66 } },
        { id: 'B', type: 'metaclass', rect: { x: 600, y: 300, width: 200, height: 66 } },
        { id: 'Far', type: 'metaclass', rect: { x: 1200, y: 600, width: 100, height: 50 } },
    ];
    const plain = computeTreeConnectorPath(P.x, P.y, kids);

    it('a clear scene is byte-identical with and without the option (own child and parent are not obstacles)', () => {
        const g = computeTreeConnectorPath(P.x, P.y, kids, [], new Set(['Parent', 'A', 'B']), { detour: { rects, parentId: 'Parent' } });
        expect(g).toEqual(plain);
    });

    it('a package container is not an obstacle', () => {
        const pkg: NodeRect = { id: 'Pkg', type: 'packageNode', rect: { x: 0, y: 0, width: 1000, height: 1000 } };
        const g = computeTreeConnectorPath(P.x, P.y, kids, [], undefined, { detour: { rects: [...rects, pkg], parentId: 'Parent' } });
        expect(g).toEqual(plain);
    });

    it('no clear column on either side: the branch stays straight, as before', () => {
        // The jog line at y 270 is cut on both sides of the blocker, so neither column can be reached.
        const blocker: NodeRect = { id: 'X', type: 'metaclass', rect: { x: 250, y: 200, width: 100, height: 40 } };
        const cutL: NodeRect = { id: 'CL', type: 'metaclass', rect: { x: 260, y: 255, width: 20, height: 30 } };
        const cutR: NodeRect = { id: 'CR', type: 'metaclass', rect: { x: 320, y: 255, width: 20, height: 30 } };
        const g = computeTreeConnectorPath(P.x, P.y, kids, [], undefined, { detour: { rects: [...rects, blocker, cutL, cutR], parentId: 'Parent' } });
        expect(g).toEqual(plain);
    });

    it('a column blocked higher up moves outward until it is clear', () => {
        // The jog line is cut on the left (CL), so the right column must clear Y, which blocks it higher up.
        const blocker: NodeRect = { id: 'X', type: 'metaclass', rect: { x: 250, y: 220, width: 100, height: 30 } };
        const upper: NodeRect = { id: 'Y', type: 'metaclass', rect: { x: 340, y: 120, width: 60, height: 90 } };
        const cutL: NodeRect = { id: 'CL', type: 'metaclass', rect: { x: 260, y: 255, width: 20, height: 30 } };
        const g = computeTreeConnectorPath(P.x, P.y, kids, [], undefined, { detour: { rects: [...rects, blocker, upper, cutL], parentId: 'Parent' } });
        const sub = parsePathSubPaths(g.barAndBranchesPath).find(p => p[0].x === 300)!;
        expect(sub.slice(0, 4)).toEqual([{ x: 300, y: 300 }, { x: 300, y: 275 }, { x: 408, y: 275 }, { x: 408, y: 200 }]);
    });

    it('a blocker reaching down to the child leaves no room for a jog: straight, as before', () => {
        const low: NodeRect = { id: 'L', type: 'metaclass', rect: { x: 280, y: 180, width: 40, height: 115 } };
        const g = computeTreeConnectorPath(P.x, P.y, kids, [], undefined, { detour: { rects: [...rects, low], parentId: 'Parent' } });
        expect(g).toEqual(plain);
    });
});
