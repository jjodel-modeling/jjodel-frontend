/**
 * EBNF import, lane c2 (P-2026-12-04-0925; spec docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md §6,
 * R-TXT-60..68): the inverse of the EBNF view, from the text `concreteGrammarEbnf` prints to a metamodel and its syntax
 * record. The metamodel is read off the text with no style (rule table, assignments, P1..P3 comments); the record is
 * recognized per catalog style and checked by running the forward direction on it (A1), the smallest record whose text
 * equals the input kept (R-TXT-66). docs/discovery/discovery_2026-12-04_ebnf_inverse.md holds the design.
 *
 * Pure: no store, no UI. Errors are values (`issues`), located; the import never throws.
 */

import { resolveAnnotations, STYLE_TOKEN_KEYS, withStyleOptions } from './annotations';
import type { ClassAnnotation, ElementIds, FeatureAnnotation, OperatorAnnotation, SyntaxAnnotations } from './annotations';
import { deriveBaseGrammar } from './baseGrammar';
import { concreteGrammarEbnf, deriveConcreteGrammar, INDENT_MARK } from './concreteGrammar';
import type { EbnfPrintOptions } from './concreteGrammar';
import { ebnfTokens, isEbnfRule, parseEbnf } from './ebnfParse';
import { defaultFeatureName } from './pluralTable';
import type { EbnfAttachment, EbnfComment, EbnfIssueCode, EbnfNode, EbnfQuoted, EbnfRule, EbnfSpan } from './ebnfParse';
import type { FeatureBounds, TextAttribute, TextClass, TextEnumeration, TextMetamodel, TextReference } from './metamodel';
import { classAncestors, classFeatures, isNameFeature } from './metamodel';
import { CLIKE_STYLE, STYLE_CATALOG, styleOf } from './style';
import type { StyleBase } from './style';

/**
 * A located issue of the import: the parser's refusals, the shapes outside the image of the forward direction (A3), an A1
 * miss; R-TXT-116, a rule with the suffix `_` that is not a choice rule (`choice-suffix`), an alternation of rules without
 * it (`choice-unsuffixed`); R-TXT-117, an alias without it (`choice-unsuffixed`), an expression rule without it
 * (`expr-unsuffixed`); R-TXT-122, a non-terminal standing bare in an object rule (`unbound-rule`), an assignment whose
 * value is a group (`group-binding`). Every code but `shape` and `roundtrip` is an error and blocks the import and the Apply.
 */
export interface InverseIssue {
    readonly code: EbnfIssueCode | 'shape' | 'roundtrip' | 'choice-suffix' | 'choice-unsuffixed' | 'expr-unsuffixed' | 'unbound-rule' | 'group-binding';
    readonly line: number;
    readonly column: number;
    readonly offset: number;
    readonly message: string;
}

/**
 * Where an element of the metamodel stands in the text (P-2026-12-11-0030, R-TXT-109): the name token that defines it,
 * or the one it is derived from. `name` as the record keys it (`C`, `C.f`, `E`), a literal `E.l`. `via` says how the
 * token defines it: `rule` its rule head, `choice` the head of the choice or expression rule it is the abstract class
 * of (`Stmt_`), `binary` and `unary` the head of the precedence cascade it is derived from (`Expr_`, R-TXT-83),
 * `operator` the class word of its operator comment, `line` the class word of its abstract line (R-TXT-68), `assign`
 * the feature name of its first assignment, `literal` the quoted literal. A feature an abstract class pulls up from its
 * members stands at the first member rule that assigns it. The cascade's operator features stand nowhere. `default`
 * (R-TXT-126, P-2026-12-15-1355): a feature named by default (R-TXT-123) and assigned nowhere stands at its first bare
 * non-terminal, so renaming the rule is evidence for the feature too (ebnfAnchors.ts).
 */
export interface ElementOccurrence {
    readonly element: 'class' | 'enumeration' | 'feature' | 'literal';
    readonly name: string;
    readonly span: EbnfSpan;
    readonly via: 'rule' | 'choice' | 'binary' | 'unary' | 'operator' | 'line' | 'assign' | 'literal' | 'default';
}

export interface EbnfInverse {
    readonly metamodel: TextMetamodel;
    /** Keyed by element names (`C`, `Owner.f`, `E`); `namedIds` resolves it. */
    readonly record: SyntaxAnnotations;
    readonly issues: readonly InverseIssue[];
    /** The source map of the metamodel's elements, in text order; always set by `inverseEbnf` (R-TXT-109). */
    readonly occurrences?: readonly ElementOccurrence[];
    /**
     * R-TXT-127 (P-2026-12-15-1355): the bindings the reading supplies to bare non-terminals (R-TXT-123), each at the
     * offset of its non-terminal, `label` the binding written out (`decls+=`, `init=`): the EBNF editor's inlay hints.
     */
    readonly defaults?: readonly { readonly at: number; readonly label: string }[];
}

/** `record: false` stops before the record search, the costly part: the metamodel, issues, source map and defaults only. */
export interface InverseOptions {
    readonly record?: boolean;
}

/** The element ids of a metamodel keyed by name, a feature's lower bound its declared one (0 when it declares none). */
export function namedIds(mm: TextMetamodel): ElementIds {
    const classes: Record<string, string> = {};
    const features: Record<string, { owner: string; name: string; lower: number }> = {};
    for (const c of mm.classes) {
        classes[c.name] = c.name;
        for (const f of [...(c.attributes ?? []), ...(c.references ?? [])]) features[`${c.name}.${f.name}`] = { owner: c.name, name: f.name, lower: f.lower ?? 0 };
    }
    return { classes, features, enums: Object.fromEntries(mm.enumerations.map(e => [e.name, e.name])) };
}

/** The EBNF text of a metamodel and a record keyed by names, by the path `syntaxRecord.ts` `textualNotation` takes. */
export function forwardEbnf(mm: TextMetamodel, record: SyntaxAnnotations | null, options?: EbnfPrintOptions): string {
    const base = deriveBaseGrammar(mm);
    if (!record) return concreteGrammarEbnf(deriveConcreteGrammar(base, CLIKE_STYLE), options);
    const resolved = resolveAnnotations(record, namedIds(mm), mm);
    return concreteGrammarEbnf(deriveConcreteGrammar(base, withStyleOptions(styleOf(resolved.style.base), resolved), resolved), options);
}

/** Runs of white space as one space, none at the ends. */
export const spaces = (s: string): string => s.replace(/\s+/g, ' ').trim();

// ---- The rule table --------------------------------------------------------------------------------------------------

/** `some`: one or more, `f+=X {f+=X}` where the form implies one value (R-TXT-118 slice 2). */
type Ctx = 'one' | 'opt' | 'many' | 'some';

const IMPLIED: Readonly<Record<Ctx, FeatureBounds>> = { one: { lower: 1, upper: 1 }, opt: { lower: 0, upper: 1 }, many: { lower: 0, upper: -1 }, some: { lower: 1, upper: -1 } };

type RuleKind = 'object' | 'choice' | 'expr' | 'enum' | 'derivedObject' | 'derivedEnum' | 'cascade';

/** R-TXT-83: a precedence cascade under the choice rule `top`, collapsed onto the class `cls` (P-2026-12-06-1940). */
interface Cascade {
    readonly top: string;
    readonly cls: string;
    readonly binary?: string;
    readonly unary?: string;
    readonly levels: readonly { readonly rule: string; readonly ops: readonly string[]; readonly prefix?: boolean }[];
    readonly primary: string;
    /** The rules of the primary's alternatives but `"(" top ")"`. */
    readonly members: readonly string[];
}

interface Occurrence {
    readonly feat: string;
    readonly op: '=' | '+=';
    readonly item: EbnfNode;
    readonly ctx: Ctx;
    readonly comment?: Extract<EbnfAttachment, { k: 'feature' }>;
    /** The printed item of the rule it stands in. */
    readonly index?: number;
    /** The offset of the assignment (R-TXT-122 locates its errors there). */
    readonly at?: number;
    /** R-TXT-123: the rule of a bare non-terminal whose feature takes its default name. */
    readonly dflt?: string;
    /** R-TXT-123: the bindings the default writes out for the record search, kept when the name does not collide. */
    readonly edits?: readonly TextEdit[];
}

/** A feature as the text shows it on a concrete class: R-TXT-1 order, the name apart. */
interface SeenFeature {
    readonly name: string;
    readonly kind: 'attribute' | 'reference' | 'containment';
    readonly type: string;
    readonly many: boolean;
    readonly lower?: number;
    readonly upper?: number;
}

interface Operator {
    readonly cls: string;
    readonly fixity: 'nary' | 'binary' | 'prefix';
    readonly assoc?: 'left' | 'right';
    readonly precedence: number;
    readonly symbol: string;
    readonly operands: readonly string[];
    call?: string;
}

const children = (n: EbnfNode): readonly EbnfNode[] => {
    switch (n.t) {
        case 'seq': return n.items;
        case 'alt': return n.alts;
        case 'opt': case 'star': case 'group': case 'assign': return [n.item];
        case 'list': return [n.item];
        default: return [];
    }
};

const commentsOf = (n: EbnfNode): readonly EbnfComment[] => n.comments ?? [];

/**
 * R-TXT-123 (P-2026-12-15-1235): the feature of a bare non-terminal of an object rule before its default name is known.
 * The walk of a rule body stands each bare `X` in as `DEFAULT_FEAT+=X`, so `X {X}` pairs as `f+=X {f+=X}` does.
 */
const DEFAULT_FEAT = '\u0000default';

/** `again` names the feature of `a`: the same name, or a bare non-terminal that takes it (`decls+=Decl {Decl}`). */
const sameFeat = (a: Extract<EbnfNode, { t: 'assign' }>, again: Extract<EbnfNode, { t: 'assign' }>): boolean =>
    again.feat === a.feat || again.feat === DEFAULT_FEAT;

/** The item `x+=T` of a list printed with no parentheses, `"o" [x+=T {"s" x+=T}] "c"`; else undefined. */
const bareListItem = (n: Extract<EbnfNode, { t: 'seq' }>): EbnfNode | undefined => {
    if (n.items.length !== 3) return undefined;
    const [open, body, close] = n.items;
    if (open.t !== 'quoted' || close.t !== 'quoted' || body.t !== 'opt' || body.item.t !== 'seq' || body.item.items.length !== 2) return undefined;
    const [item, rep] = body.item.items;
    if (item.t !== 'assign' || item.op !== '+=' || rep.t !== 'star' || rep.item.t !== 'seq' || rep.item.items.length !== 2) return undefined;
    const [sep, again] = rep.item.items;
    return sep.t === 'quoted' && again.t === 'assign' && sameFeat(item, again) ? item : undefined;
};

/**
 * R-TXT-118 slice 2 (P-2026-12-13-0458): the repeat of `a` when `a` and `b`, adjacent in one sequence, are one or more:
 * `f+=X {f+=X}`, or with a separator `f+=X {"s" f+=X}`, the same feature and the same value; else undefined.
 */
const repeatOf = (a: EbnfNode, b: EbnfNode | undefined): Extract<EbnfNode, { t: 'assign' }> | undefined => {
    if (a.t !== 'assign' || a.op !== '+=' || b?.t !== 'star') return undefined;
    const r = b.item;
    const again = r.t === 'assign' ? r : r.t === 'seq' && r.items.length === 2 && r.items[0].t === 'quoted' && r.items[1].t === 'assign' ? r.items[1] : undefined;
    if (!again || again.op !== '+=' || !sameFeat(a, again)) return undefined;
    const [x, y] = [a.item, again.item];
    const same = x.t === 'tok' ? y.t === 'tok' && y.terminal === x.terminal : x.t === 'rule' ? y.t === 'rule' && y.name === x.name : x.t === 'xref' && y.t === 'xref';
    return same ? again : undefined;
};

const sameValue = (x: EbnfNode, y: EbnfNode): boolean =>
    (x.t === 'tok' ? y.t === 'tok' && y.terminal === x.terminal : x.t === 'rule' ? y.t === 'rule' && y.name === x.name : x.t === 'xref' && y.t === 'xref');

/**
 * R-TXT-118 slice 3 (P-2026-12-13-0608): one or more as `S {S}`, for a run S of two or more items from `i`, one
 * assignment `f+=X` and literals, followed by a repetition of the same run: `ops+=Term_ ";" {ops+=Term_ ";"}`,
 * `"each" ps+=P {"each" ps+=P}`. The assignment of S, the repetition and the index after it; else undefined.
 */
const runRepeat = (items: readonly EbnfNode[], i: number): { a: Extract<EbnfNode, { t: 'assign' }>; star: EbnfNode; next: number } | undefined => {
    const alike = (x: EbnfNode, y: EbnfNode): boolean => (x.t === 'quoted' ? y.t === 'quoted' && y.text === x.text
        : x.t === 'assign' && y.t === 'assign' && y.op === x.op && sameFeat(x, y) && sameValue(x.item, y.item));
    for (let L = 2; i + L < items.length; L++) {
        const run = items.slice(i, i + L);
        if (!run.every(x => x.t === 'quoted' || x.t === 'assign')) return undefined;
        const b = items[i + L];
        if (b.t !== 'star') continue;
        const again = b.item.t === 'seq' ? b.item.items : [b.item];
        const assigns = run.filter((x): x is Extract<EbnfNode, { t: 'assign' }> => x.t === 'assign');
        if (again.length === L && assigns.length === 1 && assigns[0].op === '+=' && run.every((x, m) => alike(x, again[m]))) return { a: assigns[0], star: b, next: i + L + 1 };
    }
    return undefined;
};

/** Every node, depth first. */
function nodes(n: EbnfNode, out: EbnfNode[] = []): EbnfNode[] {
    out.push(n);
    for (const c of children(n)) nodes(c, out);
    return out;
}

const PRIMITIVE: Readonly<Record<string, string>> = { INT: 'EInt', FLOAT: 'EFloat', BOOL: 'EBoolean', STRING: 'EString', NAME: 'EString' };

/** The flat items of a rule body: a top-level sequence's items, a single node otherwise. */
const topItems = (n: EbnfNode): readonly EbnfNode[] => (n.t === 'seq' ? n.items : [n]);

const isQuoted = (n: EbnfNode): n is EbnfQuoted => n.t === 'quoted';

/**
 * R-TXT-118 (P-2026-12-13-0150): the old form of a required part, `[":" type=Type_ (* 1 *)]`, rewritten to the form the
 * printer writes now, `":" type=Type_`, in place: every removed character becomes a space (a reference keeps its type,
 * `(* Decl 1 *)` to `(* Decl *)` and two spaces), so the text keeps its length and every offset reported on it. A part
 * is rewritten only where its form implies one value (not under a repetition, an alternative or another part), with no
 * comment of its own (`else name`), when its direct assignments, through sequences and groups, are one or more and each
 * carries its own comment declaring the bounds 1. Anything else is left as written.
 *
 * R-TXT-118 slice 3 (P-2026-12-13-0608): the old form of a part holding one repetition or list of lower bound 1 or
 * more, `["ps" "{" {ps+=P (* 1..* *)} "}"]`, `["vs" ("[" [vs+=INT {"," vs+=INT}] "]") (* 1..* *)]`, loses its brackets
 * the same way (not a groupBy subset, `["low" {items+=Item_low}]`, whose brackets the printer keeps). A bound exactly
 * 1..* is blanked too, a reference keeping its type, and so are a list's inner brackets: the list comes out in the new
 * form, `"vs" ("[" vs+=INT {"," vs+=INT} "]")`. A repetition comes out as `{ps+=P}`, not as `ps+=P {ps+=P}`, which the
 * blanks cannot write; `ruled` reads the two alike. Other bounds keep their comment, as the printer does.
 */
export function legacyRequiredParts(text: string): string {
    if (!text.includes('[') && !text.includes('{')) return text;
    const chars = text.split('');
    const put = (start: number, end: number, by = ''): void => {
        for (let i = start; i < end; i++) chars[i] = i - start < by.length ? by[i - start] : ' ';
    };
    const own = (a: Extract<EbnfNode, { t: 'assign' }>): EbnfComment | undefined =>
        [...commentsOf(a), ...commentsOf(a.item)].find(c => c.attachment.k === 'feature');
    const direct = (n: EbnfNode): Extract<EbnfNode, { t: 'assign' }>[] =>
        (n.t === 'seq' ? n.items.flatMap(direct) : n.t === 'group' ? direct(n.item) : n.t === 'assign' ? [n] : []);
    const required = (a: Extract<EbnfNode, { t: 'assign' }>): boolean => {
        const c = own(a)?.attachment;
        return c?.k === 'feature' && !!c.bounds && c.bounds.lower >= 1 && c.bounds.upper === 1;
    };
    const blankBound = (c: EbnfComment): void => {
        const type = c.attachment.k === 'feature' ? c.attachment.type : undefined;
        put(c.span.start, c.span.end, type ? `(* ${type} *)` : '');
    };
    // Slice 3: the bounds comments inside a node, and the repetitions and lists a part holds through sequences and groups.
    const boundsIn = (n: EbnfNode): EbnfComment[] => nodes(n).flatMap(commentsOf).filter(c => c.attachment.k === 'feature' && !!c.attachment.bounds);
    const repeated = (c: EbnfComment): boolean => c.attachment.k === 'feature' && !!c.attachment.bounds && c.attachment.bounds.lower >= 1 && c.attachment.bounds.upper !== 1;
    const oneOrMore = (c: EbnfComment): boolean => c.attachment.k === 'feature' && c.attachment.bounds?.lower === 1 && c.attachment.bounds.upper < 0;
    const repeatsIn = (n: EbnfNode): EbnfNode[] =>
        (n.t === 'seq' ? (bareListItem(n) ? [n] : n.items.flatMap(repeatsIn)) : n.t === 'group' ? repeatsIn(n.item) : n.t === 'star' || n.t === 'list' ? [n] : []);
    const groupSubset = (n: Extract<EbnfNode, { t: 'opt' }>): boolean => {
        const [s, ...rest] = topItems(n.item);
        return !!s && isQuoted(s) && rest.flatMap(x => nodes(x)).some(a => a.t === 'assign' && a.op === '+=' && a.item.t === 'rule' && a.item.name.endsWith(`_${s.text}`));
    };
    /** The inner brackets of a list, `"[" [x {"," x}] "]"`, blanked. */
    const blankList = (n: EbnfNode): void => {
        if (n.t === 'seq') { const body = n.items[1]; put(body.span.start, body.span.start + 1); put(body.span.end - 1, body.span.end); return; }
        if (n.t !== 'list') return;
        const open = text.indexOf('[', n.open.span.end);
        const close = text.lastIndexOf(']', n.close.span.start);
        if (open >= 0 && open < n.item.span.start && close >= n.again.span.end) { put(open, open + 1); put(close, close + 1); }
    };
    const walk = (n: EbnfNode, one: boolean): void => {
        switch (n.t) {
            case 'seq': n.items.forEach(c => walk(c, one)); return;
            case 'group': walk(n.item, one); return;
            case 'opt': {
                const assigns = direct(n.item);
                const bare = one && commentsOf(n).length === 0 && text[n.span.start] === '[' && text[n.span.end - 1] === ']';
                const unwrap = bare && assigns.length > 0 && assigns.every(required);
                if (unwrap) {
                    put(n.span.start, n.span.start + 1);
                    put(n.span.end - 1, n.span.end);
                    for (const a of assigns) blankBound(own(a)!);
                }
                const reps = bare && !unwrap && assigns.length === 0 && !groupSubset(n) ? repeatsIn(n.item) : [];
                const bounds = boundsIn(n.item);
                const repeat = reps.length === 1 && bounds.length === 1 && repeated(bounds[0]);
                if (repeat) {
                    put(n.span.start, n.span.start + 1);
                    put(n.span.end - 1, n.span.end);
                    // A star's own bound is blanked by the star, met with `one` below.
                    if (reps[0].t !== 'star' && oneOrMore(bounds[0])) { blankBound(bounds[0]); blankList(reps[0]); }
                }
                walk(n.item, unwrap || repeat);
                return;
            }
            case 'star': {
                // Slice 3: a repetition met where the form implies one value, `{f+=X (* 1..* *)}` or with its literals
                // `{"each" f+=X (* 1..* *)}`, `{f+=X (* 1..* *) ";"}`: its bound 1..* is the new form's `f+=X {f+=X}`.
                const bounds = boundsIn(n);
                const assigns = nodes(n.item).filter(x => x.t === 'assign');
                if (one && bounds.length === 1 && oneOrMore(bounds[0]) && assigns.length === 1) blankBound(bounds[0]);
                walk(n.item, false);
                return;
            }
            case 'list': walk(n.item, false); return;
            case 'alt': n.alts.forEach(a => walk(a, false)); return;
            default: return;
        }
    };
    for (const r of parseEbnf(text).rules) walk(r.body, true);
    return chars.join('');
}

/** An edit of a text: the `del` characters at `at` replaced by `ins`. */
interface TextEdit {
    readonly at: number;
    readonly del: number;
    readonly ins: string;
}

/** The text with non-overlapping edits applied, and `back`, the offset in the text of an offset in the result. */
function edited(text: string, edits: readonly TextEdit[]): { text: string; back: (offset: number) => number } {
    if (!edits.length) return { text, back: o => o };
    const es = [...edits].sort((a, b) => a.at - b.at);
    const marks: { start: number; end: number; at: number; after: number }[] = [];
    let out = '';
    let from = 0;
    for (const e of es) {
        out += text.slice(from, e.at);
        const start = out.length;
        out += e.ins;
        from = e.at + e.del;
        marks.push({ start, end: out.length, at: e.at, after: from - out.length });
    }
    out += text.slice(from);
    const back = (o: number): number => {
        let r = o;
        for (const m of marks) {
            if (o < m.start) break;
            r = o < m.end ? m.at : o + m.after;
        }
        return r;
    };
    return { text: out, back };
}

// ---- The import ------------------------------------------------------------------------------------------------------

export function inverseEbnf(text: string, options?: InverseOptions): EbnfInverse {
    const parsed = parseEbnf(text);
    const lineStarts = [0];
    for (let i = 0; i < text.length; i++) if (text[i] === '\n') lineStarts.push(i + 1);
    const at = (offset: number): { line: number; column: number; offset: number } => {
        let l = 0;
        while (l + 1 < lineStarts.length && lineStarts[l + 1] <= offset) l++;
        return { line: l + 1, column: offset - lineStarts[l] + 1, offset };
    };
    const issues: InverseIssue[] = parsed.issues.map(i => ({ ...i }));
    const shape = (offset: number, message: string): void => { issues.push({ code: 'shape', ...at(offset), message }); };

    const items = parsed.items ?? parsed.rules;
    const rules = parsed.rules;
    const byName = new Map<string, EbnfRule>();
    for (const r of rules) if (!byName.has(r.name)) byName.set(r.name, r);
    const abstractLines = items.flatMap(i => (!isEbnfRule(i) && i.attachment.k === 'abstract' ? [i.attachment] : []));

    // P-2026-12-04-1755: a name in a body that no rule of the text defines, a rule refused by the parser included, and
    // that is no terminal: once per name, where it first stands. An assigned one is the feature's (`seen`, below).
    const tokens = ebnfTokens(text);
    const heads = new Set(tokens.flatMap((t, i) => (tokens[i + 1]?.text === '::=' ? [t.text] : [])));
    const undefinedSeen = new Set<string>();
    for (const r of rules) {
        const assigned = new Set(nodes(r.body).flatMap(n => (n.t === 'assign' ? [n.item] : [])));
        for (const n of nodes(r.body)) {
            if (n.t !== 'rule' || heads.has(n.name) || assigned.has(n) || undefinedSeen.has(n.name)) continue;
            undefinedSeen.add(n.name);
            shape(n.span.start, `${n.name} is defined by no rule of the text and is not a terminal of the dialect (NAME, INT, FLOAT, BOOL, STRING, REF)`);
        }
    }

    // Rule kinds.
    const modelRule = byName.get('Model');
    const ruleNames = (n: EbnfNode | undefined): string[] => (n ? nodes(n).flatMap(x => (x.t === 'rule' ? [x.name] : [])) : []);
    const modelAlts = ruleNames(modelRule?.body);
    const kinds = new Map<string, RuleKind>();
    const allQuoted = (n: EbnfNode): boolean => n.t === 'quoted' || (n.t === 'alt' && n.alts.every(a => a.t === 'quoted'));
    const extendsOf = (r: EbnfRule): readonly string[] | undefined => {
        const e = (r.comments ?? []).find(c => c.attachment.k === 'extends')?.attachment;
        return e?.k === 'extends' ? e.supers : undefined;
    };
    // R-TXT-116 (P-2026-12-11-1845): the suffix `_` names a choice rule and only that; an expression rule is the choice
    // rule of a class with operators, and is told by its alternative `"(" X_ ")"`, which the printer always writes.
    const choiceShaped = (r: EbnfRule): boolean => (r.body.t === 'seq' && r.body.items.length === 0) || r.body.t === 'rule' || (r.body.t === 'alt' && r.body.alts.every(a => a.t === 'rule'));
    const exprShaped = (r: EbnfRule): boolean => r.multiline && r.body.t === 'alt' && r.body.alts.some(a => a.t === 'seq' && a.items.length === 3
        && a.items[0].t === 'quoted' && a.items[0].text === '(' && a.items[1].t === 'rule' && a.items[1].name === r.name && a.items[2].t === 'quoted' && a.items[2].text === ')');
    const unsuffixed = new Set<string>();
    for (const r of rules) {
        if (r.name === 'Model') continue;
        if (r.name.endsWith('_') && !choiceShaped(r) && !exprShaped(r)) {
            issues.push({ code: 'choice-suffix', ...at(r.nameSpan.start), message: `\`${r.name}\` ends in \`_\`, the mark of a choice rule, but its body is not only references to rules: a choice rule is \`${r.name} ::= A | B ;\`, a rule of its own drops the \`_\` (R-TXT-116)` });
        } else if (!r.name.endsWith('_') && r.body.t === 'alt' && r.body.alts.every(a => a.t === 'rule')) {
            const members = r.body.alts.map(a => (a as Extract<EbnfNode, { t: 'rule' }>).name).join(', ');
            issues.push({ code: 'choice-unsuffixed', ...at(r.nameSpan.start), message: `\`${r.name}\` chooses among rules (${members}), so its name ends in \`_\`: rename the rule to \`${r.name}_\` and use \`${r.name}_\` where one of them can appear (R-TXT-116)` });
            unsuffixed.add(r.name);
        } else if (!r.name.endsWith('_') && r.body.t === 'rule') {
            // R-TXT-117 V1 (P-2026-12-12-0035): an alias is a choice of one rule; unsuffixed it read as an empty class.
            issues.push({ code: 'choice-unsuffixed', ...at(r.nameSpan.start), message: `\`${r.name}\` is a choice of one rule (${r.body.name}), so its name ends in \`_\`: rename the rule to \`${r.name}_\` and use \`${r.name}_\` where \`${r.name}\` is referenced (R-TXT-117)` });
        }
        if (r.multiline) kinds.set(r.name, 'expr');
        else if (r.name.endsWith('_') && choiceShaped(r)) kinds.set(r.name, 'choice');
        else kinds.set(r.name, 'object');
    }
    // R-TXT-83 (P-2026-12-06-1940): a choice rule naming one rule, then levels `L ::= N {op N}` or `L ::= {op} N` with
    // literal operators, down to a primary whose alternatives are rules and `"(" top ")"`: one class for the cascade, one
    // binary and one prefix class with the operator in `op`, none for the parentheses. A chain that breaks is not collapsed.
    const cascades = new Map<string, Cascade>();
    {
        const opsOf = (n: EbnfNode): string[] | undefined => {
            if (n.t === 'quoted') return [n.text];
            if (n.t === 'group') return opsOf(n.item);
            if (n.t === 'alt' && n.alts.every(a => a.t === 'quoted')) return n.alts.map(a => (a as EbnfQuoted).text);
            return undefined;
        };
        const level = (r: EbnfRule): { ops: string[]; prefix?: boolean; next: string } | undefined => {
            if (r.multiline || r.body.t !== 'seq' || r.body.items.length !== 2) return undefined;
            const [x, y] = r.body.items;
            if (x.t === 'rule' && y.t === 'star' && y.item.t === 'seq' && y.item.items.length === 2 && y.item.items[1].t === 'rule' && y.item.items[1].name === x.name) {
                const ops = opsOf(y.item.items[0]);
                return ops ? { ops, next: x.name } : undefined;
            }
            if (x.t === 'star' && y.t === 'rule') {
                const ops = opsOf(x.item);
                return ops ? { ops, prefix: true, next: y.name } : undefined;
            }
            return undefined;
        };
        const primaryOf = (r: EbnfRule, top: string): string[] | undefined => {
            const alts = topAlts(r.body);
            const paren = alts.filter(a => a.t === 'seq' && a.items.length === 3 && a.items[0].t === 'quoted' && a.items[0].text === '(' && a.items[1].t === 'rule' && a.items[1].name === top && a.items[2].t === 'quoted' && a.items[2].text === ')');
            const rest = alts.filter(a => !paren.includes(a));
            return paren.length === 1 && rest.length > 0 && rest.every(a => a.t === 'rule') ? rest.map(a => (a as Extract<EbnfNode, { t: 'rule' }>).name) : undefined;
        };
        for (const r of rules) {
            if (kinds.get(r.name) !== 'choice' || r.body.t !== 'rule') continue;
            const levels: { rule: string; ops: string[]; prefix?: boolean }[] = [];
            const visited = new Set([r.name]);
            let cur = r.body.name;
            for (;;) {
                const lr = byName.get(cur);
                const lv = lr && !visited.has(cur) ? level(lr) : undefined;
                if (!lv) break;
                visited.add(cur);
                levels.push({ rule: cur, ops: lv.ops, ...(lv.prefix ? { prefix: true } : {}) });
                cur = lv.next;
            }
            if (!levels.length) continue;
            const pr = byName.get(cur);
            const members = pr && !visited.has(cur) ? primaryOf(pr, r.name) : undefined;
            if (!pr || !members) {
                shape(r.span.start, `the precedence cascade under ${r.name} is not collapsed: ${cur} is neither a level with literal operators nor a primary with "(" ${r.name} ")"`);
                continue;
            }
            const cls = r.name.slice(0, -1);
            const c: Cascade = {
                top: r.name, cls, levels, primary: cur, members,
                ...(levels.some(l => !l.prefix) ? { binary: `Binary${cls}` } : {}), ...(levels.some(l => l.prefix) ? { unary: `Unary${cls}` } : {}),
            };
            cascades.set(r.name, c);
            for (const l of levels) kinds.set(l.rule, 'cascade');
            kinds.set(cur, 'cascade');
        }
    }
    // R-TXT-117 V2 (P-2026-12-12-0035): a rule over several lines reads as an expression rule, whose class is its name
    // less the last character; unsuffixed, that cut a letter of the name (`Expr` gave `Exp`). A cascade's primary, an
    // alternation of rules (U2, reported above) and `Model` (which gets no kind) are not expression rules.
    for (const r of rules) {
        if (r.name.endsWith('_') || kinds.get(r.name) !== 'expr' || unsuffixed.has(r.name)) continue;
        issues.push({ code: 'expr-unsuffixed', ...at(r.nameSpan.start), message: `\`${r.name}\` spans several lines, so it reads as an expression rule, and an expression rule is named with the suffix \`_\`: rename the rule to \`${r.name}_\` and use \`${r.name}_\` where an expression can appear; a rule that is not an expression rule is written on one line (R-TXT-117)` });
    }
    const altsOf = (r: EbnfRule): readonly EbnfNode[] => {
        const c = cascades.get(r.name);
        return c ? c.members.map(name => ({ t: 'rule', name, span: r.span }) as EbnfNode) : topAlts(r.body);
    };
    const choiceMembers = new Set(rules.flatMap(r => (kinds.get(r.name) === 'choice' || kinds.get(r.name) === 'expr' ? altsOf(r).flatMap(a => (a.t === 'rule' ? [a.name] : [])) : [])));
    for (const r of rules) {
        if (kinds.get(r.name) !== 'object') continue;
        if (allQuoted(r.body) && !extendsOf(r) && !modelAlts.includes(r.name) && !choiceMembers.has(r.name)) kinds.set(r.name, 'enum');
    }
    // groupBy: `["s" ... {f+=T_s} ...]` names a derived rule of T; in it `attr=E_s` a derived enumeration of E.
    const derivedBase = new Map<string, string>();
    const subsets = new Map<string, { name: string; literals: string[] }[]>();
    const grouped: { cls: string; feat: string; x: string }[] = [];
    const groupAttr = new Map<string, string>();
    for (const r of rules) {
        if (kinds.get(r.name) !== 'object') continue;
        for (const n of nodes(r.body)) {
            if (n.t !== 'opt') continue;
            const its = topItems(n.item);
            const s = its[0];
            if (!s || !isQuoted(s)) continue;
            for (const a of its.slice(1).flatMap(x => nodes(x))) {
                if (a.t !== 'assign' || a.op !== '+=' || a.item.t !== 'rule') continue;
                const x = a.item.name;
                const T = x.endsWith(`_${s.text}`) ? x.slice(0, -(s.text.length + 1)) : undefined;
                if (T && kinds.get(T) === 'object' && kinds.get(x) === 'object') { kinds.set(x, 'derivedObject'); derivedBase.set(x, T); }
                if (T && derivedBase.get(x) === T) grouped.push({ cls: r.name, feat: a.feat, x });
            }
        }
    }
    for (const [x, T] of derivedBase) {
        const s = x.slice(T.length + 1);
        for (const a of nodes(byName.get(x)!.body)) {
            if (a.t !== 'assign' || a.item.t !== 'rule') continue;
            const en = a.item.name;
            const E = en.endsWith(`_${s}`) ? en.slice(0, -(s.length + 1)) : undefined;
            if (!E || kinds.get(E) !== 'enum' || !byName.has(en)) continue;
            kinds.set(en, 'derivedEnum');
            groupAttr.set(x, a.feat);
            derivedBase.set(en, E);
            const lits = topAlts(byName.get(en)!.body).flatMap(l => (isQuoted(l) ? [l.text] : []));
            const list = subsets.get(E) ?? [];
            if (!list.some(z => z.name === s)) list.push({ name: s, literals: lits });
            subsets.set(E, list);
        }
    }

    // The class a rule item stands for, and whether it is an enumeration.
    const classOfRule = (name: string): string | undefined => {
        const k = kinds.get(name);
        if (k === 'object') return name;
        if (k === 'derivedObject') return derivedBase.get(name);
        if (k === 'choice' || k === 'expr') return name.slice(0, -1);
        return undefined;
    };
    const enumOfRule = (name: string): string | undefined => (kinds.get(name) === 'enum' ? name : kinds.get(name) === 'derivedEnum' ? derivedBase.get(name) : undefined);

    // The text with every binding the reading supplies written out (R-TXT-121, R-TXT-123): what the record search compares
    // with the explicit forward print, so a text in the shorter form gets the record of the form it reads as.
    const explicitEdits: TextEdit[] = [];
    // R-TXT-127: the part of `explicitEdits` that names a bare non-terminal by default.
    const defaultEdits: TextEdit[] = [];

    /**
     * R-TXT-121 (P-2026-12-15-1235): a group bound as a whole, `f={X}`, `f=[... X ...]`, `f=(X {"s" X})`, read as the
     * binding inside it, `{f+=X}`, `[... f=X ...]`, `f+=X {"s" f+=X}`: legal when the group holds one value (a rule, a
     * terminal or `REF`, once or more) and literals, no assignment. `+=` where the value repeats or stands under a
     * repetition or a list, the assignment's own operator otherwise. Undefined when the item is no group or not legal.
     */
    const groupBound = (n: Extract<EbnfNode, { t: 'assign' }>): EbnfNode | undefined => {
        const it = n.item;
        if (it.t === 'rule' || it.t === 'tok' || it.t === 'xref' || it.t === 'quoted') return undefined;
        const all = nodes(it);
        if (all.some(x => x.t === 'assign')) return undefined;
        const values = all.filter(x => x.t === 'rule' || x.t === 'tok' || x.t === 'xref');
        const keyOf = (x: EbnfNode): string => (x.t === 'rule' ? x.name : x.t === 'tok' ? x.terminal : 'REF');
        if (new Set(values.map(keyOf)).size !== 1) return undefined;
        const many = values.length > 1;
        const rebind = (x: EbnfNode, under: boolean): EbnfNode => {
            switch (x.t) {
                case 'rule': case 'tok': case 'xref': {
                    const op = under || many ? '+=' : n.op;
                    explicitEdits.push({ at: x.span.start, del: 0, ins: `${n.feat}${op}` });
                    return { t: 'assign', feat: n.feat, op, item: x, span: x.span };
                }
                case 'seq': return { ...x, items: x.items.map(y => rebind(y, under)) };
                case 'alt': return { ...x, alts: x.alts.map(y => rebind(y, under)) };
                case 'opt': case 'group': return { ...x, item: rebind(x.item, under) };
                case 'star': return { ...x, item: rebind(x.item, true) };
                case 'list': return { ...x, item: rebind(x.item, true), again: rebind(x.again, true) };
                default: return x;
            }
        };
        explicitEdits.push({ at: n.span.start, del: it.span.start - n.span.start, ins: '' });
        return rebind(it, false);
    };

    // The assignments of a rule, with the bounds their position implies (concreteGrammar.ts `nodeText`).
    // `ruleName`, `bareIsError`: R-TXT-122, a bare non-terminal in the rule is an error unless the body is choice-shaped,
    // where an unbound call is a member (an unsuffixed one is the error of R-TXT-116 or R-TXT-117 already).
    const occurrences = (source: EbnfNode, ruleName: string, bareIsError: boolean): Occurrence[] => {
        const out: Occurrence[] = [];
        // R-TXT-123 (P-2026-12-15-1235): in an object rule a bare non-terminal binds a feature named after its rule. It
        // stands in as `DEFAULT_FEAT+=X` (not inside an assignment), named when it is pushed, from the bounds of its place.
        // A rule the text does not define gives the feature no type: not covered, it stays the error of R-TXT-122.
        const stand = (n: EbnfNode): EbnfNode => {
            switch (n.t) {
                case 'rule': return byName.has(n.name) ? { t: 'assign', feat: DEFAULT_FEAT, op: '+=', item: n, span: n.span } : n;
                case 'assign': return n;
                case 'seq': return { ...n, items: n.items.map(stand) };
                case 'alt': return { ...n, alts: n.alts.map(stand) };
                case 'opt': case 'group': case 'star': return { ...n, item: stand(n.item) };
                case 'list': return { ...n, item: stand(n.item), again: stand(n.again) };
                default: return n;
            }
        };
        const body = bareIsError ? stand(source) : source;
        const isDefault = (x: EbnfNode): x is Extract<EbnfNode, { t: 'assign' }> => x.t === 'assign' && x.feat === DEFAULT_FEAT;
        // The bare non-terminals a pushed occurrence stands for besides its own (the repeat of a bare list).
        const partners = new Map<EbnfNode, readonly EbnfNode[]>();
        // An occurrence, its default name resolved: plural where its place gives many values; `syn`, the nodes it covers.
        const push = (o: Occurrence, syn: readonly EbnfNode[]): void => {
            const stood = syn.filter(isDefault);
            if (!stood.length) { out.push(o); return; }
            if (o.feat !== DEFAULT_FEAT) {
                out.push({ ...o, edits: stood.map(x => ({ at: x.span.start, del: 0, ins: `${o.feat}+=` })) });
                return;
            }
            const rule = o.item.t === 'rule' ? o.item.name : '';
            const plural = o.ctx === 'many' || o.ctx === 'some';
            const feat = defaultFeatureName(rule, plural);
            const op = plural ? '+=' : '=';
            out.push({ ...o, feat, op, dflt: rule, edits: stood.map(x => ({ at: x.span.start, del: 0, ins: `${feat}${op}` })) });
        };
        const featureComment = (cs: readonly EbnfComment[]): Extract<EbnfAttachment, { k: 'feature' }> | undefined => {
            const a = cs.find(c => c.attachment.k === 'feature')?.attachment;
            return a?.k === 'feature' ? a : undefined;
        };
        // A P1 comment may close a bracketed list after its last literal, or sit on the sequence that holds it:
        // the comments of a sequence and of its literals reach the assignments inside it.
        const walk = (n: EbnfNode, ctx: Ctx, inherited: readonly EbnfComment[] = []): void => {
            switch (n.t) {
                case 'seq': {
                    const passed = [...inherited, ...commentsOf(n), ...n.items.flatMap(c => (c.t === 'quoted' ? commentsOf(c) : []))];
                    // A list printed bare (`"[" [x+=T {"," x+=T}] "]"`) implies the bounds of a list, not of an option.
                    const listItem = bareListItem(n);
                    if (listItem) { partners.set(listItem, nodes(n).filter(isDefault)); walk(listItem, 'many', passed); return; }
                    for (let i = 0; i < n.items.length; i = step(n.items, i, ctx, passed));
                    return;
                }
                case 'group': children(n).forEach(c => walk(c, ctx, [...inherited, ...commentsOf(n)])); return;
                case 'opt': walk(n.item, ctx === 'many' ? 'many' : 'opt', inherited); return;
                case 'star': walk(n.item, 'many', inherited); return;
                case 'alt': n.alts.forEach(a => walk(a, ctx === 'one' ? 'opt' : ctx)); return;
                case 'list': walk(n.item, 'many', [...inherited, ...commentsOf(n)]); return;
                case 'assign': {
                    const inside = groupBound(n);
                    if (inside) { walk(inside, ctx, [...inherited, ...commentsOf(n), ...commentsOf(n.item)]); return; }
                    const comment = featureComment([...commentsOf(n), ...commentsOf(n.item), ...inherited]);
                    push({ feat: n.feat, op: n.op, item: n.item, ctx, at: n.span.start, ...(comment ? { comment } : {}) }, partners.get(n) ?? [n]);
                    return;
                }
                // R-TXT-122 (P-2026-12-15-1025): a non-terminal standing bare in an object rule binds no feature, so the
                // import dropped it with no word and the Apply deleted its feature. R-TXT-123 (P-2026-12-15-1235) names
                // it by default (`stand`), so one reaching here is a case the default does not cover: still an error.
                case 'rule':
                    if (bareIsError) issues.push({ code: 'unbound-rule', ...at(n.span.start), message: `\`${n.name}\` stands bare in the rule \`${ruleName}\`, so it binds no feature and the import would drop it: write \`f+=${n.name}\` or \`f=${n.name}\`, \`f\` the name of the feature (R-TXT-122)` });
                    return;
                default: return;
            }
        };
        // The item `i` of a sequence, with its repeat when the two are one or more (one occurrence); the next index.
        const step = (items: readonly EbnfNode[], i: number, ctx: Ctx, inherited: readonly EbnfComment[]): number => {
            const a = items[i];
            const again = repeatOf(a, items[i + 1]);
            if (!again || a.t !== 'assign') {
                const run = runRepeat(items, i);
                if (!run) { walk(a, ctx, inherited); return i + 1; }
                const all = [...items.slice(i, run.next), ...nodes(run.star)];
                const comment = featureComment([...all.flatMap(x => [...commentsOf(x), ...(x.t === 'assign' ? commentsOf(x.item) : [])]), ...inherited]);
                push({ feat: run.a.feat, op: run.a.op, item: run.a.item, ctx: ctx === 'one' ? 'some' : 'many', at: run.a.span.start, ...(comment ? { comment } : {}) }, all);
                return run.next;
            }
            const comment = featureComment([...commentsOf(a), ...commentsOf(a.item), ...commentsOf(items[i + 1]), ...commentsOf(again), ...commentsOf(again.item), ...inherited]);
            push({ feat: a.feat, op: a.op, item: a.item, ctx: ctx === 'one' ? 'some' : 'many', at: a.span.start, ...(comment ? { comment } : {}) }, [a, again]);
            return i + 2;
        };
        // One printed item of a rule names a feature once or more (a list, a group, an operator); two items name two
        // features, but an item and its repeat (`f+=X {f+=X}`) one.
        const items = body.t === 'seq' ? body.items : [body];
        const perItem: { index: number; raw: Occurrence[] }[] = [];
        for (let i = 0; i < items.length;) {
            const from = out.length;
            const next = step(items, i, 'one', []);
            perItem.push({ index: i, raw: out.splice(from) });
            i = next;
        }
        // R-TXT-123: a default name another feature of the rule has (a default before it, or a binding anywhere) is an
        // error at the bare non-terminal, naming the other; every push counts, two alternatives of one option too.
        const all = perItem.flatMap(p => p.raw);
        const clash = new Set<Occurrence>();
        for (const o of all) {
            if (!o.dflt) continue;
            const other = all.filter(p => p !== o && p.feat === o.feat && (!p.dflt || (p.at ?? 0) < (o.at ?? 0))).sort((p, q) => (p.at ?? 0) - (q.at ?? 0))[0];
            if (!other) { explicitEdits.push(...(o.edits ?? [])); defaultEdits.push(...(o.edits ?? [])); continue; }
            clash.add(o);
            const w = at(other.at ?? 0);
            issues.push({ code: 'unbound-rule', ...at(o.at ?? 0), message: `\`${o.dflt}\` stands bare in the rule \`${ruleName}\`, and its default name \`${o.feat}\` names the feature at ${w.line}:${w.column} too: two features cannot share a name, so bind them, write \`f${o.op}${o.dflt}\`, \`f\` the name of each feature (R-TXT-123)` });
        }
        for (const o of all) if (!o.dflt && o.edits) explicitEdits.push(...o.edits);
        for (const { index, raw } of perItem) {
            const firsts = new Set<string>();
            const kept = raw.filter(o => !clash.has(o)).filter(o => (firsts.has(o.feat) ? false : (firsts.add(o.feat), true)));
            out.push(...kept.map(o => ({ ...o, item: o.item, index })));
        }
        return out;
    };

    const boundsFields = (b: FeatureBounds, many: boolean): { lower?: number; upper?: number } => ({
        ...(b.lower !== 0 ? { lower: b.lower } : {}),
        ...(b.upper !== (many ? -1 : 1) ? { upper: b.upper } : {}),
    });

    const seen = (o: Occurrence, where: number): SeenFeature | undefined => {
        const many = o.op === '+=';
        const b = boundsFields(o.comment?.bounds ?? IMPLIED[o.ctx], many);
        const it = o.item;
        if (it.t === 'tok') return { name: o.feat, kind: 'attribute', type: PRIMITIVE[it.terminal], many, ...b };
        if (it.t === 'xref') {
            const type = o.comment?.type;
            if (!type) { shape(where, `${o.feat}: a cross-reference with no target type comment (P1)`); return undefined; }
            return { name: o.feat, kind: 'reference', type, many, ...b };
        }
        if (it.t === 'rule') {
            const en = enumOfRule(it.name);
            if (en) return { name: o.feat, kind: 'attribute', type: en, many, ...b };
            const cls = classOfRule(it.name);
            if (cls) return { name: o.feat, kind: 'containment', type: cls, many, ...b };
            shape(where, `${o.feat}: the rule ${it.name} is not defined`);
            return undefined;
        }
        if (it.t === 'quoted') {
            shape(where, `${o.feat}: an assignment of ${it.t} is not a value the dialect prints`);
            return undefined;
        }
        // R-TXT-122 (P-2026-12-15-1025): a group bound as a whole was dropped with a warning, and the Apply deleted the
        // feature. R-TXT-121 (P-2026-12-15-1235) reads a group of one value as the binding inside it (`groupBound`); a
        // group that reaches here holds no value, two, or an assignment of its own: an error, located at the assignment.
        const values = [...new Set(nodes(it).flatMap(x => (x.t === 'rule' ? [x.name] : x.t === 'tok' ? [x.terminal] : x.t === 'xref' ? ['REF'] : [])))];
        const message = nodes(it).some(x => x.t === 'assign')
            ? `\`${o.feat}\` is bound to a group that binds a feature of its own: bind the group or the value inside it, not both (R-TXT-121)`
            : `\`${o.feat}\` is bound to a group holding ${values.length ? values.map(v => `\`${v}\``).join(', ') : 'no value'}, and a group binding holds exactly one non-terminal (R-TXT-121): bind each value inside the group, write \`f+=X\` or \`f=X\` for each (R-TXT-122)`;
        issues.push({ code: 'group-binding', ...at(o.at ?? where), message });
        return undefined;
    };

    // R-TXT-126 (P-2026-12-15-1355): where each defaulted feature stands, per class: its first bare non-terminal.
    const defaultAt = new Map<string, Map<string, EbnfSpan>>();
    const standsAt = (cls: string, feat: string, rule: string, start: number): void => {
        const m = defaultAt.get(cls) ?? new Map<string, EbnfSpan>();
        defaultAt.set(cls, m);
        if (!m.has(feat) && text.slice(start, start + rule.length) === rule) m.set(feat, { start, end: start + rule.length });
    };

    // Concrete classes: their feature lists, the name apart.
    const fullOf = new Map<string, SeenFeature[]>();
    const named = new Map<string, FeatureBounds | undefined>();
    const valueName = new Set<string>();
    const concreteOrder: string[] = [];
    for (const r of rules) {
        if (kinds.get(r.name) !== 'object') continue;
        concreteOrder.push(r.name);
        const list: SeenFeature[] = [];
        const lastIndex = new Map<string, number | undefined>();
        for (const o of occurrences(r.body, r.name, !choiceShaped(r))) {
            if (o.feat === 'name' && o.item.t === 'tok' && o.item.terminal === 'NAME') {
                if (!named.has(r.name)) named.set(r.name, o.comment?.bounds ?? (o.ctx === 'one' ? IMPLIED.one : undefined));
                continue;
            }
            if (o.dflt && o.at !== undefined) standsAt(r.name, o.feat, o.dflt, o.at);
            if (list.some(f => f.name === o.feat) && o.index === lastIndex.get(o.feat)) continue;
            lastIndex.set(o.feat, o.index);
            const f = seen(o, r.span.start);
            if (!f) continue;
            if (o.item.t === 'tok' && o.item.terminal === 'NAME') valueName.add(`${r.name}.${o.feat}`);
            list.push(f);
        }
        fullOf.set(r.name, list);
    }
    // R-TXT-83: the classes of a cascade's operators, the operator first.
    for (const c of cascades.values()) {
        const op: SeenFeature = { name: 'op', kind: 'attribute', type: 'EString', many: false, lower: 1 };
        const operand = (name: string): SeenFeature => ({ name, kind: 'containment', type: c.cls, many: false, lower: 1 });
        if (c.binary) { fullOf.set(c.binary, [op, operand('left'), operand('right')]); concreteOrder.push(c.binary); }
        if (c.unary) { fullOf.set(c.unary, [op, operand('operand')]); concreteOrder.push(c.unary); }
    }

    // The operands of an operator alternative in text order, each named once. R-TXT-123 (P-2026-12-15-1235): a bare
    // non-terminal is an operand named after its rule, plural under a repetition; a name two operands share, one of them
    // a default, is an error at the bare one.
    const operandsOf = (alt: EbnfNode, ruleName: string, cls: string): string[] => {
        const feats: string[] = [];
        const where = new Map<string, { at: number; rule?: string; op?: string }>();
        const clash = (rule: string, feat: string, op: string, at1: number, at2: number): void => {
            const w = at(at2);
            issues.push({ code: 'unbound-rule', ...at(at1), message: `\`${rule}\` stands bare in the rule \`${ruleName}\`, and its default name \`${feat}\` names the operand at ${w.line}:${w.column} too: two operands cannot share a name, so bind them, write \`f${op}${rule}\`, \`f\` the name of each operand (R-TXT-123)` });
        };
        const visit = (x: EbnfNode, under: boolean): void => {
            if (x.t === 'assign') {
                const prev = where.get(x.feat);
                if (!prev) { feats.push(x.feat); where.set(x.feat, { at: x.span.start }); }
                else if (prev.rule) clash(prev.rule, x.feat, prev.op ?? '=', prev.at, x.span.start);
                return;
            }
            if (x.t === 'rule' && byName.has(x.name)) {
                const feat = defaultFeatureName(x.name, under);
                const op = under ? '+=' : '=';
                const prev = where.get(feat);
                if (prev) { clash(x.name, feat, op, x.span.start, prev.at); return; }
                feats.push(feat);
                where.set(feat, { at: x.span.start, rule: x.name, op });
                standsAt(cls, feat, x.name, x.span.start);
                explicitEdits.push({ at: x.span.start, del: 0, ins: `${feat}${op}` });
                defaultEdits.push({ at: x.span.start, del: 0, ins: `${feat}${op}` });
                return;
            }
            children(x).forEach(c => visit(c, under || x.t === 'star' || x.t === 'list'));
        };
        visit(alt, false);
        return feats;
    };

    // Operators: the alternatives of an expression rule with an operator comment; their class's rule is gone (lane C1b).
    const operators: Operator[] = [];
    const exprPrimaries = new Map<string, string[]>();
    const exprOps = new Map<string, string[]>();
    for (const r of rules) {
        if (kinds.get(r.name) !== 'expr') continue;
        const type = r.name.slice(0, -1);
        const prim: string[] = [];
        const opsBefore = new Set(operators);
        for (const alt of topAlts(r.body)) {
            const att = [...commentsOf(alt), ...topItems(alt).flatMap(commentsOf)].map(c => c.attachment).find(a => a.k === 'operator' || a.k === 'call');
            if (!att) {
                if (alt.t === 'rule') prim.push(alt.name);
                continue;
            }
            const quotedTexts = nodes(alt).flatMap(x => (isQuoted(x) ? [x.text] : []));
            const feats = att.k === 'operator' ? operandsOf(alt, r.name, att.cls) : [];
            if (att.k === 'call') {
                const op = operators.find(o => o.cls === att.cls);
                if (op) op.call = quotedTexts[0];
                else shape(alt.span.start, `the call form of ${att.cls} has no operator alternative`);
                continue;
            }
            if (att.k !== 'operator') continue;
            operators.push({ cls: att.cls, fixity: att.fixity, ...(att.assoc ? { assoc: att.assoc } : {}), precedence: att.precedence, symbol: quotedTexts[0] ?? '', operands: feats });
            // R-TXT-69: an operand the comment names has its bounds, declared even at 0 so that the comment prints
            // again (its form implies other bounds); another those its form implies, or its class's rule states.
            const many = att.fixity === 'nary';
            const namedBounds = (f: string): { lower?: number; upper?: number } | undefined => {
                const b = att.operands?.find(x => x.name === f)?.bounds;
                return b ? { lower: b.lower, ...boundsFields(b, many) } : undefined;
            };
            const own = fullOf.get(att.cls);
            if (!own) {
                fullOf.set(att.cls, feats.map(f => ({ name: f, kind: 'containment', type, many, ...(namedBounds(f) ?? boundsFields(many ? IMPLIED.many : IMPLIED.one, many)) })));
            } else if (att.operands?.length) {
                fullOf.set(att.cls, own.map(o => {
                    const b = namedBounds(o.name);
                    if (!b) return o;
                    const { lower: _l, upper: _u, ...f } = o;
                    return { ...f, ...b };
                }));
            }
        }
        exprPrimaries.set(r.name, prim);
        exprOps.set(r.name, operators.filter(o => !opsBefore.has(o)).map(o => o.cls));
    }

    // ---- Hierarchy ---------------------------------------------------------------------------------------------------
    const supers = new Map<string, string[]>();
    const known = new Set<string>();
    for (const r of rules) {
        if (kinds.get(r.name) !== 'object') continue;
        supers.set(r.name, [...(extendsOf(r) ?? [])]);
        known.add(r.name);
    }
    const lineOwn = new Map<string, readonly string[]>();
    for (const a of abstractLines) {
        supers.set(a.cls, [...a.supers]);
        known.add(a.cls);
        lineOwn.set(a.cls, a.own);
    }
    const abstract = new Set<string>(abstractLines.map(a => a.cls));
    // Choices and expressions with no object rule: abstract classes over their alternatives.
    const choiceSet = new Map<string, Set<string>>();
    for (const r of rules) {
        const k = kinds.get(r.name);
        if (k !== 'choice' && k !== 'expr') continue;
        const cls = r.name.slice(0, -1);
        const cas = cascades.get(r.name);
        const members = cas ? [...(cas.binary ? [cas.binary] : []), ...(cas.unary ? [cas.unary] : []), ...cas.members.map(m => classOfRule(m) ?? m)]
            : k === 'choice'
            ? topAlts(r.body).flatMap(a => (a.t === 'rule' ? [classOfRule(a.name) ?? a.name] : []))
            : [...(exprOps.get(r.name) ?? []), ...(exprPrimaries.get(r.name) ?? []).map(p => classOfRule(p) ?? p)];
        choiceSet.set(cls, new Set(members));
        if (!kinds.has(cls) || kinds.get(cls) !== 'object') abstract.add(cls);
    }
    for (const o of operators) if (!supers.has(o.cls)) supers.set(o.cls, []);
    for (const c of cascades.values()) for (const x of [c.binary, c.unary]) if (x && !supers.has(x)) supers.set(x, []);
    for (const c of abstract) if (!supers.has(c)) supers.set(c, []);
    const allClasses = [...supers.keys()];
    // The concrete set of a class from the known supertypes; a choice's is its alternatives.
    const concreteSet = (): Map<string, Set<string>> => {
        const anc = (c: string, seenC = new Set<string>()): Set<string> => {
            for (const s of supers.get(c) ?? []) if (!seenC.has(s)) { seenC.add(s); anc(s, seenC); }
            return seenC;
        };
        const out = new Map<string, Set<string>>(allClasses.map(c => [c, new Set<string>()]));
        for (const c of allClasses) {
            if (abstract.has(c)) continue;
            out.get(c)!.add(c);
            for (const a of anc(c)) out.get(a)?.add(c);
        }
        for (const [c, s] of choiceSet) out.set(c, new Set([...(out.get(c) ?? []), ...s]));
        return out;
    };
    // R1/R2 of lane a2: a class whose supertypes the text does not name takes the minimal others strictly containing its set.
    const unknownSupers = allClasses.filter(c => !known.has(c));
    for (let pass = 0; pass < 2; pass++) {
        const sets = concreteSet();
        for (const x of unknownSupers) {
            const sx = sets.get(x)!;
            if (!sx.size) continue;
            const contains = (a: Set<string>, b: Set<string>): boolean => [...b].every(v => a.has(v)) && a.size > b.size;
            const over = allClasses.filter(y => y !== x && contains(sets.get(y)!, sx));
            const minimal = over.filter(y => !over.some(z => z !== y && contains(sets.get(y)!, sets.get(z)!)));
            supers.set(x, minimal.filter(y => !isAncestor(y, x)));
        }
    }
    function isAncestor(y: string, x: string): boolean {
        const stack = [...(supers.get(y) ?? [])];
        const visited = new Set<string>();
        while (stack.length) {
            const s = stack.pop()!;
            if (s === x) return true;
            if (visited.has(s)) continue;
            visited.add(s);
            stack.push(...(supers.get(s) ?? []));
        }
        return false;
    }

    // ---- Owners ------------------------------------------------------------------------------------------------------
    const shell: TextMetamodel = { classes: allClasses.map(c => ({ name: c, isAbstract: abstract.has(c), supers: supers.get(c) ?? [] })), enumerations: [] };
    const shellOf = new Map(shell.classes.map(c => [c.name, c]));
    const ancestorsOf = new Map(shell.classes.map(c => [c.name, classAncestors(shell, c).map(a => a.name)]));
    const sets = concreteSet();
    const own = new Map<string, SeenFeature[]>();
    const sameFeature = (a: SeenFeature, b: SeenFeature): boolean => a.name === b.name && a.kind === b.kind && a.type === b.type && a.many === b.many && a.lower === b.lower && a.upper === b.upper;
    const lineNames = new Set([...lineOwn.values()].flatMap(n => [...n]));
    /** Where the own features of `k` start in the list of `c` (R-TXT-1); undefined while an ancestor before it is open. */
    const offsetIn = (k: string, c: string): number | undefined => {
        let n = 0;
        for (const a of ancestorsOf.get(c) ?? []) {
            if (a === k) return n;
            const o = own.get(a);
            if (!o) return undefined;
            n += o.length;
        }
        return k === c ? n : undefined;
    };
    const order = [...allClasses].sort((x, y) => (ancestorsOf.get(x)?.length ?? 0) - (ancestorsOf.get(y)?.length ?? 0));
    const memberSlice = (k: string, c: string): SeenFeature[] | undefined => {
        const off = offsetIn(k, c);
        const full = fullOf.get(c);
        return off === undefined || !full ? undefined : full.slice(off);
    };
    for (let guard = 0; own.size < order.length && guard < order.length + 1; guard++) {
        for (const k of order) {
            if (own.has(k)) continue;
            const members = [...(sets.get(k) ?? [])].filter(c => fullOf.has(c));
            if (lineOwn.has(k)) {
                const names = lineOwn.get(k)!.filter(n => n !== 'name');
                const typed = names.map((n): SeenFeature => {
                    for (const c of members) {
                        const f = fullOf.get(c)!.find(x => x.name === n);
                        if (f) return f;
                    }
                    return { name: n, kind: 'attribute', type: 'EString', many: false };
                });
                own.set(k, typed);
                continue;
            }
            if (!abstract.has(k)) {
                const s = memberSlice(k, k);
                if (s) own.set(k, s);
                continue;
            }
            const slices = members.map(c => memberSlice(k, c));
            if (slices.some(s => s === undefined)) continue;
            const ss = slices as SeenFeature[][];
            const common: SeenFeature[] = [];
            let sawRef = false;
            for (let i = 0; ss.length && i < ss[0].length; i++) {
                const f = ss[0][i];
                if (!ss.every(s => s[i] && sameFeature(s[i], f))) break;
                if (lineNames.has(f.name)) break;
                if (f.kind === 'attribute' && sawRef) break;
                if (f.kind !== 'attribute') sawRef = true;
                common.push(f);
            }
            own.set(k, common);
        }
    }

    // ---- Classes, in order ---------------------------------------------------------------------------------------------
    const nameOwner = (c: string): boolean => {
        if (!named.has(c)) return false;
        return !(ancestorsOf.get(c) ?? []).some(a => lineOwn.get(a)?.includes('name'));
    };
    const nameBoundsOf = (k: string): FeatureBounds | undefined => {
        if (named.has(k)) return named.get(k);
        for (const c of sets.get(k) ?? []) if (named.get(c)) return named.get(c);
        return undefined;
    };
    const toClass = (k: string): TextClass => {
        const fs = own.get(k) ?? [];
        const nb = lineOwn.get(k)?.includes('name') || (!abstract.has(k) && nameOwner(k)) ? nameBoundsOf(k) : undefined;
        const nameAttr: TextAttribute[] = lineOwn.get(k)?.includes('name') || (!abstract.has(k) && nameOwner(k))
            ? [{ name: 'name', type: 'EString', ...(nb ? boundsFields(nb, false) : {}) }] : [];
        // A line class lists its own names in R-TXT-1 order, the name among them.
        const attrs: TextAttribute[] = fs.filter(f => f.kind === 'attribute').map(f => ({ name: f.name, type: f.type, ...(f.many ? { many: true } : {}), ...pick(f) }));
        const lineNamesK = lineOwn.get(k);
        const orderedAttrs = lineNamesK ? [...nameAttr, ...attrs].sort((a, b) => lineNamesK.indexOf(a.name) - lineNamesK.indexOf(b.name)) : [...nameAttr, ...attrs];
        const refs: TextReference[] = fs.filter(f => f.kind !== 'attribute').map(f => ({ name: f.name, type: f.type, ...(f.kind === 'containment' ? { containment: true } : {}), ...(f.many ? { many: true } : {}), ...pick(f) }));
        const sup = supers.get(k) ?? [];
        return { name: k, ...(abstract.has(k) ? { isAbstract: true } : {}), ...(sup.length ? { supers: sup } : {}), ...(orderedAttrs.length ? { attributes: orderedAttrs } : {}), ...(refs.length ? { references: refs } : {}) };
    };
    void shellOf;

    const classOrder = orderClasses(concreteOrder, modelAlts.map(a => classOfRule(a) ?? a), [...choiceSet.entries()].map(([, s]) => [...s]), operators, abstractLines.map(a => a.cls), [...abstract]);
    const enumerations: TextEnumeration[] = rules.filter(r => kinds.get(r.name) === 'enum').map(r => ({ name: r.name, literals: topAlts(r.body).flatMap(l => (isQuoted(l) ? [l.text] : [])) }));
    const metamodel: TextMetamodel = { classes: classOrder.map(toClass), enumerations };

    const groups = grouped.flatMap(g => (groupAttr.has(g.x) ? [{ cls: g.cls, feat: g.feat, itemCls: derivedBase.get(g.x)!, attr: groupAttr.get(g.x)! }] : []));
    const elseNames = new Map(rules.map(r => [r.name, nodes(r.body).flatMap(n => commentsOf(n)).flatMap(c => (c.attachment.k === 'elseName' ? [c.attachment.pattern] : []))]));
    // The record is searched on the text with its supplied bindings written out; an A1 miss is located back on the input.
    const explicit = edited(text, explicitEdits);
    // P-2026-12-16-1708: the separators the text states, `f+=X {"s" f+=X}` in the rule of a class, on its bindings written out.
    const separators = new Map<string, string>();
    // And the shape of a rule that holds such a list among literals only: `"begin" f+=X {";" f+=X} "end"` a block of its
    // own, `"repeat" f+=X {";" f+=X} ...` a one-line class after its keyword. The search starts there (a draft's shape).
    const separatedShapes = new Map<string, { readonly feat: string; readonly open: readonly string[]; readonly close?: readonly string[] }>();
    const separatedAt = (items: readonly EbnfNode[], i: number): string | undefined => {
        const [a, b] = [items[i], items[i + 1]];
        const s = b?.t === 'star' && b.item.t === 'seq' ? b.item.items[0] : undefined;
        return a?.t === 'assign' && s?.t === 'quoted' && repeatOf(a, b) ? a.feat : undefined;
    };
    for (const r of parseEbnf(explicit.text).rules) {
        if (kinds.get(r.name) !== 'object') continue;
        for (const n of nodes(r.body)) {
            if (n.t !== 'seq') continue;
            n.items.forEach((a, i) => {
                const b = n.items[i + 1];
                const s = b?.t === 'star' && b.item.t === 'seq' ? b.item.items[0] : undefined;
                if (a.t === 'assign' && s?.t === 'quoted' && repeatOf(a, b) && !separators.has(`${r.name}.${a.feat}`)) separators.set(`${r.name}.${a.feat}`, s.text);
            });
        }
        const top = r.body.t === 'seq' ? r.body.items : [r.body];
        const i = top.findIndex((x, k) => separatedAt(top, k) !== undefined || (x.t === 'opt' && x.item.t === 'seq' && x.item.items.length === 2 && separatedAt(x.item.items, 0) !== undefined));
        if (i < 0) continue;
        const x = top[i];
        const feat = x.t === 'opt' && x.item.t === 'seq' ? separatedAt(x.item.items, 0)! : separatedAt(top, i)!;
        const lead = top.slice(0, i);
        const tail = top.slice(i + (x.t === 'opt' ? 1 : 2));
        const texts = (ns: readonly EbnfNode[]): string[] | undefined => (ns.every(q => q.t === 'quoted') ? ns.map(q => (q as EbnfQuoted).text) : undefined);
        const [open, close] = [texts(lead), texts(tail)];
        if (open?.length && close?.length) separatedShapes.set(r.name, { feat, open, close });
        else if (open?.length === 1 && IDENT.test(open[0])) separatedShapes.set(r.name, { feat, open });
    }
    const context: RecordContext = { rules, kinds, byName, derivedBase, subsets, operators, valueName, modelAlts: modelAlts.map(a => classOfRule(a) ?? a), text: explicit.text, groups, elseNames, cascades: [...cascades.values()], separators, separatedShapes };
    const { record, roundtrip } = options?.record === false ? { record: { v: 1 } as SyntaxAnnotations, roundtrip: undefined } : recognizeRecord(metamodel, context, issues.length === 0);
    if (roundtrip) issues.push({ code: 'roundtrip', ...at(explicit.back(roundtrip.offset)), message: roundtrip.message });

    // ---- Source map (P-2026-12-11-0030, R-TXT-109) ----------------------------------------------------------------------
    const sourceMap: ElementOccurrence[] = [];
    {
        const placed = new Set<string>();
        const put = (o: ElementOccurrence): void => {
            const key = `${o.element}:${o.name}`;
            if (placed.has(key)) return;
            placed.add(key);
            sourceMap.push(o);
        };
        const inMetamodel = new Set(metamodel.classes.map(c => c.name));
        /** The span of the word `word` inside the comment `c`, which holds it. */
        const wordIn = (c: EbnfComment, word: string): EbnfSpan | undefined => {
            const m = new RegExp(`(^|[^A-Za-z0-9_])${word}(?![A-Za-z0-9_])`).exec(text.slice(c.span.start, c.span.end));
            return m ? { start: c.span.start + m.index + m[1].length, end: c.span.start + m.index + m[1].length + word.length } : undefined;
        };
        // The first assignment of each feature name, per class it stands in.
        const assignAt = new Map<string, Map<string, EbnfSpan>>();
        const assigns = (cls: string, n: EbnfNode): void => {
            const m = assignAt.get(cls) ?? new Map<string, EbnfSpan>();
            assignAt.set(cls, m);
            for (const x of nodes(n)) if (x.t === 'assign' && !m.has(x.feat)) m.set(x.feat, { start: x.span.start, end: x.span.start + x.feat.length });
        };
        for (const r of rules) {
            if (byName.get(r.name) !== r) continue;
            const k = kinds.get(r.name);
            if (k === 'object') {
                put({ element: 'class', name: r.name, span: r.nameSpan, via: 'rule' });
                assigns(r.name, r.body);
            } else if (k === 'enum') {
                put({ element: 'enumeration', name: r.name, span: r.nameSpan, via: 'rule' });
                for (const l of topAlts(r.body)) if (isQuoted(l)) put({ element: 'literal', name: `${r.name}.${l.text}`, span: l.span, via: 'literal' });
            } else if (k === 'choice' || k === 'expr') {
                const cls = r.name.slice(0, -1);
                if (abstract.has(cls) && inMetamodel.has(cls)) put({ element: 'class', name: cls, span: r.nameSpan, via: 'choice' });
                const cas = cascades.get(r.name);
                if (cas?.binary) put({ element: 'class', name: cas.binary, span: r.nameSpan, via: 'binary' });
                if (cas?.unary) put({ element: 'class', name: cas.unary, span: r.nameSpan, via: 'unary' });
                if (k !== 'expr') continue;
                for (const alt of topAlts(r.body)) {
                    const c = [...commentsOf(alt), ...topItems(alt).flatMap(commentsOf)].find(x => x.attachment.k === 'operator');
                    if (c?.attachment.k !== 'operator') continue;
                    const span = wordIn(c, c.attachment.cls);
                    if (span) put({ element: 'class', name: c.attachment.cls, span, via: 'operator' });
                    assigns(c.attachment.cls, alt);
                }
            }
        }
        for (const i of items) {
            if (isEbnfRule(i) || i.attachment.k !== 'abstract') continue;
            const span = wordIn(i, i.attachment.cls);
            if (span) put({ element: 'class', name: i.attachment.cls, span, via: 'line' });
        }
        // A feature stands at its class's assignment, else at the first rule of a subclass that assigns it.
        for (const c of metamodel.classes) {
            for (const f of [...(c.attributes ?? []), ...(c.references ?? [])]) {
                let span = assignAt.get(c.name)?.get(f.name);
                for (const [d, m] of assignAt) {
                    if (span) break;
                    if ((ancestorsOf.get(d) ?? []).includes(c.name)) span = m.get(f.name);
                }
                if (span) { put({ element: 'feature', name: `${c.name}.${f.name}`, span, via: 'assign' }); continue; }
                // R-TXT-126: a feature named by default stands at its non-terminal, its class's or a subclass's.
                let dspan = defaultAt.get(c.name)?.get(f.name);
                for (const [d, m] of defaultAt) {
                    if (dspan) break;
                    if ((ancestorsOf.get(d) ?? []).includes(c.name)) dspan = m.get(f.name);
                }
                if (dspan) put({ element: 'feature', name: `${c.name}.${f.name}`, span: dspan, via: 'default' });
            }
        }
        sourceMap.sort((x, y) => x.span.start - y.span.start);
    }
    const defaults = [...defaultEdits].sort((a, b) => a.at - b.at).map(e => ({ at: e.at, label: e.ins }));
    return { metamodel, record, issues, occurrences: sourceMap, defaults };
}

const pick = (f: SeenFeature): { lower?: number; upper?: number } => ({ ...(f.lower !== undefined ? { lower: f.lower } : {}), ...(f.upper !== undefined ? { upper: f.upper } : {}) });

/** The alternatives of a body: an alternation's, or the body alone. */
function topAlts(n: EbnfNode): readonly EbnfNode[] {
    return n.t === 'alt' ? n.alts : [n];
}

/**
 * The class order: the concrete classes by every sequence the text prints in metamodel order (object rules, Model,
 * choices), operators of one precedence in theirs; the abstract-line classes in their text order after them, then the
 * other abstract classes (L14).
 */
function orderClasses(objects: readonly string[], model: readonly string[], choices: readonly (readonly string[])[], ops: readonly Operator[], lines: readonly string[], abstracts: readonly string[]): string[] {
    const abs = new Set(abstracts);
    const seqs: string[][] = [[...objects], [...model], ...choices.map(c => [...c])];
    const byPrec = new Map<number, string[]>();
    for (const o of ops) byPrec.set(o.precedence, [...(byPrec.get(o.precedence) ?? []), o.cls]);
    seqs.push(...byPrec.values());
    const nodesAll: string[] = [];
    for (const s of seqs) for (const c of s) if (!abs.has(c) && !nodesAll.includes(c)) nodesAll.push(c);
    const before = new Map<string, Set<string>>(nodesAll.map(c => [c, new Set<string>()]));
    for (const s of seqs) {
        const cs = s.filter(c => !abs.has(c));
        for (let i = 1; i < cs.length; i++) if (cs[i - 1] !== cs[i]) before.get(cs[i])!.add(cs[i - 1]);
    }
    const out: string[] = [];
    const left = [...nodesAll];
    while (left.length) {
        const i = left.findIndex(c => [...before.get(c)!].every(b => out.includes(b) || !left.includes(b)));
        const k = i < 0 ? 0 : i;
        out.push(left[k]);
        left.splice(k, 1);
    }
    return [...out, ...lines.filter(l => abs.has(l)), ...abstracts.filter(a => !lines.includes(a) && !out.includes(a))];
}

// ---- The record --------------------------------------------------------------------------------------------------------

interface RecordContext {
    readonly rules: readonly EbnfRule[];
    readonly kinds: ReadonlyMap<string, RuleKind>;
    readonly byName: ReadonlyMap<string, EbnfRule>;
    readonly derivedBase: ReadonlyMap<string, string>;
    readonly subsets: ReadonlyMap<string, readonly { name: string; literals: readonly string[] }[]>;
    readonly operators: readonly Operator[];
    readonly valueName: ReadonlySet<string>;
    readonly modelAlts: readonly string[];
    readonly text: string;
    /** `Owner.f` grouped: in the rule of `cls`, `f+=` derived rules of `itemCls`, whose `attr` holds the subsets. */
    readonly groups: readonly { cls: string; feat: string; itemCls: string; attr: string }[];
    /** The name patterns of the `else name` comments of each rule. */
    readonly elseNames: ReadonlyMap<string, readonly string[]>;
    /** R-TXT-83: the cascades collapsed. */
    readonly cascades: readonly Cascade[];
    /** P-2026-12-16-1708: `Cls.f` written `f+=X {"s" f+=X}`, by its separator `s`. */
    readonly separators: ReadonlyMap<string, string>;
    /** P-2026-12-16-1708: a class whose rule is a separated list among literals: its block tokens, or its keyword alone. */
    readonly separatedShapes: ReadonlyMap<string, { readonly feat: string; readonly open: readonly string[]; readonly close?: readonly string[] }>;
}

/** A record under construction: plain data keyed by names. */
interface Draft {
    v: 1;
    style?: Record<string, unknown>;
    roots?: 'uncontained' | string[];
    classes?: Record<string, Record<string, unknown>>;
    features?: Record<string, Record<string, unknown>>;
    enums?: Record<string, { subsets: { name: string; literals: string[] }[] }>;
}

/**
 * A text by rule: each rule's text laid out as the forward printer lays it, for the search's guesses; `keys` each rule's
 * token sequence and `whole` the text's, the equalities of A1. All three blind to layout (P-2026-12-04-1755).
 */
interface Ruled {
    readonly whole: string;
    readonly rules: ReadonlyMap<string, string>;
    readonly keys: ReadonlyMap<string, string>;
}

/** A token sequence as one string, one space between tokens. */
const tokenKey = (ts: readonly { text: string }[]): string => ts.map(t => t.text).join(' ');

const TIGHT_AFTER = new Set(['[', '{', '(', '=', '+=']);
const TIGHT_BEFORE = new Set([']', '}', ')', '=', '+=']);

/** A token sequence as the forward printer lays it out: one space between tokens, none inside brackets or around `=`, `+=`. */
const forwardLayout = (ts: readonly { text: string }[]): string =>
    ts.map((t, i) => (i === 0 || TIGHT_AFTER.has(ts[i - 1].text) || TIGHT_BEFORE.has(t.text) ? '' : ' ') + t.text).join('');

/**
 * R-TXT-118 slice 3 (P-2026-12-13-0608): one or more read as zero or more, `S {S}` as `{S}`, on the tokens of a text, for
 * a run S holding an assignment. The old form of a repetition rewritten by `legacyRequiredParts`, `{ps+=P}`, and the new
 * print, `ps+=P {ps+=P}`, compare alike; the bounds are the metamodel's, never the record's, so nothing is lost.
 */
function someAsMany<T extends { readonly text: string }>(ts: readonly T[]): T[] {
    const out = [...ts];
    for (let j = out.length - 1; j > 0; j--) {
        if (out[j].text !== '{') continue;
        let k = j;
        for (let depth = 0; k < out.length; k++) {
            if (out[k].text === '{') depth++;
            else if (out[k].text === '}' && --depth === 0) break;
        }
        const n = k - j - 1;
        if (k >= out.length || n < 1 || j < n || !out.slice(j + 1, k).some(t => t.text === '+=')) continue;
        if (out.slice(j - n, j).every((t, m) => t.text === out[j + 1 + m].text)) { out.splice(j - n, n); j -= n; }
    }
    return out;
}

function ruled(text: string): Ruled {
    const rules = new Map<string, string>();
    const keys = new Map<string, string>();
    const tokens = someAsMany(ebnfTokens(text));
    for (const r of parseEbnf(text).rules) {
        if (rules.has(r.name)) continue;
        const own = tokens.filter(t => t.start >= r.span.start && t.end <= r.span.end);
        rules.set(r.name, forwardLayout(own));
        keys.set(r.name, tokenKey(own));
    }
    return { whole: tokenKey(tokens), rules, keys };
}

const copy = (d: Draft): Draft => JSON.parse(JSON.stringify(d)) as Draft;

/** The leaf fields of a record (R-TXT-66): a token list counts once, `v` not at all. */
function leaves(x: unknown, top = true): number {
    if (Array.isArray(x)) return 1;
    if (x && typeof x === 'object') return Object.entries(x).reduce((n, [k, v]) => n + (top && k === 'v' ? 0 : leaves(v, false)), 0);
    return x === undefined ? 0 : 1;
}

/** Drops the empty objects a deletion leaves. */
function tidy(d: Draft): Draft {
    const out: Draft = { v: 1 };
    const nonEmpty = (o: Record<string, unknown> | undefined): boolean => !!o && Object.keys(o).length > 0;
    if (nonEmpty(d.style)) out.style = d.style;
    if (d.roots !== undefined) out.roots = d.roots;
    for (const key of ['classes', 'features'] as const) {
        const m = Object.fromEntries(Object.entries(d[key] ?? {}).flatMap(([k, v]) => {
            const kept = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && !(x && typeof x === 'object' && !Array.isArray(x) && !Object.keys(x).length)));
            return Object.keys(kept).length ? [[k, kept]] : [];
        }));
        if (Object.keys(m).length) out[key] = m;
    }
    if (nonEmpty(d.enums)) out.enums = d.enums;
    return out;
}

/** The tokens of a rule's text: literals, comments, words, `::=`, `+=`, single marks. */
const tokensOf = (t: string): string[] => t.match(/"[^"]*"|\(\*.*?\*\)|::=|\+=|[A-Za-z_]\w*|\S/g) ?? [];

/** The insertions and deletions that take one token list to the other. */
function tokenDistance(a: readonly string[], b: readonly string[]): number {
    let prev = new Array<number>(b.length + 1).fill(0);
    for (let i = 1; i <= a.length; i++) {
        const row = new Array<number>(b.length + 1).fill(0);
        for (let j = 1; j <= b.length; j++) row[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], row[j - 1]);
        prev = row;
    }
    return a.length + b.length - 2 * prev[b.length];
}

const QUOTED = /"([^"]*)"/g;
const ASSIGNED = /(\w+)\+?=/g;
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * The record, by search over the catalog (R-TXT-66): per base, the structural annotations the text states (operators,
 * subsets, groupBy, value forms), then single-field changes guided by the first rule the forward text gets wrong, each
 * kept only when the forward text gets closer to the input; a match is pruned to its smallest form. The smallest match
 * over the bases wins, ties by catalog order; with none, the closest, and an A1 issue where it first differs.
 */
function recognizeRecord(mm: TextMetamodel, ctx: RecordContext, clean = true): RecordMatch {
    // R-TXT-119 (P-2026-12-13-0150): a text holding a required part in its old bracketed form is matched against the
    // bracketed print, the search before R-TXT-118, so it gets the record it got then; any other text against the new
    // print. The new print brackets a bound 1 only where `legacyRequiredParts` leaves it, so the other print never
    // matches where this one fails. `legacyRequiredParts` only detects here; the text is read as written.
    const legacy = legacyRequiredParts(ctx.text);
    if (legacy === ctx.text) return recognizeIn(mm, ctx, false);
    const old = recognizeIn(mm, ctx, true);
    if (!old.roundtrip || !clean) return old;
    // R-TXT-119, slice 2 (P-2026-12-13-0458): a text mixing both forms, which the bracketed print misses, is searched once
    // more against the new print with its old-form parts rewritten; the rewrite keeps every offset. With no exact match
    // there either, the closest record of the bracketed print stands, with its A1 issue on the text as written. A text the
    // import already reports an issue on is not searched twice: a failed search costs the most, and the closest stands.
    const now = recognizeIn(mm, { ...ctx, text: legacy }, false);
    return now.roundtrip ? old : now;
}

type RecordMatch = { record: SyntaxAnnotations; roundtrip?: { offset: number; message: string } };

function recognizeIn(mm: TextMetamodel, ctx: RecordContext, bracketed: boolean): RecordMatch {
    // R-TXT-124: the record is searched against the explicit print; `ctx.text` has its supplied bindings written out.
    const print: EbnfPrintOptions = { bracketed, explicit: true };
    const target = ruled(ctx.text);
    const order = [...target.rules.keys()];
    const byCls = new Map(mm.classes.map(c => [c.name, c]));
    const featuresOf = (cls: string) => {
        const c = byCls.get(cls);
        return c ? classFeatures(mm, c).filter(f => !isNameFeature(f)) : [];
    };
    // P-2026-12-14-1858: the search tries one draft many times over (an edit that sets what the draft already holds, the
    // same edit at the next step), and the forward text is nearly all its cost: computed once per draft of this search.
    // The key keeps an undefined field apart from an absent one, so equal keys are drafts equal field for field.
    const forwards = new Map<string, Ruled | undefined>();
    const draftKey = (d: Draft): string => JSON.stringify(d, (_k, v: unknown) => (v === undefined ? '\u0000undefined' : v));
    const fwd = (d: Draft): Ruled | undefined => {
        const k = draftKey(d);
        if (forwards.has(k)) return forwards.get(k);
        let o: Ruled | undefined;
        try { o = ruled(forwardEbnf(mm, tidy(d) as SyntaxAnnotations, print)); } catch { o = undefined; }
        forwards.set(k, o);
        return o;
    };
    const same = (o: Ruled | undefined): boolean => !!o && o.whole === target.whole;
    const prefix = (a: string, b: string): number => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
    const targetTokens = new Map([...target.rules].map(([n, t]) => [n, tokensOf(t)]));
    const score = (o: Ruled | undefined, focus: string | undefined): number[] => {
        if (!o) return [-1, -1, -Infinity];
        const eq = order.filter(n => o.keys.get(n) === target.keys.get(n)).length;
        return [same(o) ? 1 : 0, eq, focus ? -tokenDistance(tokensOf(o.rules.get(focus) ?? ''), targetTokens.get(focus) ?? []) : 0];
    };
    const better = (a: number[], b: number[]): boolean => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };

    // The annotations the text states outright.
    const seed = (base: StyleBase): Draft => {
        const d: Draft = { v: 1, ...(base !== 'clike' ? { style: { base } } : {}) };
        const classes: Record<string, Record<string, unknown>> = {};
        for (const o of ctx.operators) {
            classes[o.cls] = { operator: { symbol: o.symbol, precedence: o.precedence, ...(o.assoc === 'right' ? { assoc: 'right' } : {}), ...(o.call !== undefined && o.call !== o.cls ? { call: o.call } : {}) } };
        }
        for (const c of ctx.cascades) {
            classes[c.cls] = { ...(classes[c.cls] ?? {}), cascade: { ...(c.binary ? { binary: c.binary } : {}), ...(c.unary ? { unary: c.unary } : {}), attr: 'op', levels: c.levels.map(l => ({ rule: l.rule, ops: [...l.ops], ...(l.prefix ? { prefix: true } : {}) })), primary: c.primary } };
        }
        const features: Record<string, Record<string, unknown>> = {};
        const ownerKey = (cls: string, f: string): string | undefined => {
            const x = featuresOf(cls).find(g => g.name === f);
            return x ? `${x.owner}.${x.name}` : undefined;
        };
        for (const key of ctx.valueName) {
            const [cls, f] = key.split('.');
            const k = ownerKey(cls, f);
            if (k) features[k] = { ...(features[k] ?? {}), value: 'name' };
        }
        // P-2026-12-16-1708: a many-valued containment written with a separator between its objects.
        for (const [key, sep] of ctx.separators) {
            const [cls, f] = key.split('.');
            const x = featuresOf(cls).find(g => g.name === f);
            if (x?.kind === 'containment' && x.many) features[`${x.owner}.${x.name}`] = { ...(features[`${x.owner}.${x.name}`] ?? {}), separator: sep };
        }
        for (const [cls, s] of ctx.separatedShapes) {
            const x = featuresOf(cls).find(g => g.name === s.feat);
            const k = x ? `${x.owner}.${x.name}` : undefined;
            if (!k || features[k]?.separator === undefined) continue;
            if (s.close) {
                classes[cls] = { ...(classes[cls] ?? {}), keyword: '', blockOpen: [...s.open], blockClose: [...s.close] };
                features[k] = { ...features[k], inline: true };
            } else {
                classes[cls] = { ...(classes[cls] ?? {}), layout: 'line', keyword: s.open[0] };
                features[k] = { ...features[k], keyword: '' };
            }
        }
        for (const g of ctx.groups) {
            const k = ownerKey(g.cls, g.feat);
            const a = ownerKey(g.itemCls, g.attr);
            if (k && a) features[k] = { ...(features[k] ?? {}), groupBy: a };
        }
        if (Object.keys(classes).length) d.classes = classes;
        if (Object.keys(features).length) d.features = features;
        if (ctx.subsets.size) d.enums = Object.fromEntries([...ctx.subsets].map(([e, ss]) => [e, { subsets: ss.map(x => ({ name: x.name, literals: [...x.literals] })) }]));
        return d;
    };

    type Edit = (d: Draft) => void;
    const setC = (cls: string, k: string, v: unknown): Edit => d => { d.classes ??= {}; d.classes[cls] = { ...(d.classes[cls] ?? {}), [k]: v }; };
    const setF = (key: string, k: string, v: unknown): Edit => d => { d.features ??= {}; d.features[key] = { ...(d.features[key] ?? {}), [k]: v }; };
    const setS = (k: string, v: unknown): Edit => d => { d.style = { ...(d.style ?? {}), [k]: v }; };

    // The changes worth a try where the forward text first departs from the input's rule `focus`.
    const edits = (focus: string, cur: Ruled, wide: boolean): Edit[] => {
        const t = target.rules.get(focus) ?? '';
        const o = cur.rules.get(focus) ?? '';
        const at = prefix(t, o);
        const quotedAfter = (s: string, from: number): string[] => [...s.matchAll(QUOTED)].filter(m => m.index! + m[0].length > from).map(m => m[1]);
        const xs = [...new Set(quotedAfter(t, at - 1))].slice(0, wide ? 6 : 3);
        const runs = xs.length ? [[xs[0]], ...(xs.length > 1 ? [[xs[0], xs[1]]] : [])] : [];
        const assignedAfter = (s: string, from: number): string[] => [...s.matchAll(ASSIGNED)].filter(m => m.index! >= from).map(m => m[1]);
        const near = new Set([...assignedAfter(t, at).slice(0, 2), ...assignedAfter(o, at).slice(0, 1)]);
        const out: Edit[] = [];
        // Style-wide.
        out.push(setS('classCase', 'lower'), setS('classCase', undefined));
        for (const r of [...runs, []]) out.push(setS('assign', r), setS('terminator', r));
        for (const r of runs) out.push(setS('blockOpen', r), setS('blockClose', r));
        for (const x of xs.slice(0, 2)) for (const k of ['open', 'separator', 'close']) out.push(d => { d.style = { ...(d.style ?? {}), list: { ...((d.style?.list as object) ?? {}), [k]: x } }; });
        for (const k of ['assign', 'terminator', 'blockOpen', 'blockClose', 'list']) out.push(setS(k, undefined));
        if (focus === 'Model') {
            out.push(d => { d.roots = 'uncontained'; }, d => { d.roots = [...ctx.modelAlts]; }, d => { delete d.roots; });
            return out;
        }
        const kind = ctx.kinds.get(focus);
        const cls = kind === 'object' ? focus : kind === 'derivedObject' ? ctx.derivedBase.get(focus) : undefined;
        if (!cls) return out;
        // The class.
        for (const x of ['', ...xs.filter(x => IDENT.test(x))]) out.push(setC(cls, 'keyword', x));
        out.push(setC(cls, 'keyword', undefined));
        for (const l of ['line', 'call', undefined]) out.push(setC(cls, 'layout', l));
        const inlineable = featuresOf(cls).filter(f => f.kind === 'containment' && !f.many);
        if (inlineable.length) out.push(d => { setC(cls, 'layout', 'line')(d); for (const f of inlineable) setF(`${f.owner}.${f.name}`, 'inline', true)(d); });
        // Positional one-line classes (`Use ::= atom=REF`): no single change reaches them from a block.
        const positional = (kw: string | undefined, feats: boolean): Edit => d => {
            setC(cls, 'layout', 'line')(d);
            if (kw !== undefined) setC(cls, 'keyword', kw)(d);
            if (feats) for (const f of featuresOf(cls)) setF(`${f.owner}.${f.name}`, 'keyword', '')(d);
            for (const f of inlineable) setF(`${f.owner}.${f.name}`, 'inline', true)(d);
        };
        out.push(positional('', false), positional('', true), positional(undefined, true));
        // The name keyword prints after the features: the literal before `name=`, however far from the departure.
        const nameKeywords = [...t.matchAll(/"([^"]*)" name=/g)].map(m => m[1]);
        for (const x of new Set([...xs, ...nameKeywords].filter(x => IDENT.test(x)))) out.push(d => { setC(cls, 'name', { ...((d.classes?.[cls]?.name as object) ?? {}), keyword: x })(d); });
        for (const p of ctx.elseNames.get(focus) ?? []) out.push(d => { setC(cls, 'name', { ...((d.classes?.[cls]?.name as object) ?? {}), default: p })(d); });
        out.push(setC(cls, 'name', undefined));
        for (const r of runs) out.push(setC(cls, 'prefix', r), setC(cls, 'blockOpen', r), setC(cls, 'blockClose', r));
        out.push(setC(cls, 'blockOpen', []));
        for (const k of ['prefix', 'blockOpen', 'blockClose']) out.push(setC(cls, k, undefined));
        // Its features near the departure, or all of them.
        for (const f of featuresOf(cls)) {
            if (!wide && !near.has(f.name)) continue;
            const key = `${f.owner}.${f.name}`;
            for (const x of ['', ...xs]) out.push(setF(key, 'keyword', x));
            out.push(setF(key, 'inline', true), setF(key, 'value', 'name'));
            for (const x of xs.filter(x => IDENT.test(x))) out.push(setF(key, 'itemKeyword', x));
            for (const r of runs) out.push(setF(key, 'blockOpen', r), setF(key, 'blockClose', r));
            for (const k of ['keyword', 'inline', 'itemKeyword', 'value', 'blockOpen', 'blockClose']) out.push(setF(key, k, undefined));
        }
        return out;
    };

    const search = (base: StyleBase): { draft: Draft; out: Ruled | undefined } => {
        let draft = seed(base);
        let out = fwd(draft);
        for (let step = 0; step < 80 && !same(out); step++) {
            if (!out) break;
            const now: Ruled = out;
            // The first rule the forward text gets wrong; when no change helps it, the next (a rule may wait on another's class).
            const wrong = order.filter(n => now.keys.get(n) !== target.keys.get(n));
            let moved = false;
            for (const focus of wrong) {
                for (const wide of [false, true]) {
                    let best: { d: Draft; o: Ruled | undefined; s: number[] } | undefined;
                    const here = score(now, focus);
                    for (const e of edits(focus, now, wide)) {
                        const d = copy(draft);
                        e(d);
                        const o = fwd(d);
                        const s = score(o, focus);
                        if (better(s, best?.s ?? here)) best = { d, o, s };
                    }
                    if (best) { draft = best.d; out = best.o; moved = true; break; }
                }
                if (moved) break;
            }
            if (!moved) break;
        }
        return { draft, out };
    };

    // The smallest form of a match: every leaf whose removal keeps the text, removed.
    const prune = (d: Draft): Draft => {
        let cur = tidy(d);
        const paths = (x: unknown, at: string[] = []): string[][] => {
            if (!x || typeof x !== 'object' || Array.isArray(x)) return [at];
            return Object.entries(x).flatMap(([k, v]) => (at.length === 0 && k === 'v' ? [] : paths(v, [...at, k])));
        };
        for (const p of paths(cur)) {
            const next = copy(cur);
            let o: any = next;
            for (const k of p.slice(0, -1)) o = o?.[k];
            if (!o || !(p[p.length - 1] in o)) continue;
            delete o[p[p.length - 1]];
            if (same(fwd(next))) cur = tidy(next);
        }
        return cur;
    };

    // R-TXT-119 (P-2026-12-13-0150), tie-break between matches: a literal between two parts closes the part before it
    // rather than opening the next, and a lone word left opening a part is its keyword. A required part prints bare, so
    // `"(" cond=Expr_ ")" "do" body=Stmt_` reprints from either record; this one prints an unset part as before.
    const closeBefore = (d: Draft): Draft => {
        let cur = d;
        for (const c of mm.classes) {
            const feats = featuresOf(c.name).map(f => `${f.owner}.${f.name}`);
            for (let i = 1; i < feats.length; i++) {
                const open = cur.features?.[feats[i]]?.blockOpen as string[] | undefined;
                if (!open?.length) continue;
                const tries = (keyword: boolean): Draft => {
                    const next = copy(cur);
                    const prev = (next.features![feats[i - 1]] ??= {});
                    prev.blockClose = [...((prev.blockClose as string[] | undefined) ?? []), open[0]];
                    const a = next.features![feats[i]];
                    const rest = open.slice(1);
                    if (keyword && rest.length === 1 && IDENT.test(rest[0]) && a.keyword === '') { a.keyword = rest[0]; delete a.blockOpen; }
                    else if (rest.length) a.blockOpen = rest;
                    else delete a.blockOpen;
                    return tidy(next);
                };
                const moved = [tries(true), tries(false)].find(x => same(fwd(x)));
                if (moved) cur = moved;
            }
        }
        return cur;
    };

    let found: { draft: Draft; n: number } | undefined;
    let closest: { draft: Draft; s: number[] } | undefined;
    // The bases by how many of their block and assignment tokens the text holds, catalog order on ties; under no `⇥` the
    // indentation base prints what C-like prints with one leaf more, and with one only it (a C-like `⇥` token aside).
    const literalCount = new Map<string, number>();
    for (const m of ctx.text.matchAll(QUOTED)) literalCount.set(m[1], (literalCount.get(m[1]) ?? 0) + 1);
    const affinity = (b: StyleBase): number => {
        const st = STYLE_CATALOG[b];
        return [...st.blockOpen, ...st.blockClose, ...st.assign].reduce((n, t) => n + (literalCount.get(t) ?? 0), 0);
    };
    const indented = literalCount.has(INDENT_MARK);
    const bases = (Object.keys(STYLE_CATALOG) as StyleBase[])
        .filter(b => (b === 'indent') === indented)
        .map((b, i) => ({ b, i, a: affinity(b) }))
        .sort((x, y) => y.a - x.a || x.i - y.i)
        .map(x => x.b);
    // A match that overrides no token of its base is the smallest: another base needs its own leaf and the overrides.
    const plain = (d: Draft): boolean => !Object.keys(d.style ?? {}).some(k => (STYLE_TOKEN_KEYS as readonly string[]).includes(k))
        && ![...Object.values(d.classes ?? {}), ...Object.values(d.features ?? {})].some(a => a.blockOpen !== undefined || a.blockClose !== undefined || a.prefix !== undefined);
    for (const base of bases) {
        if (found && plain(found.draft)) break;
        const { draft, out } = search(base);
        if (same(out)) {
            const p = bracketed ? prune(draft) : closeBefore(prune(draft));
            const n = leaves(p);
            const catalogIndex = (d: Draft): number => Object.keys(STYLE_CATALOG).indexOf((d.style?.base as StyleBase | undefined) ?? 'clike');
            if (!found || n < found.n || (n === found.n && catalogIndex(p) < catalogIndex(found.draft))) found = { draft: p, n };
        } else {
            const s = score(out, undefined);
            if (!closest || better(s, closest.s)) closest = { draft: tidy(draft), s };
        }
    }
    if (found) return { record: found.draft as SyntaxAnnotations };
    const record = (closest?.draft ?? { v: 1 }) as SyntaxAnnotations;
    const miss = firstDifference(forwardEbnf(mm, record, print), ctx.text);
    const instead = !miss ? 'the forward text differs from the input here'
        : miss.forward === undefined ? 'the forward text ends here'
        : miss.offset === ctx.text.length ? `the input ends here, the forward text goes on with \`${miss.forward}\``
        : `the forward text has \`${miss.forward}\` here instead`;
    return { record, roundtrip: { offset: miss?.offset ?? 0, message: `no record of the catalog styles prints this text; ${instead} (A1)` } };
}

/**
 * Where the token sequences of `a` and `b` first differ, layout ignored (P-2026-12-04-1755): the offset in `b` of its
 * first divergent token (its length when `b` ends first) and the token `a` has there (undefined when `a` ends first);
 * undefined when the sequences are equal.
 */
function firstDifference(a: string, b: string): { offset: number; forward?: string } | undefined {
    const x = ebnfTokens(a);
    const y = ebnfTokens(b);
    let i = 0;
    while (i < x.length && i < y.length && x[i].text === y[i].text) i++;
    if (i === x.length && i === y.length) return undefined;
    return { offset: i < y.length ? y[i].start : b.length, ...(i < x.length ? { forward: x[i].text } : {}) };
}

// Exposed for the tests of the record step.
export const _internal = { firstDifference, STYLE_CATALOG, INDENT_MARK };
export type { ClassAnnotation, FeatureAnnotation, OperatorAnnotation, StyleBase };
