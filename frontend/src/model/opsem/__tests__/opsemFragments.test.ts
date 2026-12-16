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
import { desugarOpsem } from '../opsemDesugar';
import { opsemCompose, opsemControlCandidates, opsemFragClasses, opsemFragments } from '../opsemFragments';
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
        expect(f.nodes.map(n => `${n.kind}:${n.label}`)).toEqual(['entry:', 'self:w', 'sub:w.body', 'exit:next']);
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
 * Exactly, since S4 (P-2026-12-12-1110): the Model view no longer draws the generated `initial` (the self-loop on every
 * position that S3 asserted as the one difference, report §3.3, finding 1).
 */
function crossCheckWritten(text: string, objects: readonly TextObject[]): void {
    const compiled = compileOpsem(text, mm, objects);
    if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
    const graph = opsemGraph(compiled, parseOpsem(text).spec, text)!;
    const c = composed(writtenOf(text), objects);
    expect(c.start).toBe(graph.start);
    expect(set(solidOf(c.edges))).toEqual(set(solidOf(graph.edges)));
    expect(c.edges.length).toBe(graph.edges.length);
    expect(set(dashedOf(c.links))).toEqual(set(dashedOf(graph.links)));
    expect(c.links.length).toBe(graph.links.length);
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
        expect(f.nodes.map(n => `${n.kind}:${n.label}`)).toEqual(['entry:', 'self:w', 'sub:w.body', 'exit:final']);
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
        expect(f.nodes.map(n => `${n.kind}:${n.label}`)).toEqual(['entry:', 'self:i', 'sub:i.then', 'sub:i.else', 'exit:final']);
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
        expect(a.nodes.map(n => `${n.kind}:${n.label}`)).toEqual(['entry:', 'self:a', 'exit:final']);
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

// ── owner equations (P-2026-12-12-1328, slice S6b) ───────────────────────────

describe('opsemFragments: tiny2.owner.opsem reads its owner equations as the wiring of the slots (S6b)', () => {
    const OWNER = file('tiny2.owner.opsem');
    const a = fragmentsOf(OWNER);
    const b = fragmentsOf(SEMANTICS);

    it('the same fragments as tiny2.opsem, edge for edge and node for node, no ghost', () => {
        const shape = (fs: OpsemFragments) => fs.fragments.map(f => ({ cls: f.cls, solid: solid(f), dashed: dashed(f), nodes: f.nodes.map(n => `${n.kind}:${n.label}`) }));
        expect(shape(a)).toEqual(shape(b));
        expect(a.fragments.flatMap(f => f.nodes).filter(n => n.kind === 'ghost')).toEqual([]);
        expect(a.fragments.some(f => f.unsupported)).toBe(false);
    });

    it('the dashed edge of While names the owner equation it comes from', () => {
        expect(a.fragments.find(f => f.cls === 'While')!.links.map(l => l.via)).toEqual(['next(While w . body)']);
    });

    it('cross-check on gcd2', () => crossCheck(OWNER, objectsOf(file('gcd2.tiny'))));
    it('cross-check on gcd2_free', () => crossCheck(OWNER, objectsOf(file('gcd2_free.tiny'))));
});

const DIR4 = join(__dirname, 'fixtures', 'tiny4');
const file4 = (name: string): string => readFileSync(join(DIR4, name), 'utf8');
const inv4 = inverseEbnf(file4('tiny4.ebnf'));
const mm4 = inv4.metamodel;
const resolved4 = resolveAnnotations(inv4.record, namedIds(mm4), mm4);
const grammar4 = deriveConcreteGrammar(deriveBaseGrammar(mm4), withStyleOptions(styleOf(resolved4.style.base), resolved4), resolved4);

const objectsOf4 = (program: string): readonly TextObject[] => {
    const r = parseText(program, grammar4);
    if (r.errors.length) throw new Error(JSON.stringify(r.errors));
    return r.objects;
};

function frags4(text: string): OpsemFragments {
    const lint = lintOpsem(text, mm4);
    const errors = lint.diagnostics.filter(d => d.severity === 'error');
    if (errors.length) throw new Error(JSON.stringify(errors));
    const f = opsemFragments(lint.spec, mm4, text);
    if (!f) throw new Error('no fragments');
    return f;
}

/** R-OPS-13 over the metamodel of tiny4.ebnf, as `crossCheckWritten` does over that of tiny2. */
function crossCheck4(text: string, objects: readonly TextObject[]): void {
    const compiled = compileOpsem(text, mm4, objects);
    if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
    // As the Model view builds it (OpsemGraphView): with the desugarer's result, which names the exits that are wiring.
    const spec = parseOpsem(text).spec;
    const graph = opsemGraph(compiled, spec, text, desugarOpsem(spec, mm4))!;
    const c = opsemCompose(frags4(text), mm4, objects);
    if ('error' in c) throw new Error(c.error);
    expect(c.composition.start).toBe(graph.start);
    expect(set(solidOf(c.composition.edges))).toEqual(set(solidOf(graph.edges)));
    expect(c.composition.edges.length).toBe(graph.edges.length);
    expect(set(dashedOf(c.composition.links))).toEqual(set(dashedOf(graph.links)));
    expect(c.composition.links.length).toBe(graph.links.length);
}

const FRAG4 = file4('tiny4.frag.opsem');

/** tiny4.frag.opsem with no named exit: no Break, no Continue, no catch. */
const NO_EXITS = FRAG4
    .replace(/fragment Break b raises break \{[^}]*\}\n\n/, '')
    .replace(/fragment Continue c raises continue \{[^}]*\}\n\n/, '')
    .split('\n').filter(l => !/^\s*(break|continue)\(/.test(l)).join('\n');

/** Two fors, one with an empty step inside an if, a while around nothing in particular. */
const FOR_INLINE = [
    'program f {',
    '  var i : 0..3 = 0',
    '  var m : 0..3 = 0',
    '  for (set i := 0 ; i < 3 ; set i := i + 1) do { set m := i }',
    '  if (m < 2) then for (set i := 1 ; i < 2 ; { }) do set i := 2 else { }',
    '  set m := 0',
    '}',
    '',
].join('\n');

describe('opsemFragments: a For whose slots are wired apart, read as written (S6b)', () => {
    it('the text without exits has no Break, Continue or catch', () => {
        expect(NO_EXITS).not.toMatch(/fragment Break|fragment Continue|break\(|continue\(/);
        expect(NO_EXITS).toMatch(/fragment For f/);
    });

    it('the card of For: written, not unsupported, the wiring as written', () => {
        const fs = frags4(NO_EXITS);
        const f = fs.fragments.find(x => x.cls === 'For')!;
        expect(f.written).toBe(true);
        expect(f.unsupported).toBeUndefined();
        expect(solid(f)).toEqual(['start I → init', 'r7 self → body [eval(f.cond)]', 'r8 self → exit [!eval(f.cond)]']);
        expect(dashed(f)).toEqual(['final init → self', 'final body → step', 'final step → self']);
        expect(fs.fragments.some(x => x.unsupported)).toBe(false);
    });

    it('cross-check on two fors, one with an empty step inside an if', () => {
        const objects = objectsOf4(FOR_INLINE);
        expect(objects.filter(o => o.cls === 'For').length).toBe(2);
        crossCheck4(NO_EXITS, objects);
    });

    it('with its catches, For is read since S5c: the catches are links of the body, init and step pass (P-2026-12-12-1816)', () => {
        const f = frags4(FRAG4).fragments.find(x => x.cls === 'For')!;
        expect(f.unsupported).toBeUndefined();
        expect(dashed(f)).toEqual(['final init → self', 'final body → step', 'final step → self', 'break body → exit', 'continue body → step']);
        expect(f.links.filter(l => l.caught).map(l => l.attr)).toEqual(['break', 'continue']);
    });
});

describe('opsemFragments: tiny4.opsem, For derived from its owner equations (S6b)', () => {
    const fs = frags4(file4('tiny4.opsem'));
    const f = fs.fragments.find(x => x.cls === 'For')!;

    it('the wiring of For is read from its owner equations, not from the class equation of next(Stmt), which has no For arm', () => {
        expect(f.written ?? false).toBe(false);
        expect(set(dashed(f).filter(l => l.startsWith('next ')))).toEqual(['next body → ?entry(f.step)', 'next init → self', 'next step → self']);
        expect(set(dashed(f).filter(l => l.startsWith('break ')))).toEqual(['break body → exit', 'break init → exit', 'break step → exit']);
        expect(f.links.filter(l => l.attr === 'next').map(l => l.via)).toEqual(expect.arrayContaining(['next(For f . init)', 'next(For f . step)']));
    });

    it('its only ghosts are values of entry, which the classes do not decide (entry(For f) differs from entry(Stmt s), R-OPS-23)', () => {
        expect(set(f.nodes.filter(n => n.kind === 'ghost').map(n => n.label))).toEqual(['entry(f.body)', 'entry(f.init)', 'entry(f.step)']);
    });
});

// ── named exits in the Fragments view (P-2026-12-12-1816, slice S5c) ─────────

const DIR3 = join(__dirname, 'fixtures', 'tiny3');
const file3 = (name: string): string => readFileSync(join(DIR3, name), 'utf8');
const inv3 = inverseEbnf(file3('tiny3.ebnf'));
const mm3 = inv3.metamodel;
const resolved3 = resolveAnnotations(inv3.record, namedIds(mm3), mm3);
const grammar3 = deriveConcreteGrammar(deriveBaseGrammar(mm3), withStyleOptions(styleOf(resolved3.style.base), resolved3), resolved3);
const FRAG3 = file3('tiny3.frag.opsem');

const objectsOf3 = (program: string): readonly TextObject[] => {
    const r = parseText(program, grammar3);
    if (r.errors.length) throw new Error(JSON.stringify(r.errors));
    return r.objects;
};

function frags3(text: string): OpsemFragments {
    const lint = lintOpsem(text, mm3);
    const errors = lint.diagnostics.filter(d => d.severity === 'error');
    if (errors.length) throw new Error(JSON.stringify(errors));
    const f = opsemFragments(lint.spec, mm3, text);
    if (!f) throw new Error('no fragments');
    return f;
}

/** R-OPS-13 over the metamodel of tiny3.ebnf. */
function crossCheck3(text: string, objects: readonly TextObject[]): void {
    const compiled = compileOpsem(text, mm3, objects);
    if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
    const spec = parseOpsem(text).spec;
    const graph = opsemGraph(compiled, spec, text, desugarOpsem(spec, mm3))!;
    const c = opsemCompose(frags3(text), mm3, objects);
    if ('error' in c) throw new Error(c.error);
    expect(c.composition.start).toBe(graph.start);
    expect(set(solidOf(c.composition.edges))).toEqual(set(solidOf(graph.edges)));
    expect(c.composition.edges.length).toBe(graph.edges.length);
    expect(set(dashedOf(c.composition.links))).toEqual(set(dashedOf(graph.links)));
    expect(c.composition.links.length).toBe(graph.links.length);
}

describe('opsemFragments: tiny3.frag.opsem, named exits read (S5c)', () => {
    const frags = frags3(FRAG3);
    const byCls = new Map(frags.fragments.map(f => [f.cls, f]));
    const exitNodes = (f: OpsemFragment) => f.nodes.filter(n => n.kind === 'exit').map(n => `${n.label}${n.named ? ` named:${n.named}` : ''}`);

    it('seven fragments, none unsupported; the exits of the text in the order of their raises', () => {
        expect(frags.fragments.map(f => f.cls)).toEqual(['Program', 'While', 'If', 'Assign', 'Block', 'Break', 'Continue']);
        expect(frags.fragments.filter(f => f.unsupported)).toEqual([]);
        expect(frags.exits).toEqual(['break', 'continue']);
    });

    it('Break b: the end exit of break, one solid edge into it with its rule number', () => {
        const f = byCls.get('Break')!;
        expect(exitNodes(f)).toEqual(['break named:break']);
        expect(f.edges.map(e => [e.rule, e.from, e.to])).toEqual([[7, { k: 'self' }, { k: 'exit', attr: 'break' }]]);
        expect(f.links).toEqual([]);
        expect(f.rules.map(r => [r.rule, r.text])).toEqual([[7, 'b -> break']]);
    });

    it('Continue c: the end exit of continue, one solid edge into it', () => {
        const f = byCls.get('Continue')!;
        expect(exitNodes(f)).toEqual(['continue named:continue']);
        expect(solid(f)).toEqual(['r8 self → exit']);
    });

    it('While w: the catches break (to the final) and continue (to the position) from its body, beside the final', () => {
        const f = byCls.get('While')!;
        expect(dashed(f)).toEqual(['final body → self', 'break body → exit', 'continue body → self']);
        expect(f.links.map(l => [l.attr, l.caught ?? false, l.to])).toEqual([
            ['final', false, { k: 'self' }], ['break', true, { k: 'exit', attr: 'final' }], ['continue', true, { k: 'self' }],
        ]);
        expect(f.links.map(l => l.via)).toEqual(['final(w.body)    -> w', 'break(w.body)    -> final', 'continue(w.body) -> w']);
        expect(exitNodes(f)).toEqual(['final']);
    });

    it('If, Block and Program: no exit node of a named exit and no exit link', () => {
        for (const cls of ['If', 'Block', 'Program']) {
            const f = byCls.get(cls)!;
            expect(f.nodes.some(n => n.named !== undefined)).toBe(false);
            expect(f.links.every(l => l.attr === 'final' && !l.caught)).toBe(true);
        }
    });

    it('cross-check on loop3.tiny (R-OPS-13)', () => crossCheck3(FRAG3, objectsOf3(file3('loop3.tiny'))));

    it('uncaught3.tiny: the composition names the exit and the raising instance', () => {
        const objects = objectsOf3(file3('uncaught3.tiny'));
        const c = opsemCompose(frags, mm3, objects);
        expect('error' in c).toBe(true);
        const error = 'error' in c ? c.error : '';
        const raiser = /from (\S+):/.exec(error)?.[1];
        expect(error).toMatch(/^uncaught 'break' from \S+: it reaches the frame of Program/);
        expect(objects.find(o => o.id === raiser)?.cls).toBe('Break');
    });
});

describe('opsemCompose: tiny4.frag.opsem on for4.tiny, catches on the body only, init and step pass (S5c)', () => {
    it('cross-check (R-OPS-13)', () => crossCheck4(FRAG4, objectsOf4(file4('for4.tiny'))));
});

describe('opsemFragments: tiny2 has no named exit (S5c)', () => {
    it('no exits, no named node, no caught link, in the fragment text, the core and the owner text', () => {
        for (const fs of [writtenOf(FRAG), fragmentsOf(SEMANTICS), fragmentsOf(file('tiny2.owner.opsem'))]) {
            expect('exits' in fs).toBe(false);
            expect(fs.fragments.flatMap(f => f.nodes).some(n => 'named' in n)).toBe(false);
            expect(fs.fragments.flatMap(f => f.links).some(l => 'caught' in l)).toBe(false);
        }
    });
});

// ── a hand-written owner of fragment-style children (P-2026-12-12-1907, slice S6c) ─

describe('opsemFragments: While by hand among fragments, its owner equations read as its wiring (S6c)', () => {
    const WHILE_FRAGMENT = /fragment While w \{\n[\s\S]*?\n\}\n/;
    const WHILE_BY_HAND = [
        'rule While w: pc = w &  eval(w.cond) -> pc := initial(w.body)',
        'rule While w: pc = w & !eval(w.cond) -> pc := final(w)',
        'attr final(While w . body) = w',
        '',
    ].join('\n');
    const HAND2 = FRAG.replace(WHILE_FRAGMENT, WHILE_BY_HAND);
    const HAND3 = FRAG3.replace(WHILE_FRAGMENT, `${WHILE_BY_HAND}attr break(While w . body) = final(w)\nattr continue(While w . body) = w\n`);

    it('tiny2: While derived, the link final from its body slot to its position, no ghost', () => {
        expect(HAND2).not.toBe(FRAG);
        const frags = writtenOf(HAND2);
        expect(frags.fragments.map(f => [f.cls, f.written ?? false])).toEqual([
            ['Program', true], ['While', false], ['If', true], ['Assign', true], ['Block', true],
        ]);
        const w = frags.fragments.find(f => f.cls === 'While')!;
        expect(dashed(w)).toEqual(['final body → self']);
        expect(w.links.map(l => l.via)).toEqual(['final(While w . body)']);
        expect(solid(w)).toEqual(['r3 self → body [eval(w.cond)]', 'r4 self → exit [!eval(w.cond)]']);
        expect(frags.fragments.flatMap(f => f.nodes).filter(n => n.kind === 'ghost')).toEqual([]);
        expect(w.unsupported).toBeUndefined();
    });

    it('tiny2: cross-check on gcd2 (R-OPS-13)', () => crossCheckWritten(HAND2, objectsOf(file('gcd2.tiny'))));

    it('tiny3: While derived with its catches by hand; cross-check on loop3.tiny (R-OPS-13)', () => {
        expect(HAND3).not.toBe(FRAG3);
        const w = frags3(HAND3).fragments.find(f => f.cls === 'While')!;
        expect(w.written ?? false).toBe(false);
        expect(w.nodes.filter(n => n.kind === 'ghost')).toEqual([]);
        // The owner equations are read as the wiring of the body: final to the position, break to the final, continue back.
        expect(dashed(w)).toEqual(['final body → self', 'break body → exit', 'continue body → self']);
        expect(w.links.map(l => l.via)).toEqual(['final(While w . body)', 'break(While w . body)', 'continue(While w . body)']);
        // A named exit is wiring, not a link of the model, though a derived link carries no `caught`.
        expect(w.links.some(l => l.caught)).toBe(false);
        const c = opsemCompose(frags3(HAND3), mm3, objectsOf3(file3('loop3.tiny')));
        expect('error' in c ? c.error : c.composition.links.map(l => l.attr).filter(a => a !== 'final')).toEqual([]);
        crossCheck3(HAND3, objectsOf3(file3('loop3.tiny')));
    });
});

// ── the span of a link (P-2026-12-12-2014, slice S8b-1) ──────────────────────

const LINK_FIXTURES: readonly { readonly name: string; readonly dir: string; readonly mm: typeof mm }[] = [
    { name: 'tiny2', dir: DIR, mm },
    { name: 'tiny3', dir: DIR3, mm: mm3 },
    { name: 'tiny4', dir: DIR4, mm: mm4 },
];

function fragsWith(text: string, m: typeof mm): OpsemFragments {
    const lint = lintOpsem(text, m);
    const errors = lint.diagnostics.filter(d => d.severity === 'error');
    if (errors.length) throw new Error(JSON.stringify(errors));
    const f = opsemFragments(lint.spec, m, text);
    if (!f) throw new Error('no fragments');
    return f;
}

describe('opsemFragments: a link of a written fragment carries the span of its item (S8b-1)', () => {
    for (const fx of LINK_FIXTURES) {
        it(`${fx.name}.frag.opsem: every link has the span of the wiring or catch item it comes from`, () => {
            const text = readFileSync(join(fx.dir, `${fx.name}.frag.opsem`), 'utf8');
            const decls = parseOpsem(text).spec.decls;
            let count = 0;
            for (const f of fragsWith(text, fx.mm).fragments) {
                const decl = decls.find(d => d.k === 'fragment' && d.cls === f.cls);
                expect(f.written).toBe(true);
                if (decl?.k !== 'fragment') throw new Error(`no fragment ${f.cls}`);
                for (const l of f.links) {
                    expect(l.span).toBeDefined();
                    const items = decl.items.filter(i => i.span.start === l.span!.start && i.span.end === l.span!.end);
                    expect(items).toHaveLength(1);
                    const item = items[0];
                    if (item.k !== 'arc') throw new Error('a link from a test');
                    expect(item.source.k === 'final' ? 'final' : item.source.k === 'exit' ? item.source.name : null).toBe(l.attr);
                    expect(text.slice(l.span!.start, l.span!.end)).toBe(l.via);
                    count++;
                }
            }
            expect(count).toBeGreaterThan(0);
        });

        it(`${fx.name}.opsem: derived links carry no span, and keep the keys they had`, () => {
            const text = readFileSync(join(fx.dir, `${fx.name}.opsem`), 'utf8');
            const frags = fragsWith(text, fx.mm).fragments;
            expect(frags.every(f => !f.written)).toBe(true);
            for (const l of frags.flatMap(f => f.links)) {
                expect(Object.keys(l).filter(k => !['attr', 'from', 'to', 'alt', 'via', 'caught'].includes(k))).toEqual([]);
            }
        });
    }

    it('a list slot gives two links of one item, both with its span', () => {
        const links = writtenOf(FRAG).fragments.find(f => f.cls === 'Block')!.links;
        expect(links).toHaveLength(2);
        expect(links[0].span).toEqual(links[1].span);
        expect(FRAG.slice(links[0].span!.start, links[0].span!.end)).toBe('final(k.stmts) -> final');
    });

    it('a mixed text: the derived Assign keeps no span, the written links have theirs', () => {
        const frags = writtenOf(MIXED).fragments;
        expect(frags.find(f => f.cls === 'Assign')!.written).toBeUndefined();
        expect(frags.filter(f => f.written).flatMap(f => f.links).every(l => l.span !== undefined)).toBe(true);
    });
});

// ── the self final captioned bare (P-2026-12-13-2245) ─────────────────────────

describe('opsemFragments: the self final of a written fragment is captioned `final`, no binder (P-2026-12-13-2245)', () => {
    for (const fx of LINK_FIXTURES) {
        it(`${fx.name}.frag.opsem: every plain final is \`final\`, a named exit keeps its name, no caption has a parenthesis`, () => {
            const text = readFileSync(join(fx.dir, `${fx.name}.frag.opsem`), 'utf8');
            const exits = fragsWith(text, fx.mm).fragments.flatMap(f => f.nodes.filter(n => n.kind === 'exit').map(n => ({ cls: f.cls, n })));
            const plain = exits.filter(e => e.n.named === undefined);
            expect(plain.length).toBeGreaterThan(0);
            for (const e of plain) expect(`${e.cls}:${e.n.label}`).toBe(`${e.cls}:final`);
            for (const e of exits) if (e.n.named !== undefined) expect(e.n.label).toBe(e.n.named);
            for (const e of exits) expect(e.n.label).not.toContain('(');
        });
    }
});

// ── P-2026-12-16-1112: the class list, the candidate control classes, every slot drawn ─────

describe('P-2026-12-16-1112: opsemFragClasses and opsemControlCandidates', () => {
    const FIX = join(__dirname, 'fixtures');
    const mmOf = (name: string) => inverseEbnf(readFileSync(join(FIX, name, `${name}.ebnf`), 'utf8')).metamodel;
    const mm3 = mmOf('tiny3');

    it('the frames and the positions of tiny3 under Stmt, in metamodel order: the classes the Fragments view draws', () => {
        expect(opsemFragClasses(mm3, 'Stmt')).toEqual({ frames: ['Program'], positions: ['While', 'If', 'Assign', 'Block', 'Break', 'Continue'] });
        const f = opsemFragments(parseOpsem('control Stmt\nstart Program p\n').spec, mm3)!;
        expect(f.fragments.map(x => x.cls)).toEqual(['Program', 'While', 'If', 'Assign', 'Block', 'Break', 'Continue']);
    });

    it('R-OPS-56: the first candidate is Stmt on tiny to tiny4, Line on expr; the engineer confirms it', () => {
        const first = Object.fromEntries(['expr', 'tiny', 'tiny2', 'tiny3', 'tiny4'].map(n => [n, opsemControlCandidates(mmOf(n))[0]]));
        expect(first).toEqual({ expr: 'Line', tiny: 'Stmt', tiny2: 'Stmt', tiny3: 'Stmt', tiny4: 'Stmt' });
        const all = opsemControlCandidates(mm3);
        // Decl is no less undominated than Stmt: the recursive one comes first; Expr and Type, contained, after.
        expect(all.slice(0, 2)).toEqual(['Stmt', 'Decl']);
        expect(all.indexOf('Expr')).toBeGreaterThan(1);
        expect(all.indexOf('Type')).toBeGreaterThan(1);
    }, 60_000);
});

describe('P-2026-12-16-1112: a written card draws every control slot (R-OPS-57)', () => {
    const mm3 = inverseEbnf(readFileSync(join(__dirname, 'fixtures', 'tiny3', 'tiny3.ebnf'), 'utf8')).metamodel;
    const FRAG3 = readFileSync(join(__dirname, 'fixtures', 'tiny3', 'tiny3.frag.opsem'), 'utf8');
    const empty = ['control Stmt', 'start Program p', ...['Program p', 'While w', 'If i', 'Assign a', 'Block b', 'Break b', 'Continue c'].map(h => `fragment ${h} {\n}`)].join('\n');
    // P-2026-12-16-1318: changed by design, the view tolerates fragment-no-initial too.
    const tolerate = new Set(['fragment-unwired', 'fragment-no-step', 'fragment-no-initial']);
    const slotsOf = (f: OpsemFragments) => Object.fromEntries(f.fragments.map(x => [x.cls, x.nodes.filter(n => n.kind === 'sub' || n.kind === 'block' || n.kind === 'place').map(n => n.key)]));

    it('empty fragments draw the slots of the complete fixture, after the entry and the binder', () => {
        const made = opsemFragments(parseOpsem(empty).spec, mm3, empty, tolerate)!;
        const fixture = opsemFragments(parseOpsem(FRAG3).spec, mm3, FRAG3)!;
        const sorted = (o: Record<string, string[]>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v].sort()]));
        expect(sorted(slotsOf(made))).toEqual(sorted(slotsOf(fixture)));
        expect(made.fragments.find(f => f.cls === 'If')!.nodes.map(n => n.key)).toEqual(['I', 'self', 'sub:then', 'sub:else']);
        expect(made.fragments.find(f => f.cls === 'Assign')!.nodes.map(n => n.key)).toEqual(['I', 'self']);
    });

    it('a slot no item mentions is appended after the ones the items mention', () => {
        const text = FRAG3.replace('  final(i.else) -> final\n', '').replace(/  i -> test[\s\S]*?\n  \}\n/, '  i -> i.else\n');
        const f = opsemFragments(parseOpsem(text).spec, mm3, text, tolerate)!.fragments.find(x => x.cls === 'If')!;
        const keys = f.nodes.map(n => n.key);
        expect(keys.indexOf('sub:else')).toBeLessThan(keys.indexOf('sub:then'));
    });
});

describe('P-2026-12-16-1437: an arc into a list slot not wired yet keeps the card editable', () => {
    const mm3 = inverseEbnf(readFileSync(join(__dirname, 'fixtures', 'tiny3', 'tiny3.ebnf'), 'utf8')).metamodel;
    const mm1 = inverseEbnf(readFileSync(join(__dirname, 'fixtures', 'tiny', 'tiny.ebnf'), 'utf8')).metamodel;
    const tolerate = new Set(['fragment-unwired', 'fragment-no-step', 'fragment-no-initial']);
    const heads3 = ['Program p', 'While w', 'If i', 'Assign a', 'Block b', 'Break b', 'Continue c'];
    const text3 = (body: Record<string, string>) =>
        ['control Stmt', 'start Program p', ...heads3.map(h => `fragment ${h} {\n${body[h.split(' ')[0]] ?? ''}}`)].join('\n');
    const card = (text: string, cls: string, mm = mm3, tol: ReadonlySet<string> | null = tolerate) =>
        opsemFragments(parseOpsem(text).spec, mm, text, tol ?? undefined)!.fragments.find(f => f.cls === cls)!;
    const first = (feature: string): OpsemFragEnd => ({ k: 'place', feature, place: 'first' });

    it('Program: `initial -> p.body` is read, one arc to the first place of p.body, no empty branch', () => {
        const f = card(text3({ Program: '  initial -> p.body\n' }), 'Program');
        expect(f.unsupported).toBeUndefined();
        expect(f.edges.map(e => [e.from, e.to, e.alt])).toEqual([[{ k: 'entry' }, first('body'), { feature: 'body', empty: false }]]);
        expect(f.links).toEqual([]);
    });

    it('Block: the step `b -> b.stmts` is read with its one rule, one arc to the first place of b.stmts', () => {
        const f = card(text3({ Block: '  b -> b.stmts\n' }), 'Block');
        expect(f.unsupported).toBeUndefined();
        expect(f.edges.map(e => [e.from, e.to, e.alt])).toEqual([[{ k: 'self' }, first('stmts'), { feature: 'stmts', empty: false }]]);
        expect(f.edges[0].rule).not.toBeNull();
    });

    it('a test branch into a list not wired yet: the arc to first, the other branch as written', () => {
        const text = ['control Stmt', 'eval IntLit = value', 'fragment If i {', '  i -> test eval(i.cond) {', '    true  -> i.then', '    false -> final', '  }', '}'].join('\n');
        const f = card(text, 'If', mm1);
        expect(f.unsupported).toBeUndefined();
        expect(f.edges.map(e => [e.test?.branch, e.to])).toEqual([[true, first('then')], [false, { k: 'exit', attr: 'final' }]]);
    });

    it('once wired, both branches as before', () => {
        const f = card(text3({ Block: '  b -> b.stmts\n  final(b.stmts) -> final\n' }), 'Block');
        expect(f.edges.map(e => [e.to, e.alt?.empty])).toEqual([[first('stmts'), false], [{ k: 'exit', attr: 'final' }, true]]);
    });

    it('a wiring whose target is another list keeps today\'s message, wired or not', () => {
        const text = ['control Stmt', 'eval IntLit = value', 'fragment If i {', '  i -> i.then', '  final(i.then) -> i.else', '}'].join('\n');
        const f = card(text, 'If', mm1);
        expect(f.unsupported).toEqual(['the empty i.then passes through to a target that is itself a list or none: not read yet']);
        const cyc = card(text3({ Block: '  b -> b.stmts\n  final(b.stmts) -> b.stmts\n' }), 'Block');
        expect([...new Set(cyc.unsupported)]).toEqual(['the empty b.stmts passes through to a target that is itself a list or none: not read yet']);
    });

    it('without tolerate the card stays unread: fragment-unwired', () => {
        const f = card(text3({ Block: '  b -> b.stmts\n' }), 'Block', mm3, null);
        expect(f.unsupported?.some(m => m.includes("has no wiring: write 'final(b.stmts) -> ...'"))).toBe(true);
    });
});
