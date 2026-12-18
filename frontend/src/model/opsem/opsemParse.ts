/**
 * opsemParse: lexer and parser of the operational semantics rules (memo §4,
 * docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md). Errors are values, located; after an error the
 * parser resumes at the next declaration keyword, so one text reports every declaration it cannot read. Pure.
 */

import type {
    OpsemArm, OpsemBinaryOp, OpsemDecl, OpsemDiagnostic, OpsemDomain, OpsemDomainEq, OpsemEffect, OpsemExpr,
    OpsemFragBranch, OpsemFragEffect, OpsemFragItem, OpsemFragSlot, OpsemFragSource, OpsemFragTarget, OpsemLoc, OpsemSpan,
    OpsemSpec,
} from './opsemTypes';
import { OPSEM_ELSE, OPSEM_FRAGMENT_KEYWORDS, OPSEM_KEYWORDS, opsemIsElse } from './opsemTypes';

type TokenKind = 'word' | 'int' | 'p' | 'eof' | 'str';
interface Token {
    readonly kind: TokenKind;
    readonly text: string;
    readonly at: OpsemLoc;
}

/** Longest first. */
const PUNCT = ['..', '??', '!=', '<=', '>=', '->', ':=', '.', '[', ']', '(', ')', ':', ';', ',', '=', '<', '>', '+', '-', '*', '!', '&', '|', '{', '}', '/'];

const KEYWORDS = new Set([...OPSEM_KEYWORDS, ...OPSEM_FRAGMENT_KEYWORDS]);
const DECL_HEADS = new Set(['control', 'start', 'state', 'attr', 'eval', 'rule', 'fragment']);

/** `initial(x)` and `final(x)` are calls inside an expression, as `eval(e)` is (fragment form, P-2026-12-12-0125). */
const CALLABLE_KEYWORDS = new Set(['eval', 'initial', 'final']);

class OpsemSyntaxError extends Error {
    constructor(message: string, readonly at: OpsemLoc, readonly span?: OpsemSpan) { super(message); }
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
    ['|'], ['&'], ['=', '!=', '<', '<=', '>', '>='], ['+', '-'], ['*', 'div', 'mod'],
];

const WORD_OPS = new Set(['div', 'mod']);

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

    /** The offset just past the last token read. */
    private lastEnd(): number { return tokenEnd(this.tokens[Math.max(this.pos - 1, 0)]); }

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
                if (!this.atDeclHead()) this.fail('a declaration (control, start, state, attr, eval, rule, fragment)');
                decls.push(this.decl());
            } catch (e) {
                if (!(e instanceof OpsemSyntaxError)) throw e;
                errors.push({ severity: 'error', code: 'syntax', message: e.message, line: e.at.line, col: e.at.col, ...(e.span ? { span: e.span } : {}) });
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
                const binderTok = this.ident('a binder');
                const binder = binderTok.text;
                // The short form `start C p` (report §2.2): no `=`, the value is `initial(p)`.
                if (!this.is('=')) {
                    const value: OpsemExpr = { k: 'call', name: 'initial', arg: { k: 'name', name: binder, at: binderTok.at }, at: binderTok.at };
                    return { k: 'start', cls, binder, value, at, short: true };
                }
                this.expect('=');
                return { k: 'start', cls, binder, value: this.expr(), at };
            }
            case 'fragment':
                return this.fragment(at);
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
                // R-OPS-30 refined (P-2026-12-12-1907): `final` heads an owner equation `attr final(C x . f [s])`, the
                // wiring of a hand-written owner; seen ahead by the dot after the binder, otherwise it stays reserved.
                const ownerFinal = this.is('final') && this.peek().text === '(' && this.peek(2).kind === 'word'
                    && this.peek(3).kind === 'word' && this.peek(4).kind === 'p' && this.peek(4).text === '.';
                const name = ownerFinal ? this.next().text : this.ident('an attribute name').text;
                this.expect('(');
                let block = false;
                if (this.is('block')) { this.next(); block = true; }
                const cls = this.ident('a class').text;
                const binder = this.ident('a binder').text;
                // An owner equation (P-2026-12-12-1305): `C x . feature [child]`, recognised by the dot.
                let slot: string | undefined;
                let child: string | undefined;
                if (this.is('.')) {
                    if (block) throw new OpsemSyntaxError("an owner equation takes no 'block': write attr f(C x . feature [child])", this.t.at);
                    this.next();
                    slot = this.member('a feature name').text;
                    if (!this.is(')')) child = this.ident("a child binder or ')'").text;
                }
                this.expect(')');
                this.expect('=');
                return { k: 'attr', name, block, cls, binder, ...(slot !== undefined ? { slot } : {}), ...(child !== undefined ? { child } : {}), body: this.expr(), at };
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

    /** `fragment C x [raises E {, E}] { items }`, items with no separator and an optional `;` after each. */
    private fragment(at: OpsemLoc): OpsemDecl {
        const cls = this.ident('a class').text;
        const binder = this.ident('a binder').text;
        const raises: string[] = [];
        if (this.is('raises')) {
            this.next();
            raises.push(this.ident('an exit name').text);
            while (this.is(',')) { this.next(); raises.push(this.ident('an exit name').text); }
        }
        const head = { start: at.offset, end: this.lastEnd() };
        this.expect('{');
        const items: OpsemFragItem[] = [];
        while (!this.is('}')) {
            if (this.atEof() || this.atDeclHead()) {
                const found = this.atEof() ? 'the end of the text' : `'${this.t.text}'`;
                throw new OpsemSyntaxError(`the fragment ${cls} ${binder} is not closed: expected '}', found ${found}`, this.t.at, { start: at.offset, end: this.lastEnd() });
            }
            items.push(this.fragItem(binder));
            if (this.is(';')) this.next();
        }
        const closeTok = this.next();
        const close = { start: closeTok.at.offset, end: tokenEnd(closeTok) };
        return { k: 'fragment', cls, binder, raises, items, at, span: { start: at.offset, end: close.end }, head, close };
    }

    private fragItem(binder: string): OpsemFragItem {
        const at = this.t.at;
        const source = this.fragSource();
        this.expect('->');
        if (source.k === 'binder' && this.is('test')) return this.testItem(source, binder, at);
        const target = this.fragTarget(binder);
        let guard: OpsemExpr | undefined;
        let guardSpan: OpsemSpan | undefined;
        let guardAt: OpsemLoc | undefined;
        if (this.is('[')) {
            guardAt = this.next().at;
            // P-2026-12-18-0816 (R-OPS-75): `[else]`, no other guard of the same source holds; read as the name `else`,
            // which no expression can be (`else` is a keyword), and expanded by the desugarer.
            if (this.is('else') && this.peek().text === ']') { const e = this.next(); guard = { k: 'name', name: OPSEM_ELSE, at: e.at }; }
            else guard = this.expr();
            this.expect(']');
            guardSpan = { start: guardAt.offset, end: this.lastEnd() };
        }
        const { effects, effectsSpan, effectsAt } = this.fragEffects();
        // Structural arcs are static, as attributes are (report §2.2): no guard, no effect. An arc that leaves a part,
        // `final(x.f)`, may carry both since P-2026-12-18-0816 (R-OPS-75): the run rests after the part, then chooses.
        if (source.k !== 'binder' && source.k !== 'final' && (guardSpan || effectsSpan)) {
            const what = guard && opsemIsElse(guard) ? "'[else]'" : guardSpan ? 'a guard' : 'an effect';
            throw new OpsemSyntaxError(
                `${what} on a structural arc: an arc from ${source.k === 'initial' ? "'initial'" : 'a named exit'} carries no guard and no effect`,
                (guardAt ?? effectsAt)!, (guardSpan ?? effectsSpan)!,
            );
        }
        return {
            k: 'arc', source, target, ...(guard ? { guard, guardSpan } : {}), effects, ...(effectsSpan ? { effectsSpan } : {}),
            at, span: { start: at.offset, end: this.lastEnd() },
        };
    }

    /** `initial`, the binder, `final(x.f)`, or a named exit `E(x.f)`. */
    private fragSource(): OpsemFragSource {
        const t = this.t;
        const start = t.at.offset;
        if (this.is('initial')) { this.next(); return { k: 'initial', span: { start, end: tokenEnd(t) } }; }
        if (this.is('final')) {
            this.next();
            this.expect('(');
            const slot = this.fragSlot();
            this.expect(')');
            return { k: 'final', slot, span: { start, end: this.lastEnd() } };
        }
        const name = this.ident("an item (initial, final(x.f), the binder, a named exit E(x.f)) or '}'").text;
        if (this.is('(')) {
            this.next();
            const slot = this.fragSlot();
            this.expect(')');
            return { k: 'exit', name, slot, span: { start, end: this.lastEnd() } };
        }
        return { k: 'binder', name, span: { start, end: tokenEnd(t) } };
    }

    /**
     * The binder, `x.f`, `final`, `done`, a named exit, or `{ e }`; a slot may be followed by `?? T`, its fallback when
     * absent, right-associative as the operator of the expressions (P-2026-12-16-2202). Only a slot can be absent.
     */
    private fragTarget(binder: string): OpsemFragTarget {
        const target = this.fragTargetOne(binder);
        if (!this.is('??')) return target;
        const q = this.t;
        if (target.k !== 'slot') {
            throw new OpsemSyntaxError("the left of '??' is a slot x.f: only a slot can be absent", q.at, { start: target.span.start, end: tokenEnd(q) });
        }
        this.next();
        const fallback = this.fragTarget(binder);
        const end = this.lastEnd();
        return { ...target, span: { start: target.span.start, end }, fallback, fallbackSpan: { start: q.at.offset, end } };
    }

    private fragTargetOne(binder: string): OpsemFragTarget {
        const t = this.t;
        const start = t.at.offset;
        if (this.is('final')) { this.next(); return { k: 'final', span: { start, end: tokenEnd(t) } }; }
        if (this.is('done')) { this.next(); return { k: 'done', span: { start, end: tokenEnd(t) } }; }
        if (this.is('{')) {
            this.next();
            const expr = this.expr();
            this.expect('}');
            return { k: 'expr', expr, span: { start, end: this.lastEnd() } };
        }
        if (t.kind === 'word' && !KEYWORDS.has(t.text) && this.peek().text === '.') {
            const slot = this.fragSlot();
            return { k: 'slot', slot, span: slot.span };
        }
        const name = this.ident("a target (the binder, x.f, final, done, a named exit or '{ e }')").text;
        const span = { start, end: tokenEnd(t) };
        return name === binder ? { k: 'binder', name, span } : { k: 'exit', name, span };
    }

    private fragSlot(): OpsemFragSlot {
        const b = this.ident('a binder');
        this.expect('.');
        const f = this.member('a feature');
        return { binder: b.text, feature: f.text, span: { start: b.at.offset, end: tokenEnd(f) } };
    }

    /** `/ e {, e}`, or nothing. */
    private fragEffects(): { effects: OpsemFragEffect[]; effectsSpan?: OpsemSpan; effectsAt?: OpsemLoc } {
        if (!this.is('/')) return { effects: [] };
        const slash = this.next();
        const effects = [this.fragEffect()];
        while (this.is(',')) { this.next(); effects.push(this.fragEffect()); }
        return { effects, effectsSpan: { start: slash.at.offset, end: this.lastEnd() }, effectsAt: slash.at };
    }

    private fragEffect(): OpsemFragEffect {
        const start = this.t.at.offset;
        const f = this.effect();
        const span = { start, end: this.lastEnd() };
        if (f.k !== 'state') throw new OpsemSyntaxError("'pc :=' is not an effect of a fragment: the target is the next pc", f.at, span);
        return { ...f, span };
    }

    /** `x -> test e { true -> T [/ effects] [;] false -> T [/ effects] }`, the branches in either order. */
    private testItem(source: Extract<OpsemFragSource, { k: 'binder' }>, binder: string, at: OpsemLoc): OpsemFragItem {
        const testTok = this.next();
        const exprStart = this.t.at.offset;
        const test = this.expr();
        const testSpan = { start: exprStart, end: this.lastEnd() };
        this.expect('{');
        const seen: { true?: OpsemFragBranch; false?: OpsemFragBranch } = {};
        while (!this.is('}')) {
            const head = this.t;
            const b = this.fragBranch(binder);
            const key = b.value ? 'true' : 'false';
            if (seen[key]) throw new OpsemSyntaxError(`the test has a second '${key}' branch`, head.at, b.span);
            seen[key] = b;
            if (this.is(';')) this.next();
        }
        const closeTok = this.next();
        const span = { start: at.offset, end: tokenEnd(closeTok) };
        const missing = !seen.true ? 'true' : !seen.false ? 'false' : undefined;
        if (missing) throw new OpsemSyntaxError(`the test has no '${missing}' branch`, testTok.at, { start: testTok.at.offset, end: span.end });
        return { k: 'test', source, test, testSpan, branches: { true: seen.true!, false: seen.false! }, at, span };
    }

    private fragBranch(binder: string): OpsemFragBranch {
        const t = this.t;
        if (!this.is('true') && !this.is('false')) this.fail("a branch 'true ->' or 'false ->'");
        this.next();
        this.expect('->');
        const target = this.fragTarget(binder);
        const { effects, effectsSpan } = this.fragEffects();
        return { value: t.text === 'true', target, effects, ...(effectsSpan ? { effectsSpan } : {}), span: { start: t.at.offset, end: this.lastEnd() } };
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
        // `div` and `mod` are words, reserved (P-2026-12-16-1709); a quoted "mod" is a str token and stays a literal.
        while ((this.t.kind === 'p' || (this.t.kind === 'word' && WORD_OPS.has(this.t.text))) && (ops as readonly string[]).includes(this.t.text)) {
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
            if (this.peek().text === '(' && (CALLABLE_KEYWORDS.has(t.text) || !KEYWORDS.has(t.text))) {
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
