/**
 * P-2026-12-18-1555: the drawing of a fragment (opsemFragDraw). Pascal-0 has the nodes and arcs of
 * `docs/design/jjsem-fragments-visual/main.html` (written by hand in `opsemFragRoute.fixtures.ts`, PASCAL0) and the router
 * lays them out with zero defects; the tiny family keeps its shapes, the lists its traversal falls back on.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf } from '../../ebnfInverse';
import type { TextMetamodel } from '../../metamodel';
import { opsemFragmentsOf } from '../opsemFragLayout';
import { opsemFragDrawing, opsemFragDrawQuality, opsemFragDrawRoute } from '../opsemFragDraw';
import type { FragDrawing } from '../opsemFragDraw';
import type { FragRouteInput } from '../opsemFragRoute';
import { labelMeasure, PASCAL0, TINY } from './opsemFragRoute.fixtures';
import type { NamedInput } from './opsemFragRoute.fixtures';
import type { OpsemFragment } from '../../../../model/opsem/opsemFragments';

const FIX = join(__dirname, '..', '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures');
const file = (dir: string, name: string): string => readFileSync(join(FIX, dir, name), 'utf8');

function cards(dir: string, ebnf: string, opsem: string): { mm: TextMetamodel; text: string; frags: readonly OpsemFragment[] } {
    const mm = inverseEbnf(file(dir, ebnf)).metamodel;
    const text = file(dir, opsem);
    const built = opsemFragmentsOf(text, mm);
    if ('error' in built) throw new Error(`${opsem}: ${built.error}`);
    return { mm, text, frags: built.frags.fragments };
}

/** A node by what it is: its kind, its text (none on round nodes), its note. */
const nodeSig = (n: { kind: string; text?: string; note?: string }): string => `${n.kind}:${n.text ?? ''}${n.note ? `(${n.note})` : ''}`;

/** Nodes and arcs as multisets of signatures, so ids and order do not matter. */
function shape(input: FragRouteInput & { nodes: ReadonlyArray<{ id: string; kind: string; text?: string; note?: string }> }): { nodes: string[]; arcs: string[] } {
    const by = new Map(input.nodes.map(n => [n.id, nodeSig(n)]));
    return {
        nodes: input.nodes.map(nodeSig).sort(),
        arcs: input.arcs.map(a => `${by.get(a.from)} -> ${by.get(a.to)} | ${a.guard ?? ''} | ${(a.effects ?? []).join(', ')}`).sort(),
    };
}

const defects = (r: ReturnType<typeof opsemFragDrawRoute>): number[] => {
    const q = opsemFragDrawQuality(r);
    return [q.crossings, q.overlaps, q.linesThroughNodes, q.labelsOnLines, q.labelsOnNodes, q.labelsOnLabels, q.nodeOverlaps];
};

const route = (d: FragDrawing) => opsemFragDrawRoute(d, { measure: labelMeasure });

describe('opsemFragDrawing: Pascal-0 (acceptance 1)', () => {
    const { mm, text, frags } = cards('pascal0', 'pascal0.ebnf', 'pascal0.frag.opsem');
    const byName = new Map(frags.map(f => [f.cls, f]));
    for (const want of PASCAL0) {
        it(`${want.name}: the nodes and arcs of main.html, zero defects`, () => {
            const f = byName.get(want.name)!;
            expect(f, want.name).toBeDefined();
            const d = opsemFragDrawing(f, { mm, text });
            expect(shape(d)).toEqual(shape(want));
            expect(d.fallback).toEqual([]);
            expect(defects(route(d))).toEqual([0, 0, 0, 0, 0, 0, 0]);
        });
    }

    it('If: the two arcs of i.else ?? final are the one item, rule 3, and select themselves', () => {
        const d = opsemFragDrawing(byName.get('If')!, { mm, text });
        const two = d.arcs.filter(a => /& i\.else (!=|=) null$/.test(a.guard ?? ''));
        expect(two.map(a => a.guard).sort()).toEqual(['false & i.else != null', 'false & i.else = null']);
        expect(new Set(two.map(a => a.hot))).toEqual(new Set(['rule:3']));
        expect(two.every(a => a.select === a.id && /^rule:\d+$/.test(a.id))).toBe(true);
    });

    it('For: the connector of final(f.body), its arc in selects it, the steps out of it keep their rule keys', () => {
        const d = opsemFragDrawing(byName.get('For')!, { mm, text });
        expect(d.nodes.filter(n => n.kind === 'connector').map(n => n.id)).toEqual(['conn:body']);
        const into = d.arcs.find(a => a.to === 'conn:body')!;
        expect(into).toMatchObject({ id: 'conn:body:in', from: 'sub:body', select: 'conn:body', kind: 'conn' });
        expect(into.guard).toBeUndefined();
        const out = d.arcs.filter(a => a.from === 'conn:body');
        expect(out.map(a => a.guard).sort()).toEqual(['[else]', '[f.var.[value] < f.[limit]]']);
        expect(out.every(a => /^rule:\d+$/.test(a.id) && a.select === a.id)).toBe(true);
    });

    it('the tooltips carry the rule number and the line, the labels never', () => {
        const d = opsemFragDrawing(byName.get('While')!, { mm, text });
        const t = d.arcs.find(a => a.guard === 'true')!;
        expect(t.tip).toMatch(/^rule 4, line \d+: /);
        expect(d.arcs.every(a => !/[①-⑳]/.test(`${a.guard ?? ''}`))).toBe(true);
    });

    it('Compound: no white node; Assign: the white node says the effects, its arc no label', () => {
        const c = opsemFragDrawing(byName.get('Compound')!, { mm, text });
        expect(c.nodes.some(n => n.id === 'self')).toBe(false);
        const a = opsemFragDrawing(byName.get('Assign')!, { mm, text });
        expect(a.nodes.find(n => n.id === 'self')).toMatchObject({ shows: 'effects', text: 'a.target.[value] := eval(a.value)' });
        expect(a.arcs.find(x => x.from === 'self')).toMatchObject({ id: 'rule:0' });
        expect(a.arcs.find(x => x.from === 'self')!.effects).toBeUndefined();
    });

    it('lists: the multiplicity comes from the metamodel bounds', () => {
        const notes = ['Block', 'Compound', 'Repeat'].map(c => opsemFragDrawing(byName.get(c)!, { mm, text }).nodes.find(n => n.shape === 'list')!.note);
        expect(notes).toEqual(['1..*', '0..*', '1..*']);
    });
});

/** The tiny family: every text of the repo, drawn; the fragments forms against the fixtures written by hand. */
const TEXTS: ReadonlyArray<[string, string, string]> = [
    ['tiny', 'tiny.ebnf', 'tiny.opsem'],
    ['tiny2', 'tiny2.ebnf', 'tiny2.frag.opsem'], ['tiny2', 'tiny2.ebnf', 'tiny2.opsem'], ['tiny2', 'tiny2.ebnf', 'tiny2.owner.opsem'],
    ['tiny3', 'tiny3.ebnf', 'tiny3.frag.opsem'], ['tiny3', 'tiny3.ebnf', 'tiny3.opsem'],
    ['tiny4', 'tiny4.ebnf', 'tiny4.frag.opsem'], ['tiny4', 'tiny4.ebnf', 'tiny4.opsem'],
];

describe('opsemFragDrawing: the tiny family', () => {
    it('every card is drawn and laid out; the lists that fall back are the derived Program of tiny3 and tiny4 and Block of tiny4', () => {
        const fell: string[] = [];
        for (const [dir, ebnf, opsem] of TEXTS) {
            const { mm, text, frags } = cards(dir, ebnf, opsem);
            for (const f of frags) {
                const d = opsemFragDrawing(f, { mm, text });
                const ids = new Set(d.nodes.map(n => n.id));
                for (const a of d.arcs) expect(ids.has(a.from) && ids.has(a.to), `${opsem} ${f.cls} ${a.id}`).toBe(true);
                const r = route(d);
                expect(r.nodes.length).toBe(d.nodes.length);
                for (const x of d.fallback) fell.push(`${opsem} ${f.cls} ${x}`);
            }
        }
        expect(fell).toEqual(['tiny3.opsem Program p.body', 'tiny4.opsem Program p.body', 'tiny4.opsem Block k.stmts']);
    }, 120_000); // the derived cards of tiny4 take seconds in the router

    it('the fragments forms have the shapes written by hand, the white node kept where a step leaves it (Block, Break, Continue)', () => {
        const want = new Map<string, NamedInput>(TINY.map(t => [t.name, t]));
        const kept: string[] = [];
        for (const [dir, ebnf, opsem] of TEXTS.filter(t => t[2].includes('.frag.'))) {
            const { mm, text, frags } = cards(dir, ebnf, opsem);
            for (const f of frags) {
                const w = want.get(`${dir} ${f.cls}`);
                if (!w) continue;
                const d = opsemFragDrawing(f, { mm, text });
                const strip = (s: { nodes: string[]; arcs: string[] }) => ({ nodes: s.nodes.map(x => x.replace(/\(\d\.\.\*\)/, '')), arcs: s.arcs.map(x => x.replace(/\(\d\.\.\*\)/g, '')) });
                const self = d.nodes.find(n => n.id === 'self');
                if (self && self.shows === 'binder') { kept.push(`${dir} ${f.cls}`); continue; }
                expect(strip(shape(d)), `${dir} ${f.cls}`).toEqual(strip(shape(w)));
            }
        }
        expect(kept.sort()).toEqual(['tiny2 Block', 'tiny3 Block', 'tiny3 Break', 'tiny3 Continue', 'tiny4 Block', 'tiny4 Break', 'tiny4 Continue']);
    });

    it('a fallback draws the places with the old labels, nothing lost', () => {
        const { mm, text, frags } = cards('tiny4', 'tiny4.ebnf', 'tiny4.opsem');
        const d = opsemFragDrawing(frags.find(f => f.cls === 'Block')!, { mm, text });
        const f = frags.find(x => x.cls === 'Block')!;
        expect(d.arcs.filter(a => a.kind !== 'start' && a.id !== 'entry').length).toBe(f.edges.length + f.links.length);
        expect(d.nodes.filter(n => n.shape === 'place').map(n => n.text).sort()).toEqual(['k.stmts.element', 'k.stmts.last']);
    });
});
