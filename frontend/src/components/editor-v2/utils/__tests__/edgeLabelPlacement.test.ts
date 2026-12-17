/**
 * P-2026-12-17-0100 slice L1: collision-checked placement of edge labels.
 * Red on the trunk (the module does not exist there), green after.
 */
import { describe, it, expect } from 'vitest';
import {
    boxPathDistance,
    cardinalityBox,
    placeEdgeLabels,
    roleCandidates,
    turnedRoleCandidates,
    TURNED_THICKNESS,
    type EdgeLabelItem,
    type LBox,
    type LP,
} from '../edgeLabelPlacement';
import { CARD_BOX_GAP, computeCardinalityAnchor } from '../edgeUtils';

const overlaps = (a: LBox, b: LBox) => Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0);
const centreBox = (c: LP, w: number, h: number): LBox => ({ x0: c.x - w / 2, y0: c.y - h / 2, x1: c.x + w / 2, y1: c.y + h / 2 });

// Stmt (a node above y=300) with three arrows entering its bottom side at x 472 / 500 / 528, the third
// arriving from the right (Block.stmts in the gcd2 project, discovery F4).
const STMT: LBox = { x0: 420, y0: 240, x1: 580, y1: 300 };
const ARROWS: Array<{ id: string; points: LP[] }> = [
    { id: 'e1', points: [{ x: 472, y: 420 }, { x: 472, y: 300 }] },
    { id: 'e2', points: [{ x: 500, y: 420 }, { x: 500, y: 300 }] },
    { id: 'e3', points: [{ x: 700, y: 360 }, { x: 528, y: 360 }, { x: 528, y: 300 }] },
];
const CARD_W = 24, CARD_H = 12;
const cardItems = (): EdgeLabelItem[] => ARROWS.map(a => ({ id: a.id, points: a.points, card: { side: 'bottom', w: CARD_W, h: CARD_H } }));

function cardBoxes(items: EdgeLabelItem[], out: ReturnType<typeof placeEdgeLabels>): Map<string, LBox> {
    const m = new Map<string, LBox>();
    for (const it of items) {
        const p = out.get(it.id)!.card!;
        m.set(it.id, cardinalityBox(it.points[it.points.length - 1], it.points, it.card!.side, p.depth, p.mirror, it.card!.w, it.card!.h));
    }
    return m;
}

describe('cardinalityBox mirrors computeCardinalityAnchor', () => {
    it('gives the box the anchor transform draws, on every side, depth and mirror', () => {
        const cases: Array<{ side: 'top' | 'right' | 'bottom' | 'left'; pts: LP[] }> = [
            { side: 'bottom', pts: [{ x: 600, y: 400 }, { x: 600, y: 350 }, { x: 500, y: 350 }, { x: 500, y: 300 }] },
            { side: 'top', pts: [{ x: 300, y: 0 }, { x: 300, y: 50 }, { x: 500, y: 50 }, { x: 500, y: 100 }] },
            { side: 'left', pts: [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 80 }, { x: 100, y: 80 }] },
            { side: 'right', pts: [{ x: 400, y: 200 }, { x: 300, y: 200 }] },
        ];
        for (const { side, pts } of cases) {
            for (const depth of [0, 22]) {
                for (const mirror of [false, true]) {
                    const end = pts[pts.length - 1];
                    const t = computeCardinalityAnchor(end.x, end.y, side, CARD_BOX_GAP, depth, pts, mirror);
                    const m = /translate\((-?\d+)%, (-?\d+)%\) translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(t)!;
                    const x0 = Number(m[3]) + (Number(m[1]) / 100) * 30;
                    const y0 = Number(m[4]) + (Number(m[2]) / 100) * 12;
                    expect(cardinalityBox(end, pts, side, depth, mirror, 30, 12)).toEqual({ x0, y0, x1: x0 + 30, y1: y0 + 12 });
                }
            }
        }
    });
});

describe('placeEdgeLabels: end labels', () => {
    it('separates the three cardinalities under Stmt: no label on another label or on a node', () => {
        const items = cardItems();
        const boxes = [...cardBoxes(items, placeEdgeLabels(items, ARROWS, [STMT])).values()];
        for (let i = 0; i < boxes.length; i++) {
            expect(overlaps(boxes[i], STMT)).toBe(false);
            for (let j = i + 1; j < boxes.length; j++) expect(overlaps(boxes[i], boxes[j])).toBe(false);
        }
    });

    it('puts each cardinality nearer its own arrow than any other (own-edge attribution)', () => {
        const items = cardItems();
        const boxes = cardBoxes(items, placeEdgeLabels(items, ARROWS, [STMT]));
        for (const a of ARROWS) {
            const own = boxPathDistance(boxes.get(a.id)!, a.points);
            for (const b of ARROWS) if (b.id !== a.id) expect(boxPathDistance(boxes.get(a.id)!, b.points)).toBeGreaterThan(own);
        }
    });

    it('gives the third arrow its 0..* beside it, not beside the middle arrow (discovery F4)', () => {
        // Trunk: opposite to the approach, i.e. left of 528 at depth 22 -> nearer to the 500 line.
        const items = cardItems();
        const b = cardBoxes(items, placeEdgeLabels(items, ARROWS, [STMT])).get('e3')!;
        expect(boxPathDistance(b, ARROWS[2].points)).toBeLessThan(boxPathDistance(b, ARROWS[1].points));
    });

    it('keeps today\'s anchor (depth 0, no mirror) when nothing is in the way', () => {
        const items: EdgeLabelItem[] = [{ id: 'solo', points: ARROWS[0].points, card: { side: 'bottom', w: CARD_W, h: CARD_H } }];
        expect(placeEdgeLabels(items, [ARROWS[0]], [STMT]).get('solo')!.card).toEqual({ depth: 0, mirror: false });
    });
});

describe('placeEdgeLabels: name labels', () => {
    // If.then and If.else in gcd2 (discovery F1): two nested L shapes about 17 px apart, both to Stmt.
    const THEN: LP[] = [{ x: 594, y: 520 }, { x: 594, y: 400 }, { x: 520, y: 400 }, { x: 520, y: 300 }];
    const ELSE: LP[] = [{ x: 577, y: 516 }, { x: 577, y: 390 }, { x: 500, y: 390 }, { x: 500, y: 294 }];
    const paths = [{ id: 'then', points: THEN }, { id: 'else', points: ELSE }];
    const items: EdgeLabelItem[] = [
        { id: 'else', points: ELSE, role: { w: 40, h: 18 } },
        { id: 'then', points: THEN, role: { w: 41, h: 18 } },
    ];

    it('never draws a name across the neighbouring edge, and each name is nearest its own edge', () => {
        const out = placeEdgeLabels(items, paths, [STMT]);
        const boxes = new Map(items.map(it => [it.id, centreBox(out.get(it.id)!.role!, it.role!.w, it.role!.h)]));
        for (const it of items) {
            const own = boxPathDistance(boxes.get(it.id)!, it.points);
            const other = paths.find(p => p.id !== it.id)!;
            expect(boxPathDistance(boxes.get(it.id)!, other.points)).toBeGreaterThan(own);
            expect(boxPathDistance(boxes.get(it.id)!, other.points)).toBeGreaterThan(0);
        }
        expect(overlaps(boxes.get('then')!, boxes.get('else')!)).toBe(false);
    });

    it('stays off the nodes', () => {
        const out = placeEdgeLabels(items, paths, [STMT]);
        for (const it of items) expect(overlaps(centreBox(out.get(it.id)!.role!, it.role!.w, it.role!.h), STMT)).toBe(false);
    });

    it('slides past a node sitting on the middle of the only segment (extended candidates)', () => {
        const line: LP[] = [{ x: 0, y: 100 }, { x: 400, y: 100 }];
        // A node over the middle 160 px of the line, both above and below it.
        const blocker: LBox = { x0: 120, y0: 40, x1: 280, y1: 160 };
        const out = placeEdgeLabels([{ id: 'r', points: line, role: { w: 40, h: 18 } }], [{ id: 'r', points: line }], [blocker]);
        expect(overlaps(centreBox(out.get('r')!.role!, 40, 18), blocker)).toBe(false);
    });

    it('offers the coarse slides first and the fine ones after', () => {
        const line: LP[] = [{ x: 0, y: 0 }, { x: 200, y: 0 }];
        const c = roleCandidates(line, 40, 18);
        // First candidate: above the middle; 7 coarse slides x 2 sides precede the fine ones.
        expect(c[0]).toEqual({ x0: 80, y0: -21, x1: 120, y1: -3 });
        expect(c.length).toBeGreaterThan(14);
        expect((c[14].x0 + c[14].x1) / 2).toBe(110);
    });
});

describe('placeEdgeLabels: label against label', () => {
    it('keeps a name off its own cardinality when the other side of the line is taken', () => {
        // A horizontal edge into the left side of a node; a second node sits above the line.
        const line: LP[] = [{ x: 200, y: 100 }, { x: 300, y: 100 }];
        const target: LBox = { x0: 300, y0: 60, x1: 400, y1: 140 };
        const above: LBox = { x0: 150, y0: 40, x1: 350, y1: 95 };
        const it0: EdgeLabelItem = { id: 'r', points: line, card: { side: 'left', w: 24, h: 12 }, role: { w: 40, h: 18 } };
        const out = placeEdgeLabels([it0], [{ id: 'r', points: line }], [target, above]).get('r')!;
        const card = cardinalityBox(line[1], line, 'left', out.card!.depth, out.card!.mirror, 24, 12);
        expect(overlaps(centreBox(out.role!, 40, 18), card)).toBe(false);
    });
});

describe('placeEdgeLabels: determinism', () => {
    it('gives the same placement for a crowded scene whatever the item order', () => {
        // A seeded scene: 14 L-shaped edges into the bottom of one node, ends 12 px apart.
        let seed = 7;
        const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
        const node: LBox = { x0: 300, y0: 200, x1: 520, y1: 260 };
        const items: EdgeLabelItem[] = [];
        for (let i = 0; i < 14; i++) {
            const ex = 320 + i * 14, sx = 200 + Math.round(rnd() * 400), my = 300 + Math.round(rnd() * 60);
            items.push({ id: `e${i}`, points: [{ x: sx, y: 420 }, { x: sx, y: my }, { x: ex, y: my }, { x: ex, y: 260 }], card: { side: 'bottom', w: 28, h: 12 }, role: { w: 36, h: 18 } });
        }
        const paths = items.map(it => ({ id: it.id, points: it.points }));
        const a = placeEdgeLabels(items, paths, [node]);
        const shuffled = [...items].sort((x, y) => (x.points[0].x - y.points[0].x) || (x.id < y.id ? 1 : -1));
        for (const order of [[...items].reverse(), shuffled]) {
            expect([...placeEdgeLabels(order, paths, [node]).entries()].sort()).toEqual([...a.entries()].sort());
        }
    });


    it('gives the same placement whatever the order of the items and paths', () => {
        const items = cardItems();
        const a = placeEdgeLabels(items, ARROWS, [STMT]);
        const b = placeEdgeLabels([...items].reverse(), [...ARROWS].reverse(), [STMT]);
        expect([...b.entries()].sort()).toEqual([...a.entries()].sort());
    });
});

// P-2026-12-17-0821: turned labels. Red on the trunk (no turned candidates there), green after.
// Four references FSM -> State, vertical and 23 px apart (the fsm project, discovery F2): a horizontal
// name of 80 px fits beside the outer two only; the inner two turn along their own line.
describe('placeEdgeLabels: turned labels (gated)', () => {
    const TOP: LBox = { x0: 250, y0: 40, x1: 420, y1: 100 };
    const BOTTOM: LBox = { x0: 250, y0: 400, x1: 420, y1: 460 };
    const XS = [300, 323, 346, 369];
    const VERTS = XS.map((x, i) => ({ id: `v${i + 1}`, points: [{ x, y: 100 }, { x, y: 400 }] }));
    const NAME_W = 80, NAME_H = 18;
    const nameItems = (): EdgeLabelItem[] => VERTS.map(v => ({ id: v.id, points: v.points, role: { w: NAME_W, h: NAME_H } }));
    const turnedBox = (c: LP): LBox => centreBox(c, TURNED_THICKNESS, NAME_W);
    const crossesLine = (b: LBox, pts: LP[]) => pts.some((p, i) => i > 0 && overlaps(b, {
        x0: Math.min(p.x, pts[i - 1].x) - 0.5, y0: Math.min(p.y, pts[i - 1].y) - 0.5,
        x1: Math.max(p.x, pts[i - 1].x) + 0.5, y1: Math.max(p.y, pts[i - 1].y) + 0.5,
    }));

    it('turns the names with no free horizontal slot, and only those', () => {
        const out = placeEdgeLabels(nameItems(), VERTS, [TOP, BOTTOM]);
        expect(VERTS.map(v => !!out.get(v.id)!.roleRot)).toEqual([false, true, true, false]);
    });

    it('puts a turned name beside its own line: off every other line and node, nearest its own', () => {
        const out = placeEdgeLabels(nameItems(), VERTS, [TOP, BOTTOM]);
        const turned = VERTS.filter(q => out.get(q.id)!.roleRot);
        expect(turned.map(q => q.id)).toEqual(['v2', 'v3']);
        for (const v of turned) {
            const b = turnedBox(out.get(v.id)!.role!);
            const own = boxPathDistance(b, v.points);
            expect(own).toBeCloseTo(3, 5);
            for (const o of VERTS.filter(q => q.id !== v.id)) {
                expect(crossesLine(b, o.points)).toBe(false);
                expect(boxPathDistance(b, o.points)).toBeGreaterThan(own + 1);
            }
            expect(overlaps(b, TOP) || overlaps(b, BOTTOM)).toBe(false);
        }
    });

    it('keeps a name over an inheritance-tree line where L1 puts it: a tree line alone does not open the gate', () => {
        const own = { id: 'r', points: [{ x: 300, y: 100 }, { x: 300, y: 400 }] };
        const trees = [278, 324].map((x, i) => ({ id: `t${i}`, points: [{ x, y: 60 }, { x, y: 440 }], tree: true }));
        const item: EdgeLabelItem = { id: 'r', points: own.points, role: { w: NAME_W, h: NAME_H } };
        // A turned slot is free there (6 px off the right tree line); the trees still keep it horizontal.
        expect(turnedRoleCandidates(own.points, NAME_W).some(b => trees.every(t => boxPathDistance(b, t.points) > 5))).toBe(true);
        const out = placeEdgeLabels([item], [own, ...trees], []).get('r')!;
        expect(out.roleRot).toBeUndefined();
        // The same lines, not tree lines: the gate opens and the name turns.
        const plain = trees.map(t => ({ id: t.id, points: t.points }));
        expect(placeEdgeLabels([item], [own, ...plain], []).get('r')!.roleRot).toBe(true);
    });

    it('turns a name whose L1 pick crosses nothing but sits nearer a foreign line than its own', () => {
        // Two foreign verticals 1.6 px beyond each side slot: every horizontal slot is misattributed,
        // none crosses a line; a turned slot beside the own line is free. The own path leaves TOP with a
        // 4 px jog (a single straight segment has degenerate bounds, on which L1 counts no crossing).
        const own = { id: 'r', points: [{ x: 296, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 400 }] };
        const others = [215.4, 384.6].map((x, i) => ({ id: `f${i}`, points: [{ x, y: 100 }, { x, y: 400 }] }));
        const item: EdgeLabelItem = { id: 'r', points: own.points, role: { w: NAME_W, h: NAME_H } };
        const r = placeEdgeLabels([item], [own, ...others], [TOP, BOTTOM]).get('r')!;
        expect(r.roleRot).toBe(true);
        expect(boxPathDistance(turnedBox(r.role!), own.points)).toBeCloseTo(3, 5);
    });

    it('turns a cardinality squeezed between two arrows, beside its own arrow', () => {
        // Three arrows 24 px apart entering the bottom of a node: the middle 24 px badge crosses a
        // neighbour on both sides at every depth; turned, its 12 px fit.
        const node: LBox = { x0: 400, y0: 200, x1: 560, y1: 300 };
        const arrows = [456, 480, 504].map((x, i) => ({ id: `a${i + 1}`, points: [{ x, y: 500 }, { x, y: 300 }] }));
        const items: EdgeLabelItem[] = arrows.map(a => ({ id: a.id, points: a.points, card: { side: 'bottom', w: CARD_W, h: CARD_H } }));
        const out = placeEdgeLabels(items, arrows, [node]);
        expect(arrows.map(a => !!out.get(a.id)!.card!.rot)).toEqual([false, true, false]);
        const c = out.get('a2')!.card!;
        const b = centreBox(c.centre!, CARD_H, CARD_W);
        expect(c.centre).toBeDefined();
        // The centre is that of the slot with width and height swapped, at the depth and side returned.
        expect(b).toEqual(cardinalityBox({ x: 480, y: 300 }, arrows[1].points, 'bottom', c.depth, c.mirror, CARD_H, CARD_W));
        expect(boxPathDistance(b, arrows[1].points)).toBe(4);
        for (const o of [arrows[0], arrows[2]]) expect(boxPathDistance(b, o.points)).toBeGreaterThan(6);
        expect(overlaps(b, node)).toBe(false);
    });

    it('offers turned name slots only along vertical segments at least as long as the name', () => {
        const pts: LP[] = [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 60 }, { x: 260, y: 60 }, { x: 260, y: 200 }];
        const boxes = turnedRoleCandidates(pts, NAME_W);
        expect(boxes.length).toBe(26);
        for (const b of boxes) {
            expect(b.x1 - b.x0).toBe(TURNED_THICKNESS);
            expect(b.y1 - b.y0).toBe(NAME_W);
            expect(b.y0).toBeGreaterThanOrEqual(60);
            expect(b.y1).toBeLessThanOrEqual(200);
            expect([263, 260 - 3 - TURNED_THICKNESS]).toContain(b.x0);
        }
    });
});
