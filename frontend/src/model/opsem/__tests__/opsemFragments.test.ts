/**
 * P-2026-12-10-2351: the Fragments of `tiny2.opsem` over the metamodel of `tiny2.ebnf` are the table of the prompt
 * exactly; composed on a model they give what `opsemGraph` gives on it (R-OPS-13), on gcd2, gcd2_free, a program with
 * an empty block, a block of two and a while inside an if, and on a variant whose owner case has overlapping arms;
 * what the classes cannot decide is a ghost (R-OPS-23). Mutation bench in the commit message: the last matching
 * owner arm instead of the first, `following` not null on a single-valued sub-position, the «empty» alternative
 * dropped, the exit chase stopped after one owner each turn this file red.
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
import { checkOpsem } from '../opsemCheck';
import { compileOpsem, lintOpsem } from '../opsemCompile';
import { opsemCompose, opsemFragments } from '../opsemFragments';
import type { OpsemFragEnd, OpsemFragment, OpsemFragments } from '../opsemFragments';
import { opsemGraph } from '../opsemGraph';
import { parseOpsem } from '../opsemParse';

const DIR = join(__dirname, 'fixtures', 'tiny2');
const file = (name: string): string => readFileSync(join(DIR, name), 'utf8');
const SEMANTICS = file('tiny2.opsem');

const inv = inverseEbnf(file('tiny2.ebnf'));
const mm = inv.metamodel;
const resolved = resolveAnnotations(inv.record, namedIds(mm), mm);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(mm), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);

function fragmentsOf(text: string): OpsemFragments {
    const parsed = parseOpsem(text);
    if (parsed.errors.length) throw new Error(JSON.stringify(parsed.errors));
    const errors = checkOpsem(parsed.spec, mm).filter(d => d.severity === 'error');
    if (errors.length) throw new Error(JSON.stringify(errors));
    const f = opsemFragments(parsed.spec, mm, text);
    if (!f) throw new Error('no fragments');
    return f;
}

const show = (e: OpsemFragEnd): string => {
    switch (e.k) {
        case 'entry': return 'I';
        case 'sub': return e.feature;
        case 'place': return `${e.feature}.${e.place}`;
        case 'ghost': return `?${e.text}`;
        default: return e.k;
    }
};

const solid = (f: OpsemFragment): string[] => f.edges.map(e => {
    const head = `${e.rule === null ? 'start' : `r${e.rule}`} ${show(e.from)} → ${show(e.to)}`;
    const label = [e.guard ? `[${e.guard}]` : '', e.alt ? (e.alt.empty ? '«empty»' : '«non-empty»') : '', ...e.effects.map(x => `; ${x}`)].filter(Boolean);
    return [head, ...label].join(' ');
});
const dashed = (f: OpsemFragment): string[] => f.links.map(l => `${l.attr} ${show(l.from)} → ${show(l.to)}`);

describe('opsemFragments: tiny2 over the metamodel of tiny2.ebnf (the prompt\'s table)', () => {
    const frags = fragmentsOf(SEMANTICS);
    const byCls = new Map(frags.fragments.map(f => [f.cls, f]));

    it('has the frame Program first, then one fragment per concrete statement class', () => {
        expect(frags.fragments[0]).toMatchObject({ cls: 'Program', binder: 'p', frame: true });
        expect(frags.fragments.filter(f => !f.frame).map(f => f.cls).sort()).toEqual(['Assign', 'Block', 'If', 'While']);
        expect(frags.fragments.filter(f => f.frame).map(f => f.cls)).toEqual(['Program']);
    });

    it('While w', () => {
        const f = byCls.get('While')!;
        expect(f.binder).toBe('w');
        expect(solid(f)).toEqual(['r3 self → body [eval(w.cond)]', 'r4 self → exit [!eval(w.cond)]']);
        expect(dashed(f)).toEqual(['next body → self']);
        expect(f.nodes.map(n => `${n.kind}:${n.label}`)).toEqual(['entry:', 'self:w', 'sub:w.body', 'exit:next(w)']);
    });

    it('If i', () => {
        const f = byCls.get('If')!;
        expect(solid(f)).toEqual(['r5 self → then [eval(i.cond)]', 'r6 self → else [!eval(i.cond)]']);
        expect(dashed(f)).toEqual(['next then → exit', 'next else → exit']);
    });

    it('Block k', () => {
        const f = byCls.get('Block')!;
        expect(solid(f)).toEqual(['r1 self → stmts.first «non-empty»', 'r1 self → exit «empty»']);
        expect(dashed(f)).toEqual(['next stmts.element → stmts.following', 'next stmts.last → exit']);
        expect(f.nodes.filter(n => n.parent === 'block:stmts').map(n => n.label)).toEqual(['first', 'element', 'following', 'last']);
    });

    it('Assign a', () => {
        const f = byCls.get('Assign')!;
        expect(solid(f)).toEqual(['r2 self → exit ; a.target.[value] := eval(a.value)']);
        expect(dashed(f)).toEqual([]);
    });

    it('Program p (frame): no self, no exit', () => {
        const f = byCls.get('Program')!;
        expect(solid(f)).toEqual(['start I → body.first «non-empty»', 'start I → done «empty»']);
        expect(dashed(f)).toEqual(['next body.element → body.following', 'next body.last → done']);
        expect(f.nodes.some(n => n.kind === 'self' || n.kind === 'exit')).toBe(false);
        expect(f.rules.map(r => r.text)).toEqual(['start Program p = entry(p.body)']);
    });

    it('keeps the rule lines of a fragment, sliced from the text, and names the arm of a dashed edge', () => {
        const f = byCls.get('While')!;
        expect(f.rules.map(r => [r.rule, r.text])).toEqual([
            [3, 'rule While w:  pc = w &  eval(w.cond)  -> pc := w.body'],
            [4, 'rule While w:  pc = w & !eval(w.cond)  -> pc := next(w)'],
        ]);
        expect(f.links[0].via).toBe('next(Stmt s) · case s.owner of While w: w');
    });
});

// ── the cross-check (R-OPS-13) ───────────────────────────────────────────────

const objectsOf = (program: string): readonly TextObject[] => {
    const r = parseText(program, grammar);
    if (r.errors.length) throw new Error(JSON.stringify(r.errors));
    return r.objects;
};

function crossCheck(semantics: string, objects: readonly TextObject[]): void {
    const compiled = compileOpsem(semantics, mm, objects);
    if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
    const graph = opsemGraph(compiled, parseOpsem(semantics).spec, semantics)!;
    const composed = opsemCompose(fragmentsOf(semantics), mm, objects);
    if ('error' in composed) throw new Error(composed.error);
    const c = composed.composition;
    const set = (xs: readonly string[]) => [...new Set(xs)].sort();
    expect(c.start).toBe(graph.start);
    expect(set(c.edges.map(e => `r${e.rule} ${e.id} ${e.from} → ${e.to}`))).toEqual(set(graph.edges.map(e => `r${e.rule} ${e.id} ${e.from} → ${e.to}`)));
    expect(c.edges.length).toBe(graph.edges.length);
    expect(set(c.links.map(l => `${l.attr} ${l.from} → ${l.to}`))).toEqual(set(graph.links.map(l => `${l.attr} ${l.from} → ${l.to}`)));
    expect(c.links.length).toBe(graph.links.length);
}

/** An empty block, a block of three, a while inside an if, a statement after them. */
const INLINE = [
    'program p {',
    '  var a : 0..3 = 0',
    '  { }',
    '  if (a < 2)',
    '    then while (a < 2) do { set a := a + 1 set a := a + 1 set a := a - 1 }',
    '    else { }',
    '  set a := 0',
    '}',
    '',
].join('\n');

/** tiny2 with an owner case whose last arm matches every statement owner: the first matching arm must win. */
const OVERLAP = SEMANTICS.replace('While w: w ; If i: next(i)', 'While w: w ; If i: next(i) ; Stmt t: done');

describe('opsemCompose: the fragments composed on a model are the Model view (R-OPS-13)', () => {
    it('gcd2', () => crossCheck(SEMANTICS, objectsOf(file('gcd2.tiny'))));
    it('gcd2_free', () => crossCheck(SEMANTICS, objectsOf(file('gcd2_free.tiny'))));
    it('an empty block, a block of three, a while inside an if', () => {
        const objects = objectsOf(INLINE);
        const blocks = objects.filter(o => o.cls === 'Block').map(o => (o.slots.stmts as unknown[] | undefined)?.length ?? 0);
        expect(blocks.sort()).toEqual([0, 0, 3]);
        crossCheck(SEMANTICS, objects);
    });
    it('an owner case with overlapping arms takes the first', () => {
        expect(OVERLAP).not.toBe(SEMANTICS);
        crossCheck(OVERLAP, objectsOf(file('gcd2.tiny')));
        crossCheck(OVERLAP, objectsOf(INLINE));
    });
});

describe('opsemFragments: a ghost, never a guess (R-OPS-23)', () => {
    // `next` of a While differs from that of the other statements: in a fragment that owns a Stmt, the classes do not decide it.
    const GHOST = `${SEMANTICS}\nattr next(While v) = v.following ?? done\n`;

    it('draws the value as a ghost labelled with the expression, and the composition refuses it', () => {
        const frags = fragmentsOf(GHOST);
        const f = frags.fragments.find(x => x.cls === 'If')!;
        expect(dashed(f)).toEqual(['next then → ?next(i.then)', 'next else → ?next(i.else)']);
        expect(f.nodes.filter(n => n.kind === 'ghost').map(n => n.label)).toEqual(['next(i.then)', 'next(i.else)']);
        expect('error' in opsemCompose(frags, mm, objectsOf(file('gcd2.tiny')))).toBe(true);
    });
});

// ── the fragment form, read as written (P-2026-12-12-1050, slice S3) ─────────

const FRAG = file('tiny2.frag.opsem');

/** One class (Assign) hand-written in the fragment text, after Block so the rule numbers are those of tiny2 (F1). */
const MIXED = FRAG.replace(/fragment Assign a \{\n {2}a -> final \/ a\.target\.\[value\] := eval\(a\.value\)\n\}/,
    'rule Assign a: pc = a -> pc := final(a), a.target.[value] := eval(a.value)');

function writtenOf(text: string): OpsemFragments {
    const lint = lintOpsem(text, mm);
    const errors = lint.diagnostics.filter(d => d.severity === 'error');
    if (errors.length) throw new Error(JSON.stringify(errors));
    const f = opsemFragments(lint.spec, mm, text);
    if (!f) throw new Error('no fragments');
    return f;
}

function composed(frags: OpsemFragments, objects: readonly TextObject[]) {
    const c = opsemCompose(frags, mm, objects);
    if ('error' in c) throw new Error(c.error);
    return c.composition;
}

const set = (xs: readonly string[]) => [...new Set(xs)].sort();
const solidOf = (edges: readonly { rule: number; id: string; from: string | null; to: string | null }[]) => edges.map(e => `r${e.rule} ${e.id} ${e.from} → ${e.to}`);
const dashedOf = (links: readonly { attr: string; from: string; to: string }[], rename: Record<string, string> = {}) =>
    links.map(l => `${rename[l.attr] ?? l.attr} ${l.from} → ${l.to}`);

/**
 * R-OPS-13 on a fragment text: the composition of the fragments as read equals the Model view of the compiled program.
 * One difference by construction, asserted and not hidden: the Model view also draws the generated `initial` as a
 * dashed edge (report §3.3, finding 1; S4 drops it), and on Tiny that is a self-loop on every position.
 */
function crossCheckWritten(text: string, objects: readonly TextObject[]): void {
    const compiled = compileOpsem(text, mm, objects);
    if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
    const graph = opsemGraph(compiled, parseOpsem(text).spec, text)!;
    const c = composed(writtenOf(text), objects);
    expect(c.start).toBe(graph.start);
    expect(set(solidOf(c.edges))).toEqual(set(solidOf(graph.edges)));
    expect(c.edges.length).toBe(graph.edges.length);
    const initial = graph.links.filter(l => l.attr === 'initial');
    expect(set(initial.map(l => `${l.from} → ${l.to}`))).toEqual(set(graph.nodes.filter(n => n.id !== null).map(n => `${n.lit} → ${n.lit}`)));
    const rest = graph.links.filter(l => l.attr !== 'initial');
    expect(set(dashedOf(c.links))).toEqual(set(dashedOf(rest)));
    expect(c.links.length).toBe(rest.length);
}

const MODELS3: Record<string, () => readonly TextObject[]> = {
    'gcd2.tiny': () => objectsOf(file('gcd2.tiny')),
    'gcd2_free.tiny': () => objectsOf(file('gcd2_free.tiny')),
    inline: () => objectsOf(INLINE),
};

describe('opsemFragments: tiny2.frag.opsem read as written (P-2026-12-12-1050)', () => {
    const frags = writtenOf(FRAG);
    const byCls = new Map(frags.fragments.map(f => [f.cls, f]));

    it('five fragments, all read and none derived: the frame Program, then While, If, Assign, Block (metamodel order); no ghost', () => {
        expect(frags.fragments.map(f => [f.cls, f.frame, f.written])).toEqual([
            ['Program', true, true], ['While', false, true], ['If', false, true], ['Assign', false, true], ['Block', false, true],
        ]);
        expect(frags.fragments.flatMap(f => f.nodes).filter(n => n.kind === 'ghost')).toEqual([]);
        expect(frags.fragments.flatMap(f => [...f.edges.map(e => e.to), ...f.links.map(l => l.to)]).filter(e => e.k === 'ghost')).toEqual([]);
        expect(frags.fragments.some(f => f.unsupported)).toBe(false);
        expect(frags.start).toEqual({ cls: 'Program', binder: 'p' });
    });

    it('While w: nodes, the two branches of its test, the loop-back as a dashed final', () => {
        const f = byCls.get('While')!;
        expect(f.binder).toBe('w');
        expect(f.nodes.map(n => `${n.kind}:${n.label}`)).toEqual(['entry:', 'self:w', 'sub:w.body', 'exit:final(w)']);
        expect(solid(f)).toEqual(['r3 self → body [eval(w.cond)]', 'r4 self → exit [!eval(w.cond)]']);
        expect(dashed(f)).toEqual(['final body → self']);
        expect(f.links[0].via).toBe('final(w.body) -> w');
        expect(f.tests).toEqual([{ key: 'test:0', test: 'eval(w.cond)', span: f.edges[0].span, testSpan: expect.any(Object), rules: { true: 3, false: 4 } }]);
        expect(f.edges.map(e => e.test)).toEqual([{ key: 'test:0', branch: true }, { key: 'test:0', branch: false }]);
        expect(FRAG.slice(f.tests![0].testSpan.start, f.tests![0].testSpan.end)).toBe('eval(w.cond)');
        expect(f.rules.map(r => [r.rule, r.text.replace(/\s+/g, ' ')])).toEqual([
            [3, 'w -> test eval(w.cond) { true -> w.body }'],
            [4, 'w -> test eval(w.cond) { false -> final }'],
        ]);
    });

    it('If i: one node per slot, both wired to the final', () => {
        const f = byCls.get('If')!;
        expect(f.nodes.map(n => `${n.kind}:${n.label}`)).toEqual(['entry:', 'self:i', 'sub:i.then', 'sub:i.else', 'exit:final(i)']);
        expect(solid(f)).toEqual(['r5 self → then [eval(i.cond)]', 'r6 self → else [!eval(i.cond)]']);
        expect(dashed(f)).toEqual(['final then → exit', 'final else → exit']);
        expect(f.edges.map(e => e.test)).toEqual([{ key: 'test:0', branch: true }, { key: 'test:0', branch: false }]);
        expect(f.tests!.map(t => t.rules)).toEqual([{ true: 5, false: 6 }]);
    });

    it('Block k: the list entered at its first element or passed through, sequenced element to element', () => {
        const f = byCls.get('Block')!;
        expect(solid(f)).toEqual(['r1 self → stmts.first «non-empty»', 'r1 self → exit «empty»']);
        expect(dashed(f)).toEqual(['final stmts.element → stmts.following', 'final stmts.last → exit']);
        expect(f.nodes.filter(n => n.parent === 'block:stmts').map(n => n.label)).toEqual(['first', 'element', 'following', 'last']);
        expect(f.rules.map(r => [r.rule, r.text])).toEqual([[1, 'k -> k.stmts']]);
        expect(f.tests).toEqual([]);
    });

    it('Assign a: a step to its final with its effect', () => {
        const f = byCls.get('Assign')!;
        expect(solid(f)).toEqual(['r2 self → exit ; a.target.[value] := eval(a.value)']);
        expect(dashed(f)).toEqual([]);
        expect(f.rules.map(r => [r.rule, r.text])).toEqual([[2, 'a -> final / a.target.[value] := eval(a.value)']]);
    });

    it('Program p (frame): its initial is the start, no self, no exit', () => {
        const f = byCls.get('Program')!;
        expect(solid(f)).toEqual(['start I → body.first «non-empty»', 'start I → done «empty»']);
        expect(dashed(f)).toEqual(['final body.element → body.following', 'final body.last → done']);
        expect(f.nodes.some(n => n.kind === 'self' || n.kind === 'exit')).toBe(false);
        expect(f.rules.map(r => [r.rule, r.text])).toEqual([[null, 'initial -> p.body']]);
    });

    it('rule numbers and lines come from the origin map: those of the compiled program', () => {
        const compiled = compileOpsem(FRAG, mm, objectsOf(file('gcd2.tiny')));
        expect(compiled.ok).toBe(true);
        const ops = [...(compiled.trace?.operations.values() ?? [])].map(o => o.rule);
        expect(set(frags.fragments.flatMap(f => f.edges.map(e => e.rule)).filter((r): r is number => r !== null).map(String)))
            .toEqual(set(ops.map(String)));
    });
});

describe('opsemCompose on the fragment text: R-OPS-13, and the same composition as tiny2.opsem', () => {
    for (const [name, objects] of Object.entries(MODELS3)) {
        it(`cross-check on ${name}`, () => crossCheckWritten(FRAG, objects()));
        it(`equals the composition of tiny2.opsem on ${name}: start, solid edges with their residues, dashed next as final`, () => {
            const os = objects();
            const a = composed(writtenOf(FRAG), os);
            const b = composed(fragmentsOf(SEMANTICS), os);
            expect(a.start).toBe(b.start);
            expect(solidOf(a.edges)).toEqual(solidOf(b.edges));
            // By construction the wiring attribute is `final` where tiny2 writes `next`; nothing else differs.
            expect(set(dashedOf(a.links))).toEqual(set(dashedOf(b.links, { next: 'final' })));
            expect(a.links.length).toBe(b.links.length);
            const residues = (t: string) => {
                const r = compileOpsem(t, mm, os);
                return set(opsemGraph(r, parseOpsem(t).spec, t)!.edges.map(e => `r${e.rule} ${e.id} ${e.from} → ${e.to} [${e.residue}] ${e.writes.join(', ')}`));
            };
            expect(residues(FRAG)).toEqual(residues(SEMANTICS));
        });
    }
});

describe('opsemFragments: a mixed text is read class by class (F1)', () => {
    it('Assign hand-written beside four fragments: Assign derived, the others read; the cross-check holds', () => {
        expect(MIXED).not.toBe(FRAG);
        const frags = writtenOf(MIXED);
        expect(frags.fragments.map(f => [f.cls, f.written ?? false])).toEqual([
            ['Program', true], ['While', true], ['If', true], ['Assign', false], ['Block', true],
        ]);
        const a = frags.fragments.find(f => f.cls === 'Assign')!;
        expect(solid(a)).toEqual(['r2 self → exit ; a.target.[value] := eval(a.value)']);
        expect(a.nodes.map(n => `${n.kind}:${n.label}`)).toEqual(['entry:', 'self:a', 'exit:final(a)']);
        expect(a.rules.map(r => [r.rule, r.text])).toEqual([[2, 'rule Assign a: pc = a -> pc := final(a), a.target.[value] := eval(a.value)']]);
        for (const objects of Object.values(MODELS3)) {
            crossCheckWritten(MIXED, objects());
            expect(solidOf(composed(frags, objects()).edges)).toEqual(solidOf(composed(writtenOf(FRAG), objects()).edges));
        }
    });
});

describe('opsemFragments: what the form has and this slice does not read', () => {
    it('a named exit or a computed target marks its fragment unsupported, not half-read, and the composition refuses it', () => {
        const text = FRAG.replace('false -> final', 'false -> { initial(w.body) }');
        const lint = lintOpsem(text, mm);
        expect(lint.diagnostics.map(d => d.code)).toContain('fragment-unsupported');
        const frags = opsemFragments(lint.spec, mm, text)!;
        const w = frags.fragments.find(f => f.cls === 'While')!;
        expect(w.unsupported).toEqual([expect.stringContaining('computed target')]);
        expect([w.edges, w.links, w.rules]).toEqual([[], [], []]);
        expect(w.nodes.map(n => n.kind)).toEqual(['entry', 'self']);
        expect(frags.fragments.filter(f => f.cls !== 'While').every(f => f.written && !f.unsupported)).toBe(true);
        const c = opsemCompose(frags, mm, objectsOf(file('gcd2.tiny')));
        expect('error' in c && c.error).toMatch(/the fragment of While is not read/);
    });
});
