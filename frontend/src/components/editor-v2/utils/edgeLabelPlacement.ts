/**
 * Collision-checked placement of edge labels (P-2026-12-17-0100, slice L1).
 *
 * Pure core: given every drawn polyline of a canvas, the node boxes and the labels each edge
 * asks for (with their measured sizes), it places each label on the first candidate position
 * that overlaps no node, no other label and no foreign line, and that sits nearer to its own
 * edge than to any other. When no candidate is free, the one with the lowest weighted conflict
 * count wins. Deterministic: edges are taken in id order, candidates in a fixed order.
 *
 * Turned labels (P-2026-12-17-0821): when no candidate is free and the pick is still flagged (on a
 * node, a label or a foreign non-tree line, or nearer a foreign non-tree line than its own), a name may turn
 * along a vertical segment of its own path, and a cardinality at a top or bottom end may turn too,
 * if a turned position is free. Nothing else changes: a label with a free slot is placed as before.
 *
 * The placement moves the drawn labels only. What Auto layout hands to ELK (sizes, and the
 * attribution of each label to an edge) stays that of the unplaced position: the label div
 * carries the offset from it (see `UnifiedEdge` and `EditorV2.handleAutoLayout`).
 */

import { approachDirection, CARD_BOX_GAP, CARD_LINE_GAP } from './edgeUtils';

export type LabelSide = 'top' | 'right' | 'bottom' | 'left';
export interface LP { x: number; y: number }
export interface LBox { x0: number; y0: number; x1: number; y1: number }

export interface EdgeLabelItem {
    id: string;
    /** The drawn polyline, source to target. */
    points: LP[];
    /** The cardinality badge at the target end (measured size). */
    card?: { side: LabelSide; w: number; h: number };
    /** The name label (measured size). */
    role?: { w: number; h: number };
}

export interface PlacedEdgeLabels {
    /** Depth and side of the cardinality, as `computeCardinalityAnchor`'s `depthShift` and `mirror`. */
    card?: {
        depth: number; mirror: boolean;
        /** Turned (rotate -90deg) along the end segment; then `centre` is the centre of the turned box. */
        rot?: boolean; centre?: LP;
    };
    /** Centre of the name label. */
    role?: LP;
    /** The name label is turned (rotate -90deg) along a vertical segment of its path. */
    roleRot?: boolean;
}

/** Step of the cardinality depth candidates: the staircase step of `applyDistribution`. */
export const CARD_DEPTH_STEP = 11;
const CARD_DEPTHS = [0, 1, 2, 3, 4, 5, 6].map(i => i * CARD_DEPTH_STEP);
const ROLE_LINE_GAP = 3;
/** First pass: a few wide slides around the middle of each segment. */
const ROLE_SLIDES_COARSE = [0, 1, -1, 2, -2, 3, -3].map(k => k * 20);
/** Second pass (only reached when the first has no free slot): the whole segment, 10 px apart. */
const ROLE_SLIDE_FINE = 10;
const ROLE_SEGMENT_MARGIN = 12;
const ATTRIBUTION_MARGIN = 2;
const LABEL_CLEARANCE = 2;
const LINE_CLEARANCE = 1.5;
/** Fallback weights: a label on a node or on a label is worse than one on a line. */
const W_NODE = 8;
const W_LABEL = 8;
const W_FOREIGN_LINE = 3;
const W_OWN_LINE = 2;
const W_ATTRIBUTION = 1;
/** Thickness of a turned name: the text span (10 px font, 1 px padding), not the div's 18 px. */
export const TURNED_THICKNESS = 14;
const TURNED_SLIDE = 12;
const TURNED_SLIDES = 6;

/**
 * The box `computeCardinalityAnchor(end.x, end.y, side, CARD_BOX_GAP, depth, points, mirror)` draws
 * for a w x h label (same side rule: the side the path does not come from).
 */
export function cardinalityBox(end: LP, points: LP[], side: LabelSide, depth: number, mirror: boolean, w: number, h: number): LBox {
    const gap = CARD_BOX_GAP + depth;
    const vertical = side === 'top' || side === 'bottom';
    const fallback = side === 'top' || side === 'left' ? 1 : -1;
    const from = approachDirection(points, vertical ? 'x' : 'y');
    const s = from === 0 ? fallback : -from;
    const lateral = mirror ? -s : s;
    if (vertical) {
        const y = side === 'top' ? end.y - gap : end.y + gap;
        const y0 = side === 'top' ? y - h : y;
        const x = end.x + lateral * CARD_LINE_GAP;
        const x0 = lateral > 0 ? x : x - w;
        return { x0, y0, x1: x0 + w, y1: y0 + h };
    }
    const x = side === 'left' ? end.x - gap : end.x + gap;
    const x0 = side === 'left' ? x - w : x;
    const y = end.y + lateral * CARD_LINE_GAP;
    const y0 = lateral > 0 ? y : y - h;
    return { x0, y0, x1: x0 + w, y1: y0 + h };
}

function segBox(a: LP, b: LP, r: LBox): boolean {
    return Math.max(a.x, b.x) > r.x0 && Math.min(a.x, b.x) < r.x1 && Math.max(a.y, b.y) > r.y0 && Math.min(a.y, b.y) < r.y1;
}
function boxesOverlap(a: LBox, b: LBox, g = 0): boolean {
    return Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > -g && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > -g;
}
function boxBoxDistance(a: LBox, b: LBox): number {
    const dx = Math.max(a.x0 - b.x1, b.x0 - a.x1, 0);
    const dy = Math.max(a.y0 - b.y1, b.y0 - a.y1, 0);
    return Math.hypot(dx, dy);
}
function boundsOf(pts: LP[]): LBox {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) {
        if (p.x < x0) x0 = p.x;
        if (p.x > x1) x1 = p.x;
        if (p.y < y0) y0 = p.y;
        if (p.y > y1) y1 = p.y;
    }
    return { x0, y0, x1, y1 };
}

/** Distance from a box to a polyline (0 when a segment touches or enters it). */
export function boxPathDistance(r: LBox, pts: LP[]): number {
    let d = Infinity;
    for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const dx = Math.max(r.x0 - Math.max(a.x, b.x), Math.min(a.x, b.x) - r.x1, 0);
        const dy = Math.max(r.y0 - Math.max(a.y, b.y), Math.min(a.y, b.y) - r.y1, 0);
        d = Math.min(d, Math.hypot(dx, dy));
    }
    return d;
}

/** The name-label candidates beside one segment, at the given distances from its start. */
function roleBoxesAlong(a: LP, b: LP, len: number, ats: number[], w: number, h: number, out: LBox[]): void {
    const horizontal = Math.abs(b.y - a.y) < Math.abs(b.x - a.x);
    for (const at of ats) {
        const t = at / len;
        const px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
        // Beside the line, not centred on it: above / below a horizontal, right / left of a vertical.
        for (const sgn of [-1, 1]) {
            if (horizontal) {
                const y0 = sgn < 0 ? py - ROLE_LINE_GAP - h : py + ROLE_LINE_GAP;
                out.push({ x0: px - w / 2, y0, x1: px + w / 2, y1: y0 + h });
            } else {
                const x0 = sgn < 0 ? px + ROLE_LINE_GAP : px - ROLE_LINE_GAP - w;
                out.push({ x0, y0: py - h / 2, x1: x0 + w, y1: py + h / 2 });
            }
        }
    }
}

/** Every name-label candidate of a polyline: the coarse pass on every segment, then the fine one. */
export function roleCandidates(points: LP[], w: number, h: number): LBox[] {
    const segs: Array<{ i: number; len: number }> = [];
    for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        const len = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
        if (len > 0) segs.push({ i, len });
    }
    segs.sort((a, b) => b.len - a.len || a.i - b.i);
    const out: LBox[] = [];
    const clampTo = (len: number) => {
        const margin = Math.min(ROLE_SEGMENT_MARGIN, len / 2);
        return (v: number) => Math.max(margin, Math.min(len - margin, v));
    };
    for (const { i, len } of segs) {
        const clamp = clampTo(len);
        const ats = [...new Set(ROLE_SLIDES_COARSE.map(k => clamp(len / 2 + k)))];
        roleBoxesAlong(points[i - 1], points[i], len, ats, w, h, out);
    }
    for (const { i, len } of segs) {
        const clamp = clampTo(len);
        const coarse = new Set(ROLE_SLIDES_COARSE.map(k => clamp(len / 2 + k)));
        const ats: number[] = [];
        for (let k = 1; k * ROLE_SLIDE_FINE <= len / 2; k++) {
            for (const v of [clamp(len / 2 + k * ROLE_SLIDE_FINE), clamp(len / 2 - k * ROLE_SLIDE_FINE)]) {
                if (!coarse.has(v) && !ats.includes(v)) ats.push(v);
            }
        }
        roleBoxesAlong(points[i - 1], points[i], len, ats, w, h, out);
    }
    // Last resort (never free: it covers its own line): centred on the line, as the unplaced label
    // stands; it keeps the label on its own edge where every side slot crosses a foreign one.
    for (const { i, len } of segs) {
        const clamp = clampTo(len);
        const a = points[i - 1], b = points[i];
        for (const at of [...new Set(ROLE_SLIDES_COARSE.map(k => clamp(len / 2 + k)))]) {
            const t = at / len;
            const px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
            out.push({ x0: px - w / 2, y0: py - h / 2, x1: px + w / 2, y1: py + h / 2 });
        }
    }
    return out;
}

/**
 * The turned name-label candidates of a polyline: along each vertical segment at least as long as the
 * label, 13 slides 12 px apart around its middle, right then left of the line. Width `w` is the
 * label's length, which runs along the segment once turned.
 */
export function turnedRoleCandidates(points: LP[], w: number): LBox[] {
    const segs: Array<{ i: number; len: number }> = [];
    for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        const len = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
        if (len > 0) segs.push({ i, len });
    }
    segs.sort((a, b) => b.len - a.len || a.i - b.i);
    const out: LBox[] = [];
    const t = TURNED_THICKNESS;
    for (const { i, len } of segs) {
        const a = points[i - 1], b = points[i];
        if (Math.abs(b.y - a.y) < Math.abs(b.x - a.x) || len < w) continue;
        for (let k = -TURNED_SLIDES; k <= TURNED_SLIDES; k++) {
            const f = Math.max(w / 2 / len, Math.min(1 - w / 2 / len, 0.5 + (k * TURNED_SLIDE) / len));
            const cx = a.x + (b.x - a.x) * f, cy = a.y + (b.y - a.y) * f;
            for (const sgn of [-1, 1]) {
                const x0 = sgn < 0 ? cx + ROLE_LINE_GAP : cx - ROLE_LINE_GAP - t;
                out.push({ x0, y0: cy - w / 2, x1: x0 + t, y1: cy + w / 2 });
            }
        }
    }
    return out;
}

/**
 * Places the labels. `paths` are every drawn polyline of the canvas (trees included);
 * `rects` the node boxes; `tree` marks the paths of an inheritance tree. Returns, per edge id,
 * the depth and side of its cardinality and the centre of its name label.
 */
export function placeEdgeLabels(
    items: EdgeLabelItem[],
    paths: Array<{ id: string; points: LP[]; tree?: boolean }>,
    rects: LBox[],
): Map<string, PlacedEdgeLabels> {
    const out = new Map<string, PlacedEdgeLabels>();
    const placed: LBox[] = [];
    const sorted = [...items].filter(i => i.points.length >= 2).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const indexed = paths.filter(p => p.points.length >= 2).map(p => ({ ...p, bounds: boundsOf(p.points) }));
    const weight = (id: string, own: LP[], b: LBox, stopAtFirst: boolean): number => {
        const inner = { x0: b.x0 + 0.5, y0: b.y0 + 0.5, x1: b.x1 - 0.5, y1: b.y1 - 0.5 };
        const lineBox = { x0: b.x0 - LINE_CLEARANCE, y0: b.y0 - LINE_CLEARANCE, x1: b.x1 + LINE_CLEARANCE, y1: b.y1 + LINE_CLEARANCE };
        let n = 0;
        for (const r of rects) if (boxesOverlap(inner, r)) { n += W_NODE; if (stopAtFirst) return n; }
        for (const p of placed) if (boxesOverlap(inner, p, LABEL_CLEARANCE)) { n += W_LABEL; if (stopAtFirst) return n; }
        // Attribution: its own line is the nearest to the box, by more than the margin.
        const dOwn = boxPathDistance(b, own);
        for (const p of indexed) {
            const foreign = p.id !== id;
            const box = foreign ? lineBox : inner;
            if (boxesOverlap(p.bounds, box)) {
                for (let i = 1; i < p.points.length; i++) {
                    if (segBox(p.points[i - 1], p.points[i], box)) { n += foreign ? W_FOREIGN_LINE : W_OWN_LINE; break; }
                }
            }
            if (foreign && boxBoxDistance(b, p.bounds) <= dOwn + ATTRIBUTION_MARGIN
                && boxPathDistance(b, p.points) <= dOwn + ATTRIBUTION_MARGIN) n += W_ATTRIBUTION;
            if (n && stopAtFirst) return n;
        }
        return n;
    };
    const firstFree = (id: string, own: LP[], cands: LBox[]): number => {
        for (let k = 0; k < cands.length; k++) if (weight(id, own, cands[k], true) === 0) return k;
        return -1;
    };
    const choose = (id: string, own: LP[], cands: LBox[]): { k: number; free: boolean } => {
        const f = firstFree(id, own, cands);
        if (f >= 0) return { k: f, free: true };
        let best = 0, bestN = Infinity;
        for (let k = 0; k < cands.length; k++) {
            const n = weight(id, own, cands[k], false);
            if (n < bestN) { bestN = n; best = k; }
        }
        return { k: best, free: false };
    };
    // The gate of the turned candidates: the pick with no free slot still sits on a node, a label or a
    // foreign non-tree line (1 px inset), or a foreign non-tree line is nearer than its own by more than
    // 1 px. A pick over an inheritance-tree line alone does not open the gate (gcd2 `left`, tiny2ebnf
    // `left`, tinyStmt `then` stay where L1 puts them).
    const flagged = (id: string, own: LP[], b: LBox): boolean => {
        const inner = { x0: b.x0 + 1, y0: b.y0 + 1, x1: b.x1 - 1, y1: b.y1 - 1 };
        for (const r of rects) if (boxesOverlap(inner, r)) return true;
        for (const p of placed) if (boxesOverlap(inner, { x0: p.x0 + 1, y0: p.y0 + 1, x1: p.x1 - 1, y1: p.y1 - 1 })) return true;
        const dOwn = boxPathDistance(b, own);
        for (const p of indexed) {
            if (p.id === id || p.tree) continue;
            for (let i = 1; i < p.points.length; i++) if (segBox(p.points[i - 1], p.points[i], inner)) return true;
            if (boxPathDistance(b, p.points) < dOwn - 1) return true;
        }
        return false;
    };
    // End labels first: they have the fewest positions.
    for (const it of sorted) {
        if (!it.card) continue;
        const end = it.points[it.points.length - 1];
        const opts: Array<{ depth: number; mirror: boolean }> = [];
        for (const depth of CARD_DEPTHS) for (const mirror of [false, true]) opts.push({ depth, mirror });
        const boxes = opts.map(o => cardinalityBox(end, it.points, it.card!.side, o.depth, o.mirror, it.card!.w, it.card!.h));
        const { k, free } = choose(it.id, it.points, boxes);
        if (!free && (it.card.side === 'top' || it.card.side === 'bottom') && flagged(it.id, it.points, boxes[k])) {
            // Turned along the vertical end segment: the same slots with width and height swapped.
            const turned = opts.map(o => cardinalityBox(end, it.points, it.card!.side, o.depth, o.mirror, it.card!.h, it.card!.w));
            const t = firstFree(it.id, it.points, turned);
            if (t >= 0) {
                const b = turned[t];
                placed.push(b);
                out.set(it.id, { ...(out.get(it.id) ?? {}), card: { ...opts[t], rot: true, centre: { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 } } });
                continue;
            }
        }
        placed.push(boxes[k]);
        out.set(it.id, { ...(out.get(it.id) ?? {}), card: opts[k] });
    }
    for (const it of sorted) {
        if (!it.role) continue;
        const boxes = roleCandidates(it.points, it.role.w, it.role.h);
        if (!boxes.length) continue;
        const { k, free } = choose(it.id, it.points, boxes);
        let box = boxes[k], rot = false;
        if (!free && flagged(it.id, it.points, box)) {
            const turned = turnedRoleCandidates(it.points, it.role.w);
            const t = firstFree(it.id, it.points, turned);
            if (t >= 0) { box = turned[t]; rot = true; }
        }
        placed.push(box);
        out.set(it.id, { ...(out.get(it.id) ?? {}), role: { x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2 }, ...(rot ? { roleRot: true } : {}) });
    }
    return out;
}

// ── Registry: the label requests of the drawn edges, and the placement cache per canvas ──

/** What an edge asks for: the text (its signature) and the size measured on the page. */
export interface EdgeLabelRequest {
    card?: { side: LabelSide; text: string; w: number; h: number };
    role?: { text: string; w: number; h: number };
}

const requests = new Map<string, EdgeLabelRequest>();
let requestsRev = 0;
let notifyPending = false;
const listeners = new Set<() => void>();

function sameRequest(a: EdgeLabelRequest | undefined, b: EdgeLabelRequest | null): boolean {
    if (!a || !b) return !a && !b;
    const c = a.card, d = b.card, r = a.role, s = b.role;
    const cardSame = (!c && !d) || (!!c && !!d && c.side === d.side && c.text === d.text && c.w === d.w && c.h === d.h);
    const roleSame = (!r && !s) || (!!r && !!s && r.text === s.text && r.w === s.w && r.h === s.h);
    return cardSame && roleSame;
}

/** Records (or with `null` drops) the labels an edge asks to place; listeners hear once per burst. */
export function registerEdgeLabelRequest(id: string, req: EdgeLabelRequest | null): void {
    if (sameRequest(requests.get(id), req)) return;
    if (req) requests.set(id, req); else requests.delete(id);
    requestsRev++;
    if (notifyPending) return;
    notifyPending = true;
    queueMicrotask(() => {
        notifyPending = false;
        for (const l of Array.from(listeners)) l();
    });
}

/** Subscribe to changes of the requests (for `useSyncExternalStore`). */
export function subscribeEdgeLabelRequests(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

/** Moves once per change of any request: text, measured size or side. */
export function getEdgeLabelRequestsRevision(): number {
    return requestsRev;
}

const MAX_CANVASES = 8;
/** One entry per canvas (its node-id set): two canvases never evict each other's placement. */
const caches = new Map<string, { key: string; result: Map<string, PlacedEdgeLabels> }>();

/**
 * The placement of the edge `id`, computed once per canvas and key for every registered label
 * of that canvas. The canvas is its node-id set: only paths and requests whose edge joins two
 * of its nodes take part. The key is the path version, the request revision (texts and sizes)
 * and the node boxes.
 */
export function edgeLabelPlacementFor(
    id: string,
    pathsVersion: number,
    allPaths: ReadonlyMap<string, { points: LP[]; sourceNode: string; targetNode: string; treeGroupId?: string }>,
    nodeIds: string[],
    rects: LBox[],
): PlacedEdgeLabels | undefined {
    const canvas = nodeIds.join('|');
    const sig = rects.map(r => `${r.x0},${r.y0},${r.x1},${r.y1}`).join('|');
    const key = `${pathsVersion}|${requestsRev}|${sig}`;
    let entry = caches.get(canvas);
    if (!entry || entry.key !== key) {
        const ids = new Set(nodeIds);
        const paths: Array<{ id: string; points: LP[]; tree?: boolean }> = [];
        for (const [pid, e] of allPaths) if (ids.has(e.sourceNode) && ids.has(e.targetNode) && e.points.length >= 2) paths.push({ id: pid, points: e.points, ...(e.treeGroupId ? { tree: true } : {}) });
        const pathOf = new Map(paths.map(p => [p.id, p.points]));
        const items: EdgeLabelItem[] = [];
        for (const [rid, r] of requests) {
            const pts = pathOf.get(rid);
            if (!pts) continue;
            items.push({
                id: rid, points: pts,
                ...(r.card ? { card: { side: r.card.side, w: r.card.w, h: r.card.h } } : {}),
                ...(r.role ? { role: { w: r.role.w, h: r.role.h } } : {}),
            });
        }
        entry = { key, result: placeEdgeLabels(items, paths, rects) };
        caches.delete(canvas);
        caches.set(canvas, entry);
        while (caches.size > MAX_CANVASES) caches.delete(caches.keys().next().value as string);
    }
    return entry.result.get(id);
}
