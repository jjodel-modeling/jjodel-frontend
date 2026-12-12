/**
 * P-2026-12-10-2045: the Model view of `tiny2.opsem` on gcd2 is the table of discovery §3.5 exactly, with the count of
 * hidden dashed edges settled (three, not four). Mutation bench in the commit message: dropping the conjunct
 * extractor, inverting the null of `following` on single-valued features, and no longer hiding the coinciding dashed
 * edges each turn this file red.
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
import type { TextObject } from '../../../codegen/textual/metamodel';
import { compileOpsem, opsemDynInfix, opsemPositionName } from '../opsemCompile';
import type { OpsemDyn } from '../opsemCompile';
import { opsemDropDoubleNegation, opsemGraph, opsemGuardSource } from '../opsemGraph';
import type { OpsemGraph } from '../opsemGraph';
import { parseOpsem } from '../opsemParse';
import type { OpsemDecl } from '../opsemTypes';

const DIR = join(__dirname, 'fixtures', 'tiny2');
const file = (name: string): string => readFileSync(join(DIR, name), 'utf8');
const SEMANTICS = file('tiny2.opsem');

const inv = inverseEbnf(file('tiny2.ebnf'));
const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);

function graphOf(program: string): { graph: OpsemGraph; objects: readonly TextObject[] } {
    const r = parseText(program, grammar);
    if (r.errors.length) throw new Error(JSON.stringify(r.errors));
    const compiled = compileOpsem(SEMANTICS, inv.metamodel, r.objects);
    if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
    const graph = opsemGraph(compiled, parseOpsem(SEMANTICS).spec, SEMANTICS);
    if (!graph) throw new Error('no graph');
    return { graph, objects: r.objects };
}

/** gcd2's statements by the names of discovery §3.5, found by structure, not by id. */
function gcd2Names(objects: readonly TextObject[]): Map<string, string> {
    const byId = new Map(objects.map(o => [o.id, o]));
    const slot = (id: string, f: string): string => {
        const v = byId.get(id)!.slots[f];
        return (Array.isArray(v) ? v[0] : v) as string;
    };
    const p = objects.find(o => o.cls === 'Program')!.id;
    const w = slot(p, 'body');
    const i = slot(w, 'body');
    const b1 = slot(i, 'then');
    const b2 = slot(i, 'else');
    const names = new Map<string, string>([[w, 'w'], [i, 'i'], [b1, 'b1'], [slot(b1, 'stmts'), 'a1'], [b2, 'b2'], [slot(b2, 'stmts'), 'a2']]);
    return new Map([...[...names].map(([id, n]) => [opsemPositionName(id), n] as [string, string]), ['done', 'done']]);
}

describe('opsemGraph: the Model view of tiny2 on gcd2 (discovery §3.5)', () => {
    const { graph, objects } = graphOf(file('gcd2.tiny'));
    const name = gcd2Names(objects);
    const n = (lit: string | null): string => (lit === null ? '?' : name.get(lit) ?? lit);

    it('has one node per position in preorder, done last, and starts on w', () => {
        expect(graph.nodes.map(x => n(x.lit))).toEqual(['w', 'i', 'b1', 'a1', 'b2', 'a2', 'done']);
        expect(n(graph.start)).toBe('w');
    });

    it('draws the eight solid edges of the table, residue as printed, writes beside', () => {
        const rows = graph.edges.map(e => [`r${e.rule}`, n(e.from), n(e.to), e.residue, e.writes.join(', ')]);
        expect(rows).toEqual([
            ['r1', 'b1', 'a1', '', ''],
            ['r1', 'b2', 'a2', '', ''],
            ['r2', 'a1', 'w', '', 'a := a - b'],
            ['r2', 'a2', 'w', '', 'b := b - a'],
            ['r3', 'w', 'i', '!(a == b)', ''],
            ['r4', 'w', 'done', 'a == b', ''],
            ['r5', 'i', 'b1', 'b < a', ''],
            ['r6', 'i', 'b2', '!(b < a)', ''],
        ]);
    });

    it('draws the six dashed next edges and hides the three that coincide with a solid one (R-OPS-15)', () => {
        expect(graph.links.map(l => [l.attr, n(l.from), n(l.to), l.hidden])).toEqual([
            ['next', 'w', 'done', true],
            ['next', 'i', 'w', false],
            ['next', 'b1', 'w', false],
            ['next', 'a1', 'w', true],
            ['next', 'b2', 'w', false],
            ['next', 'a2', 'w', true],
        ]);
        expect(graph.links.filter(l => !l.hidden).map(l => `${n(l.from)}→${n(l.to)}`)).toEqual(['i→w', 'b1→w', 'b2→w']);
    });

    it('keeps the source guard and the rule span for the tooltip and the editor link', () => {
        const r3 = graph.edges.find(e => e.rule === 3)!;
        expect(r3.guard).toBe('pc = w &  eval(w.cond)');
        expect(SEMANTICS.slice(r3.span!.start, r3.span!.end)).toBe('rule While w:  pc = w &  eval(w.cond)  -> pc := w.body');
        const r2 = graph.edges.find(e => e.rule === 2)!;
        expect(SEMANTICS.slice(r2.span!.start, r2.span!.end)).toBe('rule Assign a: pc = a                  -> pc := next(a), a.target.[value] := eval(a.value)');
    });
});

describe('opsemGraph: the Model view of tiny2.frag.opsem on gcd2 (P-2026-12-12-1110)', () => {
    const FRAG = file('tiny2.frag.opsem');
    const program = parseText(file('gcd2.tiny'), grammar);
    const compiled = compileOpsem(FRAG, inv.metamodel, program.objects);
    const graph = opsemGraph(compiled, parseOpsem(FRAG).spec, FRAG)!;
    const name = gcd2Names(program.objects);
    const n = (lit: string | null): string => (lit === null ? '?' : name.get(lit) ?? lit);
    const { graph: core } = graphOf(file('gcd2.tiny'));

    it('draws no generated initial: no dashed edge of it, no self-loop', () => {
        expect(compiled.statics?.has('initial')).toBe(true);
        expect(graph.links.filter(l => l.attr === 'initial')).toEqual([]);
        expect(graph.links.filter(l => l.from === l.to)).toEqual([]);
        expect(graph.edges.filter(e => e.from === e.to)).toEqual([]);
    });

    it('is the graph of tiny2.opsem: the same positions, solid edges and residues, the dashed final where tiny2 has next', () => {
        expect(graph.nodes.map(x => n(x.lit))).toEqual(['w', 'i', 'b1', 'a1', 'b2', 'a2', 'done']);
        expect(n(graph.start)).toBe('w');
        const solid = (g: OpsemGraph) => g.edges.map(e => [`r${e.rule}`, e.from, e.to, e.residue, e.writes.join(', ')]);
        expect(solid(graph)).toEqual(solid(core));
        expect(graph.links.map(l => [l.attr, n(l.from), n(l.to), l.hidden])).toEqual(core.links.map(l => [l.attr === 'next' ? 'final' : l.attr, n(l.from), n(l.to), l.hidden]));
    });
});

describe('opsemGraph: following in a block', () => {
    it('chains two statements of one block through next, not through the owner', () => {
        const { graph, objects } = graphOf('program p {\n  var a : 0..3 = 0\n  set a := 1\n  set a := 2\n}\n');
        const body = objects.find(o => o.cls === 'Program')!.slots.body as string[];
        const [s1, s2] = body.map(opsemPositionName);
        expect(graph.links.map(l => [l.from, l.to])).toEqual([[s1, s2], [s2, 'done']]);
        expect(graph.edges.map(e => [e.from, e.to])).toEqual([[s1, s2], [s2, 'done']]);
    });
});

describe('opsemGuardSource', () => {
    const pcIs = (lit: string): OpsemDyn => ({ k: 'bin', op: '=', a: { k: 'pc' }, b: { k: 'pos', lit } });
    const x: OpsemDyn = { k: 'var', attr: 'x' };

    it('takes the one pc conjunct as the source, either way round', () => {
        expect(opsemGuardSource({ k: 'bin', op: '&', a: pcIs('s_1'), b: x })).toEqual({ from: 's_1', residue: 'x' });
        expect(opsemGuardSource({ k: 'bin', op: '=', a: { k: 'pos', lit: 's_2' }, b: { k: 'pc' } })).toEqual({ from: 's_2', residue: '' });
    });

    it('gives a ghost source, never a guess, without exactly one pc conjunct', () => {
        const notDone: OpsemDyn = { k: 'bin', op: '!=', a: { k: 'pc' }, b: { k: 'pos', lit: 'done' } };
        expect(opsemGuardSource({ k: 'bin', op: '&', a: notDone, b: x })).toEqual({ from: null, residue: 'pc != done & x' });
        expect(opsemGuardSource({ k: 'bin', op: '&', a: pcIs('s_1'), b: pcIs('s_2') }).from).toBeNull();
        expect(opsemGuardSource({ k: 'bin', op: '|', a: pcIs('s_1'), b: x }).from).toBeNull();
    });

    it('prints the residue without double negation, in both branches (R-OPS-21)', () => {
        const notNot = (e: OpsemDyn): OpsemDyn => ({ k: 'un', op: '!', a: { k: 'un', op: '!', a: e } });
        expect(opsemGuardSource({ k: 'bin', op: '&', a: pcIs('s_1'), b: notNot(x) })).toEqual({ from: 's_1', residue: 'x' });
        expect(opsemGuardSource({ k: 'bin', op: '|', a: pcIs('s_1'), b: notNot(x) })).toEqual({ from: null, residue: 'pc == s_1 | x' });
    });
});

describe('opsemDropDoubleNegation (R-OPS-21)', () => {
    const v = (attr: string): OpsemDyn => ({ k: 'var', attr });
    const not = (a: OpsemDyn): OpsemDyn => ({ k: 'un', op: '!', a });
    const neg = (a: OpsemDyn): OpsemDyn => ({ k: 'un', op: '-', a });
    const eq: OpsemDyn = { k: 'bin', op: '=', a: v('a'), b: v('b') };
    const show = (e: OpsemDyn): string => opsemDynInfix(opsemDropDoubleNegation(e));

    it('drops !! and keeps one ! of !!!', () => {
        expect(show(not(not(v('x'))))).toBe('x');
        expect(show(not(not(not(v('x')))))).toBe('!x');
        expect(show(not(not(not(not(eq)))))).toBe('a == b');
    });

    it('drops it at every depth: under &, under a single !', () => {
        expect(show({ k: 'bin', op: '&', a: v('y'), b: not(not(eq)) })).toBe('y & a == b');
        expect(show(not({ k: 'bin', op: '&', a: not(not(v('x'))), b: v('y') }))).toBe('!(x & y)');
    });

    it('changes nothing else: one !, unary minus, no De Morgan', () => {
        expect(show(not(eq))).toBe('!(a == b)');
        expect(show(neg(neg(v('x'))))).toBe(opsemDynInfix(neg(neg(v('x')))));
        expect(show(not({ k: 'bin', op: '&', a: v('x'), b: v('y') }))).toBe('!(x & y)');
    });
});

describe('opsemDynInfix', () => {
    const v = (attr: string): OpsemDyn => ({ k: 'var', attr });
    const bin = (op: '&' | '|' | '-' | '<' | '*' | '+', a: OpsemDyn, b: OpsemDyn): OpsemDyn => ({ k: 'bin', op, a, b });

    it('puts parentheses only where precedence needs them', () => {
        expect(opsemDynInfix(bin('|', bin('&', v('a'), v('b')), v('c')))).toBe('a & b | c');
        expect(opsemDynInfix(bin('&', bin('|', v('a'), v('b')), v('c')))).toBe('(a | b) & c');
        expect(opsemDynInfix(bin('-', v('a'), bin('-', v('b'), v('c'))))).toBe('a - (b - c)');
        expect(opsemDynInfix(bin('-', bin('-', v('a'), v('b')), v('c')))).toBe('a - b - c');
        expect(opsemDynInfix(bin('*', bin('+', v('a'), v('b')), v('c')))).toBe('(a + b) * c');
        expect(opsemDynInfix(bin('<', bin('+', v('a'), { k: 'int', v: 1 }), v('b')))).toBe('a + 1 < b');
    });
});

describe('opsemParse spans (R-OPS-20)', () => {
    it('records the rule and guard spans from the head to the last token', () => {
        const text = 'control S\nrule S s : pc = s & s.[x] = 1 -> pc := done\n';
        const rule = parseOpsem(text).spec.decls.find((d): d is Extract<OpsemDecl, { k: 'rule' }> => d.k === 'rule')!;
        expect(text.slice(rule.span!.start, rule.span!.end)).toBe('rule S s : pc = s & s.[x] = 1 -> pc := done');
        expect(text.slice(rule.guardSpan!.start, rule.guardSpan!.end)).toBe('pc = s & s.[x] = 1');
    });
});
