/**
 * P-2026-12-12-1110 (JjSem fragment form, slice S4): what a fragment gives to the layout of the Fragments view. A text
 * written in fragments draws; a test item is a pill joined to its position by an unlabelled edge, its two rules leave
 * the pill labelled `true` and `false`; derived fragments keep their guarded edges; an unsupported fragment does not
 * stop the view.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf } from '../../ebnfInverse';
import type { OpsemFragment } from '../../../../model/opsem/opsemFragments';
import { exitPointClass, fragmentLayout, fragNodeClass, opsemFragmentsOf, PILL_PAD } from '../opsemFragLayout';
import type { FragmentLayout } from '../opsemFragLayout';

const DIR = join(__dirname, '..', '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures', 'tiny2');
const file = (name: string): string => readFileSync(join(DIR, name), 'utf8');
const FRAG = file('tiny2.frag.opsem');
const SEMANTICS = file('tiny2.opsem');
const mm = inverseEbnf(file('tiny2.ebnf')).metamodel;

function fragsOf(text: string): readonly OpsemFragment[] {
    const b = opsemFragmentsOf(text, mm);
    if ('error' in b) throw new Error(b.error);
    return b.frags.fragments;
}

/** The edges as `from → to [label lines] kind`, the nodes as `key:kind`. */
const edgesOf = (l: FragmentLayout): string[] => l.input.edges.map(e => `${e.from} → ${e.to} [${e.lines.map(x => x.text).join(' | ')}] ${e.data.kind}`);
const kindsOf = (l: FragmentLayout): string[] => [...l.kinds].map(([k, v]) => `${k}:${v}`);

describe('opsemFragmentsOf: the gate of the Fragments view', () => {
    it('draws a text written in fragments: five cards, the frame first', () => {
        expect(fragsOf(FRAG).map(f => f.cls)).toEqual(['Program', 'While', 'If', 'Assign', 'Block']);
    });

    it('draws tiny2.opsem as before', () => {
        expect(fragsOf(SEMANTICS).map(f => [f.cls, f.written ?? false])).toEqual([
            ['Program', false], ['While', false], ['If', false], ['Assign', false], ['Block', false],
        ]);
    });

    it('keeps the syntax and the check messages', () => {
        expect(opsemFragmentsOf('control', mm)).toEqual({ error: expect.stringMatching(/syntax error/) });
        expect(opsemFragmentsOf(FRAG.replace('fragment Assign a', 'fragment Nope a'), mm)).toEqual({ error: expect.stringMatching(/does not check/) });
    });

    it('lets an unsupported fragment through: its card says why, the others are read', () => {
        const frags = fragsOf(FRAG.replace('false -> final', 'false -> { initial(w.body) }'));
        const w = frags.find(f => f.cls === 'While')!;
        expect(w.unsupported?.length).toBe(1);
        expect(frags.filter(f => f.cls !== 'While').every(f => f.written && !f.unsupported)).toBe(true);
    });
});

describe('fragmentLayout on tiny2.frag.opsem', () => {
    const byCls = new Map(fragsOf(FRAG).map(f => [f.cls, fragmentLayout(f)]));

    it('While: one pill with the test, an unlabelled line to it, two arcs labelled true and false', () => {
        const l = byCls.get('While')!;
        expect(kindsOf(l)).toEqual(['I:entry', 'self:self', 'sub:body:sub', 'exit:final:exit', 'test:0:test']);
        expect(edgesOf(l)).toEqual([
            'I → self [] start',
            'self → test:0 [] test',
            'test:0 → sub:body [③ true] rule',
            'test:0 → exit:final [④ false] rule',
            'sub:body → self [final] attr',
        ]);
        const pill = l.input.nodes.find(n => n.key === 'test:0')!;
        expect(pill.label).toBe('eval(w.cond)');
        expect(pill.width).toBe('eval(w.cond)'.length * 7 + 2 * PILL_PAD);
    });

    it('If: the pill, and the branches to then and else', () => {
        expect(edgesOf(byCls.get('If')!).filter(e => e.startsWith('self → test') || e.startsWith('test:'))).toEqual([
            'self → test:0 [] test',
            'test:0 → sub:then [⑤ true] rule',
            'test:0 → sub:else [⑥ false] rule',
        ]);
    });

    it('the pill is sized by the measure the view passes', () => {
        const w = fragmentLayout(fragsOf(FRAG).find(f => f.cls === 'While')!, () => 50);
        expect(w.input.nodes.find(n => n.key === 'test:0')!.width).toBe(50 + 2 * PILL_PAD);
    });

    it('no pill where there is no test: Assign, Block, the frame', () => {
        for (const cls of ['Assign', 'Block', 'Program']) {
            const l = byCls.get(cls)!;
            expect([...l.kinds.values()]).not.toContain('test');
            expect(l.input.edges.map(e => e.data.kind)).not.toContain('test');
        }
        expect(edgesOf(byCls.get('Assign')!)).toEqual(['I → self [] start', 'self → exit:final [② | a.target.[value] := eval(a.value)] rule']);
    });
});

describe('fragmentLayout on tiny2.opsem: derived fragments keep their guarded edges', () => {
    it('While: the guard and its negation from self, no pill', () => {
        const l = fragmentLayout(fragsOf(SEMANTICS).find(f => f.cls === 'While')!);
        expect([...l.kinds.values()]).not.toContain('test');
        expect(edgesOf(l).filter(e => e.endsWith('rule'))).toEqual([
            'self → sub:body [③ eval(w.cond)] rule',
            'self → exit:next [④ !eval(w.cond)] rule',
        ]);
    });
});

// ── named exits: the UML exit point (P-2026-12-12-1816, slice S5c) ──────────

const DIR3 = join(__dirname, '..', '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures', 'tiny3');
const FRAG3 = readFileSync(join(DIR3, 'tiny3.frag.opsem'), 'utf8');
const mm3 = inverseEbnf(readFileSync(join(DIR3, 'tiny3.ebnf'), 'utf8')).metamodel;

describe('fragmentLayout on tiny3.frag.opsem: exit points', () => {
    const b = opsemFragmentsOf(FRAG3, mm3);
    if ('error' in b) throw new Error(b.error);
    const byCls = new Map(b.frags.fragments.map(f => [f.cls, fragmentLayout(f)]));
    const pointsOf = (l: FragmentLayout): string[] => (l.points ?? []).map(p => `${p.at} ${p.exit} on ${p.node}${p.edge ? ` by ${p.edge}` : ''}: ${p.tip}`);

    it('seven cards, none unsupported', () => {
        expect(b.frags.fragments.map(f => [f.cls, f.unsupported === undefined])).toEqual([
            ['Program', true], ['While', true], ['If', true], ['Assign', true], ['Block', true], ['Break', true], ['Continue', true],
        ]);
    });

    it('Break, a raised exit: one exit point of the card, a node of the layout sized as the final, one solid arc into it', () => {
        const l = byCls.get('Break')!;
        expect(kindsOf(l)).toEqual(['I:entry', 'self:self', 'exit:break:exit']);
        expect(edgesOf(l)).toEqual(['I → self [] start', 'self → exit:break [⑦] rule']);
        expect(pointsOf(l)).toEqual(['card break on exit:break: exit break: raised here, caught by a fragment that contains b']);
        const n = l.input.nodes.find(x => x.key === 'exit:break')!;
        expect([n.label, n.width, n.height]).toEqual(['break', 'break'.length * 7 + 8, 38]);
        expect(byCls.get('Continue')!.points!.map(p => [p.at, p.exit])).toEqual([['card', 'continue']]);
    });

    it('While, two catches: two exit points on the border of the body slot, their arcs dashed and labelled with the exit', () => {
        const l = byCls.get('While')!;
        expect(kindsOf(l)).toEqual(['I:entry', 'self:self', 'sub:body:sub', 'exit:final:exit', 'test:0:test']);
        expect(edgesOf(l)).toEqual([
            'I → self [] start',
            'self → test:0 [] test',
            'test:0 → sub:body [③ true] rule',
            'test:0 → exit:final [④ false] rule',
            'sub:body → self [final] attr',
            'sub:body → exit:final [break] attr',
            'sub:body → self [continue] attr',
        ]);
        expect(pointsOf(l)).toEqual([
            'slot break on sub:body by attr:1: break of w.body: caught here',
            'slot continue on sub:body by attr:2: continue of w.body: caught here',
        ]);
        expect(l.input.edges.map(e => e.data.exit ?? null)).toEqual([null, null, null, null, null, 'break', 'continue']);
        // One bull's eye, the final; no exit point of the card.
        expect(l.input.nodes.filter(x => l.kinds.get(x.key) === 'exit').map(x => x.key)).toEqual(['exit:final']);
    });

    it('If, Block, Assign and the frame: no exit point', () => {
        for (const cls of ['If', 'Block', 'Assign', 'Program']) expect(byCls.get(cls)!.points).toEqual([]);
    });

    it('tiny2.frag.opsem: no exit point on any card', () => {
        for (const f of fragsOf(FRAG)) expect(fragmentLayout(f).points).toEqual([]);
    });
});

describe('fragNodeClass: an exit point is no position', () => {
    it('the exit point of the card and of a slot carry the exit-point class and no position class', () => {
        for (const c of [fragNodeClass('exit', { named: true }), exitPointClass('card'), exitPointClass('slot')]) {
            expect(c.split(' ')).toContain('opsem-graph__exit-point');
            expect(c).not.toMatch(/opsem-graph__node|opsem-frag__self|opsem-graph__final/);
        }
        expect(exitPointClass('slot').split(' ')).toContain('opsem-graph__exit-point--slot');
    });

    it('the other kinds keep the classes the view drew before', () => {
        expect(fragNodeClass('self')).toBe('opsem-graph__node opsem-frag__self');
        expect(fragNodeClass('place')).toBe('opsem-graph__node opsem-frag__place');
        expect(fragNodeClass('done')).toBe('opsem-graph__node opsem-graph__node--done');
        expect(fragNodeClass('ghost', { ghost: true })).toBe('opsem-graph__node opsem-graph__node--ghost');
        expect(fragNodeClass('exit')).toBe('opsem-frag__exit opsem-graph__final');
        expect(fragNodeClass('entry')).toBe('opsem-frag__entry opsem-graph__initial');
        expect(fragNodeClass('test')).toBe('opsem-graph__test');
        expect(fragNodeClass('block')).toBe('opsem-frag__block');
    });
});
