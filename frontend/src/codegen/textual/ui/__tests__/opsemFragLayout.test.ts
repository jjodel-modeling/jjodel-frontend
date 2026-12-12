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
import { fragmentLayout, opsemFragmentsOf, PILL_PAD } from '../opsemFragLayout';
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
