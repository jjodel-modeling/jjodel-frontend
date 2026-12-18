/**
 * P-2026-12-18-0816 (R-OPS-75): the arcs that leave a part with a guard or effects, in the views. The Fragments view draws
 * each as a step from the slot with today's shapes and its label `[g] / e`; the edit bar offers on it only what the patch
 * can write (Retarget); the Model view has one node per position after a part, right after its construct's, named
 * `for #1 · after body`. The compiler's literal of that position, and the text form `after:...`, never reach a label.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf, namedIds } from '../../ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../annotations';
import { deriveBaseGrammar } from '../../baseGrammar';
import { deriveConcreteGrammar } from '../../concreteGrammar';
import { styleOf } from '../../style';
import { parseText } from '../../parser';
import { compileOpsem } from '../../../../model/opsem/opsemCompile';
import { opsemCompose, opsemFragments } from '../../../../model/opsem/opsemFragments';
import type { OpsemFragment } from '../../../../model/opsem/opsemFragments';
import { opsemGraph } from '../../../../model/opsem/opsemGraph';
import { parseOpsem } from '../../../../model/opsem/opsemParse';
import { olPositionLabel } from '../../../../components/editor-v2/sim/simOlRuns';
import {
    fragmentLayout, OPSEM_EDIT_IDLE, opsemEditBarView, opsemEditPatchStep, opsemEditReduce, opsemFragCardMode, opsemFragKeyOf, opsemFragmentsForView,
} from '../opsemFragLayout';
import type { OpsemEditCtx, OpsemEditEvent, OpsemEditState } from '../opsemFragLayout';

const DIR = join(__dirname, '..', '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures', 'pascal0');
const file = (name: string): string => readFileSync(join(DIR, name), 'utf8');
const SEMANTICS = file('pascal0.frag.opsem');
const inv = inverseEbnf(file('pascal0.ebnf'));
const mm = inv.metamodel;
const resolved = resolveAnnotations(inv.record, namedIds(mm), mm);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(mm), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);

/** The For of the prompt, as the fixture writes it, and the form with `f.[active]` it replaced (as in pascal0.test.ts). */
const NEW_FOR = `fragment For f {
  f -> test eval(f.from) <= eval(f.to) {
    true  -> f.body / f.var.[value] := eval(f.from), f.[limit] := eval(f.to)
    false -> final
  }
  final(f.body) -> f.body [f.var.[value] < f.[limit]] / f.var.[value] := f.var.[value] + 1
  final(f.body) -> final [else]
}
`;
const OLD_FOR = `fragment For f {
  f -> f.body [!f.[active] & eval(f.from) <= eval(f.to)] / f.var.[value] := eval(f.from), f.[limit] := eval(f.to), f.[active] := true
  f -> final  [!f.[active] & eval(f.from) > eval(f.to)]
  f -> f.body [f.[active] & f.var.[value] < f.[limit]] / f.var.[value] := f.var.[value] + 1
  f -> final  [f.[active] & f.var.[value] >= f.[limit]] / f.[active] := false
  final(f.body) -> f
}
`;
const LIMIT_DECL = `state For f .[limit] : domain(f.var.type)
  where domain(BoolType) = bool ; domain(RangeType r) = r.lo .. r.hi
`;
const OLD_SEMANTICS = SEMANTICS.replace(NEW_FOR, OLD_FOR).replace(LIMIT_DECL, `${LIMIT_DECL}state For f .[active] : bool init false\n`);

/** Repeat left by a guard and [else], inline (acceptance 3). */
const REPEAT = `fragment Repeat r {
  initial -> r.stmts
  final(r.stmts) -> r
  r -> test eval(r.cond) {
    true  -> final
    false -> r.stmts
  }
}
`;
const GUARDED_REPEAT = `fragment Repeat r {
  initial -> r.stmts
  final(r.stmts) -> final [eval(r.cond)]
  final(r.stmts) -> r.stmts [else]
}
`;
const GUARDED_SEMANTICS = SEMANTICS.replace(REPEAT, GUARDED_REPEAT);

const NESTED = 'program t; var i: 0..3; j: 0..3; x: 0..9; begin x := 0; for i := 1 to 3 do for j := i to 3 do x := x + 1 end.';

const ctxOf = (text: string): OpsemEditCtx => {
    const g = opsemFragmentsForView(text, mm);
    if ('error' in g) throw new Error(g.error);
    return { text, spec: g.spec ?? null, fragments: g.frags.fragments, cards: g.cards, locked: null, frags: g.frags, mm };
};
const run = (ctx: OpsemEditCtx, evs: readonly OpsemEditEvent[], from: OpsemEditState = OPSEM_EDIT_IDLE) =>
    evs.reduce((acc, ev) => opsemEditReduce(acc.state, ev, ctx), { state: from } as ReturnType<typeof opsemEditReduce>);
const click = (card: string, key: string): OpsemEditEvent => ({ t: 'click', card, key });
const cardOf = (text: string, cls: string): OpsemFragment => {
    const frags = opsemFragments(parseOpsem(text).spec, mm, text);
    if (!frags) throw new Error('no fragments');
    return frags.fragments.find(f => f.cls === cls)!;
};
/** Every text a fragment card shows: guards, effects, node labels, link tooltips, rule lines. */
const textsOf = (f: OpsemFragment): string[] => [
    ...f.edges.flatMap(e => [e.guard, ...e.effects]),
    ...f.nodes.map(n => n.label),
    ...f.links.map(l => l.via),
    ...f.rules.map(r => r.text),
];

describe('the Fragments view of a For left by guards (P-2026-12-18-0816)', () => {
    const f = cardOf(SEMANTICS, 'For');

    it('the For card is read: two steps from the body, the guarded one with its effect, the other `else`', () => {
        expect(f.unsupported ?? []).toEqual([]);
        const out = f.edges.filter(e => e.from.k === 'sub' && e.from.feature === 'body');
        expect(out.map(e => [e.guard, e.effects, e.to.k])).toEqual([
            ['f.var.[value] < f.[limit]', ['f.var.[value] := f.var.[value] + 1'], 'sub'],
            ['else', [], 'exit'],
        ]);
        // Each is one rule, with a line of the text.
        for (const e of out) expect(f.rules.some(r => r.rule === e.rule && r.span?.start === e.span?.start)).toBe(true);
        // No final link from the body: the steps replace it.
        expect(f.links.filter(l => l.attr === 'final' && l.from.k === 'sub')).toEqual([]);
    });

    it('the layout builds, with today\'s shapes: the guarded step through its effect pill, the other labelled else', () => {
        const l = fragmentLayout(f, t => t.length * 7);
        const out = l.input.edges.filter(e => e.from === 'sub:body');
        expect(out.length).toBe(2);
        const label = (e: { readonly lines: readonly { readonly text: string }[] }) => e.lines.map(x => x.text).join(' ');
        // The step with effects goes from the body into its effect pill, then on to the body with its guard, as a binder step does.
        const pill = out.find(e => e.to.startsWith('effect:'))!;
        expect(l.input.nodes.find(n => n.key === pill.to)!.label).toBe('f.var.[value] := f.var.[value] + 1');
        const on = l.input.edges.find(e => e.from === pill.to && e.key.startsWith('rule:'))!;
        expect([on.to, label(on)]).toEqual(['sub:body', expect.stringContaining('f.var.[value] < f.[limit]')]);
        const other = out.find(e => e !== pill)!;
        expect(other.key).toMatch(/^rule:/);
        expect(other.to).toMatch(/^exit/);
        expect(label(other)).toContain('else');
    });

    // P-2026-12-18-1555 rewrote it: opsemPatch takes a guard and effects on an arc out of a part, so the bar offers them
    // (was Retarget only); still nothing the patch refuses.
    it('the edit bar offers Retarget, Guard and Effects on those steps: nothing the patch refuses', () => {
        const ctx = ctxOf(SEMANTICS);
        const card = ctx.fragments.find(x => x.cls === 'For')!;
        expect(opsemFragCardMode(card, ctx.cards.get('For')).kind).toBe('editable');
        for (const item of [1, 2]) {
            const key = opsemFragKeyOf(ctx.spec!, card, { fragment: 'For', item });
            expect(key).not.toBeNull();
            const ops = opsemEditBarView(run(ctx, [click('For', key!)]).state, ctx).ops?.map(o => o.op);
            expect([item, ops]).toEqual([item, ['retarget', 'guard', 'effects']]);
            const at = { fragment: 'For', item };
            for (const p of [{ op: 'guard', at, guard: 'true' }, { op: 'effects', at, effects: 'f.[limit] := 1' }] as const) {
                expect(opsemEditPatchStep(p)(SEMANTICS, ctx.spec!).ok, `${item} ${p.op}`).toBe(true);
            }
        }
    });

    it('the guarded Repeat card draws: steps from the last place of the list, else to the list or, empty, to its last place', () => {
        const r = cardOf(GUARDED_SEMANTICS, 'Repeat');
        expect(r.unsupported ?? []).toEqual([]);
        const out = r.edges.filter(e => e.from.k === 'place' && e.from.feature === 'stmts' && e.from.place === 'last');
        expect(out.map(e => [e.guard, e.to, e.alt?.empty])).toEqual([
            ['eval(r.cond)', expect.objectContaining({ k: 'exit' }), undefined],
            ['else', { k: 'place', feature: 'stmts', place: 'first' }, false],
            // An empty list goes straight to the position after it.
            ['else', { k: 'place', feature: 'stmts', place: 'last' }, true],
        ]);
        // The element-to-following flow of the list is drawn once.
        expect(r.links.filter(l => l.from.k === 'place' && l.from.place === 'element')).toHaveLength(1);
        expect(() => fragmentLayout(r, t => t.length * 7)).not.toThrow();
    });

    it('no `after:` in any guard, effect, label, tooltip or line of any card', () => {
        for (const text of [SEMANTICS, GUARDED_SEMANTICS]) {
            const frags = opsemFragments(parseOpsem(text).spec, mm, text)!;
            for (const g of frags.fragments) for (const t of textsOf(g)) expect([g.cls, t.includes('after:')]).toEqual([g.cls, false]);
        }
    });
});

describe('the Model view of a For left by guards (P-2026-12-18-0816)', () => {
    const objects = parseText(NESTED, grammar).objects;
    const classOf = new Map(objects.map(o => [o.id, o.cls]));

    it('one node per position after a body, right after its For, named `for #n · after body`; every end is a node', () => {
        const c = compileOpsem(SEMANTICS, mm, objects);
        if (!c.ok || !c.trace) throw new Error(JSON.stringify(c.diagnostics));
        const g = opsemGraph(c, parseOpsem(SEMANTICS).spec, SEMANTICS)!;
        const connectors = [...c.trace.connectors!];
        expect(connectors).toHaveLength(2);
        expect(g.nodes).toHaveLength(c.trace.positions.size + 2);
        for (const [lit, a] of connectors) {
            const at = g.nodes.findIndex(n => n.lit === lit);
            expect(g.nodes[at].id).toBe(a.id);
            // Right after its construct's node.
            expect(g.nodes[at - 1].id).toBe(a.id);
            expect(c.trace.positions.get(g.nodes[at - 1].lit)).toBe(a.id);
        }
        const lits = new Set(g.nodes.map(n => n.lit));
        for (const e of g.edges) {
            if (e.from !== null) expect([e.operation, lits.has(e.from)]).toEqual([e.operation, true]);
            if (e.to !== null) expect([e.operation, lits.has(e.to)]).toEqual([e.operation, true]);
        }
        for (const l of g.links) expect([l.attr, lits.has(l.from), lits.has(l.to)]).toEqual([l.attr, true, true]);
        const labels = g.nodes.map(n => olPositionLabel({ trace: c.trace!, classOf }, n.lit));
        expect(labels.filter(t => t.includes('after'))).toEqual(['for #1 · after body', 'for #2 · after body']);
        for (const t of labels) expect(t).not.toContain('after:');
        // No literal of a position after a part reaches a label.
        for (const [lit] of connectors) expect(labels).not.toContain(lit);
        // Edge texts do not carry the internal form.
        for (const e of g.edges) for (const t of [e.residue, ...e.writes, e.guard ?? '']) expect(t).not.toContain('after:');
    });

    it('R-OPS-13: the fragments composed on the model give the Model view, steps from the position after a part included', () => {
        const cases: readonly (readonly [string, string])[] = [
            [SEMANTICS, NESTED],
            [SEMANTICS, 'program t; var i: 0..3; x: 0..3; begin x := 0; for i := 1 to 3 do begin end; x := i end.'],
            [GUARDED_SEMANTICS, 'program t; var x: 0..3; begin x := 0; repeat begin end until true; repeat begin end; x := x + 1 until x = 2 end.'],
        ];
        for (const [text, program] of cases) {
            const objs = parseText(program, grammar).objects;
            const c = compileOpsem(text, mm, objs);
            if (!c.ok || !c.trace) throw new Error(JSON.stringify(c.diagnostics));
            expect(c.trace.connectors?.size ?? 0).toBeGreaterThan(0);
            const g = opsemGraph(c, parseOpsem(text).spec, text)!;
            const composed = opsemCompose(opsemFragments(parseOpsem(text).spec, mm, text)!, mm, objs);
            if ('error' in composed) throw new Error(`${program}: ${composed.error}`);
            const set = (xs: readonly string[]) => [...new Set(xs)].sort();
            // A rule whose guard folds to a constant (the test of `for i := 1 to 3`) is a ghost of the Model view, no source:
            // left out on both sides, as it was before this prompt.
            const ghost = new Set(g.edges.filter(e => e.from === null).map(e => `${e.id}:${e.rule}`));
            const real = <E extends { readonly id: string; readonly rule: number }>(es: readonly E[]) => es.filter(e => !ghost.has(`${e.id}:${e.rule}`));
            expect([program, set(real(composed.composition.edges).map(e => `${e.id} ${e.from} → ${e.to}`))])
                .toEqual([program, set(real(g.edges).map(e => `${e.id} ${e.from} → ${e.to}`))]);
            expect(composed.composition.start).toBe(g.start);
            // Some step starts at a position after a part.
            expect(composed.composition.edges.some(e => c.trace!.connectors!.has(e.from))).toBe(true);
        }
    });

    it('the old For has no position after a part: the nodes are the positions, as before', () => {
        const c = compileOpsem(OLD_SEMANTICS, mm, objects);
        if (!c.ok || !c.trace) throw new Error(JSON.stringify(c.diagnostics));
        const g = opsemGraph(c, parseOpsem(OLD_SEMANTICS).spec, OLD_SEMANTICS)!;
        expect(g.nodes).toEqual([...c.trace.positions].map(([lit, id]) => ({ lit, id })));
    });
});
