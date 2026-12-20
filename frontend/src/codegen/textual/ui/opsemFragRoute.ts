/**
 * opsemFragRoute: the orthogonal layout of a JjSem fragment drawn as an extended state machine (R-OPS-73..76,
 * design `docs/design/jjsem-fragments-visual/`), P-2026-12-18-1352.
 *
 * Pure: no React, no DOM, no store, no dependency. Not wired to the view: the next lane wires it. Arrow heads are the
 * drawer's: a polyline ends on the target's border, after a straight stub of APPROACH px.
 *
 * Input: nodes with a size and a kind, arcs with a guard and effects, a text measure. Output: node boxes, orthogonal
 * polylines (from a point on the source's border to a point on the target's border), label boxes line by line, the
 * size of the card. `opsemFragRouteQuality` measures any result: crossings, bends, lines through nodes, labels on
 * lines, nodes or labels, ports off their place, gaps wider than their labels need, labels off their place, size.
 *
 * How:
 * 1. Canonical order: nodes and arcs sorted by id, so the order of the input arrays does not matter.
 * 2. A depth-first walk from the initial marks the arcs back; the others give ranks by longest path. A final with one
 *    arc in, whose source has another arc out, stands beside its source (same rank); another final with no arc out
 *    goes on the last rank.
 * 3. The axis: from the initial, each step takes the successor in the source's own cycle, else one in a cycle, else
 *    the one nearest to a final; the final on the last rank closes it. The axis stands on one line (column 0), so
 *    the nodes of a cycle keep it and its exit goes to the side. The other nodes, grouped by connected component,
 *    stand on one side or the other, one column per node of a rank. Every assignment of sides (at most 2^4, else
 *    three fixed ones) is laid out and the best by quality is kept.
 * 4. Arcs are routed twice by A* on the grid made by the borders of the nodes, their ports and lanes round the card,
 *    with costs for length, bends, crossings and overlaps with the arcs already routed; no move enters a node. The
 *    first pass, with one port in the middle of each side, chooses the sides: forward arcs leave downwards and enter
 *    from above or the sides, an arc back leaves and enters on the left. The second pass puts an arc alone on a side
 *    at its middle and spreads several evenly (on a round node they merge in the middle) and routes again.
 * 5. Labels: on a horizontal segment, guard centred over the line and effects under it, LABEL_CLEAR px clear; on a
 *    vertical one, beside it at LABEL_CLEAR px. The first place touching no line, node or label wins.
 * 6. Gaps: a gap between ranks is RANK_GAP plus the extent along the flow of the largest label inside it; a gap
 *    between columns grows until a label centred on the segment across it fits. Placement, routing and labels are
 *    redone until the gaps hold; a label with no free place makes every gap grow (at most GROW_STEPS times).
 * 7. Orientation (`opsemFragPreferHorizontal`): both top to bottom and left to right are laid out; left to right is
 *    kept only when its defects (crossings and overlaps, lines through nodes, label collisions, arcs over 4 bends)
 *    are fewer, or equal while the top-to-bottom card passes `maxWidth` and the other is narrower. The class of the
 *    fragment plays no part.
 * 8. Budget (`FragRouteOptions.budget`, default `FRAG_ROUTE_BUDGET`): each orientation may take so many A* states.
 *    Spent, the searches that only improve the drawing (other assignments, more fitting rounds, the second pass, other
 *    side pairs) stop and the best drawing so far is kept. Counted, never timed, so the output stays deterministic.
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
  /**
   * Work units an orientation may spend (default `FRAG_ROUTE_BUDGET`): one unit is one state the A* search takes. When
   * it runs out the searches that only improve the drawing stop, and the best drawing found so far is kept. Counted,
   * never timed: same input, same output.
   */
  readonly budget?: number;
}

export interface FragBox { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
export interface FragPoint { readonly x: number; readonly y: number }

export interface FragRouteNodeBox extends FragBox {
  readonly id: string;
  readonly kind: FragRouteKind;
  /** The node's layer along the flow, 0 for the initial's. */
  readonly rank: number;
  /** Whether the node stands on the main axis. */
  readonly axis: boolean;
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
  /** Pairs of collinear segments of different arcs sharing a stretch; arcs into one final or connector merge and are not counted. */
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
  /**
   * Arc ends away from their place on a side of a node: alone, the middle of the side; k on a side of a box, the
   * points at 1/(k+1) .. k/(k+1) of it; on a round node (initial, final, connector), the middle always.
   */
  readonly portsOffCentre: number;
  /** Sum over the gaps between ranks of the px a gap passes RANK_GAP plus the extent along the flow of its largest label. */
  readonly rankGapExcess: number;
  /** Labels off their place: centred on a horizontal segment of their arc, guard over and effects under, or beside a vertical one; LABEL_CLEAR px clear. */
  readonly labelsAstray: number;
  /**
   * Pairs of collinear segments of different arcs sharing a stretch, merges included: two arcs into one final or
   * connector may share only their last segments (P-2026-12-20-1058). A condition, as the label collisions are.
   */
  readonly sharedLines?: number;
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
const LABEL_GAP = 4;     // label to node or label
const LABEL_CLEAR = 8;   // label to its own line (main.html)
const NOTE_GAP = 8;      // node to its note
/** The gap between two ranks with no label in it. */
export const RANK_GAP = 40;
const COL_GAP = 48;
const GROW_STEPS = 6;
const FIT_STEPS = 6;
const BEND = 40;
const CROSS = 600;
const OVERLAP = 4000;
const NEAR = 120;        // a route running beside another nearer than NEAR_DIST
const NEAR_DIST = 6;
const PORT_REUSE = 500;
const SWAP_ARCS = 12;     // fragments up to this many arcs search other sides for the ends of a crossing
const EPS = 0.01;

type Dir = 0 | 1 | 2 | 3; // E, S, W, N
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];
type Side = 'E' | 'S' | 'W' | 'N';
const SIDE_DIR: Record<Side, Dir> = { E: 0, S: 1, W: 2, N: 3 };
const SIDES: Side[] = ['E', 'S', 'W', 'N'];

const cmpStr = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
/** Round nodes: their arc ends meet in the middle of a side, and arcs into them may merge. */
const isRound = (k: FragRouteKind): boolean => k === 'initial' || k === 'final' || k === 'connector';
const mergesInto = (k: FragRouteKind): boolean => k === 'final' || k === 'connector';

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
  spine: boolean[];     // on the main axis
  beside: boolean[];    // a final standing beside its source
  comp: number[];       // component of an off-axis node, -1 on the axis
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
  const ins: number[][] = nodes.map(() => []);
  arcs.forEach((_, i) => { outs[from[i]].push(i); if (from[i] !== to[i]) ins[to[i]].push(i); });

  // Roots: the initials, then the nodes nothing enters, then the rest.
  const roots: number[] = [];
  nodes.forEach((x, i) => { if (x.kind === 'initial') roots.push(i); });
  nodes.forEach((x, i) => { if (x.kind !== 'initial' && ins[i].length === 0) roots.push(i); });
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

  // Cycles: two nodes share one when each reaches the other.
  const reach: boolean[][] = nodes.map((_, s) => {
    const seen = new Array<boolean>(n).fill(false);
    const q = [s];
    for (let k = 0; k < q.length; k++) for (const a of outs[q[k]]) if (!seen[to[a]]) { seen[to[a]] = true; q.push(to[a]); }
    return seen;
  });
  const sameCycle = (u: number, v: number): boolean => reach[u][v] && reach[v][u];
  const inCycle = (v: number): boolean => reach[v][v];

  // A final with one arc in, whose source has another arc out, stands beside its source.
  const beside = nodes.map((x, i) => {
    if (x.kind !== 'final' || outs[i].length || ins[i].length !== 1) return false;
    const s = from[ins[i][0]];
    return outs[s].filter((a) => to[a] !== s).length >= 2;
  });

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
  const forced = nodes.map((x, i) => x.kind === 'final' && fwdOut[i].length === 0 && !beside[i]);
  let maxOther = -1;
  rank.forEach((r, i) => { if (!forced[i] && !beside[i]) maxOther = Math.max(maxOther, r); });
  if (maxOther >= 0) rank.forEach((r, i) => { if (forced[i]) rank[i] = Math.max(r, maxOther + 1); });
  nodes.forEach((_, i) => { if (beside[i]) rank[i] = rank[from[ins[i][0]]]; });
  const used = [...new Set(rank)].sort((a, b) => a - b);
  const dense = new Map(used.map((r, i) => [r, i] as const));
  for (let i = 0; i < n; i++) rank[i] = dense.get(rank[i])!;

  // Breadth-first order from the initial over forward arcs.
  const order = new Array<number>(n).fill(-1);
  const start = n ? roots[0] : -1;
  const queue: number[] = [];
  if (start >= 0) { order[start] = 0; queue.push(start); }
  for (let q = 0; q < queue.length; q++) {
    for (const a of fwdOut[queue[q]]) { const t = to[a]; if (order[t] < 0) { order[t] = queue.length; queue.push(t); } }
  }
  let next = queue.length;
  for (let i = 0; i < n; i++) if (order[i] < 0) order[i] = next++;

  // Distance over forward arcs to a final that ends the axis.
  const dist = new Array<number>(n).fill(Infinity);
  const dq: number[] = [];
  nodes.forEach((x, i) => { if (x.kind === 'final' && !beside[i]) { dist[i] = 0; dq.push(i); } });
  const fwdIn: number[][] = nodes.map(() => []);
  arcs.forEach((_, i) => { if (!back[i]) fwdIn[to[i]].push(i); });
  for (let k = 0; k < dq.length; k++) for (const a of fwdIn[dq[k]]) {
    const s = from[a];
    if (dist[s] === Infinity) { dist[s] = dist[dq[k]] + 1; dq.push(s); }
  }

  // The axis: the successor in the same cycle, else one in a cycle, else the nearest to a final.
  const spine = new Array<boolean>(n).fill(false);
  if (start >= 0) {
    let v = start;
    spine[v] = true;
    for (;;) {
      const cands = fwdOut[v].map((a) => to[a]).filter((t) => !beside[t] && !spine[t]);
      if (!cands.length) break;
      const key = (t: number): number[] => [sameCycle(v, t) ? 0 : 1, inCycle(t) ? 0 : 1, dist[t], order[t]];
      cands.sort((a, b) => { const ka = key(a); const kb = key(b); for (let i = 0; i < 4; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i]; return 0; });
      v = cands[0];
      spine[v] = true;
    }
    if (!spine.some((s, i) => s && nodes[i].kind === 'final')) {
      const last = Math.max(...rank.filter((_, i) => spine[i]));
      const fin2 = queue.find((i) => nodes[i].kind === 'final' && !beside[i] && rank[i] > last);
      if (fin2 !== undefined) spine[fin2] = true;
    }
  }

  // Components of the off-axis nodes, numbered by their first node in breadth-first order.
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
  return { nodes, arcs, from, to, back, rank, spine, beside, comp, compCount: compOf.size, order };
}

// ---------------------------------------------------------------------------------------------------------------
// Geometry helpers

interface Seg { x1: number; y1: number; x2: number; y2: number; arc: number }
type Line = { x1: number; y1: number; x2: number; y2: number };

const horiz = (s: { y1: number; y2: number }) => Math.abs(s.y1 - s.y2) < EPS;
const segLen = (s: Line) => Math.abs(s.x2 - s.x1) + Math.abs(s.y2 - s.y1);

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

/** The side of `b` a border point `p` lies on, null at a corner or off the border. */
function sideAt(p: FragPoint, b: FragBox): Side | null {
  const e = 0.5;
  const onW = Math.abs(p.x - b.x) < e; const onE = Math.abs(p.x - b.x - b.w) < e;
  const onN = Math.abs(p.y - b.y) < e; const onS = Math.abs(p.y - b.y - b.h) < e;
  const inX = p.x > b.x + e && p.x < b.x + b.w - e; const inY = p.y > b.y + e && p.y < b.y + b.h - e;
  if ((onN || onS) && inX) return onN ? 'N' : 'S';
  if ((onW || onE) && inY) return onW ? 'W' : 'E';
  return null;
}

/** Offsets from the middle of a side of length `len` for `k` arc ends: 1/(k+1) .. k/(k+1) of it, the middle when one. */
function shareOffsets(len: number, k: number): number[] {
  return Array.from({ length: k }, (_, i) => Math.round((len * (i + 1)) / (k + 1) - len / 2));
}

// ---------------------------------------------------------------------------------------------------------------
// Placement

interface Gaps { rank: number[]; col: Map<number, number>; /** Extra stub length on the sides across the flow. */ side: number }

interface Placed {
  boxes: FragBox[];
  notes: Array<(FragBox & { text: string }) | null>;
  /** Per rank, its band along the flow. */
  rankSpan: Array<[number, number]>;
  /** Per column, its band across the flow. */
  colSpan: Map<number, [number, number]>;
  /** Per side, how much longer than APPROACH its stubs are: room beside a node for the label of an arc that leaves it. */
  stub: Record<Side, number>;
}

function place(g: Graph, orient: FragRouteOrientation, sides: number[], gaps: Gaps,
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
  g.rank.forEach((r, i) => { rankSize[r] = Math.max(rankSize[r], Math.ceil(mainSize[i])); });
  const rankCenter: number[] = []; const rankSpan: Placed['rankSpan'] = [];
  let at = 0;
  for (let r = 0; r < ranks; r++) {
    rankCenter.push(Math.round(at + rankSize[r] / 2)); rankSpan.push([at, at + rankSize[r]]);
    at += rankSize[r] + (gaps.rank[r] ?? RANK_GAP);
  }

  const cols = new Map<number, number>();
  col.forEach((c, i) => cols.set(c, Math.max(cols.get(c) ?? 0, Math.ceil(crossSize[i]))));
  const colCenter = new Map<number, number>([[0, 0]]);
  const maxC = Math.max(0, ...cols.keys()); const minC = Math.min(0, ...cols.keys());
  const gapOf = (c: number) => gaps.col.get(c) ?? COL_GAP;
  for (let c = 1; c <= maxC; c++) colCenter.set(c, Math.round(colCenter.get(c - 1)! + (cols.get(c - 1) ?? 0) / 2 + gapOf(c) + (cols.get(c) ?? 0) / 2));
  for (let c = -1; c >= minC; c--) colCenter.set(c, Math.round(colCenter.get(c + 1)! - (cols.get(c + 1) ?? 0) / 2 - gapOf(c) - (cols.get(c) ?? 0) / 2));
  const colSpan: Placed['colSpan'] = new Map();
  for (const [c, cc] of colCenter) colSpan.set(c, [cc - (cols.get(c) ?? 0) / 2, cc + (cols.get(c) ?? 0) / 2]);

  const boxes: FragBox[] = []; const notes: Placed['notes'] = [];
  g.nodes.forEach((x, i) => {
    const m = rankCenter[g.rank[i]]; const c = colCenter.get(col[i])!;
    const cx = vertical ? c : m; const cy = vertical ? m : c;
    const b = { x: cx - x.width / 2, y: cy - x.height / 2, w: x.width, h: x.height };
    boxes.push(b);
    notes.push(x.note ? { text: x.note, x: b.x + b.w + NOTE_GAP, y: Math.round(b.y + b.h / 2 - lh / 2), w: noteW[i], h: lh } : null);
  });
  const stub: Record<Side, number> = vertical ? { N: 0, S: 0, W: gaps.side, E: gaps.side } : { W: 0, E: 0, N: gaps.side, S: gaps.side };
  return { boxes, notes, rankSpan, colSpan, stub };
}

// ---------------------------------------------------------------------------------------------------------------
// Routing

interface Port { node: number; side: Side; px: number; py: number; ax: number; ay: number; key: string }

function makePort(i: number, b: FragBox, side: Side, off: number, extra = 0): Port {
  const len = APPROACH + extra;
  const cx = b.x + b.w / 2; const cy = b.y + b.h / 2;
  const px = side === 'E' ? b.x + b.w : side === 'W' ? b.x : cx + off;
  const py = side === 'S' ? b.y + b.h : side === 'N' ? b.y : cy + off;
  const d = SIDE_DIR[side];
  return { node: i, side, px, py, ax: px + DX[d] * len, ay: py + DY[d] * len, key: `${i}:${side}:${off}` };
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

/** A binary heap of (priority, state), ties in the order of insertion; its buffers kept between searches. */
class Heap {
  private f = new Float64Array(1024);
  private s = new Int32Array(1024);
  private seq = new Float64Array(1024);
  private len = 0;
  private n = 0;
  get size(): number { return this.len; }
  reset(): void { this.len = 0; this.n = 0; }
  push(f: number, s: number): void {
    if (this.len === this.f.length) {
      const grow = <T extends Float64Array | Int32Array>(a: T, b: T): T => { b.set(a); return b; };
      this.f = grow(this.f, new Float64Array(2 * this.len));
      this.s = grow(this.s, new Int32Array(2 * this.len));
      this.seq = grow(this.seq, new Float64Array(2 * this.len));
    }
    const F = this.f; const S = this.s; const Q = this.seq;
    const q = this.n++;
    let i = this.len++;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (f < F[p] || (f === F[p] && q < Q[p])) { F[i] = F[p]; S[i] = S[p]; Q[i] = Q[p]; i = p; } else break;
    }
    F[i] = f; S[i] = s; Q[i] = q;
  }
  pop(): number {
    const F = this.f; const S = this.s; const Q = this.seq;
    const top = S[0];
    const n = --this.len;
    if (n === 0) return top;
    const f = F[n]; const s = S[n]; const q = Q[n];
    let i = 0;
    for (;;) {
      const l = 2 * i + 1;
      if (l >= n) break;
      const r = l + 1;
      let m = l;
      if (r < n && (F[r] < F[l] || (F[r] === F[l] && Q[r] < Q[l]))) m = r;
      if (F[m] < f || (F[m] === f && Q[m] < q)) { F[i] = F[m]; S[i] = S[m]; Q[i] = Q[m]; i = m; } else break;
    }
    F[i] = f; S[i] = s; Q[i] = q;
    return top;
  }
}

/** The one heap of A*, which is never nested. */
const HEAP = new Heap();

interface Grid {
  X: number[]; Y: number[]; nx: number; ny: number;
  xi: Map<number, number>; yi: Map<number, number>;
  moveFree(i: number, j: number, d: Dir): boolean;
  portFree(p: Port): boolean;
}

function makeGrid(placed: Placed, ports: Port[], lanes: number, labels: readonly FragBox[] = []): Grid {
  const { boxes, notes } = placed;
  const obstacles: Array<{ b: FragBox; node: number; infl: number }> = [];
  boxes.forEach((b, i) => obstacles.push({ b, node: i, infl: CLEAR }));
  notes.forEach((nb, i) => { if (nb) obstacles.push({ b: nb, node: -1 - i, infl: LABEL_GAP }); });
  // P-2026-12-20-1058: the labels already placed, in the labelled routing; none in the usual one.
  labels.forEach((lb) => obstacles.push({ b: lb, node: -1 - notes.length, infl: LABEL_GAP }));

  // Grid lines: the borders of the obstacles at APPROACH, the ports and their stubs, lanes round the card, and the
  // middle of every wide gap.
  const xs = new Set<number>(); const ys = new Set<number>();
  let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
  for (const o of obstacles) {
    xs.add(o.b.x - APPROACH); xs.add(o.b.x + o.b.w + APPROACH); ys.add(o.b.y - APPROACH); ys.add(o.b.y + o.b.h + APPROACH);
    minX = Math.min(minX, o.b.x); maxX = Math.max(maxX, o.b.x + o.b.w); minY = Math.min(minY, o.b.y); maxY = Math.max(maxY, o.b.y + o.b.h);
  }
  for (const p of ports) { xs.add(p.px); ys.add(p.py); xs.add(p.ax); ys.add(p.ay); }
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

  // A point strictly inside an inflated obstacle; X and Y ascend, so each obstacle marks one range of each.
  const blockedPoint = new Int8Array(nx * ny);
  const firstAbove = (v: number[], t: number): number => { let lo = 0; let hi = v.length; while (lo < hi) { const m = (lo + hi) >> 1; if (v[m] > t) hi = m; else lo = m + 1; } return lo; };
  for (const o of obstacles) {
    const b = o.b; const f = o.infl;
    const xl = b.x - f + EPS; const xh = b.x + b.w + f - EPS; const yl = b.y - f + EPS; const yh = b.y + b.h + f - EPS;
    for (let i = firstAbove(X, xl); i < nx && X[i] < xh; i++) for (let j = firstAbove(Y, yl); j < ny && Y[j] < yh; j++) blockedPoint[i * ny + j] = 1;
  }
  // The obstacles a move along row j (column i) can hit: those whose inflated box holds Y[j] (X[i]) strictly, the first
  // test of `segHitsBox` for a horizontal (vertical) segment.
  const inRow: number[][] = Y.map(() => []); const inCol: number[][] = X.map(() => []);
  obstacles.forEach((o, k) => {
    const b = o.b; const f = o.infl;
    for (let j = firstAbove(Y, b.y - f + EPS); j < ny && Y[j] < b.y + b.h + f - EPS; j++) inRow[j].push(k);
    for (let i = firstAbove(X, b.x - f + EPS); i < nx && X[i] < b.x + b.w + f - EPS; i++) inCol[i].push(k);
  });
  // Move from (i,j) one step in dir d: 0 unknown, 1 free, 2 blocked.
  const moveCache = new Int8Array(nx * ny * 4);
  const moveFree = (i: number, j: number, d: Dir): boolean => {
    const k = (i * ny + j) * 4 + d;
    if (moveCache[k]) return moveCache[k] === 1;
    const i2 = i + DX[d]; const j2 = j + DY[d];
    let free = i2 >= 0 && i2 < nx && j2 >= 0 && j2 < ny && !blockedPoint[i2 * ny + j2];
    if (free) {
      const s = { x1: X[i], y1: Y[j], x2: X[i2], y2: Y[j2] };
      for (const k of d === 0 || d === 2 ? inRow[j] : inCol[i]) if (segHitsBox(s, obstacles[k].b, obstacles[k].infl)) { free = false; break; }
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
  return { X, Y, nx, ny, xi, yi, moveFree, portFree };
}

interface Routed { pts: FragPoint[]; sp: Port | null; gp: Port | null }
type Pick = (a: number, used: Map<string, number>) => { starts: Array<{ p: Port; cost: number }>; goals: Array<{ p: Port; cost: number }> };

/**
 * The steps of the axis first (spine to spine, one rank on, the first arc of a pair), then the arcs back, then the other
 * forward arcs, by rank.
 */
function routeOrder(g: Graph): number[] {
  const firstOfPair = new Map<string, number>();
  g.arcs.forEach((_, a) => { const k = `${g.from[a]}>${g.to[a]}`; if (!firstOfPair.has(k)) firstOfPair.set(k, a); });
  const step = (a: number) => g.spine[g.from[a]] && g.spine[g.to[a]] && g.rank[g.to[a]] === g.rank[g.from[a]] + 1
    && firstOfPair.get(`${g.from[a]}>${g.to[a]}`) === a;
  const kindOf = (a: number) => (g.back[a] ? 1 : step(a) ? 0 : 2);
  return g.arcs.map((_, i) => i).sort((a, b) => {
    const ka = kindOf(a); const kb = kindOf(b);
    if (ka !== kb) return ka - kb;
    const ra = Math.min(g.rank[g.from[a]], g.rank[g.to[a]]); const rb = Math.min(g.rank[g.from[b]], g.rank[g.to[b]]);
    return ra - rb || a - b;
  });
}

function routePass(g: Graph, placed: Placed, grid: Grid, pick: Pick, work: Work): Routed[] {
  const routed: Seg[] = [];
  const box: number[] = []; // per routed segment: min x, max x, min y, max y
  const usedPorts = new Map<string, number>();
  const result: Routed[] = g.arcs.map(() => ({ pts: [], sp: null, gp: null }));
  const merge = g.nodes.map((x) => mergesInto(x.kind));

  for (const a of routeOrder(g)) {
    const { starts, goals } = pick(a, usedPorts);
    let r = astarOn(grid, a, starts.filter((s) => grid.portFree(s.p)), goals.filter((s) => grid.portFree(s.p)), stepCost, work, usedPorts);
    if (!r) {
      // No way on the grid (not met on the inputs measured): an elbow, which the quality reports.
      const b1 = placed.boxes[g.from[a]]; const b2 = placed.boxes[g.to[a]];
      const p1 = { x: b1.x + b1.w / 2, y: b1.y + b1.h }; const p2 = { x: b2.x + b2.w / 2, y: b2.y };
      r = { pts: [p1, { x: p1.x, y: (p1.y + p2.y) / 2 }, { x: p2.x, y: (p1.y + p2.y) / 2 }, p2], sp: null, gp: null };
    }
    r.pts = simplify(r.pts);
    result[a] = r;
    for (const sg of segmentsOf(r.pts, a)) {
      routed.push(sg);
      box.push(Math.min(sg.x1, sg.x2), Math.max(sg.x1, sg.x2), Math.min(sg.y1, sg.y2), Math.max(sg.y1, sg.y2));
    }
  }
  return result;

  function stepCost(arc: number, s: Line): number {
    let c = 0;
    const sx1 = Math.min(s.x1, s.x2) - NEAR_DIST - EPS; const sx2 = Math.max(s.x1, s.x2) + NEAR_DIST + EPS;
    const sy1 = Math.min(s.y1, s.y2) - NEAR_DIST - EPS; const sy2 = Math.max(s.y1, s.y2) + NEAR_DIST + EPS;
    for (let k = 0; k < routed.length; k++) {
      // Farther than NEAR_DIST in either direction: neither a crossing nor a share.
      if (box[4 * k] > sx2 || box[4 * k + 1] < sx1 || box[4 * k + 2] > sy2 || box[4 * k + 3] < sy1) continue;
      const r = routed[k];
      // A crossing on a grid point is a move that ends inside a perpendicular segment: counted there.
      if (crosses(s, r) || endsInside(s, r)) c += CROSS;
      else if (r.arc !== arc && g.to[r.arc] === g.to[arc] && merge[g.to[arc]]) continue; // arcs into a final merge
      else if (parallelShare(s, r, 0) > EPS) c += OVERLAP;
      else if (r.arc !== arc && parallelShare(s, r, NEAR_DIST) > EPS) c += NEAR;
    }
    return c;
  }
}

/**
 * The state arrays of A*, kept between searches and grown when a grid needs more: a state, or the cost of a move, holds
 * a value only when its stamp is the number of the current search, so no search fills them (the order of the expansions
 * is the one of fresh arrays). A* is never nested.
 */
const AS = {
  search: 0, size: 0,
  stamp: new Uint32Array(0), closed: new Uint32Array(0), moveStamp: new Uint32Array(0),
  gBest: new Float64Array(0), prev: new Int32Array(0), startOf: new Int32Array(0), moveCost: new Float64Array(0),
  hStamp: new Uint32Array(0), hVal: new Float64Array(0),
};

function asReserve(N: number): void {
  if (N > AS.size) {
    AS.size = Math.max(N, 2 * AS.size);
    AS.stamp = new Uint32Array(AS.size); AS.closed = new Uint32Array(AS.size); AS.moveStamp = new Uint32Array(AS.size);
    AS.gBest = new Float64Array(AS.size); AS.prev = new Int32Array(AS.size); AS.startOf = new Int32Array(AS.size);
    AS.moveCost = new Float64Array(AS.size); AS.hStamp = new Uint32Array(AS.size); AS.hVal = new Float64Array(AS.size);
    AS.search = 0;
  }
  if (AS.search === 0xffffffff) { AS.stamp.fill(0); AS.closed.fill(0); AS.moveStamp.fill(0); AS.hStamp.fill(0); AS.search = 0; }
  AS.search++;
}

/** A* on `grid` from one of `starts` to one of `goals`; `stepCost` prices a move against the routes already drawn. */
function astarOn(grid: Grid, arc: number, starts: Array<{ p: Port; cost: number }>, goals: Array<{ p: Port; cost: number }>,
  stepCost: (arc: number, s: Line, stub: boolean) => number, work: Work, usedPorts: Map<string, number>): Routed | null {
  const { X, Y, nx, ny, xi, yi } = grid;
  if (!starts.length || !goals.length) return null;
  asReserve(nx * ny * 4);
  const { stamp, closed, moveStamp, gBest, prev, startOf, moveCost, hStamp, hVal } = AS; const run = AS.search;
  /** The best cost known of a state; Infinity when the search has not met it. */
  const gOf = (id: number): number => (stamp[id] === run ? gBest[id] : Infinity);
  const meet = (id: number): void => { if (stamp[id] !== run) { stamp[id] = run; prev[id] = -1; startOf[id] = -1; } };
  // The grid point of each goal, and the goals' coordinates for the estimate.
  const nG = goals.length;
  const goalPt = new Int32Array(nG); const gx = new Float64Array(nG); const gy = new Float64Array(nG);
  goals.forEach((gl, k) => { goalPt[k] = xi.get(gl.p.ax)! * ny + yi.get(gl.p.ay)!; gx[k] = gl.p.ax; gy[k] = gl.p.ay; });
  const h = (i: number, j: number): number => {
    const pt = i * ny + j;
    if (hStamp[pt] === run) return hVal[pt];
    let m = Infinity;
    const x = X[i]; const y = Y[j];
    for (let k = 0; k < nG; k++) m = Math.min(m, Math.abs(x - gx[k]) + Math.abs(y - gy[k]));
    hStamp[pt] = run; hVal[pt] = m;
    return m;
  };
  const heap = HEAP;
  heap.reset();
  // A goal k is a pseudo-state numbered -(k + 2), reached from state termFrom[k].
  const termCost = new Float64Array(goals.length).fill(Infinity);
  const termFrom = new Int32Array(goals.length).fill(-1);
  // The cost of a move depends on the point and the direction only, not on the way in: computed once per search.
  starts.forEach((st, k) => {
    const i = xi.get(st.p.ax)!; const j = yi.get(st.p.ay)!;
    const id = (i * ny + j) * 4 + SIDE_DIR[st.p.side];
    if (st.cost < gOf(id)) { meet(id); gBest[id] = st.cost; startOf[id] = k; heap.push(st.cost + h(i, j), id); }
  });
  while (heap.size) {
    const id = heap.pop();
    if (id < 0) return build(termFrom[-id - 2], goals[-id - 2].p);
    if (closed[id] === run) continue;
    closed[id] = run;
    work.left--;
    const d = (id % 4) as Dir; const pt = (id - d) / 4; const i = Math.floor(pt / ny); const j = pt % ny;
    const gc = gBest[id];
    for (let k = 0; k < nG; k++) {
      if (goalPt[k] !== pt) continue;
      {
        const p = goals[k].p;
        if (starts[startOf[id]].p.key === p.key) continue; // a loop on a node leaves and enters by different ports
        const inward = (SIDE_DIR[p.side] + 2) % 4;
        const turn = d === inward ? 0 : d === SIDE_DIR[p.side] ? 2 * BEND : BEND;
        const c = gc + goals[k].cost + turn + stepCost(arc, { x1: p.ax, y1: p.ay, x2: p.px, y2: p.py }, true);
        if (c < termCost[k]) { termCost[k] = c; termFrom[k] = id; heap.push(c, -k - 2); }
      }
    }
    for (let q = 0; q < 4; q++) {
      const nd = q as Dir;
      if (nd === (d + 2) % 4) continue;
      if (!grid.moveFree(i, j, nd)) continue;
      const i2 = i + DX[nd]; const j2 = j + DY[nd];
      const mk = pt * 4 + nd;
      if (moveStamp[mk] !== run) {
        moveStamp[mk] = run;
        moveCost[mk] = Math.abs(X[i2] - X[i]) + Math.abs(Y[j2] - Y[j]) + stepCost(arc, { x1: X[i], y1: Y[j], x2: X[i2], y2: Y[j2] }, false);
      }
      const c = gc + moveCost[mk] + (nd === d ? 0 : BEND);
      const id2 = (i2 * ny + j2) * 4 + nd;
      if (c < gOf(id2) - EPS) {
        meet(id2); gBest[id2] = c; prev[id2] = id; startOf[id2] = startOf[id];
        heap.push(c + h(i2, j2), id2);
      }
    }
  }
  return null;

  function build(last: number, gp: Port): Routed {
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
    return { pts, sp, gp };
  }
}

/**
 * The ports of the second pass: on each side the first pass chose, an arc alone at the middle, several at even shares
 * ordered by the position of their other node (toward the lower coordinate first; within a group by `policy`), all in
 * the middle of a round node.
 */
function sharePorts(g: Graph, placed: Placed, first: Routed[], policy: 0 | 1): Array<{ sp: Port; gp: Port } | null> {
  const { boxes } = placed;
  const centre = (i: number, side: Side) => (side === 'N' || side === 'S' ? boxes[i].x + boxes[i].w / 2 : boxes[i].y + boxes[i].h / 2);
  // depth: how far from the side the first pass's route turns; of two ends toward the same other node, the one that
  // turns farther out takes the place farther from that node, so nested routes do not cross.
  interface End { arc: number; node: number; side: Side; out: boolean; other: number; depth: number }
  const far = (p: FragPoint, q: FragPoint) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
  const groups = new Map<string, End[]>();
  const add = (e: End) => { const k = `${e.node}:${e.side}`; const l = groups.get(k); if (l) l.push(e); else groups.set(k, [e]); };
  first.forEach((r, a) => {
    if (!r.sp || !r.gp) return;
    const n = r.pts.length;
    add({ arc: a, node: g.from[a], side: r.sp.side, out: true, other: centre(g.to[a], r.sp.side), depth: n > 1 ? far(r.pts[0], r.pts[1]) : 0 });
    add({ arc: a, node: g.to[a], side: r.gp.side, out: false, other: centre(g.from[a], r.gp.side), depth: n > 1 ? far(r.pts[n - 1], r.pts[n - 2]) : 0 });
  });
  const res: Array<{ sp: Port | null; gp: Port | null }> = g.arcs.map(() => ({ sp: null, gp: null }));
  for (const ends of [...groups.values()]) {
    const { node, side } = ends[0];
    const b = boxes[node];
    const len = side === 'N' || side === 'S' ? b.w : b.h;
    const mid = centre(node, side);
    const grp = (e: End) => (e.other < mid - 0.5 ? 0 : e.other > mid + 0.5 ? 2 : 1);
    const nest = (p: End, q: End) => (grp(p) === 0 ? p.depth - q.depth : grp(p) === 2 ? q.depth - p.depth : 0);
    ends.sort((p, q) => grp(p) - grp(q) || (policy ? q.other - p.other : p.other - q.other) || nest(p, q) || p.arc - q.arc || Number(q.out) - Number(p.out));
    const offs = isRound(g.nodes[node].kind) ? ends.map(() => 0) : shareOffsets(len, ends.length);
    ends.forEach((e, k) => {
      const p = makePort(node, b, side, offs[k], placed.stub[side]);
      if (e.out) res[e.arc].sp = p; else res[e.arc].gp = p;
    });
  }
  return res.map((r) => (r.sp && r.gp ? { sp: r.sp, gp: r.gp } : null));
}

/** Crossings and overlaps, then bends; `arcs` collects the arcs met in a crossing or an overlap. */
function conflicts(g: Graph, routes: Routed[], arcs?: Set<number>): number[] {
  const segs = routes.flatMap((r, i) => segmentsOf(r.pts, i));
  let bad = 0;
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const a = segs[i]; const b = segs[j];
    if (crosses(a, b) || (a.arc !== b.arc && !(g.to[a.arc] === g.to[b.arc] && mergesInto(g.nodes[g.to[a.arc]].kind)) && parallelShare(a, b, 0) > EPS)) {
      bad++;
      arcs?.add(a.arc); arcs?.add(b.arc);
    }
  }
  const bends = routes.reduce((s, r) => s + Math.max(0, r.pts.length - 2), 0);
  return [bad, bends];
}

function route(g: Graph, orient: FragRouteOrientation, placed: Placed, work: Work): FragPoint[][] {
  const { boxes } = placed;
  const lanes = 2 + g.back.filter((b) => b).length;
  const mids = boxes.map((b, i) => SIDES.map((s) => makePort(i, b, s, 0, placed.stub[s])));
  const grid1 = makeGrid(placed, mids.flat(), lanes);
  const cost = (p: Port, role: 'out' | 'in' | 'back', finalT: boolean, used: Map<string, number>, reuse: boolean) =>
    sideCosts(orient, role, finalT)[p.side] + (reuse ? (used.get(p.key) ?? 0) * PORT_REUSE : 0) + APPROACH;
  const first = routePass(g, placed, grid1, (a, used) => {
    const s = g.from[a]; const t = g.to[a]; const back = g.back[a];
    const finalT = g.nodes[t].kind === 'final';
    return {
      starts: mids[s].map((p) => ({ p, cost: cost(p, back ? 'back' : 'out', false, used, true) })),
      goals: mids[t].map((p) => ({ p, cost: cost(p, back ? 'back' : 'in', finalT, used, !mergesInto(g.nodes[t].kind)) })),
    };
  }, work);

  let best = first; let bestScore = conflicts(g, first);
  const tried = new Set<string>();
  const spread = (base: Routed[]) => {
    for (const policy of [0, 1] as const) {
      if (work.left <= 0) return; // out of budget: the best routes so far stand
      const fixed = sharePorts(g, placed, base, policy);
      const sig = fixed.map((f) => (f ? `${f.sp.key}>${f.gp.key}` : '-')).join('|');
      if (tried.has(sig)) continue;
      tried.add(sig);
      const grid2 = makeGrid(placed, fixed.flatMap((f) => (f ? [f.sp, f.gp] : [])), lanes);
      const second = routePass(g, placed, grid2, (a) => {
        const f = fixed[a];
        return f ? { starts: [{ p: f.sp, cost: APPROACH }], goals: [{ p: f.gp, cost: APPROACH }] } : { starts: [], goals: [] };
      }, work);
      // An arc the second pass cannot route keeps the first pass's way.
      second.forEach((r, a) => { if (!r.sp) second[a] = first[a]; });
      const sc = conflicts(g, second);
      if (sc[0] < bestScore[0] || (sc[0] === bestScore[0] && (best === first || sc[1] < bestScore[1]))) { best = second; bestScore = sc; }
    }
  };
  spread(first);

  // Still a crossing or an overlap, or an arc with more than two bends, on a small fragment: such an arc tries every
  // other pair of sides its role allows (cost under 200) for its two ends; the variant with fewest conflicts, then
  // bends, is kept.
  const bad = new Set<number>();
  if (g.arcs.length <= SWAP_ARCS) {
    conflicts(g, best, bad);
    best.forEach((r, a) => { if (r.pts.length - 2 > 2) bad.add(a); });
  }
  if (bad.size) {
    for (const a of [...bad].sort((p, q) => p - q)) {
      const r = first[a];
      if (!r.sp || !r.gp) continue;
      const s0 = g.from[a]; const t0 = g.to[a];
      const sc = sideCosts(orient, g.back[a] ? 'back' : 'out', false);
      const gc = sideCosts(orient, g.back[a] ? 'back' : 'in', g.nodes[t0].kind === 'final');
      // Cheapest pairs first; the arc stops searching once nothing conflicts and it bends twice at most.
      const pairs = SIDES.flatMap((ss) => SIDES.map((gs) => [ss, gs] as const))
        .filter(([ss, gs]) => !(ss === r.sp!.side && gs === r.gp!.side) && sc[ss] < 200 && gc[gs] < 200)
        .sort((p, q) => sc[p[0]] + gc[p[1]] - sc[q[0]] - gc[q[1]]);
      for (const [ss, gs] of pairs) {
        if ((bestScore[0] === 0 && best[a].pts.length - 2 <= 2) || work.left <= 0) break;
        const sp = makePort(s0, boxes[s0], ss, 0, placed.stub[ss]); const gp = makePort(t0, boxes[t0], gs, 0, placed.stub[gs]);
        spread(first.map((x, k) => (k === a ? { pts: [], sp, gp } : x)));
      }
    }
  }
  return best.map((r) => r.pts);
}

// ---------------------------------------------------------------------------------------------------------------
// Label placement

interface LabelOut { labels: Array<FragLabelLine[] | null>; failed: number; colNeed: Map<number, number> }

function placeLabels(g: Graph, orient: FragRouteOrientation, placed: Placed, routes: FragPoint[][], texts: Array<LabelText | null>,
  measure: (t: string) => number, lh: number, gaps: Gaps): LabelOut {
  const segs = routes.flatMap((p, i) => segmentsOf(p, i));
  const fixed: FragBox[] = [...placed.boxes];
  placed.notes.forEach((x) => { if (x) fixed.push(x); });
  const taken: FragBox[] = [];
  const labels: Array<FragLabelLine[] | null> = g.arcs.map(() => null);
  const colNeed = new Map<number, number>();
  const vertical = orient === 'vertical';
  let failed = 0;
  // The gaps between column bands, keyed by the outer column.
  const colGaps: Array<{ c: number; lo: number; hi: number }> = [];
  for (const [c, [lo, hi]] of placed.colSpan) {
    if (c === 0) continue;
    const inner = placed.colSpan.get(c - Math.sign(c))!;
    colGaps.push(c > 0 ? { c, lo: inner[1], hi: lo } : { c, lo: hi, hi: inner[0] });
  }
  colGaps.sort((a, b) => a.c - b.c);
  // The gaps between rank bands, along the flow.
  const rankGaps: Array<[number, number]> = [];
  for (let r = 0; r + 1 < placed.rankSpan.length; r++) rankGaps.push([placed.rankSpan[r][1], placed.rankSpan[r + 1][0]]);

  g.arcs.forEach((_, a) => {
    const t = texts[a];
    if (!t) return;
    const gw = Math.max(0, ...t.guard.map((l) => Math.ceil(measure(l))));
    const ew = Math.max(0, ...t.effects.map((l) => Math.ceil(measure(l))));
    const W = Math.max(gw, ew); const gh = t.guard.length * lh; const eh = t.effects.length * lh; const H = gh + eh;
    const mine = segmentsOf(routes[a], a);
    const lines = (gx: number, gy: number, ex: number, ey: number): FragLabelLine[] => [
      ...t.guard.map((text, k) => ({ text, role: 'guard' as const, x: gx, y: gy + k * lh, w: Math.ceil(measure(text)), h: lh })),
      ...t.effects.map((text, k) => ({ text, role: 'effect' as const, x: ex, y: ey + k * lh, w: Math.ceil(measure(text)), h: lh })),
    ];
    // On a horizontal segment: guard centred over it, effects centred under it.
    const onH = (s: Seg, mid: number) => lines(Math.round(mid - gw / 2), s.y1 - LABEL_CLEAR - gh, Math.round(mid - ew / 2), s.y1 + LABEL_CLEAR);
    // Beside a vertical segment, guard then effects, on the right or the left.
    const onV = (s: Seg, y0: number, right: boolean) => {
      const x0 = right ? s.x1 + LABEL_CLEAR : s.x1 - LABEL_CLEAR - W;
      return lines(x0, Math.round(y0), x0, Math.round(y0) + gh);
    };
    const cands: FragLabelLine[][] = [];
    const hs = mine.filter((s) => horiz(s)); const vs = mine.filter((s) => !horiz(s));
    for (const s of hs) if (segLen(s) >= W + 2 * LABEL_CLEAR) cands.push(onH(s, (s.x1 + s.x2) / 2));
    for (const right of [true, false]) for (const s of vs) {
      const ya = Math.min(s.y1, s.y2); const yb = Math.max(s.y1, s.y2);
      const ys = [(ya + yb) / 2 - H / 2];
      if (vertical) for (const [lo, hi] of rankGaps) if (hi > ya && lo < yb) ys.push((Math.max(lo, ya) + Math.min(hi, yb)) / 2 - H / 2);
      ys.push(ya + LABEL_CLEAR, yb - LABEL_CLEAR - H);
      for (const y0 of ys) cands.push(onV(s, y0, right));
    }
    for (const s of hs) if (segLen(s) < W + 2 * LABEL_CLEAR) cands.push(onH(s, (s.x1 + s.x2) / 2));
    for (const s of hs) {
      const xa = Math.min(s.x1, s.x2); const xb = Math.max(s.x1, s.x2);
      for (const x0 of [xa + LABEL_CLEAR, xb - LABEL_CLEAR - W]) cands.push(lines(Math.round(x0), s.y1 - LABEL_CLEAR - gh, Math.round(x0), s.y1 + LABEL_CLEAR));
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

    // The first segment across the flow that spans a gap between columns: its label wants room centred on it.
    const across = vertical ? hs : vs;
    const want = vertical ? W + 2 * LABEL_CLEAR : H + 2 * LABEL_CLEAR;
    for (const s of across) {
      const lo = vertical ? Math.min(s.x1, s.x2) : Math.min(s.y1, s.y2);
      const hi = vertical ? Math.max(s.x1, s.x2) : Math.max(s.y1, s.y2);
      const gap = colGaps.find((cg) => lo <= cg.lo + EPS && hi >= cg.hi - EPS);
      if (!gap) continue;
      const deficit = Math.ceil(want - (hi - lo));
      if (deficit > 0) colNeed.set(gap.c, Math.max(colNeed.get(gap.c) ?? 0, (gaps.col.get(gap.c) ?? COL_GAP) + deficit));
      break;
    }
  });
  return { labels, failed, colNeed };
}

// ---------------------------------------------------------------------------------------------------------------
// Labelled routing (P-2026-12-20-1058)
//
// Run only when the usual layout breaks a condition: a label over a label, a node or a line, or two arcs sharing a
// stretch (arcs into one final may share their last segments only). The arcs are routed one by one in `routeOrder`; a
// label is placed right after its arc, at the first free place beside it, and from then on it is an obstacle of every
// route that follows, so no later line runs over it and no later label lands on it. A label with no free place beside
// its route takes a slot: a straight carrier with the label beside it, in the free space cheapest to reach, and the arc
// is routed source -> carrier -> target; so parallel arcs move apart, or one goes round. Merges count as overlaps but on
// the last stub. A second pass shares the ports as the usual routing does and keeps each slot.

interface Dims { t: LabelText; W: number; gw: number; ew: number; gh: number; eh: number; H: number }
/** A carrier from `from` to `to` (the way the arc runs it) and the label beside it. */
interface Slot { from: FragPoint; to: FragPoint; lines: FragLabelLine[] }
interface Got { r: Routed; lines: FragLabelLine[] | null; slot: Slot | null }
interface Pass { routed: Routed[]; labels: Array<FragLabelLine[] | null>; slots: Array<Slot | null>; failed: number }
/** What is drawn so far: segments, their boxes (min x, max x, min y, max y), the last segment of each arc. */
interface Drawn { segs: Seg[]; box: number[]; last: Array<Seg | null> }

/** Carriers routed per label with no free place, cheapest first. */
const SLOT_TRIES = 6;
/** Steps of the search for a slot: across the carrier, along it. */
const SLOT_ACROSS = 8;
const SLOT_ALONG = 16;
/** Layouts of one assignment in the labelled routing: the gaps sized for the labels, then two refits, more while broken. */
const FIT_LABELLED = 3;

function dimsOf(t: LabelText | null, measure: (t: string) => number, lh: number): Dims | null {
  if (!t) return null;
  const gw = Math.max(0, ...t.guard.map((l) => Math.ceil(measure(l))));
  const ew = Math.max(0, ...t.effects.map((l) => Math.ceil(measure(l))));
  return { t, W: Math.max(gw, ew), gw, ew, gh: t.guard.length * lh, eh: t.effects.length * lh, H: (t.guard.length + t.effects.length) * lh };
}

function linesAt(d: Dims, measure: (t: string) => number, lh: number, gx: number, gy: number, ex: number, ey: number): FragLabelLine[] {
  return [
    ...d.t.guard.map((text, k) => ({ text, role: 'guard' as const, x: gx, y: gy + k * lh, w: Math.ceil(measure(text)), h: lh })),
    ...d.t.effects.map((text, k) => ({ text, role: 'effect' as const, x: ex, y: ey + k * lh, w: Math.ceil(measure(text)), h: lh })),
  ];
}

/** The label on a horizontal line at `y`, centred on `mid`: guard over and effects under, or all of it over or under. */
function onHorizontal(d: Dims, measure: (t: string) => number, lh: number, y: number, mid: number, how: 'split' | 'over' | 'under'): FragLabelLine[] {
  if (how === 'split') return linesAt(d, measure, lh, Math.round(mid - d.gw / 2), y - LABEL_CLEAR - d.gh, Math.round(mid - d.ew / 2), y + LABEL_CLEAR);
  const x0 = Math.round(mid - d.W / 2);
  const y0 = how === 'over' ? y - LABEL_CLEAR - d.H : y + LABEL_CLEAR;
  return linesAt(d, measure, lh, x0, y0, x0, y0 + d.gh);
}

/** The label beside a vertical line at `x`, its top at `y0`, on the right or the left. */
function onVertical(d: Dims, measure: (t: string) => number, lh: number, x: number, y0: number, right: boolean): FragLabelLine[] {
  const x0 = right ? x + LABEL_CLEAR : x - LABEL_CLEAR - d.W;
  return linesAt(d, measure, lh, x0, Math.round(y0), x0, Math.round(y0) + d.gh);
}

/** The places beside a route: the usual ones first (the look), then slid along each segment, then all on one side. */
function routeCands(d: Dims, pts: readonly FragPoint[], measure: (t: string) => number, lh: number): FragLabelLine[][] {
  const mine = segmentsOf(pts, 0);
  const hs = mine.filter((s) => horiz(s)); const vs = mine.filter((s) => !horiz(s));
  const out: FragLabelLine[][] = [];
  const slide = (lo: number, hi: number): number[] => {
    const v = [(lo + hi) / 2];
    for (let x = lo; x <= hi + EPS; x += SLOT_ACROSS) v.push(x);
    return v;
  };
  for (const s of hs) if (segLen(s) >= d.W + 2 * LABEL_CLEAR) out.push(onHorizontal(d, measure, lh, s.y1, (s.x1 + s.x2) / 2, 'split'));
  for (const right of [true, false]) for (const s of vs) {
    const ya = Math.min(s.y1, s.y2); const yb = Math.max(s.y1, s.y2);
    const ys = [(ya + yb) / 2 - d.H / 2];
    for (let y = ya + LABEL_CLEAR; y <= yb - LABEL_CLEAR - d.H + EPS; y += SLOT_ACROSS) ys.push(y);
    for (const y0 of ys) out.push(onVertical(d, measure, lh, s.x1, y0, right));
  }
  for (const s of hs) {
    if (segLen(s) < d.W + 2 * LABEL_CLEAR) continue;
    const xa = Math.min(s.x1, s.x2); const xb = Math.max(s.x1, s.x2);
    for (const mid of slide(xa + LABEL_CLEAR + d.W / 2, xb - LABEL_CLEAR - d.W / 2)) {
      out.push(onHorizontal(d, measure, lh, s.y1, mid, 'over'), onHorizontal(d, measure, lh, s.y1, mid, 'under'));
    }
  }
  return out;
}

function drawnAdd(dr: Drawn, pts: readonly FragPoint[], a: number): void {
  const ss = segmentsOf(pts, a);
  for (const s of ss) { dr.segs.push(s); dr.box.push(Math.min(s.x1, s.x2), Math.max(s.x1, s.x2), Math.min(s.y1, s.y2), Math.max(s.y1, s.y2)); }
  dr.last[a] = ss.length ? ss[ss.length - 1] : null;
}

/**
 * The price of a move in the labelled routing: as the usual one, but arcs into one final or connector share no stretch
 * other than the stub into it; `own` holds the parts of the arc already fixed (its carrier, its first leg).
 */
function strictCost(g: Graph, dr: Drawn, own: readonly Seg[]): (arc: number, s: Line, stub: boolean) => number {
  return (arc, s, stub) => {
    let c = 0;
    const sx1 = Math.min(s.x1, s.x2) - NEAR_DIST - EPS; const sx2 = Math.max(s.x1, s.x2) + NEAR_DIST + EPS;
    const sy1 = Math.min(s.y1, s.y2) - NEAR_DIST - EPS; const sy2 = Math.max(s.y1, s.y2) + NEAR_DIST + EPS;
    for (let k = 0; k < dr.segs.length; k++) {
      if (dr.box[4 * k] > sx2 || dr.box[4 * k + 1] < sx1 || dr.box[4 * k + 2] > sy2 || dr.box[4 * k + 3] < sy1) continue;
      const r = dr.segs[k];
      if (crosses(s, r) || endsInside(s, r)) c += CROSS;
      else if (stub && r.arc !== arc && g.to[r.arc] === g.to[arc] && mergesInto(g.nodes[g.to[arc]].kind) && dr.last[r.arc] === r) continue;
      else if (parallelShare(s, r, 0) > EPS) c += OVERLAP;
      else if (r.arc !== arc && parallelShare(s, r, NEAR_DIST) > EPS) c += NEAR;
    }
    // The arc beside its own carrier or first leg reads as two arcs on one line: an overlap, not a near run.
    for (const r of own) {
      if (crosses(s, r) || endsInside(s, r)) c += CROSS;
      else if (parallelShare(s, r, NEAR_DIST) > EPS) c += OVERLAP;
    }
    return c;
  };
}

function labelledPass(g: Graph, placed: Placed, dims: Array<Dims | null>, o: Resolved, pick: Pick,
  carry: Array<Slot | null> | null, order: readonly number[] = routeOrder(g)): Pass {
  const { measure, lh, work } = o;
  const lanes = 2 + g.back.filter((b) => b).length;
  const fixed: FragBox[] = [...placed.boxes];
  placed.notes.forEach((x) => { if (x) fixed.push(x); });
  const taken: FragBox[] = [];
  const dr: Drawn = { segs: [], box: [], last: g.arcs.map(() => null) };
  const used = new Map<string, number>();
  const mids = placed.boxes.flatMap((b, i) => SIDES.map((s) => makePort(i, b, s, 0, placed.stub[s])));
  const out: Pass = { routed: g.arcs.map(() => ({ pts: [], sp: null, gp: null })), labels: g.arcs.map(() => null), slots: g.arcs.map(() => null), failed: 0 };

  const hits = (ls: readonly FragBox[], own: readonly Seg[]): number => {
    let n = 0;
    for (const l of ls) {
      for (const b of fixed) if (boxesHit(l, b, LABEL_GAP - 1)) n++;
      for (const b of taken) if (boxesHit(l, b, LABEL_GAP - 1)) n++;
      for (const s of dr.segs) if (segHitsBox(s, l, LABEL_GAP - 1)) n++;
      for (const s of own) if (segHitsBox(s, l, LABEL_GAP - 1)) n++;
    }
    return n;
  };

  for (const a of order) {
    const d = dims[a];
    const { starts, goals } = pick(a, used);
    const ports = [...mids, ...starts.map((x) => x.p), ...goals.map((x) => x.p)];
    let got: Got | null = null;
    let plain: Routed | null = null;
    if (d && carry && carry[a]) got = viaSlot(a, carry[a]!, starts, goals, ports);
    if (!got) {
      const grid = makeGrid(placed, ports, lanes, taken);
      const r = astarOn(grid, a, starts.filter((s) => grid.portFree(s.p)), goals.filter((s) => grid.portFree(s.p)), strictCost(g, dr, []), work, new Map());
      if (r) {
        r.pts = simplify(r.pts);
        plain = r;
        const own = segmentsOf(r.pts, a);
        const lines = d ? routeCands(d, r.pts, measure, lh).find((c) => hits(c, own) === 0) ?? null : null;
        if (!d || lines) got = { r, lines, slot: null };
      }
      if (!got && d && work.left > 0) got = slotSearch(a, d, starts, goals, ports);
    }
    if (!got) {
      // No free place: the route and its least bad label, reported by the quality.
      let r = plain;
      if (!r) {
        const b1 = placed.boxes[g.from[a]]; const b2 = placed.boxes[g.to[a]];
        const p1 = { x: b1.x + b1.w / 2, y: b1.y + b1.h }; const p2 = { x: b2.x + b2.w / 2, y: b2.y };
        r = { pts: simplify([p1, { x: p1.x, y: (p1.y + p2.y) / 2 }, { x: p2.x, y: (p1.y + p2.y) / 2 }, p2]), sp: null, gp: null };
      }
      let lines: FragLabelLine[] | null = null;
      if (d) {
        const own = segmentsOf(r.pts, a);
        let least = Infinity;
        for (const c of routeCands(d, r.pts, measure, lh)) { const h = hits(c, own); if (h < least) { least = h; lines = c; } }
        if (!lines) lines = onHorizontal(d, measure, lh, r.pts[0].y, r.pts[0].x, 'over');
        out.failed++;
      }
      got = { r, lines, slot: null };
    }
    out.routed[a] = got.r;
    out.labels[a] = got.lines;
    out.slots[a] = got.slot;
    if (got.r.sp) used.set(got.r.sp.key, (used.get(got.r.sp.key) ?? 0) + 1);
    if (got.r.gp) used.set(got.r.gp.key, (used.get(got.r.gp.key) ?? 0) + 1);
    drawnAdd(dr, got.r.pts, a);
    if (got.lines) taken.push(...got.lines);
  }
  return out;

  /** The arc routed through `slot`: source -> carrier, carrier -> target; null when either leg or the label fails. */
  function viaSlot(a: number, slot: Slot, starts: Array<{ p: Port; cost: number }>, goals: Array<{ p: Port; cost: number }>, ports: Port[]): Got | null {
    const dx = Math.sign(slot.to.x - slot.from.x); const dy = Math.sign(slot.to.y - slot.from.y);
    const dir = (dx > 0 ? 0 : dy > 0 ? 1 : dx < 0 ? 2 : 3) as Dir;
    const pin: Port = { node: -1, side: SIDES[(dir + 2) % 4], px: slot.from.x, py: slot.from.y, ax: slot.from.x, ay: slot.from.y, key: 'slot:in' };
    const pout: Port = { node: -1, side: SIDES[dir], px: slot.to.x, py: slot.to.y, ax: slot.to.x, ay: slot.to.y, key: 'slot:out' };
    const own: Seg[] = [{ x1: slot.from.x, y1: slot.from.y, x2: slot.to.x, y2: slot.to.y, arc: a }];
    if (hits(slot.lines, own) > 0) return null;
    const grid = makeGrid(placed, [...ports, pin, pout], lanes, [...taken, ...slot.lines]);
    if (!grid.portFree(pin) || !grid.portFree(pout)) return null;
    const leg1 = astarOn(grid, a, starts.filter((s) => grid.portFree(s.p)), [{ p: pin, cost: 0 }], strictCost(g, dr, own), work, new Map());
    if (!leg1) return null;
    own.push(...segmentsOf(simplify(leg1.pts), a));
    const leg2 = astarOn(grid, a, [{ p: pout, cost: 0 }], goals.filter((s) => grid.portFree(s.p)), strictCost(g, dr, own), work, new Map());
    if (!leg2) return null;
    const pts = simplify([...leg1.pts, ...leg2.pts]);
    const mine = segmentsOf(pts, a);
    if (hits(slot.lines, mine) > 0) return null;
    // A route that runs back over itself, or a hairpin beside itself, reads as two lines: the next slot.
    for (let i = 0; i < mine.length; i++) for (let j = i + 2; j < mine.length; j++) if (parallelShare(mine[i], mine[j], NEAR_DIST) > EPS) return null;
    return { r: { pts, sp: leg1.sp, gp: leg2.gp }, lines: slot.lines, slot };
  }

  /**
   * A slot for the label of `a`: carriers along both axes, the label over, under or split on a horizontal one, beside a
   * vertical one, in the free space round everything drawn; the cheapest to reach first, a card wider than `maxWidth`
   * last, the usual look before the label all on one side.
   */
  function slotSearch(a: number, d: Dims, starts: Array<{ p: Port; cost: number }>, goals: Array<{ p: Port; cost: number }>, ports: Port[]): Got | null {
    const sb = placed.boxes[g.from[a]]; const tb = placed.boxes[g.to[a]];
    const S = { x: sb.x + sb.w / 2, y: sb.y + sb.h / 2 }; const T = { x: tb.x + tb.w / 2, y: tb.y + tb.h / 2 };
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    for (const b of [...fixed, ...taken]) { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
    for (const s of dr.segs) { x0 = Math.min(x0, s.x1, s.x2); x1 = Math.max(x1, s.x1, s.x2); y0 = Math.min(y0, s.y1, s.y2); y1 = Math.max(y1, s.y1, s.y2); }
    const m = Math.max(d.W, d.H) + 2 * APPROACH + 2 * LABEL_CLEAR;
    const man = (px: number, py: number, qx: number, qy: number) => Math.abs(px - qx) + Math.abs(py - qy);
    const LH = d.W + 2 * LABEL_CLEAR;
    const LV = d.H + 2 * LABEL_CLEAR;
    // A candidate is six numbers (carrier from, carrier to, kind of label place, estimate); its lines are built only
    // when it is tried. Kinds: 0 split, 1 over, 2 under (horizontal carrier), 3 right, 4 left (vertical carrier).
    const cand: number[] = [];
    const LOOK = [0, 24, 24, 0, 0];
    const add = (px: number, py: number, qx: number, qy: number, kind: number) => {
      const swap = man(S.x, S.y, px, py) + man(qx, qy, T.x, T.y) > man(S.x, S.y, qx, qy) + man(px, py, T.x, T.y);
      const fx = swap ? qx : px; const fy = swap ? qy : py; const tx = swap ? px : qx; const ty = swap ? py : qy;
      let nx0 = Math.min(x0, px, qx); let nx1 = Math.max(x1, px, qx); let ny0 = Math.min(y0, py, qy); let ny1 = Math.max(y1, py, qy);
      const box = (bx: number, bw: number, by: number, bh: number) => {
        nx0 = Math.min(nx0, bx); nx1 = Math.max(nx1, bx + bw); ny0 = Math.min(ny0, by); ny1 = Math.max(ny1, by + bh);
      };
      if (kind === 0) {
        const mid = px + LH / 2;
        if (d.t.guard.length) box(Math.round(mid - d.gw / 2), d.gw, py - LABEL_CLEAR - d.gh, d.gh);
        if (d.t.effects.length) box(Math.round(mid - d.ew / 2), d.ew, py + LABEL_CLEAR, d.eh);
      } else if (kind < 3) {
        box(Math.round(px + LH / 2 - d.W / 2), d.W, kind === 1 ? py - LABEL_CLEAR - d.H : py + LABEL_CLEAR, d.H);
      } else {
        box(kind === 3 ? px + LABEL_CLEAR : px - LABEL_CLEAR - d.W, d.W, Math.round(py + LABEL_CLEAR), d.H);
      }
      const grow = (x0 - nx0) + (nx1 - x1) + (y0 - ny0) + (ny1 - y1);
      const wide = nx1 - nx0 + 2 * PAD > o.maxWidth && nx1 - nx0 > x1 - x0 ? 100_000 : 0;
      cand.push(fx, fy, tx, ty, kind, man(S.x, S.y, fx, fy) + man(fx, fy, tx, ty) + man(tx, ty, T.x, T.y) + 2 * grow + wide + LOOK[kind]);
    };
    const linesOf = (k: number): FragLabelLine[] => {
      const kind = cand[k + 4];
      const px = Math.min(cand[k], cand[k + 2]); const py = Math.min(cand[k + 1], cand[k + 3]);
      if (kind < 3) return onHorizontal(d, measure, lh, py, px + LH / 2, kind === 0 ? 'split' : kind === 1 ? 'over' : 'under');
      return onVertical(d, measure, lh, px, py + LABEL_CLEAR, kind === 3);
    };
    const steps = (lo: number, hi: number, step: number, extra: number[]): number[] => {
      const v = [...extra];
      for (let x = Math.floor(lo / step) * step; x <= hi; x += step) v.push(x);
      return v;
    };
    // Horizontal carriers.
    const ysH = steps(y0 - m, y1 + m, SLOT_ACROSS, []);
    for (const mid of steps(Math.min(S.x, T.x) - LH, Math.max(S.x, T.x) + LH, SLOT_ALONG, [(S.x + T.x) / 2])) {
      const px = Math.round(mid - LH / 2);
      for (const y of ysH) for (let kind = 0; kind < 3; kind++) add(px, y, px + LH, y, kind);
    }
    // Vertical carriers.
    const xsV = steps(x0 - m, x1 + m, SLOT_ACROSS, []);
    for (const mid of steps(Math.min(S.y, T.y) - LV, Math.max(S.y, T.y) + LV, SLOT_ALONG, [(S.y + T.y) / 2])) {
      const py = Math.round(mid - LV / 2);
      for (const x of xsV) { add(x, py, x, py + LV, 3); add(x, py, x, py + LV, 4); }
    }
    // Cheapest first, ties in the order of generation: a heap, as only the first few are ever tried.
    const n = cand.length / 6;
    const heap = new Uint32Array(n);
    for (let i = 0; i < n; i++) heap[i] = i;
    const less = (i: number, j: number) => cand[6 * i + 5] < cand[6 * j + 5] || (cand[6 * i + 5] === cand[6 * j + 5] && i < j);
    let size = n;
    const down = (from: number) => {
      let at = from;
      for (;;) {
        const l = 2 * at + 1; const r = l + 1; let s = at;
        if (l < size && less(heap[l], heap[s])) s = l;
        if (r < size && less(heap[r], heap[s])) s = r;
        if (s === at) return;
        const t = heap[at]; heap[at] = heap[s]; heap[s] = t; at = s;
      }
    };
    for (let i = (size >> 1) - 1; i >= 0; i--) down(i);
    const avoid: FragBox[] = [...placed.notes.filter((x): x is FragBox & { text: string } => x !== null), ...taken];
    let tries = 0;
    while (size > 0) {
      if (tries >= SLOT_TRIES || work.left <= 0) break;
      const k = 6 * heap[0];
      heap[0] = heap[--size]; down(0);
      work.left--;
      const carrier = { x1: cand[k], y1: cand[k + 1], x2: cand[k + 2], y2: cand[k + 3] };
      if (placed.boxes.some((b) => segHitsBox(carrier, b, CLEAR))) continue;
      if (avoid.some((b) => segHitsBox(carrier, b, LABEL_GAP))) continue;
      if (dr.segs.some((s) => parallelShare(carrier, s, NEAR_DIST) > EPS)) continue;
      const lines = linesOf(k);
      if (hits(lines, []) > 0) continue;
      tries++;
      const got = viaSlot(a, { from: { x: carrier.x1, y: carrier.y1 }, to: { x: carrier.x2, y: carrier.y2 }, lines }, starts, goals, ports);
      if (got) return got;
    }
    return null;
  }
}

/** Label failures, shared stretches, crossings and overlaps, bends of a pass. */
function passKey(g: Graph, p: Pass): number[] {
  const routes = p.routed.map((r) => r.pts);
  const shared = sharedOf(routes, g.to.map(String), (id) => mergesInto(g.nodes[Number(id)].kind));
  const c = conflicts(g, p.routed);
  return [p.failed, shared, c[0], c[1]];
}

function layoutLabelled(g: Graph, orient: FragRouteOrientation, sides: number[], gaps: Gaps, o: Resolved, dims: Array<Dims | null>): Once {
  const placed = place(g, orient, sides, gaps, o.measure, o.lh);
  const cost = (p: Port, role: 'out' | 'in' | 'back', finalT: boolean, used: Map<string, number>) =>
    sideCosts(orient, role, finalT)[p.side] + (used.get(p.key) ?? 0) * PORT_REUSE + APPROACH;
  const mids = placed.boxes.map((b, i) => SIDES.map((s) => makePort(i, b, s, 0, placed.stub[s])));
  const pick1: Pick = (a, used) => {
    const s = g.from[a]; const t = g.to[a]; const back = g.back[a];
    return {
      starts: mids[s].map((p) => ({ p, cost: cost(p, back ? 'back' : 'out', false, used) })),
      goals: mids[t].map((p) => ({ p, cost: cost(p, back ? 'back' : 'in', g.nodes[t].kind === 'final', used) })),
    };
  };
  const twice = (order: readonly number[]): Pass => {
    const p1 = labelledPass(g, placed, dims, o, pick1, null, order);
    if (o.work.left <= 0) return p1;
    const fixed = sharePorts(g, placed, p1.routed, 0);
    const pick2: Pick = (a, used) => {
      const f = fixed[a];
      return f ? { starts: [{ p: f.sp, cost: APPROACH }], goals: [{ p: f.gp, cost: APPROACH }] } : pick1(a, used);
    };
    const p2 = labelledPass(g, placed, dims, o, pick2, p1.slots, order);
    return lexLess(passKey(g, p1), passKey(g, p2)) ? p1 : p2;
  };
  const first = routeOrder(g);
  let best = twice(first);
  // Rip up: two arcs left on one line, the one routed later goes first, once.
  const pairs: Array<[number, number]> = [];
  sharedOf(best.routed.map((r) => r.pts), g.to.map(String), (id) => mergesInto(g.nodes[Number(id)].kind), pairs);
  if (pairs.length && o.work.left > 0) {
    const at = new Map(first.map((a, k) => [a, k] as const));
    const late = new Set(pairs.map(([a, b]) => (at.get(a)! > at.get(b)! ? a : b)));
    const again = twice([...first.filter((a) => late.has(a)), ...first.filter((a) => !late.has(a))]);
    if (lexLess(passKey(g, again), passKey(g, best))) best = again;
  }
  return assemble(g, orient, placed, best.routed.map((r) => r.pts), best.labels, best.failed, new Map(), gaps);
}

/** The two conditions of a card: label collisions of any kind, and stretches two arcs share. */
function broken(q: FragRouteQuality): number {
  return q.labelsOnLines + q.labelsOnNodes + q.labelsOnLabels + (q.sharedLines ?? 0);
}

/** The order of the labelled layouts: the conditions, then as `score`. */
function rescueKey(r: FragRouteResult, maxWidth: number): number[] {
  return [broken(opsemFragRouteQuality(r)), ...score(r, maxWidth)];
}

/** One assignment of sides, labelled: the rank gaps first sized for the labels of the arcs across them, then fitted. */
function fitLabelled(g: Graph, orient: FragRouteOrientation, sides: number[], o: Resolved, dims: Array<Dims | null>): FragRouteResult {
  const vertical = orient === 'vertical';
  const ranks = g.nodes.length ? Math.max(...g.rank) + 1 : 0;
  const need = new Array<number>(Math.max(0, ranks - 1)).fill(RANK_GAP);
  g.arcs.forEach((_, a) => {
    const d = dims[a];
    if (!d) return;
    const r1 = Math.min(g.rank[g.from[a]], g.rank[g.to[a]]); const r2 = Math.max(g.rank[g.from[a]], g.rank[g.to[a]]);
    for (let r = r1; r < r2; r++) need[r] = Math.max(need[r], RANK_GAP + (vertical ? d.H : d.W) + 2 * LABEL_CLEAR);
  });
  let gaps: Gaps = { rank: need, col: new Map(), side: 0 };
  let cur = layoutLabelled(g, orient, sides, gaps, o, dims);
  let best = cur.result; let bestKey = rescueKey(best, o.maxWidth);
  for (let k = 1; k <= FIT_STEPS + GROW_STEPS && o.work.left > 0; k++) {
    if (k >= FIT_LABELLED && bestKey[0] === 0) break; // more layouts only while the conditions are broken
    // A label with no place: every gap grows; else the rank gaps go to what the labels need.
    const next: Gaps = cur.failed
      ? { rank: gaps.rank.map((v) => v + 16 * k), col: gaps.col, side: gaps.side + 16 }
      : { rank: cur.next.rank, col: gaps.col, side: gaps.side };
    if (sameGaps(next, gaps)) break;
    gaps = next;
    cur = layoutLabelled(g, orient, sides, gaps, o, dims);
    const key = rescueKey(cur.result, o.maxWidth);
    if (lexLess(key, bestKey)) { best = cur.result; bestKey = key; }
  }
  return best;
}

function bestOfLabelled(g: Graph, orient: FragRouteOrientation, o: Resolved, dims: Array<Dims | null>): FragRouteResult {
  let best: { r: FragRouteResult; k: number[] } | null = null;
  o.work.left = o.budget;
  for (const sides of assignmentsOf(g)) {
    if (best && o.work.left <= 0) break;
    const r = fitLabelled(g, orient, sides, o, dims);
    const k = rescueKey(r, o.maxWidth);
    if (!best || lexLess(k, best.k)) best = { r, k };
    if (best.k[0] === 0 && best.k.slice(1, 5).every((x) => x === 0)) break;
  }
  return best!.r;
}

// ---------------------------------------------------------------------------------------------------------------
// Assembly

interface Resolved { measure: (t: string) => number; lh: number; maxLabelWidth: number; maxWidth: number; budget: number; work: Work }

/** The work left to an orientation: A* states it may still take. */
interface Work { left: number }

/**
 * The default budget of an orientation, in A* states. Every written card of the repo (Pascal-0, the fragments forms of
 * the tiny family) takes far less and is routed as with no budget; the derived cards of the rules form that took
 * seconds stop their searches for a better drawing here (P-2026-12-18-2335).
 */
export const FRAG_ROUTE_BUDGET = 200_000;

interface Once { result: FragRouteResult; failed: number; next: Gaps }

function layoutOnce(g: Graph, orient: FragRouteOrientation, sides: number[], gaps: Gaps, o: Resolved,
  texts: Array<LabelText | null>): Once {
  const placed = place(g, orient, sides, gaps, o.measure, o.lh);
  const routes = route(g, orient, placed, o.work);
  const { labels, failed, colNeed } = placeLabels(g, orient, placed, routes, texts, o.measure, o.lh, gaps);
  return assemble(g, orient, placed, routes, labels, failed, colNeed, gaps);
}

/** The result of a layout: moved to the card's margin, with the gaps its labels need. */
function assemble(g: Graph, orient: FragRouteOrientation, placed: Placed, routes: FragPoint[][], labels: Array<FragLabelLine[] | null>,
  failed: number, colNeed: Map<number, number>, gaps: Gaps): Once {
  const vertical = orient === 'vertical';

  // The gaps the labels need: a rank gap RANK_GAP plus the extent along the flow of the largest label inside it.
  const rank = placed.rankSpan.slice(1).map(() => RANK_GAP);
  for (const ls of labels) {
    if (!ls || !ls.length) continue;
    const x1 = Math.min(...ls.map((l) => l.x)); const x2 = Math.max(...ls.map((l) => l.x + l.w));
    const y1 = Math.min(...ls.map((l) => l.y)); const y2 = Math.max(...ls.map((l) => l.y + l.h));
    const c = vertical ? (y1 + y2) / 2 : (x1 + x2) / 2; const ext = Math.ceil(vertical ? y2 - y1 : x2 - x1);
    for (let r = 0; r < rank.length; r++) {
      if (c > placed.rankSpan[r][1] && c < placed.rankSpan[r + 1][0]) rank[r] = Math.max(rank[r], RANK_GAP + ext);
    }
  }
  const col = new Map(gaps.col);
  for (const [c, v] of colNeed) col.set(c, Math.max(col.get(c) ?? COL_GAP, v));

  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  const take = (b: FragBox) => { minX = Math.min(minX, b.x); minY = Math.min(minY, b.y); maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h); };
  placed.boxes.forEach(take);
  placed.notes.forEach((b) => { if (b) take(b); });
  routes.forEach((p) => p.forEach((q) => take({ x: q.x, y: q.y, w: 0, h: 0 })));
  labels.forEach((l) => l?.forEach(take));
  if (!Number.isFinite(minX)) { minX = 0; minY = 0; maxX = 0; maxY = 0; }
  const dx = PAD - Math.floor(minX); const dy = PAD - Math.floor(minY);
  const mv = <T extends FragBox>(b: T): T => ({ ...b, x: b.x + dx, y: b.y + dy });

  const nodes: FragRouteNodeBox[] = g.nodes.map((x, i) => {
    const nb = placed.notes[i];
    return { id: x.id, kind: x.kind, ...mv(placed.boxes[i]), rank: g.rank[i], axis: g.spine[i], note: nb ? mv(nb) : null };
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
    result: { width: Math.ceil(maxX + dx + PAD), height: Math.ceil(maxY + dy + PAD), orientation: orient, nodes, arcs },
    failed,
    next: { rank, col, side: gaps.side },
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
  const q = opsemFragRouteQuality(r);
  return [...defects(r), q.portsOffCentre + q.labelsAstray, r.width > maxWidth ? 1 : 0, q.bends, r.width * r.height];
}

const sameGaps = (a: Gaps, b: Gaps): boolean => a.side === b.side && a.rank.length === b.rank.length && a.rank.every((v, i) => v === b.rank[i])
  && a.col.size === b.col.size && [...a.col].every(([k, v]) => b.col.get(k) === v);

/** One assignment of sides: lays out until the gaps hold what the labels need, growing them when a label finds no place. */
function fit(g: Graph, orient: FragRouteOrientation, sides: number[], o: Resolved, texts: Array<LabelText | null>): FragRouteResult {
  const ranks = g.nodes.length ? Math.max(...g.rank) + 1 : 0;
  let gaps: Gaps = { rank: new Array<number>(Math.max(0, ranks - 1)).fill(RANK_GAP), col: new Map(), side: 0 };
  let grow = 0;
  let r = layoutOnce(g, orient, sides, gaps, o, texts);
  for (let k = 0; k < FIT_STEPS + GROW_STEPS; k++) {
    if (o.work.left <= 0) break; // out of budget: the last layout stands
    let next = r.next;
    if (r.failed && grow < GROW_STEPS) {
      grow++;
      const cols = new Map(next.col);
      for (const c of placedCols(g, sides)) cols.set(c, (cols.get(c) ?? COL_GAP) + 16);
      next = { rank: next.rank.map((v) => v + 16 * grow), col: cols, side: next.side + 16 };
    } else if (grow) {
      // Grown and placed: the rank gaps go back to what the labels need when every label still finds its place.
      if (!sameGaps(next, gaps)) {
        const t = layoutOnce(g, orient, sides, next, o, texts);
        if (!t.failed) { gaps = next; r = t; continue; }
      }
      next = { rank: next.rank.map((v, i) => Math.max(v, gaps.rank[i])), col: next.col, side: next.side };
    }
    if (sameGaps(next, gaps)) break;
    gaps = next;
    r = layoutOnce(g, orient, sides, gaps, o, texts);
  }
  return r.result;
}

/** The columns other than the axis that an assignment of sides fills. */
function placedCols(g: Graph, sides: number[]): number[] {
  const ranks = g.nodes.length ? Math.max(...g.rank) + 1 : 0;
  const out = new Set<number>();
  for (let r = 0; r < ranks; r++) {
    let left = 0; let right = 0;
    g.nodes.forEach((_, i) => { if (g.rank[i] === r && !g.spine[i]) { if (sides[g.comp[i]] < 0) out.add(-(++left)); else out.add(++right); } });
  }
  return [...out].sort((a, b) => a - b);
}

/** The assignments of sides to the off-axis components: every one up to 2^4, else three fixed ones. */
function assignmentsOf(g: Graph): number[][] {
  const k = g.compCount;
  const assignments: number[][] = [];
  if (k <= 4) {
    for (let m = 0; m < 1 << k; m++) assignments.push(Array.from({ length: k }, (_, i) => ((m >> i) & 1 ? -1 : 1)));
  } else {
    assignments.push(Array.from({ length: k }, (_, i) => (i % 2 ? 1 : -1)));
    assignments.push(Array.from({ length: k }, () => 1));
    assignments.push(Array.from({ length: k }, () => -1));
  }
  return assignments;
}

function bestOf(g: Graph, orient: FragRouteOrientation, o: Resolved, texts: Array<LabelText | null>): FragRouteResult {
  const assignments = assignmentsOf(g);
  let best: { r: FragRouteResult; s: number[] } | null = null;
  o.work.left = o.budget;
  for (const sides of assignments) {
    if (best && o.work.left <= 0) break; // out of budget: the best assignment so far stands
    const r = fit(g, orient, sides, o, texts);
    const s = score(r, o.maxWidth);
    if (!best || lexLess(s, best.s)) best = { r, s };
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
    budget: options.budget ?? FRAG_ROUTE_BUDGET,
    work: { left: 0 },
  };
  const { nodes, arcs } = canon(input);
  const g = analyse(nodes, arcs);
  const texts = g.arcs.map((a) => labelText(a, o.maxLabelWidth, o.measure));
  const want = options.orientation ?? 'auto';
  const v = want === 'horizontal' ? null : bestOf(g, 'vertical', o, texts);
  const clean = (r: FragRouteResult) => broken(opsemFragRouteQuality(r)) === 0;
  if (v && want === 'auto' && defects(v).every((d) => d === 0) && v.width <= o.maxWidth && clean(v)) return v; // the rule cannot turn it
  const h = want === 'vertical' ? null : bestOf(g, 'horizontal', o, texts);
  const chosen = !h ? v! : !v ? h : opsemFragPreferHorizontal(v, h, o.maxWidth) ? h : v;
  if (clean(chosen)) return chosen;
  // P-2026-12-20-1058: a label over anything or a shared line is a condition, not a weight. The labelled routing makes
  // room in both orientations; a card that keeps both conditions always wins over one that breaks one.
  const dims = texts.map((t) => dimsOf(t, o.measure, o.lh));
  let best = chosen; let key = rescueKey(chosen, o.maxWidth);
  const others: FragRouteResult[] = [v, h].filter((r): r is FragRouteResult => r !== null && r !== chosen);
  for (const orient of ['vertical', 'horizontal'] as const) {
    if (want !== 'auto' && want !== orient) continue;
    const r = bestOfLabelled(g, orient, o, dims);
    others.push(r);
    // A clean top-to-bottom card with no defect within the width: the orientation rule would not turn it.
    if (orient === 'vertical' && want === 'auto' && clean(r) && defects(r).every((x) => x === 0) && r.width <= o.maxWidth) break;
  }
  for (const r of others) { const k = rescueKey(r, o.maxWidth); if (lexLess(k, key)) { best = r; key = k; } }
  return best;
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

function portsOff(r: FragRouteResult): number {
  const ends = new Map<string, number[]>();
  const box = new Map(r.nodes.map((n) => [n.id, n] as const));
  const add = (id: string, p: FragPoint) => {
    const b = box.get(id); if (!b) return;
    const s = sideAt(p, b);
    if (!s) { ends.set(`${id}:corner:${ends.size}`, [NaN]); return; }
    const k = `${id}:${s}`; const pos = s === 'N' || s === 'S' ? p.x - (b.x + b.w / 2) : p.y - (b.y + b.h / 2);
    const l = ends.get(k); if (l) l.push(pos); else ends.set(k, [pos]);
  };
  for (const a of r.arcs) {
    if (a.points.length < 2) continue;
    add(a.from, a.points[0]); add(a.to, a.points[a.points.length - 1]);
  }
  let off = 0;
  for (const [k, list] of ends) {
    const [id, side] = k.split(':');
    const b = box.get(id)!;
    if (side === 'corner') { off++; continue; }
    const len = side === 'N' || side === 'S' ? b.w : b.h;
    const want = isRound(b.kind) ? list.map(() => 0) : shareOffsets(len, list.length);
    const got = [...list].sort((p, q) => p - q);
    if (isRound(b.kind)) { off += got.filter((v) => Math.abs(v) > 0.5).length; continue; }
    // Two ends at one point of a box are one port used twice: off for each but the first.
    got.forEach((v, i) => { if (Math.abs(v - want[i]) > 0.5) off++; });
  }
  return off;
}

function gapExcess(r: FragRouteResult): number {
  const vertical = r.orientation === 'vertical';
  const bands = new Map<number, [number, number]>();
  for (const n of r.nodes) {
    const lo = vertical ? n.y : n.x; const hi = vertical ? n.y + n.h : n.x + n.w;
    const b = bands.get(n.rank);
    bands.set(n.rank, b ? [Math.min(b[0], lo), Math.max(b[1], hi)] : [lo, hi]);
  }
  const ranks = [...bands.keys()].sort((a, b) => a - b);
  let excess = 0;
  for (let i = 0; i + 1 < ranks.length; i++) {
    const lo = bands.get(ranks[i])![1]; const hi = bands.get(ranks[i + 1])![0];
    let need = RANK_GAP;
    for (const a of r.arcs) {
      if (!a.label) continue;
      const b = a.label.box;
      const c = vertical ? b.y + b.h / 2 : b.x + b.w / 2;
      if (c > lo && c < hi) need = Math.max(need, RANK_GAP + Math.ceil(vertical ? b.h : b.w));
    }
    excess += Math.max(0, Math.round(hi - lo - need));
  }
  return excess;
}

function astray(r: FragRouteResult): number {
  let n = 0;
  for (const a of r.arcs) {
    if (!a.label) continue;
    const gl = a.label.lines.filter((l) => l.role === 'guard'); const el = a.label.lines.filter((l) => l.role === 'effect');
    const span = (ls: readonly FragLabelLine[]) => ({ x1: Math.min(...ls.map((l) => l.x)), x2: Math.max(...ls.map((l) => l.x + l.w)), y1: Math.min(...ls.map((l) => l.y)), y2: Math.max(...ls.map((l) => l.y + l.h)) });
    const b = a.label.box;
    const ok = segmentsOf(a.points, 0).some((s) => {
      if (horiz(s)) {
        const mid = (s.x1 + s.x2) / 2;
        const gOk = !gl.length || (() => { const g = span(gl); return Math.abs((g.x1 + g.x2) / 2 - mid) <= 1 && Math.abs(g.y2 - (s.y1 - LABEL_CLEAR)) <= 1; })();
        const eOk = !el.length || (() => { const e = span(el); return Math.abs((e.x1 + e.x2) / 2 - mid) <= 1 && Math.abs(e.y1 - (s.y1 + LABEL_CLEAR)) <= 1; })();
        return gOk && eOk;
      }
      const side = Math.abs(b.x - (s.x1 + LABEL_CLEAR)) <= 1 || Math.abs(b.x + b.w - (s.x1 - LABEL_CLEAR)) <= 1;
      const c = b.y + b.h / 2;
      return side && c >= Math.min(s.y1, s.y2) - 1 && c <= Math.max(s.y1, s.y2) + 1;
    });
    if (!ok) n++;
  }
  return n;
}

/**
 * Pairs of collinear segments of different arcs sharing a stretch. Two arcs into one final or connector may share their
 * last segments only (they meet at its port); any other shared stretch, merges included, counts (P-2026-12-20-1058).
 */
function sharedOf(routes: ReadonlyArray<readonly FragPoint[]>, to: readonly string[], merges: (id: string) => boolean,
  pairs?: Array<[number, number]>): number {
  const per = routes.map((p, i) => segmentsOf(p, i));
  const segs = per.flat();
  const last = per.map((s) => s[s.length - 1]);
  let n = 0;
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const a = segs[i]; const b = segs[j];
    if (a.arc === b.arc || parallelShare(a, b, 0) <= EPS) continue;
    if (to[a.arc] === to[b.arc] && merges(to[a.arc]) && last[a.arc] === a && last[b.arc] === b) continue;
    n++;
    if (pairs) pairs.push([a.arc, b.arc]);
  }
  return n;
}

export function opsemFragRouteQuality(r: FragRouteResult): FragRouteQuality {
  const segs = r.arcs.flatMap((a, i) => segmentsOf(a.points, i));
  const kind = new Map(r.nodes.map((n) => [n.id, n.kind] as const));
  let orthogonal = true;
  for (const s of segs) if (Math.abs(s.x1 - s.x2) > EPS && Math.abs(s.y1 - s.y2) > EPS) orthogonal = false;
  let crossings = 0; let overlaps = 0;
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const ai = r.arcs[segs[i].arc]; const aj = r.arcs[segs[j].arc];
    if (crosses(segs[i], segs[j])) crossings++;
    else if (segs[i].arc !== segs[j].arc && !(ai.to === aj.to && mergesInto(kind.get(ai.to) ?? 'action'))
      && parallelShare(segs[i], segs[j], 0) > EPS) overlaps++;
  }
  const sharedLines = sharedOf(r.arcs.map((a) => a.points), r.arcs.map((a) => a.to), (id) => mergesInto(kind.get(id) ?? 'action'));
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
  return {
    crossings, overlaps, bends, maxBends, linesThroughNodes, labelsOnLines, labelsOnNodes, labelsOnLabels, nodeOverlaps,
    portsOffCentre: portsOff(r), rankGapExcess: gapExcess(r), labelsAstray: astray(r), sharedLines,
    orthogonal, width: r.width, height: r.height,
  };
}
