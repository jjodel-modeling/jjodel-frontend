/**
 * opsemFragRun — the Fragments view during a run (P-2026-12-19-1342, R-OPS-79; design
 * `docs/design/jjsem-fragments-visual/run.html`). Pure: from the model, the semantics' fragments, the run's trace and the
 * pc of every step up to the one shown, the open constructs side by side, outermost first, each with the node where it
 * is, the arcs this activation of its fragment has walked, the piece of program of its object and its place in the
 * parent. No React, no store: the view reads the run and hands it the pc of each step.
 *
 * `null` when the position cannot be mapped on the written fragments (a rules text, an object with no card, a node the
 * drawing lacks): the view then keeps the cards of today (prompt item 8).
 */

import { classAncestors, classFeatures } from '../metamodel';
import type { TextMetamodel, TextObject } from '../metamodel';
import type { ObjectSpan } from '../printer';
import type { OpsemTrace } from '../../../model/opsem/opsemCompile';
import type { OpsemFragment } from '../../../model/opsem/opsemFragments';

/** What the module reads of a card's drawing (`opsemFragDrawing`): node ids with their shape, arcs with their ends. */
export interface FragRunDrawing {
    readonly nodes: readonly { readonly id: string; readonly shape: string }[];
    readonly arcs: readonly { readonly id: string; readonly from: string; readonly to: string }[];
}

export interface FragRunInput {
    readonly mm: TextMetamodel;
    readonly objects: readonly TextObject[];
    readonly trace: Pick<OpsemTrace, 'object' | 'positions' | 'connectors'>;
    /** The pc literal of every step from 0 to the one shown, that one last; `null` where a step has none. */
    readonly pcs: readonly (string | null)[];
    readonly fragments: readonly OpsemFragment[];
    /** The drawing of a card, computed once per fragment by the caller. */
    readonly drawingOf: (f: OpsemFragment) => FragRunDrawing;
    /** The text of the model and the spans of its objects, as the Text tab has them; without them no band text. */
    readonly modelText?: string | null;
    readonly spans?: readonly ObjectSpan[] | null;
}

/** The element of a list that runs: its 1-based position and the length of the list. */
export interface FragRunList {
    readonly index: number;
    readonly length: number;
}

export interface FragRunCard {
    readonly cls: string;
    readonly binder: string;
    readonly objectId: string;
    readonly frame: boolean;
    readonly fragment: OpsemFragment;
    /** The node where the program is: on the innermost card only. */
    readonly currentNodeId: string | null;
    /** The part that is running: on every card but the innermost. */
    readonly openNodeId: string | null;
    /** The list the open part is, with the element that runs; `null` on a slot. */
    readonly ofList: FragRunList | null;
    /** The nodes of this activation from the initial to where the card is, a path with no repeats. */
    readonly pathNodeIds: readonly string[];
    /** The arcs between consecutive nodes of `pathNodeIds`. */
    readonly takenArcIds: readonly string[];
    /** The piece of program of the object, its contained lists cut to `…`, white space squeezed; `null` without a text. */
    readonly bandText: string | null;
    /** Its place in the parent: `in i.then`, `in c.stmts, 2 of 2`; `frame` for the frame. */
    readonly place: string;
}

/** One open construct as the path names it: `If i` and, but on the innermost, where it runs (`in i.then`, `2 of 2`). */
export interface FragRunStep {
    readonly cls: string;
    readonly binder: string;
    readonly objectId: string;
    readonly part: string | null;
}

export interface FragRun {
    readonly path: readonly FragRunStep[];
    readonly cards: readonly FragRunCard[];
}

/** At most this many cards show; the others stay in the path (R-OPS-79). */
export const FRAG_RUN_CARDS = 3;

interface Owned {
    readonly owner: string;
    readonly feat: string;
    /** Set on an element of a list. */
    readonly list?: FragRunList;
}

interface Model {
    readonly byId: ReadonlyMap<string, TextObject>;
    readonly owner: ReadonlyMap<string, Owned>;
    /** The contained lists of each object: its elements in order. */
    readonly lists: ReadonlyMap<string, readonly (readonly string[])[]>;
}

const models = new WeakMap<readonly TextObject[], WeakMap<TextMetamodel, Model>>();

/** The containment of the model, read once per pair of objects and metamodel. */
function modelOf(mm: TextMetamodel, objects: readonly TextObject[]): Model {
    let byMm = models.get(objects);
    if (!byMm) { byMm = new WeakMap(); models.set(objects, byMm); }
    const known = byMm.get(mm);
    if (known) return known;
    const byId = new Map(objects.map(o => [o.id, o] as const));
    const classes = new Map(mm.classes.map(c => [c.name, c] as const));
    const owner = new Map<string, Owned>();
    const lists = new Map<string, string[][]>();
    for (const o of objects) {
        const c = classes.get(o.cls);
        if (!c) continue;
        for (const f of classFeatures(mm, c)) {
            if (f.kind !== 'containment') continue;
            const v = o.slots[f.name];
            if (typeof v === 'string' && byId.has(v)) owner.set(v, { owner: o.id, feat: f.name });
            else if (Array.isArray(v)) {
                const ids = v.filter((x): x is string => typeof x === 'string' && byId.has(x));
                ids.forEach((id, i) => owner.set(id, { owner: o.id, feat: f.name, list: { index: i + 1, length: ids.length } }));
                if (ids.length > 0) lists.set(o.id, [...(lists.get(o.id) ?? []), ids]);
            }
        }
    }
    const m: Model = { byId, owner, lists };
    byMm.set(mm, m);
    return m;
}

/** Where a pc literal puts the program: done, an object's own position, or the position after one of its parts. */
type Pos = { readonly k: 'done' } | { readonly k: 'at'; readonly id: string; readonly after?: string };

function posOf(trace: FragRunInput['trace'], lit: string | null): Pos | null {
    if (lit === null) return null;
    const c = trace.connectors?.get(lit);
    if (c) return { k: 'at', id: c.id, after: c.slot };
    if (!trace.positions.has(lit)) return null;
    const id = trace.positions.get(lit);
    return id === null || id === undefined ? { k: 'done' } : { k: 'at', id };
}

/** The objects from the frame down to `id`, both included; `null` when `id` is not under the frame. */
function chainOf(m: Model, frame: string, id: string): string[] | null {
    const out = [id];
    let cur = id;
    while (cur !== frame) {
        const o = m.owner.get(cur);
        if (!o || out.length > m.byId.size) return null;
        cur = o.owner;
        out.push(cur);
    }
    return out.reverse();
}

/** The card of an object: the fragment of its class, else of its nearest superclass with one. */
function fragmentOf(mm: TextMetamodel, fragments: readonly OpsemFragment[], cls: string): OpsemFragment | null {
    const own = fragments.find(f => f.cls === cls);
    if (own) return own;
    const c = mm.classes.find(x => x.name === cls);
    if (!c) return null;
    for (const a of classAncestors(mm, c)) {
        const f = fragments.find(g => g.cls === a.name);
        if (f) return f;
    }
    return null;
}

const hasNode = (d: FragRunDrawing, id: string): boolean => d.nodes.some(n => n.id === id);

/** The node of the part `feat`: its slot, else its list; `null` when the card draws neither (a list drawn as places). */
function partNode(d: FragRunDrawing, feat: string): string | null {
    if (hasNode(d, `sub:${feat}`)) return `sub:${feat}`;
    if (hasNode(d, `block:${feat}`)) return `block:${feat}`;
    return null;
}

/** The ids strictly between `from` and `to` on a shortest path of the drawing; `null` when `to` cannot be reached. */
function between(d: FragRunDrawing, from: string, to: string): string[] | null {
    const prev = new Map<string, string>([[from, from]]);
    const queue = [from];
    while (queue.length > 0) {
        const x = queue.shift()!;
        if (x === to) break;
        for (const a of d.arcs) {
            if (a.from !== x || prev.has(a.to)) continue;
            prev.set(a.to, x);
            queue.push(a.to);
        }
    }
    if (!prev.has(to)) return null;
    const out: string[] = [];
    for (let x = prev.get(to)!; x !== from; x = prev.get(x)!) out.push(x);
    return out.reverse();
}

/**
 * The text of an object: its span of the model text, every list it contains, at any depth, cut to `…` (the outermost
 * only), runs of white space as one space. `null` without a text or a span.
 */
function bandTextOf(m: Model, id: string, text: string | null | undefined, spans: readonly ObjectSpan[] | null | undefined): string | null {
    if (!text || !spans) return null;
    const first = new Map<string, ObjectSpan>();
    for (const s of spans) if (!first.has(s.id)) first.set(s.id, s);
    const span = first.get(id);
    if (!span) return null;
    const cut: Array<{ start: number; end: number }> = [];
    const visit = (x: string, depth: number): void => {
        if (depth > m.byId.size) return;
        for (const ids of m.lists.get(x) ?? []) {
            const ss = ids.map(e => first.get(e)).filter((s): s is ObjectSpan => s !== undefined);
            if (ss.length > 0) cut.push({ start: Math.min(...ss.map(s => s.start)), end: Math.max(...ss.map(s => s.end)) });
        }
        for (const [child, o] of m.owner) if (o.owner === x) visit(child, depth + 1);
    };
    visit(id, 0);
    cut.sort((a, b) => a.start - b.start || b.end - a.end);
    let out = '';
    let at = span.start;
    for (const c of cut) {
        if (c.start < at || c.start < span.start || c.end > span.end) continue;
        out += `${text.slice(at, c.start)} … `;
        at = c.end;
    }
    out += text.slice(at, span.end);
    return out.replace(/\s+/g, ' ').trim();
}

/** A text of at most `max` characters, cut in the middle with `…` (`if x = 0 then … end`). */
export function opsemFragRunClip(text: string, max: number): string {
    if (text.length <= max || max < 5) return text;
    const head = Math.ceil((max - 3) / 2);
    const tail = max - 3 - head;
    return `${text.slice(0, head).trimEnd()} … ${text.slice(text.length - tail).trimStart()}`;
}

/** The path as one line: `Block b, 2 of 2 › If i, in i.then › Compound c, 2 of 2 › Assign a`. */
export function opsemFragRunPathText(path: readonly FragRunStep[]): string {
    return path.map(s => `${s.cls} ${s.binder}${s.part ? `, ${s.part}` : ''}`).join(' › ');
}

/**
 * The cards shown, `[from, to)` of the open constructs: the last three, or, after a click on the path, the three that
 * end with the construct clicked (`end`, its index); a click inside the last three is the innermost window.
 */
export function opsemFragRunWindow(length: number, end: number | null): { readonly from: number; readonly to: number } {
    const to = end === null || end >= length - FRAG_RUN_CARDS || end < 0 ? length : end + 1;
    return { from: Math.max(0, to - FRAG_RUN_CARDS), to };
}

/** The run in the fragments at the last step of `pcs`; `null` when the position cannot be mapped on them. */
export function opsemFragRun(input: FragRunInput): FragRun | null {
    const n = input.pcs.length - 1;
    if (n < 0) return null;
    const m = modelOf(input.mm, input.objects);
    const frame = input.trace.object.id;
    const pos = input.pcs.map(p => posOf(input.trace, p));
    const now = pos[n];
    if (!now) return null;
    const chain = now.k === 'done' ? [frame] : chainOf(m, frame, now.id);
    if (!chain) return null;

    const memo = new Map<string, readonly string[] | null>();
    const chainMemo = (id: string): readonly string[] | null => {
        if (!memo.has(id)) memo.set(id, chainOf(m, frame, id));
        return memo.get(id)!;
    };
    /** Whether step `p` is inside the construct `x`: at it, after one of its parts, or in what it contains. */
    const inside = (x: string, p: Pos | null): boolean => {
        if (!p) return false;
        if (p.k === 'done') return x === frame;
        return chainMemo(p.id)?.includes(x) ?? false;
    };
    /** The node of card `x` (drawing `d`) at step `p`. */
    const nodeAt = (x: string, d: FragRunDrawing, p: Pos): string | null => {
        if (p.k === 'done') return d.nodes.find(nd => nd.shape === 'done')?.id ?? null;
        if (p.id === x) {
            if (p.after !== undefined) return hasNode(d, `conn:${p.after}`) ? `conn:${p.after}` : partNode(d, p.after);
            return hasNode(d, 'self') ? 'self' : null;
        }
        const c = chainMemo(p.id);
        const i = c ? c.indexOf(x) : -1;
        const child = c && i >= 0 ? c[i + 1] : undefined;
        const o = child === undefined ? undefined : m.owner.get(child);
        return o ? partNode(d, o.feat) : null;
    };

    const cards: FragRunCard[] = [];
    const path: FragRunStep[] = [];
    for (let j = 0; j < chain.length; j++) {
        const x = chain[j];
        const obj = m.byId.get(x);
        const f = obj ? fragmentOf(input.mm, input.fragments, obj.cls) : null;
        // Rules form, or a card this slice does not draw: no position on it.
        if (!obj || !f || !f.written || f.unsupported?.length) return null;
        const d = input.drawingOf(f);
        const initial = d.nodes.find(nd => nd.shape === 'initial')?.id;
        if (initial === undefined) return null;
        // The activation: the steps since the walk last entered the construct.
        let start = n;
        while (start > 0 && inside(x, pos[start - 1])) start--;
        const walk: string[] = [initial];
        const step = (node: string): void => {
            const i = walk.indexOf(node);
            if (i >= 0) walk.length = i + 1;
            else walk.push(node);
        };
        for (let k = start; k <= n; k++) {
            const node = nodeAt(x, d, pos[k]!);
            if (node === null) return null;
            const last = walk[walk.length - 1];
            if (node === last) continue;
            for (const via of between(d, last, node) ?? []) step(via);
            step(node);
        }
        const taken: string[] = [];
        for (let i = 0; i + 1 < walk.length; i++) {
            const a = d.arcs.find(arc => arc.from === walk[i] && arc.to === walk[i + 1]);
            if (a) taken.push(a.id);
        }
        const innermost = j === chain.length - 1;
        const childOwned = innermost ? undefined : m.owner.get(chain[j + 1]);
        const own = m.owner.get(x);
        const parentBinder = j > 0 ? path[j - 1].binder : '';
        const place = j === 0 ? 'frame'
            : own ? `in ${parentBinder}.${own.feat}${own.list ? `, ${own.list.index} of ${own.list.length}` : ''}` : '';
        const node = walk[walk.length - 1];
        cards.push({
            cls: f.cls, binder: f.binder, objectId: x, frame: j === 0, fragment: f,
            currentNodeId: innermost ? node : null, openNodeId: innermost ? null : node,
            ofList: childOwned?.list && node === `block:${childOwned.feat}` ? childOwned.list : null,
            pathNodeIds: walk, takenArcIds: taken,
            bandText: bandTextOf(m, x, input.modelText, input.spans), place,
        });
        path.push({
            cls: f.cls, binder: f.binder, objectId: x,
            part: childOwned ? (childOwned.list ? `${childOwned.list.index} of ${childOwned.list.length}` : `in ${f.binder}.${childOwned.feat}`) : null,
        });
    }
    return { path, cards };
}
