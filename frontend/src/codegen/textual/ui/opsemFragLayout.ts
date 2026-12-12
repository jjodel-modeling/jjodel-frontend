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
 * raising step enters it; a catch is a mark on the border of its slot node where its arc leaves, the arc a dashed
 * wiring as `final(x.f) -> T` is, labelled with the exit's name through the label path. The final stays a bull's eye.
 */

import type { TextMetamodel } from '../metamodel';
import { lintOpsem } from '../../../model/opsem/opsemCompile';
import { parseOpsem } from '../../../model/opsem/opsemParse';
import { opsemFragKey, opsemFragments } from '../../../model/opsem/opsemFragments';
import type { OpsemFragment, OpsemFragments, OpsemFragNode, OpsemFragTest } from '../../../model/opsem/opsemFragments';
import type { OpsemSpan } from '../../../model/opsem/opsemTypes';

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
export interface LayoutInput<E> { readonly nodes: readonly LayoutNode[]; readonly edges: readonly LayoutEdge<E>[]; readonly start?: string | null }

/** The numeral of a rule, as on its solid edges and its line (R-OPS-24): the rule's number in the whole text. */
export function ruleNumeral(rule: number): string {
    return rule >= 1 && rule <= 20 ? String.fromCodePoint(0x2460 + rule - 1) : `(${rule})`;
}

/** What a solid edge or a rule line lights: its rule, or the start declaration of its frame. */
export const hotOf = (cls: string, rule: number | null): string => (rule === null ? `start:${cls}` : `rule:${rule}`);

export interface FragEdgeData {
    /** `test`: the unarrowed line from a position to the pill of its test. */
    readonly kind: 'start' | 'rule' | 'attr' | 'test';
    /** The key of the node the edge enters. */
    readonly to: string;
    readonly hot: string | null;
    readonly span?: OpsemSpan;
    readonly tip: string;
    /** Of a catch's arc: the named exit it carries from the exit point on its slot (P-2026-12-12-1816). */
    readonly exit?: string;
}

/** What a node of a card is drawn as: a node of the fragment, or the pill of a test. */
export type FragDrawKind = OpsemFragNode['kind'] | 'test';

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
 * The class of a node of a card, by what it is drawn as (P-2026-12-12-1816, moved here from the view so it is tested).
 * A position is `opsem-graph__node`; an exit point is no position (never styled as one, never current), nor is a test.
 */
export function fragNodeClass(kind: FragDrawKind, o: { readonly named?: boolean; readonly ghost?: boolean } = {}): string {
    switch (kind) {
        case 'entry': return 'opsem-frag__entry opsem-graph__initial';
        case 'test': return 'opsem-graph__test';
        case 'block': return 'opsem-frag__block';
        case 'exit': return o.named ? exitPointClass('card') : 'opsem-frag__exit opsem-graph__final';
        default: return 'opsem-graph__node' + (o.ghost ? ' opsem-graph__node--ghost' : '') + (kind === 'done' ? ' opsem-graph__node--done' : '')
            + (kind === 'self' ? ' opsem-frag__self' : '') + (kind === 'place' ? ' opsem-frag__place' : '');
    }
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
 */
export function fragmentLayout(f: OpsemFragment, textWidth: (text: string) => number = t => t.length * CHAR_W): FragmentLayout {
    const kinds = new Map<string, FragDrawKind>(f.nodes.map(n => [n.key, n.kind]));
    const nodes: LayoutNode[] = f.nodes.map(n => {
        switch (n.kind) {
            case 'entry': return { key: n.key, label: '', width: 2 * ENTRY_R + 2, height: 2 * ENTRY_R + 2 };
            case 'block': return { key: n.key, label: `${n.label} «list»` };
            case 'exit': return { key: n.key, label: n.label, width: Math.max(2 * EXIT_R + 4, n.label.length * CHAR_W + 8), height: 2 * EXIT_R + LINE_H + 4 };
            case 'ghost': return { key: n.key, label: n.label, ghost: true };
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
    f.edges.forEach((e, i) => {
        const alt = e.alt ? `«${e.alt.empty ? 'empty' : 'non-empty'}»` : '';
        const numeral = e.rule === null ? '' : ruleNumeral(e.rule);
        const test = e.test ? tests.get(e.test.key) : undefined;
        // The branch of a test leaves its pill and says which branch it is; the guard is the pill's.
        const head = [numeral, test ? String(e.test!.branch) : e.guard, alt].filter(Boolean).join(' ');
        const lines: LabelLine[] = [...(head ? [{ text: head, write: false }] : []), ...(e.effects.length ? [{ text: e.effects.join(', '), write: true }] : [])];
        const what = e.rule === null ? `start of ${f.cls} ${f.binder}` : `rule ${e.rule} on ${f.binder}`;
        const guard = test ? `${e.test!.branch} branch of ${test.test}` : e.guard;
        const tip = `${what}${guard ? `: ${guard}` : ''}${alt ? ` ${alt}` : ''}${e.effects.length ? `\n${e.effects.join(', ')}` : ''}`;
        edges.push({ key: `rule:${i}`, from: test ? test.key : opsemFragKey(e.from), to: opsemFragKey(e.to), lines,
            data: { kind: 'rule', to: opsemFragKey(e.to), hot: hotOf(f.cls, e.rule), tip, ...(e.span ? { span: e.span } : {}) } });
    });
    const labels = new Map(f.nodes.map(n => [n.key, n.label]));
    f.links.forEach((l, i) => {
        const alt = l.alt ? ` «${l.alt.empty ? 'empty' : 'non-empty'}»` : '';
        const from = opsemFragKey(l.from);
        edges.push({ key: `attr:${i}`, from, to: opsemFragKey(l.to), lines: [{ text: `${l.attr}${alt}`, write: false }],
            data: { kind: 'attr', to: opsemFragKey(l.to), hot: null, tip: `${l.attr}: ${l.via || 'no equation'}`, ...(l.caught ? { exit: l.attr } : {}) } });
        if (!l.caught) return;
        const slot = l.from.k === 'sub' || l.from.k === 'place' ? `${f.binder}.${l.from.feature}` : (labels.get(from) ?? from);
        points.push({ key: `catch:${i}`, at: 'slot', exit: l.attr, node: from, edge: `attr:${i}`, tip: `${l.attr} of ${slot}: caught here` });
    });
    return { input: { nodes, edges }, kinds, tests, points };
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
