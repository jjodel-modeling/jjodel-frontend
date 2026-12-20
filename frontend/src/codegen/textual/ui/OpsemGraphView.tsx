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

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { TextMetamodel, TextObject } from '../metamodel';
import { compileOpsem, OPSEM_DONE, opsemPositionName } from '../../../model/opsem/opsemCompile';
import { desugarOpsem } from '../../../model/opsem/opsemDesugar';
import { opsemGraph } from '../../../model/opsem/opsemGraph';
import type { OpsemGraph, OpsemGraphEdge } from '../../../model/opsem/opsemGraph';
import { parseOpsem } from '../../../model/opsem/opsemParse';
import type { OpsemFragment } from '../../../model/opsem/opsemFragments';
import type { OpsemDecl, OpsemSpan, OpsemSpec } from '../../../model/opsem/opsemTypes';
import { opsemPatchDelete } from '../../../model/opsem/opsemPatch';
import { configAt, getSimOlText, getSimRun, getSimView, useSimVersion } from '../../../components/editor-v2/sim/simRunState';
import { olPositionLabel, olRunOf } from '../../../components/editor-v2/sim/simOlRuns';
import { CHAR_W, doneTerminateClass, ENTRY_R, EXIT_R, eyeSize, opsemArcHead, fragNodeClass, hotOf, LINE_H, OPSEM_EDIT_COMPUTED_TITLE, OPSEM_EDIT_IDLE, opsemEditBarView, opsemEditPatchCard, opsemEditPatchInserts, opsemEditPatchStep, opsemEditReduce, opsemFragArcOfLine, opsemFragCandidates, opsemFragCardMode, opsemFragCreatePatch, opsemFragmentsForView, opsemFragSelectable, place, START, TERMINATE_DISC_R } from './opsemFragLayout';
import type { Box, FragEdgeData, LabelLine, LayoutEdge, LayoutInput, LayoutNode, OpsemCardPatched, OpsemFragGated, OpsemEditBarBox, OpsemEditBarOp, OpsemEditCtx, OpsemEditEvent, OpsemEditOp, OpsemEditState, OpsemEditStep, OpsemFragCardMode, PlacedEdge } from './opsemFragLayout';
import type { OpsemPatchStep } from '../../../model/opsem/opsemPatch';
import { matchesUndoRedo, OWN_UNDO_ATTR } from '../../../utils/keyboardShortcuts';
import { opsemBandRules, opsemBandSupers, opsemBandVariables } from './opsemFragBand';
import { opsemFragDrawing, opsemFragDrawRoute, opsemFragNormalExit, opsemFragPolyline } from './opsemFragDraw';
import type { FragDrawArc, FragDrawing } from './opsemFragDraw';
import type { FragRouteResult } from './opsemFragRoute';
import { opsemFragRun, opsemFragRunClip, opsemFragRunPathText, opsemFragRunWindow } from './opsemFragRun';
import type { FragRun, FragRunCard } from './opsemFragRun';
import type { ObjectSpan } from '../printer';
import type { OpsemBandRule, OpsemBandSource } from './opsemFragBand';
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
/**
 * The rendered widths of `lines` in the label's computed font: one hidden SVG with the classes the view draws them
 * with, so the font size, family and the italic of the writes are the stylesheet's (P-2026-12-10-2350, measured
 * 6.6 px a character in IBM Plex Mono at 11 px against the 7 px the layout used to reserve).
 */
function measureLines(lines: readonly LabelLine[]): number[] {
    if (typeof document === 'undefined' || !document.body || lines.length === 0) return lines.map(l => l.text.length * CHAR_W);
    // P-2026-12-20-0055: each text is measured once per font class; the DOM is touched only for the texts not yet known.
    const missing = lines.filter(l => !measuredOf(l).has(l.text));
    if (missing.length > 0) {
        const widths = measureInDom(missing);
        missing.forEach((l, i) => measuredOf(l).set(l.text, widths[i]));
        if (document.fonts && document.fonts.status !== 'loaded') measuredLoading = true;
    }
    return lines.map(l => measuredOf(l).get(l.text) as number);
}

/**
 * P-2026-12-20-0055: the widths measured, by text, one map per font class (the label, its italic write); emptied only
 * when the fonts finish loading after a measure.
 */
const measuredRead = new Map<string, number>();
const measuredWrite = new Map<string, number>();
const measuredOf = (l: LabelLine): Map<string, number> => (l.write ? measuredWrite : measuredRead);
/** Whether a width was measured while the fonts were still loading (its value may be the fallback font's). */
let measuredLoading = false;
/** The generation of the widths: one more at every emptying, the key of the layouts made on them. */
let measureGen = 0;

/** The width of one text in the label's font: the router asks it for every candidate place, so a known text costs a lookup. */
const measureText = (t: string): number => measuredRead.get(t) ?? measureLines([{ text: t, write: false }])[0];

/**
 * P-2026-12-20-0055: the generation the layouts of a view key on. When the fonts finish loading and a width was taken
 * before, the widths are emptied and the generation moves, so the view lays out again in the label's font; a view
 * mounted with the fonts ready keeps the generation it read, and its first layout is the only one.
 */
function useMeasureGen(): number {
    const [gen, setGen] = useState(measureGen);
    useEffect(() => {
        let live = true;
        document.fonts?.ready.then(() => {
            if (measuredLoading) {
                measuredRead.clear();
                measuredWrite.clear();
                measuredLoading = false;
                measureGen += 1;
            }
            if (live) setGen(measureGen);
        }).catch(() => {});
        return () => { live = false; };
    }, []);
    return gen;
}

/**
 * P-2026-12-20-0055: the hidden SVG the widths are taken in, kept in the body between measures: appending a fresh one
 * to the body at every measure restyled the whole document each time.
 */
let measureSvg: SVGSVGElement | null = null;

function measureInDom(lines: readonly LabelLine[]): number[] {
    const NS = 'http://www.w3.org/2000/svg';
    if (!measureSvg || !measureSvg.isConnected) {
        measureSvg = document.createElementNS(NS, 'svg');
        measureSvg.setAttribute('class', 'opsem-graph__svg');
        measureSvg.setAttribute('aria-hidden', 'true');
        measureSvg.style.position = 'absolute';
        measureSvg.style.left = '-10000px';
        measureSvg.style.visibility = 'hidden';
        document.body.appendChild(measureSvg);
    }
    const svg = measureSvg;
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
    const widths = texts.map((t, i) => (typeof t.getComputedTextLength === 'function' ? t.getComputedTextLength() : 0) || lines[i].text.length * CHAR_W);
    texts.forEach(t => t.remove());
    return widths;
}

// The neutral input of the layout (LayoutNode, LayoutEdge, LayoutInput) lives in opsemFragLayout.ts (P-2026-12-12-1110),
// and since P-2026-12-14-0015 the layout itself (`place`, `Placed`), so the bench measures it; the view hands it `measureLines`.

type ModelEdgeData = { readonly edge?: OpsemGraphEdge; readonly attr?: string };
type Built = { readonly error: string } | { readonly graph: OpsemGraph; readonly label: (lit: string) => string };

/** The Model view's graph as the layout's input: ghosts for the unknown ends, the residue then the writes as label lines. */
function modelLayout(graph: OpsemGraph, label: (lit: string) => string): LayoutInput<ModelEdgeData> {
    const nodes = new Map<string, LayoutNode>();
    const addNode = (key: string, text: string, ghost: boolean): void => {
        // P-2026-12-13-0015 (R-OPS-43): done is a bull's eye with its caption, sized as the final of a card.
        if (!nodes.has(key)) nodes.set(key, { key, label: text, ghost, ...(key === OPSEM_DONE ? eyeSize(text) : {}) });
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

/** The centre of the ring of a bull's eye drawn in the box `n` (the caption under it), as the nodes draw it. */
const ringY = (n: Box): number => n.y - n.h / 2 + EXIT_R + 1;

/** The points of an edge with its last point moved onto the ring of radius `r` about (`cx`, `cy`). */
function endOnRing<P extends { readonly points: readonly { x: number; y: number }[] }>(e: P, cx: number, cy: number, r: number): P {
    if (e.points.length < 2) return e;
    const p = e.points[e.points.length - 2];
    const d = Math.hypot(p.x - cx, p.y - cy) || 1;
    return { ...e, points: [...e.points.slice(0, -1), { x: cx + (p.x - cx) * r / d, y: cy + (p.y - cy) * r / d }] };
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
        // The origin of the generated rules and the named exits, for a text in fragments (P-2026-12-12-1241).
        const graph = opsemGraph(result, parsed.spec, text, result.ok ? desugarOpsem(parsed.spec, mm) : undefined);
        if (!graph || !result.trace) {
            const n = result.diagnostics.filter(d => d.severity === 'error').length;
            return { error: `The semantics does not compile on this model (${n} error${n === 1 ? '' : 's'}): see Problems.` };
        }
        const classOf = new Map(objects.map(o => [o.id, o.cls]));
        const trace = result.trace;
        return { graph, label: (lit: string) => olPositionLabel({ trace, classOf }, lit) };
    }, [text, mm, objects]);

    // Label boxes are measured in the label's font: lay out again once the web fonts have loaded, if a width was taken
    // before (P-2026-12-20-0055, `useMeasureGen`).
    const fontsLoaded = useMeasureGen();
    const placed = useMemo(() => {
        if (!('graph' in built)) return null;
        const p = place(modelLayout(built.graph, built.label), measureLines);
        // The arcs into done end on its ring, as on the final of a card (P-2026-12-13-0015).
        const d = p.nodes.get(OPSEM_DONE);
        if (!d) return p;
        const links = new Set(built.graph.links.filter(l => !l.hidden && l.to === OPSEM_DONE).map(l => `${l.attr}:${l.from}`));
        return { ...p, edges: p.edges.map(e => (e.data?.edge?.to === OPSEM_DONE || (e.data?.attr !== undefined && links.has(e.key)) ? endOnRing(e, d.x, ringY(d), EXIT_R) : e)) };
    }, [built, fontsLoaded]);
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
    // The rules under the cursor: in a rule, a fragment item or branch, or a test expression (both branches of it).
    const inside = (s: OpsemSpan | undefined): boolean => s !== undefined && focusOffset !== null && s.start <= focusOffset && focusOffset < s.end;
    const focusRules = new Set(built.graph.edges.filter(e => inside(e.span) || inside(e.guardSpan)).map(e => e.rule));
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
                    <g className="opsem-graph__world" transform={box ? `translate(${box.tx} ${box.ty}) scale(${box.s})` : undefined}
                       visibility={box ? undefined : 'hidden'}>
                    {placed.edges.map(e => {
                        const edge = e.data?.edge;
                        const on = e.key === hovered || (edge !== undefined && focusRules.has(edge.rule));
                        const kind = e.key === START ? 'start' : edge ? 'rule' : 'attr';
                        // P-2026-12-14-0950: an open head along the chord of the last HEAD_LEN, one size in user space.
                        const arrow = opsemArcHead(e.points, on);
                        return (
                            <g key={e.key} data-edge={e.key} className={`opsem-graph__edge opsem-graph__edge--${kind}` + (on ? ' opsem-graph__edge--on' : '')}
                               onMouseEnter={() => enter(e.key, edge)} onMouseLeave={leave}>
                                <title>{tipOf(e)}</title>
                                <path d={pathOf(e.points)} className="opsem-graph__hit" />
                                <path d={arrow.line} className="opsem-graph__line" />
                                <path {...arrow.head} />
                            </g>
                        );
                    })}
                    {/* The labels over every path, each in its halo, so a line that still passes under one stays behind it. */}
                    {placed.edges.map(e => {
                        if (!e.label) return null;
                        const edge = e.data?.edge;
                        const on = e.key === hovered || (edge !== undefined && focusRules.has(edge.rule));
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
                        // P-2026-12-13-2245 (was R-OPS-43's bull's eye): done is the BPMN terminate with its caption, current at the end of a run.
                        if (done && !n.ghost) {
                            const cy = ringY(n);
                            return (
                                <g key={key} className={doneTerminateClass(currentLit)}>
                                    <title>done: the run terminates here</title>
                                    <circle className="opsem-graph__terminate-ring" cx={n.x} cy={cy} r={EXIT_R} />
                                    <circle className="opsem-graph__terminate-disc" cx={n.x} cy={cy} r={TERMINATE_DISC_R} />
                                    <text className="opsem-frag__caption" x={n.x} y={n.y + n.h / 2 - 2} textAnchor="middle">{n.label}</text>
                                </g>
                            );
                        }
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
    /** P-2026-12-12-2052 (slice S8b-2): why no card takes a gesture now (a live run, R-OPS-41 Q1), or `null`. */
    readonly locked?: string | null;
    /** Runs a card operation on the editor's text as one undo step; without it the cards take no gesture. */
    readonly onPatch?: (op: OpsemPatchStep) => OpsemCardPatched;
    /** The editor's own undo and redo (report §2). */
    readonly onUndo?: () => void;
    readonly onRedo?: () => void;
    /** Sets the editor's selection on the span of the selected item, so the Text view shows it selected. */
    readonly onSelectSpan?: (span: OpsemSpan | null) => void;
    /** P-2026-12-13-0015: the model whose run the view follows, in a model's tab; without it no node is current. */
    readonly modelId?: string;
    /** P-2026-12-18-1351 (R-OPS-78): the current grammar's EBNF texts the band of each card reads; omitted, no band. */
    readonly ebnf?: OpsemBandSource | null;
    /**
     * P-2026-12-19-1342 (R-OPS-79): the model's objects, its text and the spans of its objects, as the Text tab has them:
     * with a run of `modelId` the view shows the open constructs (`opsemFragRun`); without the objects, the cards of today.
     */
    readonly objects?: readonly TextObject[];
    readonly modelText?: string | null;
    readonly modelSpans?: readonly ObjectSpan[] | null;
}

// ruleNumeral, hotOf, FragEdgeData and fragmentLayout live in opsemFragLayout.ts, tested there (P-2026-12-12-1110).

interface FragmentCardProps {
    readonly fragment: OpsemFragment;
    readonly fontsLoaded: number;
    readonly hot: string | null;
    readonly onHot: (hot: string | null, span: OpsemSpan | null) => void;
    /** P-2026-12-12-2052: what the card is to the editor (`opsemFragCardMode`); omitted, the card is drawn as before. */
    readonly mode?: OpsemFragCardMode;
    /** The layout key of the selected arc, pill or node of this card, or `null`. */
    readonly selectedKey?: string | null;
    /** Whether the card takes a gesture now: an editable card, while no run lives. */
    readonly takes?: boolean;
    /** A click (or Enter, Space) on a part of the card (`key`) or on its empty area (`null`). */
    readonly onPick?: (card: string, key: string | null) => void;
    readonly cardRef?: (el: HTMLElement | null) => void;
    /** P-2026-12-12-2148 (slice S8b-3): the parse, so the initial dot of a fragment with no `initial` item is selectable. */
    readonly spec?: OpsemSpec | null;
    /** A pick pending on this card: the target of each candidate node (`opsemFragCandidates`); the other nodes are dimmed. */
    readonly candidates?: ReadonlyMap<string, string> | null;
    /** The arc being retargeted, drawn dashed while the pick is pending. */
    readonly pendingEdge?: string | null;
    /**
     * P-2026-12-12-2255 (slice S8b-4): the label line or the pill a text box lies over: hidden (`visibility: hidden`, so
     * nothing reflows) while the box is open. `head` is the first line of the label of `key`, `effects` its effects lines.
     */
    readonly boxed?: { readonly key: string; readonly line: 'head' | 'effects' | 'pill' } | null;
    /** P-2026-12-13-0015: the current position of the run of the model shown, `done` at its end; `null` without a run. */
    readonly current?: string | null;
    /** P-2026-12-18-1351 (R-OPS-78): the EBNF rule of the card's class, `null` for none; the direct superclasses beside the title. */
    readonly band?: OpsemBandRule | null;
    readonly supers?: readonly string[];
    /** P-2026-12-18-2335: the normal end of the text (`opsemFragNormalExit`); the other ends of a derived card are named exits. */
    readonly normalExit?: string;
    /** P-2026-12-18-1555: the metamodel (the multiplicity of a list) and the text (the line of a rule, in the tooltips). */
    readonly mm?: TextMetamodel;
    readonly text?: string;
    /** P-2026-12-19-1342 (R-OPS-79): the card during a run, read-only: its current or open node, the arcs taken, its band. */
    readonly run?: FragRunCard | null;
}

/** A card's drawing and its routing, the keys of the view's draw. */
interface FragLaid {
    readonly d: FragDrawing;
    readonly r: FragRouteResult;
    readonly byId: ReadonlyMap<string, FragDrawing['nodes'][number]>;
    readonly arcOf: ReadonlyMap<string, FragDrawArc>;
}

interface FragLaidOptions {
    readonly fontsLoaded: number;
    readonly mm?: TextMetamodel;
    readonly text?: string;
    readonly normalExit?: string;
}

/**
 * P-2026-12-19-1342: the drawing and the routing of each fragment, computed once for the options they were made with,
 * so a step of a run, which changes the cards shown and not the fragments, never routes a card again.
 */
const fragLaidCache = new WeakMap<OpsemFragment, { readonly o: FragLaidOptions; d: FragDrawing; laid?: FragLaid }>();

const sameLaidOptions = (a: FragLaidOptions, b: FragLaidOptions): boolean =>
    a.fontsLoaded === b.fontsLoaded && a.mm === b.mm && a.text === b.text && a.normalExit === b.normalExit;

const fragNodeWidth = (t: string): number => Math.max(96, Math.ceil(measureText(t)) + 32);

function fragEntry(f: OpsemFragment, o: FragLaidOptions): { readonly o: FragLaidOptions; d: FragDrawing; laid?: FragLaid } {
    const known = fragLaidCache.get(f);
    if (known && sameLaidOptions(known.o, o)) return known;
    const entry = { o, d: opsemFragDrawing(f, { mm: o.mm, text: o.text, nodeWidth: fragNodeWidth, normalExit: o.normalExit }) };
    fragLaidCache.set(f, entry);
    return entry;
}

/** The drawing of a fragment, from the cache. */
const fragDrawingOf = (f: OpsemFragment, o: FragLaidOptions): FragDrawing => fragEntry(f, o).d;

/** The drawing of a fragment routed, from the cache. */
function fragLaidOf(f: OpsemFragment, o: FragLaidOptions): FragLaid {
    const entry = fragEntry(f, o);
    if (!entry.laid) {
        const d = entry.d;
        const r = opsemFragDrawRoute(d, { measure: measureText });
        entry.laid = { d, r, byId: new Map(d.nodes.map(n => [n.id, n] as const)), arcOf: new Map(d.arcs.map(a => [a.id, a] as const)) };
    }
    return entry.laid;
}

/** The pc of each step of a run, by the trace entry that made it (step 0 by the net): read once per step. */
const fragRunPcCache = new WeakMap<object, string | null>();

/**
 * P-2026-12-19-1342: the pc of every step of the OL run of `modelId`, from 0 to the step it shows (R-SIM-106), with the
 * run's trace; `null` without an OL run.
 */
function fragRunPcs(modelId: string): { readonly pcs: (string | null)[]; readonly trace: NonNullable<ReturnType<typeof olRunOf>>['trace']; readonly step: number } | null {
    const live = getSimRun(modelId);
    const ol = live ? olRunOf(live.net) : undefined;
    if (!live || !ol) return null;
    const steps = live.trace ?? [];
    const n = getSimView(modelId) ?? steps.length;
    const pcs: (string | null)[] = [];
    for (let k = 0; k <= n; k++) {
        const key: object = k === 0 ? live.net : steps[k - 1];
        let pc = fragRunPcCache.get(key);
        if (pc === undefined) {
            const v = configAt(live, k)?.state.attrs.get(ol.trace.object.name)?.get('pc');
            pc = typeof v === 'string' ? v : null;
            fragRunPcCache.set(key, pc);
        }
        pcs.push(pc);
    }
    return { pcs, trace: ol.trace, step: n };
}

/**
 * P-2026-12-18-1351 (R-OPS-78): the band, the rule of the class read from the grammar. Read-only: no selection, no
 * focus; a click that ends a text selection stays in the band, so copying it does not deselect the card. It wraps at the
 * card's width between the rule's top-level items (inline blocks), never widening the card.
 */
function FragmentBand({ rule }: { readonly rule: OpsemBandRule }) {
    const onClick = (ev: ReactMouseEvent): void => {
        const sel = typeof window === 'undefined' ? null : window.getSelection();
        if (sel && !sel.isCollapsed) ev.stopPropagation();
    };
    return (
        <p className="opsem-frag__band" aria-label={`Rule of ${rule.name}`} onClick={onClick}>
            {rule.items.map((item, i) => (
                <span key={i} className="opsem-frag__band-item">
                    {item.map((r, j) => (r.feat ? <span key={j} className="opsem-frag__band-feat">{r.text}</span> : r.text))}
                </span>
            )).flatMap((el, i) => (i === 0 ? [el] : [' ', el]))}
        </p>
    );
}

/**
 * P-2026-12-14-1805: the arc `rule:<i>` of the line `link:effect:<i>` to or from the pill of its effects, else `null`.
 * P-2026-12-16-2202: an exit `link:choice:<arc>:<j>` of the choice of `x.f ?? T` belongs to its arc `<arc>` (`rule:<i>`, `attr:<i>`).
 */
const ruleOfLink = (key: string): string | null => opsemFragArcOfLine(key);

/**
 * One fragment: its head, its graph at natural size (P-2026-12-18-1555: the drawing of `opsemFragDrawing`, laid out by
 * `opsemFragRoute`, design `docs/design/jjsem-fragments-visual/main.html`). The rule lines left the card in
 * P-2026-12-14-1330: an arc's tooltip says its rule's number, line and text.
 */
function FragmentCard({ fragment: f, fontsLoaded, hot: hotIn, onHot, mode, selectedKey = null, takes = false, onPick, cardRef, spec = null, candidates = null, pendingEdge = null, boxed = null, current = null, band = null, supers = [], mm, text, normalExit, run = null }: FragmentCardProps) {
    const [hoveredEdge, setHoveredEdge] = useState<string | null>(null);
    const laid = useMemo(() => fragLaidOf(f, { fontsLoaded, mm, text, normalExit }), [f, fontsLoaded, mm, text, normalExit]);
    const { d, r, byId, arcOf } = laid;
    // P-2026-12-12-2052 (slice S8b-2, report §4.2): what a click selects here, and the selection lit as hover lights.
    const selectable = useMemo(() => {
        const s = takes && mode?.kind === 'editable' ? opsemFragSelectable(f, spec ?? undefined) : { edges: [], nodes: [] };
        return { edges: new Set(s.edges), nodes: new Set(s.nodes) };
    }, [f, takes, mode?.kind, spec]);
    const hot = hotIn ?? arcOf.get(selectedKey ?? '')?.hot ?? null;
    const pickProps = (key: string, label: string) => ({
        tabIndex: 0,
        role: 'button',
        'aria-label': label,
        'aria-pressed': selectedKey === key,
        onClick: (ev: ReactMouseEvent) => { ev.stopPropagation(); onPick?.(f.cls, key); },
        onKeyDown: (ev: ReactKeyboardEvent) => {
            if (ev.key !== 'Enter' && ev.key !== ' ') return;
            // P-2026-12-12-2255: Enter on the selected white node that shows a test is Edit test: it goes on to the view's keys.
            if (ev.key === 'Enter' && selectedKey === key && (key === 'self' || /^(?:probe:)?test:\d+$/.test(key))) return;
            ev.preventDefault();
            ev.stopPropagation();
            onPick?.(f.cls, key);
        },
    });
    // During a pick (P-2026-12-12-2148) a candidate node takes the click that confirms; a node that is none is dimmed.
    const nodeProps = (key: string, label: string) => {
        const target = candidates?.get(key);
        if (target !== undefined) return pickProps(key, `Pick ${target} as the target`);
        return selectable.nodes.has(key) ? pickProps(key, `Select ${label}`) : {};
    };
    const nodeClass = (key: string): string =>
        (selectable.nodes.has(key) || candidates?.has(key) ? ' opsem-frag__selectable' : '') + (selectedKey === key ? ' opsem-frag__selected' : '')
        + (candidates ? (candidates.has(key) ? ' opsem-frag__candidate' : ' opsem-frag__dimmed') : '')
        // P-2026-12-19-1342 (R-OPS-79): where the program is, filled; the part that runs, its border in the accent.
        + (run?.currentNodeId === key ? ' opsem-frag__run-current' : '') + (run?.openNodeId === key ? ' opsem-frag__run-open' : '');
    const taken = useMemo(() => new Set(run?.takenArcIds ?? []), [run]);
    const onCard = (ev: ReactMouseEvent): void => { ev.stopPropagation(); onPick?.(f.cls, null); };
    const errorText = mode && (mode.kind === 'error' || mode.kind === 'editable') ? mode.error : undefined;
    // P-2026-12-16-1318: a card under construction lists everything it misses, each the line to write; a card in error
    // keeps its one error line.
    const todo = mode?.kind === 'editable' ? mode.todo : undefined;
    const errorLine = todo?.length ? (
        <div className="opsem-frag__todo">
            <span className="opsem-frag__todo-label">To complete</span>
            <ul className="opsem-frag__todo-list" aria-label={`To complete in ${f.cls}`}>
                {todo.map(t => (
                    <li key={t.text} className="opsem-frag__todo-item" title={t.message} aria-label={t.message}>{t.text}</li>
                ))}
            </ul>
        </div>
    ) : errorText === undefined ? null : (
        <p className="opsem-frag__error" role="alert" title={errorText}>{`Error: ${errorText}`}</p>
    );
    const isOn = (a: FragDrawArc): boolean => a.id === hoveredEdge || a.select === hoveredEdge || (a.hot != null && a.hot === hot);
    const enter = (a: FragDrawArc): void => { setHoveredEdge(a.id); onHot(a.hot, a.span ?? null); };
    const leave = (): void => { setHoveredEdge(null); onHot(null, null); };
    const title = f.frame ? `Frame of ${f.cls}: where the run starts and how its blocks are wired` : `Fragment of ${f.cls}`;
    const head = (
        <header className="opsem-frag__head" title={title}>
            <span className="opsem-frag__cls">{f.cls}</span>
            <span className="opsem-frag__binder">{f.binder}</span>
            {run ? <span className="opsem-frag__run-place">{run.place}</span> : <>
                {f.frame && <span className="opsem-frag__kind">frame</span>}
                {!f.frame && supers.length > 0 && <span className="opsem-frag__extends">{`extends ${supers.join(', ')}`}</span>}
            </>}
        </header>
    );
    // P-2026-12-18-1555: the semantic variables of the class on the right of the band, from its `state` declarations.
    const vars = mm ? opsemBandVariables(spec, mm, f.cls, f.binder) : null;
    // P-2026-12-19-1342 (R-OPS-79): during a run the band is the piece of program of the object, cut in the middle to
    // the two lines the card's width holds.
    const runBand = run?.bandText ? opsemFragRunClip(run.bandText, 2 * Math.max(16, Math.floor((Math.max(r.width, 280) - 24) / CHAR_W))) : null;
    const bandLine = runBand !== null ? (
        <p className="opsem-frag__band opsem-frag__band--run" title={run!.bandText!}>{runBand}</p>
    ) : band || vars ? (
        <div className="opsem-frag__band-row">
            {band ? <FragmentBand rule={band} /> : null}
            {vars && <span className="opsem-frag__vars">{`${vars.word} `}<span className="opsem-frag__vars-names">{vars.names.join(', ')}</span></span>}
        </div>
    ) : null;

    // A written fragment this slice does not read (named exits, computed targets): its name and one line, no graph.
    if (f.unsupported?.length) {
        return (
            <article ref={cardRef} className={'opsem-frag' + (f.frame ? ' opsem-frag--frame' : '')} aria-label={title} onClick={onCard}>
                {head}
                {bandLine}
                {/* A card in error (P-2026-12-12-2052) says so in the error colour, not as a fragment not drawn yet. */}
                {mode?.kind === 'error' ? errorLine : (
                    <p className="opsem-graph__unsupported" title={f.unsupported.join('\n')}>
                        {`Not drawn yet: ${f.unsupported[0]}`}
                    </p>
                )}
            </article>
        );
    }

    // The white node of Assign shows the effects of its step: its text is that arc's effects (`data-rule`, boxed under Effects).
    const assignArc = byId.get('self')?.shows === 'effects' ? d.arcs.find(a => a.from === 'self' && a.kind === 'rule')?.id : undefined;
    const pillBoxed = boxed?.line === 'pill' && (boxed.key === 'self' || /^test:\d+$/.test(boxed.key));
    const effectsBoxed = assignArc !== undefined && boxed?.line === 'effects' && boxed.key === assignArc;
    return (
        <article ref={cardRef} className={'opsem-frag' + (f.frame ? ' opsem-frag--frame' : '')} aria-label={title} onClick={onCard}>
            {head}
            {bandLine}
            {errorLine}
            <svg className="opsem-graph__svg opsem-frag__svg" width={r.width} height={r.height}
                 viewBox={`0 0 ${r.width} ${r.height}`} role="img" aria-label={`Control-flow fragment of ${f.cls}`}>
                {r.arcs.map(ra => {
                    const a = arcOf.get(ra.id)!;
                    const on = isOn(a);
                    const can = selectable.edges.has(a.select) || selectable.nodes.has(a.select);
                    const { line, head: tip } = opsemFragPolyline(ra.points);
                    const kind = a.kind === 'conn' ? 'rule' : a.kind;
                    return (
                        <g key={a.id} data-edge={a.id} className={`opsem-graph__edge opsem-graph__edge--${kind}` + (on ? ' opsem-graph__edge--on' : '') + (taken.has(a.id) ? ' opsem-graph__edge--taken' : '')
                               + (can ? ' opsem-frag__selectable' : '') + (selectedKey === a.select ? ' opsem-graph__edge--selected' : '') + (pendingEdge === a.id ? ' opsem-graph__edge--pending' : '')}
                           onMouseEnter={() => enter(a)} onMouseLeave={leave} {...(can ? { ...pickProps(a.select, `Select the arc: ${a.tip}`), ...(a.select !== a.id ? { tabIndex: -1 } : {}) } : {})}>
                            <title>{a.tip}</title>
                            <path d={line} className="opsem-graph__hit" />
                            <path d={line} className="opsem-graph__line opsem-frag__solid" />
                            <path d={tip} className={'opsem-graph__line opsem-graph__head' + (on ? ' opsem-graph__head--on' : '')} fill="none" />
                        </g>
                    );
                })}
                {r.arcs.map(ra => {
                    if (!ra.label) return null;
                    const a = arcOf.get(ra.id)!;
                    const on = isOn(a);
                    const can = selectable.edges.has(a.select) || selectable.nodes.has(a.select);
                    const sel = selectedKey === a.id;
                    const b = ra.label.box;
                    // The label selects its arc on a click; the arc is the tab stop (P-2026-12-12-2052).
                    return (
                        <g key={`label:${a.id}`} data-edge={a.id} className={`opsem-graph__tag opsem-graph__tag--${a.kind === 'conn' ? 'rule' : a.kind}` + (on ? ' opsem-graph__tag--on' : '') + (taken.has(a.id) ? ' opsem-graph__tag--taken' : '')
                               + (can ? ' opsem-frag__selectable' : '') + (sel ? ' opsem-graph__tag--selected' : '')}
                           onMouseEnter={() => enter(a)} onMouseLeave={leave}
                           onClick={can ? (ev: ReactMouseEvent) => { ev.stopPropagation(); onPick?.(f.cls, a.select); } : undefined}>
                            <title>{a.tip}</title>
                            {sel && <rect className="opsem-graph__tag-box" x={b.x - 2} y={b.y - 1} width={b.w + 4} height={b.h + 2} rx={4} />}
                            {ra.label.lines.map((l, i) => {
                                // P-2026-12-12-2255: the line a text box lies over is hidden under it, in place.
                                const under = boxed?.key === a.id && ((boxed.line === 'head' && l.role === 'guard') || (boxed.line === 'effects' && l.role === 'effect'));
                                const cls = ['opsem-graph__label', l.role === 'effect' ? 'opsem-graph__label-write' : '', under ? 'opsem-frag__boxed' : ''].filter(Boolean).join(' ');
                                return <text key={i} className={cls} x={l.x} y={l.y + l.h / 2 + 4}><tspan>{l.text}</tspan></text>;
                            })}
                        </g>
                    );
                })}
                {r.nodes.map(rn => {
                    const n = byId.get(rn.id)!;
                    const key = n.id;
                    const cx = rn.x + rn.w / 2, cy = rn.y + rn.h / 2;
                    // P-2026-12-19-1342 (R-OPS-79): a list that runs says the element and the length in place of its multiplicity.
                    const ofList = run?.openNodeId === key ? run.ofList : null;
                    const note = rn.note ? (
                        <text className={'opsem-frag__note' + (ofList ? ' opsem-frag__note--run' : '')} x={rn.note.x} y={rn.note.y + rn.note.h / 2 + 4}>
                            {ofList ? `${ofList.index} of ${ofList.length}` : rn.note.text}
                        </text>
                    ) : null;
                    switch (n.shape) {
                        // UML state-machine notation (premise F8): the initial a filled dot, the final a bull's eye.
                        case 'initial':
                            return (
                                <g key={key} data-node={key} className={fragNodeClass('entry') + nodeClass(key)} {...nodeProps(key, `the initial of ${f.cls}`)}>
                                    <title>{f.frame ? 'initial: where the start declaration begins' : `initial: the entry of ${f.binder}`}</title>
                                    <circle cx={cx} cy={cy} r={ENTRY_R} />
                                </g>
                            );
                        case 'final':
                            return (
                                <g key={key} data-node={key} className={fragNodeClass('exit') + nodeClass(key)} {...nodeProps(key, 'final')}>
                                    <title>{`final: final(${f.binder}), wired by the fragment of the owner of ${f.binder}`}</title>
                                    <circle className="opsem-graph__final-ring" cx={cx} cy={cy} r={rn.w / 2 - 1} />
                                    <circle className="opsem-graph__final-dot" cx={cx} cy={cy} r={rn.w / 2 - 5} />
                                </g>
                            );
                        // A named exit is the UML exit point, a circle with a cross (P-2026-12-12-1816): no position, never current.
                        case 'exit': {
                            const q = (rn.w / 2 - 1) / Math.SQRT2;
                            return (
                                <g key={key} data-node={key} className={fragNodeClass('exit', { named: true }) + nodeClass(key)} data-exit={rn.note?.text} {...nodeProps(key, rn.note?.text ?? 'exit')}>
                                    <title>{n.tip}</title>
                                    <circle className="opsem-graph__exit-point-ring" cx={cx} cy={cy} r={rn.w / 2 - 1} />
                                    <line className="opsem-graph__exit-point-cross" x1={cx - q} y1={cy - q} x2={cx + q} y2={cy + q} />
                                    <line className="opsem-graph__exit-point-cross" x1={cx - q} y1={cy + q} x2={cx + q} y2={cy - q} />
                                    {note}
                                </g>
                            );
                        }
                        // P-2026-12-13-2245: done is the BPMN terminate; a position, so current at the end.
                        case 'done':
                            return (
                                <g key={key} data-node={key} className={doneTerminateClass(current) + nodeClass(key)} {...nodeProps(key, 'done')}>
                                    <title>done: the run terminates here</title>
                                    <circle className="opsem-graph__terminate-ring" cx={cx} cy={cy} r={rn.w / 2 - 2} />
                                    <circle className="opsem-graph__terminate-disc" cx={cx} cy={cy} r={rn.w / 2 - 4.5} />
                                    {note}
                                </g>
                            );
                        // P-2026-12-18-1555: where two or more arcs leave one part, a small empty circle; it is final(x.f).
                        case 'connector':
                            return (
                                <g key={key} data-node={key} className={'opsem-frag__connector' + nodeClass(key)} {...nodeProps(key, n.tip)}>
                                    <title>{n.tip}</title>
                                    <circle cx={cx} cy={cy} r={rn.w / 2 - 1} />
                                </g>
                            );
                        default: {
                            const part = n.shape === 'slot' || n.shape === 'list';
                            const cls = n.shape === 'ghost' ? fragNodeClass('ghost', { ghost: true })
                                : n.shape === 'action' ? 'opsem-graph__node opsem-frag__action'
                                : n.shape === 'place' ? 'opsem-graph__node opsem-frag__place' : 'opsem-graph__node opsem-frag__slot';
                            const label = n.shape === 'action' ? `${f.binder}: ${n.text}` : n.text;
                            const textBoxed = key === 'self' && (pillBoxed || effectsBoxed);
                            return (
                                <g key={key} data-node={key} className={cls + nodeClass(key)} {...nodeProps(key, label)}
                                   {...(key === 'self' && assignArc ? { 'data-rule': assignArc } : {})}>
                                    <title>{n.tip}</title>
                                    <rect x={rn.x} y={rn.y} width={rn.w} height={rn.h} rx={6} />
                                    <text x={cx} y={cy + 4} textAnchor="middle" className={textBoxed ? 'opsem-frag__boxed' : undefined}>{n.text}</text>
                                    {part && (
                                        <g className="opsem-frag__submachine" aria-hidden="true">
                                            <circle cx={rn.x + rn.w - 17} cy={rn.y + rn.h - 9} r={2.5} />
                                            <line x1={rn.x + rn.w - 14.5} y1={rn.y + rn.h - 9} x2={rn.x + rn.w - 11.5} y2={rn.y + rn.h - 9} />
                                            <circle cx={rn.x + rn.w - 9} cy={rn.y + rn.h - 9} r={2.5} />
                                        </g>
                                    )}
                                    {note}
                                </g>
                            );
                        }
                    }
                })}
            </svg>
        </article>
    );
}

/** The Bootstrap icon of each operation of the edit bar (P-2026-12-12-2148), beside its text label. */
const OP_ICON: Readonly<Record<OpsemEditOp, string>> = {
    'add-step': 'bi-arrow-down-right', wire: 'bi-box-arrow-down', 'wire-else': 'bi-box-arrow-down-left', retarget: 'bi-signpost-split', start: 'bi-record-circle',
    catch: 'bi-box-arrow-in-down-right', raise: 'bi-box-arrow-up-right', 'add-fragment': 'bi-plus-square',
    guard: 'bi-funnel', effects: 'bi-pencil', 'to-test': 'bi-signpost-2', 'edit-test': 'bi-input-cursor-text',
    'create-fragments': 'bi-plus-square-dotted', fallback: 'bi-question-diamond',
};

/**
 * OpsemFragmentsView: the Fragments view of a semantics (R-OPS-13..24, P-2026-12-10-2351). One card per fragment of
 * `opsemFragments`, frames first, each laid out on its own with dagre at natural size; no pan or zoom, no run followed.
 */
/**
 * P-2026-12-20-0055: the last fragments built, by the semantics text and the content of the metamodel (`mmKey`, its
 * JSON). The Text tab passes a new metamodel object at every change of the store (`metamodelGrammar`): with the same
 * content it gets back the same fragments and the same metamodel object, so the drawings and routes of
 * `fragLaidCache` serve it, also when the view mounts again.
 */
let lastFragments: { readonly text: string; readonly mmKey: string; readonly mm: TextMetamodel; readonly built: OpsemFragGated } | null = null;

function fragmentsOfContent(text: string, mm: TextMetamodel, mmKey: string): { readonly mm: TextMetamodel; readonly built: OpsemFragGated } {
    if (!lastFragments || lastFragments.text !== text || lastFragments.mmKey !== mmKey) lastFragments = { text, mmKey, mm, built: opsemFragmentsForView(text, mm) };
    return lastFragments;
}

/** R-OPS-64: the mark on the view's root that keeps the Navbar's undo out of it. */
const OWN_UNDO_MARK = { [OWN_UNDO_ATTR]: '' };

export function OpsemFragmentsView({ text, mm: mmIn, focusOffset, onHoverSpan, locked = null, onPatch, onUndo, onRedo, onSelectSpan, modelId, ebnf = null, objects, modelText = null, modelSpans = null }: OpsemFragmentsViewProps) {
    const simVersion = useSimVersion();
    // P-2026-12-13-0015: the run's position, as the Model view reads it; only done on a frame card draws it.
    const simRun = modelId ? getSimOlText(modelId) : null;
    const currentLit = simRun ? (simRun.current === null ? OPSEM_DONE : opsemPositionName(simRun.current)) : null;
    const [hovered, setHovered] = useState<string | null>(null);
    // The check runs on the desugared core, so a text written in fragments draws (P-2026-12-12-1110, opsemFragLayout.ts);
    // since P-2026-12-12-2052 an error inside a written fragment goes with its card, not to the whole view.
    // P-2026-12-20-0055: the fragments, and the metamodel the view reads, by content; a change of the store that leaves
    // the text and the metamodel as they were keeps the fragments, so every card keeps its routing.
    const mmKey = useMemo(() => JSON.stringify(mmIn), [mmIn]);
    const content = useMemo(() => fragmentsOfContent(text, mmIn, mmKey), [text, mmKey]);
    const mm = content.mm;
    const built = content.built;
    // P-2026-12-18-1351 (R-OPS-78): the band of each card, from the grammar of now; a change of either text redraws it.
    const bandOf = useMemo(() => opsemBandRules(ebnf), [ebnf?.stored, ebnf?.printed]);

    // Label boxes are measured in the label's font: lay out again once the web fonts have loaded, if a width was taken
    // before (P-2026-12-20-0055, `useMeasureGen`).
    const fontsLoaded = useMeasureGen();

    // P-2026-12-19-1342 (R-OPS-79): during a run of the model, the open constructs on the step the run shows; `null` with
    // no run, without the model's objects, or where the position maps on no written fragment (the cards of today).
    const runShown = useMemo<{ readonly run: FragRun; readonly step: number } | null>(() => {
        if (!modelId || !objects || 'error' in built) return null;
        const read = fragRunPcs(modelId);
        if (!read) return null;
        const o = { fontsLoaded, mm, text, normalExit: opsemFragNormalExit(built.frags.fragments) };
        const run = opsemFragRun({
            mm, objects, trace: read.trace, pcs: read.pcs, fragments: built.frags.fragments, drawingOf: f => fragDrawingOf(f, o),
            modelText, spans: modelSpans,
        });
        return run ? { run, step: read.step } : null;
    }, [simVersion, modelId, objects, built, mm, text, fontsLoaded, modelText, modelSpans]);
    // «All fragments» shows the cards of today during the run, «Run» goes back; a click on the path shows the three cards
    // that end with the construct clicked, until the run moves to another step.
    const [runMode, setRunMode] = useState<'run' | 'all'>('run');
    const [pathPin, setPathPin] = useState<{ readonly step: number; readonly end: number } | null>(null);
    // P-2026-12-19-1415: in a pane narrower than the row the innermost card, where the program is, would be the one out of
    // sight; the row scrolls to its end on every step, so the outer cards are the ones that slide out on the left.
    const runRowRef = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const row = runRowRef.current;
        if (row) row.scrollLeft = row.scrollWidth;
    }, [runShown, runMode, pathPin]);

    // ── the edit bar (P-2026-12-12-2052, slice S8b-2): its state is `opsemEditReduce`'s, the view carries out its requests.
    const lock = onPatch ? locked : 'The cards are read-only here';
    const ctx = useMemo<OpsemEditCtx>(() => ('error' in built
        ? { text, spec: null, fragments: [], cards: new Map(), locked: lock }
        : { text, spec: built.spec ?? null, fragments: built.frags.fragments, cards: built.cards, locked: lock, frags: built.frags, mm, unwired: built.unwired, noStart: built.noStart }), [built, text, lock, mm]);
    const [edit, setEdit] = useState<OpsemEditState>(OPSEM_EDIT_IDLE);
    const editRef = useRef(edit);
    const ctxRef = useRef(ctx);
    ctxRef.current = ctx;
    const onPatchRef = useRef(onPatch);
    onPatchRef.current = onPatch;
    const rootRef = useRef<HTMLDivElement>(null);
    const cardEls = useRef(new Map<string, HTMLElement>());
    /** P-2026-12-12-2255: the focus on the selected arc, pill or node when it takes one, else on the view. */
    const focusSelected = useCallback((): void => {
        const root = rootRef.current;
        if (!root) return;
        const sel = editRef.current.selected;
        const card = sel ? cardEls.current.get(sel.card) : undefined;
        const el = sel ? card?.querySelector<SVGElement>(`[data-edge="${CSS.escape(sel.key)}"][tabindex], [data-node="${CSS.escape(sel.key)}"][tabindex]`) : null;
        (el ?? root).focus({ preventScroll: true });
    }, []);
    // The patch the next parse comes from, and the card it was made on.
    const pending = useRef<{ readonly card: string; readonly patch: { readonly before: NonNullable<OpsemEditCtx['spec']>; readonly replacements: Extract<OpsemCardPatched, { ok: true }>['replacements']; readonly insert?: boolean } } | null>(null);

    const run = useCallback((ev: OpsemEditEvent): OpsemEditStep => {
        const step = opsemEditReduce(editRef.current, ev, ctxRef.current);
        editRef.current = step.state;
        setEdit(step.state);
        const apply = onPatchRef.current;
        if (step.request?.op === 'delete' && apply) {
            const at = step.request.at;
            const r = apply((t, spec) => opsemPatchDelete(t, spec, at));
            if (!r.ok) run({ t: 'refused', reason: r.reason });
            else pending.current = { card: at.fragment, patch: { before: r.before, replacements: r.replacements } };
        }
        // P-2026-12-12-2148 (slice S8b-3): a pick confirmed or a menu entry chosen, one patch and one undo step.
        if (step.patch && apply) {
            const p = step.patch;
            const r = apply(opsemEditPatchStep(p));
            if (!r.ok) run({ t: 'refused', reason: r.reason });
            else {
                pending.current = { card: opsemEditPatchCard(p), patch: { before: r.before, replacements: r.replacements, insert: opsemEditPatchInserts(p) } };
                // P-2026-12-12-2255: a box whose text was applied closes.
                run({ t: 'applied' });
            }
        }
        return step;
    }, []);

    // A new parse of the drawn text: the selection follows it (report §4.3), and after a card patch the selected thing,
    // else the edited card, is brought into view.
    const firstCtx = useRef(true);
    useEffect(() => {
        if (firstCtx.current) { firstCtx.current = false; return; }
        const p = pending.current;
        pending.current = null;
        run(p ? { t: 'parsed', patch: p.patch } : { t: 'parsed' });
        if (!p) return;
        requestAnimationFrame(() => {
            const card = cardEls.current.get(editRef.current.selected?.card ?? p.card);
            const el = card?.querySelector<SVGElement>('.opsem-graph__edge--selected, .opsem-frag__selected') ?? card;
            el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            // The deleted arc took the focus with it: keep the keys of the view working (P-2026-12-12-2255: on the selected thing).
            const root = rootRef.current;
            if (root && !root.contains(document.activeElement)) focusSelected();
        });
    }, [ctx, run]);

    // The editor's selection on the selected item's span, so that switching to Text shows it selected.
    useEffect(() => {
        const at = edit.selected?.at;
        const spec = ctxRef.current.spec;
        if (!at || !spec || !onSelectSpan) return;
        const decl = spec.decls.find((d): d is Extract<OpsemDecl, { k: 'fragment' }> => d.k === 'fragment' && d.cls === at.fragment);
        const item = decl?.items[at.item];
        if (item) onSelectSpan(item.span);
    }, [edit.selected, onSelectSpan]);

    // A pick opening puts the focus on its first candidate button (the keyboard path); a pick or a menu closing gives it
    // back to the view when it went with them, so Escape and the accelerators keep working. P-2026-12-12-2255: a text box
    // opening takes the focus with its text selected; closing, it gives the focus back to the selected thing.
    const openBox = edit.box && edit.box.op !== 'binder' ? edit.box : undefined;
    const barMode = openBox ? `box:${openBox.op}:${openBox.card}:${openBox.key ?? ''}` : edit.pick ? 'pick' : edit.menu ? 'menu' : 'none';
    const lastMode = useRef(barMode);
    // A box over a label mounts only once placeBox has measured its line, after this effect: the focus waits for it.
    const boxFocus = useRef(false);
    useEffect(() => {
        const was = lastMode.current;
        lastMode.current = barMode;
        if (barMode === was) return;
        const root = rootRef.current;
        if (!root) return;
        boxFocus.current = false;
        if (barMode.startsWith('box:')) {
            const input = root.querySelector<HTMLInputElement>('.opsem-frags__box-input');
            if (input) { input.focus({ preventScroll: true }); input.select(); } else boxFocus.current = true;
        } else if (was.startsWith('box:') && barMode === 'none') focusSelected();
        else if (barMode === 'pick') root.querySelector<HTMLElement>('.opsem-frags__bar-target')?.focus({ preventScroll: true });
        else if (barMode === 'menu') root.querySelector<HTMLElement>('.opsem-frags__menu')?.focus({ preventScroll: true });
        else if (!root.contains(document.activeElement) || document.activeElement?.closest('.opsem-frags__bar')) root.focus({ preventScroll: true });
    }, [barMode]);

    // An open menu hangs under the button of its operation, laid over the cards (report §4.3): its left edge is the
    // button's, kept inside the view; the entry the arrows are on stays in sight.
    const menuId = useId();
    // P-2026-12-16-1112 (R-OPS-55): the empty state of a semantics with no control class: the candidate the arrows are on,
    // and the refusal of the last Create fragments.
    const [scaffoldIndex, setScaffoldIndex] = useState(0);
    const [scaffoldRefusal, setScaffoldRefusal] = useState<string | null>(null);
    const anchorRef = useRef<HTMLDivElement>(null);
    const [menuLeft, setMenuLeft] = useState(0);
    useLayoutEffect(() => {
        const op = edit.menu?.op;
        const root = rootRef.current, anchor = anchorRef.current;
        if (!op || !root || !anchor) return;
        const b = root.querySelector<HTMLElement>(`.opsem-frags__bar [data-op="${op}"]`);
        const m = anchor.querySelector<HTMLElement>('.opsem-frags__menu');
        const left = b ? b.getBoundingClientRect().left - anchor.getBoundingClientRect().left : 0;
        setMenuLeft(Math.max(0, Math.min(left, anchor.clientWidth - (m?.offsetWidth ?? 0) - 4)));
    }, [edit.menu?.op]);
    useEffect(() => {
        anchorRef.current?.querySelector('.opsem-frags__menu-item--active')?.scrollIntoView({ block: 'nearest' });
    }, [edit.menu?.index]);

    // P-2026-12-12-2255: a text box over a label or a pill is absolute in a zero-height anchor under the bar, laid over
    // the cards at the client rect of the line it hides (not a foreignObject: a card clips its overflow, and a 160 px box
    // near the right edge of a card would be cut). It follows the cards when they scroll.
    const boxAnchorRef = useRef<HTMLDivElement>(null);
    const [boxAt, setBoxAt] = useState<{ readonly left: number; readonly top: number; readonly width: number; readonly height: number; readonly hidden: boolean } | null>(null);
    const placeBox = useCallback((): void => {
        const b = editRef.current.box;
        const anchor = boxAnchorRef.current, root = rootRef.current;
        const card = b ? cardEls.current.get(b.card) : undefined;
        if (!b || b.key === null || !anchor || !root || !card) { setBoxAt(null); return; }
        const k = CSS.escape(b.key);
        let r: DOMRect | null = null;
        let below = false;
        if (b.op === 'edit-test') r = card.querySelector(`[data-node="${k}"] rect`)?.getBoundingClientRect() ?? null;
        else {
            // P-2026-12-14-1805: the effects of a step are the text of their pill (`data-rule`), no longer a line of its label.
            const hidden = [...card.querySelectorAll<SVGElement>(`.opsem-graph__tag[data-edge="${k}"] .opsem-frag__boxed, [data-rule="${k}"] .opsem-frag__boxed`)].map(x => x.getBoundingClientRect());
            if (hidden.length > 0) {
                const top = Math.min(...hidden.map(x => x.top)), bottom = Math.max(...hidden.map(x => x.bottom));
                const left = Math.min(...hidden.map(x => x.left)), right = Math.max(...hidden.map(x => x.right));
                r = new DOMRect(left, top, right - left, bottom - top);
            } else {
                // Effects on a label that has none: under its head line; an arc with no label: on the middle of its line.
                const head = card.querySelector(`.opsem-graph__tag[data-edge="${k}"] tspan`)?.getBoundingClientRect();
                if (head) { r = head; below = true; }
                else {
                    const line = card.querySelector(`[data-edge="${k}"] .opsem-graph__line`)?.getBoundingClientRect();
                    if (line) r = new DOMRect(line.left + line.width / 2 - 80, line.top + line.height / 2 - LINE_H / 2, 0, LINE_H);
                }
            }
        }
        if (!r) { setBoxAt(null); return; }
        const a = anchor.getBoundingClientRect();
        const body = root.querySelector('.opsem-frags')?.getBoundingClientRect();
        const top = (below ? r.bottom : r.top) - a.top;
        const height = Math.max(r.height, LINE_H + 4);
        const hidden = body !== undefined && (a.top + top + height < body.top || a.top + top > body.bottom);
        setBoxAt({ left: r.left - a.left, top, width: Math.max(r.width, 160), height, hidden });
    }, []);
    useLayoutEffect(() => { placeBox(); }, [edit.box?.op, edit.box?.card, edit.box?.key, ctx, fontsLoaded, placeBox]);
    useEffect(() => {
        if (!boxFocus.current || !boxAt) return;
        const input = rootRef.current?.querySelector<HTMLInputElement>('.opsem-frags__box-input');
        if (!input) return;
        boxFocus.current = false;
        input.focus({ preventScroll: true });
        input.select();
    }, [boxAt]);
    useEffect(() => {
        if (!edit.box || edit.box.key === null) return;
        const scroller = rootRef.current?.querySelector('.opsem-frags');
        scroller?.addEventListener('scroll', placeBox, { passive: true });
        window.addEventListener('resize', placeBox);
        return () => { scroller?.removeEventListener('scroll', placeBox); window.removeEventListener('resize', placeBox); };
    }, [edit.box, placeBox]);

    // R-OPS-64: after an Undo or Redo key, a redrawn card may have dropped the focused element; the view takes the focus
    // back, so that the next key comes here again and not to the body and the project's undo.
    const undoFocus = useRef(false);
    useEffect(() => {
        if (!undoFocus.current) return;
        undoFocus.current = false;
        const root = rootRef.current;
        if (root && !root.contains(document.activeElement)) root.focus({ preventScroll: true });
    }, [text]);
    const onKeyDown = (ev: ReactKeyboardEvent<HTMLDivElement>): void => {
        if (ev.key === 'Escape') { run({ t: 'escape' }); return; }
        const t = ev.target as HTMLElement;
        const inBox = t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT';
        // R-OPS-64: the Undo and Redo keys are the bar's buttons, never the project's undo (the root's OWN_UNDO_ATTR keeps
        // the Navbar out); a disabled button makes the key do nothing; in a box the input keeps its own undo.
        const undoKey = matchesUndoRedo(ev.nativeEvent);
        if (undoKey !== null) {
            if (inBox) return;
            ev.preventDefault();
            const act = undoKey === 'undo' ? onUndo : onRedo;
            if (act) { undoFocus.current = true; act(); }
            return;
        }
        // P-2026-12-12-2255: Enter on a selected pill (its own handler lets it through) is Edit test; not on a button or a menu.
        if (ev.key === 'Enter' && !inBox && t.tagName !== 'BUTTON' && t.getAttribute('role') !== 'listbox') {
            const before = editRef.current;
            if (run({ t: 'key', key: 'Enter', inBox }).state !== before) ev.preventDefault();
            return;
        }
        // The accelerators of a selection (report §4.2): a plain letter; the reducer ignores it in a box, a menu, a pick.
        if (ev.key.length === 1 && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
            const before = editRef.current;
            const step = run({ t: 'key', key: ev.key, inBox });
            if (step.state !== before) ev.preventDefault();
            return;
        }
        if (ev.key !== 'Delete' && ev.key !== 'Backspace') return;
        if (run({ t: 'delete', inBox }).request) ev.preventDefault();
    };
    const bar = opsemEditBarView(edit, ctx);
    /** P-2026-12-12-2255: the input of a text box; it keeps its own text, Enter applies it, Escape cancels. */
    const boxInput = (b: OpsemEditBarBox, style?: CSSProperties) => (
        <input key={`${b.op}:${b.card}:${b.key ?? ''}`} className="opsem-frags__box-input" type="text" defaultValue={b.text}
               aria-label={b.label} placeholder={b.placeholder} spellCheck={false} autoComplete="off" aria-invalid={b.refusal !== null}
               style={style} onClick={ev => ev.stopPropagation()}
               onKeyDown={ev => {
                   // The keys of a box are its own: none reaches the view's accelerators or the menu around it.
                   ev.stopPropagation();
                   if (ev.key === 'Enter') { ev.preventDefault(); run({ t: 'box-apply', text: ev.currentTarget.value }); }
                   else if (ev.key === 'Escape') { ev.preventDefault(); run({ t: 'escape' }); }
               }} />
    );
    const refusalOf = (b: OpsemEditBarBox) => (b.refusal === null ? null
        : <span className="opsem-frags__box-refusal" role="alert" title={b.refusal}>{b.refusal}</span>);
    const opButton = (o: OpsemEditBarOp) => (
        <button key={o.op} type="button" data-op={o.op} disabled={o.disabled} title={o.title}
                className={'opsem-frags__bar-button' + (edit.menu?.op === o.op ? ' opsem-frags__bar-button--open' : '')}
                aria-haspopup={o.op === 'catch' || o.op === 'raise' || o.op === 'add-fragment' ? 'listbox' : undefined}
                aria-expanded={o.op === 'catch' || o.op === 'raise' || o.op === 'add-fragment' ? edit.menu?.op === o.op : undefined}
                onClick={() => run({ t: 'action', op: o.op })}>
            <i className={`bi ${OP_ICON[o.op]}`} aria-hidden="true" />{o.label}
        </button>
    );
    const editBar = (
        <div className="opsem-frags__bar" role="toolbar" aria-label="Edit the fragments">
            <span className={`opsem-frags__bar-text opsem-frags__bar-text--${bar.tone}`} role="status"
                  title={[bar.quote, bar.message].filter(Boolean).join(': ')}>
                {bar.quote !== null && <code className="opsem-frags__bar-quote">{bar.quote}</code>}
                {bar.message !== null && <span className="opsem-frags__bar-message">{bar.message}</span>}
            </span>
            {/* A pending pick: the candidates as buttons (the keyboard path), then the control slots the card does not
                draw; one row that scrolls sideways inside the bar's height. */}
            {bar.pick && (
                <span className="opsem-frags__bar-picks" role="group" aria-label="Candidate targets">
                    {bar.pick.targets.map(t => (
                        <button key={t} type="button" className="opsem-frags__bar-target" title={`Pick ${t} as the target`}
                                onClick={() => run({ t: 'target', target: t })}>{t}</button>
                    ))}
                    {bar.pick.other.length > 0 && <span className="opsem-frags__bar-other">Other slot</span>}
                    {bar.pick.other.map(t => (
                        <button key={t} type="button" className="opsem-frags__bar-target opsem-frags__bar-target--other" title={`Pick ${t}, a slot the card does not draw`}
                                onClick={() => run({ t: 'target', target: t })}>{t}</button>
                    ))}
                    {/* P-2026-12-12-2255: a target computed by an expression, typed in a box of the bar. */}
                    <button type="button" className="opsem-frags__bar-target opsem-frags__bar-target--computed" title={OPSEM_EDIT_COMPUTED_TITLE}
                            onClick={() => run({ t: 'computed' })}>Computed</button>
                </span>
            )}
            {/* P-2026-12-12-2255: the box of a computed target or of a new exit name, in the bar. */}
            {bar.box?.where === 'bar' && (
                <span className="opsem-frags__bar-box">
                    {bar.box.op === 'computed' && <code aria-hidden="true">{'{'}</code>}
                    {boxInput(bar.box)}
                    {bar.box.op === 'computed' && <code aria-hidden="true">{'}'}</code>}
                    {refusalOf(bar.box)}
                </span>
            )}
            <span className="opsem-frags__bar-actions">
                {bar.ops?.map(opButton)}
                {bar.actions.includes('delete') && (
                    <button type="button" className="opsem-frags__bar-button" title="Delete the selected item from the semantics (Delete or Backspace)"
                            onClick={() => run({ t: 'delete', inBox: false })}>
                        <i className="bi bi-trash" aria-hidden="true" />Delete
                    </button>
                )}
                <button type="button" className="opsem-frags__bar-button" disabled={!onUndo} onClick={onUndo}
                        title="Undo the last edit of the semantics (Cmd+Z)">
                    <i className="bi bi-arrow-counterclockwise" aria-hidden="true" />Undo
                </button>
                <button type="button" className="opsem-frags__bar-button" disabled={!onRedo} onClick={onRedo}
                        title="Redo the last undone edit of the semantics (Cmd+Shift+Z)">
                    <i className="bi bi-arrow-clockwise" aria-hidden="true" />Redo
                </button>
            </span>
        </div>
    );

    const onMenuKey = (ev: ReactKeyboardEvent<HTMLUListElement>): void => {
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') run({ t: 'menu-move', by: ev.key === 'ArrowDown' ? 1 : -1 });
        else if (ev.key === 'Enter' || ev.key === ' ') run({ t: 'menu-choose' });
        else return;
        ev.preventDefault();
        ev.stopPropagation();
    };
    const menu = edit.menu;
    // A zero-height anchor between the bar and the cards: the menu is absolute inside it, so it moves no card.
    const menuAnchor = (
        <div ref={anchorRef} className="opsem-frags__menu-anchor">
            {menu && (
                <ul className="opsem-frags__menu" role="listbox" tabIndex={0} style={{ left: menuLeft }} aria-label={bar.message ?? undefined}
                    aria-activedescendant={menu.items.length ? `${menuId}-${menu.index}` : undefined} onKeyDown={onMenuKey}>
                    {menu.items.map((item, i) => (
                        <li key={item} id={`${menuId}-${i}`} role="option" aria-selected={i === menu.index}
                            className={'opsem-frags__menu-item' + (i === menu.index ? ' opsem-frags__menu-item--active' : '')}
                            onMouseDown={ev => ev.preventDefault()} onClick={() => run({ t: 'menu-choose', index: i })}>
                            {item}
                        </li>
                    ))}
                    {/* P-2026-12-12-2255: the last entry of Raise, a new exit name typed in a box. */}
                    {menu.more !== undefined && (
                        <li id={`${menuId}-${menu.items.length}`} role="option" aria-selected={menu.index === menu.items.length}
                            className={'opsem-frags__menu-item opsem-frags__menu-item--more' + (menu.index === menu.items.length ? ' opsem-frags__menu-item--active' : '')}
                            onMouseDown={ev => ev.preventDefault()} onClick={() => run({ t: 'menu-choose', index: menu.items.length })}>
                            {menu.more}
                        </li>
                    )}
                    {/* P-2026-12-12-2255: the binder of the new fragment, prefilled with the initial of the class. */}
                    {bar.box?.where === 'menu' && (
                        <li role="none" className="opsem-frags__menu-binder">
                            <span>binder</span>
                            {boxInput(bar.box)}
                            {refusalOf(bar.box)}
                        </li>
                    )}
                </ul>
            )}
        </div>
    );
    // P-2026-12-12-2255: the box over a label or a pill, in its own zero-height anchor, so it moves no card.
    const labelBox = bar.box && (bar.box.where === 'label' || bar.box.where === 'pill') ? bar.box : undefined;
    const boxAnchor = (
        <div ref={boxAnchorRef} className="opsem-frags__box-anchor">
            {labelBox && boxAt && (
                <div className="opsem-frags__box" style={{ left: boxAt.left, top: boxAt.top, visibility: boxAt.hidden ? 'hidden' : undefined }}>
                    {boxInput(labelBox, { width: boxAt.width, height: boxAt.height })}
                    {refusalOf(labelBox)}
                </div>
            )}
        </div>
    );

    if ('error' in built) {
        // P-2026-12-16-1112 (R-OPS-55): no control class: pick one of the candidates and confirm; one patch, one undo step.
        const cands = built.scaffold?.candidates ?? [];
        const picked = cands[Math.min(scaffoldIndex, cands.length - 1)];
        const createWith = (control: string | undefined): void => {
            const apply = onPatchRef.current;
            if (!apply || lock !== null || control === undefined) return;
            const p = opsemFragCreatePatch(parseOpsem(text).spec, mm, control);
            if (!p) return;
            const r = apply(opsemEditPatchStep(p));
            if (!r.ok) { setScaffoldRefusal(r.reason); return; }
            setScaffoldRefusal(null);
            pending.current = { card: opsemEditPatchCard(p), patch: { before: r.before, replacements: r.replacements, insert: opsemEditPatchInserts(p) } };
        };
        const onScaffoldKey = (ev: ReactKeyboardEvent<HTMLUListElement>): void => {
            if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
                const by = ev.key === 'ArrowDown' ? 1 : -1;
                setScaffoldIndex(i => (Math.min(i, cands.length - 1) + by + cands.length) % cands.length);
            } else if (ev.key === 'Enter' || ev.key === ' ') createWith(picked);
            else return;
            ev.preventDefault();
            ev.stopPropagation();
        };
        return (
            <div ref={rootRef} className="opsem-frags__view" tabIndex={-1} onKeyDown={onKeyDown} {...OWN_UNDO_MARK}>
                {editBar}
                <div className="opsem-frags__body">
                    {cands.length === 0 ? (
                        <div className="opsem-graph opsem-graph--empty" role="status">
                            <i className="bi bi-puzzle" aria-hidden="true" />
                            {built.error}
                        </div>
                    ) : (
                        <div className="opsem-frags__scaffold" role="group" aria-label="Create the fragments">
                            <p className="opsem-frags__scaffold-text">
                                <i className="bi bi-puzzle" aria-hidden="true" />
                                {cands.length === 1
                                    ? `${cands[0]} is the only candidate control class: Create fragments writes control ${cands[0]} and an empty fragment for each of its classes.`
                                    : 'The semantics declares no control class. Pick the class whose objects are the positions of a run:'}
                            </p>
                            {cands.length > 1 && (
                                <ul className="opsem-frags__scaffold-list" role="listbox" tabIndex={0} aria-label="Candidate control classes"
                                    aria-activedescendant={`${menuId}-scaffold-${cands.indexOf(picked)}`} onKeyDown={onScaffoldKey}>
                                    {cands.map((c, i) => (
                                        <li key={c} id={`${menuId}-scaffold-${i}`} role="option" aria-selected={c === picked}
                                            className={'opsem-frags__scaffold-item' + (c === picked ? ' opsem-frags__scaffold-item--active' : '')}
                                            onMouseDown={ev => ev.preventDefault()} onClick={() => setScaffoldIndex(i)}>
                                            {c}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <button type="button" className="opsem-frags__bar-button opsem-frags__scaffold-button" disabled={!onPatch || lock !== null}
                                    title={lock ?? `Write control ${picked} and an empty fragment for every class of it, in one step`}
                                    onClick={() => createWith(picked)}>
                                <i className={`bi ${OP_ICON['create-fragments']}`} aria-hidden="true" />Create fragments
                            </button>
                            {scaffoldRefusal !== null && <span className="opsem-frags__box-refusal" role="alert" title={scaffoldRefusal}>{scaffoldRefusal}</span>}
                        </div>
                    )}
                </div>
            </div>
        );
    }
    const focusRule = focusOffset === null ? null
        : built.frags.fragments.flatMap(f => f.rules).find(r => r.rule !== null && r.span && r.span.start <= focusOffset && focusOffset < r.span.end)?.rule ?? null;
    const hot = hovered ?? (focusRule === null ? null : hotOf('', focusRule));
    const onHot = (h: string | null, span: OpsemSpan | null): void => { setHovered(h); onHoverSpan(span); };
    const onPick = (card: string, key: string | null): void => { run({ t: 'click', card, key }); };
    // A pending pick: the target each candidate node of its card stands for (`opsemFragCandidates`).
    const pickCard = edit.pick ? built.frags.fragments.find(f => f.cls === edit.pick!.card) : undefined;
    const normalExit = opsemFragNormalExit(built.frags.fragments);
    const candidates = pickCard
        ? new Map(opsemFragCandidates(built.frags, pickCard, mm).targets.flatMap(t => t.nodes.map(n => [n, t.target] as const)))
        : null;

    // P-2026-12-19-1342 (R-OPS-79): the path of the open constructs over the cards, one line, and the switch to the
    // cards of today; no run controls (the run pill has them, R-LN-7, R-LN-8).
    const rs = runShown;
    const win = rs ? opsemFragRunWindow(rs.run.cards.length, pathPin && pathPin.step === rs.step ? pathPin.end : null) : null;
    const runBar = rs && win ? (
        <div className="opsem-frags__run-bar">
            <nav className="opsem-frags__run-path" aria-label="Open constructs of the run" title={opsemFragRunPathText(rs.run.path)}>
                {rs.run.path.flatMap((st, i) => [
                    i > 0 ? <span key={`sep:${i}`} className="opsem-frags__run-sep" aria-hidden="true">›</span> : null,
                    <button key={st.objectId} type="button"
                            className={'opsem-frags__run-step' + (i === rs.run.path.length - 1 ? ' opsem-frags__run-step--last' : '')
                                + (runMode === 'run' && i >= win.from && i < win.to ? ' opsem-frags__run-step--shown' : '')}
                            title={`Show the cards that end with ${st.cls} ${st.binder}`}
                            onClick={() => { setRunMode('run'); setPathPin({ step: rs.step, end: i }); }}>
                        {`${st.cls} ${st.binder}${st.part ? `, ${st.part}` : ''}`}
                    </button>,
                ])}
            </nav>
            <button type="button" className="opsem-frags__bar-button opsem-frags__run-toggle"
                    title={runMode === 'run' ? 'Show every fragment, as with no run' : 'Show the open constructs of the run'}
                    onClick={() => setRunMode(m => (m === 'run' ? 'all' : 'run'))}>
                {runMode === 'run' ? 'All fragments' : 'Run'}
            </button>
        </div>
    ) : null;
    if (rs && win && runMode === 'run') {
        // The run cards are read-only: no selection, no edit bar.
        return (
            <div ref={rootRef} className="opsem-frags__view opsem-frags__view--run" tabIndex={-1} {...OWN_UNDO_MARK}>
                {runBar}
                <div className="opsem-frags__body">
                    <div ref={runRowRef} className="opsem-frags opsem-frags--run" aria-label="Fragments view during a run: the open constructs, outermost first">
                        {rs.run.cards.slice(win.from, win.to).map(c => (
                            <FragmentCard key={c.objectId} fragment={c.fragment} fontsLoaded={fontsLoaded} hot={hot} onHot={onHot}
                                          mode={opsemFragCardMode(c.fragment, built.cards.get(c.fragment.cls))} spec={built.spec ?? null}
                                          current={currentLit} band={bandOf(c.fragment.cls)} mm={mm} text={text} normalExit={normalExit} run={c} />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div ref={rootRef} className="opsem-frags__view" tabIndex={-1} onKeyDown={onKeyDown} {...OWN_UNDO_MARK}>
            {runBar}
            {editBar}
            {menuAnchor}
            {boxAnchor}
            <div className="opsem-frags__body">
                <div className="opsem-frags" aria-label="Fragments view: one control-flow fragment per class" onClick={() => run({ t: 'click', card: null, key: null })}>
                    {built.frags.fragments.map(f => {
                        const mode = opsemFragCardMode(f, built.cards.get(f.cls));
                        return (
                            <FragmentCard key={f.cls} fragment={f} fontsLoaded={fontsLoaded} hot={hot} onHot={onHot} mode={mode}
                                          selectedKey={edit.selected?.card === f.cls ? edit.selected.key : null}
                                          takes={ctx.locked === null && mode.kind === 'editable'} onPick={onPick} spec={built.spec ?? null}
                                          candidates={pickCard?.cls === f.cls ? candidates : null}
                                          pendingEdge={edit.pick?.op === 'retarget' && edit.selected?.card === f.cls ? edit.selected.key : null}
                                          boxed={labelBox?.card === f.cls && labelBox.key !== null
                                              ? { key: labelBox.key, line: labelBox.op === 'edit-test' ? 'pill' : labelBox.op === 'effects' ? 'effects' : 'head' } : null}
                                          current={currentLit} band={bandOf(f.cls)} supers={opsemBandSupers(mm, f.cls)} mm={mm} text={text} normalExit={normalExit}
                                          cardRef={el => { if (el) cardEls.current.set(f.cls, el); else cardEls.current.delete(f.cls); }} />
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
