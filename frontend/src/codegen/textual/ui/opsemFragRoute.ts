/**
 * opsemFragRoute: the orthogonal layout of a JjSem fragment drawn as an extended state machine (R-OPS-73..76,
 * design `docs/design/jjsem-fragments-visual/`), P-2026-12-18-1352.
 *
 * Pure: no React, no DOM, no store, no dependency. Not wired to the view: the next lane wires it.
 *
 * Input: nodes with a size and a kind, arcs with a guard and effects, a text measure. Output: node boxes, orthogonal
 * polylines (from a point on the source's border to a point on the target's border), label boxes line by line, the
 * size of the card. `opsemFragRouteQuality` measures any result: crossings, bends, lines through nodes, labels on
 * lines, nodes or labels, size.
 *
 * How:
 * 1. Canonical order: nodes and arcs sorted by id, so the order of the input arrays does not matter.
 * 2. A depth-first walk from the initial marks the arcs back; the others give ranks by longest path; a final with no
 *    arc out is put on the last rank.
 * 3. The spine, the shortest path from the initial to the first final reached, stands on one axis (column 0). The
 *    other nodes, grouped by connected component, stand on one side or the other, one column per node of a rank.
 *    Every assignment of sides (at most 2^4, else three fixed ones) is laid out and the best by quality is kept.
 * 4. Arcs are routed one by one on the grid made by the borders of the nodes, their ports and lanes around the card,
 *    by A* with costs for length, bends, crossings and overlaps with the arcs already routed; no move enters a node.
 *    Forward arcs leave downwards and enter from above or the sides; an arc back leaves and enters on the left (on the
 *    top when the flow runs left to right).
 * 5. Labels go beside a segment of their arc: on a horizontal segment the guard over the line and the effects under
 *    it, on a vertical one the label beside it; the first position touching no line, node or label wins. When a label
 *    finds none, the gaps grow and the whole is laid out again (at most GROW_STEPS times).
 * 6. Orientation (`opsemFragPreferHorizontal`): both top to bottom and left to right are laid out; left to right is
 *    kept only when its defects (crossings and overlaps, lines through nodes, label collisions, arcs over 4 bends)
 *    are fewer, or equal while the top-to-bottom card passes `maxWidth` and the other is narrower. The class of the
 *    fragment plays no part.
 */

export type FragRouteKind = 'initial' | 'action' | 'part' | 'connector' | 'final' | 'ghost';

export interface FragRouteNode {
  readonly id: string;
  readonly kind: FragRouteKind;
  readonly width: number;
  readonly height: number;
  /** A short text drawn beside the node on its right: the multiplicity of a list (`1..*`), `done`. */
  readonly note?: string;
}

export interface FragRouteArc {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  /** The guard as drawn (`true`, `[else]`, `[x < y]`); wrapped at ` & ` and `, `. */
  readonly guard?: string;
  /** The effects, one per entry; drawn `/ e1, e2`, wrapped at `, ` and ` & `. */
  readonly effects?: readonly string[];
}

export interface FragRouteInput {
  readonly nodes: readonly FragRouteNode[];
  readonly arcs: readonly FragRouteArc[];
}

export type FragRouteOrientation = 'vertical' | 'horizontal';

export interface FragRouteOptions {
  /** Width of a text in px (default: 7.2 px a character, IBM Plex Mono 12px). */
  readonly measure?: (text: string) => number;
  /** Height of a label line (default 16). */
  readonly lineHeight?: number;
  /** A label line wider than this wraps (default 240). */
  readonly maxLabelWidth?: number;
  /** Width a card should not pass: a layout over it loses to one under it (default 900). */
  readonly maxWidth?: number;
  /** `auto` (default) applies the orientation rule; the others force one. */
  readonly orientation?: 'auto' | FragRouteOrientation;
}

export interface FragBox { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
export interface FragPoint { readonly x: number; readonly y: number }

export interface FragRouteNodeBox extends FragBox {
  readonly id: string;
  readonly kind: FragRouteKind;
  readonly note: (FragBox & { readonly text: string }) | null;
}

export interface FragLabelLine extends FragBox {
  readonly text: string;
  readonly role: 'guard' | 'effect';
}

export interface FragRoutedArc {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly back: boolean;
  /** Orthogonal polyline, first point on the source's border, last on the target's. */
  readonly points: readonly FragPoint[];
  readonly label: { readonly box: FragBox; readonly lines: readonly FragLabelLine[] } | null;
}

export interface FragRouteResult {
  readonly width: number;
  readonly height: number;
  readonly orientation: FragRouteOrientation;
  readonly nodes: readonly FragRouteNodeBox[];
  readonly arcs: readonly FragRoutedArc[];
}

export interface FragRouteQuality {
  /** Pairs of segments crossing at a point inside both. */
  readonly crossings: number;
  /** Pairs of collinear segments of different arcs sharing a stretch; arcs into one node merge and are not counted. */
  readonly overlaps: number;
  readonly bends: number;
  readonly maxBends: number;
  /** Pairs (segment, node) where the segment enters the node's inside. */
  readonly linesThroughNodes: number;
  /** Pairs (label line or note, segment) that touch. */
  readonly labelsOnLines: number;
  /** Pairs (label line or note, node) that touch. */
  readonly labelsOnNodes: number;
  /** Pairs of label lines or notes of different owners that touch. */
  readonly labelsOnLabels: number;
  readonly nodeOverlaps: number;
  /** Every segment horizontal or vertical. */
  readonly orthogonal: boolean;
  readonly width: number;
  readonly height: number;
}

// ---------------------------------------------------------------------------------------------------------------
// Constants

const PAD = 16;          // card margin around the content
const APPROACH = 12;     // length of the stub out of a port; lanes keep this far from nodes
const CLEAR = 8;         // no route passes nearer than this to a node it does not leave or enter
const LABEL_GAP = 4;     // label to line, node or label
const NOTE_GAP = 8;      // node to its note
const RANK_GAP = 40;
const COL_GAP = 48;
const GROW_STEPS = 8;
const BEND = 40;
const CROSS = 600;
const OVERLAP = 4000;
const NEAR = 120;        // a route running beside another nearer than NEAR_DIST
const NEAR_DIST = 6;
const PORT_REUSE = 500;
const EPS = 0.01;

type Dir = 0 | 1 | 2 | 3; // E, S, W, N
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];
type Side = 'E' | 'S' | 'W' | 'N';
const SIDE_DIR: Record<Side, Dir> = { E: 0, S: 1, W: 2, N: 3 };

const cmpStr = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

// ---------------------------------------------------------------------------------------------------------------
// Labels

/** Wraps `text` into lines no wider than `maxW`, breaking only after ` & ` or `, ` (the separator stays at the end). */
export function opsemFragWrap(text: string, maxW: number, measure: (t: string) => number): string[] {
  if (measure(text) <= maxW) return [text];
  const pieces: string[] = [];
  let rest = text;
  for (;;) {
    let cut = -1;
    let sepLen = 0;
    for (const sep of [' & ', ', ']) {
      const i = rest.indexOf(sep);
      if (i >= 0 && (cut < 0 || i < cut)) { cut = i; sepLen = sep.length; }
    }
    if (cut < 0) { pieces.push(rest); break; }
    pieces.push(rest.slice(0, cut + sepLen).trimEnd());
    rest = rest.slice(cut + sepLen);
  }
  const lines: string[] = [];
  let cur = '';
  for (const p of pieces) {
    const next = cur ? `${cur} ${p}` : p;
    if (cur && measure(next) > maxW) { lines.push(cur); cur = p; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

interface LabelText { guard: string[]; effects: string[] }

function labelText(arc: FragRouteArc, maxW: number, measure: (t: string) => number): LabelText | null {
  const guard = arc.guard ? opsemFragWrap(arc.guard, maxW, measure) : [];
  const eff = arc.effects && arc.effects.length ? opsemFragWrap(`/ ${arc.effects.join(', ')}`, maxW, measure) : [];
  const effects = eff.map((l, i) => (i === 0 ? l : `  ${l}`));
  return guard.length || effects.length ? { guard, effects } : null;
}

// ---------------------------------------------------------------------------------------------------------------
// Graph analysis

interface Graph {
  nodes: FragRouteNode[];
  arcs: FragRouteArc[];
  from: number[];
  to: number[];
  back: boolean[];
  rank: number[];
  spine: boolean[];
  comp: number[];       // component of an off-spine node, -1 on the spine
  compCount: number;
  order: number[];      // breadth-first order from the initial; unreached after
}

function canon(input: FragRouteInput): { nodes: FragRouteNode[]; arcs: FragRouteArc[] } {
  const key = (n: FragRouteNode) => JSON.stringify([n.id, n.kind, n.width, n.height, n.note ?? '']);
  const nodes = [...input.nodes].sort((a, b) => cmpStr(a.id, b.id) || cmpStr(key(a), key(b)));
  const seen = new Set<string>();
  const uniq = nodes.filter((n) => (seen.has(n.id) ? false : (seen.add(n.id), true)));
  const akey = (a: FragRouteArc) => JSON.stringify([a.id, a.from, a.to, a.guard ?? '', a.effects ?? []]);
  const arcs = [...input.arcs]
    .filter((a) => seen.has(a.from) && seen.has(a.to))
    .sort((a, b) => cmpStr(a.id, b.id) || cmpStr(akey(a), akey(b)));
  return { nodes: uniq, arcs };
}

function analyse(nodes: FragRouteNode[], arcs: FragRouteArc[]): Graph {
  const n = nodes.length;
  const idx = new Map(nodes.map((x, i) => [x.id, i] as const));
  const from = arcs.map((a) => idx.get(a.from)!);
  const to = arcs.map((a) => idx.get(a.to)!);
  const outs: number[][] = nodes.map(() => []);
  const indeg = new Array<number>(n).fill(0);
  arcs.forEach((_, i) => { outs[from[i]].push(i); if (from[i] !== to[i]) indeg[to[i]]++; });

  // Roots: the initials, then the nodes nothing enters, then the rest.
  const roots: number[] = [];
  nodes.forEach((x, i) => { if (x.kind === 'initial') roots.push(i); });
  nodes.forEach((x, i) => { if (x.kind !== 'initial' && indeg[i] === 0) roots.push(i); });
  for (let i = 0; i < n; i++) roots.push(i);

  const back = new Array<boolean>(arcs.length).fill(false);
  const st = new Int8Array(n);
  for (const r of roots) {
    if (st[r]) continue;
    const stack: Array<[number, number]> = [[r, 0]];
    st[r] = 1;
    while (stack.length) {
      const top = stack[stack.length - 1];
      const [v, pos] = top;
      if (pos < outs[v].length) {
        top[1]++;
        const a = outs[v][pos];
        const t = to[a];
        if (st[t] === 1) back[a] = true;
        else if (st[t] === 0) { st[t] = 1; stack.push([t, 0]); }
      } else { st[v] = 2; stack.pop(); }
    }
  }

  // Ranks: longest path over forward arcs.
  const rank = new Array<number>(n).fill(0);
  const fin = new Array<number>(n).fill(0);
  const fwdOut: number[][] = nodes.map(() => []);
  arcs.forEach((_, i) => { if (!back[i]) { fwdOut[from[i]].push(i); fin[to[i]]++; } });
  const done = new Array<boolean>(n).fill(false);
  for (let k = 0; k < n; k++) {
    let v = -1;
    for (let i = 0; i < n; i++) if (!done[i] && fin[i] === 0) { v = i; break; }
    if (v < 0) break;
    done[v] = true;
    for (const a of fwdOut[v]) { rank[to[a]] = Math.max(rank[to[a]], rank[v] + 1); fin[to[a]]--; }
  }
  const forced = nodes.map((x, i) => x.kind === 'final' && fwdOut[i].length === 0);
  let maxOther = -1;
  rank.forEach((r, i) => { if (!forced[i]) maxOther = Math.max(maxOther, r); });
  if (maxOther >= 0) rank.forEach((r, i) => { if (forced[i]) rank[i] = Math.max(r, maxOther + 1); });
  const used = [...new Set(rank)].sort((a, b) => a - b);
  const dense = new Map(used.map((r, i) => [r, i] as const));
  for (let i = 0; i < n; i++) rank[i] = dense.get(rank[i])!;

  // Spine: breadth-first from the initial to the first final reached (else the deepest node reached).
  const order = new Array<number>(n).fill(-1);
  const parent = new Array<number>(n).fill(-1);
  const start = n ? roots[0] : -1;
  const queue: number[] = [];
  if (start >= 0) { order[start] = 0; queue.push(start); }
  for (let q = 0; q < queue.length; q++) {
    const v = queue[q];
    for (const a of fwdOut[v]) {
      const t = to[a];
      if (order[t] < 0) { order[t] = queue.length; parent[t] = v; queue.push(t); }
    }
  }
  let target = -1;
  for (const v of queue) if (nodes[v].kind === 'final') { target = v; break; }
  if (target < 0) for (const v of queue) if (target < 0 || rank[v] > rank[target]) target = v;
  const spine = new Array<boolean>(n).fill(false);
  for (let v = target; v >= 0; v = parent[v]) spine[v] = true;
  let next = queue.length;
  for (let i = 0; i < n; i++) if (order[i] < 0) order[i] = next++;

  // Components of the off-spine nodes, numbered by their first node in breadth-first order.
  const uf = nodes.map((_, i) => i);
  const find = (x: number): number => (uf[x] === x ? x : (uf[x] = find(uf[x])));
  arcs.forEach((_, i) => {
    if (!spine[from[i]] && !spine[to[i]]) {
      const a = find(from[i]); const b = find(to[i]);
      if (a !== b) uf[Math.max(a, b)] = Math.min(a, b);
    }
  });
  const comp = new Array<number>(n).fill(-1);
  const byOrder = nodes.map((_, i) => i).sort((a, b) => order[a] - order[b]);
  const compOf = new Map<number, number>();
  for (const v of byOrder) {
    if (spine[v]) continue;
    const r = find(v);
    if (!compOf.has(r)) compOf.set(r, compOf.size);
    comp[v] = compOf.get(r)!;
  }
  return { nodes, arcs, from, to, back, rank, spine, comp, compCount: compOf.size, order };
}

// ---------------------------------------------------------------------------------------------------------------
// Geometry helpers

interface Seg { x1: number; y1: number; x2: number; y2: number; arc: number }
type Line = { x1: number; y1: number; x2: number; y2: number };

const horiz = (s: { y1: number; y2: number }) => Math.abs(s.y1 - s.y2) < EPS;

function segHitsBox(s: Line, b: FragBox, infl = 0): boolean {
  const bx1 = b.x - infl; const bx2 = b.x + b.w + infl; const by1 = b.y - infl; const by2 = b.y + b.h + infl;
  const sx1 = Math.min(s.x1, s.x2); const sx2 = Math.max(s.x1, s.x2);
  const sy1 = Math.min(s.y1, s.y2); const sy2 = Math.max(s.y1, s.y2);
  if (horiz(s)) return s.y1 > by1 + EPS && s.y1 < by2 - EPS && sx2 > bx1 + EPS && sx1 < bx2 - EPS;
  return s.x1 > bx1 + EPS && s.x1 < bx2 - EPS && sy2 > by1 + EPS && sy1 < by2 - EPS;
}

function boxesHit(a: FragBox, b: FragBox, infl = 0): boolean {
  return a.x < b.x + b.w + infl - EPS && b.x < a.x + a.w + infl - EPS
    && a.y < b.y + b.h + infl - EPS && b.y < a.y + a.h + infl - EPS;
}

function crosses(a: Line, b: Line): boolean {
  const ah = horiz(a); const bh = horiz(b);
  if (ah === bh) return false;
  const h = ah ? a : b; const v = ah ? b : a;
  const hx1 = Math.min(h.x1, h.x2); const hx2 = Math.max(h.x1, h.x2);
  const vy1 = Math.min(v.y1, v.y2); const vy2 = Math.max(v.y1, v.y2);
  return v.x1 > hx1 + EPS && v.x1 < hx2 - EPS && h.y1 > vy1 + EPS && h.y1 < vy2 - EPS;
}

/** Whether `s` ends at a point strictly inside the perpendicular segment `r`. */
function endsInside(s: Line, r: Line): boolean {
  if (horiz(s) === horiz(r)) return false;
  if (horiz(r)) {
    return Math.abs(s.y2 - r.y1) < EPS && s.x2 > Math.min(r.x1, r.x2) + EPS && s.x2 < Math.max(r.x1, r.x2) - EPS;
  }
  return Math.abs(s.x2 - r.x1) < EPS && s.y2 > Math.min(r.y1, r.y2) + EPS && s.y2 < Math.max(r.y1, r.y2) - EPS;
}

/** Length of the stretch two parallel segments share, when they lie `dist` apart at most. */
function parallelShare(a: Line, b: Line, dist: number): number {
  const ah = horiz(a); const bh = horiz(b);
  if (ah !== bh) return 0;
  if (ah) {
    if (Math.abs(a.y1 - b.y1) > dist + EPS) return 0;
    return Math.min(Math.max(a.x1, a.x2), Math.max(b.x1, b.x2)) - Math.max(Math.min(a.x1, a.x2), Math.min(b.x1, b.x2));
  }
  if (Math.abs(a.x1 - b.x1) > dist + EPS) return 0;
  return Math.min(Math.max(a.y1, a.y2), Math.max(b.y1, b.y2)) - Math.max(Math.min(a.y1, a.y2), Math.min(b.y1, b.y2));
}

function segmentsOf(points: readonly FragPoint[], arc: number): Seg[] {
  const out: Seg[] = [];
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1]; const q = points[i];
    if (Math.abs(p.x - q.x) < EPS && Math.abs(p.y - q.y) < EPS) continue;
    out.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y, arc });
  }
  return out;
}

function simplify(points: FragPoint[]): FragPoint[] {
  const pts: FragPoint[] = [];
  for (const p of points) {
    const last = pts[pts.length - 1];
    if (last && Math.abs(last.x - p.x) < EPS && Math.abs(last.y - p.y) < EPS) continue;
    pts.push(p);
  }
  const out: FragPoint[] = [];
  for (const p of pts) {
    while (out.length >= 2) {
      const a = out[out.length - 2]; const b = out[out.length - 1];
      const col = (Math.abs(a.x - b.x) < EPS && Math.abs(b.x - p.x) < EPS) || (Math.abs(a.y - b.y) < EPS && Math.abs(b.y - p.y) < EPS);
      if (col) out.pop(); else break;
    }
    out.push(p);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Placement

interface Placed { boxes: FragBox[]; notes: Array<(FragBox & { text: string }) | null> }

function place(g: Graph, orient: FragRouteOrientation, sides: number[], rankGap: number, colGap: number,
  measure: (t: string) => number, lh: number): Placed {
  const n = g.nodes.length;
  const col = new Array<number>(n).fill(0);
  const ranks = n ? Math.max(...g.rank) + 1 : 0;
  for (let r = 0; r < ranks; r++) {
    const off = g.nodes.map((_, i) => i).filter((i) => g.rank[i] === r && !g.spine[i])
      .sort((a, b) => g.comp[a] - g.comp[b] || g.order[a] - g.order[b]);
    let left = 0; let right = 0;
    for (const v of off) col[v] = sides[g.comp[v]] < 0 ? -(++left) : ++right;
  }
  const noteW = g.nodes.map((x) => (x.note ? Math.ceil(measure(x.note)) : 0));
  const vertical = orient === 'vertical';
  const occW = g.nodes.map((x, i) => x.width + (x.note ? 2 * (noteW[i] + NOTE_GAP) : 0));
  const occH = g.nodes.map((x) => Math.max(x.height, x.note ? lh : 0));
  const mainSize = vertical ? occH : occW;
  const crossSize = vertical ? occW : occH;

  const rankSize = new Array<number>(ranks).fill(0);
  g.rank.forEach((r, i) => { rankSize[r] = Math.max(rankSize[r], mainSize[i]); });
  const rankCenter: number[] = [];
  let at = 0;
  for (let r = 0; r < ranks; r++) { rankCenter.push(at + rankSize[r] / 2); at += rankSize[r] + rankGap; }

  const cols = new Map<number, number>();
  col.forEach((c, i) => cols.set(c, Math.max(cols.get(c) ?? 0, crossSize[i])));
  const colCenter = new Map<number, number>([[0, 0]]);
  const maxC = Math.max(0, ...cols.keys()); const minC = Math.min(0, ...cols.keys());
  for (let c = 1; c <= maxC; c++) colCenter.set(c, colCenter.get(c - 1)! + (cols.get(c - 1) ?? 0) / 2 + colGap + (cols.get(c) ?? 0) / 2);
  for (let c = -1; c >= minC; c--) colCenter.set(c, colCenter.get(c + 1)! - (cols.get(c + 1) ?? 0) / 2 - colGap - (cols.get(c) ?? 0) / 2);

  const boxes: FragBox[] = []; const notes: Placed['notes'] = [];
  g.nodes.forEach((x, i) => {
    const m = rankCenter[g.rank[i]]; const c = colCenter.get(col[i])!;
    const cx = vertical ? c : m; const cy = vertical ? m : c;
    // Integer centres, so that nodes on one axis share it exactly (an odd width gives a half-pixel corner).
    const b = { x: Math.round(cx) - x.width / 2, y: Math.round(cy) - x.height / 2, w: x.width, h: x.height };
    boxes.push(b);
    notes.push(x.note ? { text: x.note, x: b.x + b.w + NOTE_GAP, y: Math.round(b.y + b.h / 2 - lh / 2), w: noteW[i], h: lh } : null);
  });
  return { boxes, notes };
}

// ---------------------------------------------------------------------------------------------------------------
// Routing

interface Port { node: number; side: Side; px: number; py: number; ax: number; ay: number; key: string }

function portsOf(i: number, b: FragBox, side: Side): Port[] {
  const vert = side === 'N' || side === 'S';
  const cand = vert ? [0, -16, 16, -32, 32] : [0, -8, 8, -16, 16];
  const half = vert ? b.w / 2 - 8 : b.h / 2 - 6;
  const cx = b.x + b.w / 2; const cy = b.y + b.h / 2;
  const out: Port[] = [];
  for (const off of cand) {
    if (off !== 0 && Math.abs(off) > half) continue;
    const px = side === 'E' ? b.x + b.w : side === 'W' ? b.x : cx + off;
    const py = side === 'S' ? b.y + b.h : side === 'N' ? b.y : cy + off;
    const d = SIDE_DIR[side];
    out.push({ node: i, side, px, py, ax: px + DX[d] * APPROACH, ay: py + DY[d] * APPROACH, key: `${i}:${side}:${off}` });
  }
  return out;
}

type SideCosts = Record<Side, number>;

function sideCosts(orient: FragRouteOrientation, role: 'out' | 'in' | 'back', finalTarget: boolean): SideCosts {
  // Vertical costs; left to right rotates them (S -> E, N -> W, W -> N, E -> S).
  let c: SideCosts;
  if (role === 'out') c = { S: 0, W: 30, E: 30, N: 200 };
  else if (role === 'in') c = finalTarget ? { N: 0, W: 0, E: 0, S: 200 } : { N: 0, W: 30, E: 30, S: 200 };
  else c = { W: 0, N: 150, S: 150, E: 300 };
  if (orient === 'vertical') return c;
  return { E: c.S, W: c.N, N: c.W, S: c.E };
}

class Heap {
  private f: number[] = [];
  private s: number[] = [];
  private seq: number[] = [];
  private n = 0;
  get size(): number { return this.f.length; }
  push(f: number, s: number): void {
    this.f.push(f); this.s.push(s); this.seq.push(this.n++);
    let i = this.f.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (this.less(i, p)) { this.swap(i, p); i = p; } else break; }
  }
  pop(): number {
    const top = this.s[0]; const last = this.f.length - 1;
    this.swap(0, last); this.f.pop(); this.s.pop(); this.seq.pop();
    let i = 0;
    for (;;) {
      const l = 2 * i + 1; const r = l + 1; let m = i;
      if (l < this.f.length && this.less(l, m)) m = l;
      if (r < this.f.length && this.less(r, m)) m = r;
      if (m === i) break;
      this.swap(i, m); i = m;
    }
    return top;
  }
  private less(a: number, b: number): boolean { return this.f[a] < this.f[b] || (this.f[a] === this.f[b] && this.seq[a] < this.seq[b]); }
  private swap(a: number, b: number): void {
    [this.f[a], this.f[b]] = [this.f[b], this.f[a]];
    [this.s[a], this.s[b]] = [this.s[b], this.s[a]];
    [this.seq[a], this.seq[b]] = [this.seq[b], this.seq[a]];
  }
}

function route(g: Graph, orient: FragRouteOrientation, placed: Placed): FragPoint[][] {
  const { boxes, notes } = placed;
  const obstacles: Array<{ b: FragBox; node: number; infl: number }> = [];
  boxes.forEach((b, i) => obstacles.push({ b, node: i, infl: CLEAR }));
  notes.forEach((nb, i) => { if (nb) obstacles.push({ b: nb, node: -1 - i, infl: LABEL_GAP }); });

  const sidesAll: Side[] = ['E', 'S', 'W', 'N'];
  const ports = boxes.map((b, i) => sidesAll.flatMap((s) => portsOf(i, b, s)));

  // Grid lines: the borders of the obstacles at APPROACH, the ports and their stubs, lanes round the card, and the
  // middle of every wide gap.
  const xs = new Set<number>(); const ys = new Set<number>();
  let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
  for (const o of obstacles) {
    xs.add(o.b.x - APPROACH); xs.add(o.b.x + o.b.w + APPROACH); ys.add(o.b.y - APPROACH); ys.add(o.b.y + o.b.h + APPROACH);
    minX = Math.min(minX, o.b.x); maxX = Math.max(maxX, o.b.x + o.b.w); minY = Math.min(minY, o.b.y); maxY = Math.max(maxY, o.b.y + o.b.h);
  }
  for (const ps of ports) for (const p of ps) { xs.add(p.px); ys.add(p.py); xs.add(p.ax); ys.add(p.ay); }
  const lanes = 2 + g.back.filter((b) => b).length;
  for (let k = 1; k <= lanes; k++) {
    xs.add(minX - APPROACH - 16 * k); xs.add(maxX + APPROACH + 16 * k);
    ys.add(minY - APPROACH - 16 * k); ys.add(maxY + APPROACH + 16 * k);
  }
  const withMid = (s: Set<number>): number[] => {
    const v = [...s].sort((a, b) => a - b);
    const out: number[] = [];
    for (let i = 0; i < v.length; i++) {
      out.push(v[i]);
      if (i + 1 < v.length && v[i + 1] - v[i] > 2 * APPROACH) out.push((v[i] + v[i + 1]) / 2);
    }
    return out;
  };
  const X = withMid(xs); const Y = withMid(ys);
  const nx = X.length; const ny = Y.length;
  const xi = new Map(X.map((v, i) => [v, i] as const)); const yi = new Map(Y.map((v, i) => [v, i] as const));

  const blockedPoint = new Int8Array(nx * ny);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    for (const o of obstacles) {
      const b = o.b; const f = o.infl;
      if (X[i] > b.x - f + EPS && X[i] < b.x + b.w + f - EPS && Y[j] > b.y - f + EPS && Y[j] < b.y + b.h + f - EPS) { blockedPoint[i * ny + j] = 1; break; }
    }
  }
  // Move from (i,j) one step in dir d: 0 unknown, 1 free, 2 blocked.
  const moveCache = new Int8Array(nx * ny * 4);
  const moveFree = (i: number, j: number, d: Dir): boolean => {
    const k = (i * ny + j) * 4 + d;
    if (moveCache[k]) return moveCache[k] === 1;
    const i2 = i + DX[d]; const j2 = j + DY[d];
    let free = i2 >= 0 && i2 < nx && j2 >= 0 && j2 < ny && !blockedPoint[i2 * ny + j2];
    if (free) {
      const s = { x1: X[i], y1: Y[j], x2: X[i2], y2: Y[j2] };
      for (const o of obstacles) if (segHitsBox(s, o.b, o.infl)) { free = false; break; }
    }
    moveCache[k] = free ? 1 : 2;
    return free;
  };
  const portFree = (p: Port): boolean => {
    const i = xi.get(p.ax); const j = yi.get(p.ay);
    if (i === undefined || j === undefined || blockedPoint[i * ny + j]) return false;
    const s = { x1: p.px, y1: p.py, x2: p.ax, y2: p.ay };
    for (const o of obstacles) if (o.node !== p.node && segHitsBox(s, o.b, o.infl)) return false;
    return true;
  };

  const routed: Seg[] = [];
  const usedPorts = new Map<string, number>();
  const result: FragPoint[][] = g.arcs.map(() => []);

  // Spine arcs first, then the other forward arcs by rank, then the arcs back.
  const kindOf = (a: number) => (g.back[a] ? 2 : g.spine[g.from[a]] && g.spine[g.to[a]] ? 0 : 1);
  const orderArcs = g.arcs.map((_, i) => i).sort((a, b) => {
    const ka = kindOf(a); const kb = kindOf(b);
    if (ka !== kb) return ka - kb;
    const ra = Math.min(g.rank[g.from[a]], g.rank[g.to[a]]); const rb = Math.min(g.rank[g.from[b]], g.rank[g.to[b]]);
    return ra - rb || a - b;
  });

  for (const a of orderArcs) {
    const s = g.from[a]; const t = g.to[a];
    const back = g.back[a];
    const cs = sideCosts(orient, back ? 'back' : 'out', false);
    const ct = sideCosts(orient, back ? 'back' : 'in', g.nodes[t].kind === 'final');
    const starts = ports[s].filter(portFree).map((p) => ({ p, cost: cs[p.side] + (usedPorts.get(p.key) ?? 0) * PORT_REUSE + APPROACH }));
    const goals = ports[t].filter(portFree).map((p) => ({ p, cost: ct[p.side] + (usedPorts.get(p.key) ?? 0) * PORT_REUSE + APPROACH }));
    let pts = astar(a, starts, goals);
    if (!pts) {
      // No way on the grid (not met on the inputs measured): an elbow, which the quality reports.
      const b1 = boxes[s]; const b2 = boxes[t];
      const p1 = { x: b1.x + b1.w / 2, y: b1.y + b1.h }; const p2 = { x: b2.x + b2.w / 2, y: b2.y };
      pts = [p1, { x: p1.x, y: (p1.y + p2.y) / 2 }, { x: p2.x, y: (p1.y + p2.y) / 2 }, p2];
    }
    pts = simplify(pts);
    result[a] = pts;
    routed.push(...segmentsOf(pts, a));
  }
  return result;

  function stepCost(arc: number, s: Line): number {
    let c = 0;
    for (const r of routed) {
      // A crossing on a grid point is a move that ends inside a perpendicular segment: counted there.
      if (crosses(s, r) || endsInside(s, r)) c += CROSS;
      else if (r.arc !== arc && g.to[r.arc] === g.to[arc]) continue; // arcs into one node may merge
      else if (parallelShare(s, r, 0) > EPS) c += OVERLAP;
      else if (r.arc !== arc && parallelShare(s, r, NEAR_DIST) > EPS) c += NEAR;
    }
    return c;
  }

  function astar(arc: number, starts: Array<{ p: Port; cost: number }>, goals: Array<{ p: Port; cost: number }>): FragPoint[] | null {
    if (!starts.length || !goals.length) return null;
    const N = nx * ny * 4;
    const gBest = new Float64Array(N).fill(Infinity);
    const closed = new Uint8Array(N);
    const prev = new Int32Array(N).fill(-1);
    const startOf = new Int32Array(N).fill(-1);
    const goalAt = new Map<number, number[]>();
    goals.forEach((gl, k) => {
      const id = xi.get(gl.p.ax)! * ny + yi.get(gl.p.ay)!;
      const l = goalAt.get(id); if (l) l.push(k); else goalAt.set(id, [k]);
    });
    const h = (i: number, j: number): number => {
      let m = Infinity;
      for (const gl of goals) m = Math.min(m, Math.abs(X[i] - gl.p.ax) + Math.abs(Y[j] - gl.p.ay));
      return m;
    };
    const heap = new Heap();
    // A goal k is a pseudo-state numbered -(k + 2), reached from state termFrom[k].
    const termCost = new Float64Array(goals.length).fill(Infinity);
    const termFrom = new Int32Array(goals.length).fill(-1);
    starts.forEach((st, k) => {
      const i = xi.get(st.p.ax)!; const j = yi.get(st.p.ay)!;
      const id = (i * ny + j) * 4 + SIDE_DIR[st.p.side];
      if (st.cost < gBest[id]) { gBest[id] = st.cost; startOf[id] = k; heap.push(st.cost + h(i, j), id); }
    });
    while (heap.size) {
      const id = heap.pop();
      if (id < 0) return build(termFrom[-id - 2], goals[-id - 2].p);
      if (closed[id]) continue;
      closed[id] = 1;
      const d = (id % 4) as Dir; const pt = (id - d) / 4; const i = Math.floor(pt / ny); const j = pt % ny;
      const gc = gBest[id];
      const gl = goalAt.get(pt);
      if (gl) {
        for (const k of gl) {
          const p = goals[k].p;
          if (starts[startOf[id]].p.key === p.key) continue; // a loop on a node leaves and enters by different ports
          const inward = (SIDE_DIR[p.side] + 2) % 4;
          const turn = d === inward ? 0 : d === SIDE_DIR[p.side] ? 2 * BEND : BEND;
          const c = gc + goals[k].cost + turn + stepCost(arc, { x1: p.ax, y1: p.ay, x2: p.px, y2: p.py });
          if (c < termCost[k]) { termCost[k] = c; termFrom[k] = id; heap.push(c, -k - 2); }
        }
      }
      for (let q = 0; q < 4; q++) {
        const nd = q as Dir;
        if (nd === (d + 2) % 4) continue;
        if (!moveFree(i, j, nd)) continue;
        const i2 = i + DX[nd]; const j2 = j + DY[nd];
        const c = gc + Math.abs(X[i2] - X[i]) + Math.abs(Y[j2] - Y[j]) + (nd === d ? 0 : BEND)
          + stepCost(arc, { x1: X[i], y1: Y[j], x2: X[i2], y2: Y[j2] });
        const id2 = (i2 * ny + j2) * 4 + nd;
        if (c < gBest[id2] - EPS) {
          gBest[id2] = c; prev[id2] = id; startOf[id2] = startOf[id];
          heap.push(c + h(i2, j2), id2);
        }
      }
    }
    return null;

    function build(last: number, gp: Port): FragPoint[] {
      const pts: FragPoint[] = [{ x: gp.px, y: gp.py }];
      let id = last; let first = last;
      while (id >= 0) {
        const pt = (id - (id % 4)) / 4;
        pts.push({ x: X[Math.floor(pt / ny)], y: Y[pt % ny] });
        first = id; id = prev[id];
      }
      const sp = starts[startOf[first]].p;
      pts.push({ x: sp.px, y: sp.py });
      pts.reverse();
      usedPorts.set(sp.key, (usedPorts.get(sp.key) ?? 0) + 1);
      usedPorts.set(gp.key, (usedPorts.get(gp.key) ?? 0) + 1);
      return pts;
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Label placement

function placeLabels(g: Graph, placed: Placed, routes: FragPoint[][], texts: Array<LabelText | null>,
  measure: (t: string) => number, lh: number): { labels: Array<FragLabelLine[] | null>; failed: number } {
  const segs = routes.flatMap((p, i) => segmentsOf(p, i));
  const fixed: FragBox[] = [...placed.boxes];
  placed.notes.forEach((x) => { if (x) fixed.push(x); });
  const taken: FragBox[] = [];
  const labels: Array<FragLabelLine[] | null> = g.arcs.map(() => null);
  let failed = 0;
  g.arcs.forEach((_, a) => {
    const t = texts[a];
    if (!t) return;
    const gw = Math.max(0, ...t.guard.map((l) => Math.ceil(measure(l))));
    const ew = Math.max(0, ...t.effects.map((l) => Math.ceil(measure(l))));
    const W = Math.max(gw, ew); const gh = t.guard.length * lh; const eh = t.effects.length * lh;
    const mine = segmentsOf(routes[a], a);
    const make = (x0: number, gy: number, ey: number): FragLabelLine[] => [
      ...t.guard.map((text, k) => ({ text, role: 'guard' as const, x: x0, y: gy + k * lh, w: Math.ceil(measure(text)), h: lh })),
      ...t.effects.map((text, k) => ({ text, role: 'effect' as const, x: x0, y: ey + k * lh, w: Math.ceil(measure(text)), h: lh })),
    ];
    // Candidates along the arc from its source: segments at least 24 long first, the stubs after.
    const cands: FragLabelLine[][] = [];
    for (const pass of [0, 1]) {
      for (const s of mine) {
        const len = Math.abs(s.x2 - s.x1) + Math.abs(s.y2 - s.y1);
        if ((pass === 0) !== (len >= 24)) continue;
        if (horiz(s)) {
          const xa = Math.min(s.x1, s.x2); const xb = Math.max(s.x1, s.x2);
          const xsC = [xa + 8, (xa + xb) / 2 - W / 2, xb - 8 - W];
          if (s.x1 > s.x2) xsC.reverse();
          for (const x0 of xsC) cands.push(make(Math.round(x0), Math.round(s.y1 - LABEL_GAP - gh), Math.round(s.y1 + LABEL_GAP)));
        } else {
          const ya = Math.min(s.y1, s.y2); const yb = Math.max(s.y1, s.y2);
          const ysC = [ya + 8, (ya + yb) / 2 - (gh + eh) / 2, yb - 8 - gh - eh];
          if (s.y1 > s.y2) ysC.reverse();
          for (const x0 of [s.x1 + LABEL_GAP + 2, s.x1 - LABEL_GAP - 2 - W]) {
            for (const y0 of ysC) cands.push(make(Math.round(x0), Math.round(y0), Math.round(y0 + gh)));
          }
        }
      }
    }
    let best: { lines: FragLabelLine[]; hits: number } | null = null;
    for (const c of cands) {
      let hits = 0;
      for (const l of c) {
        for (const b of fixed) if (boxesHit(l, b, LABEL_GAP - 1)) hits++;
        for (const b of taken) if (boxesHit(l, b, LABEL_GAP - 1)) hits++;
        for (const s of segs) if (segHitsBox(s, l, LABEL_GAP - 1)) hits++;
      }
      if (!best || hits < best.hits) best = { lines: c, hits };
      if (hits === 0) break;
    }
    if (!best) return;
    if (best.hits) failed++;
    labels[a] = best.lines;
    taken.push(...best.lines);
  });
  return { labels, failed };
}

// ---------------------------------------------------------------------------------------------------------------
// Assembly

interface Resolved { measure: (t: string) => number; lh: number; maxLabelWidth: number; maxWidth: number }

function layoutOnce(g: Graph, orient: FragRouteOrientation, sides: number[], grow: number, o: Resolved,
  texts: Array<LabelText | null>): { result: FragRouteResult; failed: number } {
  const rankGap = RANK_GAP + 24 * grow;
  const colGap = COL_GAP + 16 * Math.ceil(grow / 2);
  const placed = place(g, orient, sides, rankGap, colGap, o.measure, o.lh);
  const routes = route(g, orient, placed);
  const { labels, failed } = placeLabels(g, placed, routes, texts, o.measure, o.lh);

  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  const take = (b: FragBox) => { minX = Math.min(minX, b.x); minY = Math.min(minY, b.y); maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h); };
  placed.boxes.forEach(take);
  placed.notes.forEach((b) => { if (b) take(b); });
  routes.forEach((p) => p.forEach((q) => take({ x: q.x, y: q.y, w: 0, h: 0 })));
  labels.forEach((l) => l?.forEach(take));
  if (!Number.isFinite(minX)) { minX = 0; minY = 0; maxX = 0; maxY = 0; }
  const dx = PAD - minX; const dy = PAD - minY;
  const mv = <T extends FragBox>(b: T): T => ({ ...b, x: b.x + dx, y: b.y + dy });

  const nodes: FragRouteNodeBox[] = g.nodes.map((x, i) => {
    const nb = placed.notes[i];
    return { id: x.id, kind: x.kind, ...mv(placed.boxes[i]), note: nb ? mv(nb) : null };
  });
  const arcs: FragRoutedArc[] = g.arcs.map((a, i) => {
    const lines = labels[i]?.map(mv) ?? null;
    let label: FragRoutedArc['label'] = null;
    if (lines && lines.length) {
      const x = Math.min(...lines.map((l) => l.x)); const y = Math.min(...lines.map((l) => l.y));
      const x2 = Math.max(...lines.map((l) => l.x + l.w)); const y2 = Math.max(...lines.map((l) => l.y + l.h));
      label = { box: { x, y, w: x2 - x, h: y2 - y }, lines };
    }
    return { id: a.id, from: a.from, to: a.to, back: g.back[i], points: routes[i].map((p) => ({ x: p.x + dx, y: p.y + dy })), label };
  });
  return {
    result: { width: Math.ceil(maxX - minX + 2 * PAD), height: Math.ceil(maxY - minY + 2 * PAD), orientation: orient, nodes, arcs },
    failed,
  };
}

function overFour(r: FragRouteResult): number {
  return r.arcs.filter((a) => a.points.length - 2 > 4).length;
}

function defects(r: FragRouteResult): number[] {
  const q = opsemFragRouteQuality(r);
  return [q.crossings + q.overlaps + q.nodeOverlaps, q.linesThroughNodes, q.labelsOnLines + q.labelsOnNodes + q.labelsOnLabels, overFour(r)];
}

function lexLess(a: number[], b: number[]): boolean {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}

function score(r: FragRouteResult, maxWidth: number): number[] {
  return [...defects(r), r.width > maxWidth ? 1 : 0, opsemFragRouteQuality(r).bends, r.width * r.height];
}

function bestOf(g: Graph, orient: FragRouteOrientation, o: Resolved, texts: Array<LabelText | null>): FragRouteResult {
  const k = g.compCount;
  const assignments: number[][] = [];
  if (k <= 4) {
    for (let m = 0; m < 1 << k; m++) assignments.push(Array.from({ length: k }, (_, i) => ((m >> i) & 1 ? -1 : 1)));
  } else {
    assignments.push(Array.from({ length: k }, (_, i) => (i % 2 ? 1 : -1)));
    assignments.push(Array.from({ length: k }, () => 1));
    assignments.push(Array.from({ length: k }, () => -1));
  }
  let best: { r: FragRouteResult; s: number[] } | null = null;
  for (const sides of assignments) {
    let r = layoutOnce(g, orient, sides, 0, o, texts);
    for (let grow = 1; grow <= GROW_STEPS && r.failed; grow++) r = layoutOnce(g, orient, sides, grow, o, texts);
    const s = score(r.result, o.maxWidth);
    if (!best || lexLess(s, best.s)) best = { r: r.result, s };
  }
  return best!.r;
}

/** The layout of one fragment. Same input, same output, whatever the order of the input arrays. */
export function opsemFragRoute(input: FragRouteInput, options: FragRouteOptions = {}): FragRouteResult {
  const o: Resolved = {
    measure: options.measure ?? ((t: string) => t.length * 7.2),
    lh: options.lineHeight ?? 16,
    maxLabelWidth: options.maxLabelWidth ?? 240,
    maxWidth: options.maxWidth ?? 900,
  };
  const { nodes, arcs } = canon(input);
  const g = analyse(nodes, arcs);
  const texts = g.arcs.map((a) => labelText(a, o.maxLabelWidth, o.measure));
  const want = options.orientation ?? 'auto';
  const v = want === 'horizontal' ? null : bestOf(g, 'vertical', o, texts);
  const h = want === 'vertical' ? null : bestOf(g, 'horizontal', o, texts);
  if (!h) return v!;
  if (!v) return h;
  return opsemFragPreferHorizontal(v, h, o.maxWidth) ? h : v;
}

/**
 * The orientation rule: top to bottom by default (the main flow on one vertical axis); left to right wins when it is
 * clearer, its defects (crossings and overlaps, lines through nodes, label collisions, arcs over 4 bends, compared in
 * that order) fewer, or when the defects are equal, the top-to-bottom card is wider than `maxWidth` and the
 * left-to-right one narrower.
 */
export function opsemFragPreferHorizontal(v: FragRouteResult, h: FragRouteResult, maxWidth = 900): boolean {
  const dv = defects(v); const dh = defects(h);
  if (lexLess(dh, dv)) return true;
  if (lexLess(dv, dh)) return false;
  return v.width > maxWidth && h.width < v.width;
}

// ---------------------------------------------------------------------------------------------------------------
// Quality

export function opsemFragRouteQuality(r: FragRouteResult): FragRouteQuality {
  const segs = r.arcs.flatMap((a, i) => segmentsOf(a.points, i));
  let orthogonal = true;
  for (const s of segs) if (Math.abs(s.x1 - s.x2) > EPS && Math.abs(s.y1 - s.y2) > EPS) orthogonal = false;
  let crossings = 0; let overlaps = 0;
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    if (crosses(segs[i], segs[j])) crossings++;
    else if (segs[i].arc !== segs[j].arc && r.arcs[segs[i].arc].to !== r.arcs[segs[j].arc].to
      && parallelShare(segs[i], segs[j], 0) > EPS) overlaps++;
  }
  let bends = 0; let maxBends = 0;
  for (const a of r.arcs) { const b = Math.max(0, a.points.length - 2); bends += b; maxBends = Math.max(maxBends, b); }
  let linesThroughNodes = 0;
  for (const s of segs) for (const n of r.nodes) if (segHitsBox(s, n)) linesThroughNodes++;
  const labels: Array<{ b: FragBox; owner: string }> = [];
  r.arcs.forEach((a) => a.label?.lines.forEach((l) => labels.push({ b: l, owner: `arc:${a.id}` })));
  r.nodes.forEach((n) => { if (n.note) labels.push({ b: n.note, owner: `node:${n.id}` }); });
  let labelsOnLines = 0; let labelsOnNodes = 0; let labelsOnLabels = 0;
  for (const l of labels) {
    for (const s of segs) if (segHitsBox(s, l.b)) labelsOnLines++;
    for (const n of r.nodes) if (boxesHit(l.b, n)) labelsOnNodes++;
  }
  for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
    if (labels[i].owner !== labels[j].owner && boxesHit(labels[i].b, labels[j].b)) labelsOnLabels++;
  }
  let nodeOverlaps = 0;
  for (let i = 0; i < r.nodes.length; i++) for (let j = i + 1; j < r.nodes.length; j++) if (boxesHit(r.nodes[i], r.nodes[j])) nodeOverlaps++;
  return { crossings, overlaps, bends, maxBends, linesThroughNodes, labelsOnLines, labelsOnNodes, labelsOnLabels, nodeOverlaps, orthogonal, width: r.width, height: r.height };
}
