/**
 * OpsemGraphView: the Model view of a JjSem semantics on the tab's model (R-OPS-13..19, P-2026-12-10-2045). A
 * read-only SVG laid out with dagre (R-OPS-17), loaded lazily by the Semantics editor (TextualTab.tsx), so dagre never
 * enters the main chunk through it. One node per position plus `done`; a solid edge per rule instance labelled with
 * its instantiated residue, the source guard in the tooltip (R-OPS-19); a dashed edge per position-valued attribute,
 * hidden where a solid edge goes the same way (R-OPS-14, R-OPS-15). The run follows from `getSimOlText` on the shown
 * step: the current position in the canvas accent, the store beside the graph.
 *
 * OpsemFragmentsView, in the same module so dagre stays behind the one lazy import: the Fragments view, one card per
 * fragment of `opsemFragments` (P-2026-12-10-2351). Both views lay out through `place` on a neutral input.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import dagre from '@dagrejs/dagre';
import type { TextMetamodel, TextObject } from '../metamodel';
import { compileOpsem, OPSEM_DONE, opsemPositionName } from '../../../model/opsem/opsemCompile';
import { opsemGraph } from '../../../model/opsem/opsemGraph';
import type { OpsemGraph, OpsemGraphEdge } from '../../../model/opsem/opsemGraph';
import { parseOpsem } from '../../../model/opsem/opsemParse';
import { checkOpsem } from '../../../model/opsem/opsemCheck';
import { opsemFragKey, opsemFragments } from '../../../model/opsem/opsemFragments';
import type { OpsemFragment, OpsemFragments, OpsemFragNode } from '../../../model/opsem/opsemFragments';
import type { OpsemSpan } from '../../../model/opsem/opsemTypes';
import { getSimOlText, useSimVersion } from '../../../components/editor-v2/sim/simRunState';
import { olPositionLabel } from '../../../components/editor-v2/sim/simOlRuns';
import './OpsemGraphView.scss';

export interface OpsemGraphViewProps {
    /** The semantics text the view draws (R-OPS-16: the draft while no run lives, the stored text while one does). */
    readonly text: string;
    readonly mm: TextMetamodel;
    readonly objects: readonly TextObject[];
    /** The model whose run the view follows. */
    readonly modelId: string;
    /** An offset of the editor's text under the caret or the pointer; `null` when none, or when the editor shows another text. */
    readonly focusOffset: number | null;
    /** The span of the rule of the hovered edge, for the editor to mark; `null` on leave. */
    readonly onHoverSpan: (span: OpsemSpan | null) => void;
}

const NODE_H = 30;
/** Padding of the fitted graph inside its canvas, in screen pixels. */
const FIT_PAD = 16;
/** The wheel zoom range; the fit itself never goes below 1 (labels stay at their natural size). */
const ZOOM_MIN = 0.25;
const ZOOM_MAX = 4;

interface ViewBox { readonly s: number; readonly tx: number; readonly ty: number }

/**
 * The graph fitted to the canvas height, never below 1 for the height, and always capped by the width, so no position
 * and no label starts out of sight (P-2026-12-10-2350: the floor of 1 let a graph wider than the canvas overflow,
 * centred, and cut the leftmost label). A graph taller than the canvas at 1 overflows downwards and the user pans.
 */
function fitTo(canvas: { width: number; height: number }, graph: { width: number; height: number }): ViewBox {
    const byWidth = (canvas.width - 2 * FIT_PAD) / graph.width;
    const s = Math.max(ZOOM_MIN, Math.min(byWidth, Math.max(1, (canvas.height - 2 * FIT_PAD) / graph.height)));
    return { s, tx: (canvas.width - graph.width * s) / 2, ty: FIT_PAD };
}
/** The width of a character where the label's font cannot be measured (no DOM); node boxes keep it as their size. */
const CHAR_W = 7;
const LINE_H = 14;
/** The gap between an edge and the label beside it, and the padding of a label's box around its measured text. */
const LABEL_OFFSET = 6;
const LABEL_PAD = 6;

interface LabelLine { readonly text: string; readonly write: boolean }

/**
 * The rendered widths of `lines` in the label's computed font: one hidden SVG with the classes the view draws them
 * with, so the font size, family and the italic of the writes are the stylesheet's (P-2026-12-10-2350, measured
 * 6.6 px a character in IBM Plex Mono at 11 px against the 7 px the layout used to reserve).
 */
function measureLines(lines: readonly LabelLine[]): number[] {
    if (typeof document === 'undefined' || !document.body || lines.length === 0) return lines.map(l => l.text.length * CHAR_W);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'opsem-graph__svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.style.left = '-10000px';
    svg.style.visibility = 'hidden';
    const texts = lines.map(l => {
        const t = document.createElementNS(NS, 'text');
        t.setAttribute('class', 'opsem-graph__label');
        const span = document.createElementNS(NS, 'tspan');
        if (l.write) span.setAttribute('class', 'opsem-graph__label-write');
        span.textContent = l.text;
        t.appendChild(span);
        svg.appendChild(t);
        return t;
    });
    document.body.appendChild(svg);
    const widths = texts.map((t, i) => (typeof t.getComputedTextLength === 'function' ? t.getComputedTextLength() : 0) || lines[i].text.length * CHAR_W);
    svg.remove();
    return widths;
}

interface Box { readonly x: number; readonly y: number; readonly w: number; readonly h: number }

/**
 * The neutral input of the layout (P-2026-12-10-2351): the Model view and the Fragments view both map their graphs
 * into it, so the dagre code is one. A node with no size gets the Model view's box for its label; a node with a
 * `parent` is laid out inside that node's box (a dagre compound; the parent has no edges of its own).
 */
interface LayoutNode { readonly key: string; readonly label: string; readonly ghost?: boolean; readonly parent?: string; readonly width?: number; readonly height?: number }
interface LayoutEdge<E> { readonly key: string; readonly from: string; readonly to: string; readonly lines: readonly LabelLine[]; readonly data: E }
interface LayoutInput<E> { readonly nodes: readonly LayoutNode[]; readonly edges: readonly LayoutEdge<E>[]; readonly start?: string | null }

interface PlacedEdge<E> { readonly key: string; readonly points: readonly { x: number; y: number }[]; readonly label: Box | null; readonly lines: readonly LabelLine[]; readonly data?: E }
interface Placed<E> {
    readonly nodes: ReadonlyMap<string, Box & { readonly label: string; readonly ghost: boolean }>;
    readonly edges: readonly PlacedEdge<E>[];
    readonly width: number;
    readonly height: number;
}

const START = '__start';

type ModelEdgeData = { readonly edge?: OpsemGraphEdge; readonly attr?: string };
type Built = { readonly error: string } | { readonly graph: OpsemGraph; readonly label: (lit: string) => string };

/** The Model view's graph as the layout's input: ghosts for the unknown ends, the residue then the writes as label lines. */
function modelLayout(graph: OpsemGraph, label: (lit: string) => string): LayoutInput<ModelEdgeData> {
    const nodes = new Map<string, LayoutNode>();
    const addNode = (key: string, text: string, ghost: boolean): void => {
        if (!nodes.has(key)) nodes.set(key, { key, label: text, ghost });
    };
    for (const n of graph.nodes) addNode(n.lit, label(n.lit), false);
    const edges: LayoutEdge<ModelEdgeData>[] = [];
    for (const e of graph.edges) {
        const from = e.from ?? `?from:${e.operation}`;
        const to = e.to ?? `?to:${e.operation}`;
        if (e.from === null) addNode(from, '?', true);
        if (e.to === null) addNode(to, '?', true);
        edges.push({ key: e.operation, from, to, lines: [...(e.residue ? [e.residue] : []), ...e.writes].map((text, i) => ({ text, write: i > 0 || !e.residue })), data: { edge: e } });
    }
    for (const l of graph.links) if (!l.hidden) edges.push({ key: `${l.attr}:${l.from}`, from: l.from, to: l.to, lines: [{ text: l.attr, write: false }], data: { attr: l.attr } });
    return { nodes: [...nodes.values()], edges, start: graph.start };
}

/** The layout: dagre top to bottom, edge labels as dagre's label boxes. */
function place<E>(input: LayoutInput<E>): Placed<E> {
    const names = new Map<string, LayoutNode>();
    for (const n of input.nodes) if (!names.has(n.key)) names.set(n.key, n);
    const compound = input.nodes.some(n => n.parent !== undefined);

    // Every label beside its edge, on its right (P-2026-12-10-2350): dagre reserves the label's measured box plus the
    // offset in the label's rank, and the edge runs along the left side of that box, never through the text.
    const pending = input.edges.map(e => ({ ...e, width: 0, height: 0 }));
    const widths = measureLines(pending.flatMap(p => p.lines));
    let at = 0;
    for (const p of pending) {
        const w = widths.slice(at, at + p.lines.length);
        at += p.lines.length;
        p.width = w.length ? Math.ceil(Math.max(...w)) + 2 * LABEL_PAD : 0;
        p.height = p.lines.length * LINE_H + (p.lines.length ? 4 : 0);
    }

    const layout = (offsetOf: (key: string) => number) => {
        const g = new dagre.graphlib.Graph({ multigraph: true, compound });
        g.setGraph({ rankdir: 'TB', nodesep: 40, ranksep: 46, edgesep: 16, marginx: 16, marginy: 16 });
        g.setDefaultEdgeLabel(() => ({}));
        for (const [key, n] of names) g.setNode(key, { width: n.width ?? Math.max(56, n.label.length * CHAR_W + 24), height: n.height ?? NODE_H });
        for (const [key, n] of names) if (n.parent !== undefined && names.has(n.parent)) g.setParent(key, n.parent);
        if (input.start) { g.setNode(START, { width: 10, height: 10 }); g.setEdge(START, input.start, { minlen: 1 }, START); }
        for (const p of pending) {
            g.setEdge(p.from, p.to, p.lines.length
                ? { width: p.width, height: p.height, labelpos: 'r', labeloffset: offsetOf(p.key) }
                : { width: 0, height: 0 }, p.key);
        }
        dagre.layout(g);
        return g;
    };
    // A straight run through the label's point still enters the box beside it when the edge is slanted: the second
    // layout widens each label's gap by the run of its edge over half the label's height, read off the first layout's
    // tangent at the label (the tangent `pathOf` draws there).
    const first = layout(() => LABEL_OFFSET);
    const gap = new Map<string, number>();
    for (const ref of first.edges()) {
        const d = first.edge(ref) as { points?: { x: number; y: number }[]; y?: number; height?: number };
        const pts = d.points ?? [];
        if (d.y === undefined || pts.length < 3) continue;
        let i = 0;
        for (let j = 1; j < pts.length; j++) if (Math.abs(pts[j].y - d.y) < Math.abs(pts[i].y - d.y)) i = j;
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        const slope = b.y === a.y ? 0 : Math.abs((b.x - a.x) / (b.y - a.y));
        gap.set(ref.name ?? '', Math.ceil(LABEL_OFFSET + slope * (d.height ?? 0) / 2));
    }
    const g = layout(key => gap.get(key) ?? LABEL_OFFSET);

    const nodes = new Map<string, Box & { label: string; ghost: boolean }>();
    for (const [key, n] of names) {
        const d = g.node(key);
        nodes.set(key, { x: d.x, y: d.y, w: d.width, h: d.height, label: n.label, ghost: n.ghost ?? false });
    }
    const byKey = new Map(pending.map(p => [p.key, p]));
    const edges = g.edges().map((ref): PlacedEdge<E> => {
        const d = g.edge(ref) as { points?: { x: number; y: number }[]; x?: number; y?: number; width?: number; height?: number };
        const key = ref.name ?? '';
        const p = byKey.get(key);
        const lines = p?.lines ?? [];
        const hasLabel = lines.length > 0 && d.x !== undefined && d.y !== undefined;
        return {
            key, points: d.points ?? [], lines,
            label: hasLabel ? { x: d.x!, y: d.y!, w: d.width ?? 0, h: d.height ?? 0 } : null,
            ...(p ? { data: p.data } : {}),
        };
    });
    const gg = g.graph() as { width?: number; height?: number };
    return { nodes, edges, width: gg.width ?? 0, height: gg.height ?? 0 };
}

/**
 * A smooth path through every one of dagre's points (Catmull-Rom as cubic segments), so the curve stays in the
 * corridor dagre routed beside the labels. The quadratic smoothing it replaces used the inner points as control points
 * only and cut the corners, under a neighbour's label (P-2026-12-10-2350).
 */
function pathOf(points: readonly { x: number; y: number }[]): string {
    if (points.length === 0) return '';
    const p = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
        const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2);
        d += ` C ${b.x + (c.x - a.x) / 6} ${b.y + (c.y - a.y) / 6} ${c.x - (e.x - b.x) / 6} ${c.y - (e.y - b.y) / 6} ${c.x} ${c.y}`;
    }
    return d;
}

export function OpsemGraphView({ text, mm, objects, modelId, focusOffset, onHoverSpan }: OpsemGraphViewProps) {
    useSimVersion();
    const [hovered, setHovered] = useState<string | null>(null);
    const canvasRef = useRef<HTMLDivElement | null>(null);
    const [box, setBox] = useState<ViewBox | null>(null);
    // Once the user zooms or pans, a resize no longer refits; Fit does.
    const movedRef = useRef(false);
    const dragRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);

    const built = useMemo((): Built => {
        const parsed = parseOpsem(text);
        if (parsed.errors.length > 0) return { error: `The semantics has ${parsed.errors.length} syntax error${parsed.errors.length === 1 ? '' : 's'}: see Problems.` };
        const result = compileOpsem(parsed.spec, mm, objects);
        const graph = opsemGraph(result, parsed.spec, text);
        if (!graph || !result.trace) {
            const n = result.diagnostics.filter(d => d.severity === 'error').length;
            return { error: `The semantics does not compile on this model (${n} error${n === 1 ? '' : 's'}): see Problems.` };
        }
        const classOf = new Map(objects.map(o => [o.id, o.cls]));
        const trace = result.trace;
        return { graph, label: (lit: string) => olPositionLabel({ trace, classOf }, lit) };
    }, [text, mm, objects]);

    // Label boxes are measured in the label's font: lay out again once the web fonts have loaded.
    const [fontsLoaded, setFontsLoaded] = useState(0);
    useEffect(() => {
        let live = true;
        document.fonts?.ready.then(() => { if (live) setFontsLoaded(n => n + 1); }).catch(() => {});
        return () => { live = false; };
    }, []);
    const placed = useMemo(() => ('graph' in built ? place(modelLayout(built.graph, built.label)) : null), [built, fontsLoaded]);
    const refit = useCallback((): void => {
        const el = canvasRef.current;
        if (!el || !placed) return;
        movedRef.current = false;
        setBox(fitTo({ width: el.clientWidth, height: el.clientHeight }, placed));
    }, [placed]);

    // Fit on a new layout and on every resize of the canvas, until the user moves the view.
    useEffect(() => {
        const el = canvasRef.current;
        if (!el) return;
        refit();
        const observer = new ResizeObserver(() => { if (!movedRef.current) refit(); });
        observer.observe(el);
        return () => observer.disconnect();
    }, [refit]);

    // Wheel zoom about the pointer; a native listener, since React's wheel listener is passive and cannot prevent the scroll.
    useEffect(() => {
        const el = canvasRef.current;
        if (!el) return;
        const onWheel = (ev: WheelEvent): void => {
            ev.preventDefault();
            const r = el.getBoundingClientRect();
            const px = ev.clientX - r.left;
            const py = ev.clientY - r.top;
            movedRef.current = true;
            setBox(b => {
                if (!b) return b;
                const s = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, b.s * Math.exp(-ev.deltaY * 0.0015)));
                return { s, tx: px - (px - b.tx) * s / b.s, ty: py - (py - b.ty) * s / b.s };
            });
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
    }, [placed]);

    const onPointerDown = (ev: ReactPointerEvent<HTMLDivElement>): void => {
        if (ev.button !== 0 || !box || (ev.target as Element).closest('.opsem-graph__fit')) return;
        dragRef.current = { x: ev.clientX, y: ev.clientY, tx: box.tx, ty: box.ty };
        ev.currentTarget.setPointerCapture(ev.pointerId);
    };
    const onPointerMove = (ev: ReactPointerEvent<HTMLDivElement>): void => {
        const d = dragRef.current;
        if (!d) return;
        movedRef.current = true;
        setBox(b => (b ? { ...b, tx: d.tx + ev.clientX - d.x, ty: d.ty + ev.clientY - d.y } : b));
    };
    const onPointerUp = (ev: ReactPointerEvent<HTMLDivElement>): void => {
        dragRef.current = null;
        if (ev.currentTarget.hasPointerCapture(ev.pointerId)) ev.currentTarget.releasePointerCapture(ev.pointerId);
    };

    if (!('graph' in built) || !placed) {
        return (
            <div className="opsem-graph opsem-graph--empty" role="status">
                <i className="bi bi-diagram-3" aria-hidden="true" />
                {'error' in built ? built.error : null}
            </div>
        );
    }

    const run = getSimOlText(modelId);
    const currentLit = run ? (run.current === null ? OPSEM_DONE : opsemPositionName(run.current)) : null;
    const focusRule = focusOffset === null ? null : built.graph.edges.find(e => e.span && e.span.start <= focusOffset && focusOffset < e.span.end)?.rule ?? null;
    const enter = (key: string, edge?: OpsemGraphEdge): void => { setHovered(key); onHoverSpan(edge?.span ?? null); };
    const leave = (): void => { setHovered(null); onHoverSpan(null); };
    const labelOf = built.label;
    const tipOf = (e: PlacedEdge<ModelEdgeData>): string => (e.data?.edge
        ? `rule ${e.data.edge.rule} on ${labelOf(e.data.edge.from ?? '?')}: ${e.data.edge.guard ?? e.data.edge.residue}${e.data.edge.writes.length ? `\n${e.data.edge.writes.join(', ')}` : ''}`
        : e.data?.attr ? `${e.data.attr}: structure, not a step` : 'start');

    return (
        <div className="opsem-graph">
            <div className="opsem-graph__canvas" ref={canvasRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
                 onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onDoubleClick={refit}>
                <button type="button" className="opsem-graph__fit" onClick={refit} title="Fit the graph to the height of the view (double-click does the same)">
                    <i className="bi bi-arrows-fullscreen" aria-hidden="true" />
                    Fit
                </button>
                {/* Fitted to the height, scale at least 1; wheel zooms about the pointer, drag pans. */}
                <svg className="opsem-graph__svg" width="100%" height="100%"
                     role="img" aria-label="Model view: the positions the program counter walks">
                    <defs>
                        <marker id="opsem-graph-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                            <path d="M 0 0 L 10 5 L 0 10 z" className="opsem-graph__arrow" />
                        </marker>
                        <marker id="opsem-graph-arrow-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                            <path d="M 0 0 L 10 5 L 0 10 z" className="opsem-graph__arrow opsem-graph__arrow--on" />
                        </marker>
                    </defs>
                    <g className="opsem-graph__world" transform={box ? `translate(${box.tx} ${box.ty}) scale(${box.s})` : undefined}
                       visibility={box ? undefined : 'hidden'}>
                    {placed.edges.map(e => {
                        const edge = e.data?.edge;
                        const on = e.key === hovered || (edge !== undefined && edge.rule === focusRule);
                        const kind = e.key === START ? 'start' : edge ? 'rule' : 'attr';
                        return (
                            <g key={e.key} data-edge={e.key} className={`opsem-graph__edge opsem-graph__edge--${kind}` + (on ? ' opsem-graph__edge--on' : '')}
                               onMouseEnter={() => enter(e.key, edge)} onMouseLeave={leave}>
                                <title>{tipOf(e)}</title>
                                <path d={pathOf(e.points)} className="opsem-graph__hit" />
                                <path d={pathOf(e.points)} className="opsem-graph__line" markerEnd={`url(#opsem-graph-arrow${on ? '-on' : ''})`} />
                            </g>
                        );
                    })}
                    {/* The labels over every path, each in its halo, so a line that still passes under one stays behind it. */}
                    {placed.edges.map(e => {
                        if (!e.label) return null;
                        const edge = e.data?.edge;
                        const on = e.key === hovered || (edge !== undefined && edge.rule === focusRule);
                        const kind = edge ? 'rule' : 'attr';
                        return (
                            <g key={`label:${e.key}`} data-edge={e.key} className={`opsem-graph__tag opsem-graph__tag--${kind}` + (on ? ' opsem-graph__tag--on' : '')}
                               onMouseEnter={() => enter(e.key, edge)} onMouseLeave={leave}>
                                <title>{tipOf(e)}</title>
                                <text className="opsem-graph__label" x={e.label.x} y={e.label.y - e.label.h / 2 + LINE_H - 1} textAnchor="middle">
                                    {e.lines.map((line, i) => (
                                        <tspan key={i} x={e.label!.x} dy={i === 0 ? 0 : LINE_H}
                                               className={line.write ? 'opsem-graph__label-write' : undefined}>{line.text}</tspan>
                                    ))}
                                </text>
                            </g>
                        );
                    })}
                    {[...placed.nodes].map(([key, n]) => {
                        const current = key === currentLit;
                        const done = key === OPSEM_DONE;
                        return (
                            <g key={key} className={'opsem-graph__node' + (n.ghost ? ' opsem-graph__node--ghost' : '') + (done ? ' opsem-graph__node--done' : '')
                                + (current ? ' opsem-graph__node--current' : '')}>
                                <title>{n.ghost ? 'The guard tests no single position: the source is unknown' : done ? 'done: the run terminates here' : `${n.label} (${built.graph.nodes.find(x => x.lit === key)?.id ?? ''})`}</title>
                                <rect x={n.x - n.w / 2} y={n.y - n.h / 2} width={n.w} height={n.h} rx={done ? n.h / 2 : 6} />
                                <text x={n.x} y={n.y + 4} textAnchor="middle">{n.label}</text>
                            </g>
                        );
                    })}
                    {built.graph.start && placed.edges.some(e => e.key === START) && (() => {
                        const p = placed.edges.find(e => e.key === START)!.points[0];
                        return p ? <circle className="opsem-graph__start" cx={p.x} cy={p.y} r={4} /> : null;
                    })()}
                    </g>
                </svg>
            </div>
            <aside className="opsem-graph__store" aria-label="Store of the run">
                <header className="opsem-graph__store-head">
                    {run ? <>At <strong>{currentLit ? labelOf(currentLit) : ''}</strong></> : 'No run'}
                </header>
                {run ? (
                    <ul className="opsem-graph__store-list">
                        {run.values.map(v => (
                            <li key={v.attr} className={'opsem-graph__store-row' + (v.changed ? ' opsem-graph__store-row--changed' : '')}>
                                <span className="opsem-graph__store-name">{v.attr}</span>
                                <span className="opsem-graph__store-value">{v.value === null ? '?' : String(v.value)}</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="opsem-graph__store-hint">Start a run of this model to follow it here.</p>
                )}
            </aside>
        </div>
    );
}

// ── the Fragments view (P-2026-12-10-2351) ───────────────────────────────────

export interface OpsemFragmentsViewProps {
    /** The semantics text the view draws: the one the Model view gets (R-OPS-16). No model is needed. */
    readonly text: string;
    readonly mm: TextMetamodel;
    /** An offset of the editor's text under the caret or the pointer; `null` when none, or when the editor shows another text. */
    readonly focusOffset: number | null;
    /** The span of the rule of the hovered edge or rule line, for the editor to mark; `null` on leave. */
    readonly onHoverSpan: (span: OpsemSpan | null) => void;
}

/** The numeral of a rule, as on its solid edges and its line (R-OPS-24): the rule's number in the whole text. */
function ruleNumeral(rule: number): string {
    return rule >= 1 && rule <= 20 ? String.fromCodePoint(0x2460 + rule - 1) : `(${rule})`;
}

/** What a solid edge or a rule line lights: its rule, or the start declaration of its frame. */
const hotOf = (cls: string, rule: number | null): string => (rule === null ? `start:${cls}` : `rule:${rule}`);

interface FragEdgeData {
    readonly kind: 'start' | 'rule' | 'attr';
    /** The key of the node the edge enters. */
    readonly to: string;
    readonly hot: string | null;
    readonly span?: OpsemSpan;
    readonly tip: string;
}

const EXIT_R = 10;
const ENTRY_R = 5;

/** A fragment as the layout's input: I and the exit sized as circles, the places inside their block. */
function fragmentLayout(f: OpsemFragment): { readonly input: LayoutInput<FragEdgeData>; readonly kinds: ReadonlyMap<string, OpsemFragNode> } {
    const kinds = new Map(f.nodes.map(n => [n.key, n]));
    const nodes: LayoutNode[] = f.nodes.map(n => {
        switch (n.kind) {
            case 'entry': return { key: n.key, label: '', width: 2 * ENTRY_R + 2, height: 2 * ENTRY_R + 2 };
            case 'block': return { key: n.key, label: `${n.label} «list»` };
            case 'exit': return { key: n.key, label: n.label, width: Math.max(2 * EXIT_R + 4, n.label.length * CHAR_W + 8), height: 2 * EXIT_R + LINE_H + 4 };
            case 'ghost': return { key: n.key, label: n.label, ghost: true };
            default: return { key: n.key, label: n.label, ...(n.parent ? { parent: n.parent } : {}) };
        }
    });
    const edges: LayoutEdge<FragEdgeData>[] = [];
    if (!f.frame) edges.push({ key: 'entry', from: 'I', to: 'self', lines: [], data: { kind: 'start', to: 'self', hot: null, tip: `entry of ${f.binder}` } });
    f.edges.forEach((e, i) => {
        const alt = e.alt ? `«${e.alt.empty ? 'empty' : 'non-empty'}»` : '';
        const head = [e.rule === null ? '' : ruleNumeral(e.rule), e.guard, alt].filter(Boolean).join(' ');
        const lines: LabelLine[] = [...(head ? [{ text: head, write: false }] : []), ...(e.effects.length ? [{ text: e.effects.join(', '), write: true }] : [])];
        const what = e.rule === null ? `start of ${f.cls} ${f.binder}` : `rule ${e.rule} on ${f.binder}`;
        const tip = `${what}${e.guard ? `: ${e.guard}` : ''}${alt ? ` ${alt}` : ''}${e.effects.length ? `\n${e.effects.join(', ')}` : ''}`;
        edges.push({ key: `rule:${i}`, from: opsemFragKey(e.from), to: opsemFragKey(e.to), lines,
            data: { kind: 'rule', to: opsemFragKey(e.to), hot: hotOf(f.cls, e.rule), tip, ...(e.span ? { span: e.span } : {}) } });
    });
    f.links.forEach((l, i) => {
        const alt = l.alt ? ` «${l.alt.empty ? 'empty' : 'non-empty'}»` : '';
        edges.push({ key: `attr:${i}`, from: opsemFragKey(l.from), to: opsemFragKey(l.to), lines: [{ text: `${l.attr}${alt}`, write: false }],
            data: { kind: 'attr', to: opsemFragKey(l.to), hot: null, tip: `${l.attr}: ${l.via || 'no equation'}` } });
    });
    return { input: { nodes, edges }, kinds };
}

interface FragmentCardProps {
    readonly fragment: OpsemFragment;
    readonly fontsLoaded: number;
    readonly hot: string | null;
    readonly onHot: (hot: string | null, span: OpsemSpan | null) => void;
}

/** One fragment: its head, its graph at natural size, the rule lines it comes from (R-OPS-24). */
function FragmentCard({ fragment: f, fontsLoaded, hot, onHot }: FragmentCardProps) {
    const [hoveredEdge, setHoveredEdge] = useState<string | null>(null);
    const laid = useMemo(() => {
        const { input, kinds } = fragmentLayout(f);
        const placed = place(input);
        // The exit is drawn as a circle at the top of its box (the caption under it): an edge ends on the circle, not on the box.
        const edges = placed.edges.map(e => {
            const n = e.data && kinds.get(e.data.to)?.kind === 'exit' ? placed.nodes.get(e.data.to) : undefined;
            if (!n || e.points.length < 2) return e;
            const cx = n.x, cy = n.y - n.h / 2 + EXIT_R + 1;
            const p = e.points[e.points.length - 2];
            const d = Math.hypot(p.x - cx, p.y - cy) || 1;
            return { ...e, points: [...e.points.slice(0, -1), { x: cx + (p.x - cx) * EXIT_R / d, y: cy + (p.y - cy) * EXIT_R / d }] };
        });
        return { placed: { ...placed, edges }, kinds };
    }, [f, fontsLoaded]);
    const { placed, kinds } = laid;
    const isOn = (e: PlacedEdge<FragEdgeData>): boolean => e.key === hoveredEdge || (e.data?.hot != null && e.data.hot === hot);
    const enter = (e: PlacedEdge<FragEdgeData>): void => { setHoveredEdge(e.key); onHot(e.data?.hot ?? null, e.data?.span ?? null); };
    const leave = (): void => { setHoveredEdge(null); onHot(null, null); };
    const nodes = [...placed.nodes].map(([key, n]) => ({ key, n, kind: kinds.get(key)?.kind ?? 'ghost' }));
    const title = f.frame ? `Frame of ${f.cls}: where the run starts and how its blocks are wired` : `Fragment of ${f.cls}`;

    return (
        <article className={'opsem-frag' + (f.frame ? ' opsem-frag--frame' : '')} aria-label={title}>
            <header className="opsem-frag__head" title={title}>
                <span className="opsem-frag__cls">{f.cls}</span>
                <span className="opsem-frag__binder">{f.binder}</span>
                {f.frame && <span className="opsem-frag__kind">frame</span>}
            </header>
            <svg className="opsem-graph__svg opsem-frag__svg" width={placed.width} height={placed.height}
                 viewBox={`0 0 ${placed.width} ${placed.height}`} role="img" aria-label={`Control-flow fragment of ${f.cls}`}>
                <defs>
                    <marker id="opsem-frag-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                        <path d="M 0 0 L 10 5 L 0 10 z" className="opsem-graph__arrow" />
                    </marker>
                    <marker id="opsem-frag-arrow-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                        <path d="M 0 0 L 10 5 L 0 10 z" className="opsem-graph__arrow opsem-graph__arrow--on" />
                    </marker>
                </defs>
                {/* The blocks under everything: their places and the edges between them are drawn inside. */}
                {nodes.filter(x => x.kind === 'block').map(({ key, n }) => (
                    <g key={key} className="opsem-frag__block">
                        <title>{`${n.label}: the places of a list of positions`}</title>
                        <rect x={n.x - n.w / 2} y={n.y - n.h / 2} width={n.w} height={n.h} rx={6} />
                        <text x={n.x - n.w / 2 + 8} y={n.y - n.h / 2 + LINE_H}>{n.label}</text>
                    </g>
                ))}
                {placed.edges.map(e => {
                    const on = isOn(e);
                    return (
                        <g key={e.key} data-edge={e.key} className={`opsem-graph__edge opsem-graph__edge--${e.data?.kind ?? 'rule'}` + (on ? ' opsem-graph__edge--on' : '')}
                           onMouseEnter={() => enter(e)} onMouseLeave={leave}>
                            <title>{e.data?.tip ?? ''}</title>
                            <path d={pathOf(e.points)} className="opsem-graph__hit" />
                            <path d={pathOf(e.points)} className="opsem-graph__line" markerEnd={`url(#opsem-frag-arrow${on ? '-on' : ''})`} />
                        </g>
                    );
                })}
                {placed.edges.map(e => {
                    if (!e.label) return null;
                    const on = isOn(e);
                    return (
                        <g key={`label:${e.key}`} data-edge={e.key} className={`opsem-graph__tag opsem-graph__tag--${e.data?.kind ?? 'rule'}` + (on ? ' opsem-graph__tag--on' : '')}
                           onMouseEnter={() => enter(e)} onMouseLeave={leave}>
                            <title>{e.data?.tip ?? ''}</title>
                            {/* Left-aligned: the numeral opens the label, the effects line starts under it. */}
                            <text className="opsem-graph__label" x={e.label.x - e.label.w / 2 + LABEL_PAD} y={e.label.y - e.label.h / 2 + LINE_H - 1} textAnchor="start">
                                {e.lines.map((line, i) => (
                                    <tspan key={i} x={e.label!.x - e.label!.w / 2 + LABEL_PAD} dy={i === 0 ? 0 : LINE_H}
                                           className={line.write ? 'opsem-graph__label-write' : undefined}>{line.text}</tspan>
                                ))}
                            </text>
                        </g>
                    );
                })}
                {nodes.filter(x => x.kind !== 'block').map(({ key, n, kind }) => {
                    if (kind === 'entry') {
                        return (
                            <g key={key} className="opsem-frag__entry">
                                <title>{f.frame ? 'I: where the start declaration begins' : `I: the entry of ${f.binder}`}</title>
                                <circle cx={n.x} cy={n.y} r={ENTRY_R} />
                            </g>
                        );
                    }
                    if (kind === 'exit') {
                        const cy = n.y - n.h / 2 + EXIT_R + 1;
                        return (
                            <g key={key} className="opsem-frag__exit">
                                <title>{`T: ${n.label}, wired by the fragment of the owner of ${f.binder}`}</title>
                                <circle cx={n.x} cy={cy} r={EXIT_R} />
                                <text className="opsem-frag__exit-mark" x={n.x} y={cy + 4} textAnchor="middle">T</text>
                                <text className="opsem-frag__caption" x={n.x} y={n.y + n.h / 2 - 2} textAnchor="middle">{n.label}</text>
                            </g>
                        );
                    }
                    const done = kind === 'done';
                    const tip = kind === 'ghost' ? `Not decided by class, containment and block position: ${n.label}`
                        : done ? 'done: the run terminates here'
                        : kind === 'self' ? `${f.binder}: the position of this fragment`
                        : kind === 'place' ? `${n.label} of the block`
                        : n.label;
                    return (
                        <g key={key} className={'opsem-graph__node' + (n.ghost ? ' opsem-graph__node--ghost' : '') + (done ? ' opsem-graph__node--done' : '')
                            + (kind === 'self' ? ' opsem-frag__self' : '') + (kind === 'place' ? ' opsem-frag__place' : '')}>
                            <title>{tip}</title>
                            <rect x={n.x - n.w / 2} y={n.y - n.h / 2} width={n.w} height={n.h} rx={done ? n.h / 2 : 6} />
                            <text x={n.x} y={n.y + 4} textAnchor="middle">{n.label}</text>
                        </g>
                    );
                })}
            </svg>
            <ol className="opsem-frag__rules" aria-label={`The rules of ${f.cls}`}>
                {f.rules.map(r => {
                    const h = hotOf(f.cls, r.rule);
                    return (
                        <li key={h} className={'opsem-frag__rule' + (hot === h ? ' opsem-frag__rule--on' : '')}
                            onMouseEnter={() => onHot(h, r.span ?? null)} onMouseLeave={() => onHot(null, null)}>
                            <span className="opsem-frag__numeral" aria-hidden={r.rule === null}>{r.rule === null ? '' : ruleNumeral(r.rule)}</span>
                            <code className="opsem-frag__text">{r.text}</code>
                        </li>
                    );
                })}
            </ol>
        </article>
    );
}

type FragBuilt = { readonly error: string } | { readonly frags: OpsemFragments };

/**
 * OpsemFragmentsView: the Fragments view of a semantics (R-OPS-13..24, P-2026-12-10-2351). One card per fragment of
 * `opsemFragments`, frames first, each laid out on its own with dagre at natural size; no pan or zoom, no run followed.
 */
export function OpsemFragmentsView({ text, mm, focusOffset, onHoverSpan }: OpsemFragmentsViewProps) {
    const [hovered, setHovered] = useState<string | null>(null);
    const built = useMemo((): FragBuilt => {
        const parsed = parseOpsem(text);
        if (parsed.errors.length > 0) return { error: `The semantics has ${parsed.errors.length} syntax error${parsed.errors.length === 1 ? '' : 's'}: see Problems.` };
        const n = checkOpsem(parsed.spec, mm).filter(d => d.severity === 'error').length;
        if (n > 0) return { error: `The semantics does not check against the metamodel (${n} error${n === 1 ? '' : 's'}): see Problems.` };
        const frags = opsemFragments(parsed.spec, mm, text);
        if (!frags) return { error: 'The semantics declares no control class: see Problems.' };
        if (frags.fragments.length === 0) return { error: `No concrete class conforms to ${frags.control}: there is no fragment to draw.` };
        return { frags };
    }, [text, mm]);

    // Label boxes are measured in the label's font: lay out again once the web fonts have loaded.
    const [fontsLoaded, setFontsLoaded] = useState(0);
    useEffect(() => {
        let live = true;
        document.fonts?.ready.then(() => { if (live) setFontsLoaded(n => n + 1); }).catch(() => {});
        return () => { live = false; };
    }, []);

    if ('error' in built) {
        return (
            <div className="opsem-graph opsem-graph--empty" role="status">
                <i className="bi bi-puzzle" aria-hidden="true" />
                {built.error}
            </div>
        );
    }
    const focusRule = focusOffset === null ? null
        : built.frags.fragments.flatMap(f => f.rules).find(r => r.rule !== null && r.span && r.span.start <= focusOffset && focusOffset < r.span.end)?.rule ?? null;
    const hot = hovered ?? (focusRule === null ? null : hotOf('', focusRule));
    const onHot = (h: string | null, span: OpsemSpan | null): void => { setHovered(h); onHoverSpan(span); };

    return (
        <div className="opsem-frags" aria-label="Fragments view: one control-flow fragment per class">
            {built.frags.fragments.map(f => (
                <FragmentCard key={f.cls} fragment={f} fontsLoaded={fontsLoaded} hot={hot} onHot={onHot} />
            ))}
        </div>
    );
}
