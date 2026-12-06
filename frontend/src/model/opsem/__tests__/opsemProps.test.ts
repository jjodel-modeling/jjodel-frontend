/**
 * opsemProps: the property text of an opsem program to an `OlSpec`, the reach query, the evaluation of a watch on an
 * OL state (P-2026-12-06-2350, lane L-A of docs/discovery/discovery_2026-12-06_run_debug_verify.md §5). On Tiny form 2
 * (`fixtures/tiny2/`), whose gcd2 compiles to the object `gcd2` with the variables `a`, `b`, `even`.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf, namedIds } from '../../../codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../codegen/textual/concreteGrammar';
import { styleOf } from '../../../codegen/textual/style';
import { parseText } from '../../../codegen/textual/parser';
import { olToSmv } from '../../objectLayer/olToSmv';
import type { OlFormula, OlSpec } from '../../objectLayer/olTypes';
import { compileOpsem, opsemPositionName } from '../opsemCompile';
import { evalOpsemWatch, opsemPropContext, opsemProperty, reachQuery } from '../opsemProps';
import type { OpsemPropContext } from '../opsemProps';

const DIR = join(__dirname, 'fixtures', 'tiny2');
const file = (name: string): string => readFileSync(join(DIR, name), 'utf8');
const inv = inverseEbnf(file('tiny2.ebnf'));
const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);

const parsed = parseText(file('gcd2.tiny'), grammar);
const compiled = compileOpsem(file('tiny2.opsem'), inv.metamodel, parsed.objects);
if (!compiled.ok || !compiled.trace || !compiled.program) throw new Error(JSON.stringify(compiled.diagnostics));
const program = compiled.program;
const ctx: OpsemPropContext = opsemPropContext(compiled.trace);
const ifId = parsed.objects.find(o => o.cls === 'If')!.id;
const IF_LIT = opsemPositionName(ifId);

const spec = (text: string, kind: 'invariant' | 'ltl' | 'ctl'): OlSpec => {
    const r = opsemProperty(text, kind, ctx);
    if (!r.ok) throw new Error(r.message);
    return r.spec;
};
const refusal = (text: string, kind: 'invariant' | 'ltl' | 'ctl'): string => {
    const r = opsemProperty(text, kind, ctx);
    if (r.ok) throw new Error(`accepted: ${text}`);
    return r.message;
};
/** The spec lines nuXmv reads for `specs` on gcd2: the last ones of the `.smv`. */
const printed = (...specs: OlSpec[]): string[] => {
    const r = olToSmv({ ...program, properties: specs });
    if (!r.ok) throw new Error(JSON.stringify(r.defects));
    return r.smv.split('\n').filter(l => /^(INVARSPEC|LTLSPEC|CTLSPEC) /.test(l)).slice(-specs.length);
};
const shape = (f: OlFormula): string => {
    switch (f.kind) {
        case 'atom': return 'atom';
        case 'halted': return 'halted';
        case 'and': case 'or': case 'implies': case 'U': return `${f.kind}(${shape(f.left)},${shape(f.right)})`;
        default: return `${f.kind}(${shape(f.arg)})`;
    }
};

describe('the context of a compiled program', () => {
    it('names the object and the variables, and maps every position id to its pc literal (mutant: positions keyed by literal)', () => {
        expect(ctx.object).toBe('gcd2');
        expect([...ctx.vars].sort()).toEqual(['a', 'b', 'even']);
        expect(ctx.positions.get(ifId)).toBe(IF_LIT);
    });
});

describe('opsemProperty: the text to an OlSpec over the program variables', () => {
    it('F (done and a == b) is the LTL spec F (gcd2_pc = done & gcd2_a = gcd2_b) (mutants: done not the pc predicate; a variable not bound to the object)', () => {
        const s = spec('F (done and a == b)', 'ltl');
        expect(s.kind).toBe('ltl');
        expect(shape(s.formula)).toBe('F(and(atom,atom))');
        expect(printed(s)).toEqual(['LTLSPEC F ((gcd2_pc = done) & (gcd2_a = gcd2_b));']);
    });

    it('at("<id>") is pc at that statement, by its M1 id; an id that is no position is refused by name (mutants: the id used as the literal; an unknown id accepted)', () => {
        expect(printed(spec(`at("${ifId}") implies b != 0`, 'invariant'))).toEqual([`INVARSPEC ((gcd2_pc = ${IF_LIT}) -> (gcd2_b != 0));`]);
        expect(refusal('at("nope") implies b != 0', 'invariant')).toMatch(/nope/);
    });

    it('a whole JjEL atom keeps its parentheses, operators and literals; pc reads the position (mutant: a leading parenthesis read as a group)', () => {
        expect(printed(spec('(a + b) == 20', 'invariant'))).toEqual(['INVARSPEC ((gcd2_a + gcd2_b) = 20);']);
        expect(printed(spec("G (pc == 'done' implies a == b)", 'ltl'))).toEqual(['LTLSPEC G ((gcd2_pc = done) -> (gcd2_a = gcd2_b));']);
    });

    it('not, or, U, halted and the CTL operators build the skeleton (mutant: U read as a name)', () => {
        expect(shape(spec('not halted', 'invariant').formula)).toBe('not(halted)');
        expect(shape(spec('(a > 0) U done', 'ltl').formula)).toBe('U(atom,atom)');
        expect(shape(spec('AG (b == 0 implies AF done)', 'ctl').formula)).toBe('AG(implies(atom,AF(atom)))');
        expect(shape(spec('EF done or even', 'ctl').formula)).toBe('or(EF(atom),atom)');
    });

    it('the kind decides the operators: none in an invariant, G F X U in LTL, AG..EX in CTL (mutants: an LTL operator in CTL accepted; a temporal invariant accepted)', () => {
        expect(refusal('F done', 'invariant')).toMatch(/invariant/);
        expect(refusal('AG done', 'ltl')).toMatch(/CTL/);
        expect(refusal('G done', 'ctl')).toMatch(/LTL/);
        expect(refusal('done U even', 'ctl')).toMatch(/U/);
    });

    it('-> is refused with a pointer to implies (CLAUDE.md §12.6: -> belongs to JjTL) (mutant: -> passed to JjEL)', () => {
        expect(refusal('G (done -> a == b)', 'ltl')).toMatch(/implies/);
    });

    it('an unknown name, an empty text and an unbalanced parenthesis are refused with a message (mutants: an unknown name printed; a crash)', () => {
        expect(refusal('c == 0', 'invariant')).toMatch(/\bc\b/);
        expect(refusal('   ', 'invariant').length).toBeGreaterThan(0);
        expect(refusal('G (done', 'ltl').length).toBeGreaterThan(0);
        expect(refusal('G', 'ltl').length).toBeGreaterThan(0);
    });
});

describe('reachQuery: can the program be at a statement with a condition', () => {
    it('is the invariant not (at and condition): false means reachable (memo §9) (mutant: the condition not negated)', () => {
        const r = reachQuery(ifId, 'b == 0', ctx);
        if (!r.ok) throw new Error(r.message);
        expect(r.spec.kind).toBe('invar');
        expect(shape(r.spec.formula)).toBe('not(and(atom,atom))');
        expect(printed(r.spec)).toEqual([`INVARSPEC !((gcd2_pc = ${IF_LIT}) & (gcd2_b = 0));`]);
    });

    it('without a condition it asks for the statement alone; a bad condition or id is refused (mutants: an empty condition read as false; an unknown id accepted)', () => {
        const r = reachQuery(ifId, null, ctx);
        if (!r.ok) throw new Error(r.message);
        expect(shape(r.spec.formula)).toBe('not(atom)');
        expect(reachQuery('nope', 'b == 0', ctx).ok).toBe(false);
        expect(reachQuery(ifId, 'F done', ctx).ok).toBe(false);
    });
});

describe('evalOpsemWatch: a watch on an OL state', () => {
    const state = (vals: Record<string, string | number | boolean>, halted = false) => ({ read: (attr: string) => vals[attr], halted });

    it('a conditional breakpoint holds at its statement with its condition, and not elsewhere (mutants: at ignored; the condition ignored)', () => {
        const text = `at("${ifId}") and b == 0`;
        expect(evalOpsemWatch(text, ctx, state({ pc: IF_LIT, a: 3, b: 0, even: false }))).toEqual({ ok: true, value: true });
        expect(evalOpsemWatch(text, ctx, state({ pc: IF_LIT, a: 3, b: 1, even: false }))).toEqual({ ok: true, value: false });
        expect(evalOpsemWatch(text, ctx, state({ pc: 'done', a: 3, b: 0, even: false }))).toEqual({ ok: true, value: false });
    });

    it('done and halted read the state; implies and not evaluate (mutant: halted read as false)', () => {
        expect(evalOpsemWatch('done implies a == b', ctx, state({ pc: 'done', a: 4, b: 4, even: true }))).toEqual({ ok: true, value: true });
        expect(evalOpsemWatch('not halted', ctx, state({ pc: 'done', a: 4, b: 4, even: true }, true))).toEqual({ ok: true, value: false });
    });

    it('a temporal operator, a value that is not a boolean, an unknown name and an absent value are defects of the watch (mutant: a non-boolean read as false)', () => {
        const s = state({ pc: IF_LIT, a: 3, b: 1, even: false });
        for (const text of ['G done', 'a + b', 'c == 0']) expect(evalOpsemWatch(text, ctx, s).ok).toBe(false);
        expect(evalOpsemWatch('b == 0', ctx, state({ pc: IF_LIT })).ok).toBe(false);
    });
});
