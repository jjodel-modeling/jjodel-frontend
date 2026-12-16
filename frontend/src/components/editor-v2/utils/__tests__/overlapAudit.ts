// Overlap audit, a test helper (P-2026-12-13-1345): the canvas as drawn, edges after the lanes plus
// the inheritance trees, and the counts of discovery_2026-12-13_tree_corridor_overlaps.md §4.
import { distReal, loadSides, rectsOf, crossings, type Ed, type Pos, type Pt } from './treeCorridorScenes';
import { laneEdgesFromLayout, computeLaneShifts, applyLaneShifts } from '../edgeLanes';
import { computeTreeConnectorPath, parsePathPoints, parsePathSubPaths, getSideFromHandle, type NodeRect } from '../edgeUtils';
import { computeHandlePositionForNode } from '../handlePosition';

export type Path = { id: string; group: string; kind: 'edge' | 'trunk' | 'tree'; points: Pt[] };

const outset = (p: Pt, side: string): Pt => side === 'top' ? { x: p.x, y: p.y - 4 } : side === 'bottom' ? { x: p.x, y: p.y + 4 }
    : side === 'left' ? { x: p.x - 4, y: p.y } : { x: p.x + 4, y: p.y };

function handlePt(d: Ed[], pos: Pos, nodeId: string, handle: string, role: 'source' | 'target'): Pt {
    const p = pos.get(nodeId)!;
    const w = p.width!, h = p.height!;
    const hp = computeHandlePositionForNode({ edges: d as any, nodePositions: pos, nodeId, nodeX: p.centerX - w / 2, nodeY: p.centerY - h / 2, nodeWidth: w, nodeHeight: h, handleId: handle, role });
    return outset(hp, getSideFromHandle(handle));
}

/** Tree groups as useTreeLayout builds them: inheritance edges per target, sorted by id, >= 2. */
export function treeGroups(d: Ed[]): Map<string, Ed[]> {
    const g = new Map<string, Ed[]>();
    for (const e of d) if (e.type === 'inheritance') { if (!g.has(e.target)) g.set(e.target, []); g.get(e.target)!.push(e); }
    for (const [k, v] of g) { if (v.length < 2) g.delete(k); else v.sort((a, b) => a.id.localeCompare(b.id)); }
    return g;
}

export function treePaths(d: Ed[], pos: Pos): Path[] {
    const out: Path[] = [];
    const rects: NodeRect[] = [...pos.entries()].map(([id, p]) => ({ id, type: 'Class', rect: { x: p.centerX - p.width! / 2, y: p.centerY - p.height! / 2, width: p.width!, height: p.height! } }));
    for (const [parent, group] of treeGroups(d)) {
        const prim = group[0];
        const t = handlePt(d, pos, parent, prim.targetHandle, 'target');
        const branches = group.map(e => {
            const a = handlePt(d, pos, e.source, e.sourceHandle, 'source');
            const p = pos.get(e.source)!;
            return { childX: a.x, childY: a.y, childBottom: p.centerY + p.height! / 2, edgeId: e.id, childId: e.source };
        });
        const ex = new Set([parent, ...group.map(e => e.source)]);
        const g = computeTreeConnectorPath(t.x, t.y, branches, [], ex, { detour: { rects, parentId: parent } });
        const grp = `tree_${parent}`;
        const tp = parsePathPoints(g.trunkPath);
        if (tp.length >= 2) out.push({ id: `${grp}__trunk`, group: grp, kind: 'trunk', points: tp });
        parsePathSubPaths(g.barAndBranchesPath).forEach((pts, i) => { if (pts.length >= 2) out.push({ id: `${grp}__tree_${i}`, group: grp, kind: 'tree', points: pts }); });
    }
    return out;
}

/**
 * The whole canvas as drawn: distribution, lanes, tree geometry. `trees: false` runs the lanes
 * as before P-2026-12-13-1345, with every inheritance edge as its own lane polyline.
 * Edges marked `keep` keep their sides instead of the automatic ones.
 */
export function render(edges: Ed[], pos: Pos, opts: { trees?: boolean } = {}) {
    const trees = opts.trees ?? true;
    const keep = new Map(edges.filter(e => (e as any).keep).map(e => [e.id, e]));
    const sided = loadSides(edges, pos, 'auto').map(e => keep.get(e.id) ?? e);
    const d = distReal(sided, pos);
    const rects = rectsOf(pos);
    const grouped = new Set([...treeGroups(d).values()].flat().map(e => e.id));
    const tree = treePaths(d, pos);
    const nodeRects: NodeRect[] = [...pos.entries()].map(([id, p]) => ({ id, type: 'Class', rect: { x: p.centerX - p.width! / 2, y: p.centerY - p.height! / 2, width: p.width!, height: p.height! } }));
    const lane = laneEdgesFromLayout(d as any, pos, rects, trees ? nodeRects : undefined);
    const sh = computeLaneShifts(lane, rects);
    const drawn: Path[] = lane.filter(l => !l.tree && !grouped.has(l.id)).map(l => ({ id: l.id, group: l.id, kind: 'edge', points: applyLaneShifts(l.points, sh.get(l.id)) }));
    return { d, paths: [...drawn, ...tree], lane };
}

type Seg = { p: Path; i: number; last: boolean; h: boolean; at: number; from: number; to: number };
const segsOf = (p: Path): Seg[] => {
    const s: Seg[] = [];
    for (let i = 1; i < p.points.length; i++) {
        const a = p.points[i - 1], b = p.points[i];
        if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 1) continue;
        const h = Math.abs(a.y - b.y) < 0.5;
        if (!h && Math.abs(a.x - b.x) >= 0.5) continue; // diagonal: not audited
        s.push({ p, i, last: i === 1 || i === p.points.length - 1, h, at: h ? a.y : a.x, from: h ? Math.min(a.x, b.x) : Math.min(a.y, b.y), to: h ? Math.max(a.x, b.x) : Math.max(a.y, b.y) });
    }
    return s;
};
const treeKind = (s: Seg) => s.p.kind === 'trunk' ? 'trunk' : s.h ? 'bar' : 'branch';

/**
 * Counts, over pairs of different groups (a tree is one group):
 *  col   collinear overlaps, |d at| < 1.5 and overlap > 6, edge-edge;   colT  the same against a tree segment;
 *  near  parallel at 1.5 <= |d at| < 16, overlap >= 8, not both terminal, edge-edge;  nearT  against a tree segment;
 *  anchor  endpoints of different groups within 1 px;  x / xT  crossings edge-edge / edge-tree.
 */
export function audit(paths: Path[]) {
    const segs = paths.flatMap(segsOf);
    const r = { col: 0, colT: 0, near: 0, nearT: 0, anchor: 0, x: 0, xT: 0 };
    const cls = { TT: 0, TI: 0, II: 0, sameNode: 0 };
    const detail: string[] = [];
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
        const a = segs[i], b = segs[j];
        if (a.p.group === b.p.group || a.h !== b.h) continue;
        const ov = Math.min(a.to, b.to) - Math.max(a.from, b.from);
        const dAt = Math.abs(a.at - b.at);
        const tA = a.p.kind !== 'edge', tB = b.p.kind !== 'edge';
        if (tA && tB) continue; // two trees
        const vsTree = tA || tB;
        const label = () => { const [e, o] = tA ? [b, a] : [a, b]; return `${e.p.id}#${e.i} ${vsTree ? treeKind(o) + ' of ' + o.p.group : o.p.id + '#' + o.i} ${e.h ? 'y' : 'x'}=${e.at.toFixed(1)}/${o.at.toFixed(1)} ov=${ov.toFixed(0)}`; };
        if (dAt < 1.5 && ov > 6) { if (!vsTree) { const n = (a.last ? 1 : 0) + (b.last ? 1 : 0); n === 2 ? cls.TT++ : n === 1 ? cls.TI++ : cls.II++; } vsTree ? r.colT++ : r.col++; detail.push('COL ' + label()); }
        else if (dAt < 16 && ov >= 8 && !(a.last && b.last && !vsTree)) { vsTree ? r.nearT++ : r.near++; if (vsTree || detail.length < 40) detail.push('NEAR ' + label()); }
    }
    const ends: { g: string; id: string; pt: Pt }[] = [];
    for (const p of paths) {
        if (p.kind === 'edge') { ends.push({ g: p.group, id: p.id, pt: p.points[0] }, { g: p.group, id: p.id, pt: p.points[p.points.length - 1] }); }
        else if (p.kind === 'tree') ends.push({ g: p.group, id: p.id, pt: p.points[0] });
        else ends.push({ g: p.group, id: p.id, pt: p.points[p.points.length - 1] });
    }
    for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
        if (ends[i].g === ends[j].g) continue;
        if (Math.abs(ends[i].pt.x - ends[j].pt.x) <= 1 && Math.abs(ends[i].pt.y - ends[j].pt.y) <= 1) { r.anchor++; detail.push(`ANCHOR ${ends[i].id} ${ends[j].id} at ${ends[i].pt.x.toFixed(1)},${ends[i].pt.y.toFixed(1)}`); }
    }
    for (let i = 0; i < paths.length; i++) for (let j = i + 1; j < paths.length; j++) {
        const a = paths[i], b = paths[j];
        if (a.group === b.group || (a.kind !== 'edge' && b.kind !== 'edge')) continue;
        const c = crossings(a.points, b.points);
        if (a.kind === 'edge' && b.kind === 'edge') r.x += c; else r.xT += c;
    }
    return { ...r, cls, detail };
}
