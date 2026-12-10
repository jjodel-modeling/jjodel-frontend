/**
 * opsemParse: lexer and parser of the operational semantics rules (memo §4,
 * docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md). Errors are values, located; after an error the
 * parser resumes at the next declaration keyword, so one text reports every declaration it cannot read. Pure.
 */

import type {
    OpsemArm, OpsemBinaryOp, OpsemDecl, OpsemDiagnostic, OpsemDomain, OpsemDomainEq, OpsemEffect, OpsemExpr, OpsemLoc,
    OpsemSpec,
} from './opsemTypes';
import { OPSEM_KEYWORDS } from './opsemTypes';

type TokenKind = 'word' | 'int' | 'p' | 'eof' | 'str';
interface Token {
    readonly kind: TokenKind;
    readonly text: string;
    readonly at: OpsemLoc;
}

/** Longest first. */
const PUNCT = ['..', '??', '!=', '<=', '>=', '->', ':=', '.', '[', ']', '(', ')', ':', ';', ',', '=', '<', '>', '+', '-', '*', '!', '&', '|'];

const KEYWORDS = new Set(OPSEM_KEYWORDS);
const DECL_HEADS = new Set(['control', 'start', 'state', 'attr', 'eval', 'rule']);

class OpsemSyntaxError extends Error {
    constructor(message: string, readonly at: OpsemLoc) { super(message); }
}

function tokenize(text: string): { tokens: Token[]; errors: OpsemDiagnostic[] } {
    const tokens: Token[] = [];
    const errors: OpsemDiagnostic[] = [];
    let i = 0, line = 1, col = 1;
    const advance = (n: number): void => {
        for (let k = 0; k < n; k++) {
            if (text[i] === '\n') { line++; col = 1; } else col++;
            i++;
        }
    };
    while (i < text.length) {
        const c = text[i];
        if (/\s/.test(c)) { advance(1); continue; }
        if (text.startsWith('--', i)) {
            while (i < text.length && text[i] !== '\n') advance(1);
            continue;
        }
        const at: OpsemLoc = { line, col, offset: i };
        const word = /^[A-Za-z_][A-Za-z0-9_]*/.exec(text.slice(i, i + 256));
        if (word) { tokens.push({ kind: 'word', text: word[0], at }); advance(word[0].length); continue; }
        const int = /^\d+/.exec(text.slice(i, i + 64));
        if (int) { tokens.push({ kind: 'int', text: int[0], at }); advance(int[0].length); continue; }
        // P-2026-12-06-1940: a quoted literal, the head of a literal `case` arm.
        const str = /^"([^"\n]*)"/.exec(text.slice(i, i + 256));
        if (str) { tokens.push({ kind: 'str', text: str[1], at }); advance(str[0].length); continue; }
        const p = PUNCT.find(x => text.startsWith(x, i));
        if (p) { tokens.push({ kind: 'p', text: p, at }); advance(p.length); continue; }
        errors.push({ severity: 'error', code: 'syntax', message: `unexpected character '${c}'`, line, col });
        advance(1);
    }
    tokens.push({ kind: 'eof', text: '', at: { line, col, offset: i } });
    return { tokens, errors };
}

/** The offset just past a token; a quoted literal's text has lost its two quotes. */
const tokenEnd = (t: Token): number => t.at.offset + t.text.length + (t.kind === 'str' ? 2 : 0);

const BINARY_LEVELS: readonly (readonly OpsemBinaryOp[])[] = [
    ['|'], ['&'], ['=', '!=', '<', '<=', '>', '>='], ['+', '-'], ['*'],
];

class Parser {
    private pos = 0;
    private ruleCount = 0;
    constructor(private readonly tokens: readonly Token[]) {}

    private get t(): Token { return this.tokens[this.pos]; }
    private peek(n = 1): Token { return this.tokens[Math.min(this.pos + n, this.tokens.length - 1)]; }
    private is(text: string): boolean { return (this.t.kind === 'p' || this.t.kind === 'word') && this.t.text === text; }
    private atEof(): boolean { return this.t.kind === 'eof'; }
    private next(): Token { const t = this.t; if (t.kind !== 'eof') this.pos++; return t; }

    private fail(what: string): never {
        const found = this.t.kind === 'eof' ? 'the end of the text' : `'${this.t.text}'`;
        throw new OpsemSyntaxError(`expected ${what}, found ${found}`, this.t.at);
    }

    private expect(text: string): Token {
        if (!this.is(text)) this.fail(`'${text}'`);
        return this.next();
    }

    /** An identifier that is not a keyword (a class, a binder, an attribute). */
    private ident(what: string): Token {
        if (this.t.kind !== 'word' || KEYWORDS.has(this.t.text)) this.fail(what);
        return this.next();
    }

    /** After `.`, `.[` and in `[...]`: any word, keywords included (`s.block`). */
    private member(what: string): Token {
        if (this.t.kind !== 'word') this.fail(what);
        return this.next();
    }

    private atDeclHead(): boolean {
        if (this.t.kind !== 'word' || !DECL_HEADS.has(this.t.text)) return false;
        // `eval(` is a call inside an expression; `eval C` starts a declaration.
        return !(this.t.text === 'eval' && this.peek().text === '(');
    }

    parseSpec(): { spec: OpsemSpec; errors: OpsemDiagnostic[] } {
        const decls: OpsemDecl[] = [];
        const errors: OpsemDiagnostic[] = [];
        while (this.t.kind !== 'eof') {
            const start = this.pos;
            try {
                if (!this.atDeclHead()) this.fail('a declaration (control, start, state, attr, eval, rule)');
                decls.push(this.decl());
            } catch (e) {
                if (!(e instanceof OpsemSyntaxError)) throw e;
                errors.push({ severity: 'error', code: 'syntax', message: e.message, line: e.at.line, col: e.at.col });
                if (this.pos === start) this.next();
                while (!this.atEof() && !this.atDeclHead()) this.next();
            }
        }
        return { spec: { decls }, errors };
    }

    private decl(): OpsemDecl {
        const head = this.next();
        const at = head.at;
        switch (head.text) {
            case 'control':
                return { k: 'control', cls: this.ident('a class').text, at };
            case 'start': {
                const cls = this.ident('a class').text;
                const binder = this.ident('a binder').text;
                this.expect('=');
                return { k: 'start', cls, binder, value: this.expr(), at };
            }
            case 'state': {
                const cls = this.ident('a class').text;
                const binder = this.ident('a binder').text;
                this.expect('.');
                this.expect('[');
                const name = this.member('a state name').text;
                this.expect(']');
                this.expect(':');
                const domain = this.domain();
                let init: OpsemExpr | undefined;
                if (this.is('init')) { this.next(); init = this.expr(); }
                const where: OpsemDomainEq[] = [];
                if (this.is('where')) {
                    this.next();
                    where.push(this.domainEq());
                    while (this.is(';')) { this.next(); where.push(this.domainEq()); }
                }
                return { k: 'state', cls, binder, name, domain, ...(init ? { init } : {}), where, at };
            }
            case 'attr': {
                const name = this.ident('an attribute name').text;
                this.expect('(');
                let block = false;
                if (this.is('block')) { this.next(); block = true; }
                const cls = this.ident('a class').text;
                const binder = this.ident('a binder').text;
                this.expect(')');
                this.expect('=');
                return { k: 'attr', name, block, cls, binder, body: this.expr(), at };
            }
            case 'eval': {
                const cls = this.ident('a class').text;
                let binder: string | undefined;
                if (!this.is('=')) binder = this.ident("a binder or '='").text;
                this.expect('=');
                return { k: 'eval', cls, ...(binder ? { binder } : {}), body: this.expr(), at };
            }
            default: {
                const cls = this.ident('a class').text;
                const binder = this.ident('a binder').text;
                this.expect(':');
                const guardStart = this.t.at.offset;
                const guard = this.expr();
                const guardSpan = { start: guardStart, end: tokenEnd(this.tokens[this.pos - 1]) };
                this.expect('->');
                const effects = [this.effect()];
                while (this.is(',')) { this.next(); effects.push(this.effect()); }
                const span = { start: at.offset, end: tokenEnd(this.tokens[this.pos - 1]) };
                return { k: 'rule', index: ++this.ruleCount, cls, binder, guard, effects, at, span, guardSpan };
            }
        }
    }

    private domainEq(): OpsemDomainEq {
        const at = this.t.at;
        const name = this.ident('a domain function').text;
        this.expect('(');
        const cls = this.ident('a class').text;
        let binder: string | undefined;
        if (!this.is(')')) binder = this.ident("a binder or ')'").text;
        this.expect(')');
        this.expect('=');
        return { name, cls, ...(binder ? { binder } : {}), domain: this.domain(), at };
    }

    private domain(): OpsemDomain {
        const at = this.t.at;
        if (this.is('bool')) { this.next(); return { k: 'bool', at }; }
        const lo = this.expr();
        if (this.is('..')) { this.next(); return { k: 'range', lo, hi: this.expr(), at }; }
        if (lo.k === 'call') return { k: 'call', name: lo.name, arg: lo.arg, at };
        this.fail("'bool', a range 'lo .. hi' or a domain function");
    }

    private effect(): OpsemEffect {
        const at = this.t.at;
        if (this.is('pc') && this.peek().text === ':=') {
            this.next();
            this.next();
            return { k: 'pc', value: this.expr(), at };
        }
        const target = this.postfix();
        if (target.k !== 'state') this.fail("'pc :=' or a state variable 'x.[v] :='");
        this.expect(':=');
        return { k: 'state', target: target.target, name: target.name, value: this.expr(), at };
    }

    expr(): OpsemExpr {
        const left = this.binary(0);
        if (this.is('??')) {
            const at = this.next().at;
            return { k: 'binary', op: '??', left, right: this.expr(), at };
        }
        return left;
    }

    private binary(level: number): OpsemExpr {
        if (level >= BINARY_LEVELS.length) return this.unary();
        const ops = BINARY_LEVELS[level];
        let left = this.binary(level + 1);
        const comparison = level === 2;
        while (this.t.kind === 'p' && (ops as readonly string[]).includes(this.t.text)) {
            const op = this.next();
            const right = this.binary(level + 1);
            left = { k: 'binary', op: op.text as OpsemBinaryOp, left, right, at: op.at };
            if (comparison) break;
        }
        return left;
    }

    private unary(): OpsemExpr {
        if (this.is('!') || this.is('-')) {
            const op = this.next();
            return { k: 'unary', op: op.text as '!' | '-', arg: this.unary(), at: op.at };
        }
        return this.postfix();
    }

    private postfix(): OpsemExpr {
        let e = this.primary();
        while (this.is('.')) {
            const dot = this.next();
            if (this.is('[')) {
                this.next();
                const name = this.member('a state name').text;
                this.expect(']');
                e = { k: 'state', target: e, name, at: dot.at };
            } else {
                e = { k: 'feature', target: e, name: this.member('a feature').text, at: dot.at };
            }
        }
        return e;
    }

    private primary(): OpsemExpr {
        const t = this.t;
        const at = t.at;
        if (t.kind === 'int') { this.next(); return { k: 'int', value: Number(t.text), at }; }
        if (this.is('(')) {
            this.next();
            const e = this.expr();
            this.expect(')');
            return e;
        }
        if (t.kind === 'word') {
            switch (t.text) {
                case 'true': case 'false': this.next(); return { k: 'bool', value: t.text === 'true', at };
                case 'done': this.next(); return { k: 'done', at };
                case 'pc': this.next(); return { k: 'pc', at };
                case 'self': this.next(); return { k: 'self', at };
                case 'case': return this.caseExpr();
                default: break;
            }
            if (this.peek().text === '(' && (t.text === 'eval' || !KEYWORDS.has(t.text))) {
                this.next();
                this.next();
                const arg = this.expr();
                this.expect(')');
                return { k: 'call', name: t.text, arg, at };
            }
            if (!KEYWORDS.has(t.text)) { this.next(); return { k: 'name', name: t.text, at }; }
        }
        this.fail('an expression');
    }

    private caseExpr(): OpsemExpr {
        const at = this.next().at;
        const subject = this.expr();
        this.expect('of');
        const arms: OpsemArm[] = [this.arm()];
        let otherwise: OpsemExpr | undefined;
        while (this.is(';')) {
            this.next();
            if (this.is('else')) {
                this.next();
                this.expect(':');
                otherwise = this.expr();
                break;
            }
            arms.push(this.arm());
        }
        return { k: 'case', subject, arms, ...(otherwise ? { otherwise } : {}), at };
    }

    private arm(): OpsemArm {
        const at = this.t.at;
        if (this.t.kind === 'str') {
            const lit = this.next().text;
            this.expect(':');
            return { cls: '', lit, body: this.expr(), at };
        }
        const cls = this.ident('a class').text;
        let binder: string | undefined;
        if (!this.is(':')) binder = this.ident("a binder or ':'").text;
        this.expect(':');
        return { cls, ...(binder ? { binder } : {}), body: this.expr(), at };
    }
}

export interface OpsemParseResult {
    readonly spec: OpsemSpec;
    /** Located, in text order; empty when the text is read in full. */
    readonly errors: readonly OpsemDiagnostic[];
}

/** The specification of `text`, with every syntax error located; the declarations read in full are kept. */
export function parseOpsem(text: string): OpsemParseResult {
    const { tokens, errors: lexErrors } = tokenize(text);
    const { spec, errors } = new Parser(tokens).parseSpec();
    const all = [...lexErrors, ...errors].sort((a, b) => a.line - b.line || a.col - b.col);
    return { spec, errors: all };
}
