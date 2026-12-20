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
import { OPSEM_EDIT_IDLE, opsemEditBarView, opsemEditPatchStep, opsemEditReduce, opsemFragmentsForView, opsemFragmentsOf, opsemFragSelectable } from '../opsemFragLayout';
import type { OpsemEditPatch } from '../opsemFragLayout';
import { opsemPatchApply } from '../../../../model/opsem/opsemPatch';
import { parseOpsem } from '../../../../model/opsem/opsemParse';
import type { OpsemEditCtx, OpsemEditEvent, OpsemEditState } from '../opsemFragLayout';
import { opsemFragDrawing, opsemFragDrawQuality, opsemFragDrawRoute, opsemFragNormalExit, opsemFragPolyline } from '../opsemFragDraw';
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

describe('opsemFragDrawing: named exits on derived cards (P-2026-12-18-2335)', () => {
    const exits = (dir: string, opsem: string, cls: string): string[] => {
        const { mm, text, frags } = cards(dir, `${dir}.ebnf`, opsem);
        const normalExit = opsemFragNormalExit(frags);
        const d = opsemFragDrawing(frags.find(f => f.cls === cls)!, { mm, text, normalExit });
        return d.nodes.filter(n => n.kind === 'final').map(n => `${n.shape}${n.note ? ` ${n.note}` : ''}`).sort();
    };

    it('the normal end of a rules text is the exit most rule steps reach: next in tiny and tiny4', () => {
        expect(opsemFragNormalExit(cards('tiny4', 'tiny4.ebnf', 'tiny4.opsem').frags)).toBe('next');
        expect(opsemFragNormalExit(cards('tiny', 'tiny.ebnf', 'tiny.opsem').frags)).toBe('next');
    });

    it('If of tiny4: one final, break and continue with the mark of the Break card and their name', () => {
        expect(exits('tiny4', 'tiny4.opsem', 'If')).toEqual(['exit break', 'exit continue', 'final']);
    });

    it('If of tiny: one final; Break of tiny4 derived as the written one; the written cards keep their ends', () => {
        expect(exits('tiny', 'tiny.opsem', 'If')).toEqual(['final']);
        expect(exits('tiny4', 'tiny4.opsem', 'Break')).toEqual(['exit break']);
        expect(exits('tiny4', 'tiny4.frag.opsem', 'Break')).toEqual(['exit break']);
        expect(exits('tiny4', 'tiny4.frag.opsem', 'If')).toEqual(['final']);
    });
});

describe('opsemFragDrawRoute: the work budget (P-2026-12-18-2335)', () => {
    // Every written card (Pascal-0 and the fragments forms of the tiny family) is routed as with no budget at all.
    const WRITTEN: ReadonlyArray<[string, string, string]> = [['pascal0', 'pascal0.ebnf', 'pascal0.frag.opsem'], ...TEXTS.filter(t => t[2].includes('.frag.'))];
    for (const [dir, ebnf, opsem] of WRITTEN) {
        it(`${opsem}: every card keeps the routes it has with no budget`, () => {
            const { mm, text, frags } = cards(dir, ebnf, opsem);
            for (const f of frags) {
                const d = opsemFragDrawing(f, { mm, text });
                expect(route(d), `${opsem} ${f.cls}`).toEqual(opsemFragDrawRoute(d, { measure: labelMeasure, budget: Infinity }));
            }
        });
    }

    it('the cards the budget stops, the derived ones of the rules form, still have no node on a node', () => {
        for (const [dir, ebnf, opsem] of TEXTS.filter(t => !t[2].includes('.frag.'))) {
            const { mm, text, frags } = cards(dir, ebnf, opsem);
            for (const f of frags) expect(opsemFragDrawQuality(route(opsemFragDrawing(f, { mm, text }))).nodeOverlaps, `${opsem} ${f.cls}`).toBe(0);
        }
    }, 120_000); // under the whole suite the derived cards take seconds
});

describe('opsemFragDrawing: selection and edit bar on the drawing (step 3)', () => {
    const { mm, text } = cards('pascal0', 'pascal0.ebnf', 'pascal0.frag.opsem');
    const g = opsemFragmentsForView(text, mm);
    if ('error' in g) throw new Error(g.error);
    const ctx: OpsemEditCtx = { text, spec: g.spec ?? null, fragments: g.frags.fragments, cards: g.cards, locked: null, frags: g.frags, mm };
    const run = (evs: readonly OpsemEditEvent[], from: OpsemEditState = OPSEM_EDIT_IDLE) =>
        evs.reduce((acc, ev) => opsemEditReduce(acc.state, ev, ctx), { state: from } as ReturnType<typeof opsemEditReduce>);
    const click = (card: string, key: string): OpsemEditEvent => ({ t: 'click', card, key });
    const ops = (s: OpsemEditState): string[] => (opsemEditBarView(s, ctx).ops ?? []).map(o => o.op);
    const frag = (cls: string) => g.frags.fragments.find(f => f.cls === cls)!;

    it('the white node of While is the position and its test: Add step, Edit test; Enter opens the box over it', () => {
        const s = run([click('While', 'self')]).state;
        expect(s.selected).toEqual({ card: 'While', key: 'self', at: { fragment: 'While', item: expect.any(Number) } });
        expect(ops(s)).toEqual(['add-step', 'edit-test']);
        expect(run([{ t: 'key', key: 'Enter', inBox: false }], s).state.box).toEqual({ op: 'edit-test', card: 'While', key: 'self', text: 'eval(w.cond)' });
    });

    it('the white node of Assign is the position and its step: Add step, Effects; the box lies over the effects of its arc', () => {
        const s = run([click('Assign', 'self')]).state;
        expect(ops(s)).toEqual(['add-step', 'effects']);
        const arc = opsemFragDrawing(frag('Assign')).arcs.find(a => a.from === 'self' && a.kind === 'rule')!.id;
        expect(run([{ t: 'key', key: 'e', inBox: false }], s).state.box).toEqual({ op: 'effects', card: 'Assign', key: arc, text: 'a.target.[value] := eval(a.value)' });
    });

    const applyTo = (t: string, p: OpsemEditPatch | undefined): string => {
        const r = opsemEditPatchStep(p!)(t, parseOpsem(t).spec);
        if (!r.ok) throw new Error(r.reason);
        const a = opsemPatchApply(t, r.replacements);
        if (!a.ok) throw new Error(a.reason);
        return a.text;
    };

    it('the connector of For is final(f.body): selectable, Wire final and Add else, a pick writes final(f.body) -> T', () => {
        expect(opsemFragSelectable(frag('For'), ctx.spec!).nodes).toContain('conn:body');
        expect(opsemFragSelectable(frag('For'), ctx.spec!).edges).not.toContain('conn:body:in');
        const s = run([click('For', 'conn:body')]).state;
        expect(s.selected).toEqual({ card: 'For', key: 'conn:body', at: null });
        expect(ops(s)).toEqual(['wire', 'wire-else']);
        expect(opsemEditBarView(s, ctx).quote).toBe('final(f.body)');
        // The arcs out of a connector carry a guard each: Wire final picks the target, then asks for the guard.
        const picked = run([{ t: 'action', op: 'wire' }, { t: 'target', target: 'done' }], s);
        expect(picked.patch).toBeUndefined();
        expect(opsemEditBarView(picked.state, ctx).box).toMatchObject({ op: 'wire-guard', where: 'bar', text: '' });
        expect(run([{ t: 'box-apply', text: '' }], picked.state).state.box?.refusal).toMatch(/carry a guard each/);
        const step = run([{ t: 'box-apply', text: 'f.[limit] > 0' }], picked.state);
        expect(step.patch).toEqual({ op: 'wire', cls: 'For', slot: 'f.body', target: 'done', guard: 'f.[limit] > 0' });
        const other = run([{ t: 'action', op: 'wire-else' }, { t: 'target', target: 'done' }], s);
        expect(other.patch).toEqual({ op: 'wire', cls: 'For', slot: 'f.body', target: 'done', guard: 'else' });
        expect(applyTo(text, other.patch)).toContain('final(f.body) -> done [else]');
        // After the patch the card stays sound, the new arc is selected and takes a guard (the probe's path).
        const out = applyTo(text, step.patch);
        expect(out).toContain('final(f.body) -> done [f.[limit] > 0]');
        const g2 = opsemFragmentsForView(out, mm);
        if ('error' in g2) throw new Error(g2.error);
        expect(g2.cards.get('For') ?? []).toEqual([]);
        const ctx2: OpsemEditCtx = { text: out, spec: g2.spec ?? null, fragments: g2.frags.fragments, cards: g2.cards, locked: null, frags: g2.frags, mm };
        const r = opsemEditPatchStep(step.patch!)(text, parseOpsem(text).spec);
        if (!r.ok) throw new Error(r.reason);
        const after = opsemEditReduce(step.state, { t: 'parsed', patch: { before: parseOpsem(text).spec, replacements: r.replacements, insert: true } }, ctx2).state;
        expect(after.selected).not.toBeNull();
        expect((opsemEditBarView(after, ctx2).ops ?? []).map(o => o.op)).toContain('guard');
    });

    it('an arc out of the connector of For: Retarget, Guard, Effects; the guard edited on that arc and on no other', () => {
        const d = opsemFragDrawing(frag('For'));
        const arc = d.arcs.find(a => a.from === 'conn:body' && a.guard === '[f.var.[value] < f.[limit]]')!;
        const s = run([click('For', arc.id)]).state;
        expect(ops(s)).toEqual(['retarget', 'guard', 'effects']);
        const box = run([{ t: 'key', key: 'g', inBox: false }], s).state;
        expect(box.box).toMatchObject({ op: 'guard', key: arc.id, text: 'f.var.[value] < f.[limit]' });
        const p = run([{ t: 'box-apply', text: 'f.var.[value] <= f.[limit]' }], box).patch;
        expect(p).toEqual({ op: 'guard', at: s.selected!.at, guard: 'f.var.[value] <= f.[limit]' });
        const out = applyTo(text, p);
        expect(out).toContain('final(f.body) -> f.body [f.var.[value] <= f.[limit]] / f.var.[value] := f.var.[value] + 1');
        expect(out).toContain('final(f.body) -> final [else]');
        expect(out.length - text.length).toBe(1);
    });

    it('If: the two arcs of i.else ?? final select the one item, and offer Fallback', () => {
        const two = opsemFragDrawing(frag('If')).arcs.filter(a => / i\.else (!=|=) null$/.test(a.guard ?? ''));
        expect(two).toHaveLength(2);
        const [a, b] = two.map(x => run([click('If', x.id)]).state);
        expect(a.selected?.at).toEqual(b.selected?.at);
        expect(a.selected?.at).not.toBeNull();
        expect(ops(a)).toContain('fallback');
    });
});

describe('opsemFragPolyline: rounded bends (P-2026-12-20-0140)', () => {
    const P = (...xy: number[]) => Array.from({ length: xy.length / 2 }, (_, i) => ({ x: xy[2 * i], y: xy[2 * i + 1] }));
    const curves = (d: string) => (d.match(/[AQ]/g) ?? []).length;

    it('a two-point line and a straight line keep the d they had', () => {
        expect(opsemFragPolyline(P(0, 0, 0, 50))).toEqual({ line: 'M 0 0 L 0 50', head: 'M -4.5 41 L 0 50 L 4.5 41' });
        expect(opsemFragPolyline(P(10, 5, 40, 5, 90, 5)).line).toBe('M 10 5 L 40 5 L 90 5');
        expect(opsemFragPolyline(P(0, 0))).toEqual({ line: '', head: '' });
    });

    it('a bend is an arc of radius 6 that starts and ends 6 px from the corner', () => {
        expect(opsemFragPolyline(P(0, 0, 50, 0, 50, 50)).line).toBe('M 0 0 L 44 0 A 6 6 0 0 1 50 6 L 50 50');
        // A left turn sweeps the other way.
        expect(opsemFragPolyline(P(0, 50, 50, 50, 50, 0)).line).toBe('M 0 50 L 44 50 A 6 6 0 0 0 50 44 L 50 0');
    });

    it('two bends 8 px apart take radius 4 each and do not overlap', () => {
        const { line } = opsemFragPolyline(P(0, 0, 50, 0, 50, 8, 100, 8));
        expect(line).toBe('M 0 0 L 46 0 A 4 4 0 0 1 50 4 A 4 4 0 0 0 54 8 L 100 8');
        // A shorter side than the other: half of the shorter one.
        expect(opsemFragPolyline(P(0, 0, 5, 0, 5, 50)).line).toBe('M 0 0 L 2.5 0 A 2.5 2.5 0 0 1 5 2.5 L 5 50');
    });

    it('the last segment keeps its straight part under the head', () => {
        const pts = P(0, 0, 50, 0, 50, 12);
        const { line, head } = opsemFragPolyline(pts);
        // 12 px last segment, a 9 px head: the bend may take 3 px.
        expect(line).toBe('M 0 0 L 47 0 A 3 3 0 0 1 50 3 L 50 12');
        expect(head).toBe('M 45.5 3 L 50 12 L 54.5 3');
        // No room left: a sharp corner.
        expect(curves(opsemFragPolyline(P(0, 0, 50, 0, 50, 9)).line)).toBe(0);
        // A long last segment: the full radius.
        expect(opsemFragPolyline(P(0, 0, 50, 0, 50, 40)).line).toBe('M 0 0 L 44 0 A 6 6 0 0 1 50 6 L 50 40');
    });

    it('the head is the head of the sharp line', () => {
        for (const pts of [P(0, 0, 50, 0, 50, 50), P(3, 7, 3, 60, 80, 60, 80, 20)]) {
            const tip = pts[pts.length - 1], prev = pts[pts.length - 2];
            const len = Math.hypot(tip.x - prev.x, tip.y - prev.y);
            const ux = (tip.x - prev.x) / len, uy = (tip.y - prev.y) / len;
            const r = (n: number) => String(Math.round(n * 100) / 100);
            const bx = tip.x - 9 * ux, by = tip.y - 9 * uy;
            expect(opsemFragPolyline(pts).head).toBe(`M ${r(bx - 4.5 * uy)} ${r(by + 4.5 * ux)} L ${r(tip.x)} ${r(tip.y)} L ${r(bx + 4.5 * uy)} ${r(by - 4.5 * ux)}`);
        }
    });

    it('repeated or collinear points make no curve', () => {
        expect(opsemFragPolyline(P(0, 0, 0, 20, 0, 20, 0, 50)).line).toBe('M 0 0 L 0 20 L 0 20 L 0 50');
        expect(curves(opsemFragPolyline(P(0, 0, 30, 0, 30, 0, 30, 40)).line)).toBe(0);
        expect(curves(opsemFragPolyline(P(0, 0, 30, 0, 60, 0, 60, 40)).line)).toBe(1);
        // A turn back on itself is no bend either.
        expect(curves(opsemFragPolyline(P(0, 0, 30, 0, 10, 0)).line)).toBe(0);
    });

    it('a bend that is not square is a quadratic curve with its control on the corner', () => {
        expect(opsemFragPolyline(P(0, 0, 30, 0, 60, 40)).line).toBe('M 0 0 L 24 0 Q 30 0 33.6 4.8 L 60 40');
    });
});
