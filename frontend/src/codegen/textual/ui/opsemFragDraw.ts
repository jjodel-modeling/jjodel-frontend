/**
 * opsemFragDraw: a fragment of `opsemFragments` as the drawing of the Fragments view (P-2026-12-18-1555, slice B1 of
 * discovery P-2026-12-17-2347, design `docs/design/jjsem-fragments-visual/main.html` and `notation.html`). Pure: fragment
 * in, nodes and arcs out, the input of `opsemFragRoute` with what the view draws and selects on top.
 *
 * - The white node (`self`) says what it does: the text of its test; the effects of its one unguarded step (Assign);
 *   else the binder's name. It is left out when no arc touches it (Compound).
 * - A slot of the control class is a grey node `x.f`; a list slot one node with its multiplicity beside it, from the
 *   metamodel's bounds, when its fragment traverses it the usual way (the next of an element is the following one, the
 *   continuation leaves from the last, an arc into the first has its empty twin going where the continuation goes).
 *   Any other traversal draws that slot's places as today (`fallback`), arcs and labels verbatim.
 * - Where two or more steps leave one part, a connector: the part's arc into it carries no label.
 * - Labels: a branch `true` / `false`; a guard `[g]`, `[else]`; effects one per entry; on `x.f ?? T` the two arcs say
 *   `& x.f != null` and `& x.f = null` (R-OPS-74). A wiring `final(x.f) -> T` has no label; a catch keeps its exit's name,
 *   a derived link its attribute (`next`). No rule number: number and line of the text in the tooltip.
 *
 * Keys: the nodes keep those of `opsemFragKey` (`I`, `self`, `sub:f`, `exit:a`, `done`, `ghost:e`; `block:f` for a list
 * drawn as one node, `place:f:p` for its places when it falls back), plus `conn:f` for a connector. The arcs keep those
 * of the old layout: `entry`, `rule:<i>` (index in `f.edges`), `attr:<i>` (index in `f.links`), plus `conn:f:in`.
 */

import type { TextMetamodel } from '../metamodel';
import { opsemFragKey } from '../../../model/opsem/opsemFragments';
import type { OpsemFragAlt, OpsemFragEdge, OpsemFragLink, OpsemFragment } from '../../../model/opsem/opsemFragments';
import { opsemModel } from '../../../model/opsem/opsemModel';
import type { OpsemSpan } from '../../../model/opsem/opsemTypes';
import { opsemFragRoute, opsemFragRouteQuality } from './opsemFragRoute';
import type { FragRouteArc, FragRouteInput, FragRouteKind, FragRouteNode, FragRouteOptions, FragRouteQuality, FragRouteResult } from './opsemFragRoute';

/** What a node is drawn as. `slot` and `list` carry the submachine mark; `place` (a fallback) does not. */
export type FragDrawShape = 'initial' | 'action' | 'slot' | 'list' | 'place' | 'connector' | 'final' | 'exit' | 'done' | 'ghost';

export interface FragDrawNode extends FragRouteNode {
    readonly shape: FragDrawShape;
    /** What the node says: the white node's text, the slot `x.f`, the ghost's expression; `''` for the round ones. */
    readonly text: string;
    readonly tip: string;
    /** Of the white node: what its text is. */
    readonly shows?: 'test' | 'effects' | 'binder';
}

export interface FragDrawArc extends FragRouteArc {
    /** `start`: the implied entry or an `initial` arc; `rule`: a step or a branch; `attr`: a wiring, a catch, a link; `conn`: part to connector. */
    readonly kind: 'start' | 'rule' | 'attr' | 'conn';
    /** What the arc lights with the text and the run: `rule:<n>`, `start:<cls>`, or `null`. */
    readonly hot: string | null;
    readonly tip: string;
    readonly span?: OpsemSpan;
    /** The key a click on the arc selects: the arc itself, or the connector it enters (`conn:f:in`). */
    readonly select: string;
    /** Of a catch: the named exit it carries. */
    readonly exit?: string;
}

export interface FragDrawing extends FragRouteInput {
    readonly nodes: readonly FragDrawNode[];
    readonly arcs: readonly FragDrawArc[];
    /** The list slots drawn as their places, as `x.f`: their traversal is one a single node cannot say. */
    readonly fallback: readonly string[];
    /** Arcs not drawn because a drawn one says them (a list's next, an empty twin), each with the arc that says it. */
    readonly merged: ReadonlyMap<string, string>;
}

/** IBM Plex Mono 13px in a node, as `opsemFragRoute.fixtures.ts` sizes it. */
export const fragDrawTextWidth = (t: string): number => Math.max(108, Math.round(t.length * 7.8 + 32));
/** Round nodes: width and height. Boxes: height. */
export const FRAG_DRAW_SIZE = { initial: 12, final: 26, connector: 20, box: 48, ghost: 40 } as const;

export interface FragDrawOptions {
    /** For the multiplicity of a list slot; without it the note is left out. */
    readonly mm?: TextMetamodel;
    /** The text the fragment comes from, for the line numbers of the tooltips. */
    readonly text?: string;
    /** Width of a node's text box (default `fragDrawTextWidth`). */
    readonly nodeWidth?: (text: string) => number;
    /**
     * The normal end of the text (`opsemFragNormalExit`): on a derived card every other end is drawn as a named exit,
     * with the mark of the Break card. Without it every end of a derived card is a final (P-2026-12-18-2335).
     */
    readonly normalExit?: string;
}

interface Raw {
    readonly id: string;
    from: string;
    to: string;
    readonly e?: OpsemFragEdge;
    readonly l?: OpsemFragLink;
}

const PLACES = ['first', 'element', 'following', 'last'] as const;

const altOf = (a: Raw): OpsemFragAlt | undefined => a.e?.alt ?? a.l?.alt;

/** Two arcs of one rule and branch, or one link attribute: the alternatives of one item. */
const sameItem = (a: Raw, b: Raw): boolean =>
    (a.e !== undefined && b.e !== undefined && a.e.rule === b.e.rule && a.e.test?.branch === b.e.test?.branch)
    || (a.l !== undefined && b.l !== undefined && a.l.attr === b.l.attr);

/** The 1-based line of `offset` in `text`. */
const lineAt = (text: string, offset: number): number => {
    let n = 1;
    for (let i = 0; i < offset && i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
    return n;
};

/**
 * Whether the list `feat` is traversed the usual way; then the arcs it drops (a next into the following element, the
 * element's copy of the last's link, an empty twin) with the arc that says each. `null`: the slot falls back.
 */
function subsume(feat: string, raw: readonly Raw[]): Map<string, string> | null {
    const P = (p: string): string => `place:${feat}:${p}`;
    const places = new Set(PLACES.map(P));
    if (raw.some(a => a.from === P('first') || a.from === P('following') || (a.e !== undefined && a.from === P('element')))) return null;
    const last = raw.filter(a => a.l !== undefined && a.from === P('last'));
    if (raw.some(a => a.from === P('last') && places.has(a.to))) return null;
    const drop = new Map<string, string>();
    const cont = new Set<string>();
    for (const a of raw.filter(x => x.l !== undefined && x.from === P('element'))) {
        const twin = last.find(b => b.l!.attr === a.l!.attr);
        if (!twin) return null;
        if (a.to === P('following')) cont.add(twin.to);
        else if (a.to !== twin.to || places.has(a.to)) return null;
        drop.set(a.id, twin.id);
    }
    // Into the first: an arc with no alternative, or the non-empty one whose empty twin goes where the list ends.
    for (const a of raw) {
        if (drop.has(a.id) || a.to !== P('first')) continue;
        const alt = altOf(a);
        if (!alt || alt.choice !== undefined || alt.feature !== feat || alt.empty) continue;
        const twin = raw.find(b => b !== a && b.from === a.from && !drop.has(b.id) && sameItem(a, b)
            && altOf(b)?.feature === feat && altOf(b)?.empty === true && altOf(b)?.choice === undefined);
        if (!twin) continue;
        if (!cont.has(twin.to) && twin.to !== P('last')) return null;
        drop.set(twin.id, a.id);
    }
    for (const a of raw) if (!drop.has(a.id) && places.has(a.to) && a.to !== P('first')) return null;
    return drop;
}

/**
 * The normal end of a rules text: the exit the most rule steps reach, over all its cards (tiny4: `next`, reached by the
 * steps of Assign, While and For; `break` and `continue` by one rule each). The names of the exits are free (R-OPS-30),
 * so the end is told by the steps, never by a name. `undefined` when no step reaches an exit, or on a tie.
 */
export function opsemFragNormalExit(frags: readonly OpsemFragment[]): string | undefined {
    const count = new Map<string, Set<string>>();
    for (const f of frags) {
        const named = new Set(f.nodes.filter(n => n.kind === 'exit' && n.named !== undefined).map(n => n.key));
        for (const e of f.edges) {
            if (e.rule === null || e.to.k !== 'exit' || named.has(opsemFragKey(e.to))) continue;
            const s = count.get(e.to.attr) ?? new Set<string>();
            s.add(`${f.cls}:${e.rule}`);
            count.set(e.to.attr, s);
        }
    }
    const ranked = [...count].map(([attr, s]) => [attr, s.size] as const).sort((a, b) => b[1] - a[1]);
    return ranked.length && (ranked.length === 1 || ranked[0][1] > ranked[1][1]) ? ranked[0][0] : undefined;
}

/** The multiplicity of the list slot `feat` of `cls`, `lower..upper`, from the metamodel; `undefined` without one. */
function multiplicityOf(mm: TextMetamodel | undefined, cls: string, feat: string): string | undefined {
    if (!mm) return undefined;
    const x = opsemModel(mm, []).features(cls).find(y => y.name === feat);
    if (!x) return undefined;
    const up = x.upper === undefined || x.upper < 0 ? '*' : String(x.upper);
    return `${x.lower ?? 0}..${up}`;
}

/** The drawing of a fragment: nodes and arcs, the input of `opsemFragRoute`, with what the view draws and selects. */
export function opsemFragDrawing(f: OpsemFragment, o: FragDrawOptions = {}): FragDrawing {
    const width = o.nodeWidth ?? fragDrawTextWidth;
    const slot = (feat: string): string => `${f.binder}.${feat}`;
    const raw: Raw[] = [
        ...f.edges.map((e, i): Raw => ({ id: `rule:${i}`, from: opsemFragKey(e.from), to: opsemFragKey(e.to), e })),
        ...f.links.map((l, i): Raw => ({ id: `attr:${i}`, from: opsemFragKey(l.from), to: opsemFragKey(l.to), l })),
    ];
    // Lists: one node when the traversal is the usual one, else their places.
    const merged = new Map<string, string>();
    const fallback: string[] = [];
    const lists = f.nodes.filter(n => n.kind === 'block').map(n => n.key.slice('block:'.length));
    for (const feat of lists) {
        const drop = subsume(feat, raw);
        if (!drop) { fallback.push(feat); continue; }
        for (const [k, v] of drop) merged.set(k, v);
        for (const a of raw) {
            if (a.from.startsWith(`place:${feat}:`)) a.from = `block:${feat}`;
            if (a.to.startsWith(`place:${feat}:`)) a.to = `block:${feat}`;
        }
    }
    const kept = raw.filter(a => !merged.has(a.id));
    const fellBack = (feat: string): boolean => fallback.includes(feat);

    // The white node: its test, the effects of its one step, or its name.
    const tests = (f.tests ?? []).filter(t => kept.some(a => a.e?.test?.key === t.key && a.from === 'self'));
    const outOfSelf = kept.filter(a => a.e !== undefined && a.from === 'self');
    const one = outOfSelf.length === 1 ? outOfSelf[0].e! : null;
    const assign = tests.length === 0 && one && one.guard === '' && !one.test && !one.alt && one.effects.length > 0 ? outOfSelf[0] : null;
    const shows: FragDrawNode['shows'] = tests.length === 1 ? 'test' : assign ? 'effects' : 'binder';
    const selfText = shows === 'test' ? tests[0].test : assign ? assign.e!.effects.join(', ') : f.binder;

    const lineOf = (span: OpsemSpan | undefined): string => (span && o.text !== undefined ? `, line ${lineAt(o.text, span.start)}` : '');
    const ruleText = new Map(f.rules.map(r => [r.rule, r] as const));
    const altLabel = (alt: OpsemFragAlt | undefined): string => (alt && alt.choice === undefined && fellBack(alt.feature) ? `«${alt.empty ? 'empty' : 'non-empty'}»` : '');
    const nullity = (alt: OpsemFragAlt): string => `${slot(alt.feature)} ${alt.empty ? '=' : '!='} null`;

    const arcs: FragDrawArc[] = [];
    if (!f.frame && !f.edges.some(e => e.rule === null && e.from.k === 'entry')) {
        arcs.push({ id: 'entry', from: 'I', to: 'self', kind: 'start', hot: null, tip: `initial of ${f.binder}`, select: 'entry' });
    }
    for (const a of kept) {
        if (a.e) {
            const e = a.e;
            const branch = e.test !== undefined && shows === 'test';
            let guard: string | undefined;
            if (branch) guard = String(e.test!.branch);
            else if (e.guard === 'else') guard = '[else]';
            else if (e.guard) guard = `[${e.guard}]`;
            if (e.alt?.choice !== undefined) {
                const c = nullity(e.alt);
                guard = branch ? `${guard} & ${c}` : e.guard ? `[${e.guard} & ${c}]` : `[${c}]`;
            }
            const extra = altLabel(e.alt);
            if (extra) guard = guard ? `${guard} ${extra}` : extra;
            const effects = a === assign ? [] : e.effects;
            const r = ruleText.get(e.rule);
            const what = e.rule === null ? `start of ${f.cls} ${f.binder}` : `rule ${e.rule}`;
            const tip = `${what}${lineOf(e.span ?? r?.span)}${r?.text ? `: ${r.text}` : ''}`;
            arcs.push({
                id: a.id, from: a.from, to: a.to, kind: e.rule === null ? 'start' : 'rule', hot: e.rule === null ? `start:${f.cls}` : `rule:${e.rule}`,
                tip, select: a.id, ...(guard ? { guard } : {}), ...(effects.length ? { effects } : {}), ...(e.span ? { span: e.span } : {}),
            });
            continue;
        }
        const l = a.l!;
        let guard = !l.caught && l.attr === 'final' ? '' : l.attr;
        if (l.alt?.choice !== undefined) guard = guard ? `${guard} & ${nullity(l.alt)}` : `[${nullity(l.alt)}]`;
        const extra = altLabel(l.alt);
        if (extra) guard = guard ? `${guard} ${extra}` : extra;
        arcs.push({
            id: a.id, from: a.from, to: a.to, kind: 'attr', hot: null, tip: `${l.attr}${lineOf(l.span)}: ${l.via || 'no equation'}`,
            select: a.id, ...(guard ? { guard } : {}), ...(l.caught ? { exit: l.attr } : {}), ...(l.span ? { span: l.span } : {}),
        });
    }

    // Connectors: two or more steps out of one part leave it through one.
    const partOf = (key: string): string | null => {
        const m = /^(?:sub|block):(.+)$/.exec(key) ?? /^place:(.+):last$/.exec(key);
        return m ? m[1] : null;
    };
    const conns: Array<{ key: string; feat: string }> = [];
    const byPart = new Map<string, FragDrawArc[]>();
    for (const a of arcs) if (a.kind === 'rule' && partOf(a.from) !== null) byPart.set(a.from, [...(byPart.get(a.from) ?? []), a]);
    for (const [part, out] of byPart) {
        if (out.length < 2) continue;
        const feat = partOf(part)!;
        const key = `conn:${feat}`;
        conns.push({ key, feat });
        for (const a of out) arcs[arcs.indexOf(a)] = { ...a, from: key };
        arcs.push({ id: `${key}:in`, from: part, to: key, kind: 'conn', hot: null, tip: `final(${slot(feat)}): ${out.length} arcs leave it`, select: key });
    }

    // Nodes.
    const touched = new Set(arcs.flatMap(a => [a.from, a.to]));
    const box = (id: string, kind: FragRouteKind, shape: FragDrawShape, text: string, tip: string, extra: Partial<FragDrawNode> = {}): FragDrawNode =>
        ({ id, kind, shape, text, tip, width: width(text), height: kind === 'ghost' ? FRAG_DRAW_SIZE.ghost : FRAG_DRAW_SIZE.box, ...extra });
    const round = (id: string, kind: FragRouteKind, shape: FragDrawShape, size: number, tip: string, note?: string): FragDrawNode =>
        ({ id, kind, shape, text: '', tip, width: size, height: size, ...(note ? { note } : {}) });
    const nodes: FragDrawNode[] = [];
    for (const n of f.nodes) {
        switch (n.kind) {
            case 'entry': nodes.push(round(n.key, 'initial', 'initial', FRAG_DRAW_SIZE.initial, `initial of ${f.frame ? f.cls : f.binder}`)); break;
            case 'self':
                if (touched.has('self')) nodes.push(box('self', 'action', 'action', selfText, `${f.binder}: ${shows === 'test' ? 'the test' : shows === 'effects' ? 'the step' : 'the position'}`, { shows }));
                break;
            case 'sub': nodes.push(box(n.key, 'part', 'slot', n.label, `${n.label}: a slot of the control class`)); break;
            case 'block': {
                const feat = n.key.slice('block:'.length);
                if (fellBack(feat)) break;
                const note = multiplicityOf(o.mm, f.cls, feat);
                nodes.push(box(n.key, 'part', 'list', n.label, `${n.label}: a list of the control class${note ? `, ${note}` : ''}`, note ? { note } : {}));
                break;
            }
            case 'place': {
                const m = /^place:(.+):(\w+)$/.exec(n.key);
                if (!m || !fellBack(m[1]) || !touched.has(n.key)) break;
                const text = `${slot(m[1])}.${m[2]}`;
                nodes.push(box(n.key, 'part', 'place', text, `${text}: drawn as its places, the fragment traverses ${slot(m[1])} in its own way`));
                break;
            }
            case 'exit':
                nodes.push(n.named !== undefined
                    ? round(n.key, 'final', 'exit', FRAG_DRAW_SIZE.final, `exit ${n.named}: raised here, caught by a fragment that contains ${f.binder}`, n.named)
                    // P-2026-12-18-2335: on a derived card an end other than the normal one is a named exit.
                    : !f.written && o.normalExit !== undefined && n.label !== o.normalExit
                        ? round(n.key, 'final', 'exit', FRAG_DRAW_SIZE.final, `exit ${n.label}: wired by the fragment that contains ${f.binder}`, n.label)
                        : round(n.key, 'final', 'final', FRAG_DRAW_SIZE.final, `final of ${f.binder}`));
                break;
            case 'done': nodes.push(round(n.key, 'final', 'done', FRAG_DRAW_SIZE.final, 'done: the run ends', 'done')); break;
            case 'ghost': nodes.push(box(n.key, 'ghost', 'ghost', n.label, `${n.label}: decided per object`)); break;
            default: break; // choice: not drawn, its two arcs say it
        }
    }
    for (const c of conns) nodes.push(round(c.key, 'connector', 'connector', FRAG_DRAW_SIZE.connector, `final(${slot(c.feat)})`));
    return { nodes, arcs, fallback: fallback.map(slot), merged };
}

// ── routing ──────────────────────────────────────────────────────────────────
//
// The router's quality function reads a node id up to its first `:` (`portsOff`), and the keys of a drawing have one:
// the router gets ids by position (`n007`, `a003`), the result comes back with the keys.

const pad = (p: string, i: number): string => `${p}${String(i).padStart(3, '0')}`;

function encode(r: FragRouteResult, ids: ReadonlyMap<string, string>): FragRouteResult {
    return {
        ...r,
        nodes: r.nodes.map(n => ({ ...n, id: ids.get(n.id) ?? n.id })),
        arcs: r.arcs.map(a => ({ ...a, id: ids.get(a.id) ?? a.id, from: ids.get(a.from) ?? a.from, to: ids.get(a.to) ?? a.to })),
    };
}

/** `opsemFragRoute` of a drawing, with the drawing's keys on the result. */
export function opsemFragDrawRoute(d: FragRouteInput, options: FragRouteOptions = {}): FragRouteResult {
    const to = new Map<string, string>(); const back = new Map<string, string>();
    d.nodes.forEach((n, i) => { to.set(n.id, pad('n', i)); back.set(pad('n', i), n.id); });
    d.arcs.forEach((a, i) => { to.set(a.id, pad('a', i)); back.set(pad('a', i), a.id); });
    const r = opsemFragRoute({
        nodes: d.nodes.map(n => ({ id: to.get(n.id)!, kind: n.kind, width: n.width, height: n.height, ...(n.note ? { note: n.note } : {}) })),
        arcs: d.arcs.map(a => ({ id: to.get(a.id)!, from: to.get(a.from)!, to: to.get(a.to)!, ...(a.guard ? { guard: a.guard } : {}), ...(a.effects ? { effects: a.effects } : {}) })),
    }, options);
    return encode(r, back);
}

/** `opsemFragRouteQuality` of a result of `opsemFragDrawRoute`. */
export function opsemFragDrawQuality(r: FragRouteResult): FragRouteQuality {
    const ids = new Map<string, string>();
    r.nodes.forEach((n, i) => ids.set(n.id, pad('n', i)));
    r.arcs.forEach((a, i) => ids.set(a.id, pad('a', i)));
    return opsemFragRouteQuality(encode(r, ids));
}

/** The defects that count for a card: crossings, overlaps, lines through nodes, labels on lines, nodes, labels, nodes on nodes. */
export function opsemFragDrawDefects(q: FragRouteQuality): number {
    return q.crossings + q.overlaps + q.linesThroughNodes + q.labelsOnLines + q.labelsOnNodes + q.labelsOnLabels + q.nodeOverlaps;
}

// ── drawing an arc ───────────────────────────────────────────────────────────

/** The length of an arrowhead along its arc and its half-width (as `HEAD_LEN`, `HEAD_HALF` of the old layout). */
const HEAD = 9;
const HALF = 4.5;
const num = (n: number): string => String(Math.round(n * 100) / 100);
/** The radius of a bend (P-2026-12-20-0140); never more than half of the shorter of its two segments. */
const BEND = 6;

/**
 * An orthogonal polyline of the router as SVG: the line up to the base of its head, and the open head on the last
 * segment (two strokes meeting at the tip, never filled). Pure.
 *
 * Each bend is rounded (P-2026-12-20-0140): an arc of radius `BEND` when square, else a quadratic curve with its
 * control on the corner, starting and ending r px from the corner, r at most half of either segment, so two bends
 * never overlap, and on the last segment at most what leaves `HEAD` straight under the head. A repeated point, or a
 * point in line with its neighbours, is drawn as before (`L`). The points, and so the head, do not change.
 */
export function opsemFragPolyline(points: readonly { readonly x: number; readonly y: number }[]): { readonly line: string; readonly head: string } {
    if (points.length < 2) return { line: '', head: '' };
    const tip = points[points.length - 1];
    const prev = points[points.length - 2];
    const len = Math.hypot(tip.x - prev.x, tip.y - prev.y) || 1;
    const ux = (tip.x - prev.x) / len, uy = (tip.y - prev.y) / len;
    const parts = [`M ${num(points[0].x)} ${num(points[0].y)}`];
    let at = `${num(points[0].x)} ${num(points[0].y)}`;
    const to = (cmd: string, x: number, y: number) => { const xy = `${num(x)} ${num(y)}`; parts.push(`${cmd} ${xy}`); at = xy; };
    for (let i = 1; i < points.length - 1; i++) {
        const a = points[i - 1], p = points[i], b = points[i + 1];
        const l1 = Math.hypot(p.x - a.x, p.y - a.y), l2 = Math.hypot(b.x - p.x, b.y - p.y);
        const r = Math.min(BEND, l1 / 2, l2 / 2, i === points.length - 2 ? l2 - HEAD : Infinity);
        const ix = (p.x - a.x) / l1, iy = (p.y - a.y) / l1, ox = (b.x - p.x) / l2, oy = (b.y - p.y) / l2;
        const cross = ix * oy - iy * ox, dot = ix * ox + iy * oy;
        if (!(r > 0.01) || Math.abs(cross) < 1e-9) { to('L', p.x, p.y); continue; }
        const sx = p.x - r * ix, sy = p.y - r * iy, ex = p.x + r * ox, ey = p.y + r * oy;
        if (`${num(sx)} ${num(sy)}` !== at) to('L', sx, sy);
        if (Math.abs(dot) < 1e-9) to(`A ${num(r)} ${num(r)} 0 0 ${cross > 0 ? 1 : 0}`, ex, ey);
        else to(`Q ${num(p.x)} ${num(p.y)}`, ex, ey);
    }
    to('L', tip.x, tip.y);
    const line = parts.join(' ');
    const bx = tip.x - HEAD * ux, by = tip.y - HEAD * uy;
    const head = `M ${num(bx - HALF * uy)} ${num(by + HALF * ux)} L ${num(tip.x)} ${num(tip.y)} L ${num(bx + HALF * uy)} ${num(by - HALF * ux)}`;
    return { line, head };
}
