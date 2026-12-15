/**
 * R-TXT-83 (P-2026-12-06-1940): a precedence cascade collapses on import into one abstract class, one binary class and
 * one prefix class, the operator in `op`; the record keeps the levels so that the EBNF prints the cascade again (A1),
 * the parser reads it with its precedences and the printer prints it back. A chain that breaks is not collapsed.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { forwardEbnf, inverseEbnf, legacyRequiredParts, namedIds } from '../ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../annotations';
import { deriveBaseGrammar } from '../baseGrammar';
import { deriveConcreteGrammar } from '../concreteGrammar';
import { styleOf } from '../style';
import { parseText } from '../parser';
import { printTextModel } from '../printer';
import { decodeSyntax, encodeSyntax } from '../syntaxRecord';

const OPSEM = join(__dirname, '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures');
const tiny2 = readFileSync(join(OPSEM, 'tiny2', 'tiny2.ebnf'), 'utf8');
const gcd2 = readFileSync(join(OPSEM, 'tiny2', 'gcd2.tiny'), 'utf8');

const grammarOf = (text: string) => {
    const inv = inverseEbnf(text);
    const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
    return { inv, g: deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved) };
};

const features = (inv: ReturnType<typeof inverseEbnf>, cls: string): string[] => {
    const c = inv.metamodel.classes.find(x => x.name === cls)!;
    return [...(c.attributes ?? []).map(a => `${a.name}:${a.type}`), ...(c.references ?? []).map(r => `${r.name}:${r.type}`)];
};

describe('R-TXT-83 precedence cascade', () => {
    const { inv, g } = grammarOf(tiny2);

    it('collapses to Expr, BinaryExpr {op, left, right}, UnaryExpr {op, operand}; no class for levels or parentheses', () => {
        expect(inv.issues).toEqual([]);
        expect(inv.metamodel.classes.find(c => c.name === 'Expr')?.isAbstract).toBe(true);
        expect(features(inv, 'BinaryExpr')).toEqual(['op:EString', 'left:Expr', 'right:Expr']);
        expect(features(inv, 'UnaryExpr')).toEqual(['op:EString', 'operand:Expr']);
        const names = inv.metamodel.classes.map(c => c.name);
        for (const n of ['Disj', 'Conj', 'Rel', 'Sum', 'Term', 'Factor', 'Atom', 'Expr_']) expect(names).not.toContain(n);
    });

    it('keeps the levels and operators in the record, and the EBNF prints the cascade again (A1)', () => {
        expect(inv.record.classes?.Expr?.cascade).toEqual({
            binary: 'BinaryExpr', unary: 'UnaryExpr', attr: 'op', primary: 'Atom',
            levels: [
                { rule: 'Disj', ops: ['||'] }, { rule: 'Conj', ops: ['&&'] }, { rule: 'Rel', ops: ['==', '<'] },
                { rule: 'Sum', ops: ['+', '-'] }, { rule: 'Term', ops: ['*'] }, { rule: 'Factor', ops: ['!', '-'], prefix: true },
            ],
        });
        const tokens = (s: string): string => s.replace(/\s+/g, ' ').trim();
        // R-TXT-119: tiny2.ebnf is in the old form, which the bracketed print gives back; the default print is the new form.
        expect(tokens(forwardEbnf(inv.metamodel, inv.record, { bracketed: true, explicit: true }))).toBe(tokens(tiny2));
        expect(tokens(forwardEbnf(inv.metamodel, inv.record, { explicit: true }))).toBe(tokens(legacyRequiredParts(tiny2)));
    });

    it('survives encode and decode of the record', () => {
        const back = decodeSyntax(encodeSyntax({ ...inv.record, primary: 'ebnf' }));
        expect(back.record?.classes?.Expr?.cascade).toEqual(inv.record.classes?.Expr?.cascade);
        // R-TXT-80: `primary` is kept by the encoder, absent reads as metamodel.
        expect(back.record?.primary).toBe('ebnf');
        expect(decodeSyntax(encodeSyntax(inv.record)).record?.primary).toBeUndefined();
    });

    it('parses by precedence and left associativity, the operator in op, and prints the text back', () => {
        const prog = 'program p {\n  var a : 0..15\n  while (a - 1 - 2 < 3 * a) do set a := -a\n}\n';
        const r = parseText(prog, g);
        expect(r.errors).toEqual([]);
        const byId = new Map(r.objects.map(o => [o.id, o]));
        const w = r.objects.find(o => o.cls === 'While')!;
        const lt = byId.get(w.slots.cond as string)!;
        expect([lt.cls, lt.slots.op]).toEqual(['BinaryExpr', '<']);
        const sub = byId.get(lt.slots.left as string)!;
        expect(sub.slots.op).toBe('-');
        expect(byId.get(sub.slots.left as string)!.slots.op).toBe('-');
        expect(byId.get(lt.slots.right as string)!.slots.op).toBe('*');
        const assign = r.objects.find(o => o.cls === 'Assign')!;
        expect(byId.get(assign.slots.value as string)!.cls).toBe('UnaryExpr');
        const printed = printTextModel(g, r.objects).text;
        expect(printed).toContain('a - 1 - 2 < 3 * a');
        expect(printed).toContain(':= -a');
    });

    it('parses gcd2; its print reads back to the same objects and prints the same text (layout is the printer\'s)', () => {
        const r = parseText(gcd2, g);
        expect(r.errors).toEqual([]);
        const printed = printTextModel(g, r.objects).text;
        expect(printed).toContain('!(a == b)');
        expect(printed).toContain('b < a');
        const again = parseText(printed, g);
        expect(again.errors).toEqual([]);
        const shape = (os: typeof r.objects): string[] => os.map(o => `${o.cls}:${JSON.stringify(o.slots.op ?? o.slots.value ?? o.slots.name ?? '')}`);
        expect(shape(again.objects)).toEqual(shape(r.objects));
        expect(printTextModel(g, again.objects).text).toBe(printed);
    });

    it('does not collapse a chain whose last rule has no "(" Expr_ ")": one shape issue, no BinaryExpr', () => {
        const broken = tiny2.replace('Atom      ::= IntLit | VarRef | "(" Expr_ ")" ;', 'Atom      ::= IntLit | VarRef ;');
        const b = inverseEbnf(broken);
        expect(b.issues.some(i => i.code === 'shape' && /cascade under Expr_ is not collapsed: Atom/.test(i.message))).toBe(true);
        expect(b.metamodel.classes.map(c => c.name)).not.toContain('BinaryExpr');
    });

    it('leaves form 1 alone: tiny.ebnf imports as before, no cascade', () => {
        const f1 = inverseEbnf(readFileSync(join(OPSEM, 'tiny', 'tiny.ebnf'), 'utf8'));
        expect(f1.issues).toEqual([]);
        expect(Object.values(f1.record.classes ?? {}).some(c => c.cascade)).toBe(false);
        expect(f1.metamodel.classes.map(c => c.name)).toEqual(expect.arrayContaining(['Add', 'Sub', 'Neg', 'Not']));
    });
});
