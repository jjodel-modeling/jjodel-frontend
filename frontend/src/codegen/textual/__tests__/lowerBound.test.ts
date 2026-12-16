/**
 * P-2026-12-08-2216: a bracketed part whose feature has lower bound 1 (R-TXT-62, `[":" type=Type_ (* 1 *)]`) is required
 * for the LL(1) check and for the parser: no decision is taken there, so no conflict is reported, and a text missing it
 * gets an error at that part naming the feature. A part with lower bound 0 keeps its decision and its warnings.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf, namedIds } from '../ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../annotations';
import { deriveBaseGrammar } from '../baseGrammar';
import { deriveConcreteGrammar } from '../concreteGrammar';
import { styleOf } from '../style';
import { parseText } from '../parser';
import { printTextModel } from '../printer';
import { checkStyle } from '../styleCheck';

/**
 * The inverse of a text, computed once per file and copied on each call (P-2026-12-14-1858): its record search is the
 * slow part of these tests, and they read the same texts many times over.
 */
const inverses = new Map<string, ReturnType<typeof inverseEbnf>>();
const inverseOf = (text: string): ReturnType<typeof inverseEbnf> => {
    let r = inverses.get(text);
    if (!r) inverses.set(text, (r = inverseEbnf(text)));
    return structuredClone(r);
};

const OPSEM = join(__dirname, '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures');
const tiny2 = readFileSync(join(OPSEM, 'tiny2', 'tiny2.ebnf'), 'utf8');
const tiny1 = readFileSync(join(OPSEM, 'tiny', 'tiny.ebnf'), 'utf8');
const gcd2 = readFileSync(join(OPSEM, 'tiny2', 'gcd2.tiny'), 'utf8');

const grammarOf = (text: string) => {
    const inv = inverseOf(text);
    const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
    return deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
};
const ll1 = (text: string): string[] => checkStyle(grammarOf(text)).filter(f => f.message.startsWith('not LL(1)')).map(f => `${f.where}: ${f.message}`);

describe('P-2026-12-08-2216 lower bound 1 in the LL(1) check and the parser', () => {
    it('tiny2.ebnf: no LL(1) warning (If.else and Assign.target are required)', () => {
        expect(ll1(tiny2)).toEqual([]);
    });

    it('tiny.ebnf (form 1): no LL(1) warning on Assign.target', () => {
        expect(ll1(tiny1).filter(w => w.startsWith('Assign.target'))).toEqual([]);
    });

    it('a part with lower bound 0 is still optional and still warned', () => {
        const optionalElse = tiny2.replace('["else" else=Stmt_ (* 1 *)]', '["else" else=Stmt_]');
        expect(optionalElse).not.toBe(tiny2);
        // P-2026-12-16-1708: the dangling else, taken by the nearest If, is warned as a notice, no longer a conflict.
        expect(ll1(optionalElse).some(w => w.startsWith('If.else:'))).toBe(false);
        expect(checkStyle(grammarOf(optionalElse)).some(f => f.level === 'notice' && f.where === 'If.else' && f.message.startsWith('"else" can both start the optional part and follow it'))).toBe(true);
        // Both parts lower bound 0, as before: a required value would stand between target and what follows Assign.
        const optionalTarget = tiny2.replace('[target=REF (* Decl 1 *)] [":=" value=Expr_ (* 1 *)]', '[target=REF (* Decl *)] [":=" value=Expr_]');
        expect(optionalTarget).not.toBe(tiny2);
        expect(ll1(optionalTarget).some(w => w.startsWith('Assign.target: not LL(1): ID can both start the optional part'))).toBe(true);
    });

    it('a text missing a required part gets an error at that part naming the feature', () => {
        const g = grammarOf(tiny2);
        const text = 'program p {\n  var a : 0..15\n  set := 3\n}\n';
        const r = parseText(text, g);
        expect(r.errors.length).toBeGreaterThan(0);
        const e = r.errors[0];
        expect(e.message).toMatch(/target/);
        expect(e.message).toMatch(/Assign/);
        expect(e.start).toBe(text.indexOf(':='));
    });

    it('a text missing a keyword-led required part names it too (If.else)', () => {
        const g = grammarOf(tiny2);
        const text = 'program p {\n  var a : 0..15\n  if (a < 1) then set a := 1\n}\n';
        const r = parseText(text, g);
        expect(r.errors.some(e => /else/.test(e.message) && /If/.test(e.message))).toBe(true);
    });

    it('a lower-bound-0 part may still be absent without error', () => {
        const g = grammarOf(tiny2);
        const r = parseText('program p {\n  var a : 0..15\n  set a := 1\n}\n', g);
        expect(r.errors).toEqual([]);
    });

    it('gcd2 parses without error and prints back to the same text', () => {
        const g = grammarOf(tiny2);
        const r = parseText(gcd2, g);
        expect(r.errors).toEqual([]);
        const printed = printTextModel(g, r.objects).text;
        const again = parseText(printed, g);
        expect(again.errors).toEqual([]);
        expect(printTextModel(g, again.objects).text).toBe(printed);
    });
});

describe('R-TXT-118 slice 3 (P-2026-12-13-0608): a part holding a repetition of lower bound 1 or more is required', () => {
    const lang = (ps: string): string => `Model ::= {Sys | Part} ;\nSys ::= "Sys" name=NAME "{" ${ps} ["opt" "{" {opts+=Part} "}"] "}" ;\nPart ::= "Part" name=NAME ;\n`;
    const forms: readonly [string, string][] = [
        ['old form, 1..*', lang('["parts" "{" {parts+=Part (* 1..* *)} "}"]')],
        ['new form, one or more', lang('"parts" "{" parts+=Part {parts+=Part} "}"')],
        ['other bounds, 2..5', lang('"parts" "{" {parts+=Part (* 2..5 *)} "}"')],
    ];
    for (const [label, text] of forms) {
        it(`${label}: a text missing it gets an error naming the feature`, () => {
            const r = parseText('Sys s { }', grammarOf(text));
            expect(r.errors.some(e => /parts/.test(e.message) && /Sys/.test(e.message))).toBe(true);
        });

        it(`${label}: a text holding it reads clean, the 0..* part absent`, () => {
            expect(parseText('Sys s { parts { Part a Part b } }', grammarOf(text)).errors).toEqual([]);
        });
    }

    it('a part whose repetition has lower bound 0 may still be absent', () => {
        expect(parseText('Sys s { }', grammarOf(lang('["parts" "{" {parts+=Part} "}"]'))).errors).toEqual([]);
    });
});
