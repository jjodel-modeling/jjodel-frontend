import { describe, test, expect } from 'vitest';
/**
 * Round trip of the printer (P-2026-11-28-1630, COME 1): for every text that
 * parses today, parse(print(parse(t))) equals parse(t) as an AST, positions
 * aside. The texts are collected by this test at run time: every string
 * literal of the JjEL-consuming tests and fixtures listed in SOURCES, plus the
 * drone texts (droneTexts.ts) and one list per node kind (BY_KIND). A text
 * that parses neither as an expression, a template nor a DCN action is not
 * a JjEL text and is skipped; the counts are printed and asserted from below.
 */

import * as fs from 'fs';
import * as path from 'path';
import { printJjel, printAction } from '../print';
import { parseExpressionStrict, parseAction } from '../../parser';
import { parseTemplate } from '../../parser/parser';
import { JjelAction, JjelExpression } from '../../types';
import { strip, tryParse, snapshot } from './helpers';
import { INVARIANTS, ALERT_CHAPTER, ALERT_JJEL, BODIES, OTHER_TEXTS } from './droneTexts';

const FRONTEND = path.resolve(__dirname, '../../../..');
const SOURCES = [
    'src/jjel/__tests__',
    'src/jjel/__tests__/fixtures',
    'src/model/simulation/__tests__',
    'src/model/dcn/__tests__',
    'src/codegen/target/js/__tests__',
    'scripts/probe/dcn-drone-fixture.ts',
];

/** One text per node kind at least; the kinds the corpus must reach are asserted below. */
const BY_KIND: string[] = [
    // Literal
    '42', '1.5', '0.1', 'true', 'false', 'null', "'single'", '"a\\"b\\\\c\\nd\\${x}e$f"', '"tab\\tcr\\r"',
    // Identifier
    'x', '$name', '_p1',
    // Binary
    'a + b * c - d / e % f', 'a == b != c', 'a < b', 'a <= b >= c', 'a and b or c and d', 'a - (b - c)', '(a or b) and c',
    // Unary
    'not a', '-x', '- -x', 'not not a', '-(a + b)', 'not (a and b)', 'not a.b', '-a[0]', 'a - -1',
    // MemberAccess, NullSafeMemberAccess, MethodCall, NullSafeMethodCall
    'a.b.c', 'x.and', 'self.in', 'x.then.else', '(a + b).size', 'a?.b?.c', 'a.f(1, 2)', 'x.not()', 'a?.f(b)', '1.abs()', '1.5.floor()',
    // FunctionCall
    'f(a, g())', 'now()',
    // IfThenElse
    'if a then b else c', 'if a then b', 'if a then (if b then c) else d', 'if a then b else if c then d else e',
    'if (if a then b else c) then d else e', 'if a implies b then c else d', 'x => if a then b',
    // NullCoalesce
    'a ?? b ?? c', 'a ?? (b ?? c)', 'a?.name ?? "none"',
    // IsType
    'a is T', '(a + b) is T', 'a is T == b', 'a + b is T', '(a < b) is T',
    // Implies
    'a implies b implies c', '(a implies b) implies c', 'a or b implies c', '(a implies b) implies (c implies d)',
    // Lambda
    'xs.map(x => x + 1)', 'xs.reduce((a, b) => a + b)', '(x => x).y', 'xs.all(s => s.speed > 0)', 'f(x => y, z)',
    // ArrayLiteral, ObjectLiteral
    '[]', '[1, [2, 3]]', '{}', '{name: "x", "my-key": 1, count: [2]}', '{k: {j: 1}}.k',
    // InterpolatedString (templates)
    '"a${x}b${y + 1}"', '"${x}${y}"', '"p ${ {k: 1}.k } q"', '"x ${ "in}ner" } y"', '"a\\"${x}\\$"',
    // ForAll, Exists (one and several variables)
    'forall a in attrs such that a.isPublic', 'forall a in attrs : a.name', 'forall a in attrs such that a.p : a.name',
    'forall a in attrs | a.p', 'forall x in A, y in B such that x == y', 'forall x, y in S : x + y',
    'forall a in s such that (forall b in t such that b) : a', 'forall a in s : forall b in t : a + b',
    'exists a in s such that a.p', 'exists a in s | a.p', 'exists x in A, y in B such that x == y',
    'if (exists a in s such that a.p) then 1 else 2', 'forall a in (a ?? b) : a',
    // WithDo
    'with parent do name.camelCase()', 'with a ?? b do c',
    // IndexAccess, StateAccess, ClassificationTest
    'items[0]', 'm[i][j]', 'self.[visits]', 'self.target.[visits]', 'model.[i]', 'p.[tokens] > 0',
    'self.in(Mode::Charging)', 'self.wau.in(Alert::Safe)', 'not self.in(Mode::Flying)', 'x.in(y)',
    // Actions (SlotTarget and StateAccess targets)
    'self.battery := self.battery + 1', 'self.[x] := 1', 'self.wau.speed := 0', 'p.[visits] := p.[visits] + 1',
    'self.mode := if a then b else c', 'model.[i] := model.[i] + 1',
];

/** The string literals of a JS/TS/JSON source, unescaped; a literal with an escape we do not model is dropped. */
function literals(src: string): string[] {
    const out: string[] = [];
    const re = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\$]|\\.|\$(?!\{))*`/g;
    const esc: Record<string, string> = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', '`': '`', $: '$', '/': '/' };
    for (const m of src.match(re) ?? []) {
        const body = m.slice(1, -1);
        let s = '';
        let ok = true;
        for (let i = 0; i < body.length; i++) {
            if (body[i] !== '\\') { s += body[i]; continue; }
            const c = body[++i];
            if (c in esc) s += esc[c];
            else { ok = false; break; }
        }
        if (ok && s.trim() !== '') out.push(s);
    }
    return out;
}

function harvest(): { texts: string[]; files: number } {
    const files: string[] = [];
    for (const rel of SOURCES) {
        const abs = path.join(FRONTEND, rel);
        if (fs.statSync(abs).isDirectory()) {
            for (const f of fs.readdirSync(abs)) if (/\.(ts|json)$/.test(f)) files.push(path.join(abs, f));
        } else {
            files.push(abs);
        }
    }
    const texts = files.flatMap(f => literals(fs.readFileSync(f, 'utf8')));
    return { texts, files: files.length };
}

const KINDS = [
    'Literal', 'Identifier', 'Binary', 'Unary', 'MemberAccess', 'NullSafeMemberAccess', 'MethodCall', 'NullSafeMethodCall',
    'FunctionCall', 'IfThenElse', 'NullCoalesce', 'IsType', 'Implies', 'Lambda', 'ArrayLiteral', 'InterpolatedString',
    'ForAll', 'Exists', 'WithDo', 'IndexAccess', 'ObjectLiteral', 'StateAccess', 'ClassificationTest', 'SlotTarget',
];

function kindsOf(x: unknown, out: Set<string>): Set<string> {
    if (Array.isArray(x)) x.forEach(y => kindsOf(y, out));
    else if (x !== null && typeof x === 'object') {
        const t = (x as { type?: unknown }).type;
        if (typeof t === 'string') out.add(t);
        for (const [k, v] of Object.entries(x)) if (k !== 'location') kindsOf(v, out);
    }
    return out;
}

/** The round trip of one text; returns its kind, or null if it is not a JjEL text. */
function roundTrip(text: string): 'expression' | 'template' | 'action' | null {
    const p = tryParse(text);
    if (p === null) return null;
    const before = snapshot(p.ast);
    if (p.kind === 'action') {
        const printed = printAction(p.ast as JjelAction);
        const back = parseAction(printed, { dcn: true });
        expect(back.errors, `${text}  =>  ${printed}`).toEqual([]);
        expect(strip(back.action), `${text}  =>  ${printed}`).toEqual(strip(p.ast));
    } else {
        const printed = printJjel(p.ast as JjelExpression);
        const back = p.kind === 'template' ? parseTemplate(printed) : parseExpressionStrict(printed);
        expect(back.errors, `${text}  =>  ${printed}`).toEqual([]);
        expect(strip(back.expression), `${text}  =>  ${printed}`).toEqual(strip(p.ast));
        // printing is a fixed point after one step
        expect(printJjel(back.expression!), text).toBe(printed);
    }
    expect(snapshot(p.ast), `input mutated: ${text}`).toEqual(before);
    return p.kind;
}

describe('round trip: parse(print(parse(t))) equals parse(t)', () => {
    test('every text of BY_KIND parses today and round-trips; together they reach every node kind', () => {
        const kinds = new Set<string>();
        for (const t of BY_KIND) {
            const p = tryParse(t);
            expect(p, `does not parse: ${t}`).not.toBeNull();
            kindsOf(p!.ast, kinds);
            roundTrip(t);
        }
        expect([...KINDS].filter(k => !kinds.has(k))).toEqual([]);
    });

    test('the drone texts: seven invariants, the bodies, the properties; the && spelling does not parse today', () => {
        const all = [...Object.values(INVARIANTS), ...Object.values(BODIES).flat(), ...OTHER_TEXTS];
        for (const t of all) expect(roundTrip(t), t).not.toBeNull();
        expect(Object.keys(INVARIANTS)).toHaveLength(7);
        // Both Alert spellings: `and` parses and round-trips, `&&` is refused by the lexer
        // («Unexpected character: &», dcn-drone-fixture.ts:255) and so is not a JjEL text today.
        for (const [k, t] of Object.entries(ALERT_CHAPTER)) {
            expect(tryParse(t), `chapter spelling of ${k}`).toBeNull();
            expect(roundTrip(ALERT_JJEL[k as keyof typeof ALERT_JJEL]), k).toBe('expression');
        }
    });

    test('every string literal of the JjEL tests and fixtures that parses today round-trips', () => {
        const { texts, files } = harvest();
        const unique = [...new Set(texts)];
        const counts = { expression: 0, template: 0, action: 0, skipped: 0 };
        const kinds = new Set<string>();
        for (const t of unique) {
            const k = roundTrip(t);
            if (k === null) counts.skipped++;
            else {
                counts[k]++;
                kindsOf(tryParse(t)!.ast, kinds);
            }
        }
        // eslint-disable-next-line no-console
        console.log(`[roundtrip] ${files} files, ${texts.length} literals, ${unique.length} distinct: `
            + `${counts.expression} expressions, ${counts.template} templates, ${counts.action} actions round-trip; `
            + `${counts.skipped} not JjEL; kinds reached ${kinds.size}/${KINDS.length}`);
        // A floor, so that a harvest that silently stops reading files fails (positive control).
        expect(files).toBeGreaterThanOrEqual(30);
        expect(counts.expression).toBeGreaterThan(1000);
        expect(counts.action).toBeGreaterThan(20);
    });
});
