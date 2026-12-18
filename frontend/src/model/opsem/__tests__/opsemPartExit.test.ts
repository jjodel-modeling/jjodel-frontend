/**
 * P-2026-12-18-0816 (R-OPS-75), acceptance 5: every semantics of the repo that does not leave a part with a guard or an
 * effect compiles to the same program, trace, operations and `.smv` as before the prompt. The hashes were measured on
 * the compiler of 6f9f39384 (the prompt's base), in a worktree of that commit, with this file's own `fingerprint`; the
 * Pascal-0 entries there read the fixture of that commit, here the For it replaced, inline (`OLD_SEMANTICS`). Only the
 * new warning `fragment-no-else` is left out of the diagnostics: an old semantics may get it, and nothing else changes.
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf, namedIds } from '../../../codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../codegen/textual/concreteGrammar';
import { styleOf } from '../../../codegen/textual/style';
import { parseText } from '../../../codegen/textual/parser';
import { compileOpsem } from '../opsemCompile';
import type { OpsemCompileResult } from '../opsemCompile';
import { opsemToSmv } from '../opsemSmv';

const FIX = join(__dirname, 'fixtures');
const read = (p: string): string => readFileSync(join(FIX, p), 'utf8');

function language(ebnf: string): { mm: ReturnType<typeof inverseEbnf>['metamodel']; parse: (t: string) => ReturnType<typeof parseText>['objects'] } {
    const inv = inverseEbnf(read(ebnf));
    const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
    const grammar = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
    return {
        mm: inv.metamodel,
        parse: t => {
            const r = parseText(t, grammar);
            if (r.errors.length) throw new Error(`parse: ${JSON.stringify(r.errors.slice(0, 2))}`);
            return r.objects;
        },
    };
}

const plain = (_k: string, v: unknown): unknown => (v instanceof Map ? [...v] : v instanceof Set ? [...v] : v);
function fingerprint(c: OpsemCompileResult): string {
    const smv = c.ok ? opsemToSmv(c) : undefined;
    const diagnostics = c.diagnostics.filter(d => d.code !== 'fragment-no-else');
    return createHash('sha256')
        .update(JSON.stringify([c.ok, c.program, c.trace, c.dyn, c.free, c.statics, diagnostics, smv === undefined ? null : smv.ok ? smv.smv : smv], plain))
        .digest('hex').slice(0, 16);
}

/** The For of Pascal-0 before P-2026-12-18-0816, with its `f.[active]`: the fixture of 6f9f39384, rebuilt. */
const NEW_FOR = `  f -> test eval(f.from) <= eval(f.to) {
    true  -> f.body / f.var.[value] := eval(f.from), f.[limit] := eval(f.to)
    false -> final
  }
  final(f.body) -> f.body [f.var.[value] < f.[limit]] / f.var.[value] := f.var.[value] + 1
  final(f.body) -> final [else]
`;
const OLD_FOR = `  f -> f.body [!f.[active] & eval(f.from) <= eval(f.to)] / f.var.[value] := eval(f.from), f.[limit] := eval(f.to), f.[active] := true
  f -> final  [!f.[active] & eval(f.from) > eval(f.to)]
  f -> f.body [f.[active] & f.var.[value] < f.[limit]] / f.var.[value] := f.var.[value] + 1
  f -> final  [f.[active] & f.var.[value] >= f.[limit]] / f.[active] := false
  final(f.body) -> f
`;
const LIMIT_DECL = 'state For f .[limit] : domain(f.var.type)\n  where domain(BoolType) = bool ; domain(RangeType r) = r.lo .. r.hi\n';
const P0 = read('pascal0/pascal0.frag.opsem');
const OLD_SEMANTICS = P0.replace(NEW_FOR, OLD_FOR).replace(LIMIT_DECL, `${LIMIT_DECL}state For f .[active] : bool init false\n`);
const IF_FRAGMENT = 'fragment If i {\n  i -> test eval(i.cond) {\n    true  -> i.then\n    false -> i.else ?? final\n  }\n  final(i.then) -> final\n  final(i.else) -> final\n}\n';
const IF_RULES = `rule If i: pc = i &  eval(i.cond) -> pc := initial(i.then)
rule If i: pc = i & !eval(i.cond) -> pc := case i.else of Stmt s: initial(s) ; else: final(i)
attr final(If i . then s) = final(i)
attr final(If i . else s) = final(i)
`;

const PASCAL = ['goldbach.pas', 'edge.pas', 'overflow.pas', 'divzero.pas', 'guarded.pas', 'nearest.pas'];
/** Per language: the semantics and the programs, as files under `fixtures/` or, for Pascal-0, inline. */
const SUITES: readonly { readonly ebnf: string; readonly semantics: Record<string, string>; readonly programs: readonly string[] }[] = [
    { ebnf: 'tiny/tiny.ebnf', semantics: { 'tiny.opsem': read('tiny/tiny.opsem') }, programs: ['tiny/gcd.tiny', 'tiny/gcd_free.tiny', 'tiny/overflow.tiny'] },
    {
        ebnf: 'tiny2/tiny2.ebnf',
        semantics: { 'tiny2.opsem': read('tiny2/tiny2.opsem'), 'tiny2.frag.opsem': read('tiny2/tiny2.frag.opsem'), 'tiny2.owner.opsem': read('tiny2/tiny2.owner.opsem') },
        programs: ['tiny2/gcd2.tiny', 'tiny2/gcd2_free.tiny'],
    },
    { ebnf: 'tiny3/tiny3.ebnf', semantics: { 'tiny3.opsem': read('tiny3/tiny3.opsem'), 'tiny3.frag.opsem': read('tiny3/tiny3.frag.opsem') }, programs: ['tiny3/loop3.tiny', 'tiny3/uncaught3.tiny'] },
    { ebnf: 'tiny4/tiny4.ebnf', semantics: { 'tiny4.opsem': read('tiny4/tiny4.opsem'), 'tiny4.frag.opsem': read('tiny4/tiny4.frag.opsem') }, programs: ['tiny4/for4.tiny'] },
    {
        ebnf: 'pascal0/pascal0.ebnf',
        semantics: { 'pascal0.frag.opsem@6f9f39384': OLD_SEMANTICS, 'pascal0.rules@6f9f39384': OLD_SEMANTICS.replace(IF_FRAGMENT, IF_RULES) },
        programs: PASCAL.map(p => `pascal0/${p}`),
    },
];

/** Measured at 6f9f39384 (see the header). */
const BEFORE: Record<string, string> = {
    'tiny.opsem tiny/gcd.tiny': 'a568e612e93cd7a1',
    'tiny.opsem tiny/gcd_free.tiny': 'f423bdbe00b3ee75',
    'tiny.opsem tiny/overflow.tiny': 'c1c7179e8802c173',
    'tiny2.opsem tiny2/gcd2.tiny': 'dca63759bd0afbc1',
    'tiny2.opsem tiny2/gcd2_free.tiny': 'e6bd2fb7afec746b',
    'tiny2.frag.opsem tiny2/gcd2.tiny': 'c4b3be50660471d4',
    'tiny2.frag.opsem tiny2/gcd2_free.tiny': '22b2c46ec0c996ae',
    'tiny2.owner.opsem tiny2/gcd2.tiny': '6f99ae9ed2b1bf6b',
    'tiny2.owner.opsem tiny2/gcd2_free.tiny': 'df8df7c1b75fec12',
    'tiny3.opsem tiny3/loop3.tiny': '389803e11fc75410',
    'tiny3.opsem tiny3/uncaught3.tiny': 'eab126ccad91b768',
    'tiny3.frag.opsem tiny3/loop3.tiny': '44245ab4cd5c3556',
    'tiny3.frag.opsem tiny3/uncaught3.tiny': '48f9cbd96b520a30',
    'tiny4.opsem tiny4/for4.tiny': 'b89005ea5ef16e09',
    'tiny4.frag.opsem tiny4/for4.tiny': '98dbf7b65105a7ce',
    'pascal0.frag.opsem@6f9f39384 pascal0/goldbach.pas': '93faae658b6e4cb8',
    'pascal0.frag.opsem@6f9f39384 pascal0/edge.pas': '9941f5b4f76182a2',
    'pascal0.frag.opsem@6f9f39384 pascal0/overflow.pas': '7789b9d157057c38',
    'pascal0.frag.opsem@6f9f39384 pascal0/divzero.pas': 'd951be3369f3e159',
    'pascal0.frag.opsem@6f9f39384 pascal0/guarded.pas': '12b2bd8d04a5e1b8',
    'pascal0.frag.opsem@6f9f39384 pascal0/nearest.pas': '61bd52a1a6c52e23',
    'pascal0.rules@6f9f39384 pascal0/goldbach.pas': 'a704eba1fe00884d',
    'pascal0.rules@6f9f39384 pascal0/edge.pas': '2854c6fb7c872798',
    'pascal0.rules@6f9f39384 pascal0/overflow.pas': '7789b9d157057c38',
    'pascal0.rules@6f9f39384 pascal0/divzero.pas': 'd951be3369f3e159',
    'pascal0.rules@6f9f39384 pascal0/guarded.pas': 'f61fba59b96c0578',
    'pascal0.rules@6f9f39384 pascal0/nearest.pas': 'f4e9f761210240ad',
};

describe('P-2026-12-18-0816: the semantics that leave no part with a guard compile as before (acceptance 5)', () => {
    it('the For of 6f9f39384 is rebuilt inline: the fixture now has the new one', () => {
        expect(P0).toContain(NEW_FOR);
        expect(OLD_SEMANTICS).not.toContain('[else]');
        expect(OLD_SEMANTICS).toContain('state For f .[active] : bool init false');
    });

    it('programs, traces, operations, .smv and diagnostics byte for byte, on every semantics and program', () => {
        const got: Record<string, string> = {};
        for (const s of SUITES) {
            const lang = language(s.ebnf);
            for (const [name, text] of Object.entries(s.semantics)) {
                for (const p of s.programs) got[`${name} ${p}`] = fingerprint(compileOpsem(text, lang.mm, lang.parse(read(p))));
            }
        }
        expect(got).toEqual(BEFORE);
    }, 120_000);
});
