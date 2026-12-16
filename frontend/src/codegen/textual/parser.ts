/**
 * The parser: a hand-written interpreter of the concrete grammar, with recovery (R-TXT-21 (1); step T2 of
 * docs/discovery/discovery_2026-11-01_textual_viewpoint.md §A.7). It walks the same data the printer walks
 * (concreteGrammar.ts), predicting each choice from the FIRST sets of the nodes, and gives back the objects in the shape
 * the printer takes (`{id, cls, slots}`), so that print, parse, print gives the same text.
 *
 * References are read as a name or a path (R-TXT-4, R-TXT-25 (5, 6)) and resolved after the parse, against the whole
 * text: a name must be unique among the instances of the reference's type; a path is `keyword[k].f[i]...`, every segment
 * with its index, so a path never reads as a name; its first word is a class keyword as printed, the class name for a
 * positional class (R-TXT-28), each later f a feature keyword as printed, the feature name when it prints none (R-TXT-29).
 * A reference to an object the text does not print is `@` and the target's id as a string (R-TXT-32): it is read as an
 * `OuterRef`, never resolved against the text. Every reference token is listed with its place and text (R-TXT-35): in
 * the editor, a token the user did not retype keeps the target the previous print wrote it for, and one of them that
 * names nothing in the edited text is not an error (`ParseOptions.keep`); the diff decides (textDiff.ts).
 * The top level
 * admits every concrete class (R-TXT-24 (a)); a single containment is a block of one object (R-TXT-24 (b)).
 *
 * Recovery: an error inside a body costs the rest of its line, the parse resumes at the next line that starts an item
 * of the same body or closes it; a body left open is closed where a line starts an item of an enclosing body. Objects
 * whose text was not read in full are listed in `recovered` and are never applied (R-TXT-21 (8)).
 */

import type { NamePattern } from './annotations';
import type { ConcreteGrammar, ConcreteRule, ConcreteTerminal, GrammarNode, ObjectRule } from './concreteGrammar';
import { applyCase, DEDENT_MARK, derivedName, INDENT_MARK } from './concreteGrammar';
import type { OuterRef, TextFeature, TextObject } from './metamodel';
import type { ObjectSpan, TextNaming } from './printer';
import { featureKeyword, pathKeyword, textNaming } from './printer';

/** An error at `[start, end)` of the text; `line` and `col` are 1-based, of `start`. */
export interface TextParseError {
    readonly line: number;
    readonly col: number;
    readonly start: number;
    readonly end: number;
    readonly message: string;
    /** A reference error in a text with a syntax error: it may follow from that error (step A); listed after the syntax errors. */
    readonly secondary?: true;
    readonly severity?: 'warning';
    /** D3a: with `ParseOptions.fixes` only, the edits that would remove the error, one per alternative, best first. */
    readonly fix?: readonly TextFix[];
}

/** D3a (report §4.3, decision D6): one text edit, replacing `[start, end)` with `text`; the user's to apply, never a model write. */
export interface TextFix {
    readonly title: string;
    readonly start: number;
    readonly end: number;
    readonly text: string;
}

export interface TextParseResult {
    /** In text order (an object before the objects it contains); ids `t1`, `t2`, ... */
    readonly objects: readonly TextObject[];
    /** The syntax errors in text order, then the reference errors in text order, secondary when there is a syntax error. */
    readonly errors: readonly TextParseError[];
    /** The ids of the objects whose text was not read in full, or whose references did not resolve (R-TXT-21 (8)). */
    readonly recovered: readonly string[];
    /** One per object, from its keyword to its last token read, in text order. */
    readonly spans: readonly ObjectSpan[];
    /** R-TXT-35: one per reference token, by owner in text order, then in the order of its slot. */
    readonly refs?: readonly ParsedRef[];
    /**
     * The recovered objects read in full, whose only fault is a block left open, their own or an enclosing one: an outline
     * shows them as they are, and greys the other recovered ones (step A). In text order.
     */
    readonly unclosed?: readonly string[];
    /** The lossless tree the lists above are derived from (step A). */
    readonly tree?: TextNode;
    /** D2a: with `ParseOptions.cursor` only, what may stand at the first token at or after the cursor, in the order tested. */
    readonly expected?: readonly ExpectedItem[];
}

/**
 * One thing that may stand at the cursor (D2a, report §3.3 C1): a token class and the kind of grammar node it comes from.
 * `kw` and `p`: a keyword or a style token, the head prefix included; `lit`: a literal of the enumeration `rule`; `xref`: a
 * reference; `tok`: a name or a value of `terminal`; `block`: a block's open, close or empty form, its own tokens included.
 */
export interface ExpectedItem {
    readonly matcher: Matcher;
    readonly kind: 'kw' | 'p' | 'lit' | 'xref' | 'tok' | 'block';
    /** `kw`, `p`, `block`: the tokens to write, several for a multi-word open or close, the rest of a close once begun (D10). */
    readonly words?: readonly string[];
    readonly side?: 'open' | 'close' | 'empty';
    /** The feature the value, or the list's token, is of. */
    readonly feature?: string;
    readonly rule?: string;
    /** `lit`: the literal as declared; the matcher has it as the text writes it. */
    readonly literal?: string;
    /** `xref`: the reference's type, and the classes whose objects it may name. */
    readonly type?: string;
    readonly targets?: readonly string[];
    readonly terminal?: ConcreteTerminal;
}

interface NodeBase {
    /** From its first token to its last; a node with no token is empty, where it was opened. */
    readonly start: number;
    readonly end: number;
    readonly children: readonly SyntaxElement[];
}
/** The whole text: its children hold every token once, in text order, the last one `EOF`. */
export interface TextNode extends NodeBase {
    readonly kind: 'text';
    readonly tokens: readonly SyntaxToken[];
}
export interface ObjectNode extends NodeBase {
    readonly kind: 'object';
    /** The parsed object's id (`TextParseResult.objects`). */
    readonly id: string;
    readonly cls: string;
    readonly rule: string;
    /**
     * `complete`: read in full. `partial`: some of its own text was not read, or a reference of it names nothing; it is
     * in `recovered`. `unclosed`: read in full, but its block or an enclosing one is left open; it is in `recovered`.
     */
    readonly state: 'complete' | 'partial' | 'unclosed';
    /** Read inside a block the parser skipped after an error: its container is unknown. It is in `recovered`. */
    readonly orphan?: true;
}
/** One item of a feature: its keyword and value, one value of a list, one contained object. */
export interface ItemNode extends NodeBase {
    readonly kind: 'item';
    readonly feature: string;
}
export interface BlockNode extends NodeBase {
    readonly kind: 'block';
    /** Its close was read. */
    readonly closed: boolean;
}
export interface ListNode extends NodeBase {
    readonly kind: 'list';
    readonly feature: string;
}
export interface RefNode extends NodeBase {
    readonly kind: 'ref';
    readonly feature: string;
    /** The token as `TextParseResult.refs` lists it; absent when the reference could not be read. */
    readonly ref?: ParsedRef;
}
/** Tokens the parser skipped, where it skipped them, with the error that made it skip. */
export interface ErrorNode extends NodeBase {
    readonly kind: 'error';
    readonly message: string;
}
/** A parenthesised operand of an expression (C1b): its brackets around the operand's node; no trace in the model. */
export interface ParenNode extends NodeBase {
    readonly kind: 'paren';
}
export type SyntaxNode = TextNode | ObjectNode | ItemNode | BlockNode | ListNode | RefNode | ErrorNode | ParenNode;
export type SyntaxElement = SyntaxNode | SyntaxToken;

/** A comment of the text and the node it belongs to (§A.6), derived from the tree. */
export interface TreeComment {
    readonly start: number;
    readonly end: number;
    readonly text: string;
    readonly owner: SyntaxNode;
    /** On the line of the token before it (trailing trivia), not on a line of its own. */
    readonly trailing: boolean;
}

/**
 * The comments of a parsed text and their owners (§A.6): a comment in the leading trivia of a token belongs to the
 * innermost node that token starts, to the block when the token is its close, else to the token's node; a comment in the
 * trailing trivia of a token belongs to the innermost item or object around the token.
 */
export function commentsOf(tree: TextNode, g: ConcreteGrammar): TreeComment[] {
    const { line, block } = g.style.comments;
    const out: TreeComment[] = [];
    const scan = (trivia: string, at: number, owner: SyntaxNode, trailing: boolean): void => {
        let j = 0;
        while (j < trivia.length) {
            let e = -1;
            if (line && trivia.startsWith(line, j)) { e = trivia.indexOf('\n', j); if (e < 0) e = trivia.length; }
            else if (block && trivia.startsWith(block[0], j)) { e = trivia.indexOf(block[1], j + block[0].length); e = e < 0 ? trivia.length : e + block[1].length; }
            if (e < 0) { j++; continue; }
            out.push({ start: at + j, end: at + e, text: trivia.slice(j, e), owner, trailing });
            j = e;
        }
    };
    const walk = (n: SyntaxNode, chain: readonly SyntaxNode[]): void => {
        n.children.forEach((c, i) => {
            if (c.kind !== 'token') { walk(c, [...chain, c]); return; }
            if (c.leading) {
                const starts = [...chain].reverse().find(x => x.start === c.start && x.end > x.start);
                const closes = n.kind === 'block' && i === n.children.length - 1 && n.closed && c.role === 'punctuation';
                scan(c.leading, c.start - c.leading.length, closes ? n : starts ?? n, false);
            }
            if (c.trailing) scan(c.trailing, c.end, [...chain].reverse().find(x => x.kind === 'item' || x.kind === 'object') ?? n, true);
        });
    };
    walk(tree, [tree]);
    return out;
}

/** R-TXT-35: a reference token as read: the parsed object and feature it is written for, its place and text, what it names. */
export interface ParsedRef {
    readonly owner: string;
    readonly feature: string;
    readonly start: number;
    readonly end: number;
    readonly text: string;
    /** `@"id"` (R-TXT-32): kept or refused by its own rule, never by R-TXT-35. */
    readonly outer: boolean;
    /** The parsed object it names, or the outer reference; absent when it names nothing in the text. */
    readonly to?: string | OuterRef;
    /** Why it names nothing: an error of the parse, unless the token is one of `ParseOptions.keep`. */
    readonly error?: TextParseError;
}

export interface ParseOptions {
    /**
     * R-TXT-35: the previous print's reference tokens, where the editor carried them. A name or path read at one of them
     * with its text that names nothing in the edited text is not an error: the diff keeps its target, or refuses it
     * when its owner or feature is not the print's. Outside the editor there are none (T8).
     */
    readonly keep?: readonly { readonly start: number; readonly end: number; readonly text: string }[];
    /** D2a: an offset of the text; the result then lists what may stand at the first token at or after it (`expected`). */
    readonly cursor?: number;
    /** D3a: the errors then carry their fixes (`TextParseError.fix`); without it, the result is the same, with none. */
    readonly fixes?: boolean;
}

/** R-TXT-21 (8): only a text read without any error may be applied. */
export const isApplicableParse = (r: TextParseResult): boolean => r.errors.length === 0 && r.recovered.length === 0;

export type TokenKind = 'ID' | 'INT' | 'FLOAT' | 'STR' | 'P' | 'EOF';

/** What a token is in the concrete grammar, set by the parser on the tokens it read; a skipped token has none. */
export type TokenRole = 'class' | 'keyword' | 'name' | 'value' | 'literal' | 'reference' | 'punctuation';

interface Token {
    readonly kind: 'token';
    readonly k: TokenKind;
    /** The identifier, the punctuation, the number as written, or the string unescaped. */
    readonly v: string;
    /** The token as written. */
    readonly raw: string;
    readonly line: number;
    readonly col: number;
    readonly start: number;
    readonly end: number;
    /** No other token before it on its line. */
    readonly first: boolean;
    /** The whitespace and comments before it, after the trailing trivia of the token before. */
    leading: string;
    /** What follows it up to and including the end of its line, when the line ends before the next token; else empty. */
    trailing: string;
    role?: TokenRole;
}

/** A token with its trivia: the concatenation of `leading`, `raw` and `trailing` over the tokens is the text, byte for byte. */
export type SyntaxToken = Readonly<Token>;

const IDENT = /[A-Za-z_][A-Za-z0-9_]*/y;
const NUMBER = /-?\d+(\.\d+)?([eE][+-]?\d+)?/y;
/** The digits of a character code after `#`, in a doubling-style string (D4). */
const CODE = /[0-9]+/y;

/** The tokens of a text, the last one `EOF`, with their trivia, and the lexical errors. */
export function tokenizeText(text: string, g: ConcreteGrammar): { readonly tokens: readonly SyntaxToken[]; readonly errors: readonly TextParseError[] } {
    const errors: TextParseError[] = [];
    return { tokens: tokenize(g, text, errors), errors };
}

/** The expressions of a grammar (step C lane C1a): the bodies of its expression rules. */
const exprsOf = (g: ConcreteGrammar): Extract<GrammarNode, { t: 'expr' }>[] => g.rules.flatMap(r => (r.body.t === 'expr' ? [r.body] : []));

/** The words of the expressions of a grammar: their word symbols and call words, which no name can be (C1a). */
export const expressionWords = (g: ConcreteGrammar): string[] =>
    exprsOf(g).flatMap(e => e.operators.flatMap(o => [o.symbol, ...(o.call !== undefined ? [o.call] : [])])).filter(s => /^\w/.test(s));

/**
 * P-2026-12-16-1708: the words the grammar writes as literals (keywords, word tokens of blocks, lists and separators). A
 * separated list reads none of them as the name that starts an item: `x := 1 until` ends the list at `until`.
 */
export const grammarWords = (g: ConcreteGrammar): ReadonlySet<string> => {
    const out = new Set<string>();
    const add = (s: string | undefined): void => { if (s !== undefined && /^\w/.test(s)) out.add(s); };
    const seen = new Set<GrammarNode>();
    const walk = (n: GrammarNode): void => {
        if (seen.has(n)) return;
        seen.add(n);
        const x = n as unknown as Record<string, unknown>;
        if (n.t === 'kw' || n.t === 'p') add(n.text);
        for (const k of ['open', 'close', 'separator']) {
            const v = x[k];
            if (typeof v === 'string') add(v);
            else if (Array.isArray(v)) for (const s of v) if (typeof s === 'string') add(s);
        }
        if (x.item && typeof x.item === 'object') walk(x.item as GrammarNode);
        for (const k of ['items', 'alts', 'primaries']) if (Array.isArray(x[k])) for (const y of x[k] as GrammarNode[]) walk(y);
    };
    for (const r of g.rules) walk(r.body);
    return out;
};

/** A token after which an operand has ended: a number written after it with a sign is an infix minus and a number (C1b). */
const endsOperand = (t: Token | undefined): boolean => !!t && (t.k === 'ID' || t.k === 'INT' || t.k === 'FLOAT' || t.k === 'STR' || (t.k === 'P' && t.v === ')'));

/** The punctuation of a grammar's own nodes: a feature's punctuation keyword, the call layout's tokens (C1d), a block's own
 *  tokens (R-TXT-51, report F2); never the indentation marks, which the layout gives and the text cannot hold. */
function grammarPuncts(g: ConcreteGrammar): string[] {
    const out = new Set<string>();
    const visit = (n: GrammarNode): void => {
        switch (n.t) {
            case 'p': out.add(n.text); return;
            case 'block':
                for (const t of [...n.open, ...n.close, ...n.empty]) if (t !== INDENT_MARK && t !== DEDENT_MARK) out.add(t);
                n.items.forEach(visit);
                return;
            case 'seq': n.items.forEach(visit); return;
            case 'opt': case 'star': case 'assign': case 'list': visit(n.item); return;
            case 'alt': n.alts.forEach(visit); return;
            case 'expr': n.primaries.forEach(visit); return;
            default: return;
        }
    };
    g.rules.forEach(r => visit(r.body));
    return [...out];
}

function tokenize(g: ConcreteGrammar, text: string, errors: TextParseError[]): Token[] {
    const style = g.style;
    // Step C lane C1b: the operator symbols and the tokens of an expression join the punctuation, longest match first.
    const exprs = exprsOf(g);
    const symbols = exprs.flatMap(e => [e.open, e.close, e.separator, ...e.operators.map(o => o.symbol)]);
    const puncts = [...new Set([
        ...style.blockOpen, ...style.blockClose, ...style.emptyBlock, ...style.assign, ...style.terminator,
        style.list.open, style.list.separator, style.list.close, '[', ']', '.', '@', ...symbols, ...grammarPuncts(g),
    ].filter(s => !/^\w/.test(s)))].sort((a, b) => b.length - a.length);
    // The sign is folded into a number unless an operator symbol starts with "-", reads there, and an operand ends before it.
    const signed = exprs.some(e => e.operators.some(o => o.symbol.startsWith('-')));
    const symbolAt = (at: number): boolean => symbols.some(s => s.startsWith('-') && text.startsWith(s, at));
    const { line: lineComment, block: blockComment } = style.comments;
    const quote = style.string.quote;

    const toks: Token[] = [];
    let i = 0;
    let line = 1;
    let lineStart = 0;
    let lastLine = 0;
    const pos = (at: number): { line: number; col: number } => {
        let l = 1;
        let s = 0;
        for (let j = 0; j < at; j++) if (text[j] === '\n') { l++; s = j + 1; }
        return { line: l, col: at - s + 1 };
    };
    const push = (k: TokenKind, v: string, start: number, end: number): void => {
        toks.push({ kind: 'token', k, v, raw: text.slice(start, end), line, col: start - lineStart + 1, start, end, first: line !== lastLine, leading: '', trailing: '' });
        lastLine = line;
    };
    const skipTo = (end: number): void => {
        for (; i < end; i++) if (text[i] === '\n') { line++; lineStart = i + 1; }
    };

    while (i < text.length) {
        const ch = text[i];
        if (ch === '\n') { skipTo(i + 1); continue; }
        if (ch === ' ' || ch === '\t' || ch === '\r') { i++; continue; }
        if (lineComment && text.startsWith(lineComment, i)) {
            const e = text.indexOf('\n', i);
            skipTo(e < 0 ? text.length : e);
            continue;
        }
        if (blockComment && text.startsWith(blockComment[0], i)) {
            const e = text.indexOf(blockComment[1], i + blockComment[0].length);
            if (e < 0) errors.push({ ...pos(i), start: i, end: text.length, message: `unterminated comment: "${blockComment[1]}" is missing` });
            skipTo(e < 0 ? text.length : e + blockComment[1].length);
            continue;
        }
        IDENT.lastIndex = i;
        let m = IDENT.exec(text);
        if (m) { push('ID', m[0], i, i + m[0].length); i += m[0].length; continue; }
        NUMBER.lastIndex = i;
        m = NUMBER.exec(text);
        if (m && signed && ch === '-' && symbolAt(i) && endsOperand(toks[toks.length - 1])) m = null;
        if (m) { push(m[1] || m[2] ? 'FLOAT' : 'INT', m[0], i, i + m[0].length); i += m[0].length; continue; }
        if (ch === quote) {
            let j = i;
            let v = '';
            let closed = false;
            // D4 (P-2026-11-04-0345): under a doubling style a string is quoted pieces and character codes joined with
            // nothing between them, `'line1'#10'line2'`; it starts with a quoted piece.
            for (let piece = true; ; ) {
                if (piece) {
                    j++;
                    closed = false;
                    while (j < text.length && text[j] !== '\n') {
                        const c = text[j];
                        if (style.string.escape === 'backslash' && c === '\\' && j + 1 < text.length && text[j + 1] !== '\n') {
                            const e = text[j + 1];
                            v += e === 'n' ? '\n' : e === 't' ? '\t' : e === 'r' ? '\r' : e;
                            j += 2;
                            continue;
                        }
                        if (c === quote) {
                            if (style.string.escape === 'double' && text[j + 1] === quote) { v += quote; j += 2; continue; }
                            closed = true;
                            j++;
                            break;
                        }
                        v += c;
                        j++;
                    }
                    if (!closed) break;
                } else {
                    CODE.lastIndex = j + 1;
                    const digits = CODE.exec(text)![0];
                    const n = Number(digits);
                    if (n <= 0x10ffff) v += String.fromCodePoint(n);
                    else errors.push({ line, col: j - lineStart + 1, start: j, end: j + 1 + digits.length, message: `character code #${digits} is out of range` });
                    j += 1 + digits.length;
                }
                if (style.string.escape !== 'double') break;
                if (text[j] === '#' && /[0-9]/.test(text[j + 1] ?? '')) piece = false;
                else if (text[j] === quote) piece = true;
                else break;
            }
            if (!closed) errors.push({ line, col: i - lineStart + 1, start: i, end: j, message: 'unterminated string' });
            push('STR', v, i, j);
            i = j;
            continue;
        }
        const p = puncts.find(s => text.startsWith(s, i));
        if (p) { push('P', p, i, i + p.length); i += p.length; continue; }
        errors.push({ line, col: i - lineStart + 1, start: i, end: i + 1, message: `unexpected character ${JSON.stringify(ch)}` });
        i++;
    }
    toks.push({ kind: 'token', k: 'EOF', v: '', raw: '', line, col: i - lineStart + 1, start: i, end: i, first: line !== lastLine, leading: '', trailing: '' });
    if (style.layout === 'indent') toks.splice(0, toks.length, ...layout(toks, text, exprs, errors));

    // Trivia (§A.6): what lies between two tokens goes, up to and including the first line end outside a comment, to the
    // token before as trailing trivia; the rest to the token after as leading. A gap with no line end is leading trivia,
    // unless it ends the text. A stray character or an unterminated comment stays in the trivia, with its error.
    const trailEnd = (from: number, to: number): number => {
        let j = from;
        while (j < to) {
            if (lineComment && text.startsWith(lineComment, j)) { const e = text.indexOf('\n', j); j = e < 0 || e > to ? to : e; continue; }
            if (blockComment && text.startsWith(blockComment[0], j)) {
                const e = text.indexOf(blockComment[1], j + blockComment[0].length);
                j = e < 0 ? to : Math.min(to, e + blockComment[1].length);
                continue;
            }
            if (text[j] === '\n') return j + 1;
            j++;
        }
        return to === text.length ? to : from;
    };
    let at = 0;
    for (let k = 0; k < toks.length; k++) {
        const t = toks[k];
        if (isMark(t)) continue;
        t.leading = text.slice(at, t.start);
        const next = k + 1 < toks.length ? toks[k + 1].start : t.end;
        at = trailEnd(t.end, next);
        t.trailing = text.slice(t.end, at);
    }
    return toks;
}

/** An INDENT or a DEDENT of the indentation style: zero-width, no trivia (step C3b). */
const isMark = (t: Token): boolean => t.k === 'P' && (t.v === INDENT_MARK || t.v === DEDENT_MARK);

/**
 * The layout of the indentation style (step C3b, the rule of Python): the indentation of a line is the count of spaces
 * and tabs before its first token; deeper than the enclosing level, an INDENT before that token; shallower, a DEDENT per
 * level left, and a level it matches none of is an error, the line read at the level it fell to (never a silent
 * reparent: the text is not applied). No layout inside brackets; the levels still open close at the end of the text.
 */
function layout(toks: readonly Token[], text: string, exprs: readonly Extract<GrammarNode, { t: 'expr' }>[], errors: TextParseError[]): Token[] {
    const opens = new Set(['[', '(', ...exprs.map(e => e.open)]);
    const closes = new Set([']', ')', ...exprs.map(e => e.close)]);
    const mark = (v: string, at: Token, pos: number): Token => ({ kind: 'token', k: 'P', v, raw: '', line: at.line, col: at.col, start: pos, end: pos, first: true, leading: '', trailing: '' });
    const levels = [0];
    const out: Token[] = [];
    let nesting = 0;
    for (const t of toks) {
        if (t.k === 'EOF') {
            for (; levels.length > 1; levels.pop()) out.push(mark(DEDENT_MARK, t, t.start));
        } else if (t.first && nesting === 0) {
            let from = t.start;
            while (from > 0 && text[from - 1] !== '\n') from--;
            let width = 0;
            while (text[from + width] === ' ' || text[from + width] === '\t') width++;
            if (width > levels[levels.length - 1]) {
                levels.push(width);
                out.push(mark(INDENT_MARK, t, t.start));
            } else if (width < levels[levels.length - 1]) {
                const before = levels.join(', ');
                while (width < levels[levels.length - 1]) { levels.pop(); out.push(mark(DEDENT_MARK, t, t.start)); }
                if (width !== levels[levels.length - 1]) {
                    errors.push({ line: t.line, col: 1, start: from, end: t.start, message: `inconsistent indentation: ${width} matches no enclosing level (${before})` });
                }
            }
        }
        if (t.k === 'P' && opens.has(t.v)) nesting++;
        else if (t.k === 'P' && closes.has(t.v) && nesting > 0) nesting--;
        out.push(t);
    }
    return out;
}

/** A token class: `ID`, `ID:x` (the identifier x), `P:x`, `STR`, `INT`, `FLOAT`. */
export type Matcher = string;

export interface First {
    readonly set: ReadonlySet<Matcher>;
    readonly nullable: boolean;
}

const hit = (t: Token, m: Matcher): boolean => {
    const c = m.indexOf(':');
    if (c < 0) return t.k === m;
    return t.k === m.slice(0, c) && t.v === m.slice(c + 1);
};
export const word = (s: string): Matcher => (/^\w/.test(s) ? `ID:${s}` : `P:${s}`);

const describeToken = (t: Token): string => {
    switch (t.k) {
        case 'EOF': return 'end of text';
        case 'ID': return `name "${t.v}"`;
        case 'STR': return `string ${JSON.stringify(t.v)}`;
        case 'INT': case 'FLOAT': return `number ${t.v}`;
        case 'P': return t.v === INDENT_MARK ? 'an indented block' : t.v === DEDENT_MARK ? 'the end of an indented block' : `"${t.v}"`;
    }
};
/** A style token as a message shows it: the layout marks in words (step C3b). */
const shownToken = (s: string): string => (s === INDENT_MARK ? 'an indented block' : s === DEDENT_MARK ? 'the end of an indented block' : `"${s}"`);
const describeMatchers = (ms: Iterable<Matcher>): string[] => {
    const set = new Set(ms);
    const out: string[] = [];
    if (set.has('ID')) out.push('a name');
    else if (set.has('STR')) out.push('a string');
    if (set.has('FLOAT')) out.push('a number');
    else if (set.has('INT')) out.push('an integer');
    for (const m of set) if (m.includes(':')) out.push(shownToken(m.slice(m.indexOf(':') + 1)));
    return out;
};
const either = (xs: readonly string[]): string => {
    const ys = [...new Set(xs)];
    const shown = ys.length > 10 ? [...ys.slice(0, 10), '...'] : ys;
    return shown.length <= 1 ? shown.join('') : `${shown.slice(0, -1).join(', ')} or ${shown[shown.length - 1]}`;
};

/**
 * P-2026-12-08-2216: an optional part whose feature has lower bound 1 or more (R-TXT-62, `[":" type=Type_ (* 1 *)]`) is
 * required for the parser and the LL(1) check, which take no decision there; the printer still omits it when the
 * feature is unset (R-TXT-5). Not a part a group filters (`where`) nor a name the parser may derive (`derive`). The bound
 * is that of the feature's own assignment in the part, past its keywords and its block, never inside a choice or
 * another part.
 *
 * R-TXT-118 slice 3 (P-2026-12-13-0608, question 1 of the discovery, R-TXT-119 M6): a part holding the feature's own
 * repetition or list of lower bound 1 or more (`"ps" "{" ps+=P {ps+=P} "}"`) is required too; not a groupBy subset's.
 */
export function requiredPart(n: GrammarNode): boolean {
    if (n.t !== 'opt' || n.where || n.derive) return false;
    const holds = (x: GrammarNode): boolean =>
        x.t === 'seq' || x.t === 'block' ? x.items.some(holds)
            : x.t === 'star' ? !x.where && x.feat === n.feat && holds(x.item)
            : x.t === 'list' ? x.feat === n.feat && (x.bounds?.lower ?? 0) >= 1
            : x.t === 'assign' && x.feat === n.feat && (x.bounds?.lower ?? 0) >= 1;
    return holds(n.item);
}

/**
 * P-2026-12-13-1942 (R-TXT-119, slice 4): the lower bound a required part declares for its feature, read on the nodes
 * `requiredPart` reads; 0 for any other node.
 */
function partLower(n: GrammarNode): number {
    if (!requiredPart(n) || n.t !== 'opt') return 0;
    const lower = (x: GrammarNode): number =>
        x.t === 'seq' || x.t === 'block' ? Math.max(0, ...x.items.map(lower))
            : x.t === 'star' ? (!x.where && x.feat === n.feat ? lower(x.item) : 0)
            : (x.t === 'list' || x.t === 'assign') && x.feat === n.feat ? (x.bounds?.lower ?? 0) : 0;
    return lower(n.item);
}

/** How many values a slot holds. */
const valueCount = (v: unknown): number => (v === undefined ? 0 : Array.isArray(v) ? v.length : 1);

/** The FIRST set and nullability of each node of `g`, memoised per node; a rule reached again while computing is taken as empty. */
export function firstSetsOf(g: ConcreteGrammar): (n: GrammarNode) => First {
    const rules = new Map<string, ConcreteRule>(g.rules.map(r => [r.name, r]));
    const memo = new Map<GrammarNode, First>();
    const EMPTY: First = { set: new Set(), nullable: true };
    const first = (n: GrammarNode): First => {
        const known = memo.get(n);
        if (known) return known;
        memo.set(n, EMPTY);
        let r: First;
        switch (n.t) {
            case 'seq': {
                const set = new Set<Matcher>();
                let nullable = true;
                for (const x of n.items) {
                    const f = first(x);
                    f.set.forEach(s => set.add(s));
                    if (!f.nullable) { nullable = false; break; }
                }
                r = { set, nullable };
                break;
            }
            case 'opt': { const f = first(n.item); r = { set: f.set, nullable: !requiredPart(n) || f.nullable }; break; }
            case 'star': r = { set: first(n.item).set, nullable: true }; break;
            case 'alt': {
                const fs = n.alts.map(first);
                r = { set: new Set(fs.flatMap(f => [...f.set])), nullable: fs.some(f => f.nullable) };
                break;
            }
            case 'kw': case 'p': r = { set: new Set([word(n.text)]), nullable: false }; break;
            case 'tok': r = {
                set: new Set({ NAME: ['ID', 'STR'], INT: ['INT'], FLOAT: ['INT', 'FLOAT'], BOOL: ['ID:true', 'ID:false'], STRING: ['STR'] }[n.terminal]),
                nullable: false,
            }; break;
            case 'xref': r = { set: new Set(['ID', 'STR', 'P:@']), nullable: false }; break;
            case 'lit': r = { set: new Set(literalsOf(n.rule).map(l => `ID:${applyCase(l, g.literalCase)}`)), nullable: false }; break;
            case 'rule': { const k = rules.get(n.name); r = k ? first(k.body) : EMPTY; break; }
            case 'assign': r = first(n.item); break;
            case 'list': r = { set: new Set([word(n.open)]), nullable: false }; break;
            // C3b: an indented block with no mandatory item may be absent, its body empty.
            case 'block': r = { set: new Set([word(n.open[0]), ...(n.empty.length ? [word(n.empty[0])] : [])]), nullable: !n.empty.length && n.items.every(x => first(x).nullable) }; break;
            case 'nl': r = EMPTY; break;
            case 'expr': { const fs = n.primaries.map(first); r = { set: new Set([...fs.flatMap(f => [...f.set]), word(n.open), ...n.operators.flatMap(o => [...(o.fixity === 'prefix' ? [word(o.symbol)] : []), ...(o.call !== undefined ? [word(o.call)] : [])])]), nullable: fs.some(f => f.nullable) }; break; }
        }
        memo.set(n, r);
        return r;
    };
    function literalsOf(rule: string): readonly string[] {
        const r = rules.get(rule);
        return r && r.t === 'enum' ? r.literals : [];
    }
    return first;
}

class ParseFailure extends Error {
    constructor(readonly error: TextParseError) { super(error.message); }
}

/** A reference as written, resolved after the parse: a name, or a path whose first segment is a class keyword; or the id of an object outside the text (R-TXT-32), kept as written. */
interface RefSyntax {
    readonly outer?: string;
    readonly name?: string;
    readonly segments?: readonly { readonly f: string; readonly index: number }[];
}

class PendingRef {
    constructor(readonly node: Extract<GrammarNode, { t: 'xref' }>, readonly owner: MutableObject, readonly feat: string, readonly syntax: RefSyntax, readonly at: Token, readonly endAt: number,
                readonly tree?: Building) {}
}

/** A node of the tree while the parse builds it. */
interface Building {
    kind: SyntaxNode['kind'];
    start: number;
    end: number;
    children: (Building | Token)[];
    empty?: boolean;
    id?: string;
    cls?: string;
    rule?: string;
    state?: ObjectNode['state'];
    orphan?: true;
    feature?: string;
    closed?: boolean;
    ref?: ParsedRef;
    message?: string;
    tokens?: readonly Token[];
}

interface MutableObject {
    readonly id: string;
    readonly cls: string;
    readonly slots: Record<string, unknown>;
}

/** A body being read: what may start one of its items, and how it closes (none at the top level). */
interface Frame {
    readonly can: (t: Token) => boolean;
    readonly close?: readonly string[];
    readonly open?: readonly string[];
}

/** Parses a text of the concrete grammar `g`. Never throws on a broken text: every problem is an error of the result. */
export function parseText(text: string, g: ConcreteGrammar, options: ParseOptions = {}): TextParseResult {
    const errors: TextParseError[] = [];
    const toks = tokenize(g, text, errors);
    const rules = new Map<string, ConcreteRule>(g.rules.map(r => [r.name, r]));
    const model = g.rules.find(r => r.t === 'model');
    if (!model) throw new Error('the grammar has no Model rule');

    const first = firstSetsOf(g);
    const literalsOf = (rule: string): readonly string[] => {
        const r = rules.get(rule);
        return r && r.t === 'enum' ? r.literals : [];
    };
    // A style word reserved in name positions (Pascal/Ada `begin`, `end`) is no name: the printer quotes such a name (step C3a).
    // So is an expression's word symbol or call word (C1a, styleCheck.ts `reservedWords`).
    // And a word that can stand at an optional head name's place (R-TXT-41, D3; C1d).
    const reserved = new Set([...g.style.reservedNames, ...expressionWords(g), ...(g.headWords ?? [])]);
    const isReserved = (t: Token): boolean => t.k === 'ID' && reserved.has(t.v);
    const literalWords = grammarWords(g);
    const canAt = (n: GrammarNode, t: Token): boolean => [...first(n).set].some(m => hit(t, m) && !(m === 'ID' && isReserved(t)));

    let p = 0;
    const peek = (k = 0): Token => toks[Math.min(p + k, toks.length - 1)];
    // C3b, the line rule of the indentation style: an optional part starts on a new line only where a line may break (at
    // the start, after a line break of the grammar, after an INDENT or a DEDENT, after a skip), so that `Room` over
    // `Room x` reads as two objects, never the second keyword as the first one's name.
    const indent = g.style.layout === 'indent';
    let breakAt = 0;
    const lineOk = (): boolean => !indent || !peek().first || p === breakAt || (p > 0 && isMark(toks[p - 1]));
    const can = (n: GrammarNode): boolean => canAt(n, peek());
    const errorAt = (t: Token, message: string, end = t.end): TextParseError => ({ line: t.line, col: t.col, start: t.start, end, message });
    const fail = (expected: readonly string[], t: Token = peek()): never => {
        throw new ParseFailure(errorAt(t, `expected ${either(expected)}; found ${describeToken(t)}`));
    };
    /** P-2026-12-08-2216: the message of a required part that is missing, naming its feature and the object's class. */
    const missingPart = (n: GrammarNode, o: MutableObject | undefined, t: Token = peek()): string =>
        `expected ${either(describeMatchers(first(n).set))} for the required "${n.t === 'opt' ? n.feat : ''}"${o ? ` of ${o.cls}` : ''}; found ${describeToken(t)}`;

    // D2a (report §3.3 C1, decision D2): under a cursor, the nodes tested at the first token at or after it, nullable ones
    // included, as items. Recording reads the parse and never steers it: without a cursor nothing here runs.
    const cursorAt = options.cursor === undefined ? undefined : (toks.find(t => t.start >= options.cursor!) ?? toks[toks.length - 1]).start;
    const expected = new Map<string, ExpectedItem>();
    /** Set once a node that must stand at the cursor was offered and the token there is none of it: nothing after it may. */
    let settled = false;
    const here = (): boolean => cursorAt !== undefined && !settled && peek().start === cursorAt;
    const offer = (xs: readonly ExpectedItem[]): void => {
        for (const x of xs) {
            const k = JSON.stringify(x);
            if (!expected.has(k)) expected.set(k, x);
        }
    };
    const need = (xs: readonly ExpectedItem[], ok: boolean): void => {
        offer(xs);
        if (!ok) settled = true;
    };
    const tokenItem = (s: string, feature?: string): ExpectedItem => ({ matcher: word(s), kind: /^\w/.test(s) ? 'kw' : 'p', words: [s], ...(feature === undefined ? {} : { feature }) });
    const blockItem = (side: 'open' | 'close' | 'empty', words: readonly string[]): ExpectedItem => ({ matcher: word(words[0]), kind: 'block', side, words });
    const valueItems = (n: GrammarNode, feature: string | undefined): ExpectedItem[] => {
        const f = feature === undefined ? {} : { feature };
        switch (n.t) {
            case 'tok': return [...first(n).set].map(matcher => ({ matcher, kind: 'tok', terminal: n.terminal, ...f }));
            case 'xref': return [...first(n).set].map(matcher => ({ matcher, kind: 'xref', type: n.type, targets: n.targets, ...f }));
            case 'lit': return literalsOf(n.rule).map(l => ({ matcher: `ID:${applyCase(l, g.literalCase)}`, kind: 'lit', rule: n.rule, literal: l, ...f }));
            default: return [];
        }
    };
    /** A block's empty form, where the parser takes it: none of its items is mandatory. */
    const emptyOk = (n: Extract<GrammarNode, { t: 'block' }>): boolean => n.empty.length > 0 && n.items.every(x => first(x).nullable);
    /** The items of FIRST of `n`, as `firstSetsOf` builds the set, memoised per node; a rule reached again is taken as empty. */
    const itemsMemo = new Map<GrammarNode, readonly ExpectedItem[]>();
    const itemsOf = (n: GrammarNode): readonly ExpectedItem[] => {
        const known = itemsMemo.get(n);
        if (known) return known;
        itemsMemo.set(n, []);
        let r: readonly ExpectedItem[];
        switch (n.t) {
            case 'seq': {
                const xs: ExpectedItem[] = [];
                for (const x of n.items) {
                    xs.push(...itemsOf(x));
                    if (!first(x).nullable) break;
                }
                r = xs;
                break;
            }
            case 'opt': case 'star': r = itemsOf(n.item); break;
            case 'alt': r = n.alts.flatMap(x => itemsOf(x)); break;
            case 'kw': case 'p': r = [{ matcher: word(n.text), kind: n.t, words: [n.text] }]; break;
            case 'tok': case 'xref': case 'lit': r = valueItems(n, undefined); break;
            case 'rule': { const k = rules.get(n.name); r = k ? itemsOf(k.body) : []; break; }
            case 'assign': r = n.item.t === 'tok' || n.item.t === 'xref' || n.item.t === 'lit' ? valueItems(n.item, n.feat) : itemsOf(n.item); break;
            case 'list': r = [tokenItem(n.open, n.feat)]; break;
            case 'block': r = [blockItem('open', n.open), ...(emptyOk(n) ? [blockItem('empty', n.empty)] : [])]; break;
            case 'nl': r = []; break;
            case 'expr': r = [
                ...n.primaries.flatMap(x => itemsOf(x)), tokenItem(n.open),
                ...n.operators.flatMap(o => [...(o.fixity === 'prefix' ? [tokenItem(o.symbol)] : []), ...(o.call !== undefined ? [tokenItem(o.call)] : [])]),
            ]; break;
        }
        itemsMemo.set(n, r);
        return r;
    };

    // The tree (step A): every token read or skipped goes, once and in order, into the node being built.
    const root: Building = { kind: 'text', start: 0, end: 0, children: [] };
    const stack: Building[] = [root];
    const cur = (): Building => stack[stack.length - 1];
    /** Reads the current token into the current node, with its role; a skipped token has none. EOF is never read. */
    const take = (role?: TokenRole): Token => {
        const t = toks[Math.min(p, toks.length - 1)];
        if (t.k !== 'EOF') {
            if (role) t.role = role;
            cur().children.push(t);
        }
        p++;
        return t;
    };
    const seal = (n: Building): void => {
        let lo = -1;
        let hi = -1;
        for (const c of n.children) {
            if (c.kind !== 'token' && c.empty) continue;
            if (lo < 0) lo = c.start;
            hi = c.end;
        }
        if (lo < 0) { n.end = n.start; n.empty = true; } else { n.start = lo; n.end = hi; }
    };
    const enter = (kind: Building['kind'], extra: Partial<Building> = {}): Building => {
        const n: Building = { kind, start: peek().start, end: 0, children: [], ...extra };
        cur().children.push(n);
        stack.push(n);
        return n;
    };
    const leave = (n: Building): void => {
        while (stack.length > 1 && stack.pop() !== n) { /* the nodes above n were left by their own finally */ }
        seal(n);
    };
    const within = <T>(kind: Building['kind'], extra: Partial<Building>, fn: (n: Building) => T): T => {
        const n = enter(kind, extra);
        try { return fn(n); } finally { leave(n); }
    };

    const expect = (m: Matcher, role: TokenRole): Token => {
        if (hit(peek(), m)) return take(role);
        return fail(describeMatchers([m]));
    };
    /**
     * Recovery at an expected keyword or punctuation `m` (step A (a)): the current token can follow it, so `m` is missing
     * and is taken as read; or the next token is `m`, so the current one is extra and is skipped. Either is an error, and
     * the object being read is recovered (R-TXT-21 (8)). Otherwise the parse fails here.
     */
    const repair = (m: Matcher, role: TokenRole, follows: (t: Token) => boolean, tight = false): void => {
        const t = peek();
        const message = `expected ${either(describeMatchers([m]))}; found ${describeToken(t)}`;
        const o = owner();
        if (t.k !== 'EOF' && hit(peek(1), m) && peek(1).line === t.line && !follows(t)) {
            record(errorAt(t, message));
            if (o) recovered.add(o.id);
            within('error', { message }, () => take());
            take(role);
            return;
        }
        if (!follows(t)) fail(describeMatchers([m]), t);
        record(withFix(errorAt(t, message), inserted([m.replace(/^(ID|P):/, '')], tight)));
        if (o) recovered.add(o.id);
        within('error', { message }, () => undefined);
    };
    /** What may follow in the rest of a sequence; when all of it may be absent, a token that starts a line or closes a body. */
    const followsIn = (rest: readonly GrammarNode[], t: Token): boolean => {
        for (const y of rest) {
            if (y.t === 'nl') continue;
            if (canAt(y, t)) return true;
            if (!first(y).nullable) return false;
        }
        return t.k === 'EOF' || t.first || closesBody(t);
    };
    const closesBody = (t: Token): boolean => {
        const f = [...frames].reverse().find(x => x.close);
        return !!f?.close && hit(t, word(f.close[0]));
    };
    const lastEnd = (): number => (p > 0 ? toks[Math.min(p, toks.length) - 1].end : 0);
    /** The end of the last token read or skipped that is no layout mark. */
    const readEnd = (): number => {
        for (let k = Math.min(p, toks.length) - 1; k >= 0; k--) if (!isMark(toks[k])) return toks[k].end;
        return 0;
    };
    /** Tokens as one piece of text: a space between two of them unless both are punctuation (`{}`, `end module`). */
    const joined = (ws: readonly string[]): string => ws.reduce((s, w, k) => (k && (/^\w/.test(w) || /\w$/.test(ws[k - 1])) ? `${s} ${w}` : s + w), '');
    /**
     * D3a (1), report §4.3: the fix of tokens the parse took as read, written after the last token read, `lead` before
     * them unless `tight`. None without `ParseOptions.fixes`, and none for a layout mark, which no text writes.
     */
    const inserted = (ws: readonly string[], tight = false, lead = ' '): TextFix[] | undefined => {
        if (!options.fixes || ws.some(s => s === INDENT_MARK || s === DEDENT_MARK)) return undefined;
        const at = readEnd();
        const t = joined(ws);
        return [{ title: `insert "${t}"`, start: at, end: at, text: (at === 0 || tight ? '' : lead) + t }];
    };
    const withFix = (e: TextParseError, fix: readonly TextFix[] | undefined): TextParseError => (fix ? { ...e, fix } : e);
    /** The indentation of the line an object starts on, for a close written on a line of its own. */
    const headIndent = (o: MutableObject): string => {
        const s = nodeOf.get(o.id)?.start ?? 0;
        return /^[ \t]*/.exec(text.slice(text.lastIndexOf('\n', s - 1) + 1))![0];
    };

    const objects: MutableObject[] = [];
    const recovered = new Set<string>();
    /** Recovered only because a block around them was left open (`TextParseResult.unclosed`), and read inside a skipped block. */
    const unclosed = new Set<string>();
    const orphans = new Set<string>();
    const nodeOf = new Map<string, Building>();
    const open: MutableObject[] = [];
    const frames: Frame[] = [];
    const contained = new Set<string>();
    let counter = 0;
    const derives = new Map<MutableObject, NamePattern>();
    /** The class keyword of each object rule, found by its origin, so a head prefix before it is never one (B3b, report §3.2). */
    const classKeywords = new Set<GrammarNode>(g.rules.flatMap(r => (r.t === 'object' && r.body.t === 'seq' ? r.body.items.filter(x => x.t === 'kw' && x.src?.k === 'class') : [])));

    const record = (e: TextParseError): void => { errors.push(e); };
    /**
     * P-2026-12-13-1942 (R-TXT-119, slice 4): the required parts of each object already judged, read or reported missing.
     * A part whose item may be empty (a repetition alone) is nullable for the LL(1) check and for the block, so a body that
     * gives it no value never enters it; `unread` judges such parts once the body is read.
     */
    const judged = new Map<MutableObject, Set<GrammarNode>>();
    const judge = (o: MutableObject, n: GrammarNode): void => { judged.set(o, (judged.get(o) ?? new Set()).add(n)); };
    /** A required part whose feature received fewer values than its lower bound: the error of R-TXT-97, at the next token. */
    const fewer = (n: GrammarNode, o: MutableObject): void => {
        if (n.t !== 'opt' || valueCount(o.slots[n.feat]) >= partLower(n)) return;
        record(errorAt(peek(), missingPart(n, o)));
        recovered.add(o.id);
    };
    const unread = (items: readonly GrammarNode[], o: MutableObject): void => {
        for (const x of items) if (first(x).nullable && !judged.get(o)?.has(x)) fewer(x, o);
    };
    const owner =(): MutableObject | undefined => open[open.length - 1];

    const store = (o: MutableObject, feat: string, op: string, v: unknown): void => {
        if (op === '+=') {
            const cur = o.slots[feat];
            if (Array.isArray(cur)) cur.push(v);
            else o.slots[feat] = [v];
        } else if (op === '?=') o.slots[feat] = true;
        else o.slots[feat] = v;
    };

    const objectRule = (name: string): ObjectRule => {
        const r = rules.get(name);
        if (r?.t === 'object') return r;
        if (r?.t === 'choice') {
            const alts = r.body.t === 'alt' ? r.body.alts : r.body.t === 'expr' ? r.body.primaries : [r.body];
            const a = alts.find(can);
            if (here()) need(itemsOf(r.body), !!a);
            if (!a) fail(describeMatchers(first(r.body).set));
            if (a?.t === 'rule') return objectRule(a.name);
        }
        throw new Error(`rule ${name} is not an object rule or a choice of object rules`);
    };

    const object = (ruleName: string, attach?: (id: string) => void): string => {
        const expr = exprOf(ruleName);
        if (expr) return expression(expr, attach);
        const rule = objectRule(ruleName);
        const o: MutableObject = { id: `t${++counter}`, cls: rule.cls, slots: {} };
        objects.push(o);
        const node = enter('object', { id: o.id, cls: rule.cls, rule: rule.name });
        nodeOf.set(o.id, node);
        attach?.(o.id);
        open.push(o);
        try {
            run(rule.body, o);
            // A name left out where it equals its pattern's expansion is that expansion.
            const pattern = derives.get(o);
            if (pattern && o.slots.name === undefined) {
                const nm = derivedName(g, rule, o.slots, pattern);
                if (nm !== undefined) o.slots.name = nm;
            }
        } catch (e) {
            recovered.add(o.id);
            throw e;
        } finally {
            open.pop();
            leave(node);
        }
        return o.id;
    };

    // Step C lane C1b: an expression, read by precedence climbing (§2.2 of docs/discovery/discovery_2026-11-04_textual_step_c.md).
    // Operators of equal precedence form one level, read left to right unless right-associative; an n-ary operator reads
    // its flat chain `a & b & c` into one object; a prefix operator is read where no operand precedes, its operand tighter
    // than itself and than the level it stands in. An operator object is created after its operator token, around the
    // operand read before it; a parenthesised operand is a `paren` node of the tree, and leaves no trace in the model.
    type Expr = Extract<GrammarNode, { t: 'expr' }>;
    interface Operand { readonly id: string; readonly node: Building }
    const exprOf = (name: string): Expr | undefined => {
        const r = rules.get(name);
        return r?.t === 'choice' && r.body.t === 'expr' ? r.body : undefined;
    };
    const symbolRole = (s: string): TokenRole => (/^\w/.test(s) ? 'keyword' : 'punctuation');
    /** A "-" glued to the number after it (C1b). */
    const isSign = (t: Token): boolean => {
        const d = peek(toks.indexOf(t) - p + 1);
        return t.k === 'P' && t.v === '-' && (d.k === 'INT' || d.k === 'FLOAT') && d.start === t.end && !d.v.startsWith('-');
    };
    const operatorObject = (cls: string): MutableObject => {
        const o: MutableObject = { id: `t${++counter}`, cls, slots: {} };
        objects.push(o);
        return o;
    };
    /** Reads one operand of `o` into an item node of `feat`, and stores it. */
    const operandOf = (e: Expr, o: MutableObject, feat: string, op: '=' | '+=', min: number): void => {
        const x = within('item', { feature: feat }, () => climb(e, min));
        store(o, feat, op, x.id);
        contained.add(x.id);
    };
    /** The object node of `o`, open, holding the operand read before it in an item node of `feat`. */
    const around = (o: MutableObject, feat: string, left: Operand): Building => {
        const siblings = cur().children;
        siblings.splice(siblings.lastIndexOf(left.node), 1);
        const node = enter('object', { id: o.id, cls: o.cls, rule: o.cls });
        node.children.push({ kind: 'item', start: left.node.start, end: left.node.end, children: [left.node], feature: feat, ...(left.node.empty ? { empty: true } : {}) });
        nodeOf.set(o.id, node);
        contained.add(left.id);
        return node;
    };
    /** Runs `fn` with `o` open, its node left and `o` recovered when it fails. */
    const reading = (o: MutableObject, node: Building, fn: () => void): Operand => {
        open.push(o);
        try {
            fn();
        } catch (err) {
            recovered.add(o.id);
            throw err;
        } finally {
            open.pop();
            leave(node);
        }
        return { id: o.id, node };
    };
    const climb = (e: Expr, min: number): Operand => {
        let left = unary(e, min);
        for (;;) {
            if (here()) offer(e.operators.filter(o => o.fixity !== 'prefix').map(o => tokenItem(o.symbol)));
            const op = e.operators.find(o => o.fixity !== 'prefix' && hit(peek(), word(o.symbol)));
            if (!op || op.precedence < min) return left;
            const o = operatorObject(op.cls);
            if (op.opAttr !== undefined && op.opValue !== undefined) o.slots[op.opAttr] = op.opValue;
            const [a, b] = op.operands;
            const node = around(o, a, left);
            if (op.fixity === 'nary') {
                o.slots[a] = [left.id];
                left = reading(o, node, () => {
                    while (hit(peek(), word(op.symbol))) {
                        take(symbolRole(op.symbol));
                        operandOf(e, o, a, '+=', op.precedence + 1);
                    }
                });
            } else {
                o.slots[a] = left.id;
                left = reading(o, node, () => {
                    take(symbolRole(op.symbol));
                    operandOf(e, o, b, '=', op.assoc === 'right' ? op.precedence : op.precedence + 1);
                });
            }
        }
    };
    const closeOf = (e: Expr): void => {
        if (here()) need([tokenItem(e.close)], hit(peek(), word(e.close)));
        if (hit(peek(), word(e.close))) take('punctuation');
        else repair(word(e.close), 'punctuation', t => t.k === 'EOF' || t.first || closesBody(t), true);
    };
    const unary = (e: Expr, min: number): Operand => {
        const t = peek();
        if (here()) need(itemsOf(e), canAt(e, t) || isSign(t));
        const pre = isSign(t) ? undefined : e.operators.find(o => o.fixity === 'prefix' && hit(t, word(o.symbol)));
        if (pre) {
            const o = operatorObject(pre.cls);
            if (pre.opAttr !== undefined && pre.opValue !== undefined) o.slots[pre.opAttr] = pre.opValue;
            const node = enter('object', { id: o.id, cls: o.cls, rule: o.cls });
            nodeOf.set(o.id, node);
            return reading(o, node, () => {
                take(symbolRole(pre.symbol));
                operandOf(e, o, pre.operands[0], '=', Math.max(pre.precedence + 1, min));
            });
        }
        const call = e.operators.find(o => o.call !== undefined && hit(t, word(o.call)));
        if (call) {
            const o = operatorObject(call.cls);
            const a = call.operands[0];
            o.slots[a] = [];
            const node = enter('object', { id: o.id, cls: o.cls, rule: o.cls });
            nodeOf.set(o.id, node);
            return reading(o, node, () => {
                take('class');
                if (here()) need([tokenItem(e.open)], hit(peek(), word(e.open)));
                expect(word(e.open), 'punctuation');
                if (here()) offer([tokenItem(e.close)]);
                if (!hit(peek(), word(e.close))) {
                    operandOf(e, o, a, '+=', -Infinity);
                    if (here()) offer([tokenItem(e.separator)]);
                    while (hit(peek(), word(e.separator))) {
                        take('punctuation');
                        operandOf(e, o, a, '+=', -Infinity);
                        if (here()) offer([tokenItem(e.separator)]);
                    }
                }
                closeOf(e);
            });
        }
        if (hit(t, word(e.open))) {
            return within('paren', {}, node => {
                take('punctuation');
                const inner = climb(e, -Infinity);
                closeOf(e);
                return { id: inner.id, node };
            });
        }
        const at = isSign(t) ? peek(1) : t;
        const primary = e.primaries.find(x => canAt(x, at));
        if (primary?.t !== 'rule') return fail(describeMatchers(first(e).set));
        const id = object(primary.name);
        return { id, node: nodeOf.get(id)! };
    };
    const expression = (e: Expr, attach?: (id: string) => void): string => {
        const x = climb(e, -Infinity);
        attach?.(x.id);
        return x.id;
    };

    const reference = (): RefSyntax => {
        const t = peek();
        if (hit(t, 'P:@')) {
            take('reference');
            const id = peek();
            if (id.k !== 'STR') fail(['a string, the id of an object outside the text']);
            take('reference');
            return { outer: id.v };
        }
        if (t.k === 'STR') { take('reference'); return { name: t.v }; }
        if (t.k !== 'ID') fail(['a reference (a name, a path, or @ and an id)']);
        if (!hit(peek(1), 'P:[')) { take('reference'); return { name: t.v }; }
        const segments: { f: string; index: number }[] = [];
        for (;;) {
            const f = expect('ID', 'reference').v;
            expect('P:[', 'punctuation');
            const index = Number(expect('INT', 'reference').v);
            expect('P:]', 'punctuation');
            segments.push({ f, index });
            if (!hit(peek(), 'P:.')) break;
            take('punctuation');
        }
        return { segments };
    };

    const value = (n: GrammarNode, o: MutableObject, feat: string): unknown => {
        const t = peek();
        if (here()) need(valueItems(n, feat), canAt(n, t) || ((n.t === 'tok' && (n.terminal === 'INT' || n.terminal === 'FLOAT')) && isSign(t)));
        switch (n.t) {
            case 'tok':
                // A "-" glued to the number after it is that number's sign, where the tokenizer left it out (C1b).
                if ((n.terminal === 'INT' || n.terminal === 'FLOAT') && isSign(t)) { take('value'); return -Number(take('value').v); }
                switch (n.terminal) {
                    case 'INT': if (t.k === 'INT') { take('value'); return Number(t.v); } return fail(['an integer']);
                    case 'FLOAT': if (t.k === 'INT' || t.k === 'FLOAT') { take('value'); return Number(t.v); } return fail(['a number']);
                    case 'BOOL': if (t.k === 'ID' && (t.v === 'true' || t.v === 'false')) { take('value'); return t.v === 'true'; } return fail(['"true"', '"false"']);
                    case 'STRING': if (t.k === 'STR') { take('value'); return t.v; } return fail(['a string']);
                    case 'NAME': if ((t.k === 'ID' && !isReserved(t)) || t.k === 'STR') { take(feat === 'name' ? 'name' : 'value'); return t.v; } return fail(['a name']);
                }
                return fail(['a value']);
            case 'lit': {
                const ls = literalsOf(n.rule);
                const l = t.k === 'ID' ? ls.find(x => applyCase(x, g.literalCase) === t.v) : undefined;
                if (l === undefined) return fail(ls.map(x => `"${applyCase(x, g.literalCase)}"`));
                take('literal');
                return l;
            }
            case 'xref':
                return within('ref', { feature: feat }, node => {
                    const syntax = reference();
                    return new PendingRef(n, o, feat, syntax, t, lastEnd(), node);
                });
            default: break;
        }
        throw new Error(`a ${n.t} node is not a value`);
    };

    /** A star, or an inline containment (an opt over a star): the item may start again. */
    const repeats = (n: GrammarNode): boolean => {
        if (n.t === 'star') return true;
        if (n.t !== 'opt' || n.item.t !== 'seq') return false;
        const inner = n.item.items.filter(x => x.t !== 'nl');
        return inner.length === 1 && inner[0].t === 'star';
    };
    const featureOf = (n: GrammarNode): string | undefined => (n.t === 'opt' || n.t === 'star' || n.t === 'assign' || n.t === 'list' ? n.feat : undefined);

    /**
     * Skips to the first token that can go on after an error at line `errLine`: it closes the frame, or it starts an item
     * of this frame or of an enclosing one on a later line. The skipped tokens are an error node with `message`.
     */
    const sync = (frame: Frame, errLine: number, message: string): void => {
        const opens = new Set((frame.open ?? (indent ? [INDENT_MARK] : g.style.blockOpen)).map(word));
        const closes = new Set((frame.close ?? (indent ? [DEDENT_MARK] : g.style.blockClose)).map(word));
        const err = enter('error', { message });
        try {
            let depth = 0;
            while (peek().k !== 'EOF') {
                const t = peek();
                const closing = [...closes].some(m => hit(t, m));
                if (depth === 0) {
                    if (closing && frame.close) return;
                    if (t.line > errLine && (frame.can(t) || (t.first && frames.some(f => f !== frame && f.can(t))))) return;
                }
                // Step A (b): inside a block being skipped, a line that starts an object is read, as an orphan.
                const rule = depth > 0 && t.first ? descentRule(t) : undefined;
                if (rule) {
                    const from = p;
                    const id = `t${counter + 1}`;
                    try {
                        object(rule);
                    } catch (e) {
                        if (!(e instanceof ParseFailure)) throw e;
                        record(e.error);
                    }
                    orphans.add(id);
                    for (let k = from; k < p && k < toks.length; k++) {
                        if ([...opens].some(m => hit(toks[k], m))) depth++;
                        else if ([...closes].some(m => hit(toks[k], m))) depth--;
                    }
                    if (depth < 0) depth = 0;
                    if (p === from) take();
                    continue;
                }
                if ([...opens].some(m => hit(t, m))) depth++;
                else if (closing && depth > 0) depth--;
                take();
            }
        } finally {
            leave(err);
            if (!err.children.length) cur().children.pop();
            breakAt = p;
        }
    };
    /** The object rule a token starts by its keyword, for the descent into a skipped block; none for a positional class. */
    const descentRules = g.rules.filter((r): r is ObjectRule => r.t === 'object');
    const descentRule = (t: Token): string | undefined =>
        descentRules.find(r => [...first(r.body).set].some(m => m.includes(':') && hit(t, m)))?.name;
    /** Skips the current token, where a turn of a loop read nothing. */
    const skipOne = (message: string): void => {
        if (peek().k === 'EOF') { p++; return; }
        within('error', { message }, () => take());
        breakAt = p;
    };

    const guarded = (frame: Frame, n: GrammarNode, o: MutableObject | undefined): void => {
        try {
            run(n, o);
        } catch (e) {
            if (!(e instanceof ParseFailure)) throw e;
            record(e.error);
            const cur = owner();
            if (cur) recovered.add(cur.id);
            sync(frame, e.error.line, e.error.message);
        }
    };

    const block = (n: Extract<GrammarNode, { t: 'block' }>, o: MutableObject): void => within('block', { closed: false }, b => {
        const items = n.items;
        const nullableAll = items.every(x => first(x).nullable);
        if (here()) need(itemsOf(n), hit(peek(), word(n.open[0])) || (emptyOk(n) && hit(peek(), word(n.empty[0]))));
        // D2a: the cursor inside an empty form of the block's own tokens (`is end module`, D10), between its open and its close.
        const opens = n.open.length;
        if (cursorAt !== undefined && !settled && nullableAll && opens > 0 && n.empty.length > opens && n.open.every((s, k) => s === n.empty[k])
            && n.empty.every((s, k) => hit(peek(k), word(s))) && peek(opens).start === cursorAt) {
            offer([...items.flatMap(x => itemsOf(x)), blockItem('close', n.empty.slice(opens))]);
        }
        if (n.empty.length && n.empty.every((s, k) => hit(peek(k), word(s)))) {
            if (nullableAll) { unread(items, o); for (const _ of n.empty) take('punctuation'); b.closed = true; return; }
            // P-2026-12-08-2216: an empty body where only required parts are mandatory misses them; it is read as empty.
            const mandatory = items.filter(x => !first(x).nullable);
            if (mandatory.every(requiredPart)) {
                record(errorAt(peek(), missingPart(mandatory[0], o)));
                recovered.add(o.id);
                for (const _ of n.empty) take('punctuation');
                b.closed = true;
                return;
            }
            fail(describeMatchers(first({ t: 'seq', items }).set));
        }
        const opener = peek();
        if (!n.open.every((s, k) => hit(peek(k), word(s)))) {
            // Step A (a): a missing open before an item of the block, a missing empty block before what follows the object.
            const t = peek();
            const message = `expected ${either(describeMatchers([word(n.open[0])]))}; found ${describeToken(t)}`;
            if (indent) {
                // C3b: an indented body is the lines under the head; with none, its mandatory items are missing.
                record(errorAt(t, message));
                recovered.add(o.id);
                within('error', { message }, () => undefined);
                return;
            }
            if (t.k !== 'EOF' && items.some(x => canAt(x, t))) {
                record(withFix(errorAt(t, message), inserted(n.open)));
                recovered.add(o.id);
                within('error', { message }, () => undefined);
            } else if (n.empty.length && nullableAll && (t.k === 'EOF' || (t.first && frames.some(f => f.can(t))) || closesBody(t))) {
                record(withFix(errorAt(t, message), inserted(n.empty)));
                recovered.add(o.id);
                within('error', { message }, () => undefined);
                return;
            } else if (n.open.length === 1 && t.k !== 'EOF' && hit(peek(1), word(n.open[0])) && peek(1).line === t.line) {
                record(errorAt(t, message));
                recovered.add(o.id);
                within('error', { message }, () => take());
                take('punctuation');
            } else for (const s of n.open) expect(word(s), 'punctuation');
        } else for (const s of n.open) expect(word(s), 'punctuation');
        const isClose = (): boolean => n.close.every((s, k) => hit(peek(k), word(s)));
        const bodyFrom = p;
        /** D10: how many words of a multi-word close stand just before the cursor, skipped, not read as anything else. */
        const begun = (): number => {
            for (let m = n.close.length - 1; m > 0; m--) {
                if (p - m >= bodyFrom && n.close.slice(0, m).every((s, k) => hit(toks[p - m + k], word(s)) && toks[p - m + k].role === undefined)) return m;
            }
            return 0;
        };
        const frame: Frame = { can: t => items.some(x => canAt(x, t)), close: n.close, open: n.open };
        const enclosing = frames.slice();
        const since = objects.length;
        frames.push(frame);
        try {
            let i = 0;
            let stuck = -1;
            for (;;) {
                // D2a: what may stand here, before the close and the end-of-text branch decide (F3, F4).
                if (here()) {
                    const m = begun();
                    if (m) need([blockItem('close', n.close.slice(m))], false);
                    else {
                        const next: GrammarNode[] = [];
                        for (const x of items.slice(i)) { next.push(x); if (!first(x).nullable) break; }
                        const all = next.length === items.length - i && next.every(x => first(x).nullable);
                        need([...next.flatMap(x => itemsOf(x)), ...(all ? [blockItem('close', n.close)] : [])], isClose() || next.some(x => can(x)));
                    }
                }
                if (isClose()) break;
                // Every turn reads a token or ends the body; a turn that did neither skips one, so the loop always ends.
                if (p === stuck) { skipOne(errors[errors.length - 1]?.message ?? ''); continue; }
                stuck = p;
                const t = peek();
                let j = i;
                while (j < items.length && !can(items[j]) && first(items[j]).nullable) j++;
                // P-2026-12-08-2216: a required part that does not start here, before an item that does, is missing.
                if (j < items.length && requiredPart(items[j]) && !can(items[j]) && items.slice(j + 1).some(x => can(x))) {
                    guarded(frame, items[j], o);
                    i = j + 1;
                    stuck = -1;
                    continue;
                }
                if (j < items.length && can(items[j])) {
                    guarded(frame, items[j], o);
                    i = repeats(items[j]) ? j : j + 1;
                    continue;
                }
                const k = items.findIndex(x => can(x));
                if (k >= 0) {
                    const f = featureOf(items[k]);
                    const twice = f !== undefined && o.slots[f] !== undefined;
                    const after = featureOf(items[i - 1] ?? items[0]);
                    const e = errorAt(t, twice
                        ? (items[k].t === 'assign' ? `"${f}" holds one object only` : `"${f}" is given twice`)
                        : `"${f}" must come before "${after}"`);
                    record(e);
                    recovered.add(o.id);
                    if (twice) sync(frame, t.line, e.message);
                    else guarded(frame, items[k], o);
                    continue;
                }
                if (t.k === 'EOF' || (t.first && enclosing.some(f => f.can(t)))) {
                    // A block with no open (B3a's prefixed head, D8) is named by its class.
                    const opened = n.open.length ? n.open.map(shownToken).join(' ') : `body of ${o.cls}`;
                    record(withFix(errorAt(t, `expected ${n.close.map(shownToken).join(' ')} to close the ${opened} at ${opener.line}:${opener.col}; found ${describeToken(t)}`),
                        inserted(n.close, false, `\n${headIndent(o)}`)));
                    unclosed.add(o.id);
                    for (const x of objects.slice(since)) unclosed.add(x.id);
                    return;
                }
                const expected = describeMatchers(items.slice(i, j + 1).flatMap(x => [...first(x).set]));
                const e = errorAt(t, `expected ${either([...expected, ...(j === items.length ? [n.close.map(shownToken).join(' ')] : [])])}; found ${describeToken(t)}`);
                record(e);
                recovered.add(o.id);
                sync(frame, t.line, e.message);
            }
            const missing = items.slice(i).find(x => !first(x).nullable);
            if (missing) {
                record(errorAt(peek(), requiredPart(missing) ? missingPart(missing, o) : `expected ${either(describeMatchers(first(missing).set))}; found ${describeToken(peek())}`));
                recovered.add(o.id);
            } else unread(items, o);
            for (const _ of n.close) take('punctuation');
            b.closed = true;
        } finally {
            frames.pop();
        }
    });

    /** An item node for a value of `feat`, unless the current node is one already, or a list of it. */
    const itemFor = <T>(feat: string, fn: () => T): T => {
        const c = cur();
        if ((c.kind === 'item' || c.kind === 'list') && c.feature === feat) return fn();
        return within('item', { feature: feat }, fn);
    };

    /**
     * P-2026-12-16-1708: a separated repetition, `item {sep item}`, decided on the separator. Taken, an item follows: when
     * none starts there (`; end`) the error is the ordinary one at that token and what follows is read on; a doubled
     * separator is one error at the second, skipped. An item that starts where the separator is missing is one error at
     * it, the separator its fix, and the item is read.
     */
    const separated = (n: Extract<GrammarNode, { t: 'star' }>, o: MutableObject | undefined): void => {
        const text = n.separator ?? '';
        const sep = word(text);
        const flag = (t: Token, message: string, fix?: readonly TextFix[]): void => {
            record(withFix(errorAt(t, message), fix));
            const ow = owner();
            if (ow) recovered.add(ow.id);
        };
        const noItem = (): string => `expected ${either(describeMatchers([...first(n.item).set]))}; found ${describeToken(peek())}`;
        // A word of the grammar starts an item only as itself (`if`), never as a name (`end`, `until`, `else`).
        const starts = (): boolean => [...first(n.item).set].some(m => hit(peek(), m) && !(m === 'ID' && (isReserved(peek()) || literalWords.has(peek().v))));
        if (here() && lineOk()) offer(itemsOf(n.item));
        if (!starts() || !lineOk()) return;
        for (;;) {
            const before = p;
            if (n.feat !== undefined) within('item', { feature: n.feat }, () => run(n.item, o));
            else run(n.item, o);
            if (p === before) return;
            if (here()) offer([tokenItem(text, n.feat)]);
            if (hit(peek(), sep)) {
                take('punctuation');
                while (hit(peek(), sep)) {
                    const message = noItem();
                    flag(peek(), message);
                    within('error', { message }, () => take());
                }
                if (here()) offer(itemsOf(n.item));
                if (starts()) continue;
                const message = noItem();
                flag(peek(), message);
                within('error', { message }, () => undefined);
                return;
            }
            if (peek().k !== 'EOF' && starts() && lineOk() && !closesBody(peek())) {
                const message = `expected ${either(describeMatchers([sep]))}; found ${describeToken(peek())}`;
                flag(peek(), message, inserted([text], !/^\w/.test(text)));
                within('error', { message }, () => undefined);
                continue;
            }
            return;
        }
    };

    const run = (n: GrammarNode, o: MutableObject | undefined): void => {
        switch (n.t) {
            case 'seq':
                n.items.forEach((x, i) => {
                    if ((x.t === 'kw' || x.t === 'p') && here()) need(itemsOf(x), hit(peek(), word(x.text)));
                    // A class keyword is never inferred (step A, decision 2): its object is predicted by it.
                    if ((x.t === 'kw' || x.t === 'p') && !classKeywords.has(x) && !hit(peek(), word(x.text))) {
                        repair(word(x.text), x.t === 'kw' ? 'keyword' : 'punctuation', t => followsIn(n.items.slice(i + 1), t));
                    } else run(x, o);
                });
                return;
            case 'opt':
                if (requiredPart(n)) {
                    // P-2026-12-08-2216: a required part is read when it starts here; otherwise it is missing, an error
                    // that names the feature, and the rest of the object is read on.
                    if (here() && lineOk()) need(itemsOf(n.item), can(n.item));
                    if (can(n.item) && lineOk()) {
                        const before = errors.length;
                        within('item', { feature: n.feat }, () => run(n.item, o));
                        // P-2026-12-13-1942: a part whose item may be empty, read with fewer values than its lower bound
                        // (one item of a 2..* repetition). Not a list: `vals []` of a 1..* list still reads clean.
                        if (o) { judge(o, n); if (errors.length === before && first(n.item).nullable) fewer(n, o); }
                        return;
                    }
                    const message = missingPart(n, o);
                    record(errorAt(peek(), message));
                    if (o) { recovered.add(o.id); judge(o, n); }
                    within('error', { message }, () => undefined);
                    return;
                }
                if (here() && lineOk()) offer(itemsOf(n.item));
                if (can(n.item) && lineOk()) within('item', { feature: n.feat }, () => run(n.item, o));
                else if (n.derive && o) derives.set(o, n.derive);
                return;
            case 'star':
                if (n.separator !== undefined) { separated(n, o); return; }
                if (here() && lineOk()) offer(itemsOf(n.item));
                while (can(n.item) && lineOk()) {
                    const before = p;
                    if (n.feat !== undefined) within('item', { feature: n.feat }, () => run(n.item, o));
                    else run(n.item, o);
                    if (p === before) return;
                    if (here() && lineOk()) offer(itemsOf(n.item));
                }
                return;
            case 'alt': {
                const a = n.alts.find(can);
                if (here()) need(itemsOf(n), !!a);
                if (!a) fail(describeMatchers(first(n).set));
                else run(a, o);
                return;
            }
            case 'kw': expect(word(n.text), classKeywords.has(n) ? 'class' : 'keyword'); return;
            case 'p': expect(word(n.text), 'punctuation'); return;
            case 'nl': breakAt = p; return;
            case 'rule': object(n.name); return;
            case 'assign': {
                if (!o) throw new Error('an assignment outside an object');
                if (n.item.t === 'rule') {
                    const container = o;
                    const name = n.item.name;
                    itemFor(n.feat, () => object(name, id => { store(container, n.feat, n.op, id); contained.add(id); }));
                } else {
                    const item = n.item;
                    itemFor(n.feat, () => store(o, n.feat, n.op, value(item, o, n.feat)));
                }
                return;
            }
            case 'list': {
                if (!o) throw new Error('a list outside an object');
                within('list', { feature: n.feat }, () => {
                    const after = (): void => { if (here()) need([tokenItem(n.separator, n.feat), tokenItem(n.close, n.feat)], hit(peek(), word(n.separator)) || hit(peek(), word(n.close))); };
                    if (here()) need([tokenItem(n.open, n.feat)], hit(peek(), word(n.open)));
                    if (!hit(peek(), word(n.open))) repair(word(n.open), 'punctuation', t => canAt(n.item, t) || hit(t, word(n.close)));
                    else take('punctuation');
                    if (!Array.isArray(o.slots[n.feat])) o.slots[n.feat] = [];
                    if (here()) offer([tokenItem(n.close, n.feat)]);
                    if (hit(peek(), word(n.close))) { take('punctuation'); return; }
                    run(n.item, o);
                    after();
                    while (hit(peek(), word(n.separator))) { take('punctuation'); run(n.item, o); after(); }
                    // A list left open at the end of its line is closed there.
                    if (!hit(peek(), word(n.close))) repair(word(n.close), 'punctuation', t => t.k === 'EOF' || t.first || closesBody(t), true);
                    else take('punctuation');
                });
                return;
            }
            case 'block':
                if (!o) throw new Error('a block outside an object');
                // C3b: an indented body left out is an empty one, and leaves no node, as the printer prints none.
                if (indent && !hit(peek(), word(n.open[0])) && first(n).nullable) { if (here()) offer(itemsOf(n)); unread(n.items, o); return; }
                block(n, o);
                return;
            case 'tok': case 'xref': case 'lit': throw new Error(`a ${n.t} node outside an assignment`);
        }
    };

    // The top level: any number of objects of the concrete classes (R-TXT-24 (a)).
    const top = model.body.t === 'star' ? model.body.item : model.body;
    const topFrame: Frame = { can: t => canAt(top, t) };
    frames.push(topFrame);
    for (;;) {
        if (here()) offer(itemsOf(top));
        if (peek().k === 'EOF') break;
        const t = peek();
        if (can(top)) { guarded(topFrame, top, undefined); continue; }
        const e = errorAt(t, `expected ${either(describeMatchers(first(top).set))}; found ${describeToken(t)}`);
        record(e);
        sync(topFrame, t.line, e.message);
        if (peek() === t) skipOne(e.message);
    }
    root.children.push(toks[toks.length - 1]);
    seal(root);

    const where = (id: string): string => {
        const n = nodeOf.get(id);
        const at = n ? toks.find(t => t.start === n.start) : undefined;
        return at ? `${at.line}:${at.col}` : id;
    };
    const refs: ParsedRef[] = [];
    const keep = new Set((options.keep ?? []).map(k => `${k.start}:${k.end}:${k.text}`));
    const syntaxCount = errors.length;
    // An orphan's container is unknown: it is no top-level object, and a path never starts at it.
    resolve(g, objects, new Set([...contained, ...orphans]), errors, recovered, where, r => {
        const tokenText = text.slice(r.at.start, r.endAt);
        return { start: r.at.start, end: r.endAt, text: tokenText, kept: keep.has(`${r.at.start}:${r.endAt}:${tokenText}`) };
    }, refs, options.fixes === true);

    // The lists of the result, derived from the tree: the object nodes in text order, their spans, their states.
    const byId = new Map(objects.map(o => [o.id, o]));
    const objectNodes: Building[] = [];
    const finish = (n: Building): void => {
        delete n.empty;
        if (n.kind === 'object') {
            objectNodes.push(n);
            n.state = recovered.has(n.id!) ? 'partial' : unclosed.has(n.id!) ? 'unclosed' : 'complete';
            if (orphans.has(n.id!)) n.orphan = true;
        }
        for (const c of n.children) if (c.kind !== 'token') finish(c);
    };
    finish(root);
    root.tokens = toks;
    const spans = objectNodes.map(n => ({ id: n.id!, start: n.start, end: n.end }));
    const isRecovered = (n: Building): boolean => n.state !== 'complete' || !!n.orphan;
    // Two tiers (step A): the syntax errors first; after one, a reference error may follow from it, and is a warning.
    const byStart = (a: TextParseError, b: TextParseError): number => a.start - b.start;
    // D3a (3), report §4.3: a word where the parse expected a keyword, a style token or a literal near it (the expected set
    // of D2a at that word, from a second parse under a cursor) is that word misspelled; the fix writes the near one in its
    // place, nearest first.
    const misspelt = (e: TextParseError): TextParseError => {
        if (!options.fixes || e.fix || !e.message.startsWith('expected ')) return e;
        const t = toks.find(x => x.start === e.start);
        if (!t || t.k !== 'ID') return e;
        const at = parseText(text, g, { cursor: t.start, ...(options.keep ? { keep: options.keep } : {}) }).expected ?? [];
        // One token for one token: the first word of a multi-word open or close; the rest, when missing, is an error of its own.
        const words = at.flatMap(x => (x.kind === 'lit' ? [x.matcher.slice(3)] : (x.kind === 'kw' || x.kind === 'block') && x.words?.length ? [x.words[0]] : []));
        const near = [...new Set(words)].filter(w => /^\w/.test(w) && w !== t.v)
            .map(w => ({ w, d: editDistance(t.v.toLowerCase(), w.toLowerCase()) })).filter(x => x.d <= nearBound(t.v)).sort((a, b) => a.d - b.d);
        return near.length ? { ...e, fix: near.map(({ w }) => ({ title: `replace with "${w}"`, start: t.start, end: t.end, text: w })) } : e;
    };
    const syntax = errors.slice(0, syntaxCount).sort(byStart).map(misspelt);
    const linked = errors.slice(syntaxCount).sort(byStart);
    const cause = syntax[0];
    const tiers = [...syntax, ...(cause ? linked.map(e => ({ ...e, message: `${e.message} (may follow from the error at ${cause.line}:${cause.col})`, secondary: true as const, severity: 'warning' as const })) : linked)];
    return {
        objects: objectNodes.map(n => byId.get(n.id!)!), errors: tiers, recovered: objectNodes.filter(isRecovered).map(n => n.id!), spans, refs,
        unclosed: objectNodes.filter(n => n.state === 'unclosed').map(n => n.id!),
        tree: root as unknown as TextNode,
        ...(cursorAt === undefined ? {} : { expected: [...expected.values()] }),
    };
}

/** D3a: the edit distance of two words (insertions, deletions, substitutions, one each). */
function editDistance(a: string, b: string): number {
    let row = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
        const next = [i];
        for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        row = next;
    }
    return row[b.length];
}
/** D3a: how far a near word may be from the one written, case aside: one edit for a word of three letters or fewer, else two. */
const nearBound = (s: string): number => (s.length <= 3 ? 1 : 2);

/**
 * Test-only (#205): the objects the reference resolution of `parseText` examines, by name and at a path's head, summed
 * over every reference. A load-independent measure of its growth; nothing in the parser reads it.
 */
export const parserNameLookups = { count: 0 };

/** Resolves every reference left as a `PendingRef` in the slots: by name (R-TXT-4), else by path (R-TXT-11); an outer one (R-TXT-32) is kept as its id. */
function resolve(g: ConcreteGrammar, objects: readonly MutableObject[], contained: ReadonlySet<string>, errors: TextParseError[], recovered: Set<string>, where: (id: string) => string,
                 tokenOf: (r: PendingRef) => { readonly start: number; readonly end: number; readonly text: string; readonly kept: boolean }, refs: ParsedRef[], fixes = false): void {
    const byId = new Map(objects.map(o => [o.id, o]));
    const roots = objects.filter(o => !contained.has(o.id));
    const nameOf = (o: MutableObject): unknown => (g.objects[o.cls]?.named ? o.slots.name : undefined);
    // Linear resolution (step A): the objects by name and the roots by class, each list in text order, built once.
    const byName = new Map<unknown, MutableObject[]>();
    for (const o of objects) {
        const nm = nameOf(o);
        if (nm === undefined) continue;
        const list = byName.get(nm);
        if (list) list.push(o); else byName.set(nm, [o]);
    }
    const rootsOf = new Map<string, MutableObject[]>();
    for (const o of roots) {
        const list = rootsOf.get(o.cls);
        if (list) list.push(o); else rootsOf.set(o.cls, [o]);
    }

    const walk = (r: PendingRef): MutableObject | string => {
        const s = r.syntax;
        const targets = r.node.targets;
        if (s.name !== undefined) {
            const candidates = byName.get(s.name) ?? [];
            parserNameLookups.count += candidates.length;
            const found = candidates.filter(x => targets.includes(x.cls));
            if (found.length === 1) return found[0];
            if (found.length > 1) {
                const at = found.map(x => where(x.id)).join(', ');
                return `"${s.name}" is ambiguous: ${found.length} objects of type ${r.node.type} carry that name (${at}); write a path`;
            }
            return `no object of type ${r.node.type} is named "${s.name}"`;
        }
        return follow(s.segments ?? []);
    };
    // R-TXT-28: a path's first word is the printed keyword of a class the top level admits (printer.ts `pathKeyword`).
    const rulesByName = new Map(g.rules.map(r => [r.name, r]));
    const classesOf = (n: GrammarNode, seen: Set<string>): string[] => {
        switch (n.t) {
            case 'seq': return n.items.flatMap(x => classesOf(x, seen));
            case 'star': return classesOf(n.item, seen);
            case 'alt': return n.alts.flatMap(x => classesOf(x, seen));
            case 'rule': {
                if (seen.has(n.name)) return [];
                seen.add(n.name);
                const r = rulesByName.get(n.name);
                return r?.t === 'object' ? [r.cls] : r?.t === 'choice' ? classesOf(r.body, seen) : [];
            }
            default: return [];
        }
    };
    const model = g.rules.find(r => r.t === 'model');
    const topClasses = model ? [...new Set(classesOf(model.body, new Set()))] : [];
    const follow = (segments: readonly { readonly f: string; readonly index: number }[]): MutableObject | string => {
        const [head, ...rest] = segments;
        const named = topClasses.filter(c => pathKeyword(g, c) === head.f);
        // Two classes with one keyword at the top level are refused by the style check (distinct-classes); never pick one.
        if (named.length > 1) return `the path keyword "${head.f}" names ${named.length} classes: ${named.join(', ')}`;
        const cls = named[0];
        if (cls === undefined) {
            const renamed = topClasses.find(c => applyCase(c, g.classCase) === head.f || c === head.f);
            if (renamed !== undefined) return `a path starts with a class keyword: ${renamed} is written "${pathKeyword(g, renamed)}"`;
            return `a path starts with a class: there is no class "${head.f}"`;
        }
        const tops = rootsOf.get(cls) ?? [];
        parserNameLookups.count += tops.length;
        if (!tops[head.index]) return `there is no top-level ${head.f}[${head.index}]: the text has ${tops.length}`;
        let cur: MutableObject = tops[head.index];
        for (const seg of rest) {
            // R-TXT-29: a later segment is a containment's printed keyword (printer.ts `featureKeyword`); two containments
            // with one keyword are refused by the style check (distinct-features), and never resolved to one of them.
            const cls = cur.cls;
            const containments = (g.objects[cls]?.features ?? []).filter(x => x.kind === 'containment');
            const keyed = containments.filter(x => featureKeyword(g, cls, x.name) === seg.f);
            if (keyed.length > 1) return `the path keyword "${seg.f}" names ${keyed.length} containments of ${cls}: ${keyed.map(x => x.name).join(', ')}`;
            const f: TextFeature | undefined = keyed[0];
            if (!f) {
                const renamed = containments.find(x => x.name === seg.f);
                if (renamed) return `a path segment is a feature keyword: ${renamed.owner}.${renamed.name} is written "${featureKeyword(g, cls, renamed.name)}"`;
                return `${cls} has no containment "${seg.f}"`;
            }
            const v: unknown = cur.slots[f.name];
            const id: unknown = f.many ? (Array.isArray(v) ? v[seg.index] : undefined) : seg.index === 0 ? v : undefined;
            if (!f.many && seg.index !== 0) return `"${seg.f}" holds one object: write ${seg.f}[0]`;
            const next: MutableObject | undefined = typeof id === 'string' ? byId.get(id) : undefined;
            if (!next) return `${seg.f}[${seg.index}] names no object`;
            cur = next;
        }
        return cur;
    };
    // D3a (2), report §4.3, decision D3: the objects of the targets named near a name that names none of them, or the
    // ones an ambiguous name names, each written as the printer writes it (the name when unique, else the path), nearest
    // first, then in text order. Built only for a name that fails, with fixes asked.
    let naming: TextNaming | undefined;
    const nearNames = (r: PendingRef, written: string): readonly TextFix[] | undefined => {
        const targets = r.node.targets;
        const near: { readonly d: number; readonly o: MutableObject }[] = [];
        for (const [nm, list] of byName) {
            if (typeof nm !== 'string') continue;
            const d = editDistance(written.toLowerCase(), nm.toLowerCase());
            if (d <= nearBound(written)) for (const o of list) if (targets.includes(o.cls)) near.push({ d, o });
        }
        if (!near.length) return undefined;
        naming ??= textNaming(g, objects);
        const texts = [...new Set(near.sort((a, b) => a.d - b.d).map(x => naming!.ref(targets, x.o)))];
        return texts.map(t => ({ title: `replace with "${t}"`, start: r.at.start, end: r.endAt, text: t }));
    };
    const pushRef = (r: PendingRef, x: ParsedRef): void => {
        refs.push(x);
        if (r.tree) r.tree.ref = x;
    };
    const fix = (r: PendingRef): string | OuterRef | undefined => {
        const tok = tokenOf(r);
        const token = { owner: r.owner.id, feature: r.feat, start: tok.start, end: tok.end, text: tok.text };
        if (r.syntax.outer !== undefined) {
            const outer: OuterRef = { outer: r.syntax.outer };
            pushRef(r, { ...token, outer: true, to: outer });
            return outer;
        }
        const t = walk(r);
        let message: string | undefined;
        if (typeof t === 'string') message = t;
        else if (!r.node.targets.includes(t.cls)) message = `"${r.feat}" expects ${r.node.type}; the reference names a ${t.cls}`;
        if (message === undefined && typeof t !== 'string') {
            pushRef(r, { ...token, outer: false, to: t.id });
            return t.id;
        }
        const fix = fixes && r.syntax.name !== undefined ? nearNames(r, r.syntax.name) : undefined;
        const error: TextParseError = { line: r.at.line, col: r.at.col, start: r.at.start, end: r.endAt, message: message ?? '', ...(fix ? { fix } : {}) };
        pushRef(r, { ...token, outer: false, error });
        // R-TXT-35: a token the user did not retype is the diff's to keep or refuse; out of the slot, it is no error here.
        if (tok.kept) return undefined;
        errors.push(error);
        recovered.add(r.owner.id);
        return undefined;
    };
    for (const o of objects) {
        for (const [k, v] of Object.entries(o.slots)) {
            if (v instanceof PendingRef) {
                const id = fix(v);
                if (id === undefined) delete o.slots[k];
                else o.slots[k] = id;
            } else if (Array.isArray(v) && v.some(x => x instanceof PendingRef)) {
                o.slots[k] = v.map(x => (x instanceof PendingRef ? fix(x) : x)).filter(x => x !== undefined);
            }
        }
    }
}
