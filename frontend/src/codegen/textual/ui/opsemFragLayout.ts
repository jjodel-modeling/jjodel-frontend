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
import { opsemModel } from '../../../model/opsem/opsemModel';
import type { OpsemPatchAddress, OpsemPatchReplacement } from '../../../model/opsem/opsemPatch';
import type { OpsemDecl, OpsemDiagnostic, OpsemSpan, OpsemSpec } from '../../../model/opsem/opsemTypes';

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
 * test, with its branch), a dashed arc `attr:<i>` (a wiring or a catch), the line to a pill `probe:test:<n>` and the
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
 * on a card not read.
 */
export function opsemFragSelectable(f: OpsemFragment): OpsemFragSelectable {
    if (!editable(f)) return { edges: [], nodes: [] };
    const l = fragmentLayout(f);
    const edges = l.input.edges.map(e => e.key).filter(k => k !== 'entry');
    const nodes = l.input.nodes.map(n => n.key).filter(k => {
        const kind = l.kinds.get(k);
        return kind === 'self' || kind === 'sub' || kind === 'block' || kind === 'test' || (kind === 'place' && k.endsWith(':first'));
    });
    return { edges, nodes };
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
    | { readonly error: string }
    | { readonly frags: OpsemFragments; readonly cards: ReadonlyMap<string, readonly OpsemDiagnostic[]>; readonly spec?: OpsemSpec };

/** The desugarer's errors that leave a written fragment read and its card editable (P-2026-12-12-2052, R-OPS-27 unchanged). */
const UNDER_CONSTRUCTION: ReadonlySet<string> = new Set(['fragment-unwired']);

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
    if (n > 0) return { error: `The semantics does not check against the metamodel (${n} error${n === 1 ? '' : 's'}): see Problems.` };
    const frags = opsemFragments(lint.spec, mm, text, UNDER_CONSTRUCTION);
    if (!frags) return { error: 'The semantics declares no control class: see Problems.' };
    if (frags.fragments.length === 0) return { error: `No concrete class conforms to ${frags.control}: there is no fragment to draw.` };
    return { frags, cards: gate.cards, spec: lint.spec };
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
    | { readonly kind: 'editable'; readonly error?: string }
    | { readonly kind: 'error'; readonly error: string }
    | { readonly kind: 'unsupported'; readonly reason: string }
    | { readonly kind: 'derived' };

/** The mode of a card of the gated fragments, from its errors in `cards`; `fragment-unsupported` is the not-drawn-yet case. */
export function opsemFragCardMode(f: OpsemFragment, errors: readonly OpsemDiagnostic[] = []): OpsemFragCardMode {
    if (!f.written) return { kind: 'derived' };
    const errs = errors.filter(d => d.code !== 'fragment-unsupported');
    if (errs.length === 0) return f.unsupported?.length ? { kind: 'unsupported', reason: f.unsupported[0] } : { kind: 'editable' };
    if (!f.unsupported?.length && errs.every(d => UNDER_CONSTRUCTION.has(d.code))) return { kind: 'editable', error: errs[0].message };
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
    if (at.branch === undefined && declOf(spec, f.cls)?.items[at.item]?.k === 'test') return `test:${at.item}`;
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
}

/** A selected part of a card: its layout key, and its address when it is an item (`null` for a node, a target). */
export interface OpsemEditSelection {
    readonly card: string;
    readonly key: string;
    readonly at: OpsemPatchAddress | null;
}

export interface OpsemEditState {
    readonly selected: OpsemEditSelection | null;
    /** A refusal of the last operation, or why the card last clicked takes no gesture; cleared by the next action. */
    readonly notice: { readonly kind: 'refusal' | 'readonly'; readonly text: string } | null;
}

export const OPSEM_EDIT_IDLE: OpsemEditState = { selected: null, notice: null };

export type OpsemEditEvent =
    /** A click (or Enter, Space) on a part of a card; `key` null on the empty area of a card, `card` null outside every card. */
    | { readonly t: 'click'; readonly card: string | null; readonly key: string | null }
    | { readonly t: 'escape' }
    /** Delete, Backspace or the Delete button; `inBox` when the focus is in a text box, where the key is the box's. */
    | { readonly t: 'delete'; readonly inBox: boolean }
    | { readonly t: 'refused'; readonly reason: string }
    /** A new parse of the drawn text; `patch` when a card patch made it: the parse before it and its replacements. */
    | { readonly t: 'parsed'; readonly patch?: { readonly before: OpsemSpec; readonly replacements: readonly OpsemPatchReplacement[] } };

export interface OpsemEditStep {
    readonly state: OpsemEditState;
    /** An operation the view runs through the editor: the delete of an item. */
    readonly request?: { readonly op: 'delete'; readonly at: OpsemPatchAddress };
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
    const s = opsemFragSelectable(c.f);
    if (s.edges.includes(key)) {
        const at = opsemFragAddress(ctx.spec, c.f, key);
        return at ? { card: cls, key, at } : null;
    }
    if (!s.nodes.includes(key)) return null;
    // A pill is the whole test, an item; the other nodes are targets, with no address.
    return { card: cls, key, at: key.startsWith('test:') ? opsemFragAddress(ctx.spec, c.f, key) : null };
}

/** The transitions of the edit bar (report §4.2, §4.3): pure, the request carried out by the view. */
export function opsemEditReduce(state: OpsemEditState, ev: OpsemEditEvent, ctx: OpsemEditCtx): OpsemEditStep {
    switch (ev.t) {
        case 'click': {
            if (ctx.locked !== null) return { state: OPSEM_EDIT_IDLE };
            if (ev.card === null) return { state: OPSEM_EDIT_IDLE };
            const c = cardOf(ctx, ev.card);
            const why = c ? opsemFragReadOnlyReason(c.mode) : null;
            if (why !== null) return { state: { selected: null, notice: { kind: 'readonly', text: why } } };
            if (ev.key === null) return { state: OPSEM_EDIT_IDLE };
            if (state.selected?.card === ev.card && state.selected.key === ev.key) return { state: OPSEM_EDIT_IDLE };
            return { state: { selected: selectionOf(ctx, ev.card, ev.key), notice: null } };
        }
        case 'escape':
            return { state: OPSEM_EDIT_IDLE };
        case 'delete': {
            if (ev.inBox || ctx.locked !== null || !state.selected?.at) return { state };
            return { state: { ...state, notice: null }, request: { op: 'delete', at: state.selected.at } };
        }
        case 'refused':
            return { state: { ...state, notice: { kind: 'refusal', text: ev.reason } } };
        case 'parsed': {
            const sel = state.selected;
            if (ev.patch) {
                if (!ctx.spec) return { state: OPSEM_EDIT_IDLE };
                if (sel && sel.at === null) return { state: { selected: selectionOf(ctx, sel.card, sel.key), notice: null } };
                const at = opsemFragSelectionAfter(ev.patch.before, ev.patch.replacements, ctx.spec, sel?.at ?? undefined);
                const c = at ? cardOf(ctx, at.fragment) : null;
                const key = at && c ? opsemFragKeyOf(ctx.spec, c.f, at) : null;
                return { state: { selected: key && at ? selectionOf(ctx, at.fragment, key) : null, notice: null } };
            }
            return { state: { ...state, selected: sel ? selectionOf(ctx, sel.card, sel.key) : null } };
        }
    }
}

/** What the edit bar shows: a tone, the quoted text of the selection, a message, the actions that apply. */
export interface OpsemEditBarView {
    readonly tone: 'idle' | 'selected' | 'refusal' | 'readonly';
    readonly quote: string | null;
    readonly message: string | null;
    readonly actions: readonly 'delete'[];
}

export const OPSEM_EDIT_IDLE_TEXT = 'Select an arc, a node or a slot to edit it';

/** The text of a selection, on one line: its item's text, or the target a node stands for. */
function quoteOf(ctx: OpsemEditCtx, sel: OpsemEditSelection): string {
    const f = ctx.fragments.find(x => x.cls === sel.card);
    const item = sel.at && ctx.spec ? declOf(ctx.spec, sel.at.fragment)?.items[sel.at.item] : undefined;
    const text = item ? ctx.text.slice(item.span.start, item.span.end).replace(/\s+/g, ' ').trim() : (f ? opsemFragTargetOf(f, sel.key) : null) ?? sel.key;
    return sel.at?.branch !== undefined ? `${sel.at.branch} branch of ${text}` : text;
}

/** The edit bar of `state` in `ctx` (report §4.1): a live run first, then a notice, then the selection, else idle. */
export function opsemEditBarView(state: OpsemEditState, ctx: OpsemEditCtx): OpsemEditBarView {
    if (ctx.locked !== null) return { tone: 'readonly', quote: null, message: ctx.locked, actions: [] };
    if (state.notice?.kind === 'readonly') return { tone: 'readonly', quote: null, message: state.notice.text, actions: [] };
    if (state.selected) {
        const actions: readonly 'delete'[] = state.selected.at ? ['delete'] : [];
        const refusal = state.notice?.kind === 'refusal' ? state.notice.text : null;
        return { tone: refusal ? 'refusal' : 'selected', quote: quoteOf(ctx, state.selected), message: refusal, actions };
    }
    if (state.notice) return { tone: 'refusal', quote: null, message: state.notice.text, actions: [] };
    return { tone: 'idle', quote: null, message: OPSEM_EDIT_IDLE_TEXT, actions: [] };
}

/** What a card patch gave: the parse before it and its replacements, or the refusal of the operation or of the editor. */
export type OpsemCardPatched =
    | { readonly ok: true; readonly before: OpsemSpec; readonly replacements: readonly OpsemPatchReplacement[] }
    | { readonly ok: false; readonly reason: string };
