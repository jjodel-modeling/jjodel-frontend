/**
 * opsemFragLayout: what a fragment of `opsemFragments` gives to the layout of the Fragments view (P-2026-12-12-1110,
 * slice S4), kept out of OpsemGraphView.tsx so it can be tested without the DOM, dagre or the run state. Pure.
 *
 * The notation is UML's for state machines (premise F8): the initial of a fragment a filled dot, its final a bull's
 * eye; the view draws them, this module sizes them. A `test` item of a written fragment (premise F7 option B,
 * R-OPS-28) is a pill node of the layout, joined to its position by an edge with no arrowhead and no label, and its two
 * rules leave the pill labelled `true` and `false` instead of carrying the guard and its negation. Derived fragments
 * have no tests and keep their guarded edges.
 *
 * A named exit (P-2026-12-12-1816, slice S5c, the notation ratified on 2026-12-12) is the UML exit point, a circle with
 * a cross: the fragment's own is a node of the layout, sized as the final with its name under it, and the arc of a
 * raising step enters it; a catch is a mark on the border of its slot node where its arc leaves, the arc an unnumbered
 * wiring as `final(x.f) -> T` is, labelled with the exit's name through the label path. The final stays a bull's eye.
 */

import dagre from '@dagrejs/dagre';
import type { TextMetamodel } from '../metamodel';
import { lintOpsem, OPSEM_DONE } from '../../../model/opsem/opsemCompile';
import { parseOpsem } from '../../../model/opsem/opsemParse';
import { opsemControlCandidates, opsemFragClasses, opsemFragKey, opsemFragments } from '../../../model/opsem/opsemFragments';
import type { OpsemFragAlt, OpsemFragment, OpsemFragments, OpsemFragNode, OpsemFragTest } from '../../../model/opsem/opsemFragments';
import { opsemModel } from '../../../model/opsem/opsemModel';
import { opsemPatchAddCatch, opsemPatchAddFragment, opsemPatchAddInitial, opsemPatchAddStep, opsemPatchAddWiring, opsemPatchCreateFragments, opsemPatchFragmentBinder, opsemPatchRaise, opsemPatchRetarget, opsemPatchSetEffects, opsemPatchSetFallback, opsemPatchSetGuard, opsemPatchSetTest, opsemPatchStepToTest } from '../../../model/opsem/opsemPatch';
import type { OpsemPatchAddress, OpsemPatchCreatePlan, OpsemPatchReplacement, OpsemPatchStep } from '../../../model/opsem/opsemPatch';
import type { OpsemDecl, OpsemDiagnostic, OpsemFragTarget, OpsemSpan, OpsemSpec } from '../../../model/opsem/opsemTypes';
import { opsemFragDrawing } from './opsemFragDraw';

/** The width of a character where the label's font cannot be measured (no DOM); node boxes keep it as their size. */
export const CHAR_W = 7;
export const LINE_H = 14;

export interface LabelLine { readonly text: string; readonly write: boolean }

/**
 * The neutral input of the layout (P-2026-12-10-2351): the Model view and the Fragments view both map their graphs
 * into it, so the dagre code is one. A node with no size gets the Model view's box for its label; a node with a
 * `parent` is laid out inside that node's box (a dagre compound; the parent has no edges of its own).
 */
export interface LayoutNode { readonly key: string; readonly label: string; readonly ghost?: boolean; readonly parent?: string; readonly width?: number; readonly height?: number }
export interface LayoutEdge<E> { readonly key: string; readonly from: string; readonly to: string; readonly lines: readonly LabelLine[]; readonly data: E }
export interface LayoutInput<E> {
    readonly nodes: readonly LayoutNode[];
    readonly edges: readonly LayoutEdge<E>[];
    readonly start?: string | null;
    /**
     * P-2026-12-14-0015: a node laid out below every node inside a block, `done` on the card of a frame, so the arcs that
     * enter it leave the block downwards instead of crossing the corridor of the entry arcs.
     */
    readonly below?: string;
    /**
     * P-2026-12-14-0015: each label that dagre leaves off its own arc (farther than `LABEL_REACH`, nearer another arc,
     * over a node, a label, an arc or a block's border) is moved beside its arc (`anchorLabels`); the card of a frame.
     */
    readonly anchorLabels?: boolean;
}

/** The numeral of a rule, as on its solid edges and its line (R-OPS-24): the rule's number in the whole text. */
export function ruleNumeral(rule: number): string {
    return rule >= 1 && rule <= 20 ? String.fromCodePoint(0x2460 + rule - 1) : `(${rule})`;
}

/** What a solid edge or a rule line lights: its rule, or the start declaration of its frame. */
export const hotOf = (cls: string, rule: number | null): string => (rule === null ? `start:${cls}` : `rule:${rule}`);

export interface FragEdgeData {
    /**
     * `test`: the line from a position to the pill of its test, arrowed like every arc (P-2026-12-14-1330), and since
     * P-2026-12-14-1805 the line from the source of a step to the pill of its effects (`link:effect:<i>`).
     */
    readonly kind: 'start' | 'rule' | 'attr' | 'test';
    /** The key of the node the edge enters. */
    readonly to: string;
    readonly hot: string | null;
    readonly span?: OpsemSpan;
    readonly tip: string;
    /** Of a catch's arc: the named exit it carries from the exit point on its slot (P-2026-12-12-1816). */
    readonly exit?: string;
}

/**
 * What a node of a card is drawn as: a node of the fragment, the pill of a test, or (P-2026-12-14-1805, R-OPS-54) the
 * pill of the effects of a step, `effect:<i>` for the arc `rule:<i>`.
 */
export type FragDrawKind = OpsemFragNode['kind'] | 'test' | 'effect';

/** The radius of the final's ring (its centre is a filled dot inside it) and of the initial's dot. */
export const EXIT_R = 10;
export const ENTRY_R = 5;
/** The pill of a test: its height, and the padding of its text on either side. */
export const PILL_H = 22;
export const PILL_PAD = 10;
/** The radius of the exit point of a catch, on the border of its slot node; the card's own exit point has `EXIT_R`. */
export const MARK_R = 5;

/**
 * An exit point of a card (P-2026-12-12-1816). `card`: the fragment's own named exit, the layout node `node`. `slot`: a
 * catch, a mark on the border of the slot node `node` where the arc `edge` leaves it.
 */
export interface FragExitPoint {
    readonly key: string;
    readonly at: 'card' | 'slot';
    readonly exit: string;
    readonly node: string;
    readonly edge?: string;
    readonly tip: string;
}

/**
 * The arc a line of a card belongs to, or `null`: `rule:<i>` for the line `link:effect:<i>` to or from the pill of a
 * step's effects (P-2026-12-14-1805); `<arc>` (`rule:<i>`, `attr:<i>`) for an exit `link:choice:<arc>:<j>` of the choice
 * of `x.f ?? T` (P-2026-12-16-2202), with or without its label. A click on such a line selects that arc.
 */
export function opsemFragArcOfLine(key: string): string | null {
    const m = /^link:effect:(\d+)$/.exec(key);
    if (m) return `rule:${m[1]}`;
    const c = /^link:choice:((?:rule|attr):\d+):\d+$/.exec(key);
    return c ? c[1] : null;
}

/**
 * The class of a node of a card, by what it is drawn as (P-2026-12-12-1816, moved here from the view so it is tested).
 * A position is `opsem-graph__node`; an exit point is no position (never styled as one, never current), nor is a test.
 */
export function fragNodeClass(kind: FragDrawKind, o: { readonly named?: boolean; readonly ghost?: boolean } = {}): string {
    switch (kind) {
        case 'entry': return 'opsem-frag__entry opsem-graph__initial';
        case 'test': return 'opsem-graph__test';
        // P-2026-12-16-2202: the choice of `x.f ?? T`, the test's pill with a solid border: decided at compile time.
        case 'choice': return 'opsem-graph__choice';
        // P-2026-12-14-1805 (R-OPS-54): the effects of a step, the test's pill and dashed border.
        case 'effect': return 'opsem-graph__test opsem-graph__effect';
        case 'block': return 'opsem-frag__block';
        case 'exit': return o.named ? exitPointClass('card') : 'opsem-frag__exit opsem-graph__final';
        default: return 'opsem-graph__node' + (o.ghost ? ' opsem-graph__node--ghost' : '') + (kind === 'done' ? ' opsem-graph__node--done' : '')
            + (kind === 'self' ? ' opsem-frag__self' : '') + (kind === 'place' ? ' opsem-frag__place' : '');
    }
}

/**
 * The size of a bull's eye with its caption under it, as the layout gets it: a named exit, and `done` drawn as one.
 * P-2026-12-14-1330: the unnamed final has no caption (`caption` false), so its box is the ring's, with no room under it;
 * the ring stays at `n.y - n.h / 2 + EXIT_R + 1`, which on this box is its centre.
 */
export function eyeSize(label: string, caption = true): { readonly width: number; readonly height: number } {
    if (!caption) return { width: 2 * EXIT_R + 2, height: 2 * EXIT_R + 2 };
    return { width: Math.max(2 * EXIT_R + 4, label.length * CHAR_W + 8), height: 2 * EXIT_R + LINE_H + 4 };
}

/**
 * P-2026-12-13-0015 (R-OPS-42): whether a node is `done` drawn as a bull's eye, the UML final node with its caption.
 * On the card of a frame it is; inside a fragment with a binder `done` stays the pill (`fragNodeClass('done')`).
 * Since P-2026-12-13-2245 the circle is the terminate (`doneTerminateClass`), same size and outer radius as the eye.
 */
export function fragDoneAsEye(kind: FragDrawKind, f: { readonly frame: boolean }): boolean {
    return kind === 'done' && f.frame;
}

/**
 * The class of `done` drawn as a bull's eye (R-OPS-42, R-OPS-43): the ring, dot and caption of the final. Unlike the
 * final, `done` is a position: it takes the current state when it is the current position `current` of the run.
 */
// TODO: cleanup: no longer used by the view since P-2026-12-13-2245, `done` is drawn as the terminate (doneTerminateClass).
export function doneEyeClass(current: string | null): string {
    return 'opsem-graph__final opsem-graph__final--done' + (current === OPSEM_DONE ? ' opsem-graph__node--current' : '');
}

/**
 * The radius of the filled disc of the terminate, inside its thick circle of radius `EXIT_R` (P-2026-12-13-2245). The
 * circle's stroke (`TERMINATE_STROKE`, twice the bull's eye's) is in the SCSS. P-2026-12-14-0015: the disc almost fills
 * the ring, a gap of 1 px between the ring's inner edge (`EXIT_R - TERMINATE_STROKE / 2`) and the disc, against the
 * bull's eye's 3.25 (`FINAL_DOT_R`), so the two read apart at a glance; it was `EXIT_R - 3.5`, a gap of 2.
 */
export const TERMINATE_DISC_R = EXIT_R - 2.5;
/** The radius of the dot of the bull's eye, the UML final node, inside its ring of radius `EXIT_R` (was a literal in the view). */
export const FINAL_DOT_R = EXIT_R - 4;
/** The strokes of the two rings, as the SCSS draws them (`opsem-graph__terminate-ring`, `opsem-graph__final-ring`). */
export const TERMINATE_STROKE = 3;
export const FINAL_STROKE = 1.5;

/**
 * P-2026-12-13-2245: the class of `done` drawn as the BPMN terminate end event, one thick circle with a filled disc and
 * the caption `done`, on the card of a frame (`fragDoneAsEye`) and in the Model view. `final` ends a construct and stays
 * the UML final node (`fragNodeClass('exit')`); `done` ends the run. A position: current when `current` is `done`.
 */
export function doneTerminateClass(current: string | null): string {
    return 'opsem-graph__terminate' + (current === OPSEM_DONE ? ' opsem-graph__node--current' : '');
}

/** The class of an exit point: the card's own, or the mark of a catch on its slot. */
export function exitPointClass(at: FragExitPoint['at']): string {
    return at === 'card' ? 'opsem-graph__exit-point' : 'opsem-graph__exit-point opsem-graph__exit-point--slot';
}

export interface FragmentLayout {
    readonly input: LayoutInput<FragEdgeData>;
    readonly kinds: ReadonlyMap<string, FragDrawKind>;
    /** The tests of a written fragment, by the key of their pill. */
    readonly tests: ReadonlyMap<string, OpsemFragTest>;
    /** The exit points of the card: its named exits, then its catches (P-2026-12-12-1816). */
    readonly points?: readonly FragExitPoint[];
}

/**
 * A fragment as the layout's input: the initial and the final sized as circles, the places inside their block, the
 * pill of each test sized to its text (`textWidth`, the view's measure; by default a fixed width per character).
 * P-2026-12-14-1805 (R-OPS-54): the effects of a step are a pill `effect:<i>` on its arc, sized to its text in the
 * writes' font (`textWidth(text, true)`). A step: an unnumbered line `link:effect:<i>` from its source into the pill
 * (kind `test`), then `rule:<i>` with the numeral and the guard from the pill to the target. A branch of a test: `rule:<i>`
 * with the numeral and the branch from the test's pill into the effects' pill, then an unnumbered `link:effect:<i>` (kind
 * `rule`) to the target. `rule:<i>` stays the arc that is selected, addressed and edited.
 */
// TODO: cleanup (P-2026-12-18-1555): no view draws this any more (opsemFragDraw + opsemFragRoute do); only the shape
// tests of opsemFragLayout, opsemOptionalSlot and opsemPartExitViews call it (26 sites), to be rewritten on the drawing.
export function fragmentLayout(f: OpsemFragment, textWidth: (text: string, write?: boolean) => number = t => t.length * CHAR_W): FragmentLayout {
    const kinds = new Map<string, FragDrawKind>(f.nodes.map(n => [n.key, n.kind]));
    const nodes: LayoutNode[] = f.nodes.map(n => {
        switch (n.kind) {
            case 'entry': return { key: n.key, label: '', width: 2 * ENTRY_R + 2, height: 2 * ENTRY_R + 2 };
            case 'block': return { key: n.key, label: `${n.label} «list»` };
            case 'exit': return { key: n.key, label: n.label, ...eyeSize(n.label, n.named !== undefined) };
            case 'done': return fragDoneAsEye('done', f) ? { key: n.key, label: n.label, ...eyeSize(n.label) } : { key: n.key, label: n.label, ...(n.parent ? { parent: n.parent } : {}) };
            case 'ghost': return { key: n.key, label: n.label, ghost: true };
            case 'choice': return { key: n.key, label: n.label, width: Math.ceil(textWidth(n.label)) + 2 * PILL_PAD, height: PILL_H };
            default: return { key: n.key, label: n.label, ...(n.parent ? { parent: n.parent } : {}) };
        }
    });
    const points: FragExitPoint[] = f.nodes.filter(n => n.kind === 'exit' && n.named !== undefined).map(n => ({
        key: n.key, at: 'card', exit: n.named!, node: n.key, tip: `exit ${n.named}: raised here, caught by a fragment that contains ${f.binder}`,
    }));
    const tests = new Map((f.tests ?? []).map(t => [t.key, t]));
    for (const t of tests.values()) {
        nodes.push({ key: t.key, label: t.test, width: Math.ceil(textWidth(t.test)) + 2 * PILL_PAD, height: PILL_H });
        kinds.set(t.key, 'test');
    }
    const edges: LayoutEdge<FragEdgeData>[] = [];
    // A written fragment's own `initial` edge enters the position elsewhere: then no implied edge into self.
    const entered = f.edges.some(e => e.rule === null && e.from.k === 'entry');
    if (!f.frame && !entered) edges.push({ key: 'entry', from: 'I', to: 'self', lines: [], data: { kind: 'start', to: 'self', hot: null, tip: `initial of ${f.binder}` } });
    for (const t of tests.values()) {
        edges.push({ key: `probe:${t.key}`, from: 'self', to: t.key, lines: [],
            data: { kind: 'test', to: t.key, hot: null, span: t.span, tip: `the test of ${f.binder}: ${t.test}` } });
    }
    // P-2026-12-14-1330: the rule lines left the card; the text of an arc's rule opens its tooltip (two branches of one
    // test: the item's text once, with the arc's branch).
    const ruleText = new Map(f.rules.filter(r => r.text).map(r => [r.rule, r.text]));
    const labels = new Map(f.nodes.map(n => [n.key, n.label]));
    /**
     * P-2026-12-16-2202: an alternative of a choice `x.f ?? T` is an unnumbered exit `link:<choice>:<i>` from the choice
     * node, kind of its arc, once per target; the arc itself goes into the choice once per place it leaves from (a catch on
     * a list leaves two). `true` when that arc is drawn already. Alfonso 2026-12-17 13:49: one label only, `null`, plain,
     * on the exit to the fallback; the exit to `x.f` has none (its edge and the choice still select the arc).
     */
    const drawn = new Set<string>();
    const viaChoice = (alt: OpsemFragAlt, i: number, from: string, to: string, kind: FragEdgeData['kind'], hot: string | null, span?: OpsemSpan): boolean => {
        const c = alt.choice!;
        const what = alt.empty ? 'null' : 'present';
        if (!drawn.has(`${c} ${what} ${to}`)) {
            drawn.add(`${c} ${what} ${to}`);
            edges.push({ key: `link:${c}:${i}`, from: c, to, lines: alt.empty ? [{ text: 'null', write: false }] : [],
                data: { kind, to, hot, tip: `${labels.get(c) ?? c} ${what}: decided per object when the program is compiled`, ...(span ? { span } : {}) } });
        }
        if (drawn.has(`${c} from ${from}`)) return true;
        drawn.add(`${c} from ${from}`);
        return false;
    };
    f.edges.forEach((e, i) => {
        const choice = e.alt?.choice;
        const alt = e.alt && !choice ? `«${e.alt.empty ? 'empty' : 'non-empty'}»` : '';
        const numeral = e.rule === null ? '' : ruleNumeral(e.rule);
        const test = e.test ? tests.get(e.test.key) : undefined;
        // The branch of a test leaves its pill and says which branch it is; the guard is the pill's.
        const head = [numeral, test ? String(e.test!.branch) : e.guard, alt].filter(Boolean).join(' ');
        const lines: LabelLine[] = head ? [{ text: head, write: false }] : [];
        const what = e.rule === null ? `start of ${f.cls} ${f.binder}` : `rule ${e.rule} on ${f.binder}`;
        const guard = test ? `${e.test!.branch} branch of ${test.test}` : e.guard;
        const text = ruleText.get(e.rule);
        const tip = `${text ? `${text}\n` : ''}${what}${guard ? `: ${guard}` : ''}${alt ? ` ${alt}` : ''}${e.effects.length ? `\n${e.effects.join(', ')}` : ''}`;
        const from = test ? test.key : opsemFragKey(e.from);
        if (choice && viaChoice(e.alt!, i, from, opsemFragKey(e.to), 'rule', hotOf(f.cls, e.rule), e.span)) return;
        const to = choice ?? opsemFragKey(e.to);
        const data: FragEdgeData = { kind: 'rule', to, hot: hotOf(f.cls, e.rule), tip, ...(e.span ? { span: e.span } : {}) };
        if (!e.effects.length) {
            edges.push({ key: `rule:${i}`, from, to, lines, data });
            return;
        }
        const effects = e.effects.join(', ');
        const pill = `effect:${i}`;
        nodes.push({ key: pill, label: effects, width: Math.ceil(textWidth(effects, true)) + 2 * PILL_PAD, height: PILL_H });
        kinds.set(pill, 'effect');
        if (test) {
            edges.push({ key: `rule:${i}`, from, to: pill, lines, data: { ...data, to: pill } });
            edges.push({ key: `link:${pill}`, from: pill, to, lines: [], data });
        } else {
            edges.push({ key: `link:${pill}`, from, to: pill, lines: [], data: { ...data, kind: 'test', to: pill } });
            edges.push({ key: `rule:${i}`, from: pill, to, lines, data });
        }
    });
    // P-2026-12-14-1330: a wiring (attribute `final`) into the unnamed final carries no `final`; a catch keeps its exit's name.
    // P-2026-12-14-1805 (R-OPS-52): no wiring carries it, whatever it points to (a position, `done`); no numeral says it.
    f.links.forEach((l, i) => {
        const choice = l.alt?.choice;
        const alt = l.alt && !choice ? ` «${l.alt.empty ? 'empty' : 'non-empty'}»` : '';
        const from = opsemFragKey(l.from);
        if (choice && viaChoice(l.alt!, i, from, opsemFragKey(l.to), 'attr', null)) return;
        const to = choice ?? opsemFragKey(l.to);
        const text = !l.caught && l.attr === 'final' ? alt.trim() : `${l.attr}${alt}`;
        edges.push({ key: `attr:${i}`, from, to, lines: text ? [{ text, write: false }] : [],
            data: { kind: 'attr', to, hot: null, tip: `${l.attr}: ${l.via || 'no equation'}`, ...(l.caught ? { exit: l.attr } : {}) } });
        if (!l.caught) return;
        const slot = l.from.k === 'sub' || l.from.k === 'place' ? `${f.binder}.${l.from.feature}` : (labels.get(from) ?? from);
        points.push({ key: `catch:${i}`, at: 'slot', exit: l.attr, node: from, edge: `attr:${i}`, tip: `${l.attr} of ${slot}: caught here` });
    });
    // P-2026-12-14-0015: on the card of a frame `done` goes under the blocks, out of the corridor of the entry arcs.
    // Its labels are anchored on their own arcs, which dagre does not do on the corners of the arcs around the blocks.
    const below = f.frame && f.nodes.some(n => n.kind === 'done') ? { below: 'done' } : {};
    return { input: { nodes, edges, ...below, ...(f.frame ? { anchorLabels: true } : {}) }, kinds, tests, points };
}

// ── the layout (moved from OpsemGraphView.tsx, P-2026-12-14-0015) ─────────────
//
// dagre stays behind the view's lazy import: this module reaches the main chunk only as types (TextualTab.tsx).

/** The height of a node with no size: the Model view's box. */
export const NODE_H = 30;
/** The gap between an edge and the label beside it, and the padding of a label's box around its measured text. */
export const LABEL_OFFSET = 6;
export const LABEL_PAD = 6;

export interface Box { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
export interface PlacedEdge<E> { readonly key: string; readonly points: readonly { x: number; y: number }[]; readonly label: Box | null; readonly lines: readonly LabelLine[]; readonly data?: E }
export interface Placed<E> {
    readonly nodes: ReadonlyMap<string, Box & { readonly label: string; readonly ghost: boolean }>;
    readonly edges: readonly PlacedEdge<E>[];
    readonly width: number;
    readonly height: number;
}

/** The key of the Model view's start dot, an extra node of the layout. */
export const START = '__start';
/** The prefix of the keys of the edges that only rank `LayoutInput.below`. */
const BELOW = '__below:';

/**
 * The layout: dagre top to bottom, edge labels as dagre's label boxes. `measure` gives the rendered widths of label
 * lines: the view passes its DOM measure (`measureLines`), the bench the default, a fixed width per character.
 */
export function place<E>(input: LayoutInput<E>, measure: (lines: readonly LabelLine[]) => number[] = lines => lines.map(l => l.text.length * CHAR_W)): Placed<E> {
    const names = new Map<string, LayoutNode>();
    for (const n of input.nodes) if (!names.has(n.key)) names.set(n.key, n);
    const compound = input.nodes.some(n => n.parent !== undefined);

    // Every label beside its edge, on its right (P-2026-12-10-2350): dagre reserves the label's measured box plus the
    // offset in the label's rank, and the edge runs along the left side of that box, never through the text.
    const pending = input.edges.map(e => ({ ...e, width: 0, height: 0 }));
    const widths = measure(pending.flatMap(p => p.lines));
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
        // P-2026-12-14-0015: `below` one rank under every node of a block that no edge leaves (the deepest of its chains),
        // through edges that only rank: no label, never drawn (dropped from the result).
        if (input.below !== undefined && names.has(input.below)) {
            const leaves = new Set(input.edges.map(e => e.from));
            for (const [key, n] of names) {
                if (n.parent !== undefined && key !== input.below && !leaves.has(key)) g.setEdge(key, input.below, { width: 0, height: 0, minlen: 1 }, `${BELOW}${key}`);
            }
        }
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
    const edges = g.edges().filter(ref => !(ref.name ?? '').startsWith(BELOW)).map((ref): PlacedEdge<E> => {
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
    const width = gg.width ?? 0, height = gg.height ?? 0;
    if (!input.anchorLabels) return { nodes, edges, width, height };
    const blocks = new Set(input.nodes.flatMap(n => (n.parent !== undefined ? [n.parent] : [])));
    return { nodes, edges: anchorLabels(edges, nodes, blocks, width, height), width, height };
}

// ── labels anchored on their own arcs (P-2026-12-14-0015) ─────────────────────

type Pt = { readonly x: number; readonly y: number };

/** The farthest a label's box may sit from the polyline of its own arc. */
export const LABEL_REACH = 12;

/**
 * The curve the view draws through an arc's points (`pathOf`: Catmull-Rom as cubic segments), sampled `per` times a
 * segment, so a label is kept off the curve and not only off the polyline.
 */
export function curveOf(points: readonly Pt[], per = 16): Pt[] {
    if (points.length < 2) return [...points];
    const p = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
    const out: Pt[] = [points[0]];
    for (let i = 0; i < points.length - 1; i++) {
        const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2);
        const c1 = { x: b.x + (c.x - a.x) / 6, y: b.y + (c.y - a.y) / 6 };
        const c2 = { x: c.x - (e.x - b.x) / 6, y: c.y - (e.y - b.y) / 6 };
        for (let k = 1; k <= per; k++) {
            const s = k / per, u = 1 - s;
            out.push({ x: u * u * u * b.x + 3 * u * u * s * c1.x + 3 * u * s * s * c2.x + s * s * s * c.x, y: u * u * u * b.y + 3 * u * u * s * c1.y + 3 * u * s * s * c2.y + s * s * s * c.y });
        }
    }
    return out;
}

// ── the open arrowhead of an arc (P-2026-12-14-0950) ─────────────────────────────────────────────────────────────

/** The length of an arrowhead along its edge, and its half-width, in user space: one size, highlighted or not. */
export const HEAD_LEN = 9;
export const HEAD_HALF = 4.5;

/** A cubic Bezier segment: start, two control points, end. */
export type Cubic = readonly [Pt, Pt, Pt, Pt];

/** The cubic segments the view draws through an arc's points (`pathOf`: Catmull-Rom). */
export function arcCubics(points: readonly Pt[]): Cubic[] {
    const p = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
    const out: Cubic[] = [];
    for (let i = 0; i < points.length - 1; i++) {
        const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2);
        out.push([b, { x: b.x + (c.x - a.x) / 6, y: b.y + (c.y - a.y) / 6 }, { x: c.x - (e.x - b.x) / 6, y: c.y - (e.y - b.y) / 6 }, c]);
    }
    return out;
}

const cubicAt = ([p0, p1, p2, p3]: Cubic, s: number): Pt => {
    const u = 1 - s;
    return { x: u * u * u * p0.x + 3 * u * u * s * p1.x + 3 * u * s * s * p2.x + s * s * s * p3.x, y: u * u * u * p0.y + 3 * u * u * s * p1.y + 3 * u * s * s * p2.y + s * s * s * p3.y };
};

/** The part of a cubic from its start to the parameter `s` (de Casteljau). */
const cubicHead = ([p0, p1, p2, p3]: Cubic, s: number): Cubic => {
    const mix = (a: Pt, b: Pt): Pt => ({ x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s });
    const a = mix(p0, p1), b = mix(p1, p2), c = mix(p2, p3);
    const d = mix(a, b), e = mix(b, c);
    return [p0, a, d, mix(d, e)];
};

/** The props of the head's `<path>`: two strokes meeting at the tip, never filled (the UML open arrow). */
export interface OpsemHeadPath {
    readonly d: string;
    readonly className: string;
    readonly fill: 'none';
}

export interface OpsemArcHead {
    /** The edge's line: the curve up to the point at arc length `L - HEAD_LEN`, then straight to the tip. */
    readonly line: string;
    readonly head: OpsemHeadPath;
    readonly tip: Pt;
    /** The point of the curve at arc length `L - HEAD_LEN` (the start, on an arc shorter than the head). */
    readonly from: Pt;
    /** The head's axis, in degrees (SVG frame, y down): the chord from `from` to `tip`. */
    readonly angle: number;
}

const fmt = (n: number): string => String(Math.round(n * 100) / 100);

/**
 * P-2026-12-14-0950: the open arrowhead of an arc, oriented along the visible approach of the edge. A marker with
 * `orient="auto"` follows the tangent of the last point, which on a curve that bends near its end points elsewhere
 * than the eye reads; here the head's axis is the chord of the last `HEAD_LEN` of the curve, and the line runs along
 * that chord under the head, so the axis and the shaft agree. Size in user space: `on` changes the class, never the
 * geometry. Pure; `per` samples a segment to measure the arc length.
 */
export function opsemArcHeadOfCubics(cubics: readonly Cubic[], on: boolean, per = 64): OpsemArcHead {
    const className = 'opsem-graph__line opsem-graph__head' + (on ? ' opsem-graph__head--on' : '');
    if (cubics.length === 0) return { line: '', head: { d: '', className, fill: 'none' }, tip: { x: 0, y: 0 }, from: { x: 0, y: 0 }, angle: 0 };
    const start = cubics[0][0];
    const tip = cubics[cubics.length - 1][3];
    // Walk back from the tip, sample by sample, until HEAD_LEN of curve lies behind.
    let left = HEAD_LEN;
    let cut: { seg: number; s: number } | null = null;
    for (let j = cubics.length - 1; j >= 0 && !cut; j--) {
        let q = cubics[j][3];
        for (let k = per - 1; k >= 0; k--) {
            const s = k / per;
            const r = cubicAt(cubics[j], s);
            const len = Math.hypot(q.x - r.x, q.y - r.y);
            if (len >= left) { cut = { seg: j, s: s + (1 / per) * (1 - left / len) }; break; }
            left -= len;
            q = r;
        }
    }
    const from = cut ? cubicAt(cubics[cut.seg], cut.s) : start;
    let line = `M ${fmt(start.x)} ${fmt(start.y)}`;
    if (cut) {
        const kept = [...cubics.slice(0, cut.seg), cubicHead(cubics[cut.seg], cut.s)];
        for (const [, c1, c2, e] of kept) line += ` C ${fmt(c1.x)} ${fmt(c1.y)} ${fmt(c2.x)} ${fmt(c2.y)} ${fmt(e.x)} ${fmt(e.y)}`;
    }
    line += ` L ${fmt(tip.x)} ${fmt(tip.y)}`;
    const rad = Math.atan2(tip.y - from.y, tip.x - from.x);
    const ux = Math.cos(rad), uy = Math.sin(rad);
    const wing = (side: number): Pt => ({ x: tip.x - HEAD_LEN * ux - side * HEAD_HALF * uy, y: tip.y - HEAD_LEN * uy + side * HEAD_HALF * ux });
    const w1 = wing(1), w2 = wing(-1);
    const d = `M ${fmt(w1.x)} ${fmt(w1.y)} L ${fmt(tip.x)} ${fmt(tip.y)} L ${fmt(w2.x)} ${fmt(w2.y)}`;
    return { line, head: { d, className, fill: 'none' }, tip, from, angle: rad * 180 / Math.PI };
}

/** The open arrowhead of an arc drawn through `points` (the curve of `pathOf`). */
export function opsemArcHead(points: readonly Pt[], on: boolean): OpsemArcHead {
    return opsemArcHeadOfCubics(arcCubics(points), on);
}

/**
 * Whether an arc carries an arrowhead: every arc. P-2026-12-14-1330: the line to the pill of a test too, which had none;
 * the pill reads as no position by its dashed border (SCSS `opsem-graph__test rect`), not by an unarrowed line.
 */
export function opsemArcHasHead(kind: FragEdgeData['kind'] | undefined): boolean {
    void kind;
    return true;
}

const boxPointDist =(b: Box, q: Pt): number => Math.hypot(Math.max(Math.abs(q.x - b.x) - b.w / 2, 0), Math.max(Math.abs(q.y - b.y) - b.h / 2, 0));

const pointSegDist = (q: Pt, a: Pt, b: Pt): number => {
    const dx = b.x - a.x, dy = b.y - a.y;
    const l = dx * dx + dy * dy;
    const s = l === 0 ? 0 : Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / l));
    return Math.hypot(q.x - a.x - s * dx, q.y - a.y - s * dy);
};

/** Whether the segment a-b meets the box (Liang-Barsky). */
const segMeetsBox = (a: Pt, b: Pt, box: Box): boolean => {
    let lo = 0, hi = 1;
    const dx = b.x - a.x, dy = b.y - a.y;
    const clip = (p: number, q: number): boolean => {
        if (p === 0) return q >= 0;
        const r = q / p;
        if (p < 0) { if (r > hi) return false; if (r > lo) lo = r; } else { if (r < lo) return false; if (r < hi) hi = r; }
        return true;
    };
    return clip(-dx, a.x - (box.x - box.w / 2)) && clip(dx, box.x + box.w / 2 - a.x) && clip(-dy, a.y - (box.y - box.h / 2)) && clip(dy, box.y + box.h / 2 - a.y);
};

/** The distance between a box and a polyline: 0 when they meet. */
export function boxPolylineDist(box: Box, pts: readonly Pt[]): number {
    if (pts.length === 1) return boxPointDist(box, pts[0]);
    const corners = [-1, 1].flatMap(sx => [-1, 1].map(sy => ({ x: box.x + sx * box.w / 2, y: box.y + sy * box.h / 2 })));
    let d = Infinity;
    for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1];
        if (segMeetsBox(a, b, box)) return 0;
        d = Math.min(d, boxPointDist(box, a), boxPointDist(box, b), ...corners.map(c => pointSegDist(c, a, b)));
    }
    return d;
}

const boxesMeet = (a: Box, b: Box, pad = 0): boolean =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 + pad && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + pad;
const boxWithin = (a: Box, b: Box, pad = 0): boolean =>
    a.x - a.w / 2 >= b.x - b.w / 2 + pad && a.x + a.w / 2 <= b.x + b.w / 2 - pad && a.y - a.h / 2 >= b.y - b.h / 2 + pad && a.y + a.h / 2 <= b.y + b.h / 2 - pad;

/**
 * P-2026-12-14-0015: every label on its own arc. dagre puts a label beside the point of its rank, pushed off by the
 * slope there; on a corner that leaves it 20 px and more from its arc, or nearer another arc. A label that reads as its
 * arc's (`LABEL_REACH` from the polyline, nearer it than any other, clear of the nodes, the other labels, every curve
 * and the borders of the blocks) stays; any other is moved to the nearest such place beside a segment of its arc. The
 * card keeps dagre's size. Pure: the bench measures it.
 */
export function anchorLabels<E>(edges: readonly PlacedEdge<E>[], nodes: Placed<E>['nodes'], blocks: ReadonlySet<string>, width: number, height: number): PlacedEdge<E>[] {
    const curves = edges.map(e => curveOf(e.points));
    const solid = [...nodes].filter(([k]) => !blocks.has(k)).map(([, n]) => n);
    const frames = [...nodes].filter(([k]) => blocks.has(k)).map(([, n]) => n);
    // The caption of a block, top left inside its border, as the view writes it.
    const captions = frames.map(n => ({ x: n.x - n.w / 2 + 4 + (n.label.length * CHAR_W + 8) / 2, y: n.y - n.h / 2 + (LINE_H + 4) / 2, w: n.label.length * CHAR_W + 8, h: LINE_H + 4 }));
    const fits = (i: number, b: Box, kept: readonly Box[]): boolean => {
        if (b.x - b.w / 2 < 0 || b.x + b.w / 2 > width || b.y - b.h / 2 < 0 || b.y + b.h / 2 > height) return false;
        if (solid.some(n => boxesMeet(b, n, 2)) || captions.some(c => boxesMeet(b, c, 2)) || kept.some(k => boxesMeet(b, k, 2))) return false;
        if (frames.some(f => boxesMeet(b, f, 2) && !boxWithin(b, f, 2))) return false;
        if (curves.some(c => boxPolylineDist(b, c) < 2)) return false;
        const own = boxPolylineDist(b, edges[i].points);
        return own <= LABEL_REACH && edges.every((e, j) => j === i || e.points.length === 0 || boxPolylineDist(b, e.points) > own);
    };
    const out = [...edges];
    const kept: Box[] = [];
    const moving: number[] = [];
    edges.forEach((e, i) => {
        if (!e.label) return;
        if (fits(i, e.label, [])) kept.push(e.label); else moving.push(i);
    });
    for (const i of moving) {
        const e = edges[i], l = e.label!;
        let best: { box: Box; score: number } | null = null;
        for (let s = 0; s + 1 < e.points.length; s++) {
            const a = e.points[s], b = e.points[s + 1];
            for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
                const q = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
                for (let d = LABEL_OFFSET; d <= LABEL_REACH; d += 2) {
                    const ox = d + l.w / 2, oy = d + l.h / 2;
                    for (const [x, y] of [[q.x + ox, q.y], [q.x - ox, q.y], [q.x + ox, q.y + oy], [q.x - ox, q.y + oy], [q.x + ox, q.y - oy], [q.x - ox, q.y - oy]]) {
                        const box = { x, y, w: l.w, h: l.h };
                        const score = Math.hypot(x - l.x, y - l.y);
                        if ((!best || score < best.score) && fits(i, box, kept)) best = { box, score };
                    }
                }
            }
        }
        if (!best) continue;
        kept.push(best.box);
        out[i] = { ...e, label: best.box };
    }
    return out;
}

export type FragBuilt = { readonly error: string } | { readonly frags: OpsemFragments };

/**
 * The fragments of a semantics text, or the message the view shows instead. The check runs on the desugared core
 * (`lintOpsem`), so a text written in fragments draws (P-2026-12-12-1110); `opsemFragments` gets the parsed spec, with
 * its fragments. A fragment the desugarer does not read yet (`fragment-unsupported`) does not stop the view: its card
 * says so.
 */
export function opsemFragmentsOf(text: string, mm: TextMetamodel): FragBuilt {
    const parsed = parseOpsem(text);
    if (parsed.errors.length > 0) return { error: `The semantics has ${parsed.errors.length} syntax error${parsed.errors.length === 1 ? '' : 's'}: see Problems.` };
    const lint = lintOpsem(text, mm);
    const n = lint.diagnostics.filter(d => d.severity === 'error' && d.code !== 'fragment-unsupported').length;
    if (n > 0) return { error: `The semantics does not check against the metamodel (${n} error${n === 1 ? '' : 's'}): see Problems.` };
    const frags = opsemFragments(lint.spec, mm, text);
    if (!frags) return { error: 'The semantics declares no control class: see Problems.' };
    if (frags.fragments.length === 0) return { error: `No concrete class conforms to ${frags.control}: there is no fragment to draw.` };
    return { frags };
}

// ── addresses for the card editor (P-2026-12-12-2014, slice S8b-1) ───────────
//
// Report discovery_2026-12-12_jjsem_fragment_editing_ui.md §3, §4. An address is rebuilt from the current parse after
// every patch (R-OPS-39): these helpers take the spec and the fragments of that parse and keep nothing.

type FragmentDecl = Extract<OpsemDecl, { k: 'fragment' }>;

/** The `fragment` declaration of `cls` in `spec`: the first, as `opsemFragments` reads it. */
const declOf = (spec: OpsemSpec, cls: string): FragmentDecl | undefined =>
    spec.decls.find((d): d is FragmentDecl => d.k === 'fragment' && d.cls === cls);

/** A card whose drawing comes from items: written and read. A derived card or one not read has nothing to address. */
const editable = (f: OpsemFragment): boolean => f.written === true && !f.unsupported;

/** The index of the item of `decl` whose span is `span`, or -1. */
const itemAt = (decl: FragmentDecl, span: OpsemSpan): number => decl.items.findIndex(i => i.span.start === span.start && i.span.end === span.end);

/**
 * The address of what a key of a card's layout stands for: an arc `rule:<i>` (a step, an `initial` arc, or a branch of a
 * test, with its branch), an unnumbered arc `attr:<i>` (a wiring or a catch), the line to a pill `probe:test:<n>` and the
 * pill `test:<n>` (the test). `null` for the implied `entry` edge, a node, a derived card or a card not read.
 */
export function opsemFragAddress(spec: OpsemSpec, f: OpsemFragment, key: string): OpsemPatchAddress | null {
    if (!editable(f)) return null;
    const decl = declOf(spec, f.cls);
    if (!decl) return null;
    const pill = /^(?:probe:)?test:(\d+)$/.exec(key);
    if (pill) {
        const item = Number(pill[1]);
        return decl.items[item]?.k === 'test' ? { fragment: f.cls, item } : null;
    }
    const m = /^(rule|attr):(\d+)$/.exec(key);
    if (!m) return null;
    const part = m[1] === 'rule' ? f.edges[Number(m[2])] : f.links[Number(m[2])];
    if (!part?.span) return null;
    const item = itemAt(decl, part.span);
    if (item < 0) return null;
    const test = m[1] === 'rule' ? f.edges[Number(m[2])].test : undefined;
    return test ? { fragment: f.cls, item, branch: test.branch } : { fragment: f.cls, item };
}

/**
 * The target a node of a written card stands for, as an operation of `opsemPatch` takes it: the position `self` is the
 * binder, a slot `sub:<f>`, its block `block:<f>` and the block's `first` place are `x.f`, the final is `final`, `done`
 * is `done`, a named exit is its name. `null` for the other places, a ghost, the initial, a pill, a derived card.
 */
export function opsemFragTargetOf(f: OpsemFragment, key: string): string | null {
    if (!f.written) return null;
    const node = f.nodes.find(n => n.key === key);
    if (!node) return null;
    switch (node.kind) {
        case 'self': return f.binder;
        case 'sub': return node.label;
        case 'block': return node.label;
        case 'place': {
            const m = /^place:(.+):first$/.exec(key);
            return m ? `${f.binder}.${m[1]}` : null;
        }
        case 'exit': return node.named ?? 'final';
        case 'done': return 'done';
        default: return null;
    }
}

/** A target a pick offers, with the keys of the nodes of the card that stand for it (none when the card does not draw it). */
export interface OpsemFragCandidate {
    readonly target: string;
    readonly nodes: readonly string[];
}

export interface OpsemFragCandidates {
    /** The binder, the slots drawn, `final`, `done`, the card's named exits; a frame has no binder and no final. */
    readonly targets: readonly OpsemFragCandidate[];
    /** The control-typed slots of the class that the card does not draw, as `x.f`, in feature order: the `Other slot` list. */
    readonly other: readonly string[];
}

/**
 * The candidate targets of a written card for a pick (report §4.1, §4.3). The binder, `final` and `done` are offered on a
 * position even when the card does not draw them. A computed target `{ e }` is the caller's own box, not listed. A card
 * not read is answered too, from what it draws (its I and self): an unwired control slot is the lint's `fragment-unwired`,
 * so a slot the card does not draw is met only on a card not read. A derived card has no target to offer.
 */
export function opsemFragCandidates(frags: OpsemFragments, f: OpsemFragment, mm: TextMetamodel): OpsemFragCandidates {
    if (!f.written) return { targets: [], other: [] };
    const targets = new Map<string, string[]>();
    const offer = (target: string, key?: string): void => {
        const keys = targets.get(target) ?? [];
        if (key !== undefined) keys.push(key);
        targets.set(target, keys);
    };
    if (!f.frame) offer(f.binder);
    for (const n of f.nodes) {
        const t = opsemFragTargetOf(f, n.key);
        if (t !== null && !(f.frame && (n.kind === 'self' || t === 'final'))) offer(t, n.key);
    }
    if (!f.frame) offer('final');
    offer('done');
    const m = opsemModel(mm, []);
    // TODO: cleanup. P-2026-12-16-1112 (R-OPS-57): an editable card draws every control slot, so this row is empty there.
    const other = m.features(f.cls)
        .filter(x => x.kind === 'containment' && m.isA(x.type, frags.control))
        .map(x => `${f.binder}.${x.name}`)
        .filter(t => !targets.has(t));
    const order = (t: string): number => (t === f.binder ? 0 : t === 'final' ? 2 : t === 'done' ? 3 : f.nodes.some(n => n.named === t) ? 4 : 1);
    const list = [...targets].map(([target, nodes]) => ({ target, nodes }));
    return { targets: list.map((c, i) => ({ c, i })).sort((a, b) => order(a.c.target) - order(b.c.target) || a.i - b.i).map(x => x.c), other };
}

/** What a click may select on a card: keys of its layout's edges and nodes (report §4.2). */
export interface OpsemFragSelectable {
    readonly edges: readonly string[];
    readonly nodes: readonly string[];
}

/**
 * The selectable parts of a card: on a written card that is read, every arc that is an item (steps, `initial` arcs,
 * branches, wirings, catches) and the line to a pill; the position, the slots, a block and its `first` place, the pills.
 * Not the implied entry edge, ghosts, the other places, `done`, the final or an exit point. Nothing on a derived card or
 * on a card not read. Given the parse (`spec`, P-2026-12-12-2148), also the initial dot `I` of a fragment with no `initial` item.
 */
export function opsemFragSelectable(f: OpsemFragment, spec?: OpsemSpec): OpsemFragSelectable {
    if (!editable(f)) return { edges: [], nodes: [] };
    // P-2026-12-18-1555: the parts of the drawing (`opsemFragDraw`). The white node is the position and its test or
    // its step; a connector is `final(x.f)`; the arc into a connector selects the connector, so it is no edge here.
    const d = opsemFragDrawing(f);
    const edges = d.arcs.filter(a => a.id !== 'entry' && a.kind !== 'conn').map(a => a.id);
    const nodes = d.nodes.filter(n => {
        const k = n.id;
        return k === 'self' || n.shape === 'slot' || n.shape === 'list' || n.shape === 'connector' || (n.shape === 'place' && k.endsWith(':first'))
            // P-2026-12-12-2148 (slice S8b-3, report §4.4): the initial dot of a fragment with no `initial` item, for Start at.
            || (n.shape === 'initial' && spec !== undefined && !(declOf(spec, f.cls)?.items.some(i => i.k === 'arc' && i.source.k === 'initial') ?? true));
    }).map(n => n.id);
    return { edges, nodes };
}

/**
 * P-2026-12-18-1555: the item the white node `self` of a written card stands for besides the position: its test (the
 * whole test, no branch) when it shows one, its step when it shows the effects of its one step (Assign); else `null`.
 */
export function opsemFragSelfAddress(spec: OpsemSpec, f: OpsemFragment): OpsemPatchAddress | null {
    if (!editable(f)) return null;
    const d = opsemFragDrawing(f);
    const shows = d.nodes.find(n => n.id === 'self')?.shows;
    if (shows !== 'test' && shows !== 'effects') return null;
    const arc = d.arcs.find(a => a.kind === 'rule' && a.from === 'self' && (shows === 'effects' || f.edges[Number(a.id.slice('rule:'.length))]?.test !== undefined));
    const at = arc ? opsemFragAddress(spec, f, arc.id) : null;
    return at && shows === 'test' ? { fragment: at.fragment, item: at.item } : at;
}

/**
 * `offset` of the text before a patch, mapped into the text after it; `null` when the replacements remove it. An insertion
 * at `offset` pushes it on.
 */
function offsetAfter(offset: number, replacements: readonly OpsemPatchReplacement[]): number | null {
    let shift = 0;
    for (const r of [...replacements].sort((a, b) => a.start - b.start)) {
        if (r.start <= offset && offset < r.end) return null;
        if (r.end <= offset) shift += r.text.length - (r.end - r.start);
    }
    return offset + shift;
}

/**
 * The selection after a patch (report §4.3): carried as an offset, not an address. `selected`, an address in the text
 * before the patch, travels as its item's start; with no `selected`, the patch is an insertion and the offset is the first
 * non-blank character it inserts other than a `;`. After the new parse (`after`), the item whose span contains that offset is selected, in
 * the fragment of `selected` (or the one that holds the insertion), keeping the branch where the item is still a test;
 * nothing when the item went (a delete) or no item holds the offset.
 */
export function opsemFragSelectionAfter(before: OpsemSpec, replacements: readonly OpsemPatchReplacement[], after: OpsemSpec, selected?: OpsemPatchAddress): OpsemPatchAddress | null {
    let offset: number | null;
    if (selected) {
        const item = declOf(before, selected.fragment)?.items[selected.item];
        if (!item) return null;
        offset = offsetAfter(item.span.start, replacements);
    } else {
        const ins = [...replacements].sort((a, b) => a.start - b.start).find(r => r.start === r.end && /[^\s;]/.test(r.text));
        if (!ins) return null;
        const shift = replacements.filter(r => r.end <= ins.start && r !== ins).reduce((n, r) => n + r.text.length - (r.end - r.start), 0);
        offset = ins.start + shift + ins.text.search(/[^\s;]/);
    }
    if (offset === null) return null;
    const at = offset;
    const decls = after.decls.filter((d): d is FragmentDecl => d.k === 'fragment' && (selected ? d.cls === selected.fragment : d.span.start <= at && at < d.span.end));
    const decl = decls[0];
    if (!decl) return null;
    const item = decl.items.findIndex(i => i.span.start <= at && at < i.span.end);
    if (item < 0) return null;
    const branch = selected?.branch !== undefined && decl.items[item].k === 'test' ? selected.branch : undefined;
    return branch === undefined ? { fragment: decl.cls, item } : { fragment: decl.cls, item, branch };
}

// ── the per-card error gate (P-2026-12-12-2014, slice S8b-1; report §5) ──────
//
// Measured on tiny2.frag.opsem: the desugarer's errors carry a `span` inside the fragment they are about (`unknown-feature`,
// `fragment-unwired` on the head, `exit-not-raised`); the core check's errors on a rule generated from a fragment item carry
// no span, only `line` and `col`, and those fall inside the item (`unknown-state` at the effect, `unknown-feature` at the
// test expression, once per generated rule). So an error is placed by its span, else by its line and column.

/** The offset of a 1-based `line` and `col` in `text`. */
function offsetOf(text: string, line: number, col: number): number {
    let at = 0;
    for (let l = 1; l < line; l++) {
        const n = text.indexOf('\n', at);
        if (n < 0) return text.length;
        at = n + 1;
    }
    return at + col - 1;
}

export interface OpsemFragGate {
    /** The errors that blank the view: a syntax error, or an error outside every written fragment. */
    readonly view: readonly OpsemDiagnostic[];
    /** The errors inside the span of a written fragment, by its class: that card is read-only, with them. */
    readonly cards: ReadonlyMap<string, readonly OpsemDiagnostic[]>;
}

/**
 * Which lint errors make one card read-only and which blank the view (report §5, Q5). An error is placed at the start of
 * its span, or at its line and column; inside the span of a `fragment` of `spec` it goes to that card, anywhere else, or
 * when it is a syntax error, to the view. Warnings are neither.
 */
export function opsemFragErrorGate(text: string, spec: OpsemSpec, diagnostics: readonly OpsemDiagnostic[]): OpsemFragGate {
    const frags = spec.decls.filter((d): d is FragmentDecl => d.k === 'fragment');
    const view: OpsemDiagnostic[] = [];
    const cards = new Map<string, OpsemDiagnostic[]>();
    for (const d of diagnostics) {
        if (d.severity !== 'error') continue;
        const at = d.span ? d.span.start : offsetOf(text, d.line, d.col);
        const f = d.code === 'syntax' ? undefined : frags.find(x => x.span.start <= at && at < x.span.end);
        if (!f) { view.push(d); continue; }
        cards.set(f.cls, [...(cards.get(f.cls) ?? []), d]);
    }
    return { view, cards };
}

export type OpsemFragGated =
    | {
        readonly error: string;
        /** P-2026-12-16-1112 (R-OPS-55): the text parses and declares no control class; the candidates, ranked, for the empty state. */
        readonly scaffold?: { readonly candidates: readonly string[] };
    }
    | {
        readonly frags: OpsemFragments; readonly cards: ReadonlyMap<string, readonly OpsemDiagnostic[]>; readonly spec?: OpsemSpec;
        /**
         * P-2026-12-12-2255: the classes that still have to get a fragment or owner equations (`owner-unwired`, R-OPS-40);
         * P-2026-12-16-1112 (R-OPS-60): also a position with no slot, no fragment and no rule, once the text has a fragment.
         */
        readonly unwired?: readonly string[];
        /** P-2026-12-16-1112 (R-OPS-58): one `control`, no `start`: the view stays up and the idle bar says the start is missing. */
        readonly noStart?: boolean;
    };

/**
 * The desugarer's errors that leave a written fragment read and its card editable (P-2026-12-12-2052, R-OPS-27 unchanged);
 * P-2026-12-16-1112 (R-OPS-59): a position with no step out of it is one too.
 */
const UNDER_CONSTRUCTION: ReadonlySet<string> = new Set(['fragment-unwired', 'fragment-no-step', 'fragment-no-initial', 'fragment-optional']);

/**
 * P-2026-12-16-1318: the order of the entries of a card under construction: initial, step, then the slots in class order.
 * P-2026-12-16-2202: a target on an optional slot with no fallback (`fragment-optional`) after them, in text order.
 */
const TODO_RANK: Readonly<Record<string, number>> = { 'fragment-no-initial': 0, 'fragment-no-step': 1, 'fragment-unwired': 2, 'fragment-optional': 3 };

/**
 * `opsemFragmentsOf` with the per-card gate: an error inside a written fragment no longer blanks the view, it goes with
 * its card (`cards`), whose fragment `opsemFragments` gives as not read when the desugarer found it, and drawn otherwise;
 * the view shows the card read-only either way (`opsemFragCardMode`). The messages of the view are those of
 * `opsemFragmentsOf`. Called by the view since P-2026-12-12-2052 (slice S8b-2): a fragment whose only errors are
 * `fragment-unwired` is read, so it draws the items it has and stays editable; `spec` is the parse the addresses use.
 */
export function opsemFragmentsGated(text: string, mm: TextMetamodel): OpsemFragGated {
    const parsed = parseOpsem(text);
    if (parsed.errors.length > 0) return { error: `The semantics has ${parsed.errors.length} syntax error${parsed.errors.length === 1 ? '' : 's'}: see Problems.` };
    const lint = lintOpsem(text, mm);
    const gate = opsemFragErrorGate(text, lint.spec, lint.diagnostics);
    const n = gate.view.length;
    // P-2026-12-16-1112 (R-OPS-55): with no `control`, the empty state offers the candidate control classes.
    const count = (k: OpsemDecl['k']): number => parsed.spec.decls.filter(d => d.k === k).length;
    const candidates = count('control') === 0 ? opsemControlCandidates(mm) : [];
    const scaffold = candidates.length > 0 ? { scaffold: { candidates } } : {};
    // P-2026-12-16-1112 (R-OPS-58): one `control` and no `start` in the parse: the check's missing-start error, at the
    // origin, does not blank the view. A second `control` or `start` still does.
    const noStart = count('control') === 1 && count('start') === 0;
    const missingStart = (d: OpsemDiagnostic): boolean => noStart && d.code === 'control' && d.line === 1 && d.col === 1 && d.span === undefined;
    // P-2026-12-12-2255: a class that still has to get its fragment (`owner-unwired`, outside every fragment) does not
    // blank the view, as `fragment-unwired` does not blank a card; any other error outside the fragments still does.
    const rest = gate.view.filter(d => !missingStart(d));
    const unwired = rest.every(d => d.code === 'owner-unwired') ? opsemFragUnwiredClasses(rest) : [];
    if (rest.length > 0 && unwired.length === 0) return { error: `The semantics does not check against the metamodel (${n} error${n === 1 ? '' : 's'}): see Problems.`, ...scaffold };
    const frags = opsemFragments(lint.spec, mm, text, UNDER_CONSTRUCTION);
    if (!frags) return { error: 'The semantics declares no control class: see Problems.', ...scaffold };
    if (frags.fragments.length === 0) return { error: `No concrete class conforms to ${frags.control}: there is no fragment to draw.` };
    // P-2026-12-16-1112 (R-OPS-60): a position with no slot is no `owner-unwired`: named when it has no fragment, no rule
    // of its own or of an ancestor (fragments included) and is not written by hand, once the text has a fragment.
    const taken = takenOf(lint.spec);
    const leaves = lint.spec.decls.some(d => d.k === 'fragment')
        ? frags.fragments.filter(f => !f.written && !f.frame && f.rules.length === 0 && !taken.has(f.cls) && !unwired.includes(f.cls)).map(f => f.cls)
        : [];
    const named = [...unwired, ...leaves];
    return { frags, cards: gate.cards, spec: lint.spec, ...(named.length > 0 ? { unwired: named } : {}), ...(noStart ? { noStart } : {}) };
}

/** The classes of `owner-unwired` errors, each once, from the message of `checkHandWired` (`... of <C> has no wiring ...`). */
export function opsemFragUnwiredClasses(diagnostics: readonly OpsemDiagnostic[]): string[] {
    const out: string[] = [];
    for (const d of diagnostics) {
        const m = d.code === 'owner-unwired' ? / of (\S+) has no wiring/.exec(d.message) : null;
        if (m && !out.includes(m[1])) out.push(m[1]);
    }
    return out;
}

/** The function the Fragments view calls (P-2026-12-12-2052, slice S8b-2): the per-card gate, switched on. */
export const opsemFragmentsForView: (text: string, mm: TextMetamodel) => OpsemFragGated = opsemFragmentsGated;

// ── the edit bar of the Fragments view (P-2026-12-12-2052, slice S8b-2; report §4.1, §4.2, §5) ──
//
// The state of the bar and its transitions, pure, so they are tested without a DOM. The view holds the state, renders
// `opsemEditBarView` of it, and applies what a step requests. The next slices add the pending pick and the text box to
// `OpsemEditState` and `OpsemEditEvent`.

/**
 * What a card is to the editor. `editable`: written and read, with the line of its unwired slots when it has some (a
 * fragment under construction). `error`: read-only, with its first error, drawn when `opsemFragments` read it. `unsupported`:
 * not drawn yet, read-only. `derived`: written as rules.
 */
export type OpsemFragCardMode =
    | {
        readonly kind: 'editable'; readonly error?: string;
        /** P-2026-12-16-1318: everything the card misses, each the line to write and its full message, in TODO_RANK order. */
        readonly todo?: readonly { readonly text: string; readonly message: string }[];
    }
    | { readonly kind: 'error'; readonly error: string }
    | { readonly kind: 'unsupported'; readonly reason: string }
    | { readonly kind: 'derived' };

/** The mode of a card of the gated fragments, from its errors in `cards`; `fragment-unsupported` is the not-drawn-yet case. */
export function opsemFragCardMode(f: OpsemFragment, errors: readonly OpsemDiagnostic[] = []): OpsemFragCardMode {
    if (!f.written) return { kind: 'derived' };
    const errs = errors.filter(d => d.code !== 'fragment-unsupported');
    if (errs.length === 0) return f.unsupported?.length ? { kind: 'unsupported', reason: f.unsupported[0] } : { kind: 'editable' };
    if (!f.unsupported?.length && errs.every(d => UNDER_CONSTRUCTION.has(d.code))) {
        const todo = errs.map((d, i) => ({ d, i })).filter(x => x.d.todo !== undefined)
            .sort((p, q) => (TODO_RANK[p.d.code] ?? 3) - (TODO_RANK[q.d.code] ?? 3) || p.i - q.i)
            .map(x => ({ text: x.d.todo!, message: x.d.message }));
        return { kind: 'editable', error: errs[0].message, ...(todo.length > 0 ? { todo } : {}) };
    }
    return { kind: 'error', error: errs[0].message };
}

/** Why a card takes no gesture, as the edit bar says it; `null` for an editable card. */
export function opsemFragReadOnlyReason(mode: OpsemFragCardMode): string | null {
    switch (mode.kind) {
        case 'derived': return 'Written as rules: edit them in Text';
        case 'unsupported': return `Not drawn yet: ${mode.reason}`;
        case 'error': return `Read-only while in error: ${mode.error}`;
        default: return null;
    }
}

const sameAddress = (a: OpsemPatchAddress | null, b: OpsemPatchAddress | null): boolean =>
    a !== null && b !== null && a.fragment === b.fragment && a.item === b.item && a.branch === b.branch;

/**
 * The key of a card's layout that stands for `at`: the pill `test:<n>` for a whole test, else the first selectable arc
 * whose address is `at`. `null` when the card draws none.
 */
export function opsemFragKeyOf(spec: OpsemSpec, f: OpsemFragment, at: OpsemPatchAddress): string | null {
    if (at.fragment !== f.cls) return null;
    // P-2026-12-18-1555: a whole test is the white node that shows it.
    if (at.branch === undefined && declOf(spec, f.cls)?.items[at.item]?.k === 'test') return sameAddress(opsemFragSelfAddress(spec, f), at) ? 'self' : null;
    return opsemFragSelectable(f).edges.find(k => sameAddress(opsemFragAddress(spec, f, k), at)) ?? null;
}

/** What the edit bar works on: the text the view draws, its parse, its gated fragments, and why no gesture is taken. */
export interface OpsemEditCtx {
    readonly text: string;
    readonly spec: OpsemSpec | null;
    readonly fragments: readonly OpsemFragment[];
    readonly cards: ReadonlyMap<string, readonly OpsemDiagnostic[]>;
    /** A reason no card takes a gesture (a live run, R-OPS-41 Q1), or `null`. */
    readonly locked: string | null;
    /** P-2026-12-12-2148 (slice S8b-3): the gated fragments and the metamodel, for the candidates of a pick; without them no pick opens. */
    readonly frags?: OpsemFragments;
    readonly mm?: TextMetamodel;
    /** P-2026-12-12-2255: the classes that still have to get their fragment (`opsemFragmentsGated`): first in Add fragment, named in the idle bar. */
    readonly unwired?: readonly string[];
    /** P-2026-12-16-1112 (R-OPS-58): the text has one `control` and no `start`: the idle bar says so. */
    readonly noStart?: boolean;
}

/** A selected part of a card: its layout key, and its address when it is an item (`null` for a node, a target). */
export interface OpsemEditSelection {
    readonly card: string;
    readonly key: string;
    readonly at: OpsemPatchAddress | null;
}

/** The operations of slice S8b-3 (report §4.3 rows 1, 2, 3, 9, 10, 11, §4.4): those that end in a pick, and the menus. */
/** P-2026-12-18-1555: `wire-else`, an arc `final(x.f) -> T [else]` out of the connector of `x.f`. */
export type OpsemEditPickOp = 'add-step' | 'wire' | 'wire-else' | 'retarget' | 'start' | 'catch';
export type OpsemEditMenuOp = 'catch' | 'raise' | 'add-fragment';
/**
 * P-2026-12-12-2255 (slice S8b-4, report §4.3 rows 5 to 8): the operations that open a text box over a label or a pill.
 * P-2026-12-16-2202: `fallback`, the `?? T` of an arc or a branch to a slot, in a box of the bar.
 */
export type OpsemEditBoxOp = 'guard' | 'effects' | 'to-test' | 'edit-test' | 'fallback';
/** P-2026-12-16-1112 (R-OPS-55): an operation of the bar that patches at once, with no pick, menu or box. */
export type OpsemEditDirectOp = 'create-fragments';
export type OpsemEditOp = OpsemEditPickOp | OpsemEditMenuOp | OpsemEditBoxOp | OpsemEditDirectOp;
/** What a text box edits: an operation on a label or a pill, or a box of the bar (a computed target, a new exit, a binder). */
export type OpsemEditBoxKind = OpsemEditBoxOp | 'computed' | 'new-exit' | 'binder' | 'wire-guard';

/**
 * An open text box (P-2026-12-12-2255): what it edits, the card and the key of the layout it lies over (`null` for a box of
 * the bar), the text it opened with, and the refusal of its last apply. The input keeps the text being typed.
 */
export interface OpsemEditBox {
    readonly op: OpsemEditBoxKind;
    readonly card: string;
    readonly key: string | null;
    readonly text: string;
    readonly refusal?: string;
    /** P-2026-12-18-1555: the target picked for `wire-guard`, the arc out of a connector that waits for its guard. */
    readonly target?: string;
}

/** A target pick pending on the card `card`, for the selection; a catch carries the exit chosen in its menu. */
export interface OpsemEditPick {
    readonly op: OpsemEditPickOp;
    readonly card: string;
    readonly exit?: string;
}

/** An open menu of the edit bar: its entries, and the one the arrow keys are on. */
export interface OpsemEditMenu {
    readonly op: OpsemEditMenuOp;
    readonly items: readonly string[];
    readonly index: number;
    /** P-2026-12-12-2255: a last entry after `items` that opens a box (`New exit` of Raise); the index `items.length` is on it. */
    readonly more?: string;
}

export interface OpsemEditState {
    readonly selected: OpsemEditSelection | null;
    /** A refusal of the last operation, or why the card last clicked takes no gesture; cleared by the next action. */
    readonly notice: { readonly kind: 'refusal' | 'readonly'; readonly text: string } | null;
    /** P-2026-12-12-2148: a target pick pending (absent when none). */
    readonly pick?: OpsemEditPick;
    /** P-2026-12-12-2148: an open menu (absent when none). */
    readonly menu?: OpsemEditMenu;
    /** P-2026-12-12-2255: an open text box (absent when none). */
    readonly box?: OpsemEditBox;
}

export const OPSEM_EDIT_IDLE: OpsemEditState = { selected: null, notice: null };

/** An operation of a pick or a menu, as data: `opsemEditPatchStep` turns it into the call of `opsemPatch`. */
export type OpsemEditPatch =
    | { readonly op: 'add-step'; readonly cls: string; readonly target: string }
    /** P-2026-12-18-1555: `guard` without brackets, `else` included. */
    | { readonly op: 'wire'; readonly cls: string; readonly slot: string; readonly target: string; readonly guard?: string }
    | { readonly op: 'retarget'; readonly at: OpsemPatchAddress; readonly target: string }
    | { readonly op: 'start'; readonly cls: string; readonly target: string }
    | { readonly op: 'catch'; readonly cls: string; readonly exit: string; readonly slot: string; readonly target: string }
    | { readonly op: 'raise'; readonly at: OpsemPatchAddress; readonly exit: string }
    | { readonly op: 'add-fragment'; readonly cls: string; readonly binder: string }
    | { readonly op: 'guard'; readonly at: OpsemPatchAddress; readonly guard: string | undefined }
    | { readonly op: 'effects'; readonly at: OpsemPatchAddress; readonly effects: string | undefined }
    | { readonly op: 'to-test'; readonly at: OpsemPatchAddress; readonly test: string }
    | { readonly op: 'edit-test'; readonly at: OpsemPatchAddress; readonly test: string }
    /** P-2026-12-16-2202: `fallback` without `??`; `undefined` removes it. */
    | { readonly op: 'fallback'; readonly at: OpsemPatchAddress; readonly fallback: string | undefined }
    /** P-2026-12-16-1112 (R-OPS-55): `cls`, the card brought into view after it: the first fragment the plan creates. */
    | { readonly op: 'create-fragments'; readonly cls: string; readonly plan: OpsemPatchCreatePlan };

/** The `opsemPatch` call of an operation. */
export function opsemEditPatchStep(p: OpsemEditPatch): OpsemPatchStep {
    switch (p.op) {
        case 'add-step': return (t, s) => opsemPatchAddStep(t, s, p.cls, p.target);
        case 'wire': return (t, s) => opsemPatchAddWiring(t, s, p.cls, p.slot, p.target, p.guard);
        case 'retarget': return (t, s) => opsemPatchRetarget(t, s, p.at, p.target);
        case 'start': return (t, s) => opsemPatchAddInitial(t, s, p.cls, p.target);
        case 'catch': return (t, s) => opsemPatchAddCatch(t, s, p.cls, p.exit, p.slot, p.target);
        case 'raise': return (t, s) => opsemPatchRaise(t, s, p.at, p.exit);
        case 'add-fragment': return (t, s) => opsemPatchAddFragment(t, s, p.cls, p.binder);
        case 'guard': return (t, s) => opsemPatchSetGuard(t, s, p.at, p.guard);
        case 'effects': return (t, s) => opsemPatchSetEffects(t, s, p.at, p.effects);
        case 'to-test': return (t, s) => opsemPatchStepToTest(t, s, p.at, p.test);
        case 'edit-test': return (t, s) => opsemPatchSetTest(t, s, p.at, p.test);
        case 'fallback': return (t, s) => opsemPatchSetFallback(t, s, p.at, p.fallback);
        case 'create-fragments': return (t, s) => opsemPatchCreateFragments(t, s, p.plan);
    }
}

/** Whether an operation inserts (the new item is selected after it) or edits the selected item (which stays selected). */
export const opsemEditPatchInserts = (p: OpsemEditPatch): boolean =>
    p.op === 'add-step' || p.op === 'wire' || p.op === 'start' || p.op === 'catch' || p.op === 'add-fragment';

/** The card an operation is made on: the one brought into view after it. */
export const opsemEditPatchCard = (p: OpsemEditPatch): string => ('at' in p ? p.at.fragment : p.cls);

/** The accelerators of a selection (report §4.2), lower case; `enter` is Enter on a selected pill (P-2026-12-12-2255). */
export const OPSEM_EDIT_KEYS: Readonly<Record<string, OpsemEditOp>> = {
    a: 'add-step', w: 'wire', t: 'retarget', c: 'catch', r: 'raise', g: 'guard', e: 'effects', x: 'to-test', enter: 'edit-test',
    f: 'fallback',
};

export type OpsemEditEvent =
    /** A click (or Enter, Space) on a part of a card; `key` null on the empty area of a card, `card` null outside every card. */
    | { readonly t: 'click'; readonly card: string | null; readonly key: string | null }
    | { readonly t: 'escape' }
    /** Delete, Backspace or the Delete button; `inBox` when the focus is in a text box, where the key is the box's. */
    | { readonly t: 'delete'; readonly inBox: boolean }
    | { readonly t: 'refused'; readonly reason: string }
    /**
     * A new parse of the drawn text; `patch` when a card patch made it: the parse before it and its replacements, and
     * `insert` when the patch inserted (P-2026-12-12-2148: the new item is selected, not the node the patch was made from).
     */
    | { readonly t: 'parsed'; readonly patch?: { readonly before: OpsemSpec; readonly replacements: readonly OpsemPatchReplacement[]; readonly insert?: boolean } }
    /** P-2026-12-12-2148: the button of an operation of the edit bar. */
    | { readonly t: 'action'; readonly op: OpsemEditOp }
    /** A plain letter key on the view (no modifier); `inBox` when the focus is in a text box. */
    | { readonly t: 'key'; readonly key: string; readonly inBox: boolean }
    /** The button of a candidate target in the edit bar, or of an other slot. */
    | { readonly t: 'target'; readonly target: string }
    /** The arrow keys in an open menu. */
    | { readonly t: 'menu-move'; readonly by: number }
    /** Enter in an open menu (`index` absent: the entry the arrows are on), or a click on its entry `index`. */
    | { readonly t: 'menu-choose'; readonly index?: number }
    /** P-2026-12-12-2255: Enter in the open text box, with the text typed in it. */
    | { readonly t: 'box-apply'; readonly text: string }
    /** P-2026-12-12-2255: the `Computed` button of a pending pick: a box for the expression of a computed target. */
    | { readonly t: 'computed' }
    /** P-2026-12-12-2255: the view applied the patch of the last step: an open box closes, the selection stays. */
    | { readonly t: 'applied' };

export interface OpsemEditStep {
    readonly state: OpsemEditState;
    /** An operation the view runs through the editor: the delete of an item. */
    readonly request?: { readonly op: 'delete'; readonly at: OpsemPatchAddress };
    /** P-2026-12-12-2148: an operation of a pick or a menu, run through the editor as `opsemEditPatchStep` of it. */
    readonly patch?: OpsemEditPatch;
}

/** The card `cls` of `ctx` and its mode. */
function cardOf(ctx: OpsemEditCtx, cls: string): { readonly f: OpsemFragment; readonly mode: OpsemFragCardMode } | null {
    const f = ctx.fragments.find(x => x.cls === cls);
    return f ? { f, mode: opsemFragCardMode(f, ctx.cards.get(cls)) } : null;
}

/** `key` of the card `cls` as a selection, when the card is editable and the key selectable there. */
function selectionOf(ctx: OpsemEditCtx, cls: string, key: string): OpsemEditSelection | null {
    const c = cardOf(ctx, cls);
    if (!c || c.mode.kind !== 'editable' || !ctx.spec) return null;
    const s = opsemFragSelectable(c.f, ctx.spec);
    if (s.edges.includes(key)) {
        const at = opsemFragAddress(ctx.spec, c.f, key);
        return at ? { card: cls, key, at } : null;
    }
    if (!s.nodes.includes(key)) return null;
    // P-2026-12-18-1555: the white node is also its test or its step; the other nodes are targets, with no address.
    return { card: cls, key, at: key === 'self' ? opsemFragSelfAddress(ctx.spec, c.f) : null };
}

/** The named exits some fragment of `spec` raises, in the order of the text, each once: the menus of Catch and Raise (R-OPS-39). */
export function opsemFragRaisedExits(spec: OpsemSpec): string[] {
    const out: string[] = [];
    for (const d of spec.decls) if (d.k === 'fragment') for (const x of d.raises) if (!out.includes(x)) out.push(x);
    return out;
}

/**
 * The classes the Add fragment menu offers (report §4.3 row 11, R-OPS-40): the concrete control classes and the frames,
 * in the order of the cards, that have no `fragment` and are not written by hand (no `rule`, no owner equation
 * `attr N(C x . f)`, no `start` with a body): such a class with a fragment would be `fragment-style`.
 */
export function opsemFragAddable(spec: OpsemSpec, fragments: readonly OpsemFragment[]): string[] {
    const taken = takenOf(spec);
    return fragments.filter(f => !f.written && !taken.has(f.cls)).map(f => f.cls);
}

/** The classes of `spec` that have a fragment or are written by hand: no fragment is added for them (R-OPS-40). */
function takenOf(spec: OpsemSpec): Set<string> {
    const taken = new Set<string>();
    for (const d of spec.decls) {
        if (d.k === 'fragment' || d.k === 'rule' || (d.k === 'attr' && d.slot !== undefined) || (d.k === 'start' && !d.short)) taken.add(d.cls);
    }
    return taken;
}

/**
 * What Create fragments writes on `spec` (P-2026-12-16-1112, R-OPS-55, R-OPS-58), with the control class of the text or,
 * when it declares none, `control`: `control K` when absent; an empty fragment for every frame and position of K
 * (`opsemFragClasses`, frames first, metamodel order) that has no fragment and is not written by hand; `start F f` when
 * the text has no start and K has exactly one frame, with the binder of that frame's fragment. As the patch of the bar,
 * `null` when there is nothing to write.
 */
export function opsemFragCreatePatch(spec: OpsemSpec, mm: TextMetamodel, control?: string): Extract<OpsemEditPatch, { op: 'create-fragments' }> | null {
    const declared = spec.decls.find((d): d is Extract<OpsemDecl, { k: 'control' }> => d.k === 'control')?.cls;
    const K = declared ?? control;
    if (K === undefined) return null;
    const { frames, positions } = opsemFragClasses(mm, K);
    const taken = takenOf(spec);
    const exits = opsemFragRaisedExits(spec);
    const fragments = [...frames, ...positions].filter(c => !taken.has(c)).map(cls => ({ cls, binder: opsemPatchFragmentBinder(cls, exits) }));
    let start: OpsemPatchCreatePlan['start'];
    if (!spec.decls.some(d => d.k === 'start') && frames.length === 1) {
        const written = declOf(spec, frames[0])?.binder ?? fragments.find(f => f.cls === frames[0])?.binder;
        if (written !== undefined) start = { cls: frames[0], binder: written };
    }
    const plan: OpsemPatchCreatePlan = { ...(declared === undefined ? { control: K } : {}), ...(start ? { start } : {}), fragments };
    if (plan.control === undefined && !plan.start && fragments.length === 0) return null;
    return { op: 'create-fragments', cls: fragments[0]?.cls ?? start?.cls ?? K, plan };
}

/** The binder Add fragment writes: the lower-case initial of the class. */
export const opsemFragBinderOf = (cls: string): string => cls.charAt(0).toLowerCase();

/** The entries of the Add fragment menu: the classes still to get their fragment first (P-2026-12-12-2255), then `opsemFragAddable`. */
function addableOf(ctx: OpsemEditCtx, spec: OpsemSpec): string[] {
    const rest = opsemFragAddable(spec, ctx.fragments);
    const first = (ctx.unwired ?? []).filter(c => !spec.decls.some(d => d.k === 'fragment' && d.cls === c));
    return [...first, ...rest.filter(c => !first.includes(c))];
}

/** The candidates of a pick on the card `cls`, or `null` when the card takes none (not editable, no metamodel). */
function candidatesOf(ctx: OpsemEditCtx, cls: string): OpsemFragCandidates | null {
    const c = cardOf(ctx, cls);
    if (!c || c.mode.kind !== 'editable' || !ctx.frags || !ctx.mm) return null;
    return opsemFragCandidates(ctx.frags, c.f, ctx.mm);
}

/** The slot a selected node stands for (`x.f`), or `null` when the node is no slot. */
function slotOf(ctx: OpsemEditCtx, sel: OpsemEditSelection): string | null {
    const f = cardOf(ctx, sel.card)?.f;
    // P-2026-12-18-1555: a connector `conn:f` is `final(x.f)`.
    if (f?.written && sel.key.startsWith('conn:')) return `${f.binder}.${sel.key.slice('conn:'.length)}`;
    const kind = f?.nodes.find(n => n.key === sel.key)?.kind;
    const slot = kind === 'sub' || kind === 'block' || (kind === 'place' && sel.key.endsWith(':first'));
    return f && slot ? opsemFragTargetOf(f, sel.key) : null;
}

/** An operation of the edit bar: its label, its accelerator, and the title that says what it does or why it is disabled. */
export interface OpsemEditBarOp {
    readonly op: OpsemEditOp;
    readonly label: string;
    readonly key: string | null;
    readonly disabled: boolean;
    readonly title: string;
}

const OP_LABEL: Readonly<Record<OpsemEditOp, string>> = {
    'add-step': 'Add step', wire: 'Wire final', 'wire-else': 'Add else', retarget: 'Retarget', start: 'Start at', catch: 'Catch', raise: 'Raise', 'add-fragment': 'Add fragment',
    guard: 'Guard', effects: 'Effects', 'to-test': 'To test', 'edit-test': 'Edit test', 'create-fragments': 'Create fragments',
    fallback: 'Fallback',
};

/** The name of an accelerator in a title: the letter in upper case, `Enter` for the long key. */
export const opsemEditKeyName = (key: string): string => (key.length > 1 ? key.charAt(0).toUpperCase() + key.slice(1) : key.toUpperCase());

/**
 * The operations of the state's selection (report §4.3): Add step on the position, Wire final and Catch on a slot,
 * Retarget on an arc that is an item, Raise also on a step or a branch, Start at on the initial dot of a fragment with
 * no `initial` item; with no selection, Add fragment. None while a run lives.
 */
function opsOf(state: OpsemEditState, ctx: OpsemEditCtx): OpsemEditBarOp[] {
    if (ctx.locked !== null || !ctx.spec) return [];
    const spec = ctx.spec;
    const op = (o: OpsemEditOp, does: string, why?: string): OpsemEditBarOp => {
        const key = Object.keys(OPSEM_EDIT_KEYS).find(k => OPSEM_EDIT_KEYS[k] === o) ?? null;
        return { op: o, label: OP_LABEL[o], key, disabled: why !== undefined, title: why ?? (key ? `${does} (${opsemEditKeyName(key)})` : does) };
    };
    const sel = state.selected;
    if (!sel) {
        const none = addableOf(ctx, spec).length === 0;
        // P-2026-12-16-1112 (R-OPS-55): every missing fragment at once, beside Add fragment.
        const create = ctx.mm ? opsemFragCreatePatch(spec, ctx.mm) : null;
        return [
            op('add-fragment', 'Add an empty fragment for a class that has none', none ? 'Every control class and frame has a fragment or rules already' : undefined),
            op('create-fragments', 'Create an empty fragment for every control class and frame that has none, in one step',
                create ? undefined : 'Every control class and frame has a fragment or rules already'),
        ];
    }
    const c = cardOf(ctx, sel.card);
    if (!c || c.mode.kind !== 'editable') return [];
    const exits = opsemFragRaisedExits(spec).length > 0;
    if (sel.key === 'self') {
        // P-2026-12-18-1555: the white node answers for the position and for the test or the step it shows.
        const shown = sel.at ? declOf(spec, sel.at.fragment)?.items[sel.at.item] : undefined;
        return [
            op('add-step', `Add a step from ${c.f.binder} to a target you pick`),
            ...(shown?.k === 'test' ? [op('edit-test', 'Edit the expression of the test')] : []),
            ...(shown?.k === 'arc' ? [op('effects', 'Edit the effects of the step, as one text; empty removes them')] : []),
        ];
    }
    if (sel.key === 'I') return [op('start', `Start ${c.f.cls} at a target you pick: writes initial -> T`)];
    const slot = slotOf(ctx, sel);
    // P-2026-12-18-1555: the connector is `final(x.f)`: an arc more out of it.
    if (slot !== null && sel.key.startsWith('conn:')) {
        return [
            op('wire', `Add an arc out of the final of ${slot} to a target you pick`),
            op('wire-else', `Add the arc [else] out of the final of ${slot} to a target you pick`),
        ];
    }
    if (slot !== null) {
        return [
            op('wire', `Wire the final of ${slot} to a target you pick`),
            op('catch', `Catch an exit raised inside ${slot}, then pick its target`, exits ? undefined : 'No fragment raises an exit: raise one from a step first'),
        ];
    }
    // P-2026-12-12-2255: the pill of a test, or the line to it, is the test: its expression is edited in a box.
    if (sel.at && /^(?:probe:)?test:\d+$/.test(sel.key)) return [op('edit-test', 'Edit the expression of the test')];
    if (!sel.at || !/^(rule|attr):\d+$/.test(sel.key)) return [];
    const item = declOf(spec, sel.at.fragment)?.items[sel.at.item];
    const step = item !== undefined && (item.k === 'test' || (item.k === 'arc' && item.source.k === 'binder'));
    const plain = item?.k === 'arc' && item.source.k === 'binder' && sel.at.branch === undefined;
    const branch = item?.k === 'test' && sel.at.branch !== undefined;
    const guarded = item?.k === 'arc' && item.guardSpan !== undefined;
    // P-2026-12-18-1555: an arc out of a part, `final(x.f) -> T`, takes a guard and effects as a step does.
    const fromPart = item?.k === 'arc' && item.source.k === 'final';
    // P-2026-12-16-2202: an arc or a branch to a slot `x.f` the desugarer says can be absent (`fragment-optional` at the
    // target) says where to go when it is, `x.f ?? T`; a fallback already written is edited or removed. Not on a required
    // slot, where it would never apply, nor on a list.
    const slotted = fallbackTargetOf(spec, sel.at);
    const target = slotted && (slotted.fallbackSpan
        || (ctx.cards.get(sel.card) ?? []).some(d => d.code === 'fragment-optional' && d.span?.start === slotted.span.start)) ? slotted : null;
    const named = target ? `${target.slot.binder}.${target.slot.feature}` : '';
    return [
        op('retarget', 'Send the selected arc to a target you pick'),
        ...(target ? [op('fallback', target.fallbackSpan
            ? `Edit where to go when ${named} is absent; empty removes it`
            : `Say where to go when ${named} is absent: writes ${named} ?? T`)] : []),
        ...(plain || fromPart ? [op('guard', guarded ? 'Edit the guard of the step; empty removes it' : 'Add a guard to the step')] : []),
        ...(plain || branch || fromPart ? [op('effects', 'Edit the effects, as one text; empty removes them')] : []),
        ...(plain ? [op('to-test', 'Turn the step into a test: both branches go to its target with its effects', guarded ? 'Remove the guard first: a test takes none' : undefined)] : []),
        ...(step ? [op('raise', exits ? 'Leave through a named exit raised by some fragment, or a new one' : 'Leave through a new named exit')] : []),
    ];
}

/** P-2026-12-16-2202: the target of the arc or branch at `at` when it is a slot `x.f` (with or without `?? T`), else `null`. */
function fallbackTargetOf(spec: OpsemSpec, at: OpsemPatchAddress): Extract<OpsemFragTarget, { k: 'slot' }> | null {
    const item = declOf(spec, at.fragment)?.items[at.item];
    const part = item?.k === 'test' ? (at.branch === undefined ? undefined : item.branches[at.branch ? 'true' : 'false']) : item;
    return part?.target.k === 'slot' ? part.target : null;
}

/** The pick confirmed on `target`: the operation, the selection kept. */
function confirm(state: OpsemEditState, ctx: OpsemEditCtx, target: string): OpsemEditStep {
    const sel = state.selected, pick = state.pick;
    const kept: OpsemEditState = { selected: sel, notice: null };
    if (!sel || !pick) return { state: kept };
    const slot = slotOf(ctx, sel);
    switch (pick.op) {
        case 'add-step': return { state: kept, patch: { op: 'add-step', cls: pick.card, target } };
        case 'start': return { state: kept, patch: { op: 'start', cls: pick.card, target } };
        case 'retarget': return sel.at ? { state: kept, patch: { op: 'retarget', at: sel.at, target } } : { state: kept };
        // P-2026-12-18-1555: the arcs out of a connector carry a guard each (or `[else]`): Wire final from it asks for the guard.
        case 'wire': return !slot ? { state: kept }
            : sel.key.startsWith('conn:') ? { state: { ...kept, box: { op: 'wire-guard', card: pick.card, key: null, text: '', target } } }
            : { state: kept, patch: { op: 'wire', cls: pick.card, slot, target } };
        case 'wire-else': return slot ? { state: kept, patch: { op: 'wire', cls: pick.card, slot, target, guard: 'else' } } : { state: kept };
        case 'catch': return slot && pick.exit ? { state: kept, patch: { op: 'catch', cls: pick.card, exit: pick.exit, slot, target } } : { state: kept };
    }
}

/** The entry of the Raise menu that opens the box of a new exit name (P-2026-12-12-2255). */
export const OPSEM_EDIT_NEW_EXIT = 'New exit';

/** The text a box opens with (P-2026-12-12-2255): the guard without its brackets, the effects without `/`, the test; else empty. */
function boxTextOf(ctx: OpsemEditCtx, op: OpsemEditBoxOp, at: OpsemPatchAddress): string {
    const item = ctx.spec ? declOf(ctx.spec, at.fragment)?.items[at.item] : undefined;
    if (!item) return '';
    const cut = (sp: OpsemSpan | undefined): string => (sp ? ctx.text.slice(sp.start, sp.end) : '');
    switch (op) {
        case 'guard': return item.k === 'arc' ? cut(item.guardSpan).replace(/^\[\s*/, '').replace(/\s*\]$/, '') : '';
        case 'effects': {
            const span = item.k === 'arc' ? item.effectsSpan : at.branch !== undefined ? item.branches[at.branch ? 'true' : 'false'].effectsSpan : undefined;
            return cut(span).replace(/^\/\s*/, '');
        }
        case 'edit-test': return item.k === 'test' ? cut(item.testSpan) : '';
        case 'fallback': return ctx.spec ? cut(fallbackTargetOf(ctx.spec, at)?.fallbackSpan).replace(/^\?\?\s*/, '') : '';
        default: return '';
    }
}

/** Enter in the open box (P-2026-12-12-2255): the operation with the typed text; the box stays open until `applied`. */
function applyBox(state: OpsemEditState, text: string, ctx: OpsemEditCtx): OpsemEditStep {
    const b = state.box;
    if (!b || ctx.locked !== null) return { state };
    const sel = state.selected, t = text.trim();
    const { refusal: _cleared, ...open } = b;
    const keep: OpsemEditState = { ...state, notice: null, box: open };
    switch (b.op) {
        case 'guard': case 'effects': {
            if (!sel?.at) return { state };
            // Empty removes; a box that opened empty and is applied empty has nothing to remove: it closes.
            if (t === '' && b.text.trim() === '') return { state: { selected: sel, notice: null } };
            const v = t === '' ? undefined : t;
            return { state: keep, patch: b.op === 'guard' ? { op: 'guard', at: sel.at, guard: v } : { op: 'effects', at: sel.at, effects: v } };
        }
        case 'to-test': case 'edit-test':
            return sel?.at ? { state: keep, patch: { op: b.op, at: sel.at, test: t } } : { state };
        case 'fallback': {
            if (!sel?.at) return { state };
            // As the guard's: empty removes, and a box that opened empty and is applied empty closes.
            if (t === '' && b.text.trim() === '') return { state: { selected: sel, notice: null } };
            return { state: keep, patch: { op: 'fallback', at: sel.at, fallback: t === '' ? undefined : t } };
        }
        case 'computed': {
            const r = confirm(state, ctx, `{ ${t} }`);
            return r.patch ? { state: keep, patch: r.patch } : r.state.box ? r : { state };
        }
        case 'new-exit':
            return sel?.at ? { state: keep, patch: { op: 'raise', at: sel.at, exit: t } } : { state };
        case 'binder':
            return { state: keep, patch: { op: 'add-fragment', cls: b.card, binder: t } };
        case 'wire-guard': {
            const slot = sel ? slotOf(ctx, sel) : null;
            if (!slot || b.target === undefined) return { state };
            if (t === '') return { state: { ...keep, box: { ...open, refusal: `the arcs out of final(${slot}) carry a guard each: write one, or else` } } };
            return { state: keep, patch: { op: 'wire', cls: b.card, slot, target: b.target, guard: t } };
        }
    }
}

/** The button of `op`, or its accelerator: a pick or a menu opens; the same button again closes its menu. */
function act(state: OpsemEditState, op: OpsemEditOp, ctx: OpsemEditCtx): OpsemEditStep {
    const o = opsOf(state, ctx).find(x => x.op === op);
    if (!o || o.disabled || !ctx.spec) return { state };
    const sel = state.selected;
    // P-2026-12-12-2255: the button of the open box closes it; another button acts as if no box were open.
    if (state.box?.op === op) return { state: { selected: sel, notice: null } };
    if (state.box) state = { selected: sel, notice: state.notice, ...(state.pick ? { pick: state.pick } : {}), ...(state.menu ? { menu: state.menu } : {}) };
    if (state.menu?.op === op) return { state: { selected: sel, notice: null } };
    switch (op) {
        case 'add-fragment': {
            const items = addableOf(ctx, ctx.spec);
            const box: OpsemEditBox | undefined = items.length > 0 ? { op: 'binder', card: items[0], key: null, text: opsemFragBinderOf(items[0]) } : undefined;
            return { state: { selected: null, notice: null, menu: { op, items, index: 0 }, ...(box ? { box } : {}) } };
        }
        case 'catch':
            return { state: { selected: sel, notice: null, menu: { op, items: opsemFragRaisedExits(ctx.spec), index: 0 } } };
        case 'create-fragments': {
            const patch = ctx.mm ? opsemFragCreatePatch(ctx.spec, ctx.mm) : null;
            return patch ? { state: OPSEM_EDIT_IDLE, patch } : { state };
        }
        case 'raise': {
            if (!sel) return { state };
            const items = opsemFragRaisedExits(ctx.spec);
            // With no raised exit the button opens straight on the box of a new name.
            if (items.length === 0) return { state: { selected: sel, notice: null, box: { op: 'new-exit', card: sel.card, key: null, text: '' } } };
            return { state: { selected: sel, notice: null, menu: { op, items, index: 0, more: OPSEM_EDIT_NEW_EXIT } } };
        }
        case 'guard': case 'effects': case 'to-test': case 'edit-test': case 'fallback': {
            if (!sel?.at) return { state };
            // P-2026-12-18-1555: the box of the white node lies over its text: the test, or the effects of its arc.
            const c = cardOf(ctx, sel.card);
            const key = op === 'edit-test' ? (sel.key === 'self' ? 'self' : `test:${sel.at.item}`) : op === 'fallback' ? null
                : sel.key === 'self' && c ? opsemFragKeyOf(ctx.spec, c.f, sel.at) : sel.key;
            return { state: { selected: sel, notice: null, box: { op, card: sel.card, key, text: boxTextOf(ctx, op, sel.at) } } };
        }
        default:
            if (!sel || !candidatesOf(ctx, sel.card)) return { state };
            return { state: { selected: sel, notice: null, pick: { op, card: sel.card } } };
    }
}

/** The transitions of the edit bar (report §4.2, §4.3): pure, the request carried out by the view. */
export function opsemEditReduce(state: OpsemEditState, ev: OpsemEditEvent, ctx: OpsemEditCtx): OpsemEditStep {
    switch (ev.t) {
        case 'click': {
            if (ctx.locked !== null) return { state: OPSEM_EDIT_IDLE };
            // P-2026-12-12-2255: a click closes an open box; the box of a computed target leaves its pick, which takes the click.
            if (state.box && state.box.op !== 'computed') return { state: { selected: state.selected, notice: null } };
            if (state.box) state = { selected: state.selected, notice: null, ...(state.pick ? { pick: state.pick } : {}) };
            // A click with a menu open closes it; during a pick, a candidate node confirms and anything else cancels.
            if (state.menu) return { state: { selected: state.selected, notice: null } };
            if (state.pick) {
                const cands = ev.card === state.pick.card && ev.key !== null ? candidatesOf(ctx, state.pick.card) : null;
                const hit = cands?.targets.find(t => t.nodes.includes(ev.key!));
                return hit ? confirm(state, ctx, hit.target) : { state: { selected: state.selected, notice: null } };
            }
            if (ev.card === null) return { state: OPSEM_EDIT_IDLE };
            const c = cardOf(ctx, ev.card);
            const why = c ? opsemFragReadOnlyReason(c.mode) : null;
            if (why !== null) return { state: { selected: null, notice: { kind: 'readonly', text: why } } };
            if (ev.key === null) return { state: OPSEM_EDIT_IDLE };
            if (state.selected?.card === ev.card && state.selected.key === ev.key) return { state: OPSEM_EDIT_IDLE };
            return { state: { selected: selectionOf(ctx, ev.card, ev.key), notice: null } };
        }
        case 'escape':
            // P-2026-12-12-2255: an open box goes first: the selection stays, and the pick of a computed target.
            if (state.box) {
                const pick = state.box.op === 'computed' && state.pick ? { pick: state.pick } : {};
                const menu = state.box.op === 'new-exit' || state.box.op === 'binder' || !state.menu ? {} : { menu: state.menu };
                return { state: { selected: state.selected, notice: null, ...pick, ...menu } };
            }
            // A menu or a pick goes first, the selection stays; then the selection.
            if (state.menu || state.pick) return { state: { selected: state.selected, notice: null } };
            return { state: OPSEM_EDIT_IDLE };
        case 'delete': {
            if (ev.inBox || state.box || ctx.locked !== null || state.pick || state.menu || !state.selected?.at) return { state };
            return { state: { ...state, notice: null }, request: { op: 'delete', at: state.selected.at } };
        }
        case 'refused':
            // P-2026-12-12-2255: the refusal of a box's apply stays beside the box, which stays open for a fix.
            if (state.box) return { state: { ...state, notice: null, box: { ...state.box, refusal: ev.reason } } };
            return { state: { selected: state.selected, notice: { kind: 'refusal', text: ev.reason } } };
        case 'parsed': {
            const sel = state.selected;
            if (ev.patch) {
                if (!ctx.spec) return { state: OPSEM_EDIT_IDLE };
                const insert = ev.patch.insert === true;
                if (sel && sel.at === null && !insert) return { state: { selected: selectionOf(ctx, sel.card, sel.key), notice: null } };
                const at = opsemFragSelectionAfter(ev.patch.before, ev.patch.replacements, ctx.spec, insert ? undefined : sel?.at ?? undefined);
                const c = at ? cardOf(ctx, at.fragment) : null;
                // P-2026-12-18-1555: an edit of the test or the step of the white node keeps the white node selected.
                if (sel?.key === 'self' && !insert && at && at.fragment === sel.card) {
                    const self = selectionOf(ctx, sel.card, 'self');
                    if (self && sameAddress(self.at, at)) return { state: { selected: self, notice: null } };
                }
                const key = at && c ? opsemFragKeyOf(ctx.spec, c.f, at) : null;
                return { state: { selected: key && at ? selectionOf(ctx, at.fragment, key) : null, notice: null } };
            }
            return { state: { selected: sel ? selectionOf(ctx, sel.card, sel.key) : null, notice: state.notice } };
        }
        case 'action':
            return act(state, ev.op, ctx);
        case 'key': {
            if (ev.inBox || state.box || state.menu || state.pick) return { state };
            const op = OPSEM_EDIT_KEYS[ev.key.toLowerCase()];
            return op ? act(state, op, ctx) : { state };
        }
        case 'target': {
            if (ctx.locked !== null || !state.pick) return { state };
            const cands = candidatesOf(ctx, state.pick.card);
            const ok = cands !== null && (cands.targets.some(t => t.target === ev.target) || cands.other.includes(ev.target));
            return ok ? confirm(state, ctx, ev.target) : { state };
        }
        case 'menu-move': {
            const m = state.menu;
            if (!m || m.items.length === 0) return { state };
            const n = m.items.length + (m.more !== undefined ? 1 : 0);
            const index = (((m.index + ev.by) % n) + n) % n;
            // P-2026-12-12-2255: the binder box beside the Add fragment menu follows the class the arrows are on.
            const box: OpsemEditBox | undefined = state.box?.op === 'binder'
                ? { op: 'binder', card: m.items[index], key: null, text: opsemFragBinderOf(m.items[index]) } : state.box;
            return { state: { ...state, menu: { ...m, index }, ...(box ? { box } : {}) } };
        }
        case 'menu-choose': {
            const m = state.menu;
            const index = m ? ev.index ?? m.index : -1;
            const sel = state.selected;
            // P-2026-12-12-2255: the last entry `New exit` of Raise opens the box of the name.
            if (m?.op === 'raise' && m.more !== undefined && index === m.items.length && sel && ctx.locked === null) {
                return { state: { selected: sel, notice: null, box: { op: 'new-exit', card: sel.card, key: null, text: '' } } };
            }
            const item = m?.items[index];
            if (!m || item === undefined || ctx.locked !== null) return { state };
            switch (m.op) {
                case 'add-fragment':
                    return { state: OPSEM_EDIT_IDLE, patch: { op: 'add-fragment', cls: item, binder: opsemFragBinderOf(item) } };
                case 'raise':
                    return sel?.at ? { state: { selected: sel, notice: null }, patch: { op: 'raise', at: sel.at, exit: item } } : { state };
                case 'catch':
                    if (!sel || !candidatesOf(ctx, sel.card)) return { state };
                    return { state: { selected: sel, notice: null, pick: { op: 'catch', card: sel.card, exit: item } } };
            }
            return { state };
        }
        case 'box-apply':
            return applyBox(state, ev.text, ctx);
        case 'computed':
            if (ctx.locked !== null || !state.pick || state.box) return { state };
            return { state: { ...state, notice: null, box: { op: 'computed', card: state.pick.card, key: null, text: '' } } };
        case 'applied':
            return state.box ? { state: { selected: state.selected, notice: null } } : { state };
    }
}

/** What the edit bar shows: a tone, the quoted text of the selection, a message, the actions that apply. */
export interface OpsemEditBarView {
    readonly tone: 'idle' | 'selected' | 'refusal' | 'readonly';
    readonly quote: string | null;
    readonly message: string | null;
    readonly actions: readonly 'delete'[];
    /** P-2026-12-12-2148: the operations of the selection, or Add fragment with none; absent while a run lives or a pick is pending. */
    readonly ops?: readonly OpsemEditBarOp[];
    /** A pending pick: the candidate targets of the card, then the control slots the card does not draw. */
    readonly pick?: { readonly targets: readonly string[]; readonly other: readonly string[] };
    /** An open menu, under the button of its operation. */
    readonly menu?: OpsemEditMenu;
    /**
     * P-2026-12-12-2255: an open text box: what it edits, where it is drawn (over a label of the arc `key`, over the pill
     * `key`, in the bar, beside the menu), the text it opens with, its accessible name and placeholder, its refusal.
     */
    readonly box?: OpsemEditBarBox;
}

export interface OpsemEditBarBox {
    readonly op: OpsemEditBoxKind;
    readonly where: 'label' | 'pill' | 'bar' | 'menu';
    readonly card: string;
    readonly key: string | null;
    readonly text: string;
    readonly label: string;
    readonly placeholder: string;
    readonly refusal: string | null;
}

/** The title of the `Computed` button of a pick (P-2026-12-12-2255). */
export const OPSEM_EDIT_COMPUTED_TITLE = 'A target computed by an expression, written { e }: the view does not draw it yet, so the card becomes Not drawn yet (Undo brings it back)';

const BOX_TEXT: Readonly<Record<Exclude<OpsemEditBoxKind, 'binder'>, string>> = {
    guard: 'Guard of the step: Enter applies, empty removes it, Escape cancels',
    effects: 'Effects, as one text: Enter applies, empty removes them, Escape cancels',
    'to-test': 'Expression of the test: Enter turns the step into a test, Escape cancels',
    'edit-test': 'Expression of the test: Enter applies, Escape cancels',
    computed: 'Expression of the computed target: Enter applies, Escape cancels',
    'new-exit': 'Name of the new exit: Enter raises it, Escape cancels',
    'wire-guard': 'Guard of the new arc out of the connector: Enter adds it, else for [else], Escape cancels',
    fallback: 'Where to go when the slot is absent (final, done, another slot): Enter applies, empty removes it, Escape cancels',
};

const BOX_NAME: Readonly<Record<OpsemEditBoxKind, readonly [label: string, placeholder: string]>> = {
    guard: ['Guard', 'guard, empty removes it'], effects: ['Effects', 'x := e, empty removes them'],
    'to-test': ['Test expression', 'expression'], 'edit-test': ['Test expression', 'expression'],
    computed: ['Computed target', 'expression'], 'new-exit': ['New exit name', 'exit name'], binder: ['Binder', 'binder'],
    fallback: ['Fallback', 'target when absent, empty removes it'],
    'wire-guard': ['Guard of the new arc', 'guard, or else'],
};

const BOX_WHERE: Readonly<Record<OpsemEditBoxKind, OpsemEditBarBox['where']>> = {
    guard: 'label', effects: 'label', 'to-test': 'label', 'edit-test': 'pill', computed: 'bar', 'new-exit': 'bar', binder: 'menu',
    fallback: 'bar', 'wire-guard': 'bar',
};

/** The bar's view of an open box. */
function barBoxOf(b: OpsemEditBox): OpsemEditBarBox {
    const [label, placeholder] = BOX_NAME[b.op];
    return { op: b.op, where: BOX_WHERE[b.op], card: b.card, key: b.key, text: b.text, label, placeholder, refusal: b.refusal ?? null };
}

/** The line of the idle bar for the classes that still have to get their fragment (P-2026-12-12-2255). */
export const opsemEditUnwiredText = (classes: readonly string[]): string =>
    `${classes.join(', ')} ${classes.length === 1 ? 'has' : 'have'} no fragment yet: Add fragment`;

export const OPSEM_EDIT_IDLE_TEXT = 'Select an arc, a node or a slot to edit it';

/** P-2026-12-16-1112 (R-OPS-58): the line of the idle bar for a semantics with no `start`. */
export const OPSEM_EDIT_NO_START_TEXT = "no start yet: write 'start C p' for the frame the run starts in";

/** The text of a selection, on one line: its item's text, or the target a node stands for. */
function quoteOf(ctx: OpsemEditCtx, sel: OpsemEditSelection): string {
    const f = ctx.fragments.find(x => x.cls === sel.card);
    const item = sel.at && ctx.spec ? declOf(ctx.spec, sel.at.fragment)?.items[sel.at.item] : undefined;
    const text = item ? ctx.text.slice(item.span.start, item.span.end).replace(/\s+/g, ' ').trim()
        : sel.key === 'I' ? `initial of ${sel.card}` : sel.key.startsWith('conn:') ? `final(${slotOf(ctx, sel) ?? '?'})`
        : (f ? opsemFragTargetOf(f, sel.key) : null) ?? sel.key;
    return sel.at?.branch !== undefined ? `${sel.at.branch} branch of ${text}` : text;
}

/** What a pick is the target of, in the sentence of the bar. */
function pickWhat(ctx: OpsemEditCtx, sel: OpsemEditSelection, pick: OpsemEditPick): string {
    const f = ctx.fragments.find(x => x.cls === pick.card);
    const slot = slotOf(ctx, sel) ?? '?';
    switch (pick.op) {
        case 'add-step': return `a new step ${f?.binder ?? '?'} -> ?`;
        case 'wire': return `final(${slot})`;
        case 'wire-else': return `final(${slot}) [else]`;
        case 'retarget': return 'the selected arc';
        case 'start': return `initial of ${pick.card}`;
        case 'catch': return `${pick.exit ?? '?'}(${slot})`;
    }
}

const MENU_TEXT: Readonly<Record<OpsemEditMenuOp, string>> = {
    catch: 'Catch which exit? Arrows and Enter, Escape closes',
    raise: 'Raise which exit? Arrows and Enter, Escape closes',
    'add-fragment': 'Add a fragment for which class? Arrows and Enter, Escape closes',
};

/** The edit bar of `state` in `ctx` (report §4.1): a live run first, then a notice, then the selection, else idle. */
export function opsemEditBarView(state: OpsemEditState, ctx: OpsemEditCtx): OpsemEditBarView {
    if (ctx.locked !== null) return { tone: 'readonly', quote: null, message: ctx.locked, actions: [] };
    if (state.notice?.kind === 'readonly') return { tone: 'readonly', quote: null, message: state.notice.text, actions: [] };
    const ops = opsOf(state, ctx);
    // P-2026-12-12-2255: an open box takes the bar: its message and the box, no operation; the binder box stays beside its menu.
    if (state.box && state.box.op !== 'binder') {
        const quote = state.selected ? quoteOf(ctx, state.selected) : null;
        return { tone: 'selected', quote, message: BOX_TEXT[state.box.op], actions: [], box: barBoxOf(state.box) };
    }
    if (state.selected) {
        const quote = quoteOf(ctx, state.selected);
        if (state.pick) {
            const c = candidatesOf(ctx, state.pick.card);
            return {
                tone: 'selected', quote, message: `Pick the target of ${pickWhat(ctx, state.selected, state.pick)}`, actions: [],
                pick: { targets: c ? c.targets.map(t => t.target) : [], other: c ? c.other : [] },
            };
        }
        const actions: readonly 'delete'[] = state.selected.at ? ['delete'] : [];
        const refusal = state.notice?.kind === 'refusal' ? state.notice.text : null;
        const message = state.menu ? MENU_TEXT[state.menu.op] : refusal;
        return { tone: refusal && !state.menu ? 'refusal' : 'selected', quote, message, actions, ops, ...(state.menu ? { menu: state.menu } : {}) };
    }
    if (state.menu) {
        return { tone: 'idle', quote: null, message: MENU_TEXT[state.menu.op], actions: [], ops, menu: state.menu, ...(state.box ? { box: barBoxOf(state.box) } : {}) };
    }
    if (state.notice) return { tone: 'refusal', quote: null, message: state.notice.text, actions: [], ops };
    // P-2026-12-16-1112 (R-OPS-58): the missing start beside the classes still to get their fragment.
    const pending = [...(ctx.unwired?.length ? [opsemEditUnwiredText(ctx.unwired)] : []), ...(ctx.noStart ? [OPSEM_EDIT_NO_START_TEXT] : [])];
    if (pending.length > 0) return { tone: 'refusal', quote: null, message: pending.join('; '), actions: [], ops };
    return { tone: 'idle', quote: null, message: OPSEM_EDIT_IDLE_TEXT, actions: [], ops };
}

/** What a card patch gave: the parse before it and its replacements, or the refusal of the operation or of the editor. */
export type OpsemCardPatched =
    | { readonly ok: true; readonly before: OpsemSpec; readonly replacements: readonly OpsemPatchReplacement[] }
    | { readonly ok: false; readonly reason: string };
