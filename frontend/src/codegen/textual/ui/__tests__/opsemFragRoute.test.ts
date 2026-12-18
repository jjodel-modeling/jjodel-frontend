/**
 * opsemFragRoute (P-2026-12-18-1352): the orthogonal layout of JjSem fragments as a pure module.
 *
 * Acceptance: the seven fragments of Pascal-0 written by hand (R-OPS-73..76, main.html) with zero crossings, zero lines
 * through nodes, zero labels on lines, nodes or labels, at most 4 bends an arc, no card wider than 900; the tiny family
 * with zero defects; stress inputs with no overlap and their crossings reported; a property test on random small
 * graphs (determinism under shuffled input arrays, orthogonality, no line through a node).
 *
 * Second round (the look of main.html): an arc alone on a side meets it in the middle, several share it evenly; the
 * nodes of a cycle keep the axis and a final with one arc in stands beside its source; rank gaps no larger than the
 * labels need; the guard of a horizontal segment centred over it at 8 px. Measured by portsOffCentre, rankGapExcess and
 * labelsAstray of the quality function.
 */
import { describe, expect, it } from 'vitest';
import {
  opsemFragPreferHorizontal,
  opsemFragRoute,
  opsemFragRouteQuality,
  opsemFragWrap,
  type FragRouteArc,
  type FragRouteInput,
  type FragRouteNode,
  type FragRouteResult,
} from '../opsemFragRoute';
import { PASCAL0, STRESS, TINY, arc, labelMeasure, nd } from './opsemFragRoute.fixtures';

const OPTS = { measure: labelMeasure };

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };
}

function shuffled<T>(xs: readonly T[], r: () => number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** Whether `p` lies on the border of `b`. */
function onBorder(p: { x: number; y: number }, b: { x: number; y: number; w: number; h: number }): boolean {
  const e = 0.01;
  const inX = p.x >= b.x - e && p.x <= b.x + b.w + e; const inY = p.y >= b.y - e && p.y <= b.y + b.h + e;
  return inX && inY && (Math.abs(p.x - b.x) < e || Math.abs(p.x - b.x - b.w) < e || Math.abs(p.y - b.y) < e || Math.abs(p.y - b.y - b.h) < e);
}

/** Every arc starts on its source's border and ends on its target's. */
function endsOnBorders(r: FragRouteResult): boolean {
  const box = new Map(r.nodes.map((n) => [n.id, n] as const));
  return r.arcs.every((a) => onBorder(a.points[0], box.get(a.from)!) && onBorder(a.points[a.points.length - 1], box.get(a.to)!));
}

describe('opsemFragRoute: Pascal-0 fragments (acceptance)', () => {
  for (const input of PASCAL0) {
    it(`${input.name}: no crossing, no line through a node, no label collision, <= 4 bends, <= 900 px`, () => {
      const r = opsemFragRoute(input, OPTS);
      const q = opsemFragRouteQuality(r);
      expect(q.crossings).toBe(0);
      expect(q.overlaps).toBe(0);
      expect(q.linesThroughNodes).toBe(0);
      expect(q.labelsOnLines).toBe(0);
      expect(q.labelsOnNodes).toBe(0);
      expect(q.labelsOnLabels).toBe(0);
      expect(q.nodeOverlaps).toBe(0);
      expect(q.maxBends).toBeLessThanOrEqual(4);
      expect(r.width).toBeLessThanOrEqual(900);
      expect(q.orthogonal).toBe(true);
      expect(r.orientation).toBe('vertical');
      expect(endsOnBorders(r)).toBe(true);
      expect([q.portsOffCentre, q.rankGapExcess, q.labelsAstray]).toEqual([0, 0, 0]);
      // Every arc with a guard or effects carries its label, and only those.
      for (const a of input.arcs) {
        const ra = r.arcs.find((x) => x.id === a.id)!;
        expect(ra.label !== null).toBe(Boolean(a.guard || a.effects?.length));
      }
    });
  }

  it('the main flow stands on one vertical axis; a final off it stands beside its source', () => {
    for (const input of PASCAL0) {
      const r = opsemFragRoute(input, OPTS);
      const cx = (n: FragRouteResult['nodes'][number]) => n.x + n.w / 2;
      const init = r.nodes.find((x) => x.id === 'init')!;
      for (const n of r.nodes.filter((x) => x.axis)) expect(cx(n)).toBe(cx(init));
      const fin = r.nodes.find((x) => x.id === 'final')!;
      if (!fin.axis) {
        const src = r.nodes.find((x) => x.id === r.arcs.find((a) => a.to === 'final')!.from)!;
        expect(fin.rank).toBe(src.rank);
        expect(fin.y + fin.h / 2).toBe(src.y + src.h / 2);
      }
    }
  });

  // The loops: the nodes of the cycle on the axis, the exit to the side, the way back round on the left.
  for (const [name, test, body, exit, backId] of [['While', 'w', 'w.body', 'a2', 'a3'], ['Repeat', 'r', 'r.stmts', 'a2', 'a3']] as const) {
    it(`${name}: ${test} and ${body} on the axis, the final on the right of ${test}, the way back W to W`, () => {
      const r = opsemFragRoute(PASCAL0.find((x) => x.name === name)!, OPTS);
      const node = (id: string) => r.nodes.find((n) => n.id === id)!;
      expect([node('init').axis, node(test).axis, node(body).axis, node('final').axis]).toEqual([true, true, true, false]);
      const t = node(test); const fin = node('final');
      expect(fin.rank).toBe(t.rank);
      expect(fin.x).toBeGreaterThan(t.x + t.w);
      const ex = r.arcs.find((a) => a.id === exit)!;
      expect(ex.points.length).toBe(2); // straight, from the middle of the E side
      expect(ex.points[0]).toEqual({ x: t.x + t.w, y: t.y + t.h / 2 });
      const back = r.arcs.find((a) => a.id === backId)!;
      expect(back.back).toBe(true);
      const src = node(back.from); const tgt = node(back.to);
      expect(back.points[0]).toEqual({ x: src.x, y: src.y + src.h / 2 });
      expect(back.points[back.points.length - 1]).toEqual({ x: tgt.x, y: tgt.y + tgt.h / 2 });
      expect(Math.min(...back.points.map((p) => p.x))).toBeLessThan(Math.min(src.x, tgt.x));
    });
  }

  it('For: f, f.body and the connector on the axis, the way back round them, both exits short', () => {
    const r = opsemFragRoute(PASCAL0.find((x) => x.name === 'For')!, OPTS);
    const node = (id: string) => r.nodes.find((n) => n.id === id)!;
    for (const id of ['f', 'f.body', 'conn', 'final']) expect(node(id).axis).toBe(true);
    const back = r.arcs.find((a) => a.id === 'a4')!;
    expect(back.back).toBe(true);
    expect(Math.min(...back.points.map((p) => p.x))).toBeLessThan(Math.min(node('conn').x, node('f.body').x));
    for (const id of ['a2', 'a5']) expect(r.arcs.find((a) => a.id === id)!.points.length - 2).toBeLessThanOrEqual(2);
  });

  it('If: i.then and i.else met in the middle of their N side, the rank gap 40 px, guards centred 8 px over the line', () => {
    const r = opsemFragRoute(PASCAL0.find((x) => x.name === 'If')!, OPTS);
    const node = (id: string) => r.nodes.find((n) => n.id === id)!;
    const i = node('i');
    for (const [id, part] of [['a1', 'i.then'], ['a2', 'i.else']] as const) {
      const a = r.arcs.find((x) => x.id === id)!; const b = node(part);
      expect(a.points[a.points.length - 1]).toEqual({ x: b.x + b.w / 2, y: b.y });
      expect(b.y - (i.y + i.h)).toBeLessThanOrEqual(56);
      const h = a.points.findIndex((p, k) => k > 0 && p.y === a.points[k - 1].y);
      const y = a.points[h].y; const mid = (a.points[h].x + a.points[h - 1].x) / 2;
      const g = a.label!.lines.find((l) => l.role === 'guard')!;
      expect(Math.abs(g.x + g.w / 2 - mid)).toBeLessThanOrEqual(1);
      expect(g.y + g.h).toBe(y - 8);
    }
  });

  it('is deterministic: shuffled input arrays give the same output', () => {
    const r = rng(7);
    for (const input of PASCAL0) {
      const base = opsemFragRoute(input, OPTS);
      const again = opsemFragRoute({ nodes: shuffled(input.nodes, r), arcs: shuffled(input.arcs, r) }, OPTS);
      expect(again).toEqual(base);
    }
  });
});

describe('opsemFragRoute: tiny family', () => {
  for (const input of TINY) {
    it(`${input.name}: zero defects`, () => {
      const r = opsemFragRoute(input, OPTS);
      const q = opsemFragRouteQuality(r);
      expect([q.crossings, q.overlaps, q.linesThroughNodes, q.labelsOnLines, q.labelsOnNodes, q.labelsOnLabels, q.nodeOverlaps])
        .toEqual([0, 0, 0, 0, 0, 0, 0]);
      expect(q.maxBends).toBeLessThanOrEqual(4);
      expect(r.width).toBeLessThanOrEqual(900);
      expect(q.orthogonal).toBe(true);
      expect([q.portsOffCentre, q.rankGapExcess, q.labelsAstray]).toEqual([0, 0, 0]);
    });
  }
});

describe('opsemFragRouteQuality: the measures of the look', () => {
  const nodes = (): FragRouteResult['nodes'] => [
    { id: 'a', kind: 'action', x: 0, y: 0, w: 100, h: 40, rank: 0, axis: true, note: null },
    { id: 'b', kind: 'action', x: 0, y: 80, w: 100, h: 40, rank: 1, axis: true, note: null },
  ];
  const res = (arcs: FragRouteResult['arcs'], ns = nodes()): FragRouteResult => ({ width: 200, height: 200, orientation: 'vertical', nodes: ns, arcs });
  const straight = (x1: number, x2 = x1): FragRouteResult['arcs'][number] =>
    ({ id: 'p', from: 'a', to: 'b', back: false, points: [{ x: x1, y: 40 }, { x: x1, y: 60 }, { x: x2, y: 60 }, { x: x2, y: 80 }], label: null });

  it('portsOffCentre: an arc alone on a side off its middle counts once per end', () => {
    expect(opsemFragRouteQuality(res([straight(50)])).portsOffCentre).toBe(0);
    expect(opsemFragRouteQuality(res([straight(30, 50)])).portsOffCentre).toBe(1);
    expect(opsemFragRouteQuality(res([straight(30)])).portsOffCentre).toBe(2);
  });

  it('rankGapExcess: a gap past RANK_GAP with no label in it', () => {
    expect(opsemFragRouteQuality(res([straight(50)])).rankGapExcess).toBe(0);
    const far = nodes().map((n) => (n.id === 'b' ? { ...n, y: 140 } : n));
    expect(opsemFragRouteQuality(res([], far)).rankGapExcess).toBe(60);
  });

  it('labelsAstray: a guard not centred 8 px over its horizontal segment, nor beside a vertical one', () => {
    const lab = (x: number, y: number): FragRouteResult['arcs'][number]['label'] =>
      ({ box: { x, y, w: 20, h: 16 }, lines: [{ text: 'g', role: 'guard', x, y, w: 20, h: 16 }] });
    const arc = (label: FragRouteResult['arcs'][number]['label']): FragRouteResult['arcs'][number] =>
      ({ id: 'p', from: 'a', to: 'b', back: false, points: [{ x: 10, y: 40 }, { x: 10, y: 60 }, { x: 90, y: 60 }, { x: 90, y: 80 }], label });
    expect(opsemFragRouteQuality(res([arc(lab(40, 36))])).labelsAstray).toBe(0);
    expect(opsemFragRouteQuality(res([arc(lab(40, 30))])).labelsAstray).toBe(1);
    expect(opsemFragRouteQuality(res([arc(lab(60, 36))])).labelsAstray).toBe(1);
  });
});

describe('opsemFragRoute: stress inputs', () => {
  for (const input of STRESS) {
    it(`${input.name}: no node or label overlap, orthogonal, crossings reported`, () => {
      const r = opsemFragRoute(input, OPTS);
      const q = opsemFragRouteQuality(r);
      expect(q.nodeOverlaps).toBe(0);
      expect(q.labelsOnNodes).toBe(0);
      expect(q.labelsOnLabels).toBe(0);
      expect(q.labelsOnLines).toBe(0);
      expect(q.linesThroughNodes).toBe(0);
      expect(q.orthogonal).toBe(true);
      expect(Number.isInteger(q.crossings) && q.crossings >= 0).toBe(true);
      expect(endsOnBorders(r)).toBe(true);
    });
  }

  it('long guards wrap at " & " into lines no wider than the label width', () => {
    const input = STRESS.find((x) => x.name === 'long guards')!;
    const r = opsemFragRoute(input, OPTS);
    const a1 = r.arcs.find((a) => a.id === 'a1')!;
    const guard = a1.label!.lines.filter((l) => l.role === 'guard');
    expect(guard.length).toBeGreaterThan(1);
    for (const l of a1.label!.lines) expect(l.w).toBeLessThanOrEqual(240);
    expect(guard.slice(0, -1).every((l) => l.text.endsWith('&'))).toBe(true);
  });

  it('the isolated node is placed off the axis', () => {
    const r = opsemFragRoute(STRESS.find((x) => x.name === 'isolated node')!, OPTS);
    const init = r.nodes.find((n) => n.id === 'init')!; const n = r.nodes.find((x) => x.id === 'lone')!;
    expect(n.x + n.w / 2).not.toBe(init.x + init.w / 2);
    expect(n.axis).toBe(false);
  });

  it('the ghost: the final with one arc in stands beside c, by the rule, so the ghost continues the axis', () => {
    const r = opsemFragRoute(STRESS.find((x) => x.name === 'ghost')!, OPTS);
    const node = (id: string) => r.nodes.find((n) => n.id === id)!;
    expect([node('c').axis, node('ghost').axis, node('final').axis]).toEqual([true, true, false]);
    expect(node('final').rank).toBe(node('c').rank);
  });
});

describe('opsemFragWrap', () => {
  it('keeps a short text on one line', () => {
    expect(opsemFragWrap('true', 240, labelMeasure)).toEqual(['true']);
  });

  it('breaks after " & " and ", " only, the separator at the end of the line', () => {
    const t = 'alpha.beta <= gamma.delta & epsilon.zeta != null, eta.theta := iota';
    const lines = opsemFragWrap(t, 200, labelMeasure);
    expect(lines).toEqual(['alpha.beta <= gamma.delta &', 'epsilon.zeta != null,', 'eta.theta := iota']);
    expect(lines.join(' ')).toBe(t);
  });

  it('packs pieces greedily and leaves a text with no separator whole', () => {
    expect(opsemFragWrap('a & b & c & d', 60, labelMeasure)).toEqual(['a & b &', 'c & d']);
    const long = 'x'.repeat(60);
    expect(opsemFragWrap(long, 100, labelMeasure)).toEqual([long]);
  });
});

describe('opsemFragPreferHorizontal (orientation rule)', () => {
  const card = (width: number, arcs: FragRouteResult['arcs'] = []): FragRouteResult =>
    ({ width, height: 100, orientation: 'vertical', nodes: [], arcs });
  const crossing: FragRouteResult['arcs'] = [
    { id: 'p', from: 'a', to: 'b', back: false, points: [{ x: 0, y: 50 }, { x: 100, y: 50 }], label: null },
    { id: 'q', from: 'c', to: 'd', back: false, points: [{ x: 50, y: 0 }, { x: 50, y: 100 }], label: null },
  ];

  it('keeps top to bottom when both are clean and the vertical card fits', () => {
    expect(opsemFragPreferHorizontal(card(800), card(400))).toBe(false);
  });
  it('takes left to right when the vertical card passes maxWidth and the other is narrower', () => {
    expect(opsemFragPreferHorizontal(card(1000), card(700))).toBe(true);
    expect(opsemFragPreferHorizontal(card(1000), card(1100))).toBe(false);
  });
  it('defects come before width', () => {
    expect(opsemFragPreferHorizontal(card(300, crossing), card(1200))).toBe(true);
    expect(opsemFragPreferHorizontal(card(1200), card(300, crossing))).toBe(false);
  });
  it('the For of Pascal-0 stays top to bottom by the rule, not by its class', () => {
    const input = PASCAL0.find((x) => x.name === 'For')!;
    const v = opsemFragRoute(input, { ...OPTS, orientation: 'vertical' });
    const h = opsemFragRoute(input, { ...OPTS, orientation: 'horizontal' });
    expect(v.orientation).toBe('vertical');
    expect(h.orientation).toBe('horizontal');
    expect(opsemFragPreferHorizontal(v, h)).toBe(false);
    expect(opsemFragRoute(input, OPTS)).toEqual(v);
  });
});

describe('opsemFragRoute: property test on random small graphs', () => {
  const KINDS = ['action', 'part', 'connector', 'ghost'] as const;
  function randomGraph(seed: number): FragRouteInput {
    const r = rng(seed);
    const k = 2 + Math.floor(r() * 4);
    const nodes: FragRouteNode[] = [nd('init', 'initial'), nd('final', 'final')];
    for (let i = 0; i < k; i++) {
      const kind = KINDS[Math.floor(r() * KINDS.length)];
      nodes.push(nd(`n${i}`, kind, `node.n${i}${'x'.repeat(Math.floor(r() * 8))}`));
    }
    const ids = nodes.slice(2).map((n) => n.id);
    const arcs: FragRouteArc[] = [arc('a0', 'init', ids[0])];
    for (let i = 0; i + 1 < ids.length; i++) arcs.push(arc(`s${i}`, ids[i], ids[i + 1], r() < 0.5 ? `[c${i}]` : undefined));
    arcs.push(arc('z', ids[ids.length - 1], 'final'));
    const extra = Math.floor(r() * 3);
    for (let e = 0; e < extra; e++) {
      const a = ids[Math.floor(r() * ids.length)]; const b = r() < 0.3 ? 'final' : ids[Math.floor(r() * ids.length)];
      if (a !== b) arcs.push(arc(`e${e}`, a, b, r() < 0.5 ? `[g${e}]` : undefined, r() < 0.3 ? [`x${e} := 1`] : undefined));
    }
    return { nodes, arcs };
  }

  for (let seed = 1; seed <= 24; seed++) {
    it(`seed ${seed}: deterministic, orthogonal, no line through a node`, () => {
      const input = randomGraph(seed);
      const a = opsemFragRoute(input, OPTS);
      const r = rng(seed * 31);
      const b = opsemFragRoute({ nodes: shuffled(input.nodes, r), arcs: shuffled(input.arcs, r) }, OPTS);
      expect(b).toEqual(a);
      const q = opsemFragRouteQuality(a);
      expect(q.orthogonal).toBe(true);
      expect(q.linesThroughNodes).toBe(0);
      expect(q.nodeOverlaps).toBe(0);
      expect(endsOnBorders(a)).toBe(true);
    });
  }
});
