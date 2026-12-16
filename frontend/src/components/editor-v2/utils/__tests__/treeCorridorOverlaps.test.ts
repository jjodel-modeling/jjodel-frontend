// Inheritance trees as fixed lane occupants (P-2026-12-13-1345). Counts measured on the scenes of
// discovery_2026-12-13_tree_corridor_overlaps.md §4 and pinned here; earlier scenes are not worse
// than the lanes without trees.
import { describe, expect, it } from 'vitest';
import { allScenes, tinyScenes } from './treeCorridorScenes';
import { audit, render, treePaths } from './overlapAudit';
import { assignLanes, collectLaneSegments, laneEdgesFromLayout, LANE_MIN_GAP, LANE_TREE_APPROACH_RUN, type LaneSegment } from '../edgeLanes';
import { isTreeGroupMember } from '../edgeUtils';

type Counts = [number, number, number, number, number, number, number];
const KEYS = ['col', 'colT', 'near', 'nearT', 'anchor', 'x', 'xT'] as const;
const counts = (a: ReturnType<typeof audit>): Counts => KEYS.map(k => a[k]) as Counts;

/** col, colT, near, nearT, anchor, x, xT with the trees in the lanes. */
const PINNED: Record<string, Counts> = {
    tinyExpr: [0, 0, 0, 0, 0, 0, 3],
    tinyStmt: [0, 0, 0, 1, 0, 0, 4],
    tiny: [1, 0, 6, 0, 0, 12, 16],
    img1: [0, 0, 0, 0, 0, 0, 0], img2: [0, 0, 0, 0, 0, 1, 0], automaton: [0, 0, 0, 0, 0, 2, 0],
    statemachine: [0, 0, 0, 0, 0, 0, 0], petri: [0, 0, 0, 0, 0, 1, 0],
    ass: [0, 0, 0, 0, 0, 0, 0], ass2: [0, 0, 0, 0, 0, 0, 0], ass3: [0, 0, 0, 0, 0, 0, 0],
    p8: [0, 1, 0, 3, 0, 0, 1], p8sw: [0, 1, 0, 3, 0, 0, 1], p12sw: [0, 2, 0, 1, 0, 3, 2],
    x100: [0, 0, 0, 0, 0, 0, 0], x140: [0, 0, 0, 0, 0, 0, 0], x170: [0, 0, 0, 0, 0, 0, 0],
    x200: [0, 0, 0, 0, 0, 0, 0], x220: [0, 0, 0, 0, 0, 0, 0], x230: [0, 0, 0, 0, 0, 0, 0],
    x236: [0, 0, 0, 0, 0, 0, 0], x240: [0, 0, 0, 0, 0, 0, 0], x260: [0, 0, 0, 0, 0, 0, 0],
    x300: [0, 0, 0, 0, 0, 0, 0],
    grid10: [9, 0, 6, 0, 0, 62, 0], grid20: [55, 0, 79, 0, 0, 420, 0],
    mm30: [22, 0, 11, 0, 0, 119, 0], mm40: [15, 0, 16, 0, 0, 112, 0],
    grid40: [223, 0, 170, 0, 0, 1660, 0],
};
const TINY = new Set(['tinyExpr', 'tinyStmt', 'tiny']);

describe('overlap audit with the trees in the lanes (P-2026-12-13-1345)', () => {
    const scenes = allScenes();

    it('pins the audit counts of every scene', () => {
        const got: Record<string, Counts> = {};
        for (const sc of scenes) got[sc.name] = counts(audit(render(sc.edges, sc.pos).paths));
        expect(got).toEqual(PINNED);
    });

    it('Tiny: no edge on or next to the Expr bar, no shared anchor, no collinear run with a tree', () => {
        for (const sc of tinyScenes()) {
            const a = audit(render(sc.edges, sc.pos).paths);
            expect([sc.name, a.colT, a.anchor]).toEqual([sc.name, 0, 0]);
            expect(a.detail.filter(l => l.includes('of tree_Expr'))).toEqual([]);
        }
    });

    it('no edge runs collinear with a bar or a trunk in any scene', () => {
        for (const sc of scenes) {
            const a = audit(render(sc.edges, sc.pos).paths);
            expect([sc.name, a.detail.filter(l => l.startsWith('COL') && / (bar|trunk) of /.test(l))]).toEqual([sc.name, []]);
        }
    });

    it('earlier scenes are not worse on any count than the lanes without trees', () => {
        for (const sc of scenes) {
            if (TINY.has(sc.name)) continue;
            const before = counts(audit(render(sc.edges, sc.pos, { trees: false }).paths));
            const after = counts(audit(render(sc.edges, sc.pos).paths));
            after.forEach((v, i) => expect([sc.name, KEYS[i], v <= before[i]]).toEqual([sc.name, KEYS[i], true]));
        }
    });

    it('the tree the lanes see is the tree drawn: same polylines as the drawing reconstruction', () => {
        for (const sc of tinyScenes()) {
            const { d, lane } = render(sc.edges, sc.pos);
            const fromLanes = lane.filter(l => l.tree).map(l => JSON.stringify(l.points)).sort();
            const drawn = treePaths(d, sc.pos).map(p => JSON.stringify(p.points)).sort();
            expect(fromLanes).toEqual(drawn);
        }
    });

    it('grouped inheritance edges leave the lanes; without tree rects the lane edges are as before', () => {
        const sc = tinyScenes()[0];
        const { d, lane } = render(sc.edges, sc.pos);
        const inh = d.filter(e => e.type === 'inheritance').map(e => e.id);
        expect(inh.length).toBeGreaterThan(1);
        expect(lane.filter(l => inh.includes(l.id))).toEqual([]);
        const plain = render(sc.edges, sc.pos, { trees: false }).lane;
        expect(plain.filter(l => l.tree)).toEqual([]);
        expect(plain.filter(l => inh.includes(l.id)).length).toBe(inh.length);
    });
});

describe('lane mechanics beside a tree segment', () => {
    // A bar at y 100 from x 0 to 400; one edge from (100, 60) down to (300, 140), turning at y 100.
    const bar = { id: 'tree_P', points: [{ x: 0, y: 100 }, { x: 400, y: 100 }], tree: true };
    const edge = { id: 'e', points: [{ x: 100, y: 60 }, { x: 100, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 140 }] };

    it('tree segments are fixed occupants and never shifted', () => {
        const segs = collectLaneSegments([bar, edge]);
        const t = segs.filter(s => s.tree);
        expect(t).toHaveLength(1);
        expect(t[0]).toMatchObject({ edgeId: 'tree_P', fixed: true, horizontal: true, at: 100, from: 0, to: 400 });
        expect(assignLanes(segs).has('tree_P')).toBe(false);
    });

    it('the approach floor shrinks to LANE_TREE_APPROACH_RUN beside a tree, not elsewhere', () => {
        const mid = (segs: LaneSegment[]) => segs.find(s => s.edgeId === 'e' && !s.fixed)!;
        expect(mid(collectLaneSegments([bar, edge]))).toMatchObject({ minOffset: -40 + LANE_TREE_APPROACH_RUN, maxOffset: 40 - LANE_TREE_APPROACH_RUN });
        expect(mid(collectLaneSegments([edge]))).toMatchObject({ minOffset: -16, maxOffset: 16 });
    });

    it('a rung collinear with a bar skips it by at least the lane gap', () => {
        const shifts = assignLanes(collectLaneSegments([bar, edge])).get('e');
        expect(shifts).toHaveLength(1);
        expect(Math.abs(shifts![0].offset)).toBeGreaterThanOrEqual(LANE_MIN_GAP);
        expect(Math.abs(shifts![0].offset)).toBeLessThanOrEqual(40 - LANE_TREE_APPROACH_RUN);
    });

    it('without a tree the same corridor is left alone', () => {
        expect(assignLanes(collectLaneSegments([edge])).get('e')).toBeUndefined();
    });
});

describe('isTreeGroupMember', () => {
    it('mirrors the useTreeLayout group filter', () => {
        expect(isTreeGroupMember({ type: 'reference' })).toBe(false);
        expect(isTreeGroupMember({ type: 'inheritance' })).toBe(true);
        expect(isTreeGroupMember({ type: 'inheritance', data: { sourceAnchor: { mode: 'pinned', side: 'top' } } })).toBe(true);
        expect(isTreeGroupMember({ type: 'inheritance', data: { sourceAnchor: { mode: 'pinned', side: 'left' } } })).toBe(false);
        expect(isTreeGroupMember({ type: 'inheritance', data: { targetAnchor: { mode: 'pinned', side: 'right' } } })).toBe(false);
        expect(isTreeGroupMember({ type: 'inheritance', data: { targetAnchor: { mode: 'auto', side: 'right' } } })).toBe(true);
    });
});

it('laneEdgesFromLayout keeps its 3-argument behaviour', () => {
    const sc = tinyScenes()[1];
    const { d } = render(sc.edges, sc.pos);
    const rects = [...sc.pos.values()].map(p => ({ x: p.centerX - p.width! / 2, y: p.centerY - p.height! / 2, width: p.width!, height: p.height! }));
    expect(laneEdgesFromLayout(d as any, sc.pos, rects).every(l => !l.tree)).toBe(true);
});
