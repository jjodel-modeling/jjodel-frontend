/**
 * Wall-clock budgets of the avoidance above the cap (P-2026-12-11-1935), run by `npm run test:perf`
 * outside the merge gate (RC-54). One pass = distribution + polylines + lanes with the node boxes, as
 * EditorV2 runs it. Warm: the same layout again. Drag frame: one node moved a few px per pass.
 */

import { describe, it, expect } from 'vitest';
import type { NodePosition } from '../portDistribution';
import { laneEdgesFromLayout, computeLaneShifts } from '../edgeLanes';
import { distributeWithApproachSwitch } from '../approachSideSwitch';
import { __avoidAboveCapForTests as hooks } from '../edgeUtils';

type Pos = Map<string, NodePosition>;
type Ed = { id: string; source: string; target: string; type: string; sourceHandle: string; targetHandle: string };

const R = (x: number, y: number, w: number, h: number): NodePosition => ({ centerX: x + w / 2, centerY: y + h / 2, width: w, height: h });
const rectsOf = (pos: Pos) => [...pos.values()].map(p => ({ x: p.centerX - p.width! / 2, y: p.centerY - p.height! / 2, width: p.width!, height: p.height! }));

/** The synthetic grid of nodeLocalSwap.test.ts, 40 nodes in 8 columns, seed 11. */
function grid40(): { pos: Pos; edges: Ed[] } {
    const n = 40, cols = 8;
    const pos: Pos = new Map();
    for (let i = 0; i < n; i++) pos.set(`N${i}`, R(80 + (i % cols) * 260, 60 + Math.floor(i / cols) * 200, 160, 80));
    let r = 11;
    const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
    const edges: Ed[] = [];
    for (let k = 0; k < n * 3; k++) {
        const a = Math.floor(rnd() * n), b = Math.floor(rnd() * n);
        if (a === b) continue;
        const pa = pos.get(`N${a}`)!, pb = pos.get(`N${b}`)!;
        const dx = pb.centerX - pa.centerX, dy = pb.centerY - pa.centerY;
        const [sh, th] = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? ['right', 'left'] : ['left', 'right']) : (dy > 0 ? ['bottom', 'top'] : ['top', 'bottom']);
        edges.push({ id: `e${k}`, source: `N${a}`, target: `N${b}`, type: 'reference', sourceHandle: sh, targetHandle: th });
    }
    return { pos, edges };
}

function pass(edges: Ed[], pos: Pos): number {
    const t0 = performance.now();
    const h = distributeWithApproachSwitch(edges as never, [...pos.keys()], pos).edgeHandles as Map<string, { sourceHandle: string; targetHandle: string }>;
    const d = edges.map(e => { const x = h.get(e.id); return x ? { ...e, ...x } : e; });
    const rects = rectsOf(pos);
    computeLaneShifts(laneEdgesFromLayout(d as never, pos, rects), rects);
    return performance.now() - t0;
}

const median = (t: number[]) => [...t].sort((a, b) => a - b)[Math.floor(t.length / 2)];

describe('measured', () => {
    it('grid40: warm pass within 5 ms, drag frame within 16 ms (measured)', () => {
        const { pos, edges } = grid40();
        pass(edges, pos); // JIT warm-up
        const cold: number[] = [];
        for (let i = 0; i < 5; i++) { hooks.clearMemo(); cold.push(pass(edges, pos)); }
        const warm: number[] = [];
        for (let i = 0; i < 11; i++) warm.push(pass(edges, new Map(pos)));
        const drag: number[] = [];
        const p = pos.get('N19')!;
        for (let i = 1; i <= 11; i++) {
            const moved: Pos = new Map(pos);
            moved.set('N19', { ...p, centerX: p.centerX + i * 7, centerY: p.centerY + i * 5 });
            drag.push(pass(edges, moved));
        }
        const msg = `cold ${median(cold).toFixed(1)} warm ${median(warm).toFixed(1)} drag ${median(drag).toFixed(1)} ms`;
        expect(median(warm), msg).toBeLessThan(5);
        expect(median(drag), msg).toBeLessThan(16);
    });
});
