/**
 * opsemFragLayout: what a fragment of `opsemFragments` gives to the layout of the Fragments view (P-2026-12-12-1110,
 * slice S4), kept out of OpsemGraphView.tsx so it can be tested without the DOM, dagre or the run state. Pure.
 *
 * The notation is UML's for state machines (premise F8): the initial of a fragment a filled dot, its final a bull's
 * eye; the view draws them, this module sizes them. A `test` item of a written fragment (premise F7 option B,
 * R-OPS-28) is a pill node of the layout, joined to its position by an edge with no arrowhead and no label, and its two
 * rules leave the pill labelled `true` and `false` instead of carrying the guard and its negation. Derived fragments
 * have no tests and keep their guarded edges.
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
}

/** What a node of a card is drawn as: a node of the fragment, or the pill of a test. */
export type FragDrawKind = OpsemFragNode['kind'] | 'test';

/** The radius of the final's ring (its centre is a filled dot inside it) and of the initial's dot. */
export const EXIT_R = 10;
export const ENTRY_R = 5;
/** The pill of a test: its height, and the padding of its text on either side. */
export const PILL_H = 22;
export const PILL_PAD = 10;

export interface FragmentLayout {
    readonly input: LayoutInput<FragEdgeData>;
    readonly kinds: ReadonlyMap<string, FragDrawKind>;
    /** The tests of a written fragment, by the key of their pill. */
    readonly tests: ReadonlyMap<string, OpsemFragTest>;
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
    f.links.forEach((l, i) => {
        const alt = l.alt ? ` «${l.alt.empty ? 'empty' : 'non-empty'}»` : '';
        edges.push({ key: `attr:${i}`, from: opsemFragKey(l.from), to: opsemFragKey(l.to), lines: [{ text: `${l.attr}${alt}`, write: false }],
            data: { kind: 'attr', to: opsemFragKey(l.to), hot: null, tip: `${l.attr}: ${l.via || 'no equation'}` } });
    });
    return { input: { nodes, edges }, kinds, tests };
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
