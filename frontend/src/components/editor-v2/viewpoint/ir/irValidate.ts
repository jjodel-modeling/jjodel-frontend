/**
 * irValidate — validate a ViewpointIR before it is written to lview.ir.
 *
 * The IR interpreter skips a malformed view silently (irResolveCore.ts try/catch
 * -> console.warn -> continue), so a persisted bad IR breaks invisibly. The
 * authoring surface must therefore gate the write. This wrapper drives the same
 * structural validator the render uses (compileView / compileEdgeView), which
 * throws on invalid PathExprs / predicates. compileView caches by
 * (viewId, irHash), so validating pre-warms the cache and the render-time compile
 * is a cache hit.
 */

import {
    compileView, compileEdgeView, compileRowView, LABEL_ANCHORS, TEXT_TRANSFORMS,
    CHANNEL_EDGES, HEADER_SIDES, LABEL_ORIENTATIONS, LAYOUT_MODES, MEMBERSHIP_MODES, PARTITION_AXES,
    CONTAINER_FRAMES, PARTITION_SEPARATORS, CONTAINMENT_CONTENTS,
} from './irCompile';
import { CONTAINER_ENDPOINT } from './irTypes';
import { parsePathExpr } from './pathExpr';
import { isUsableEndpointExpr } from './edgeEndpoints';
import { authoredCornerRadius } from './shapeRegistry';
import { usableSizeAxis } from '../../nodes/nodeSizing';
import { isConditionalValue } from '../../../ui/ConditionalEditor/conditional';
import type { AnyViewIR, EdgeCurve, EdgeTermination, EdgeViewIR, EntryMark, LabelPosition, NodeViewIR, PaddingToken, Predicate, RowViewIR, TextSource, VertexViewIR } from './irTypes';

/**
 * Closed vocabulary of `edge.routing` (R-B9, 2026-08-03): the persisted identifiers,
 * never renamed, because saved edge views have no VersionFixer. Typed against the IR
 * union so a value outside it fails to compile here rather than at the call site.
 *
 * The ABSENT key is deliberately not in the list: absence is the 'orthogonal' default
 * (irTypes.ts:227) and the shape the authoring panel writes, which drops the key
 * instead of writing a value. Only a PRESENT out-of-vocabulary value is an error.
 */
export const VALID_ROUTING_VALUES: ReadonlyArray<NonNullable<EdgeViewIR['edge']['routing']>> =
    ['orthogonal', 'straight', 'curved'];

/**
 * Closed vocabulary of `shape.padding` (2026-08-25), same shape and same reasoning as
 * VALID_ROUTING_VALUES: the persisted identifiers of a spacing preset, typed against the
 * IR so a value outside the union fails to compile here rather than at the call site.
 *
 * The ABSENT key is deliberately not in the list: absence is the 'normal' default the
 * compile materializes, and the shape the authoring panel writes (it drops the key
 * instead of writing 'normal'). Only a PRESENT out-of-vocabulary value is an error.
 */
export const VALID_PADDING_VALUES: ReadonlyArray<PaddingToken> = ['small', 'normal', 'large'];

/** Closed vocabulary of `shape.entry` (R-VP-22), same shape and reasoning as VALID_PADDING_VALUES; absent = no mark. */
export const VALID_ENTRY_VALUES: ReadonlyArray<EntryMark> = ['dot', 'arrow'];

/** Closed vocabulary of `edge.curve` (R-VP-22), same shape and reasoning as VALID_ROUTING_VALUES; absent = the routing path. */
export const VALID_CURVE_VALUES: ReadonlyArray<EdgeCurve> = ['arc'];

/** Closed vocabulary of `edge.labels.placement` (P-2026-11-11-2140), same shape and reasoning as VALID_ROUTING_VALUES; absent = auto. */
export const VALID_LABEL_PLACEMENTS: ReadonlyArray<NonNullable<NonNullable<EdgeViewIR['edge']['labels']>['placement']>> =
    ['auto', 'above', 'below'];

/**
 * Closed vocabulary of `edge.terminations` (P-2026-09-30-1521, R-VP-24): the persisted ends, `hollowCircle`
 * among them. A Record keyed on the union, as VALID_PREDICATE_OPS below: an end added to the type without
 * being added here fails to compile. Authoring-time only (R-B9-bis): the render stays permissive, an unknown
 * end draws no marker (UnifiedEdge `irMarkerUrl`). An absent end is legal: the compile's default applies.
 */
export const VALID_TERMINATIONS: Record<EdgeTermination, true> = {
    none: true, openArrow: true, closedArrow: true, hollowTriangle: true, filledDiamond: true, hollowDiamond: true, hollowCircle: true,
    // Slice E (P-2026-09-30-1810): the seven ends of edges/edgeEndGlyphs.ts.
    filledCircle: true, bar: true, cross: true, erZeroOrOne: true, erExactlyOne: true, erZeroOrMany: true, erOneOrMany: true,
    // R-DCN-44 (P-2026-11-28-0810): the hollow triangle with a bar, from the same glyph table.
    hollowTriangleBar: true,
};

const isTermination = (t: unknown): boolean => typeof t === 'string' && Object.prototype.hasOwnProperty.call(VALID_TERMINATIONS, t);
const isPredicateObject = (p: unknown): boolean => !!p && typeof p === 'object' && !Array.isArray(p) && typeof (p as { op?: unknown }).op === 'string';

/**
 * An end of `edge.terminations` (slice E): absent, an end of the vocabulary, or a Conditional of them, as
 * `line.color` takes a Conditional of colours: `{ when, then, else? }` or `{ rules: [{ when, then }], default? }`,
 * every branch an end of the vocabulary. The predicates' operators are checked by the scan above, their paths
 * by the compile. Null when valid, else the offending value.
 */
function terminationEndError(t: unknown): { read: unknown } | null {
    if (t === undefined || isTermination(t)) return null;
    if (!t || typeof t !== 'object' || Array.isArray(t)) return { read: t };
    const c = t as { when?: unknown; then?: unknown; else?: unknown; rules?: unknown; default?: unknown };
    if ('when' in c) {
        if (!isPredicateObject(c.when)) return { read: c.when };
        if (!isTermination(c.then)) return { read: c.then };
        if (c.else !== undefined && !isTermination(c.else)) return { read: c.else };
        return null;
    }
    if ('rules' in c) {
        if (!Array.isArray(c.rules)) return { read: c.rules };
        for (const r of c.rules) {
            if (!r || typeof r !== 'object' || !isPredicateObject((r as { when?: unknown }).when)) return { read: r };
            if (!isTermination((r as { then?: unknown }).then)) return { read: (r as { then?: unknown }).then };
        }
        if (c.default !== undefined && !isTermination(c.default)) return { read: c.default };
        return null;
    }
    return { read: t };
}

/**
 * Closed vocabulary of `LabelSpec.position` (P-2026-09-29-1245): the four inside positions and
 * `outside` (R-VP-15 (1)). A Record keyed on the union, for the reason given below for the
 * predicate operators. The anchor of an `outside` label has its own vocabulary, LABEL_ANCHORS,
 * next to the compile that resolves it.
 */
export const VALID_LABEL_POSITIONS: Record<LabelPosition, true> = {
    top: true, center: true, inside: true, bottom: true, outside: true,
    // R-GV-5: legal only on a graphVertex whose containment.layout declares a header band (rule below).
    header: true,
};

/**
 * Closed vocabulary of `Predicate.op` (R-MK-11, 2026-08-18).
 *
 * A Record keyed on the union, not a list: TypeScript then requires every branch
 * of `Predicate` to appear here, so an operator added to the schema without being
 * added to this vocabulary fails to compile instead of being rejected as unknown
 * by a validator the compiler already supports.
 */
export const VALID_PREDICATE_OPS: Record<Predicate['op'], true> = {
    and: true, or: true, not: true,
    eq: true, neq: true, lt: true, lte: true, gt: true, gte: true,
    exists: true, empty: true, isKind: true, marked: true, simActive: true, literal: true,
};

/**
 * The first predicate operator outside the vocabulary, or null.
 *
 * Generic over the ir's JSON rather than a walk targeted per field: `op` is a key
 * of `Predicate` and of nothing else in the schema (measured on irTypes.ts — the
 * seven occurrences of the key are the seven branches of the union), so every
 * object carrying a string `op` IS a predicate wherever it sits: the view's own
 * `predicate`, the `when` of any Conditional (fill, form, marker, visible,
 * line.*, each TextStyle axis), the args of and/or/not at any depth, a
 * fieldCompartment `children` filter, a graphVertex `containment.childFilter`. A
 * targeted walk would have to enumerate all of them, and would silently miss the
 * next Conditional the schema grows.
 *
 * `seen` is not decoration: this scan runs BEFORE the compile-as-validator, and a
 * hand-built cyclic object — which today fails gracefully inside that try/catch —
 * would otherwise recurse until the stack gives out.
 *
 * A non-string `op` is deliberately out of scope: it stays what it is today, an
 * error surfaced by the compile.
 */
function findUnknownPredicateOp(node: unknown, seen: Set<object>): string | null {
    if (!node || typeof node !== 'object') return null;
    if (seen.has(node)) return null;
    seen.add(node);
    if (Array.isArray(node)) {
        for (const item of node) {
            const bad = findUnknownPredicateOp(item, seen);
            if (bad !== null) return bad;
        }
        return null;
    }
    const op = (node as { op?: unknown }).op;
    if (typeof op === 'string' && !Object.prototype.hasOwnProperty.call(VALID_PREDICATE_OPS, op)) return op;
    for (const value of Object.values(node as Record<string, unknown>)) {
        const bad = findUnknownPredicateOp(value, seen);
        if (bad !== null) return bad;
    }
    return null;
}

/** Closed vocabulary of `TextSource.from`, for the segments of an edge label template (R-VP-20). */
const TEXT_SOURCE_KINDS: Record<TextSource['from'], true> = { path: true, literal: true, intrinsic: true, expression: true };

const isPlainObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const readOf = (v: unknown) => (typeof v === 'number' ? String(v) : JSON.stringify(v));

/**
 * The two axes R-VP-20 adds to TextStyle, on any TextStyle surface. Only these are read: the axes
 * TextStyle already had keep being checked by the compile alone, as before, so a view that
 * validated before C2 validates now. A surface that is not an object is left to its own rule.
 */
/** R-GV-23: a row `gap` (rowFormat.gap, a row view's gap) is absent or a finite number of px >= 0. */
function segmentGapError(gap: unknown, where: string): string | null {
    if (gap === undefined || (typeof gap === 'number' && Number.isFinite(gap) && gap >= 0)) return null;
    return `[ir] ${where} must be a number of px >= 0, or absent for the 4 px of the row, read ${readOf(gap)}`;
}

function textStyleAxesError(style: unknown, where: string, rowSurface = false): string | null {
    if (!isPlainObject(style)) return null;
    // R-GV-20: `wrap` on the two row surfaces only, an object with a finite width above 0 (px).
    const wrap = style.wrap;
    if (wrap !== undefined) {
        if (!rowSurface) {
            return `[ir] ${where}.wrap is honoured on a row style only (rowFormat.style, a row view's style), read ${readOf(wrap)}`;
        }
        const mw = isPlainObject(wrap) ? wrap.maxWidth : undefined;
        if (!(typeof mw === 'number' && Number.isFinite(mw) && mw > 0)) {
            return `[ir] ${where}.wrap must be { maxWidth: <a number of px above 0> }, or absent for no wrap, read ${readOf(wrap)}`;
        }
    }
    const ls = style.letterSpacing;
    if (ls !== undefined && !(typeof ls === 'number' && Number.isFinite(ls))) {
        return `[ir] ${where}.letterSpacing must be a finite number (em), or absent for the surface's spacing, read ${readOf(ls)}`;
    }
    const tt = style.textTransform;
    if (tt !== undefined && (typeof tt !== 'string' || !Object.prototype.hasOwnProperty.call(TEXT_TRANSFORMS, tt))) {
        return `[ir] ${where}.textTransform must be one of ${Object.keys(TEXT_TRANSFORMS).join(' | ')}, or absent for the surface's case, read ${readOf(tt)}`;
    }
    return null;
}

/** A key R-VP-20 adds whose value is a TextStyle (a literal segment's, an edge label's): an object when present. */
function textStyleKeyError(style: unknown, where: string): string | null {
    if (style === undefined) return null;
    if (!isPlainObject(style)) return `[ir] ${where} must be a TextStyle object, or absent, read ${readOf(style)}`;
    return textStyleAxesError(style, where);
}

/**
 * The `caption` of an expression text source (irTypes.ts `TextSource`, P-2026-11-11-2140): a string when present.
 * The render passes it through as read (irCompile compiled.expression), so a non-string reaches the label.
 */
function captionError(src: unknown, where: string): string | null {
    if (!isPlainObject(src) || src.from !== 'expression' || src.caption === undefined || typeof src.caption === 'string') return null;
    return `[ir] ${where}.caption must be a string, or absent for no caption, read ${readOf(src.caption)}`;
}

/** captionError over the segments of a template, when it is an array (its own rule names any other shape). */
function templateCaptionError(template: unknown, where: string): string | null {
    if (!Array.isArray(template)) return null;
    for (let i = 0; i < template.length; i++) {
        const bad = captionError(template[i], `${where}[${i}]`);
        if (bad) return bad;
    }
    return null;
}

/**
 * The C2 keys (R-VP-20, P-2026-09-30-0150), authoring-time by the R-B9-bis criterion: the render
 * reads a value outside the vocabulary as absent (irCompile resolveTextStyle, compileLabelText), the
 * authoring surface refuses it here. Read as unknown for the reason given at `routing` below.
 */
function c2KeysError(ir: AnyViewIR): string | null {
    const node = ir as NodeViewIR;
    if (ir.kind === 'vertex' || ir.kind === 'graphVertex') {
        const text = textStyleAxesError(node.shape?.text, 'shape.text');
        if (text) return text;
        const labels: unknown = node.shape?.labels;
        if (Array.isArray(labels)) {
            for (let i = 0; i < labels.length; i++) {
                const bad = textStyleAxesError(labels[i]?.style, `shape.labels[${i}].style`)
                    ?? captionError(labels[i]?.source, `shape.labels[${i}].source`);
                if (bad) return bad;
            }
        }
        const compartments: unknown = node.fieldCompartments;
        if (Array.isArray(compartments)) {
            for (let j = 0; j < compartments.length; j++) {
                const fc = compartments[j];
                const at = `fieldCompartments[${j}]`;
                const exclude: unknown = fc?.source?.exclude;
                if (exclude !== undefined) {
                    if (fc.source.from !== 'attributes') return `[ir] ${at}.source.exclude applies to the attributes source only, read on ${readOf(fc.source.from)}`;
                    if (!Array.isArray(exclude) || !exclude.every(x => typeof x === 'string')) {
                        return `[ir] ${at}.source.exclude must be an array of feature names, or absent for every slot, read ${readOf(exclude)}`;
                    }
                }
                const rowStyle = textStyleAxesError(fc?.rowFormat?.style, `${at}.rowFormat.style`, true);
                if (rowStyle) return rowStyle;
                const rowGap = segmentGapError(fc?.rowFormat?.gap, `${at}.rowFormat.gap`);
                if (rowGap) return rowGap;
                const segments: unknown = fc?.rowFormat?.segments;
                if (Array.isArray(segments)) {
                    for (let k = 0; k < segments.length; k++) {
                        // P-2026-11-29-0850: `omitSelf` on a value piece is a boolean or absent.
                        if (segments[k]?.kind === 'value' && segments[k].omitSelf !== undefined && typeof segments[k].omitSelf !== 'boolean') {
                            return `[ir] ${at}.rowFormat.segments[${k}].omitSelf must be a boolean, or absent for the stored text, read ${readOf(segments[k].omitSelf)}`;
                        }
                        if (segments[k]?.kind !== 'literal') continue;
                        const bad = textStyleKeyError(segments[k].style, `${at}.rowFormat.segments[${k}].style`);
                        if (bad) return bad;
                    }
                }
            }
        }
    }
    if (ir.kind === 'row') {
        return templateCaptionError((ir as RowViewIR).template, 'template') ?? textStyleAxesError((ir as RowViewIR).style, 'style', true)
            ?? segmentGapError((ir as RowViewIR).gap, 'gap');
    }
    if (ir.kind === 'edge') {
        const labels: unknown = (ir as EdgeViewIR).edge?.labels;
        if (isPlainObject(labels)) {
            const template = labels.template;
            if (template !== undefined && !(Array.isArray(template) && template.length > 0
                && template.every(seg => isPlainObject(seg) && typeof seg.from === 'string' && Object.prototype.hasOwnProperty.call(TEXT_SOURCE_KINDS, seg.from)))) {
                return `[ir] edge.labels.template must be a non-empty array of text sources (from: ${Object.keys(TEXT_SOURCE_KINDS).join(' | ')}), or absent for the centre source, read ${readOf(template)}`;
            }
            const style = textStyleKeyError(labels.style, 'edge.labels.style');
            if (style) return style;
            const caption = captionError(labels.center, 'edge.labels.center') ?? templateCaptionError(template, 'edge.labels.template');
            if (caption) return caption;
            // R-VP-23: an end label is a text source, or absent (slice E: or {multiplicity?, role?}); the compile reads anything else as absent.
            for (const end of ['sourceEnd', 'targetEnd'] as const) {
                const src = labels[end];
                const bad = endLabelError(src, `edge.labels.${end}`)
                    ?? (isPlainObject(src) && !('from' in src)
                        ? captionError(src.multiplicity, `edge.labels.${end}.multiplicity`) ?? captionError(src.role, `edge.labels.${end}.role`)
                        : captionError(src, `edge.labels.${end}`));
                if (bad) return bad;
            }
        }
    }
    return null;
}

/** The intrinsic props a text source may read (irTypes.ts `TextSource`). */
const INTRINSIC_PROPS: Readonly<Record<string, true>> = { name: true, metaclassName: true, qualifiedName: true };

/** A text source whose own field has its type (R-VP-23). */
const isEndTextSource = (src: unknown): boolean => isPlainObject(src) && (
    (src.from === 'literal' && typeof src.text === 'string')
    || (src.from === 'path' && typeof src.expr === 'string')
    || (src.from === 'intrinsic' && typeof src.prop === 'string' && Object.prototype.hasOwnProperty.call(INTRINSIC_PROPS, src.prop))
    || (src.from === 'expression' && typeof src.slot === 'string')
);

/** The keys of an `EdgeEndLabels` (slice E). */
const END_LABEL_KEYS: Readonly<Record<string, true>> = { multiplicity: true, role: true };

/**
 * An end label (R-VP-23): absent, or a text source. Slice E adds `{ multiplicity?, role? }`, an object
 * without `from`, whose keys are those two and each a text source when present.
 */
function endLabelError(src: unknown, where: string): string | null {
    if (src === undefined) return null;
    if (isPlainObject(src) && !('from' in src)) {
        const bad = Object.keys(src).find(k => !Object.prototype.hasOwnProperty.call(END_LABEL_KEYS, k)
            || (src[k] !== undefined && !isEndTextSource(src[k])));
        if (bad === undefined) return null;
        return `[ir] ${where} must be a text source, or an end label {multiplicity?, role?} of text sources ({from: 'literal', text} | {from: 'path', expr} | {from: 'intrinsic', prop}), or absent for no end label, read ${readOf(src)}: ${Object.prototype.hasOwnProperty.call(END_LABEL_KEYS, bad) ? `${bad} is not a text source` : `unknown key ${bad}`}`;
    }
    return isEndTextSource(src) ? null : `[ir] ${where} must be a text source ({from: 'literal', text} | {from: 'path', expr} | {from: 'intrinsic', prop}), or an end label {multiplicity?, role?} of them, or absent for no end label, read ${readOf(src)}`;
}

const has = (vocabulary: Record<string, true>, v: unknown): boolean =>
    typeof v === 'string' && Object.prototype.hasOwnProperty.call(vocabulary, v);
const FEATURE_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * The R-GV keys of a graphVertex's `containment` (spec addendum 2026-10-10 §2), authoring-time by the R-B9-bis
 * criterion: the compile reads an out-of-vocabulary value as its default (compileContainmentLayout,
 * compileContainmentMembership), this rule refuses it. Read as unknown for the reason given at `routing` below.
 * Whether a channel's terminal feature is containment is a metamodel fact this module cannot see: the panel checks it.
 */
function containmentKeysError(ir: AnyViewIR): string | null {
    if (ir.kind !== 'graphVertex') return null;
    const c: unknown = (ir as { containment?: unknown }).containment;
    if (!isPlainObject(c)) return null;

    const children = c.children;
    if (children !== undefined) {
        if (typeof children !== 'string' || children === '') {
            return `[ir] containment.children must be a non-empty PathExpr, or absent for the containment children, read ${readOf(children)}`;
        }
        if (children === CONTAINER_ENDPOINT) {
            return `[ir] containment.children cannot be '${CONTAINER_ENDPOINT}': the token is an edge endpoint only (R-B13)`;
        }
        let steps: ReturnType<typeof parsePathExpr>['steps'];
        try { steps = parsePathExpr(children).steps; } catch (e) { return e instanceof Error ? e.message : String(e); }
        const wholeHop = steps.slice(0, -1).findIndex(s => s.take === 'values');
        if (wholeHop !== -1) {
            return `[ir] containment.children cannot navigate through a whole list: hop ${wholeHop + 1} ($${steps[wholeHop].feature}) reads .values; choose values[N] (for example values[0]). Read ${JSON.stringify(children)}`;
        }
    }

    const layout = c.layout;
    if (layout !== undefined) {
        if (!isPlainObject(layout)) return `[ir] containment.layout must be an object { mode, axis?, header?, padding? }, or absent for free, read ${readOf(layout)}`;
        if (!has(LAYOUT_MODES, layout.mode)) return `[ir] containment.layout.mode must be one of ${Object.keys(LAYOUT_MODES).join(' | ')}, read ${readOf(layout.mode)}`;
        if (layout.axis !== undefined) {
            if (layout.mode !== 'partitions') return `[ir] containment.layout.axis applies to partitions only, read on ${readOf(layout.mode)}`;
            if (!has(PARTITION_AXES, layout.axis)) return `[ir] containment.layout.axis must be one of ${Object.keys(PARTITION_AXES).join(' | ')}, or absent for vertical, read ${readOf(layout.axis)}`;
        }
        const header = layout.header;
        if (header !== undefined) {
            if (!isPlainObject(header) || !has(HEADER_SIDES, header.side)
                || !(typeof header.size === 'number' && Number.isFinite(header.size) && header.size > 0)) {
                return `[ir] containment.layout.header must be { side: ${Object.keys(HEADER_SIDES).join(' | ')}, size: a finite number > 0 (px) }, or absent for no band, read ${readOf(header)}`;
            }
        }
        const padding = layout.padding;
        if (padding !== undefined && !(typeof padding === 'number' && Number.isFinite(padding) && padding >= 0)) {
            return `[ir] containment.layout.padding must be a finite number >= 0 (px), or absent for 0, read ${readOf(padding)}`;
        }
        // S2b (spec addendum §11): `frame` frames a free container, `separator` draws the line between partitions.
        if (layout.frame !== undefined) {
            if (layout.mode !== 'free') return `[ir] containment.layout.frame applies to free only (partitions are their own frame), read on ${readOf(layout.mode)}`;
            if (!has(CONTAINER_FRAMES, layout.frame)) return `[ir] containment.layout.frame must be one of ${Object.keys(CONTAINER_FRAMES).join(' | ')}, or absent for hull, read ${readOf(layout.frame)}`;
        }
        if (layout.separator !== undefined) {
            if (layout.mode !== 'partitions') return `[ir] containment.layout.separator applies to partitions only, read on ${readOf(layout.mode)}`;
            if (!has(PARTITION_SEPARATORS, layout.separator)) return `[ir] containment.layout.separator must be one of ${Object.keys(PARTITION_SEPARATORS).join(' | ')}, or absent for solid, read ${readOf(layout.separator)}`;
        }
        // R-GV-19: `content: 'above'` starts the partitions under the container's own content, on a vertical stack.
        if (layout.content !== undefined) {
            if (layout.mode !== 'partitions') return `[ir] containment.layout.content applies to partitions only, read on ${readOf(layout.mode)}`;
            if (!has(CONTAINMENT_CONTENTS, layout.content)) return `[ir] containment.layout.content must be one of ${Object.keys(CONTAINMENT_CONTENTS).join(' | ')}, or absent for the partitions over the content, read ${readOf(layout.content)}`;
            if (layout.axis === 'horizontal') return `[ir] containment.layout.content 'above' needs a vertical stack (the content sits over the partitions), read axis ${readOf(layout.axis)}`;
        }
    }

    const membership = c.membership;
    if (membership !== undefined) {
        if (!isPlainObject(membership)) return `[ir] containment.membership must be an object { mode, create? }, or absent for none, read ${readOf(membership)}`;
        if (!has(MEMBERSHIP_MODES, membership.mode)) return `[ir] containment.membership.mode must be one of ${Object.keys(MEMBERSHIP_MODES).join(' | ')}, read ${readOf(membership.mode)}`;
        if (membership.mode === 'reference' && children === undefined) {
            return `[ir] containment.membership.mode 'reference' edits the channel's list: declare containment.children`;
        }
        const create = membership.create;
        if (create !== undefined) {
            if (membership.mode !== 'reference') return `[ir] containment.membership.create applies to the reference mode only, read on ${readOf(membership.mode)}`;
            if (!isPlainObject(create) || typeof create.ownerKind !== 'string' || create.ownerKind === ''
                || typeof create.feature !== 'string' || !FEATURE_NAME.test(create.feature)) {
                return `[ir] containment.membership.create must be { ownerKind: a metaclass name, feature: a feature name }, read ${readOf(create)}`;
            }
        }
    }

    if (c.edges !== undefined && !has(CHANNEL_EDGES, c.edges)) {
        return `[ir] containment.edges must be one of ${Object.keys(CHANNEL_EDGES).join(' | ')}, or absent for show, read ${readOf(c.edges)}`;
    }

    const resizable: unknown = (ir as { resizable?: unknown }).resizable;
    if (resizable !== undefined && typeof resizable !== 'boolean') {
        return `[ir] resizable must be a boolean, or absent for the form's default, read ${readOf(resizable)}`;
    }
    return null;
}

/**
 * Warnings: legal views the author should look at, never a refusal (the commit goes through).
 * D-c (R-GV-3): a graphVertex whose `children`-source compartment and default channel read the same composition
 * children; the row wins at render, so the containment channel draws none of the objects the rows draw.
 */
function warningsOf(ir: AnyViewIR): string[] {
    const out: string[] = [];
    if (ir.kind !== 'graphVertex') return out;
    const gv = ir as { fieldCompartments?: unknown; containment?: { children?: unknown } };
    const rows = Array.isArray(gv.fieldCompartments)
        && gv.fieldCompartments.some(fc => isPlainObject(fc) && isPlainObject(fc.source) && fc.source.from === 'children');
    if (rows && gv.containment?.children === undefined) {
        out.push('[ir] a children compartment and the containment channel both read the composition children: the rows win, '
            + 'and the objects they draw leave the container (R-GV-3). Declare containment.children to give the container another channel.');
    }
    return out;
}

export function validateIR(viewId: string, ir: AnyViewIR): { ok: true; warnings?: string[] } | { ok: false; error: string } {
    // Predicate operator vocabulary (R-MK-11): the second authoring-time rule after
    // the endpoint one, by the same R-B9-bis criterion, and the only one that is not
    // edge-specific. Without it an operator outside the union falls into
    // compilePredicate's `default` branch, which compiles `left`/`right` that are not
    // there and throws a bare TypeError ("Cannot read properties of undefined
    // (reading 'split')"): at render the WHOLE view leaves the index with a console
    // warning, and in authoring the panel stops committing anything at all, because
    // the commit is gated on this function. Run BEFORE the compile-as-validator, so
    // for this class of error the author reads the operator name instead.
    const unknownOp = findUnknownPredicateOp(ir, new Set<object>());
    if (unknownOp !== null) {
        return {
            ok: false,
            error: `[ir] unknown predicate operator "${unknownOp}" in view ${viewId} — must be one of ${Object.keys(VALID_PREDICATE_OPS).join(' | ')}`,
        };
    }

    // Padding vocabulary (2026-08-25): authoring-time by the R-B9-bis criterion, like
    // routing below. The render stays permissive towards what is already persisted
    // (compileView falls back to 'normal' for anything it does not know, so a bad value
    // draws the default instead of dropping the view), and the authoring surface applies
    // the vocabulary. Read as unknown for the same reason as routing.
    if (ir.kind === 'vertex' || ir.kind === 'graphVertex') {
        const padding: unknown = (ir as NodeViewIR).shape?.padding;
        if (padding !== undefined && !(VALID_PADDING_VALUES as readonly unknown[]).includes(padding)) {
            return {
                ok: false,
                error: `[ir] shape.padding must be one of ${VALID_PADDING_VALUES.join(' | ')}, or absent for the normal default, read ${JSON.stringify(padding)}`,
            };
        }

        // Entry mark (R-VP-22): same criterion as padding. The render reads a value outside the
        // vocabulary as absent (compileView), the authoring surface refuses it here.
        const entry: unknown = (ir as NodeViewIR).shape?.entry;
        if (entry !== undefined && !(VALID_ENTRY_VALUES as readonly unknown[]).includes(entry)) {
            return {
                ok: false,
                error: `[ir] shape.entry must be one of ${VALID_ENTRY_VALUES.join(' | ')}, or absent for no entry mark, read ${JSON.stringify(entry)}`,
            };
        }

        // Q7 (P-2026-10-03-1304): `visible` is a boolean or a Conditional; the render reads anything else as absent.
        const visible: unknown = (ir as { visible?: unknown }).visible;
        if (visible !== undefined && typeof visible !== 'boolean' && !isConditionalValue(visible)) {
            return { ok: false, error: `[ir] visible must be a boolean or a Conditional, or absent for drawn, read ${JSON.stringify(visible)}` };
        }

        // Corner radius (slice 3, D5): numeric guard, same criterion as padding. The render
        // reads an invalid value as absent (authoredCornerRadius), the authoring surface
        // rejects it here through the same function, so the two cannot disagree on what
        // "usable" means. A number is printed with String: JSON.stringify(NaN) is "null".
        // The guard is for the LITERAL form only (R-IRN-35): a Conditional radius is
        // validated as the border axes are, by the predicate walk above and the compile
        // below, and its branch values are not checked (the render reads a bad one as absent).
        const cornerRadius: unknown = (ir as NodeViewIR).shape?.cornerRadius;
        if (cornerRadius !== undefined && !isConditionalValue(cornerRadius) && authoredCornerRadius(cornerRadius) === undefined) {
            const read = typeof cornerRadius === 'number' ? String(cornerRadius) : JSON.stringify(cornerRadius);
            return {
                ok: false,
                error: `[ir] shape.cornerRadius must be a finite number >= 0 (px), or absent for the form's base radius, read ${read}`,
            };
        }

        // Default size (P-2026-09-29-1230): same criterion as the radius, through the same
        // function the render reads with (usableSizeAxis), so the two agree on "usable".
        // No clamp here: the floor depends on the form, which can change per instance, so
        // it is applied at render (defaultBoxFor). An absent axis is legal (stays derived).
        const defaultSize: unknown = (ir as VertexViewIR).defaultSize;
        if (defaultSize !== undefined) {
            if (!defaultSize || typeof defaultSize !== 'object' || Array.isArray(defaultSize)) {
                return {
                    ok: false,
                    error: `[ir] defaultSize must be an object { width?, height? }, or absent for the size derived from content, read ${JSON.stringify(defaultSize)}`,
                };
            }
            for (const axis of ['width', 'height'] as const) {
                const v: unknown = (defaultSize as Record<string, unknown>)[axis];
                if (v !== undefined && usableSizeAxis(v) === undefined) {
                    const read = typeof v === 'number' ? String(v) : JSON.stringify(v);
                    return {
                        ok: false,
                        error: `[ir] defaultSize.${axis} must be a finite number > 0 (px), or absent for the size derived from content, read ${read}`,
                    };
                }
            }
        }

        // Bar thickness (Q3, P-2026-10-03-1304): a finite number > 0 (px), by the same function as
        // the default size, or absent for a bar drawn as its box.
        const barThickness: unknown = (ir as NodeViewIR).shape?.barThickness;
        if (barThickness !== undefined && usableSizeAxis(barThickness) === undefined) {
            const read = typeof barThickness === 'number' ? String(barThickness) : JSON.stringify(barThickness);
            return {
                ok: false,
                error: `[ir] shape.barThickness must be a finite number > 0 (px), or absent for a bar drawn as its box, read ${read}`,
            };
        }

        // Label position and anchor (P-2026-09-29-1245): authoring-time by the R-B9-bis
        // criterion, like padding. The render stays permissive (an unknown anchor draws 's',
        // resolveLabelAnchor; an unknown position gets no rule and stays in the flow), the
        // authoring surface applies the vocabulary. Read as unknown for the same reason as
        // routing. A present anchor is checked on every position: the label editor never
        // writes one on an inside position, so one there came from somewhere else.
        const labels: unknown = (ir as NodeViewIR).shape?.labels;
        if (Array.isArray(labels)) {
            for (let i = 0; i < labels.length; i++) {
                const position: unknown = labels[i]?.position;
                if (typeof position !== 'string' || !Object.prototype.hasOwnProperty.call(VALID_LABEL_POSITIONS, position)) {
                    return {
                        ok: false,
                        error: `[ir] shape.labels[${i}].position must be one of ${Object.keys(VALID_LABEL_POSITIONS).join(' | ')}, read ${JSON.stringify(position)}`,
                    };
                }
                const anchor: unknown = labels[i]?.anchor;
                if (anchor !== undefined && (typeof anchor !== 'string' || !Object.prototype.hasOwnProperty.call(LABEL_ANCHORS, anchor))) {
                    return {
                        ok: false,
                        error: `[ir] shape.labels[${i}].anchor must be one of ${Object.keys(LABEL_ANCHORS).join(' | ')}, or absent for 's' (below), read ${JSON.stringify(anchor)}`,
                    };
                }
                // Header label (R-GV-5): only where a band exists, and its orientation only on it.
                if (position === 'header') {
                    const band: unknown = ir.kind === 'graphVertex'
                        ? (ir as { containment?: { layout?: { header?: unknown } } }).containment?.layout?.header : undefined;
                    if (!isPlainObject(band)) {
                        return { ok: false, error: `[ir] shape.labels[${i}].position 'header' needs a graphVertex with containment.layout.header` };
                    }
                }
                const orientation: unknown = labels[i]?.orientation;
                if (orientation !== undefined) {
                    if (position !== 'header') return { ok: false, error: `[ir] shape.labels[${i}].orientation applies to a header label only, read on ${JSON.stringify(position)}` };
                    if (!has(LABEL_ORIENTATIONS, orientation)) {
                        return { ok: false, error: `[ir] shape.labels[${i}].orientation must be one of ${Object.keys(LABEL_ORIENTATIONS).join(' | ')}, or absent for horizontal, read ${JSON.stringify(orientation)}` };
                    }
                }
            }
        }
    }

    // The R-GV keys of a graphVertex's containment (spec addendum 2026-10-10 §2).
    const containmentError = containmentKeysError(ir);
    if (containmentError !== null) return { ok: false, error: containmentError };

    // Read as unknown on purpose: the values this rule exists to catch (the empty
    // string of a Select placeholder, an AI provider's guess, a direct store edit)
    // are outside the declared union, so the compiler's view of the field is not
    // the runtime's. Checked before the compile, which passes routing through.
    if (ir.kind === 'edge') {
        const routing: unknown = (ir as EdgeViewIR).edge?.routing;
        if (routing !== undefined && !(VALID_ROUTING_VALUES as readonly unknown[]).includes(routing)) {
            return {
                ok: false,
                error: `[ir] edge.routing must be one of ${VALID_ROUTING_VALUES.join(' | ')}, or absent for the Manhattan default — read ${JSON.stringify(routing)}`,
            };
        }

        // Curve vocabulary (R-VP-22): same criterion as routing, read as unknown for the same reason.
        const curve: unknown = (ir as EdgeViewIR).edge?.curve;
        if (curve !== undefined && !(VALID_CURVE_VALUES as readonly unknown[]).includes(curve)) {
            return {
                ok: false,
                error: `[ir] edge.curve must be ${VALID_CURVE_VALUES.join(' | ')}, or absent for the routing path, read ${JSON.stringify(curve)}`,
            };
        }

        // Label placement vocabulary (P-2026-11-11-2140): same criterion as routing, read as unknown for the same reason.
        const placement: unknown = (ir as EdgeViewIR).edge?.labels?.placement;
        if (placement !== undefined && !(VALID_LABEL_PLACEMENTS as readonly unknown[]).includes(placement)) {
            return {
                ok: false,
                error: `[ir] edge.labels.placement must be one of ${VALID_LABEL_PLACEMENTS.join(' | ')}, or absent for auto, read ${JSON.stringify(placement)}`,
            };
        }

        // persistWaypoints (P-2026-11-11-2140): a boolean, as `resizable`; the compile reads it with `?? true`, so a
        // present non-boolean would gate the layout persistence on its truthiness.
        const persistWaypoints: unknown = (ir as EdgeViewIR).edge?.persistWaypoints;
        if (persistWaypoints !== undefined && typeof persistWaypoints !== 'boolean') {
            return {
                ok: false,
                error: `[ir] edge.persistWaypoints must be a boolean, or absent for true, read ${JSON.stringify(persistWaypoints)}`,
            };
        }

        // Termination vocabulary (R-VP-24): same criterion as routing, each end read as unknown for the same reason.
        const terminations: unknown = (ir as EdgeViewIR).edge?.terminations;
        if (terminations && typeof terminations === 'object') {
            for (const end of ['sourceEnd', 'targetEnd'] as const) {
                const t: unknown = (terminations as Record<string, unknown>)[end];
                const bad = terminationEndError(t);
                if (bad) {
                    return {
                        ok: false,
                        error: `[ir] edge.terminations.${end} must be one of ${Object.keys(VALID_TERMINATIONS).join(' | ')}, a Conditional of them ({when, then, else?} | {rules: [{when, then}], default?}), or absent for the default end, read ${JSON.stringify(bad.read)}`,
                    };
                }
            }
        }

        // Endpoint vocabulary (R-B13/R-B15): the FIRST endpoint rule of validateIR,
        // and authoring-time by the R-B9-bis criterion — the render stays permissive
        // towards what is already persisted, the authoring surface applies the
        // vocabulary. Two halves:
        //  - the reserved `container` token is a legal endpoint value. It never
        //    reaches the PathExpr parser (compileEdgeView recognises it first), so
        //    this branch states the rule rather than enabling it;
        //  - an endpoint that reads a WHOLE array is rejected. That rule already
        //    existed as `isUsableEndpointExpr`, but only the panel consumed it, so an
        //    ir carrying `source: '$ref.values'` passed validateIR: it compiles,
        //    resolves to nothing, and leaves the object drawn as a node with no
        //    diagnostic. The predicate is IMPORTED, never mirrored — a copy of these
        //    branches is exactly what let panel and tests drift apart once already
        //    (see the module doc of edgeEndpoints.ts).
        // Read as unknown for the same reason as `routing` above. A falsy endpoint is
        // deliberately NOT rejected: everywhere else in the pipeline it means "no
        // endpoint" (compileExpr, natureOf, endpointDraftState all test truthiness),
        // and failing on it would gate every later edit of a view whose endpoint the
        // panel does not even show — the same trap the routing rule avoids by leaving
        // the ABSENT key out of its vocabulary.
        const edge = (ir as EdgeViewIR).edge;
        for (const end of ['source', 'target'] as const) {
            const expr: unknown = edge?.[end];
            if (!expr || expr === CONTAINER_ENDPOINT) continue;
            if (typeof expr !== 'string' || !isUsableEndpointExpr(expr)) {
                return {
                    ok: false,
                    error: `[ir] edge.${end} must be a single-valued PathExpr or the reserved '${CONTAINER_ENDPOINT}' endpoint — an endpoint cannot read the whole array (.values): choose values[N] (for example values[0]) or a single-valued reference. Read ${JSON.stringify(expr)}`,
                };
            }
        }
    }

    // The C2 keys (R-VP-20): after the rules above, before the compile, which reads them permissively.
    const c2 = c2KeysError(ir);
    if (c2 !== null) return { ok: false, error: c2 };

    try {
        if (ir.kind === 'edge') compileEdgeView(viewId, ir as EdgeViewIR);
        else if (ir.kind === 'row') compileRowView(viewId, ir as RowViewIR);
        else compileView(viewId, ir);
        // Warnings ride on success only, and only when there is one, so a clean view still reads `{ ok: true }`.
        const warnings = warningsOf(ir);
        return warnings.length > 0 ? { ok: true, warnings } : { ok: true };
    } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
}
