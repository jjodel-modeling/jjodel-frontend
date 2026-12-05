/**
 * EBNF import, lane c1 (P-2026-12-04-0125; R-TXT-60, R-TXT-64, R-TXT-65): a recursive-descent parser for exactly the
 * dialect `concreteGrammarEbnfSpans` prints, from the text to an AST that keeps every node's source span. The AST says
 * what the text says and no more: a quoted literal is a keyword or a punctuation token alike, a name is an object, choice
 * or enumeration rule alike, a block is a plain sequence of literals; recognizing them needs the rule table and the style,
 * and is lane c's (docs/discovery/discovery_2026-12-04_ebnf_parser.md). Only the list has a shape of its own.
 *
 * Pure: no dispatch, no store, no UI. Errors are values (`issues`), the parser never throws.
 */

import type { OperatorFixity } from './annotations';
import type { ConcreteTerminal } from './concreteGrammar';
import type { FeatureBounds } from './metamodel';

/** Offsets into the parsed text, `end` exclusive. */
export interface EbnfSpan {
    readonly start: number;
    readonly end: number;
}

/**
 * What a comment of the fixed vocabulary says: the declared type and bounds of a feature (R-TXT-61, R-TXT-62), an
 * operator's class, fixity, associativity and precedence, an operator's call form, the pattern of a derived name; the
 * direct supertypes of a rule's class, after its `;`, and an abstract class the text has no choice rule for, on a line
 * of its own, with its supertypes and its own features' names (R-TXT-68). Any other comment is `text`, kept and ignored.
 */
export type EbnfAttachment =
    | { readonly k: 'feature'; readonly type?: string; readonly bounds?: FeatureBounds }
    /** `operands`: R-TXT-69, the operands whose bounds the comment names, in its order; set only when it names some. */
    | { readonly k: 'operator'; readonly cls: string; readonly fixity: OperatorFixity; readonly assoc?: 'left' | 'right'; readonly precedence: number; readonly operands?: readonly EbnfOperandBounds[] }
    | { readonly k: 'call'; readonly cls: string }
    | { readonly k: 'elseName'; readonly pattern: string }
    | { readonly k: 'extends'; readonly supers: readonly string[] }
    | { readonly k: 'abstract'; readonly cls: string; readonly supers: readonly string[]; readonly own: readonly string[] }
    | { readonly k: 'text' };

/** An operand entry of an operator comment, `, lhs 0..1` (R-TXT-69). */
export interface EbnfOperandBounds {
    readonly name: string;
    readonly bounds: FeatureBounds;
}

/** A comment `(*text*)`: `text` is its payload verbatim, spaces included; `span` covers the delimiters. */
export interface EbnfComment {
    readonly text: string;
    readonly span: EbnfSpan;
    readonly attachment: EbnfAttachment;
}

/**
 * `comments`: the comments that follow the node, in text order. A comment attaches to the element it follows; an
 * operator or call-form comment that closes an alternative of several elements attaches to that alternative's `seq`.
 */
interface NodeBase {
    readonly span: EbnfSpan;
    readonly comments?: readonly EbnfComment[];
}

export type EbnfQuoted = NodeBase & { readonly t: 'quoted'; readonly text: string };

export type EbnfNode =
    | NodeBase & { readonly t: 'seq'; readonly items: readonly EbnfNode[] }
    | NodeBase & { readonly t: 'alt'; readonly alts: readonly EbnfNode[] }
    | NodeBase & { readonly t: 'opt'; readonly item: EbnfNode }
    | NodeBase & { readonly t: 'star'; readonly item: EbnfNode }
    /** An explicit `( x )` that is not a list: a sequence inside a sequence prints without them, so they are kept. */
    | NodeBase & { readonly t: 'group'; readonly item: EbnfNode }
    /** A quoted literal, a `kw` or a `p` of the grammar; `text` between the quotes. */
    | EbnfQuoted
    | NodeBase & { readonly t: 'tok'; readonly terminal: ConcreteTerminal }
    /** `REF`. */
    | NodeBase & { readonly t: 'xref' }
    /** A rule name: an object, a choice or an enumeration rule. */
    | NodeBase & { readonly t: 'rule'; readonly name: string }
    | NodeBase & { readonly t: 'assign'; readonly feat: string; readonly op: '=' | '+='; readonly item: EbnfNode }
    /** `(open [item {separator again}] close)`, `item` and `again` printing alike and with no comment. */
    | NodeBase & { readonly t: 'list'; readonly open: EbnfQuoted; readonly separator: EbnfQuoted; readonly close: EbnfQuoted; readonly item: EbnfNode; readonly again: EbnfNode };

/**
 * `Name ::= body ;`; `multiline`: an expression rule, one alternative per line. `comments`: those on the line of its
 * `;`, after it, in text order (R-TXT-68: the `extends` of its class); `span` stops at the `;`.
 */
export interface EbnfRule {
    readonly name: string;
    readonly nameSpan: EbnfSpan;
    readonly body: EbnfNode;
    readonly multiline: boolean;
    readonly span: EbnfSpan;
    readonly comments?: readonly EbnfComment[];
}

/** A top-level item: a rule, or a comment-only line of an abstract class (R-TXT-68). */
export type EbnfItem = EbnfRule | EbnfComment;

export const isEbnfRule = (x: EbnfItem): x is EbnfRule => 'body' in x;

export type EbnfIssueCode = 'duplicate-rule' | 'literal' | 'comment' | 'terminal-rule' | 'syntax';

/** A located refusal: `line` and `column` from 1, `offset` into the text. */
export interface EbnfIssue {
    readonly code: EbnfIssueCode;
    readonly line: number;
    readonly column: number;
    readonly offset: number;
    readonly message: string;
}

export interface EbnfParse {
    readonly rules: readonly EbnfRule[];
    readonly issues: readonly EbnfIssue[];
    /** Every top-level item in text order, the rules of `rules` and the abstract-class lines; always set by `parseEbnf`. */
    readonly items?: readonly EbnfItem[];
}

const TERMINALS: readonly ConcreteTerminal[] = ['NAME', 'INT', 'FLOAT', 'BOOL', 'STRING'];
const IDENT_START = /[\p{L}_]/u;
const IDENT_PART = /[\p{L}\p{N}_]/u;

// ---- Comments of the fixed vocabulary ----------------------------------------------------------------------------

const ID = '[\\p{L}_][\\p{L}\\p{N}_]*';
const BOUNDS = /^(\d+)(?:\.\.(\d+|\*))?$/;
const IDENT = new RegExp(`^${ID}$`, 'u');
const CALL = new RegExp(`^(${ID}), call form$`, 'u');
/** R-TXT-69: the operand entries after the precedence, `, lhs 0..1`, none or more. */
const OPERANDS = `((?:, ${ID} \\d+(?:\\.\\.(?:\\d+|\\*))?)*)`;
const BINARY = new RegExp(`^(${ID}), binary, (left|right), precedence (-?\\d+)${OPERANDS}$`, 'u');
const UNARY_NARY = new RegExp(`^(${ID}), (n-ary|prefix), precedence (-?\\d+)${OPERANDS}$`, 'u');
const ELSE_NAME = /^else name = (.+)$/s;
const IDS = `${ID}(?:, ${ID})*`;
const EXTENDS = new RegExp(`^extends (${IDS})$`, 'u');
const ABSTRACT = new RegExp(`^abstract (${ID})(?: extends (${IDS}))?(?: : (${ID}(?: ${ID})*))?$`, 'u');

function boundsOf(s: string): FeatureBounds | undefined {
    const m = BOUNDS.exec(s);
    if (!m) return undefined;
    const lower = Number(m[1]);
    return { lower, upper: m[2] === undefined ? lower : m[2] === '*' ? -1 : Number(m[2]) };
}

/** The operand entries of an operator comment, `{ operands }` when there are some (R-TXT-69). */
function operandsOf(s: string): { operands?: readonly EbnfOperandBounds[] } {
    const operands = s.split(', ').slice(1).map(e => {
        const [name, b] = e.split(' ');
        return { name, bounds: boundsOf(b)! };
    });
    return operands.length ? { operands } : {};
}

/** The attachment of a payload as the printer writes it, ` X ` with one space each side; anything else is text. */
export function ebnfAttachment(payload: string): EbnfAttachment {
    const inner = /^ (.*) $/s.exec(payload)?.[1];
    if (inner === undefined || inner.trim() !== inner || inner === '') return { k: 'text' };
    const elseName = ELSE_NAME.exec(inner);
    if (elseName) return { k: 'elseName', pattern: elseName[1] };
    const call = CALL.exec(inner);
    if (call) return { k: 'call', cls: call[1] };
    const binary = BINARY.exec(inner);
    if (binary) return { k: 'operator', cls: binary[1], fixity: 'binary', assoc: binary[2] as 'left' | 'right', precedence: Number(binary[3]), ...operandsOf(binary[4]) };
    const other = UNARY_NARY.exec(inner);
    if (other) return { k: 'operator', cls: other[1], fixity: other[2] === 'n-ary' ? 'nary' : 'prefix', precedence: Number(other[3]), ...operandsOf(other[4]) };
    const parts = inner.split(' ');
    if (parts.length === 2 && IDENT.test(parts[0])) {
        const bounds = boundsOf(parts[1]);
        if (bounds) return { k: 'feature', type: parts[0], bounds };
    }
    if (parts.length === 1) {
        const bounds = boundsOf(parts[0]);
        if (bounds) return { k: 'feature', bounds };
        if (IDENT.test(parts[0])) return { k: 'feature', type: parts[0] };
    }
    // R-TXT-68, after the feature forms: `(* extends 1 *)` stays a reference typed `extends`.
    const ext = EXTENDS.exec(inner);
    if (ext) return { k: 'extends', supers: ext[1].split(', ') };
    const abs = ABSTRACT.exec(inner);
    if (abs) return { k: 'abstract', cls: abs[1], supers: abs[2]?.split(', ') ?? [], own: abs[3]?.split(' ') ?? [] };
    return { k: 'text' };
}

// ---- Tokens ------------------------------------------------------------------------------------------------------

type Punct = '::=' | ';' | '|' | '[' | ']' | '{' | '}' | '(' | ')' | '=' | '+=';
const PUNCTS: readonly Punct[] = ['::=', '+=', ';', '|', '[', ']', '{', '}', '(', ')', '='];

/** `bad`: a lexical error, already reported; the parser abandons the rule it falls in without a second issue. */
interface Token {
    readonly k: 'ident' | 'quoted' | 'comment' | 'punct' | 'bad' | 'eof';
    readonly text: string;
    readonly start: number;
    readonly end: number;
}

/** The dialect's form of each postfix repetition users bring from other notations (P-2026-12-04-1755). */
const POSTFIX_HINT: Readonly<Record<string, string>> = { '*': '`{ X }` for `X*`', '+': '`X { X }` for `X+`', '?': '`[ X ]` for `X?`' };

function lineStartsOf(text: string): number[] {
    const starts = [0];
    for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
    return starts;
}

class Located {
    private readonly starts: number[];
    readonly issues: EbnfIssue[] = [];
    constructor(text: string) { this.starts = lineStartsOf(text); }
    lineOf(offset: number): number {
        let lo = 0; let hi = this.starts.length - 1;
        while (lo < hi) {
            const mid = (lo + hi + 1) >> 1;
            if (this.starts[mid] <= offset) lo = mid; else hi = mid - 1;
        }
        return lo;
    }
    issue(code: EbnfIssueCode, offset: number, message: string): void {
        const line = this.lineOf(offset);
        this.issues.push({ code, line: line + 1, column: offset - this.starts[line] + 1, offset, message });
    }
}

function tokenize(text: string, at: Located): Token[] {
    const out: Token[] = [];
    const eolOf = (i: number): number => { const e = text.indexOf('\n', i); return e < 0 ? text.length : e; };
    /** The comment last closed and its line, to locate a payload that held `*)` at the comment, not at the stray. */
    let lastComment: { start: number; line: number } | undefined;
    /**
     * After a lexical error the rest of the line is not read: one issue per refusal. A rule ends at the end of a line, so
     * the line's closing ` ;` is kept as a token and the parser resumes at the next rule.
     */
    const skipLine = (from: number, start: number): number => {
        const eol = eolOf(from);
        out.push({ k: 'bad', text: text.slice(start, eol), start, end: eol });
        const semi = /\s;\s*$/.exec(text.slice(from, eol));
        if (semi) {
            const s = from + semi.index + semi[0].indexOf(';');
            out.push({ k: 'punct', text: ';', start: s, end: s + 1 });
        }
        return eol;
    };
    let i = 0;
    while (i < text.length) {
        const c = text[i];
        if (/\s/.test(c)) { i++; continue; }
        if (text.startsWith('(*', i)) {
            const close = text.indexOf('*)', i + 2);
            if (close < 0) {
                at.issue('comment', i, 'a comment that no `*)` closes');
                out.push({ k: 'bad', text: text.slice(i), start: i, end: text.length });
                break;
            }
            out.push({ k: 'comment', text: text.slice(i + 2, close), start: i, end: close + 2 });
            lastComment = { start: i, line: at.lineOf(i) };
            i = close + 2;
            continue;
        }
        if (text.startsWith('*)', i)) {
            const own = lastComment && lastComment.line === at.lineOf(i) ? lastComment.start : i;
            at.issue('comment', own, 'a comment payload containing `*)` cannot be delimited: the comment closes at its first `*)` (R-TXT-65)');
            i = skipLine(i + 2, i);
            continue;
        }
        if (c === '"') {
            const eol = eolOf(i);
            const close = text.indexOf('"', i + 1);
            if (close < 0 || close > eol) {
                at.issue('literal', i, 'a quoted literal that cannot be delimited: no closing quote on its line (R-TXT-65)');
                i = skipLine(i + 1, i);
                continue;
            }
            const next = text[close + 1];
            if (close === i + 1 || next === '"' || (next !== undefined && IDENT_PART.test(next))) {
                at.issue('literal', i, 'a quoted literal that cannot be delimited: a literal holding `"` is printed unescaped (R-TXT-65)');
                i = skipLine(close + 1, i);
                continue;
            }
            out.push({ k: 'quoted', text: text.slice(i + 1, close), start: i, end: close + 1 });
            i = close + 1;
            continue;
        }
        if (IDENT_START.test(c)) {
            let j = i + 1;
            while (j < text.length && IDENT_PART.test(text[j])) j++;
            out.push({ k: 'ident', text: text.slice(i, j), start: i, end: j });
            i = j;
            continue;
        }
        const p = PUNCTS.find(x => text.startsWith(x, i));
        if (p) {
            out.push({ k: 'punct', text: p, start: i, end: i + p.length });
            i += p.length;
            continue;
        }
        // P-2026-12-04-1755: a postfix repetition after an element is refused as before, with the dialect's form named.
        const prev = out[out.length - 1];
        const afterElement = !!prev && (prev.k === 'ident' || prev.k === 'quoted' || (prev.k === 'punct' && (prev.text === ']' || prev.text === '}' || prev.text === ')')));
        const hint = afterElement && POSTFIX_HINT[c] ? `: the dialect has no postfix \`${c}\`, write ${POSTFIX_HINT[c]}` : '';
        at.issue('syntax', i, text.startsWith('?=', i) ? 'the assignment `?=` is not part of the dialect: the printer never writes it (R-TXT-65)' : `unexpected character \`${c}\`${hint}`);
        i = skipLine(i + 1, i);
    }
    out.push({ k: 'eof', text: '', start: text.length, end: text.length });
    return out;
}

// ---- Parser ------------------------------------------------------------------------------------------------------

/** Abandons the rule being parsed; caught by `parseEbnf`, never out of it. */
class Stop {
    constructor(readonly reported: boolean) {}
}

const tokenText = (t: Token): string =>
    t.k === 'eof' ? 'the end of the text' : t.k === 'comment' ? 'a comment' : t.k === 'quoted' ? `"${t.text}"` : `\`${t.text}\``;

const withComments = <N extends EbnfNode>(n: N, cs: readonly EbnfComment[]): N => (cs.length ? { ...n, comments: [...(n.comments ?? []), ...cs] } : n);
const isTrailing = (c: EbnfComment): boolean => c.attachment.k === 'operator' || c.attachment.k === 'call';
const endOf = (n: EbnfNode): number => Math.max(n.span.end, ...(n.comments ?? []).map(c => c.span.end));

function childrenOf(n: EbnfNode): readonly EbnfNode[] {
    switch (n.t) {
        case 'seq': return n.items;
        case 'alt': return n.alts;
        case 'opt': case 'star': case 'group': case 'assign': return [n.item];
        case 'list': return [n.open, n.item, n.separator, n.again, n.close];
        default: return [];
    }
}

const hasComments = (n: EbnfNode): boolean => !!n.comments?.length || childrenOf(n).some(hasComments);

/** The list shape `("o" [x {"s" x}] "c")` inside a group, `x` twice alike and without comments; else undefined. */
function asList(inner: EbnfNode, span: EbnfSpan): EbnfNode | undefined {
    if (inner.t !== 'seq' || inner.items.length !== 3 || inner.comments) return undefined;
    const [open, body, close] = inner.items;
    if (open.t !== 'quoted' || close.t !== 'quoted' || body.t !== 'opt' || open.comments || close.comments || body.comments) return undefined;
    const b = body.item;
    if (b.t !== 'seq' || b.items.length !== 2 || b.comments) return undefined;
    const [item, rep] = b.items;
    if (rep.t !== 'star' || rep.comments || rep.item.t !== 'seq' || rep.item.items.length !== 2 || rep.item.comments) return undefined;
    const [separator, again] = rep.item.items;
    if (separator.t !== 'quoted' || separator.comments || hasComments(item) || hasComments(again)) return undefined;
    if (ebnfNodeText(item) !== ebnfNodeText(again)) return undefined;
    return { t: 'list', open, separator, close, item, again, span };
}

class Parser {
    private i = 0;
    constructor(private readonly toks: readonly Token[], private readonly text: string, private readonly at: Located) {}

    private get tok(): Token { return this.toks[this.i]; }
    private peek(k = 1): Token { return this.toks[Math.min(this.i + k, this.toks.length - 1)]; }
    private isPunct(p: Punct, t: Token = this.tok): boolean { return t.k === 'punct' && t.text === p; }
    private next(): Token { const t = this.tok; if (t.k !== 'eof') this.i++; return t; }

    private fail(what: string): never {
        const t = this.tok;
        if (t.k === 'bad') throw new Stop(true);
        this.at.issue('syntax', t.start, `expected ${what}, found ${tokenText(t)}`);
        throw new Stop(true);
    }

    private expect(p: Punct, what: string): Token {
        if (!this.isPunct(p)) this.fail(what);
        return this.next();
    }

    private startsItem(): boolean {
        const t = this.tok;
        if (t.k === 'quoted') return true;
        if (t.k === 'ident') return !this.isPunct('::=', this.peek());
        return t.k === 'punct' && (t.text === '[' || t.text === '{' || t.text === '(');
    }

    /** Skips the rest of a rule after an error, up to its `;` included and the comments on that line (R-TXT-68). */
    recover(): void {
        while (this.tok.k !== 'eof' && !this.isPunct(';')) this.next();
        if (!this.isPunct(';')) return;
        const line = this.at.lineOf(this.next().start);
        while (this.tok.k === 'comment' && this.at.lineOf(this.tok.start) === line) this.next();
    }

    grammar(): EbnfItem[] {
        const rules: EbnfItem[] = [];
        while (this.tok.k !== 'eof') {
            if (this.tok.k === 'comment') {
                const [c] = this.comments(1);
                // R-TXT-68: a comment-only line of an abstract class is a top-level item; any other comment is out of place.
                if (c.attachment.k === 'abstract') rules.push(c);
                else this.at.issue('syntax', c.span.start, 'a comment outside a rule body');
                continue;
            }
            try {
                rules.push(this.rule());
            } catch (e) {
                if (!(e instanceof Stop)) throw e;
                this.recover();
            }
        }
        return rules;
    }

    private rule(): EbnfRule {
        if (this.tok.k !== 'ident') this.fail('a rule name');
        const name = this.next();
        this.expect('::=', '`::=` after the rule name');
        const body = this.alts();
        if (!this.isPunct(';')) this.fail(`\`;\` at the end of rule ${name.text}`);
        const semi = this.next();
        const multiline = body.t === 'alt' && this.text.slice(body.span.start, endOf(body)).includes('\n');
        // R-TXT-68: the comments on the line of the `;` are the rule's.
        const line = this.at.lineOf(semi.start);
        let n = 0;
        while (this.peek(n).k === 'comment' && this.at.lineOf(this.peek(n).start) === line) n++;
        const comments = n ? this.comments(n) : [];
        return { name: name.text, nameSpan: { start: name.start, end: name.end }, body, multiline, span: { start: name.start, end: semi.end }, ...(comments.length ? { comments } : {}) };
    }

    private alts(): EbnfNode {
        const alts = [this.seq()];
        while (this.isPunct('|')) {
            this.next();
            alts.push(this.seq());
        }
        if (alts.length === 1) return alts[0];
        return { t: 'alt', alts, span: { start: alts[0].span.start, end: endOf(alts[alts.length - 1]) } };
    }

    /** The comments from here, at most `max`. */
    private comments(max = Infinity): EbnfComment[] {
        const out: EbnfComment[] = [];
        while (this.tok.k === 'comment' && out.length < max) {
            const t = this.next();
            out.push({ text: t.text, span: { start: t.start, end: t.end }, attachment: ebnfAttachment(t.text) });
        }
        return out;
    }

    private seq(): EbnfNode {
        const items: EbnfNode[] = [];
        const start = this.tok.start;
        if (this.tok.k === 'comment') {
            this.at.issue('syntax', this.tok.start, 'a comment that follows no element');
            throw new Stop(true);
        }
        while (this.startsItem()) items.push(withComments(this.item(), this.comments()));
        if (items.length === 0) return { t: 'seq', items, span: { start, end: start } };
        const last = items[items.length - 1];
        const cs = last.comments ?? [];
        let k = cs.length;
        while (k > 0 && isTrailing(cs[k - 1])) k--;
        if (items.length === 1 || k === cs.length) return items.length === 1 ? last : { t: 'seq', items, span: { start: items[0].span.start, end: endOf(last) } };
        // An operator or call-form comment closes the alternative: it belongs to the sequence, not to its last element.
        const { comments: _moved, ...bare } = last;
        const kept: EbnfNode = k ? { ...last, comments: cs.slice(0, k) } : bare as EbnfNode;
        const body = [...items.slice(0, -1), kept];
        return { t: 'seq', items: body, span: { start: items[0].span.start, end: endOf(kept) }, comments: cs.slice(k) };
    }

    private item(): EbnfNode {
        const t = this.tok;
        if (t.k === 'ident' && (this.isPunct('=', this.peek()) || this.isPunct('+=', this.peek()))) {
            this.next();
            const op = this.next().text as '=' | '+=';
            if (!this.startsItem()) this.fail(`a value after \`${t.text}${op}\``);
            const item = this.primary();
            return { t: 'assign', feat: t.text, op, item, span: { start: t.start, end: item.span.end } };
        }
        return this.primary();
    }

    private primary(): EbnfNode {
        const t = this.tok;
        const span = { start: t.start, end: t.end };
        if (t.k === 'quoted') { this.next(); return { t: 'quoted', text: t.text, span }; }
        if (t.k === 'ident') {
            this.next();
            if (t.text === 'REF') return { t: 'xref', span };
            const terminal = TERMINALS.find(x => x === t.text);
            return terminal ? { t: 'tok', terminal, span } : { t: 'rule', name: t.text, span };
        }
        const close: Partial<Record<Punct, Punct>> = { '[': ']', '{': '}', '(': ')' };
        const want = t.k === 'punct' ? close[t.text as Punct] : undefined;
        if (!want) this.fail('an element');
        this.next();
        const inner = this.alts();
        const end = this.expect(want, `\`${want}\``).end;
        const s = { start: t.start, end };
        if (t.text === '[') return { t: 'opt', item: inner, span: s };
        if (t.text === '{') return { t: 'star', item: inner, span: s };
        return asList(inner, s) ?? { t: 'group', item: inner, span: s };
    }
}

/**
 * Parses an EBNF text of the dialect `concreteGrammarEbnfSpans` prints. Refuses, with a located issue: two rules of one
 * name (R-TXT-64), a rule named like a terminal or `REF`, a quoted literal that cannot be delimited and a comment payload
 * containing `*)` (R-TXT-65), `?=`, and any token out of place. A rule with an error is left out of `rules`; the
 * parser resumes at the next one.
 */
export function parseEbnf(text: string): EbnfParse {
    const at = new Located(text);
    const items = new Parser(tokenize(text, at), text, at).grammar();
    const rules = items.filter(isEbnfRule);
    const seen = new Map<string, EbnfRule>();
    for (const r of rules) {
        if (r.name === 'REF' || (TERMINALS as readonly string[]).includes(r.name)) at.issue('terminal-rule', r.nameSpan.start, `a rule named ${r.name}: its references would read as the terminal`);
        const first = seen.get(r.name);
        if (first) at.issue('duplicate-rule', r.nameSpan.start, `rule ${r.name} is already defined at line ${at.lineOf(first.nameSpan.start) + 1} (R-TXT-64)`);
        else seen.set(r.name, r);
    }
    const issues = [...at.issues].sort((a, b) => a.offset - b.offset);
    return { rules, issues, items };
}

/** A token of the text as the parser reads it: `text` its source verbatim, a literal with its quotes, a comment with its delimiters. */
export interface EbnfToken {
    readonly text: string;
    readonly start: number;
    readonly end: number;
}

/**
 * The tokens of a text as the parser's lexer reads them, white space dropped: two texts that differ only in layout have
 * the same sequence (A1, P-2026-12-04-1755). A comment is one token, its payload verbatim: it carries structure (R-TXT-61,
 * R-TXT-68). After a lexical error the rest of the line is one token, as the parser skips it.
 */
export function ebnfTokens(text: string): EbnfToken[] {
    return tokenize(text, new Located(text)).filter(t => t.k !== 'eof').map(t => ({ text: text.slice(t.start, t.end), start: t.start, end: t.end }));
}

// ---- Back to text ------------------------------------------------------------------------------------------------

const commentsText = (n: EbnfNode): string => (n.comments ?? []).map(c => ` (*${c.text}*)`).join('');

/** A node as the forward printer writes it, its comments after it. */
export function ebnfNodeText(n: EbnfNode): string {
    return coreText(n) + commentsText(n);
}

function coreText(n: EbnfNode): string {
    switch (n.t) {
        case 'seq': return n.items.map(ebnfNodeText).join(' ');
        case 'alt': return n.alts.map(ebnfNodeText).join(' | ');
        case 'opt': return `[${ebnfNodeText(n.item)}]`;
        case 'star': return `{${ebnfNodeText(n.item)}}`;
        case 'group': return `(${ebnfNodeText(n.item)})`;
        case 'quoted': return `"${n.text}"`;
        case 'tok': return n.terminal;
        case 'xref': return 'REF';
        case 'rule': return n.name;
        case 'assign': return `${n.feat}${n.op}${ebnfNodeText(n.item)}`;
        case 'list': return `(${ebnfNodeText(n.open)} [${ebnfNodeText(n.item)} {${ebnfNodeText(n.separator)} ${ebnfNodeText(n.again)}}] ${ebnfNodeText(n.close)})`;
    }
}

/**
 * The rules as the forward printer lays them out: names padded to the longest, an expression rule one alternative per
 * line with the bars under the `=` of `::=`, a rule's own comments after its `;`, an abstract-class line as it stands.
 */
export function ebnfText(items: readonly EbnfItem[]): string {
    const rules = items.filter(isEbnfRule);
    const width = Math.max(0, ...rules.map(r => r.name.length));
    return items.map(r => {
        if (!isEbnfRule(r)) return `(*${r.text}*)`;
        const head = `${r.name.padEnd(width)} ::= `;
        const body = r.multiline && r.body.t === 'alt'
            ? r.body.alts.map(ebnfNodeText).join(`\n${' '.repeat(width + 3)}| `) + commentsText(r.body)
            : ebnfNodeText(r.body);
        return `${head}${body} ;${(r.comments ?? []).map(c => ` (*${c.text}*)`).join('')}`;
    }).join('\n');
}
