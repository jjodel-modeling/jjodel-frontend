// After the toolbar Auto layout the router draws every edge, outside derived IR notations (P-2026-12-13-2021,
// option A). Positions: ELK's, measured on the real page in discovery_2026-12-13_elk_routes_after_autolayout.md
// §3.3 (probe runs A1/R1-R3, identical); sizes: the Tiny fixture's (treeCorridorScenes.ts).
import { afterEach, describe, expect, it } from 'vitest';
import type { Edge } from '@xyflow/react';
import { applyAutoLayoutSides, isDerivedLayout, planAutoLayoutEdges } from '../autoLayoutEdges';
import { getElkRoute, setElkRoutes, type ElkRoute } from '../elkLayout';
import { computeGeometricAnchorsForAllEdges } from '../../hooks/useAutoAnchor';
import { tinyScenes, type Ed, type Pos } from './treeCorridorScenes';
import { audit, render } from './overlapAudit';

/** Top-left corners ELK gave on the real page (§3.3, `pos` of every run). */
const ELK_POS: Record<string, Record<string, [number, number]>> = {
    tinyExpr: { Expr: [320, 48], UnaryExpr: [248, 320], IntLit: [48, 208], VarRef: [432, 208], BinaryExpr: [568, 320] },
    tinyStmt: { Stmt: [288, 48], If: [256, 320], While: [544, 320], Skip: [48, 208], Assign: [384, 208] },
};

function sceneAfterLayout(name: 'tinyExpr' | 'tinyStmt') {
    const sc = tinyScenes().find(s => s.name === name)!;
    const pos: Pos = new Map();
    const rects = new Map<string, { x: number; y: number; width: number; height: number; centerX: number; centerY: number }>();
    for (const [id, p] of sc.pos) {
        const [x, y] = ELK_POS[name][id];
        const w = p.width!, h = p.height!;
        pos.set(id, { ...p, centerX: x + w / 2, centerY: y + h / 2 });
        rects.set(id, { x, y, width: w, height: h, centerX: x + w / 2, centerY: y + h / 2 });
    }
    // The canvas's edges before the layout: every one on bottom/top, no anchors set.
    const edges: Edge[] = sc.edges.map(e => ({ id: e.id, source: e.source, target: e.target, type: e.type, sourceHandle: 'bottom-0', targetHandle: 'top-0', data: {} }));
    // A route for every edge as ELK layered gives one upward: out of the child's top, into the parent's bottom.
    const routes = new Map<string, ElkRoute>(sc.edges.map(e => {
        const s = rects.get(e.source)!, t = rects.get(e.target)!;
        return [e.id, {
            points: [{ x: s.centerX, y: s.y }, { x: s.centerX, y: t.y + t.height + 20 }, { x: t.centerX, y: t.y + t.height + 20 }, { x: t.centerX, y: t.y + t.height }],
            sourceSide: 'top', targetSide: 'bottom', sourceRect: s, targetRect: t, orthogonal: true,
            centerLabel: { x: s.centerX + 8, y: (s.y + t.y + t.height) / 2 },
        }];
    }));
    return { sc, pos, rects, edges, routes };
}

const allIds = () => tinyScenes().flatMap(s => s.edges.map(e => e.id));
afterEach(() => setElkRoutes(allIds(), new Map()));

describe('auto-layout edges, router path (P-2026-12-13-2021)', () => {
    for (const name of ['tinyExpr', 'tinyStmt'] as const) {
        it(`${name}: no ELK route is left to draw, a route of an earlier layout included`, () => {
            const { edges, rects, routes } = sceneAfterLayout(name);
            setElkRoutes([edges[0].id], new Map([[edges[0].id, routes.get(edges[0].id)!]]));
            const plan = planAutoLayoutEdges(edges, rects, routes, { derived: false });
            expect(plan.routed.size).toBe(0);
            expect(edges.filter(e => getElkRoute(e.id))).toEqual([]);
        });

        it(`${name}: sides from geometry on the placed rects, as after a drag`, () => {
            const { edges, rects, routes } = sceneAfterLayout(name);
            const plan = planAutoLayoutEdges(edges, rects, routes, { derived: false });
            expect(plan.sides).toEqual(computeGeometricAnchorsForAllEdges(edges, rects));
        });

        it(`${name}: onTree 0 and near16 0 on the router (§3.3 router R)`, () => {
            const { sc, pos, edges, rects, routes } = sceneAfterLayout(name);
            const plan = planAutoLayoutEdges(edges, rects, routes, { derived: false });
            const drawn: Ed[] = sc.edges.map(e => {
                const s = plan.sides.get(e.id)!;
                return { ...e, sourceHandle: s.sourceHandle, targetHandle: s.targetHandle, keep: true } as Ed;
            });
            const a = audit(render(drawn, pos).paths);
            expect([name, a.colT, a.nearT]).toEqual([name, 0, 0]);
        });
    }

    it('a pinned edge keeps its sides and loses its route', () => {
        const { edges, rects, routes } = sceneAfterLayout('tinyExpr');
        const pinned = { ...edges[0], data: { sourceAnchor: { mode: 'pinned', side: 'left' }, targetAnchor: { mode: 'pinned', side: 'right' } } } as Edge;
        const all = [pinned, ...edges.slice(1)];
        setElkRoutes([pinned.id], new Map([[pinned.id, routes.get(pinned.id)!]]));
        const plan = planAutoLayoutEdges(all, rects, routes, { derived: false });
        expect(plan.unpinned.has(pinned.id)).toBe(false);
        expect(getElkRoute(pinned.id)).toBeUndefined();
        expect(applyAutoLayoutSides(all, plan)[0]).toBe(pinned);
    });

    it('the planned sides land on the handles, index 0, and a side change drops the waypoints', () => {
        const { edges, rects, routes } = sceneAfterLayout('tinyExpr');
        const withWps = edges.map(e => ({ ...e, data: { waypoints: [{ x: 1, y: 2 }] } }));
        const plan = planAutoLayoutEdges(withWps, rects, routes, { derived: false });
        const out = applyAutoLayoutSides(withWps, plan);
        for (const e of out) {
            const s = plan.sides.get(e.id)!;
            expect([e.sourceHandle, e.targetHandle]).toEqual([`${s.sourceHandle}-0`, `${s.targetHandle}-0`]);
            const changed = s.sourceHandle !== 'bottom' || s.targetHandle !== 'top';
            expect((e.data as any).waypoints).toEqual(changed ? [] : [{ x: 1, y: 2 }]);
            expect((e.data as any).sourceAnchor).toEqual({ mode: 'auto', side: s.sourceHandle });
        }
    });
});

describe('auto-layout edges, derived IR notation (P-2026-12-13-2021, decision 1)', () => {
    it('keeps ELK routes and their sides; an edge with manual waypoints gets none', () => {
        const { edges, rects, routes } = sceneAfterLayout('tinyStmt');
        const withWps = edges.map((e, i) => (i === 0 ? { ...e, data: { waypoints: [{ x: 1, y: 2 }] } } : e));
        const plan = planAutoLayoutEdges(withWps, rects, routes, { derived: true });
        expect(getElkRoute(withWps[0].id)).toBeUndefined();
        for (const e of withWps.slice(1)) {
            expect(getElkRoute(e.id)).toBe(routes.get(e.id));
            expect(plan.sides.get(e.id)).toEqual({ sourceHandle: 'top', targetHandle: 'bottom' });
        }
        expect(plan.routed.size).toBe(withWps.length - 1);
    });

    it('isDerivedLayout: a stored profile object only', () => {
        expect(isDerivedLayout(JSON.stringify({ algorithm: 'layered' }))).toBe(true);
        expect(isDerivedLayout(undefined)).toBe(false);
        expect(isDerivedLayout('not json')).toBe(false);
        expect(isDerivedLayout('null')).toBe(false);
        expect(isDerivedLayout(42)).toBe(false);
    });
});
