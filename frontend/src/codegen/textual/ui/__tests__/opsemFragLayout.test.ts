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
import { lintOpsem } from '../../../../model/opsem/opsemCompile';
import { opsemFragments } from '../../../../model/opsem/opsemFragments';
import type { OpsemFragment } from '../../../../model/opsem/opsemFragments';
import { parseOpsem } from '../../../../model/opsem/opsemParse';
import {
    opsemPatchAddCatch, opsemPatchAddInitial, opsemPatchAddStep, opsemPatchAddWiring, opsemPatchApply, opsemPatchDelete, opsemPatchRetarget,
    opsemPatchSetEffects, opsemPatchSetGuard, opsemPatchToTest, opsemPatchStepToTest, opsemPatchRaise,
} from '../../../../model/opsem/opsemPatch';
import type { OpsemPatchAddress, OpsemPatchResult } from '../../../../model/opsem/opsemPatch';
import type { OpsemSpec } from '../../../../model/opsem/opsemTypes';
import {
    exitPointClass, fragmentLayout, fragNodeClass, OPSEM_EDIT_IDLE, OPSEM_EDIT_IDLE_TEXT, opsemEditBarView, opsemEditReduce, opsemFragAddress,
    opsemFragCandidates, opsemFragCardMode, opsemFragErrorGate, opsemFragKeyOf, opsemFragmentsForView, opsemFragmentsGated, opsemFragmentsOf,
    opsemFragSelectable, opsemFragSelectionAfter, opsemFragTargetOf, PILL_PAD,
    opsemEditPatchInserts, opsemEditPatchStep, opsemFragAddable, opsemFragRaisedExits,
    OPSEM_EDIT_NEW_EXIT, opsemEditUnwiredText, opsemFragUnwiredClasses,
    doneEyeClass, eyeSize, fragDoneAsEye, doneTerminateClass, EXIT_R, TERMINATE_DISC_R,
    FINAL_DOT_R, FINAL_STROKE, TERMINATE_STROKE, place,
    opsemArcHasHead, opsemArcHead, opsemArcHeadOfCubics, HEAD_LEN, HEAD_HALF,
    opsemFragCreatePatch, OPSEM_EDIT_NO_START_TEXT,
} from '../opsemFragLayout';
import type { FragmentLayout, OpsemEditCtx, OpsemEditEvent, OpsemEditPatch, OpsemEditState } from '../opsemFragLayout';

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
            'sub:body → self [] attr',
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

    it('the tooltip of a solid arc opens with its rule line: the test item once, with the branch (P-2026-12-14-1330)', () => {
        const tips = (cls: string): string[] => byCls.get(cls)!.input.edges.filter(e => e.data.kind === 'rule').map(e => e.data.tip);
        expect(tips('If')).toEqual([
            'i -> test eval(i.cond) { true  -> i.then }\nrule 5 on i: true branch of eval(i.cond)',
            'i -> test eval(i.cond) { false -> i.else }\nrule 6 on i: false branch of eval(i.cond)',
        ]);
        expect(tips('Assign')[0].split('\n')[0]).toBe(fragsOf(FRAG).find(f => f.cls === 'Assign')!.rules[0].text);
        expect(tips('Program')[0].split('\n')[0]).toBe('initial -> p.body');
    });

    it('the pill is sized by the measure the view passes', () => {
        const w = fragmentLayout(fragsOf(FRAG).find(f => f.cls === 'While')!, () => 50);
        expect(w.input.nodes.find(n => n.key === 'test:0')!.width).toBe(50 + 2 * PILL_PAD);
    });

    // P-2026-12-14-1805 (R-OPS-54): was Assign `self → exit:final [② | a.target.[value] := eval(a.value)] rule`, the
    // effects a write line of the label; now the pill `effect:0`, the line into it of kind `test`.
    it('no test pill where there is no test: Assign, Block, the frame; the effects of Assign are a pill on its arc', () => {
        for (const cls of ['Assign', 'Block', 'Program']) {
            const l = byCls.get(cls)!;
            expect([...l.kinds.values()]).not.toContain('test');
            expect(l.input.edges.filter(e => e.data.kind === 'test').every(e => e.key.startsWith('link:effect:'))).toBe(true);
        }
        const a = byCls.get('Assign')!;
        expect(edgesOf(a)).toEqual(['I → self [] start', 'self → effect:0 [] test', 'effect:0 → exit:final [②] rule']);
        expect(a.input.edges.map(e => e.key)).toEqual(['entry', 'link:effect:0', 'rule:0']);
        expect(a.kinds.get('effect:0')).toBe('effect');
        const pill = a.input.nodes.find(n => n.key === 'effect:0')!;
        expect([pill.label, pill.width, pill.height]).toEqual(['a.target.[value] := eval(a.value)', 'a.target.[value] := eval(a.value)'.length * 7 + 2 * PILL_PAD, 22]);
    });

    it('the pill of the effects is sized in the writes\' font, the pill of a test in the plain one (P-2026-12-14-1805)', () => {
        const width = (t: string, write?: boolean): number => (write ? 100 : 50);
        const a = fragmentLayout(fragsOf(FRAG).find(f => f.cls === 'Assign')!, width);
        expect(a.input.nodes.find(n => n.key === 'effect:0')!.width).toBe(100 + 2 * PILL_PAD);
        const w = fragmentLayout(fragsOf(FRAG).find(f => f.cls === 'While')!, width);
        expect(w.input.nodes.find(n => n.key === 'test:0')!.width).toBe(50 + 2 * PILL_PAD);
    });

    it('a branch of a test with effects: the numbered branch into the pill, an unnumbered arc on to the target (P-2026-12-14-1805)', () => {
        const f0 = fragsOf(FRAG).find(x => x.cls === 'If')!;
        const f = { ...f0, edges: f0.edges.map((e, i) => (i === 0 ? { ...e, effects: ['x := 1', 'y := 2'] } : e)) };
        const l = fragmentLayout(f);
        expect(edgesOf(l).filter(e => !e.endsWith(' attr'))).toEqual([
            'I → self [] start',
            'self → test:0 [] test',
            'test:0 → effect:0 [⑤ true] rule',
            'effect:0 → sub:then [] rule',
            'test:0 → sub:else [⑥ false] rule',
        ]);
        expect(l.input.edges.map(e => e.key).filter(k => /rule|effect/.test(k))).toEqual(['rule:0', 'link:effect:0', 'rule:1']);
        expect(l.input.nodes.find(n => n.key === 'effect:0')!.label).toBe('x := 1, y := 2');
        const [rule, link] = ['rule:0', 'link:effect:0'].map(k => l.input.edges.find(e => e.key === k)!);
        expect([rule.data.to, link.data.to, link.data.hot, link.data.tip]).toEqual(['effect:0', 'sub:then', rule.data.hot, rule.data.tip]);
    });

    it('a pill of effects and its line carry the tooltip and the rule of their arc; the line is not selectable (P-2026-12-14-1805)', () => {
        const f = fragsOf(FRAG).find(x => x.cls === 'Assign')!;
        const a = fragmentLayout(f);
        const [link, rule] = ['link:effect:0', 'rule:0'].map(k => a.input.edges.find(e => e.key === k)!);
        expect([link.data.hot, link.data.tip, link.data.span]).toEqual([rule.data.hot, rule.data.tip, rule.data.span]);
        expect(rule.data.hot).toBe('rule:2');
        expect(rule.data.tip.split('\n').pop()).toBe('a.target.[value] := eval(a.value)');
        expect(opsemFragSelectable(f).edges).toEqual(['rule:0']);
        expect(opsemFragAddress(specOf(FRAG), f, 'link:effect:0')).toBeNull();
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
            'sub:body → self [] attr',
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

    // P-2026-12-14-1805 (R-OPS-52): was "wirings into positions keep theirs" (R-OPS-51), While `[final]` into self and
    // every arc of the Program frame `[final]`.
    it('no wiring carries a label, into the unnamed final, a position or done; a catch keeps its exit (P-2026-12-14-1805)', () => {
        const attrs = (cls: string): string[] => edgesOf(byCls.get(cls)!).filter(e => e.endsWith(' attr'));
        expect(attrs('If')).toEqual(['sub:then → exit:final [] attr', 'sub:else → exit:final [] attr']);
        expect(attrs('While')).toEqual(['sub:body → self [] attr', 'sub:body → exit:final [break] attr', 'sub:body → self [continue] attr']);
        expect(attrs('Program').every(e => e.includes('[]'))).toBe(true);
        expect(attrs('Program').length).toBeGreaterThan(0);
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

// ── addresses for the card editor (P-2026-12-12-2014, slice S8b-1) ───────────

const DIR4 = join(__dirname, '..', '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures', 'tiny4');
const FRAG4 = readFileSync(join(DIR4, 'tiny4.frag.opsem'), 'utf8');
const mm4 = inverseEbnf(readFileSync(join(DIR4, 'tiny4.ebnf'), 'utf8')).metamodel;
const FIXTURES = [
    { name: 'tiny2', text: FRAG, mm },
    { name: 'tiny3', text: FRAG3, mm: mm3 },
    { name: 'tiny4', text: FRAG4, mm: mm4 },
] as const;

const specOf = (text: string): OpsemSpec => {
    const r = parseOpsem(text);
    expect(r.errors).toEqual([]);
    return r.spec;
};
const builtOf = (text: string, m: typeof mm) => {
    const b = opsemFragmentsOf(text, m);
    if ('error' in b) throw new Error(b.error);
    return b.frags;
};
const okReps = (r: OpsemPatchResult) => {
    if (!r.ok) throw new Error(`refused: ${r.reason}`);
    return r.replacements;
};
const apply = (text: string, r: OpsemPatchResult): string => {
    const a = opsemPatchApply(text, okReps(r));
    if (!a.ok) throw new Error(a.reason);
    return a.text;
};
/** The items of a fragment as text, for comparing item lists across a patch. */
const itemTexts = (text: string, cls: string): string[] => {
    const d = specOf(text).decls.find(x => x.k === 'fragment' && x.cls === cls);
    return d?.k === 'fragment' ? d.items.map(i => text.slice(i.span.start, i.span.end)) : [];
};

describe('opsemFragAddress: every arc and pill of a written card resolves to its item', () => {
    for (const fx of FIXTURES) {
        it(`${fx.name}.frag.opsem: the address carries the item whose span the arc carries, a branch its branch; delete removes that item`, () => {
            const spec = specOf(fx.text);
            let count = 0;
            for (const f of builtOf(fx.text, fx.mm).fragments) {
                const decl = spec.decls.find(d => d.k === 'fragment' && d.cls === f.cls);
                if (decl?.k !== 'fragment') throw new Error(f.cls);
                const l = fragmentLayout(f);
                const keys = [...l.input.edges.map(e => e.key), ...[...l.tests.keys()]];
                for (const key of keys) {
                    const at = opsemFragAddress(spec, f, key);
                    // P-2026-12-14-1805: the line to or from a pill of effects is no item; its arc `rule:<i>` is.
                    if (key === 'entry' || key.startsWith('link:effect:')) { expect(at).toBeNull(); continue; }
                    expect(at, `${f.cls} ${key}`).not.toBeNull();
                    const item = decl.items[at!.item];
                    const rule = /^rule:(\d+)$/.exec(key);
                    const attr = /^attr:(\d+)$/.exec(key);
                    const span = rule ? f.edges[Number(rule[1])].span : attr ? f.links[Number(attr[1])].span : l.tests.get(key.replace(/^probe:/, ''))!.span;
                    expect(item.span).toEqual(span);
                    const test = rule ? f.edges[Number(rule[1])].test : undefined;
                    expect(at!.branch).toBe(test?.branch);
                    if (at!.branch !== undefined) expect(opsemPatchDelete(fx.text, spec, at!).ok).toBe(false);
                    const out = apply(fx.text, opsemPatchDelete(fx.text, spec, { fragment: at!.fragment, item: at!.item }));
                    const before = itemTexts(fx.text, f.cls);
                    expect(itemTexts(out, f.cls)).toEqual(before.filter((_, i) => i !== at!.item));
                    count++;
                }
            }
            expect(count).toBeGreaterThan(10);
        });
    }

    it('While of tiny2: the pill and its line are the test, the true arc its true branch, the false arc its false branch, the wiring item 1', () => {
        const spec = specOf(FRAG);
        const w = fragsOf(FRAG).find(f => f.cls === 'While')!;
        expect(['test:0', 'probe:test:0', 'rule:0', 'rule:1', 'attr:0', 'entry'].map(k => opsemFragAddress(spec, w, k))).toEqual([
            { fragment: 'While', item: 0 },
            { fragment: 'While', item: 0 },
            { fragment: 'While', item: 0, branch: true },
            { fragment: 'While', item: 0, branch: false },
            { fragment: 'While', item: 1 },
            null,
        ]);
    });

    it('nothing on a derived card or a card not read', () => {
        const derived = fragsOf(SEMANTICS).find(f => f.cls === 'While')!;
        expect(opsemFragAddress(specOf(SEMANTICS), derived, 'rule:0')).toBeNull();
        const text = FRAG.replace('false -> final', 'false -> { initial(w.body) }');
        const unread = fragsOf(text).find(f => f.cls === 'While')!;
        expect(opsemFragAddress(specOf(text), unread, 'test:0')).toBeNull();
    });
});

describe('opsemFragTargetOf: the target text of a node', () => {
    const byCls2 = new Map(fragsOf(FRAG).map(f => [f.cls, f]));
    const byCls3 = new Map(builtOf(FRAG3, mm3).fragments.map(f => [f.cls, f]));

    it('the position, a slot, a block and its first place, the final, done, a named exit', () => {
        const w = byCls2.get('While')!, k = byCls2.get('Block')!, p = byCls2.get('Program')!;
        expect(['self', 'sub:body', 'exit:final', 'I'].map(n => opsemFragTargetOf(w, n))).toEqual(['w', 'w.body', 'final', null]);
        expect(['block:stmts', 'place:stmts:first', 'place:stmts:element', 'place:stmts:following', 'place:stmts:last'].map(n => opsemFragTargetOf(k, n)))
            .toEqual(['k.stmts', 'k.stmts', null, null, null]);
        expect(['block:body', 'place:body:first', 'done'].map(n => opsemFragTargetOf(p, n))).toEqual(['p.body', 'p.body', 'done']);
        expect(opsemFragTargetOf(byCls3.get('Break')!, 'exit:break')).toBe('break');
        expect(opsemFragTargetOf(w, 'test:0')).toBeNull();
    });

    it('nothing on a derived card', () => {
        expect(opsemFragTargetOf(fragsOf(SEMANTICS).find(f => f.cls === 'While')!, 'self')).toBeNull();
    });
});

describe('opsemFragCandidates: the targets of a pick', () => {
    const show = (c: ReturnType<typeof opsemFragCandidates>) => ({ targets: c.targets.map(t => `${t.target}[${t.nodes.join(',')}]`), other: c.other });

    it('While of tiny3: the binder, its slot, final, done (not drawn); no other slot', () => {
        const frags = builtOf(FRAG3, mm3);
        expect(show(opsemFragCandidates(frags, frags.fragments.find(f => f.cls === 'While')!, mm3))).toEqual({
            targets: ['w[self]', 'w.body[sub:body]', 'final[exit:final]', 'done[]'], other: [],
        });
    });

    it('For of tiny4: the binder, its three slots, final, done', () => {
        const frags = builtOf(FRAG4, mm4);
        expect(show(opsemFragCandidates(frags, frags.fragments.find(f => f.cls === 'For')!, mm4))).toEqual({
            targets: ['f[self]', 'f.init[sub:init]', 'f.body[sub:body]', 'f.step[sub:step]', 'final[exit:final]', 'done[]'], other: [],
        });
    });

    it('a For that leaves f.step unmentioned: f.step is listed apart; the lint calls it unwired, so the card is not read', () => {
        const text = FRAG4.replace('  final(f.body) -> f.step\n  final(f.step) -> f\n', '  final(f.body) -> f\n').replace('continue(f.body) -> f.step', 'continue(f.body) -> f');
        const lint = lintOpsem(text, mm4);
        expect(lint.diagnostics.filter(d => d.severity === 'error').map(d => d.code)).toEqual(['fragment-unwired']);
        const frags = opsemFragments(lint.spec, mm4, text)!;
        const f = frags.fragments.find(x => x.cls === 'For')!;
        expect(f.unsupported).toEqual(["the slot f.step of For has no wiring: write 'final(f.step) -> ...'"]);
        const c = opsemFragCandidates(frags, f, mm4);
        expect(c.other).toContain('f.step');
        expect(show(c)).toEqual({ targets: ['f[self]', 'final[]', 'done[]'], other: ['f.init', 'f.step', 'f.body'] });
        expect(opsemFragSelectable(f)).toEqual({ edges: [], nodes: [] });
    });

    it('a frame: its slot and done, no binder, no final; Break: its exit last', () => {
        const frags = builtOf(FRAG3, mm3);
        expect(show(opsemFragCandidates(frags, frags.fragments.find(f => f.cls === 'Program')!, mm3)).targets).toEqual(['p.body[block:body,place:body:first]', 'done[done]']);
        expect(show(opsemFragCandidates(frags, frags.fragments.find(f => f.cls === 'Break')!, mm3)).targets).toEqual(['b[self]', 'final[]', 'done[]', 'break[exit:break]']);
    });

    it('nothing on a derived card', () => {
        const b = opsemFragmentsOf(SEMANTICS, mm);
        if ('error' in b) throw new Error(b.error);
        expect(opsemFragCandidates(b.frags, b.frags.fragments.find(f => f.cls === 'While')!, mm)).toEqual({ targets: [], other: [] });
    });
});

describe('opsemFragSelectable: what a click may select', () => {
    // P-2026-12-18-1555 rewrote this test on the new drawing: no pill and no line to it (the white node shows the test),
    // a list is one node (no `first` place), the arcs a list node says are not drawn.
    it('on a written card: the item arcs, the position, the slots, the list node', () => {
        const byCls2 = new Map(fragsOf(FRAG).map(f => [f.cls, f]));
        expect(opsemFragSelectable(byCls2.get('While')!)).toEqual({ edges: ['rule:0', 'rule:1', 'attr:0'], nodes: ['self', 'sub:body'] });
        // The empty twin of the arc into the list (rule:1) and the element's copy of the last's wiring (attr:0) are said
        // by rule:0 and attr:1, of the same items (`merged`).
        expect(opsemFragSelectable(byCls2.get('Block')!)).toEqual({ edges: ['rule:0', 'attr:1'], nodes: ['self', 'block:stmts'] });
        expect(opsemFragSelectable(byCls2.get('Program')!)).toEqual({ edges: ['rule:0', 'attr:1'], nodes: ['block:body'] });
    });

    it('nothing on a derived card or a card not read', () => {
        for (const f of fragsOf(SEMANTICS)) expect(opsemFragSelectable(f)).toEqual({ edges: [], nodes: [] });
        const unread = fragsOf(FRAG.replace('false -> final', 'false -> { initial(w.body) }')).find(f => f.cls === 'While')!;
        expect(opsemFragSelectable(unread)).toEqual({ edges: [], nodes: [] });
    });
});

describe('opsemFragSelectionAfter: the selection after a patch', () => {
    const after = (text: string, r: OpsemPatchResult, selected?: OpsemPatchAddress): OpsemPatchAddress | null =>
        opsemFragSelectionAfter(specOf(text), okReps(r), specOf(apply(text, r)), selected);
    const s2 = specOf(FRAG), s3 = specOf(FRAG3);

    it('after a retarget, a guard and an effects edit: the same item, the same branch', () => {
        const assign = { fragment: 'Assign', item: 0 };
        expect(after(FRAG, opsemPatchRetarget(FRAG, s2, assign, 'done'), assign)).toEqual(assign);
        const no = { fragment: 'While', item: 0, branch: false };
        expect(after(FRAG, opsemPatchRetarget(FRAG, s2, no, 'done'), no)).toEqual(no);
        expect(after(FRAG, opsemPatchSetGuard(FRAG, s2, assign, 'eval(a.value) < 3'), assign)).toEqual(assign);
        const yes = { fragment: 'While', item: 0, branch: true };
        expect(after(FRAG, opsemPatchSetEffects(FRAG, s2, yes, 'w.[n] := 1'), yes)).toEqual(yes);
        const block = { fragment: 'Block', item: 0 };
        expect(after(FRAG, opsemPatchSetEffects(FRAG, s2, block, 'k.[n] := 1'), block)).toEqual(block);
        expect(after(FRAG, opsemPatchToTest(FRAG, s2, block, 'true', 'k.stmts', 'final'), block)).toEqual(block);
    });

    it('after an insertion: the new item', () => {
        expect(after(FRAG, opsemPatchAddStep(FRAG, s2, 'Block', 'done'))).toEqual({ fragment: 'Block', item: 2 });
        expect(after(FRAG, opsemPatchAddWiring(FRAG, s2, 'While', 'w.cond', 'final'))).toEqual({ fragment: 'While', item: 2 });
        expect(after(FRAG3, opsemPatchAddCatch(FRAG3, s3, 'If', 'break', 'i.then', 'final'))).toEqual({ fragment: 'If', item: 3 });
        const one = 'control Stmt\nfragment A a { a -> final }\n';
        expect(after(one, opsemPatchAddStep(one, specOf(one), 'A', 'done'))).toEqual({ fragment: 'A', item: 1 });
    });

    it('after a deletion: nothing', () => {
        const block = { fragment: 'Block', item: 0 };
        expect(after(FRAG, opsemPatchDelete(FRAG, s2, block), block)).toBeNull();
        const brk = { fragment: 'While', item: 2 };
        expect(after(FRAG3, opsemPatchDelete(FRAG3, s3, brk), brk)).toBeNull();
    });

    it('an edit in another fragment keeps the selection, before or after it in the text', () => {
        const sel = { fragment: 'If', item: 0, branch: false };
        expect(after(FRAG, opsemPatchRetarget(FRAG, s2, { fragment: 'Assign', item: 0 }, 'done'), sel)).toEqual(sel);
        expect(after(FRAG, opsemPatchAddStep(FRAG, s2, 'Block', 'done'), sel)).toEqual(sel);
        expect(after(FRAG, opsemPatchDelete(FRAG, s2, { fragment: 'Block', item: 0 }), sel)).toEqual(sel);
        const prog = { fragment: 'Program', item: 1 };
        expect(after(FRAG, opsemPatchDelete(FRAG, s2, { fragment: 'If', item: 1 }), prog)).toEqual(prog);
    });
});

describe('the per-card error gate (S8b-1): an error inside a fragment makes only its card read-only', () => {
    const BDY = apply(FRAG, opsemPatchRetarget(FRAG, specOf(FRAG), { fragment: 'While', item: 1 }, 'w.bdy'));
    const SYNTAX = FRAG.replace('fragment If i {', 'fragment If i {{');
    const OUTSIDE = FRAG.replace('eval IntLit = value', 'eval IntLit = nope');
    const STATE = FRAG.replace('a.target.[value] := eval(a.value)', 'a.target.[nope] := eval(a.value)');
    const codes = (ds: readonly { code: string }[] | undefined) => (ds ?? []).map(d => d.code);

    it('the retarget of final(w.body) to w.bdy: the errors go to While, the other cards are read', () => {
        expect(BDY).toContain('  final(w.body) -> w.bdy\n');
        const lint = lintOpsem(BDY, mm);
        const gate = opsemFragErrorGate(BDY, lint.spec, lint.diagnostics);
        expect(gate.view).toEqual([]);
        expect([...gate.cards.keys()]).toEqual(['While']);
        expect(codes(gate.cards.get('While'))).toEqual(['unknown-feature']);
        const g = opsemFragmentsGated(BDY, mm);
        if ('error' in g) throw new Error(g.error);
        expect(g.frags.fragments.map(f => [f.cls, f.unsupported === undefined])).toEqual([
            ['Program', true], ['While', false], ['If', true], ['Assign', true], ['Block', true],
        ]);
        expect(codes(g.cards.get('While'))).toEqual(['unknown-feature']);
    });

    it('an error of the core check on a generated rule has no span: placed by its line, it goes to its card', () => {
        const lint = lintOpsem(STATE, mm);
        expect(lint.diagnostics.filter(d => d.severity === 'error').map(d => [d.code, d.span ?? null])).toEqual([['unknown-state', null]]);
        const gate = opsemFragErrorGate(STATE, lint.spec, lint.diagnostics);
        expect(gate.view).toEqual([]);
        expect(codes(gate.cards.get('Assign'))).toEqual(['unknown-state']);
        const g = opsemFragmentsGated(STATE, mm);
        if ('error' in g) throw new Error(g.error);
        expect(g.frags.fragments.find(f => f.cls === 'Assign')!.unsupported).toBeUndefined();
    });

    it('a syntax error blanks the view; an error outside every fragment blanks the view', () => {
        const syn = lintOpsem(SYNTAX, mm);
        expect(codes(opsemFragErrorGate(SYNTAX, syn.spec, syn.diagnostics).view)).toContain('syntax');
        expect(opsemFragErrorGate(SYNTAX, syn.spec, syn.diagnostics).cards.size).toBe(0);
        expect(opsemFragmentsGated(SYNTAX, mm)).toEqual({ error: expect.stringMatching(/syntax error/) });
        const out = lintOpsem(OUTSIDE, mm);
        const gate = opsemFragErrorGate(OUTSIDE, out.spec, out.diagnostics);
        expect(codes(gate.view)).toEqual(['unknown-name']);
        expect(gate.cards.size).toBe(0);
        expect(opsemFragmentsGated(OUTSIDE, mm)).toEqual({ error: 'The semantics does not check against the metamodel (1 error): see Problems.' });
    });

    it('the old function, no longer called by the view, keeps its answers on the three texts', () => {
        expect(opsemFragmentsOf(BDY, mm)).toEqual({ error: 'The semantics does not check against the metamodel (1 error): see Problems.' });
        expect(opsemFragmentsOf(SYNTAX, mm)).toEqual(opsemFragmentsGated(SYNTAX, mm));
        expect('error' in opsemFragmentsOf(SYNTAX, mm)).toBe(true);
        expect(opsemFragmentsOf(OUTSIDE, mm)).toEqual({ error: 'The semantics does not check against the metamodel (1 error): see Problems.' });
    });

    it('on a clean text the gated function gives the fragments of today and no card error', () => {
        const g = opsemFragmentsGated(FRAG, mm);
        if ('error' in g) throw new Error(g.error);
        expect(g.frags).toEqual((opsemFragmentsOf(FRAG, mm) as { frags: unknown }).frags);
        expect(g.cards.size).toBe(0);
    });
});

// ── P-2026-12-12-2052 (slice S8b-2): the gate switched on, the edit bar ─────

const ctxOf = (text: string, m: typeof mm = mm, locked: string | null = null): OpsemEditCtx => {
    const g = opsemFragmentsForView(text, m);
    if ('error' in g) throw new Error(g.error);
    return { text, spec: g.spec ?? null, fragments: g.frags.fragments, cards: g.cards, locked, frags: g.frags, mm: m };
};
const run = (ctx: OpsemEditCtx, evs: readonly OpsemEditEvent[], from: OpsemEditState = OPSEM_EDIT_IDLE) =>
    evs.reduce((acc, ev) => opsemEditReduce(acc.state, ev, ctx), { state: from } as ReturnType<typeof opsemEditReduce>);
const click = (card: string | null, key: string | null): OpsemEditEvent => ({ t: 'click', card, key });

describe('the gate switched on (S8b-2): the function the view calls', () => {
    const BDY = apply(FRAG, opsemPatchRetarget(FRAG, specOf(FRAG), { fragment: 'While', item: 1 }, 'w.bdy'));
    const STATE = FRAG.replace('a.target.[value] := eval(a.value)', 'a.target.[nope] := eval(a.value)');
    const modes = (text: string) => {
        const g = opsemFragmentsForView(text, mm);
        if ('error' in g) throw new Error(g.error);
        return g.frags.fragments.map(f => [f.cls, opsemFragCardMode(f, g.cards.get(f.cls)).kind, f.unsupported === undefined]);
    };

    it('w.bdy: While in error and not drawn, the other cards drawn and editable (mutant: an error in a fragment blanks the view)', () => {
        expect(modes(BDY)).toEqual([
            ['Program', 'editable', true], ['While', 'error', false], ['If', 'editable', true], ['Assign', 'editable', true], ['Block', 'editable', true],
        ]);
    });

    it('an error of the core check: Assign drawn but read-only, the others editable', () => {
        expect(modes(STATE)).toEqual([
            ['Program', 'editable', true], ['While', 'editable', true], ['If', 'editable', true], ['Assign', 'error', true], ['Block', 'editable', true],
        ]);
    });

    it('a syntax error, an error outside every fragment: the whole view blank', () => {
        expect(opsemFragmentsForView(FRAG.replace('fragment If i {', 'fragment If i {{'), mm)).toEqual({ error: expect.stringMatching(/syntax error/) });
        expect(opsemFragmentsForView(FRAG.replace('eval IntLit = value', 'eval IntLit = nope'), mm))
            .toEqual({ error: 'The semantics does not check against the metamodel (1 error): see Problems.' });
    });

    const UNWIRED = FRAG.replace('  final(w.body) -> w\n', '');

    it('a fragment whose only errors are fragment-unwired: drawn with the items it has, editable, with its error line', () => {
        expect(lintOpsem(UNWIRED, mm).diagnostics.filter(d => d.severity === 'error').map(d => d.code)).toEqual(['fragment-unwired']);
        const ctx = ctxOf(UNWIRED);
        const w = ctx.fragments.find(f => f.cls === 'While')!;
        expect(w.unsupported).toBeUndefined();
        const mode = opsemFragCardMode(w, ctx.cards.get('While'));
        // P-2026-12-16-1318: changed by design, the card lists the line to write beside its error.
        expect(mode).toEqual({ kind: 'editable', error: expect.stringMatching(/w\.body of While has no wiring/), todo: [{ text: 'final(w.body) -> ...', message: expect.stringMatching(/w\.body of While has no wiring/) }] });
        expect(edgesOf(fragmentLayout(w))).toEqual([
            'I → self [] start', 'self → test:0 [] test', 'test:0 → sub:body [③ true] rule', 'test:0 → exit:final [④ false] rule',
        ]);
        expect(run(ctx, [click('While', 'rule:0')]).state.selected).toEqual({ card: 'While', key: 'rule:0', at: { fragment: 'While', item: 0, branch: true } });
    });

    it('the same fragment with one more error of another code: read-only', () => {
        const text = UNWIRED.replace('false -> final', 'false -> final / w.[nope] := 1');
        expect(lintOpsem(text, mm).diagnostics.filter(d => d.severity === 'error').map(d => d.code).sort()).toEqual(['fragment-unwired', 'unknown-state']);
        const ctx = ctxOf(text);
        const w = ctx.fragments.find(f => f.cls === 'While')!;
        expect(opsemFragCardMode(w, ctx.cards.get('While')).kind).toBe('error');
        const s = run(ctx, [click('While', 'rule:0')]).state;
        expect(s.selected).toBeNull();
        expect(s.notice).toEqual({ kind: 'readonly', text: expect.stringMatching(/^Read-only while in error: /) });
    });
});

describe('opsemEditReduce: the edit bar (S8b-2)', () => {
    const ctx = ctxOf(FRAG);
    const yes = { card: 'While', key: 'rule:0', at: { fragment: 'While', item: 0, branch: true } };

    // P-2026-12-18-1555: the pill `test:0` is gone; the white node that shows the test selects it with the position.
    it('a click selects an arc, the white node with its test, a node; a second click, Escape, the empty area of a card or of the view clear', () => {
        expect(run(ctx, [click('While', 'rule:0')]).state).toEqual({ selected: yes, notice: null });
        expect(run(ctx, [click('While', 'test:0')]).state.selected).toBeNull();
        expect(run(ctx, [click('While', 'self')]).state.selected).toEqual({ card: 'While', key: 'self', at: { fragment: 'While', item: 0 } });
        expect(run(ctx, [click('While', 'sub:body')]).state.selected).toEqual({ card: 'While', key: 'sub:body', at: null });
        expect(run(ctx, [click('While', 'rule:0'), click('While', 'rule:0')]).state).toEqual(OPSEM_EDIT_IDLE);
        expect(run(ctx, [click('While', 'rule:0'), { t: 'escape' }]).state).toEqual(OPSEM_EDIT_IDLE);
        expect(run(ctx, [click('While', 'rule:0'), click('While', null)]).state).toEqual(OPSEM_EDIT_IDLE);
        expect(run(ctx, [click('While', 'rule:0'), click(null, null)]).state).toEqual(OPSEM_EDIT_IDLE);
        expect(run(ctx, [click('While', 'rule:0'), click('While', 'exit:final')]).state).toEqual(OPSEM_EDIT_IDLE);
    });

    it('Delete with a selection asks for the delete of its address; without one it does nothing', () => {
        expect(run(ctx, [click('Assign', 'rule:0'), { t: 'delete', inBox: false }]).request).toEqual({ op: 'delete', at: { fragment: 'Assign', item: 0 } });
        // P-2026-12-18-1555: the white node of While is its test (was the pill `test:0`); a white node that shows only
        // the binder (Block) is the position, which Delete does not take.
        expect(run(ctx, [click('While', 'self'), { t: 'delete', inBox: false }]).request).toEqual({ op: 'delete', at: { fragment: 'While', item: 0 } });
        expect(run(ctx, [{ t: 'delete', inBox: false }]).request).toBeUndefined();
        expect(run(ctx, [click('Block', 'self'), { t: 'delete', inBox: false }]).request).toBeUndefined();
    });

    it('Delete in a text box does nothing (mutant: Delete acts while the focus is in a box)', () => {
        const s = run(ctx, [click('Assign', 'rule:0')]).state;
        const step = opsemEditReduce(s, { t: 'delete', inBox: true }, ctx);
        expect(step.request).toBeUndefined();
        expect(step.state).toBe(s);
    });

    it('a refusal is shown and cleared by the next action', () => {
        const refused = run(ctx, [click('While', 'rule:0'), { t: 'delete', inBox: false }, { t: 'refused', reason: 'a branch cannot be deleted' }]).state;
        expect(refused).toEqual({ selected: yes, notice: { kind: 'refusal', text: 'a branch cannot be deleted' } });
        expect(opsemEditBarView(refused, ctx)).toEqual({ tone: 'refusal', quote: expect.stringMatching(/^true branch of w -> test/), message: 'a branch cannot be deleted', actions: ['delete'], ops: expect.any(Array) });
        expect(run(ctx, [click('While', 'rule:1')], refused).state.notice).toBeNull();
        expect(run(ctx, [{ t: 'escape' }], refused).state).toEqual(OPSEM_EDIT_IDLE);
        expect(run(ctx, [{ t: 'delete', inBox: false }], refused).state.notice).toBeNull();
    });

    it('after a patch the selection is the one opsemFragSelectionAfter gives', () => {
        const s2 = specOf(FRAG);
        const assign = run(ctx, [click('Assign', 'rule:0')]).state;
        const r = okReps(opsemPatchRetarget(FRAG, s2, { fragment: 'Assign', item: 0 }, 'done'));
        const after = ctxOf(apply(FRAG, opsemPatchRetarget(FRAG, s2, { fragment: 'Assign', item: 0 }, 'done')));
        const expected = opsemFragSelectionAfter(s2, r, after.spec!, assign.selected!.at!);
        expect(expected).toEqual({ fragment: 'Assign', item: 0 });
        const step = opsemEditReduce(assign, { t: 'parsed', patch: { before: s2, replacements: r } }, after);
        expect(step.state.selected).toEqual({ card: 'Assign', key: 'rule:0', at: expected });
        const del = okReps(opsemPatchDelete(FRAG, s2, { fragment: 'While', item: 0 }));
        const gone = ctxOf(apply(FRAG, opsemPatchDelete(FRAG, s2, { fragment: 'While', item: 0 })));
        // P-2026-12-18-1555: the white node of While stands for its test (was the pill `test:0`).
        const pill = run(ctx, [click('While', 'self')]).state;
        expect(pill.selected?.at).toEqual({ fragment: 'While', item: 0 });
        expect(opsemEditReduce(pill, { t: 'parsed', patch: { before: s2, replacements: del } }, gone).state).toEqual(OPSEM_EDIT_IDLE);
        const add = okReps(opsemPatchAddStep(FRAG, s2, 'Block', 'done'));
        const added = ctxOf(apply(FRAG, opsemPatchAddStep(FRAG, s2, 'Block', 'done')));
        const at = opsemFragSelectionAfter(s2, add, added.spec!);
        expect(opsemEditReduce(OPSEM_EDIT_IDLE, { t: 'parsed', patch: { before: s2, replacements: add } }, added).state.selected)
            .toEqual({ card: 'Block', key: opsemFragKeyOf(added.spec!, added.fragments.find(f => f.cls === 'Block')!, at!), at });
    });

    it('a read-only card selects nothing and the bar says why', () => {
        const derived = ctxOf(SEMANTICS);
        const s = run(derived, [click('While', 'rule:0')]).state;
        expect(s).toEqual({ selected: null, notice: { kind: 'readonly', text: 'Written as rules: edit them in Text' } });
        expect(opsemEditBarView(s, derived)).toEqual({ tone: 'readonly', quote: null, message: 'Written as rules: edit them in Text', actions: [] });
        const unread = ctxOf(FRAG.replace('false -> final', 'false -> { initial(w.body) }'));
        expect(run(unread, [click('While', 'test:0')]).state.notice?.text).toMatch(/^Not drawn yet: /);
    });

    it('a live run: a click selects nothing, Delete asks nothing, the bar is read-only with its reason', () => {
        const live = { ...ctx, locked: 'A run is live: edits wait for it to stop' };
        expect(run(live, [click('While', 'rule:0')]).state).toEqual(OPSEM_EDIT_IDLE);
        expect(opsemEditReduce({ selected: yes, notice: null }, { t: 'delete', inBox: false }, live).request).toBeUndefined();
        expect(opsemEditBarView({ selected: yes, notice: null }, live)).toEqual({ tone: 'readonly', quote: null, message: 'A run is live: edits wait for it to stop', actions: [] });
    });

    it('the bar: idle text; the quote of an arc with Delete; a node quoted by its target, no action', () => {
        expect(opsemEditBarView(OPSEM_EDIT_IDLE, ctx)).toEqual({ tone: 'idle', quote: null, message: OPSEM_EDIT_IDLE_TEXT, actions: [], ops: expect.any(Array) });
        expect(opsemEditBarView(run(ctx, [click('While', 'attr:0')]).state, ctx)).toEqual({ tone: 'selected', quote: 'final(w.body) -> w', message: null, actions: ['delete'], ops: expect.any(Array) });
        expect(opsemEditBarView(run(ctx, [click('While', 'sub:body')]).state, ctx)).toEqual({ tone: 'selected', quote: 'w.body', message: null, actions: [], ops: expect.any(Array) });
    });

    it('a new parse keeps a selection still selectable, and clears one that is gone', () => {
        const s = run(ctx, [click('Block', 'attr:1')]).state;
        expect(opsemEditReduce(s, { t: 'parsed' }, ctx).state).toEqual(s);
        const fewer = ctxOf(FRAG.replace('  final(k.stmts) -> final\n', ''));
        expect(opsemEditReduce(s, { t: 'parsed' }, fewer).state.selected).toBeNull();
    });
});

// ── P-2026-12-12-2148 (slice S8b-3): picks and menus on the card ───────────

const key = (k: string, inBox = false): OpsemEditEvent => ({ t: 'key', key: k, inBox });
const act = (op: Extract<OpsemEditEvent, { t: 'action' }>['op']): OpsemEditEvent => ({ t: 'action', op });
const ESC: OpsemEditEvent = { t: 'escape' };
/** The text after the operation of a step: through `opsemEditPatchStep`, the real `opsemPatch` call. */
const applyPatch = (text: string, p: OpsemEditPatch | undefined): string => {
    if (!p) throw new Error('no patch');
    return apply(text, opsemEditPatchStep(p)(text, specOf(text)));
};
/** The key of the layout of the card `cls` that stands for the item `item` (and branch). */
const keyOf = (ctx: OpsemEditCtx, at: OpsemPatchAddress): string => opsemFragKeyOf(ctx.spec!, ctx.fragments.find(f => f.cls === at.fragment)!, at)!;
const NO_BREAK = FRAG3.replace(/\nfragment Break b raises break \{\n[^}]*\}\n/, '\n');
const NO_INITIAL = FRAG3.replace('  initial -> p.body\n', '');
const NO_ELSE = FRAG3.replace('  final(i.else) -> final\n', '');

describe('opsemEditReduce: picks (S8b-3)', () => {
    const ctx = ctxOf(FRAG3, mm3);

    it('Add step on the position: A opens the pick, a candidate node confirms with opsemPatchAddStep; the text holds w -> final', () => {
        const picking = run(ctx, [click('While', 'self'), key('a')]).state;
        // P-2026-12-18-1555: the white node of While shows its test, so its selection carries the test's address.
        expect(picking).toEqual({ selected: { card: 'While', key: 'self', at: { fragment: 'While', item: 0 } }, notice: null, pick: { op: 'add-step', card: 'While' } });
        const step = run(ctx, [click('While', 'exit:final')], picking);
        expect(step.patch).toEqual({ op: 'add-step', cls: 'While', target: 'final' });
        expect(step.state).toEqual({ selected: picking.selected, notice: null });
        const out = applyPatch(FRAG3, step.patch);
        expect(itemTexts(out, 'While')).toEqual([...itemTexts(FRAG3, 'While'), 'w -> final']);
        expect(opsemEditPatchInserts(step.patch!)).toBe(true);
    });

    it('Wire final on a slot: W, then the candidate button; the text holds final(i.else) -> final again', () => {
        const c = ctxOf(NO_ELSE, mm3);
        const step = run(c, [click('If', 'sub:else'), key('w'), { t: 'target', target: 'final' }]);
        expect(step.patch).toEqual({ op: 'wire', cls: 'If', slot: 'i.else', target: 'final' });
        expect(itemTexts(applyPatch(NO_ELSE, step.patch), 'If')).toEqual(itemTexts(FRAG3, 'If'));
    });

    it('Retarget an arc: T, a candidate node; final(i.then) -> i; the arc stays selected after the patch', () => {
        const at = { fragment: 'If', item: 1 };
        const k = keyOf(ctx, at);
        expect(k).toMatch(/^attr:/);
        const step = run(ctx, [click('If', k), key('t'), click('If', 'self')]);
        expect(step.patch).toEqual({ op: 'retarget', at, target: 'i' });
        expect(opsemEditPatchInserts(step.patch!)).toBe(false);
        const out = applyPatch(FRAG3, step.patch);
        expect(itemTexts(out, 'If')[1]).toBe('final(i.then) -> i');
        const r = okReps(opsemEditPatchStep(step.patch!)(FRAG3, specOf(FRAG3)));
        const after = ctxOf(out, mm3);
        expect(opsemEditReduce(step.state, { t: 'parsed', patch: { before: specOf(FRAG3), replacements: r } }, after).state.selected)
            .toEqual({ card: 'If', key: keyOf(after, at), at });
    });

    it('Start at on the initial dot of a frame with no initial item: initial -> p.body; refused where the item exists', () => {
        const c = ctxOf(NO_INITIAL, mm3);
        const program = c.fragments.find(f => f.cls === 'Program')!;
        expect(opsemFragSelectable(program, c.spec!).nodes).toContain('I');
        expect(opsemFragSelectable(program).nodes).not.toContain('I');
        const step = run(c, [click('Program', 'I'), act('start'), click('Program', 'block:body')]);
        expect(step.patch).toEqual({ op: 'start', cls: 'Program', target: 'p.body' });
        expect(itemTexts(applyPatch(NO_INITIAL, step.patch), 'Program')).toEqual(['final(p.body) -> done', 'initial -> p.body']);
        expect(run(ctx, [click('Program', 'I')]).state.selected).toBeNull();
    });

    it('Escape cancels the pick and keeps the selection; a second Escape clears it (mutant: Escape during a pick clears the selection)', () => {
        const sel = run(ctx, [click('While', 'self')]).state.selected;
        const once = run(ctx, [click('While', 'self'), key('a'), ESC]);
        expect(once.state).toEqual({ selected: sel, notice: null });
        expect(once.patch).toBeUndefined();
        expect(run(ctx, [ESC], once.state).state).toEqual(OPSEM_EDIT_IDLE);
    });

    it('a click on a node that is not a candidate cancels the pick, keeps the selection, patches nothing (mutant: confirmed anyway)', () => {
        const picking = run(ctx, [click('While', 'rule:0'), key('t')]).state;
        expect(picking.pick).toEqual({ op: 'retarget', card: 'While' });
        for (const ev of [click('While', 'I'), click('While', 'test:0'), click('While', 'rule:1'), click('If', 'self'), click('While', null), click(null, null)]) {
            const step = opsemEditReduce(picking, ev, ctx);
            expect(step.patch, JSON.stringify(ev)).toBeUndefined();
            expect(step.state).toEqual({ selected: picking.selected, notice: null });
        }
        expect(opsemEditReduce(picking, { t: 'target', target: 'i' }, ctx).patch).toBeUndefined();
        expect(opsemEditReduce(picking, { t: 'target', target: 'w.body' }, ctx).patch).toEqual({ op: 'retarget', at: { fragment: 'While', item: 0, branch: true }, target: 'w.body' });
    });

    it('an accelerator does what its button does, and is ignored in a box, in a menu, during a pick', () => {
        const sel = run(ctx, [click('While', 'rule:0')]).state;
        expect(run(ctx, [key('t')], sel).state).toEqual(run(ctx, [act('retarget')], sel).state);
        expect(run(ctx, [key('T')], sel).state.pick).toEqual({ op: 'retarget', card: 'While' });
        expect(run(ctx, [key('t', true)], sel).state).toBe(sel);
        const menu = run(ctx, [click('If', 'sub:then'), key('c')]).state;
        expect(menu.menu?.op).toBe('catch');
        expect(run(ctx, [key('w')], menu).state).toBe(menu);
        const picking = run(ctx, [key('t')], sel).state;
        expect(run(ctx, [key('a')], picking).state).toBe(picking);
        expect(run(ctx, [key('x')], sel).state).toBe(sel);
        expect(run(ctx, [key('a')], sel).state).toBe(sel);
    });

    it('a live run or a read-only card refuses every action', () => {
        const live = { ...ctx, locked: 'A run is live' };
        const sel = run(ctx, [click('While', 'rule:0')]).state;
        const picking = run(ctx, [key('t')], sel).state;
        for (const ev of [act('retarget'), key('t'), act('add-fragment')]) expect(opsemEditReduce(sel, ev, live)).toEqual({ state: sel });
        expect(opsemEditReduce(picking, { t: 'target', target: 'final' }, live).patch).toBeUndefined();
        expect(opsemEditReduce(picking, click('While', 'exit:final'), live).patch).toBeUndefined();
        expect(opsemEditBarView(sel, live).ops).toBeUndefined();
        // While in error (w.bdy): a selection kept from before takes no action and opens no menu.
        const bdy = FRAG3.replace('final(w.body)    -> w', 'final(w.bdy)    -> w');
        const err = ctxOf(bdy, mm3);
        expect(opsemFragCardMode(err.fragments.find(f => f.cls === 'While')!, err.cards.get('While')).kind).toBe('error');
        const slot = run(ctx, [click('While', 'sub:body')]).state;
        for (const ev of [act('wire'), act('catch'), key('w'), key('c')]) expect(opsemEditReduce(slot, ev, err)).toEqual({ state: slot });
        for (const ev of [act('retarget'), act('raise')]) expect(opsemEditReduce(sel, ev, err)).toEqual({ state: sel });
    });

    it('after an insertion the new item is selected, not the node the pick was made from', () => {
        const picking = run(ctx, [click('While', 'self'), key('a')]).state;
        const step = run(ctx, [click('While', 'exit:final')], picking);
        const r = okReps(opsemEditPatchStep(step.patch!)(FRAG3, specOf(FRAG3)));
        const after = ctxOf(applyPatch(FRAG3, step.patch), mm3);
        const sel = opsemEditReduce(step.state, { t: 'parsed', patch: { before: specOf(FRAG3), replacements: r, insert: true } }, after).state.selected;
        const at = { fragment: 'While', item: 4 };
        expect(sel).toEqual({ card: 'While', key: keyOf(after, at), at });
    });
});

describe('opsemEditReduce: menus (S8b-3)', () => {
    const ctx = ctxOf(FRAG3, mm3);

    it('Catch on a slot: the menu of the raised exits, arrows, Enter, then the pick; a catch of continue on i.then', () => {
        const menu = run(ctx, [click('If', 'sub:then'), key('c')]).state;
        expect(menu.menu).toEqual({ op: 'catch', items: ['break', 'continue'], index: 0 });
        const moved = run(ctx, [{ t: 'menu-move', by: 1 }], menu).state;
        expect(moved.menu?.index).toBe(1);
        expect(run(ctx, [{ t: 'menu-move', by: 1 }], moved).state.menu?.index).toBe(0);
        const picking = run(ctx, [{ t: 'menu-choose' }], moved).state;
        expect(picking).toEqual({ selected: menu.selected, notice: null, pick: { op: 'catch', card: 'If', exit: 'continue' } });
        const step = run(ctx, [click('If', 'self')], picking);
        expect(step.patch).toEqual({ op: 'catch', cls: 'If', exit: 'continue', slot: 'i.then', target: 'i' });
        expect(itemTexts(applyPatch(FRAG3, step.patch), 'If')).toEqual([...itemTexts(FRAG3, 'If'), 'continue(i.then) -> i']);
        expect(run(ctx, [ESC], menu).state).toEqual({ selected: menu.selected, notice: null });
        expect(run(ctx, [ESC], picking).state).toEqual({ selected: menu.selected, notice: null });
    });

    it('Raise on a step: the menu of the raised exits; Assign raises break', () => {
        const step = run(ctx, [click('Assign', 'rule:0'), key('r'), { t: 'menu-choose', index: 0 }]);
        expect(step.patch).toEqual({ op: 'raise', at: { fragment: 'Assign', item: 0 }, exit: 'break' });
        const out = applyPatch(FRAG3, step.patch);
        expect(out).toContain('fragment Assign a raises break {');
        expect(itemTexts(out, 'Assign')).toEqual(['a -> break / a.target.[value] := eval(a.value)']);
        expect(run(ctx, [click('While', 'rule:1'), key('r')]).state.menu?.items).toEqual(['break', 'continue']);
        // Not on an initial arc, a wiring, a catch: only Retarget there.
        expect(opsemEditBarView(run(ctx, [click('Program', keyOf(ctx, { fragment: 'Program', item: 0 }))]).state, ctx).ops?.map(o => o.op)).toEqual(['retarget']);
        expect(opsemEditBarView(run(ctx, [click('While', keyOf(ctx, { fragment: 'While', item: 2 }))]).state, ctx).ops?.map(o => o.op)).toEqual(['retarget']);
    });

    it('the catch and raise menus list exactly the exits some fragment raises, in the order of the text (mutant: an exit no fragment raises)', () => {
        expect(opsemFragRaisedExits(specOf(FRAG3))).toEqual(['break', 'continue']);
        const swapped = FRAG3.replace(/\nfragment Break b raises break \{\n[^}]*\}\n/, '\n') + '\nfragment Break b raises break {\n  b -> break\n}\n';
        expect(opsemFragRaisedExits(specOf(swapped))).toEqual(['continue', 'break']);
        const sw = ctxOf(swapped, mm3);
        expect(run(sw, [click('If', 'sub:then'), key('c')]).state.menu?.items).toEqual(['continue', 'break']);
        expect(run(sw, [click('Assign', 'rule:0'), key('r')]).state.menu?.items).toEqual(['continue', 'break']);
        // Caught but no longer raised: continue leaves the menus.
        const raisesNone = FRAG3.replace('fragment Continue c raises continue {', 'fragment Continue c {').replace('  c -> continue\n', '  c -> final\n');
        expect(opsemFragRaisedExits(specOf(raisesNone))).toEqual(['break']);
    });

    // P-2026-12-12-2255 changed this test: Raise is now enabled with no raised exit (it opens the box of a new name),
    // and a step offers Guard, Effects and To test.
    it('no raised exit: Catch disabled with its reason and its key does nothing; Raise opens the box of a new exit', () => {
        const c = ctxOf(FRAG);
        const slot = run(c, [click('While', 'sub:body')]).state;
        expect(opsemEditBarView(slot, c).ops).toEqual([
            { op: 'wire', label: 'Wire final', key: 'w', disabled: false, title: 'Wire the final of w.body to a target you pick (W)' },
            { op: 'catch', label: 'Catch', key: 'c', disabled: true, title: 'No fragment raises an exit: raise one from a step first' },
        ]);
        expect(run(c, [key('c')], slot).state).toBe(slot);
        const arc = run(c, [click('Assign', 'rule:0')]).state;
        expect(opsemEditBarView(arc, c).ops).toEqual([
            { op: 'retarget', label: 'Retarget', key: 't', disabled: false, title: 'Send the selected arc to a target you pick (T)' },
            { op: 'guard', label: 'Guard', key: 'g', disabled: false, title: 'Add a guard to the step (G)' },
            { op: 'effects', label: 'Effects', key: 'e', disabled: false, title: 'Edit the effects, as one text; empty removes them (E)' },
            { op: 'to-test', label: 'To test', key: 'x', disabled: false, title: 'Turn the step into a test: both branches go to its target with its effects (X)' },
            { op: 'raise', label: 'Raise', key: 'r', disabled: false, title: 'Leave through a new named exit (R)' },
        ]);
        expect(run(c, [key('r')], arc).state).toEqual({ ...arc, box: { op: 'new-exit', card: 'Assign', key: null, text: '' } });
    });

    it('Add fragment: the menu of the classes with neither a fragment nor rules; Break deleted in the text, added again', () => {
        const c = ctxOf(NO_BREAK, mm3);
        expect(opsemFragAddable(c.spec!, c.fragments)).toEqual(['Break']);
        expect(opsemFragAddable(ctx.spec!, ctx.fragments)).toEqual([]);
        const step = run(c, [act('add-fragment')]);
        // P-2026-12-12-2255 changed this expectation: the menu opens with the box of the binder beside it.
        expect(step.state).toEqual({
            selected: null, notice: null, menu: { op: 'add-fragment', items: ['Break'], index: 0 }, box: { op: 'binder', card: 'Break', key: null, text: 'b' },
        });
        const chosen = run(c, [{ t: 'menu-choose' }], step.state);
        expect(chosen.patch).toEqual({ op: 'add-fragment', cls: 'Break', binder: 'b' });
        expect(chosen.state).toEqual(OPSEM_EDIT_IDLE);
        const out = applyPatch(NO_BREAK, chosen.patch);
        expect(out).toContain('fragment Break b {\n}');
        expect(specOf(out).decls.some(d => d.k === 'fragment' && d.cls === 'Break' && d.binder === 'b' && d.items.length === 0)).toBe(true);
        expect(opsemFragAddable(specOf(out), ctxOf(out, mm3).fragments)).toEqual([]);
        // P-2026-12-16-1112 changed this expectation: Create fragments beside Add fragment, disabled with it.
        expect(opsemEditBarView(OPSEM_EDIT_IDLE, ctx).ops).toEqual([
            { op: 'add-fragment', label: 'Add fragment', key: null, disabled: true, title: 'Every control class and frame has a fragment or rules already' },
            { op: 'create-fragments', label: 'Create fragments', key: null, disabled: true, title: 'Every control class and frame has a fragment or rules already' },
        ]);
        expect(run(ctx, [act('add-fragment')]).state).toBe(OPSEM_EDIT_IDLE);
    });

    it('Add fragment on a mixed text: a class written in rules is not offered', () => {
        const mixed = NO_BREAK.replace(/fragment Assign a \{\n[^}]*\}\n/, 'rule Assign a: pc = a -> pc := final(a), a.target.[value] := eval(a.value)\n');
        const c = ctxOf(mixed, mm3);
        const assign = c.fragments.find(f => f.cls === 'Assign')!;
        expect(assign.written).toBeFalsy();
        expect(opsemFragAddable(c.spec!, c.fragments)).toEqual(['Break']);
        expect(run(c, [act('add-fragment')]).state.menu?.items).toEqual(['Break']);
    });
});

describe('opsemEditBarView: a pick and a menu (S8b-3)', () => {
    const ctx = ctxOf(FRAG3, mm3);

    it('a pick pending: the sentence, the candidate targets, the other slots; no other action', () => {
        const s = run(ctx, [click('While', 'rule:0'), key('t')]).state;
        expect(opsemEditBarView(s, ctx)).toEqual({
            tone: 'selected', quote: expect.stringMatching(/^true branch of w -> test eval\(w\.cond\)/), message: 'Pick the target of the selected arc', actions: [],
            pick: { targets: ['w', 'w.body', 'final', 'done'], other: [] },
        });
        const wire = run(ctx, [click('If', 'sub:then'), key('w')]).state;
        expect(opsemEditBarView(wire, ctx).message).toBe('Pick the target of final(i.then)');
        expect(opsemEditBarView(run(ctx, [click('While', 'self'), key('a')]).state, ctx).message).toBe('Pick the target of a new step w -> ?');
    });

    // P-2026-12-16-1112 changed this test: a written card draws every control slot (R-OPS-57), so they are targets of the
    // pick and the Other slot row is empty.
    it('a card under construction: every slot drawn, a target of the pick; no other slot', () => {
        const text = FRAG3.replace(/fragment If i \{\n[\s\S]*?\n\}\n/, 'fragment If i {\n  i -> final\n}\n');
        const c = ctxOf(text, mm3);
        const f = c.fragments.find(x => x.cls === 'If')!;
        expect(opsemFragCardMode(f, c.cards.get('If')).kind).toBe('editable');
        const s = run(c, [click('If', 'self'), key('a')]).state;
        expect(opsemEditBarView(s, c).pick).toEqual({ targets: ['i', 'i.then', 'i.else', 'final', 'done'], other: [] });
        expect(run(c, [{ t: 'target', target: 'i.else' }], s).patch).toEqual({ op: 'add-step', cls: 'If', target: 'i.else' });
    });

    it('a menu open: its message, the operations still shown, the menu', () => {
        const s = run(ctx, [click('If', 'sub:then'), key('c')]).state;
        expect(opsemEditBarView(s, ctx)).toEqual({
            tone: 'selected', quote: 'i.then', message: 'Catch which exit? Arrows and Enter, Escape closes', actions: [],
            ops: [expect.objectContaining({ op: 'wire' }), expect.objectContaining({ op: 'catch', disabled: false })],
            menu: { op: 'catch', items: ['break', 'continue'], index: 0 },
        });
        const add = run(ctxOf(NO_BREAK, mm3), [act('add-fragment')]).state;
        expect(opsemEditBarView(add, ctxOf(NO_BREAK, mm3))).toEqual({
            tone: 'idle', quote: null, message: 'Add a fragment for which class? Arrows and Enter, Escape closes', actions: [],
            // P-2026-12-16-1112 changed this expectation: Create fragments beside Add fragment.
            ops: [expect.objectContaining({ op: 'add-fragment', disabled: false }), expect.objectContaining({ op: 'create-fragments', disabled: false })],
            menu: { op: 'add-fragment', items: ['Break'], index: 0 },
            // P-2026-12-12-2255 changed this expectation: the binder box beside the menu.
            box: { op: 'binder', where: 'menu', card: 'Break', key: null, text: 'b', label: 'Binder', placeholder: 'binder', refusal: null },
        });
    });
});

// ── P-2026-12-12-2255 (slice S8b-4): text boxes on the card ────────────────

const boxApply = (text: string): OpsemEditEvent => ({ t: 'box-apply', text });
/** The text after one more patch step, from the box apply of `evs` on `ctx`. */
const patchOf = (ctx: OpsemEditCtx, evs: readonly OpsemEditEvent[], from?: OpsemEditState): OpsemEditPatch => {
    const p = run(ctx, evs, from).patch;
    if (!p) throw new Error('no patch');
    return p;
};
const NO_WHILE = FRAG3.replace(/\nfragment While w \{\n[\s\S]*?\n\}\n/, '\n');

describe('opsemEditReduce: the box (S8b-4)', () => {
    const ctx = ctxOf(FRAG);
    const blockStep = { card: 'Block', key: 'rule:0', at: { fragment: 'Block', item: 0 } };

    it('Guard opens the box over the step with its guard, or empty; G is its accelerator', () => {
        const s = run(ctx, [click('Block', 'rule:0'), key('g')]).state;
        expect(s).toEqual({ selected: blockStep, notice: null, box: { op: 'guard', card: 'Block', key: 'rule:0', text: '' } });
        expect(run(ctx, [click('Block', 'rule:0'), act('guard')]).state).toEqual(s);
        const guarded = FRAG.replace('k -> k.stmts', 'k -> k.stmts [ true ]');
        expect(run(ctxOf(guarded), [click('Block', 'rule:0'), key('G')]).state.box?.text).toBe('true');
    });

    it('a guard set on the step of Block and removed gives back the original text', () => {
        const p = patchOf(ctx, [click('Block', 'rule:0'), key('g'), boxApply(' true ')]);
        expect(p).toEqual({ op: 'guard', at: blockStep.at, guard: 'true' });
        const set = applyPatch(FRAG, p);
        expect(itemTexts(set, 'Block')[0]).toBe('k -> k.stmts [true]');
        const c2 = ctxOf(set);
        const open = run(c2, [click('Block', 'rule:0'), key('g')]).state;
        expect(open.box?.text).toBe('true');
        const removed = patchOf(c2, [boxApply('')], open);
        expect(removed).toEqual({ op: 'guard', at: blockStep.at, guard: undefined });
        expect(applyPatch(set, removed)).toBe(FRAG);
    });

    it('an empty guard is removed, not written as empty brackets (mutant: [] written)', () => {
        const guarded = FRAG.replace('k -> k.stmts', 'k -> k.stmts [true]');
        const c = ctxOf(guarded);
        const p = patchOf(c, [click('Block', 'rule:0'), key('g'), boxApply('   ')]);
        expect(p).toEqual({ op: 'guard', at: blockStep.at, guard: undefined });
        const out = applyPatch(guarded, p);
        expect(out).not.toContain('[]');
        expect(out).toBe(FRAG);
        // A box that opened empty and is applied empty closes with nothing to do.
        const none = run(ctx, [click('Block', 'rule:0'), key('g'), boxApply('')]);
        expect(none.patch).toBeUndefined();
        expect(none.state).toEqual({ selected: blockStep, notice: null });
    });

    it('the effects of Assign replaced, and removed with an empty box; E on a branch edits the branch', () => {
        const s = run(ctx, [click('Assign', 'rule:0'), key('e')]).state;
        expect(s.box).toEqual({ op: 'effects', card: 'Assign', key: 'rule:0', text: 'a.target.[value] := eval(a.value)' });
        const p = patchOf(ctx, [boxApply('a.target.[value] := 0')], s);
        expect(itemTexts(applyPatch(FRAG, p), 'Assign')).toEqual(['a -> final / a.target.[value] := 0']);
        expect(itemTexts(applyPatch(FRAG, patchOf(ctx, [boxApply('')], s)), 'Assign')).toEqual(['a -> final']);
        const branch = run(ctx, [click('While', 'rule:1'), key('e')]).state;
        expect(branch.box).toEqual({ op: 'effects', card: 'While', key: 'rule:1', text: '' });
        expect(patchOf(ctx, [boxApply('w.[n] := 1')], branch)).toEqual({ op: 'effects', at: { fragment: 'While', item: 0, branch: false }, effects: 'w.[n] := 1' });
    });

    // P-2026-12-18-1555 rewrote it: the test is the text of the white node `self` (was the pill `test:0` and its line).
    it('the test of While replaced from its white node, by the button and by Enter on the selected node', () => {
        const s = run(ctx, [click('While', 'self'), key('Enter')]).state;
        expect(s.box).toEqual({ op: 'edit-test', card: 'While', key: 'self', text: 'eval(w.cond)' });
        expect(run(ctx, [click('While', 'self'), act('edit-test')]).state).toEqual(s);
        const p = patchOf(ctx, [boxApply(' true ')], s);
        expect(p).toEqual({ op: 'edit-test', at: { fragment: 'While', item: 0 }, test: 'true' });
        expect(applyPatch(FRAG, p)).toBe(FRAG.replace('w -> test eval(w.cond) {', 'w -> test true {'));
        // After the edit the white node stays selected, with its test (mutant: the selection moves to a branch).
        const s2 = specOf(FRAG);
        const r = okReps(opsemEditPatchStep(p)(FRAG, s2));
        const kept = opsemEditReduce({ selected: s.selected, notice: null }, { t: 'parsed', patch: { before: s2, replacements: r } }, ctxOf(applyPatch(FRAG, p)));
        expect(kept.state.selected).toEqual({ card: 'While', key: 'self', at: { fragment: 'While', item: 0 } });
        // Enter on a selection that is not a pill opens nothing.
        const arc = run(ctx, [click('Assign', 'rule:0')]).state;
        expect(run(ctx, [key('Enter')], arc).state).toBe(arc);
    });

    it('the step of Assign turned into a test, its effects on both branches, as one replacement', () => {
        const s = run(ctx, [click('Assign', 'rule:0'), key('x')]).state;
        expect(s.box).toEqual({ op: 'to-test', card: 'Assign', key: 'rule:0', text: '' });
        const p = patchOf(ctx, [boxApply('a.ok')], s);
        expect(p).toEqual({ op: 'to-test', at: { fragment: 'Assign', item: 0 }, test: 'a.ok' });
        expect(opsemEditPatchInserts(p)).toBe(false);
        const r = okReps(opsemEditPatchStep(p)(FRAG, specOf(FRAG)));
        expect(r).toHaveLength(1);
        const out = applyPatch(FRAG, p);
        const item = specOf(out).decls.find(d => d.k === 'fragment' && d.cls === 'Assign');
        expect(item?.k === 'fragment' && item.items[0].k).toBe('test');
        expect(itemTexts(out, 'Assign')[0]).toBe('a -> test a.ok { true -> final / a.target.[value] := eval(a.value) ; false -> final / a.target.[value] := eval(a.value) }');
    });

    it('To test is not offered on a step with a guard (mutant: offered anyway)', () => {
        const guarded = FRAG.replace('a -> final / a.target', 'a -> final [true] / a.target');
        const c = ctxOf(guarded);
        const sel = run(c, [click('Assign', 'rule:0')]).state;
        expect(opsemEditBarView(sel, c).ops?.find(o => o.op === 'to-test'))
            .toEqual({ op: 'to-test', label: 'To test', key: 'x', disabled: true, title: 'Remove the guard first: a test takes none' });
        expect(run(c, [key('x')], sel).state).toBe(sel);
        expect(run(c, [act('to-test')], sel).state).toBe(sel);
        // Not on a branch, nor on a wiring. P-2026-12-18-1555: a wiring takes Guard and Effects (was Retarget only).
        expect(opsemEditBarView(run(ctx, [click('While', 'rule:0')]).state, ctx).ops?.map(o => o.op)).toEqual(['retarget', 'effects', 'raise']);
        expect(opsemEditBarView(run(ctx, [click('While', 'attr:0')]).state, ctx).ops?.map(o => o.op)).toEqual(['retarget', 'guard', 'effects']);
    });

    it('a refusal keeps the box open with its reason; the next apply clears it', () => {
        const s = run(ctx, [click('Block', 'rule:0'), key('g'), boxApply('(')]);
        const r = opsemEditPatchStep(s.patch!)(FRAG, specOf(FRAG));
        expect(r.ok).toBe(false);
        const reason = (r as { reason: string }).reason;
        const refused = run(ctx, [{ t: 'refused', reason }], s.state).state;
        expect(refused).toEqual({ selected: blockStep, notice: null, box: { op: 'guard', card: 'Block', key: 'rule:0', text: '', refusal: reason } });
        expect(opsemEditBarView(refused, ctx).box?.refusal).toBe(reason);
        const again = run(ctx, [boxApply('true')], refused);
        expect(again.state.box).toEqual({ op: 'guard', card: 'Block', key: 'rule:0', text: '' });
        expect(again.patch).toEqual({ op: 'guard', at: blockStep.at, guard: 'true' });
        // The view applied it: the box closes, the selection stays.
        expect(run(ctx, [{ t: 'applied' }], again.state).state).toEqual({ selected: blockStep, notice: null });
    });

    it('Escape closes the box, keeps the selection, applies nothing (mutant: Escape applies the text of the box)', () => {
        const s = run(ctx, [click('Assign', 'rule:0'), key('e')]).state;
        const esc = run(ctx, [ESC], s);
        expect(esc.patch).toBeUndefined();
        expect(esc.request).toBeUndefined();
        expect(esc.state).toEqual({ selected: s.selected, notice: null });
        const g = run(ctx, [click('Block', 'rule:0'), key('g'), ESC]);
        expect(g.patch).toBeUndefined();
        expect(g.state).toEqual({ selected: blockStep, notice: null });
    });

    it('while a box is open the accelerators and Delete do nothing', () => {
        const s = run(ctx, [click('Assign', 'rule:0'), key('g')]).state;
        for (const k of ['t', 'g', 'e', 'x', 'r', 'Enter']) expect(run(ctx, [key(k)], s).state, k).toBe(s);
        for (const inBox of [true, false]) {
            const d = opsemEditReduce(s, { t: 'delete', inBox }, ctx);
            expect(d.request).toBeUndefined();
            expect(d.state).toBe(s);
        }
    });

    it('a click closes the box and keeps the selection; the button of another op opens its own box', () => {
        const s = run(ctx, [click('Assign', 'rule:0'), key('g')]).state;
        expect(run(ctx, [click('While', 'rule:0')], s).state).toEqual({ selected: s.selected, notice: null });
        expect(run(ctx, [act('guard')], s).state).toEqual({ selected: s.selected, notice: null });
        expect(run(ctx, [act('effects')], s).state.box?.op).toBe('effects');
        expect(run(ctx, [act('retarget')], s).state).toEqual({ selected: s.selected, notice: null, pick: { op: 'retarget', card: 'Assign' } });
    });

    it('a new parse drops an open box', () => {
        const s = run(ctx, [click('Assign', 'rule:0'), key('g')]).state;
        expect(run(ctx, [{ t: 'parsed' }], s).state.box).toBeUndefined();
    });
});

describe('opsemEditReduce: the boxes of the bar (S8b-4)', () => {
    const ctx = ctxOf(FRAG3, mm3);

    it('Raise: the menu ends with New exit, its box raises a typed exit; Assign raising stop adds raises stop to its head', () => {
        const menu = run(ctx, [click('Assign', 'rule:0'), key('r')]).state;
        expect(menu.menu).toEqual({ op: 'raise', items: ['break', 'continue'], index: 0, more: OPSEM_EDIT_NEW_EXIT });
        const last = run(ctx, [{ t: 'menu-move', by: -1 }], menu).state;
        expect(last.menu?.index).toBe(2);
        expect(run(ctx, [{ t: 'menu-move', by: 1 }], last).state.menu?.index).toBe(0);
        const box = run(ctx, [{ t: 'menu-choose' }], last).state;
        expect(box).toEqual({ selected: menu.selected, notice: null, box: { op: 'new-exit', card: 'Assign', key: null, text: '' } });
        expect(run(ctx, [{ t: 'menu-choose', index: 2 }], menu).state).toEqual(box);
        const p = patchOf(ctx, [boxApply('stop')], box);
        expect(p).toEqual({ op: 'raise', at: { fragment: 'Assign', item: 0 }, exit: 'stop' });
        const out = applyPatch(FRAG3, p);
        expect(out).toContain('fragment Assign a raises stop {');
        expect(itemTexts(out, 'Assign')).toEqual(['a -> stop / a.target.[value] := eval(a.value)']);
        const bar = opsemEditBarView(box, ctx);
        expect(bar.box).toEqual({ op: 'new-exit', where: 'bar', card: 'Assign', key: null, text: '', label: 'New exit name', placeholder: 'exit name', refusal: null });
        expect(bar.ops).toBeUndefined();
        expect(run(ctx, [ESC], box).state).toEqual({ selected: menu.selected, notice: null });
    });

    it('a new fragment with a typed binder; the arrows reset the binder to the initial of the class', () => {
        const c = ctxOf(NO_BREAK, mm3);
        const s = run(c, [act('add-fragment')]).state;
        const p = patchOf(c, [boxApply('brk')], s);
        expect(p).toEqual({ op: 'add-fragment', cls: 'Break', binder: 'brk' });
        const out = applyPatch(NO_BREAK, p);
        expect(specOf(out).decls.some(d => d.k === 'fragment' && d.cls === 'Break' && d.binder === 'brk')).toBe(true);
        expect(run(c, [{ t: 'menu-move', by: 1 }], s).state.box).toEqual({ op: 'binder', card: 'Break', key: null, text: 'b' });
        expect(run(c, [ESC], s).state).toEqual(OPSEM_EDIT_IDLE);
    });

    it('a computed target: the Computed button of a pick opens a box, written { expr } through the operation of the pick', () => {
        const picking = run(ctx, [click('Assign', 'rule:0'), key('t')]).state;
        const s = run(ctx, [{ t: 'computed' }], picking).state;
        expect(s).toEqual({ ...picking, box: { op: 'computed', card: 'Assign', key: null, text: '' } });
        const bar = opsemEditBarView(s, ctx);
        expect(bar.box).toEqual({ op: 'computed', where: 'bar', card: 'Assign', key: null, text: '', label: 'Computed target', placeholder: 'expression', refusal: null });
        expect(bar.message).toBe('Expression of the computed target: Enter applies, Escape cancels');
        expect(bar.pick).toBeUndefined();
        const step = run(ctx, [boxApply('a.next')], s);
        expect(step.patch).toEqual({ op: 'retarget', at: { fragment: 'Assign', item: 0 }, target: '{ a.next }' });
        expect(step.state.pick).toEqual(picking.pick);
        expect(itemTexts(applyPatch(FRAG3, step.patch), 'Assign')).toEqual(['a -> { a.next } / a.target.[value] := eval(a.value)']);
        // Escape goes back to the pick; a candidate click confirms it.
        expect(run(ctx, [ESC], s).state).toEqual(picking);
        expect(run(ctx, [click('Assign', 'exit:final')], s).patch).toEqual({ op: 'retarget', at: { fragment: 'Assign', item: 0 }, target: 'final' });
        // A step after it: the card is not drawn yet, read-only.
        const after = ctxOf(applyPatch(FRAG3, step.patch), mm3);
        expect(opsemFragCardMode(after.fragments.find(f => f.cls === 'Assign')!, after.cards.get('Assign')).kind).toBe('unsupported');
    });

    it('the refusals of opsemPatch reach the box with their reason', () => {
        const reasonOf = (c: OpsemEditCtx, text: string, evs: readonly OpsemEditEvent[]): string => {
            const step = run(c, evs);
            const r = opsemEditPatchStep(step.patch!)(text, specOf(text));
            if (r.ok) throw new Error('not refused');
            return run(c, [{ t: 'refused', reason: r.reason }], step.state).state.box!.refusal!;
        };
        const c2 = ctxOf(FRAG);
        expect(reasonOf(c2, FRAG, [click('Block', 'rule:0'), key('g'), boxApply('(')])).toMatch(/./);
        // P-2026-12-18-1555: from the white node (was the pill `test:0`).
        expect(reasonOf(c2, FRAG, [click('While', 'self'), key('Enter'), boxApply('  ')])).toBe('an empty test expression');
        expect(reasonOf(c2, FRAG, [click('Assign', 'rule:0'), key('x'), boxApply('')])).toBe('an empty test expression');
        expect(reasonOf(c2, FRAG, [click('Assign', 'rule:0'), key('e'), boxApply('pc := a')])).toMatch(/pc/);
        expect(reasonOf(ctx, FRAG3, [click('Assign', 'rule:0'), key('r'), { t: 'menu-choose', index: 2 }, boxApply('fragment')])).toBe("'fragment' does not read as an exit name");
    });
});

describe('owner-unwired: a class that still has to get its fragment (S8b-4)', () => {
    it('tiny3 without the fragment of While: the other cards drawn and editable, the line in the idle bar, While first in Add fragment', () => {
        const codes = lintOpsem(NO_WHILE, mm3).diagnostics.filter(d => d.severity === 'error');
        expect(codes.map(d => d.code)).toEqual(['owner-unwired']);
        expect(opsemFragUnwiredClasses(codes)).toEqual(['While']);
        const g = opsemFragmentsForView(NO_WHILE, mm3);
        if ('error' in g) throw new Error(g.error);
        expect(g.unwired).toEqual(['While']);
        const ctx = { ...ctxOf(NO_WHILE, mm3), unwired: g.unwired };
        const editable = ctx.fragments.filter(f => f.written).map(f => [f.cls, opsemFragCardMode(f, ctx.cards.get(f.cls)).kind]);
        expect(editable.map(([c]) => c).sort()).toEqual(['Assign', 'Block', 'Break', 'Continue', 'If', 'Program']);
        expect(editable.every(([, k]) => k === 'editable')).toBe(true);
        expect(run(ctx, [click('Assign', 'rule:0')]).state.selected?.key).toBe('rule:0');
        const bar = opsemEditBarView(OPSEM_EDIT_IDLE, ctx);
        // P-2026-12-16-1112 changed this expectation: Create fragments beside Add fragment.
        expect(bar).toEqual({
            tone: 'refusal', quote: null, message: 'While has no fragment yet: Add fragment', actions: [],
            ops: [expect.objectContaining({ op: 'add-fragment', disabled: false }), expect.objectContaining({ op: 'create-fragments', disabled: false })],
        });
        expect(opsemEditUnwiredText(['While', 'If'])).toBe('While, If have no fragment yet: Add fragment');
        const menu = run(ctx, [act('add-fragment')]).state.menu;
        expect(menu?.items[0]).toBe('While');
        const p = patchOf(ctx, [act('add-fragment'), { t: 'menu-choose' }]);
        expect(p).toEqual({ op: 'add-fragment', cls: 'While', binder: 'w' });
        const out = applyPatch(NO_WHILE, p);
        const back = opsemFragmentsForView(out, mm3);
        if ('error' in back) throw new Error(back.error);
        expect(back.unwired).toBeUndefined();
        const w = back.frags.fragments.find(f => f.cls === 'While')!;
        // P-2026-12-16-1318: changed by design, the card lists the line to write beside its error.
        expect(opsemFragCardMode(w, back.cards.get('While'))).toMatchObject({ kind: 'editable', error: expect.stringMatching(/has no wiring/), todo: [{ text: 'w -> ...' }, { text: 'final(w.body) -> ...' }] });
    });

    it('with one more error outside every fragment the view is blank as today', () => {
        const text = NO_WHILE.replace('eval IntLit = value', 'eval IntLit = nope');
        expect(text).not.toBe(NO_WHILE);
        expect(opsemFragmentsForView(text, mm3)).toEqual({ error: expect.stringMatching(/does not check against the metamodel \(2 errors\)/) });
    });
});

describe('opsemEditBarView: a box open (S8b-4)', () => {
    const ctx = ctxOf(FRAG);

    it('a guard box over its label: the message, the box, no operation and no Delete', () => {
        const s = run(ctx, [click('Block', 'rule:0'), key('g')]).state;
        expect(opsemEditBarView(s, ctx)).toEqual({
            tone: 'selected', quote: 'k -> k.stmts', message: 'Guard of the step: Enter applies, empty removes it, Escape cancels', actions: [],
            box: { op: 'guard', where: 'label', card: 'Block', key: 'rule:0', text: '', label: 'Guard', placeholder: 'guard, empty removes it', refusal: null },
        });
        // P-2026-12-18-1555: the box of the test lies over the white node (was the pill `test:0`); `where` keeps its name.
        expect(opsemEditBarView(run(ctx, [click('While', 'self'), key('Enter')]).state, ctx).box?.where).toBe('pill');
    });
});

// ── `done` drawn as a bull's eye (P-2026-12-13-0015, R-OPS-42, R-OPS-43) ─────

describe("fragDoneAsEye and doneEyeClass: done on the card of a frame", () => {
    const program = fragsOf(FRAG).find(f => f.cls === 'Program')!;
    const toDone = apply(FRAG, opsemPatchRetarget(FRAG, specOf(FRAG), { fragment: 'Assign', item: 0 }, 'done'));
    const assign = fragsOf(toDone).find(f => f.cls === 'Assign')!;

    it('done on a frame is a bull\'s eye, sized as the final with its caption', () => {
        expect(program.frame).toBe(true);
        expect(kindsOf(fragmentLayout(program))).toContain('done:done');
        expect(fragDoneAsEye('done', program)).toBe(true);
        const n = fragmentLayout(program).input.nodes.find(x => x.key === 'done')!;
        expect([n.width, n.height]).toEqual([eyeSize('done').width, eyeSize('done').height]);
        expect(eyeSize('done')).toEqual({ width: 36, height: 38 });
    });

    it('done on a card with a binder (Assign retargeted to done) stays the pill', () => {
        expect(assign.frame).toBe(false);
        expect(kindsOf(fragmentLayout(assign))).toContain('done:done');
        expect(fragDoneAsEye('done', assign)).toBe(false);
        const n = fragmentLayout(assign).input.nodes.find(x => x.key === 'done')!;
        expect([n.width, n.height]).toEqual([undefined, undefined]);
        expect(fragNodeClass('done')).toBe('opsem-graph__node opsem-graph__node--done');
    });

    it('a final is not affected: not a done eye, its class as before, sized as its ring with no caption (P-2026-12-14-1330: was 43x38 with the caption `final`)', () => {
        expect(fragDoneAsEye('exit', program)).toBe(false);
        expect(fragDoneAsEye('self', program)).toBe(false);
        expect(fragNodeClass('exit')).toBe('opsem-frag__exit opsem-graph__final');
        const fin = fragmentLayout(fragsOf(FRAG).find(f => f.cls === 'While')!).input.nodes.find(x => x.key === 'exit:final')!;
        expect([fin.width, fin.height]).toEqual([22, 22]);
        expect(eyeSize('final', false)).toEqual({ width: 2 * EXIT_R + 2, height: 2 * EXIT_R + 2 });
        expect(eyeSize('final')).toEqual({ width: 43, height: 38 });
    });

    it('the class of the eye: the current state exactly when done is the current position, never an exit point', () => {
        expect(doneEyeClass('done')).toBe('opsem-graph__final opsem-graph__final--done opsem-graph__node--current');
        for (const at of [null, 'p.body', 'final']) expect(doneEyeClass(at)).toBe('opsem-graph__final opsem-graph__final--done');
        for (const at of ['done', null]) {
            expect(doneEyeClass(at)).not.toContain(exitPointClass('card'));
            expect(doneEyeClass(at)).not.toContain('opsem-frag__exit');
        }
    });

    it('done on the frame Program of tiny3 is still a pick candidate', () => {
        const b = opsemFragmentsOf(FRAG3, mm3);
        if ('error' in b) throw new Error(b.error);
        const p3 = b.frags.fragments.find(f => f.cls === 'Program')!;
        const c = opsemFragCandidates(b.frags, p3, mm3).targets.find(t => t.target === 'done');
        expect(c).toEqual({ target: 'done', nodes: ['done'] });
        expect(fragDoneAsEye('done', p3)).toBe(true);
    });
});

// ── the sizes every card hands to the layout (P-2026-12-13-0015) ─────────────
//
// The box of a card is dagre's over these sizes and the label boxes measured in the DOM font (`place` in the view), so
// the bench pins the input: a node with no size takes the view's default. Only Program's `done` may move with the
// bull's eye of P-2026-12-13-0015; the probe of that lane measures the boxes of the cards themselves.

describe('fragmentLayout: the node sizes of every card of tiny2 and tiny3', () => {
    const sizes = (text: string, m: typeof mm): Record<string, string[]> => {
        const b = opsemFragmentsOf(text, m);
        if ('error' in b) throw new Error(b.error);
        return Object.fromEntries(b.frags.fragments.map(f => [f.cls, fragmentLayout(f).input.nodes.map(n => `${n.key} ${n.width ?? '-'}x${n.height ?? '-'}`)]));
    };
    const PLACES = (b: string): string[] => [`block:${b} -x-`, ...['first', 'element', 'following', 'last'].map(p => `place:${b}:${p} -x-`)];
    const COMMON = {
        While: ['I 12x12', 'self -x-', 'sub:body -x-', 'exit:final 22x22', 'test:0 104x22'],
        If: ['I 12x12', 'self -x-', 'sub:then -x-', 'sub:else -x-', 'exit:final 22x22', 'test:0 104x22'],
        // P-2026-12-14-1805 (R-OPS-54): the pill of Assign's effects.
        Assign: ['I 12x12', 'self -x-', 'exit:final 22x22', 'effect:0 251x22'],
        Block: ['I 12x12', 'self -x-', ...PLACES('stmts'), 'exit:final 22x22'],
    };

    it('tiny2.frag.opsem', () => {
        expect(sizes(FRAG, mm)).toEqual({ Program: ['I 12x12', ...PLACES('body'), 'done 36x38'], ...COMMON });
    });

    it('tiny3.frag.opsem', () => {
        expect(sizes(FRAG3, mm3)).toEqual({
            Program: ['I 12x12', ...PLACES('body'), 'done 36x38'], ...COMMON,
            Break: ['I 12x12', 'self -x-', 'exit:break 43x38'],
            Continue: ['I 12x12', 'self -x-', 'exit:continue 64x38'],
        });
    });
});

// ── `done` drawn as the BPMN terminate end event (P-2026-12-13-2245) ─────────
//
// `final` ends a construct and stays the UML final node; `done` ends the run and is the terminate, one thick circle
// with a filled disc, on the card of a frame and in the Model view (both draw it from `doneTerminateClass`).

describe('doneTerminateClass: done on a frame card and in the Model view is the terminate, the final never is', () => {
    const TERMINATE = 'opsem-graph__terminate';
    const frags3 = (): ReturnType<typeof fragsOf> => {
        const b = opsemFragmentsOf(FRAG3, mm3);
        if ('error' in b) throw new Error(b.error);
        return b.frags.fragments;
    };

    it('done takes the terminate class, with the current state exactly when done is the current position', () => {
        expect(doneTerminateClass('done')).toBe(`${TERMINATE} opsem-graph__node--current`);
        for (const at of [null, 'p.body', 'final']) expect(doneTerminateClass(at)).toBe(TERMINATE);
    });

    it('the terminate is not the bull\'s eye: no final class, no exit class, no exit point', () => {
        for (const at of ['done', null]) {
            for (const cls of ['opsem-graph__final', 'opsem-frag__exit', exitPointClass('card')]) {
                expect(doneTerminateClass(at).split(' ')).not.toContain(cls);
            }
        }
    });

    it('the disc sits inside the circle of radius EXIT_R, the outer radius of the bull\'s eye', () => {
        expect(EXIT_R).toBe(10);
        expect(TERMINATE_DISC_R).toBe(7.5);
        expect(TERMINATE_DISC_R).toBeLessThan(EXIT_R - TERMINATE_STROKE / 2);
    });

    // P-2026-12-14-0015: the gap between a ring's inner edge (the stroke is centred on the radius) and the disc inside.
    const gap = (stroke: number, inner: number): number => EXIT_R - stroke / 2 - inner;

    it('the terminate\'s disc almost fills its thick ring: a visible gap of at most 1 px', () => {
        expect(TERMINATE_STROKE).toBe(3);
        expect(gap(TERMINATE_STROKE, TERMINATE_DISC_R)).toBeGreaterThan(0);
        expect(gap(TERMINATE_STROKE, TERMINATE_DISC_R)).toBeLessThanOrEqual(1);
    });

    it('the bull\'s eye keeps a clear gap of at least 3 px between its ring and its dot, the same outer radius EXIT_R', () => {
        expect(FINAL_STROKE).toBe(1.5);
        expect(FINAL_DOT_R).toBe(6);
        expect(gap(FINAL_STROKE, FINAL_DOT_R)).toBeGreaterThanOrEqual(3);
        expect(gap(FINAL_STROKE, FINAL_DOT_R) - gap(TERMINATE_STROKE, TERMINATE_DISC_R)).toBeGreaterThanOrEqual(2);
    });

    it('on every frame of tiny2 and tiny3 done is drawn as the terminate; inside a fragment with a binder it is the pill', () => {
        const toDone = apply(FRAG, opsemPatchRetarget(FRAG, specOf(FRAG), { fragment: 'Assign', item: 0 }, 'done'));
        for (const fs of [fragsOf(FRAG), frags3()]) {
            const frames = fs.filter(f => f.frame && f.nodes.some(n => n.kind === 'done'));
            expect(frames.map(f => f.cls)).toEqual(['Program']);
            for (const f of frames) expect(fragDoneAsEye('done', f)).toBe(true);
        }
        const assign = fragsOf(toDone).find(f => f.cls === 'Assign')!;
        expect(fragDoneAsEye('done', assign)).toBe(false);
        expect(fragNodeClass('done').split(' ')).not.toContain(TERMINATE);
    });

    it('the final of a card never takes the terminate class, plain or named', () => {
        for (const o of [{}, { named: true }]) expect(fragNodeClass('exit', o).split(' ')).not.toContain(TERMINATE);
        expect(fragNodeClass('exit')).toBe('opsem-frag__exit opsem-graph__final');
        for (const f of [...fragsOf(FRAG), ...frags3()]) {
            for (const n of f.nodes) if (n.kind === 'exit') expect(fragDoneAsEye('exit', f)).toBe(false);
        }
    });
});

// ── the laid-out size of every card with a binder (P-2026-12-14-0015) ────────
//
// `place` moved here from the view so the bench lays the cards out as the view does, with label widths of CHAR_W a
// character instead of the DOM font. Pinned before the frame's layout changed: a card with a binder must not move.

describe('place: the size of every card with a binder of tiny2, tiny3 and tiny4', () => {
    const cards = (text: string, m: typeof mm): Record<string, string> => {
        const b = opsemFragmentsOf(text, m);
        if ('error' in b) throw new Error(b.error);
        return Object.fromEntries(b.frags.fragments.filter(f => !f.frame).map(f => {
            const p = place(fragmentLayout(f).input);
            return [f.cls, `${p.width}x${p.height}`];
        }));
    };
    // P-2026-12-14-1330: the unnamed final lost its caption and its wirings their `final` label; was If 237x384,
    // Assign 309x236, Block 585x268, While 282.75x290 (tiny2) and 361x384, For 363.25x478.
    // P-2026-12-14-1805: the wirings into positions lost theirs too; was While 269x282 (tiny2) and 361x368, For 357x470.
    // P-2026-12-14-1805 (R-OPS-54): the effects of Assign are a pill on its arc; was Assign 309x220.
    const COMMON = { If: '237x350', Assign: '283x274', Block: '506x260' };
    const EXITS = { Break: '88x222', Continue: '96x222' };

    it('tiny2.frag.opsem', () => {
        expect(cards(FRAG, mm)).toEqual({ While: '206.5x282', ...COMMON });
    });

    it('tiny3.frag.opsem', () => {
        expect(cards(FRAG3, mm3)).toEqual({ While: '316x368', ...COMMON, ...EXITS });
    });

    it('tiny4.frag.opsem', () => {
        expect(cards(FRAG4, mm4)).toEqual({ While: '316x368', ...COMMON, For: '320.5x452', ...EXITS });
    });
});

// ── the card of a frame: done under the list, no crossings, labels on their arcs (P-2026-12-14-0015) ──
//
// Measured on `place` with labels of CHAR_W a character; the probe measures the same on the rendered SVG. The geometry
// here is the bench's own (dense samples, orientation tests), not the module's, so it does not grade itself.

describe('place: the card of a frame of tiny2, tiny3 and tiny4', () => {
    type P = { x: number; y: number };
    type B = { x: number; y: number; w: number; h: number };
    const frames = (text: string, m: typeof mm) => {
        const b = opsemFragmentsOf(text, m);
        if ('error' in b) throw new Error(b.error);
        return b.frags.fragments.filter(f => f.frame).map(f => {
            const lay = fragmentLayout(f);
            return { f, lay, placed: place(lay.input) };
        });
    };
    const ALL = [
        { name: 'tiny2', cards: () => frames(FRAG, mm) },
        { name: 'tiny3', cards: () => frames(FRAG3, mm3) },
        { name: 'tiny4', cards: () => frames(FRAG4, mm4) },
    ];
    // Every point of a polyline, one pixel apart.
    const dense = (pts: readonly P[]): P[] => {
        const out: P[] = pts.length ? [pts[0]] : [];
        for (let i = 0; i + 1 < pts.length; i++) {
            const a = pts[i], b = pts[i + 1];
            const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)));
            for (let k = 1; k <= n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n });
        }
        return out;
    };
    const inside = (q: P, b: B): boolean => Math.abs(q.x - b.x) < b.w / 2 && Math.abs(q.y - b.y) < b.h / 2;
    const dist = (b: B, pts: readonly P[]): number =>
        Math.min(...dense(pts).map(q => Math.hypot(Math.max(Math.abs(q.x - b.x) - b.w / 2, 0), Math.max(Math.abs(q.y - b.y) - b.h / 2, 0))));
    const cross = (a: P, b: P, c: P, d: P): boolean => {
        const o = (p: P, q: P, r: P) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
        return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
    };
    const blocksOf = (lay: FragmentLayout) => new Set(lay.input.nodes.flatMap(n => (n.parent !== undefined ? [n.parent] : [])));

    for (const { name, cards } of ALL) {
        it(`${name}: every frame card has done and a list block, done under the list frame`, () => {
            const cs = cards();
            expect(cs.map(c => c.f.cls)).toEqual(['Program']);
            for (const { lay, placed } of cs) {
                const done = placed.nodes.get('done')!;
                const blocks = [...blocksOf(lay)].map(k => placed.nodes.get(k)!);
                expect(blocks.length).toBe(1);
                for (const b of blocks) expect(done.y - done.h / 2).toBeGreaterThan(b.y + b.h / 2);
            }
        });

        it(`${name}: no wiring arc meets a node box other than its source and target`, () => {
            for (const { lay, placed } of cards()) {
                const blocks = blocksOf(lay);
                const wirings = placed.edges.filter(e => e.data?.kind === 'attr');
                expect(wirings.length).toBe(2);
                for (const e of wirings) {
                    const ends = new Set([lay.input.edges.find(x => x.key === e.key)!.from, lay.input.edges.find(x => x.key === e.key)!.to]);
                    for (const [k, n] of placed.nodes) {
                        if (blocks.has(k) || ends.has(k)) continue;
                        expect(dense(e.points).some(q => inside(q, n)), `${e.key} meets ${k}`).toBe(false);
                    }
                }
            }
        });

        it(`${name}: no wiring arc crosses another arc`, () => {
            for (const { placed } of cards()) {
                for (const e of placed.edges.filter(x => x.data?.kind === 'attr')) {
                    for (const o of placed.edges) {
                        if (o === e) continue;
                        for (let i = 0; i + 1 < e.points.length; i++) {
                            for (let j = 0; j + 1 < o.points.length; j++) {
                                expect(cross(e.points[i], e.points[i + 1], o.points[j], o.points[j + 1]), `${e.key} crosses ${o.key}`).toBe(false);
                            }
                        }
                    }
                }
            }
        });

        it(`${name}: no two labels overlap`, () => {
            for (const { placed } of cards()) {
                const ls = placed.edges.filter(e => e.label).map(e => ({ key: e.key, b: e.label! }));
                // P-2026-12-14-1805: the two numerals; was 4, with the two `final` labels of the wirings (R-OPS-52).
                expect(ls.length).toBe(2);
                for (const a of ls) for (const b of ls) {
                    if (a === b) continue;
                    const meet = Math.abs(a.b.x - b.b.x) < (a.b.w + b.b.w) / 2 && Math.abs(a.b.y - b.b.y) < (a.b.h + b.b.h) / 2;
                    expect(meet, `${a.key} over ${b.key}`).toBe(false);
                }
            }
        });

        it(`${name}: each label within 12 px of its own arc, nearer to it than to any other arc`, () => {
            for (const { placed } of cards()) {
                for (const e of placed.edges.filter(x => x.label)) {
                    const own = dist(e.label!, e.points);
                    expect(own, `${e.key} ${e.lines[0]?.text}`).toBeLessThanOrEqual(12);
                    for (const o of placed.edges) if (o !== e) expect(dist(e.label!, o.points), `${e.key} nearer ${o.key}`).toBeGreaterThan(own);
                }
            }
        });
    }
});

// ── The open arrowhead along the visible approach of the edge (P-2026-12-14-0950) ───────────────────────────────────
//
// The geometry here is the bench's own: the Catmull-Rom curve sampled densely, its arc length walked back from the
// tip, the head's axis read back from the head's `d`. It does not reuse the module's sampling, so it does not grade
// itself.

describe('opsemArcHead: an open head along the chord of the last HEAD_LEN', () => {
    type P = { x: number; y: number };
    const deg = (r: number): number => r * 180 / Math.PI;
    const angleDiff = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);
    const bez = (c: readonly P[], s: number): P => {
        const u = 1 - s;
        return { x: u * u * u * c[0].x + 3 * u * u * s * c[1].x + 3 * u * s * s * c[2].x + s * s * s * c[3].x, y: u * u * u * c[0].y + 3 * u * u * s * c[1].y + 3 * u * s * s * c[2].y + s * s * s * c[3].y };
    };
    const catmull = (pts: readonly P[]): P[][] => {
        const p = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
        return pts.slice(0, -1).map((_, i) => {
            const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2);
            return [b, { x: b.x + (c.x - a.x) / 6, y: b.y + (c.y - a.y) / 6 }, { x: c.x - (e.x - b.x) / 6, y: c.y - (e.y - b.y) / 6 }, c];
        });
    };
    /** The chord angle of the last `h` of a curve, by 2000 samples a segment. */
    const chordAngle = (cubics: readonly (readonly P[])[], h: number): number => {
        const dense: P[] = [cubics[0][0]];
        for (const c of cubics) for (let k = 1; k <= 2000; k++) dense.push(bez(c, k / 2000));
        const tip = dense[dense.length - 1];
        let left = h;
        for (let i = dense.length - 1; i > 0; i--) {
            const len = Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y);
            if (len >= left) {
                const f = left / len;
                const q = { x: dense[i].x + (dense[i - 1].x - dense[i].x) * f, y: dense[i].y + (dense[i - 1].y - dense[i].y) * f };
                return deg(Math.atan2(tip.y - q.y, tip.x - q.x));
            }
            left -= len;
        }
        return deg(Math.atan2(tip.y - dense[0].y, tip.x - dense[0].x));
    };
    /** The head read back from its `d`: two wings and the tip, M w1 L tip L w2. */
    const headOf = (d: string) => {
        const n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
        expect(n).toHaveLength(6);
        const w1 = { x: n[0], y: n[1] }, tip = { x: n[2], y: n[3] }, w2 = { x: n[4], y: n[5] };
        const mid = { x: (w1.x + w2.x) / 2, y: (w1.y + w2.y) / 2 };
        return {
            tip, axis: deg(Math.atan2(tip.y - mid.y, tip.x - mid.x)),
            len: Math.hypot(tip.x - mid.x, tip.y - mid.y), half: Math.hypot(w1.x - w2.x, w1.y - w2.y) / 2,
            bbox: { x0: Math.min(w1.x, tip.x, w2.x), y0: Math.min(w1.y, tip.y, w2.y), x1: Math.max(w1.x, tip.x, w2.x), y1: Math.max(w1.y, tip.y, w2.y) },
        };
    };
    const allEdges = () => FIXTURES.flatMap(fx => {
        const b = opsemFragmentsOf(fx.text, fx.mm);
        if ('error' in b) throw new Error(b.error);
        return b.frags.fragments.flatMap(f => {
            const lay = fragmentLayout(f);
            if (!lay.input) return [];
            return place(lay.input).edges.filter(e => e.points.length >= 2).map(e => ({ where: `${fx.name} ${f.cls} ${e.key}`, e }));
        });
    });

    it('on a straight edge the angle is the edge direction, and the tip is its end', () => {
        const a = opsemArcHead([{ x: 0, y: 0 }, { x: 30, y: 40 }], false);
        expect(a.angle).toBeCloseTo(deg(Math.atan2(40, 30)), 6);
        expect(headOf(a.head.d).axis).toBeCloseTo(deg(Math.atan2(40, 30)), 1);
        expect(a.tip).toEqual({ x: 30, y: 40 });
        expect(Math.hypot(a.tip.x - a.from.x, a.tip.y - a.from.y)).toBeCloseTo(HEAD_LEN, 2);
    });

    it('a cubic that ends tangent to the horizontal but comes in from 45 degrees below: the chord of the last HEAD_LEN, not 0', () => {
        const c = [{ x: 0, y: 30 }, { x: 10, y: 20 }, { x: 18, y: 0 }, { x: 22, y: 0 }] as const;
        const a = opsemArcHeadOfCubics([c], false);
        const want = chordAngle([c], HEAD_LEN);
        expect(Math.abs(want)).toBeGreaterThan(15);
        expect(angleDiff(a.angle, want)).toBeLessThan(0.5);
        expect(angleDiff(headOf(a.head.d).axis, want)).toBeLessThan(0.5);
        // The line runs along the same chord under the head: it ends straight from `from` to the tip.
        expect(a.line.endsWith(' L 22 0')).toBe(true);
    });

    it('every arc of every card of tiny2, tiny3, tiny4: the head\'s axis within 3 degrees of the chord of the last HEAD_LEN', () => {
        const edges = allEdges();
        expect(edges.length).toBeGreaterThan(40);
        let worst = 0;
        for (const { where, e } of edges) {
            const a = opsemArcHead(e.points, false);
            const want = chordAngle(catmull(e.points), HEAD_LEN);
            const got = headOf(a.head.d);
            const diff = angleDiff(got.axis, want);
            worst = Math.max(worst, diff);
            expect(diff, where).toBeLessThan(3);
            expect(Math.hypot(got.tip.x - e.points[e.points.length - 1].x, got.tip.y - e.points[e.points.length - 1].y), where).toBeLessThan(0.01);
        }
        expect(worst).toBeLessThan(3);
    });

    it('the head is open, two strokes and no fill, and takes the line class of its edge', () => {
        for (const on of [false, true]) {
            const a = opsemArcHead([{ x: 0, y: 0 }, { x: 20, y: 30 }, { x: 60, y: 30 }], on);
            expect(a.head.fill).toBe('none');
            expect(a.head.d).toMatch(/^M [-\d.]+ [-\d.]+ L [-\d.]+ [-\d.]+ L [-\d.]+ [-\d.]+$/);
            expect(a.head.className.split(' ')).toEqual(expect.arrayContaining(['opsem-graph__line', 'opsem-graph__head']));
        }
        expect(opsemArcHead([{ x: 0, y: 0 }, { x: 9, y: 9 }], true).head.className).toContain('opsem-graph__head--on');
    });

    it('a highlighted head has the size of the normal one: HEAD_LEN by twice HEAD_HALF, same box', () => {
        for (const { where, e } of allEdges()) {
            const off = headOf(opsemArcHead(e.points, false).head.d);
            const on = headOf(opsemArcHead(e.points, true).head.d);
            expect(on.bbox, where).toEqual(off.bbox);
            expect(off.len, where).toBeCloseTo(HEAD_LEN, 1);
            expect(on.len, where).toBeCloseTo(HEAD_LEN, 1);
            expect(on.half, where).toBeCloseTo(HEAD_HALF, 1);
        }
    });

    it('every arc has a head, the line to the pill of a test included (P-2026-12-14-1330)', () => {
        for (const kind of ['start', 'rule', 'attr', 'test', undefined] as const) expect(opsemArcHasHead(kind)).toBe(true);
    });

    it('an arc shorter than the head: the chord is the whole arc', () => {
        const a = opsemArcHead([{ x: 0, y: 0 }, { x: 4, y: 3 }], false);
        expect(a.from).toEqual({ x: 0, y: 0 });
        expect(a.angle).toBeCloseTo(deg(Math.atan2(3, 4)), 6);
        expect(a.line).toBe('M 0 0 L 4 3');
    });
});

// ── P-2026-12-16-1112: create the fragments of a language in one step ───────

describe('P-2026-12-16-1112: Create fragments (R-OPS-55..60)', () => {
    const SEVEN = ['Program', 'While', 'If', 'Assign', 'Block', 'Break', 'Continue'];
    const viewOf = (text: string, m: typeof mm = mm3) => {
        const g = opsemFragmentsForView(text, m);
        if ('error' in g) throw new Error(g.error);
        return g;
    };
    const slotsOf = (fs: readonly OpsemFragment[]) => Object.fromEntries(fs.map(f => [f.cls,
        f.nodes.filter(n => n.kind === 'sub' || n.kind === 'block' || n.kind === 'place').map(n => n.key).sort()]));
    const createOp = (c: OpsemEditCtx) => opsemEditBarView(OPSEM_EDIT_IDLE, c).ops?.find(o => o.op === 'create-fragments');

    it('an empty semantics: the view offers the candidates, Stmt first; a text with control offers none', () => {
        const g = opsemFragmentsForView('', mm3);
        if (!('error' in g)) throw new Error('drawn');
        expect(g.scaffold?.candidates[0]).toBe('Stmt');
        expect(g.scaffold?.candidates).toContain('Decl');
        const bad = opsemFragmentsForView('control Stmt\ncontrol Stmt\n', mm3);
        expect('error' in bad && bad.scaffold).toBeFalsy();
    });

    it('acceptance 2 and 5: with Stmt, one replacement writes control, start Program p and the seven fragments; seven cards with the slots of tiny3.frag.opsem; undone in one step', () => {
        const p = opsemFragCreatePatch(specOf(''), mm3, 'Stmt')!;
        expect(p.plan).toEqual({
            control: 'Stmt', start: { cls: 'Program', binder: 'p' },
            fragments: SEVEN.map(cls => ({ cls, binder: cls === 'Block' ? 'b' : cls.charAt(0).toLowerCase() })),
        });
        expect(p.cls).toBe('Program');
        const reps = okReps(opsemEditPatchStep(p)('', specOf('')));
        expect(reps).toHaveLength(1);
        const out = apply('', { ok: true, replacements: reps });
        expect(out.startsWith('control Stmt\nstart Program p\n\n')).toBe(true);
        for (const c of SEVEN) expect(out.split(`fragment ${c} `).length - 1, c).toBe(1);
        const g = viewOf(out);
        expect(g.frags.fragments.map(f => f.cls)).toEqual(SEVEN);
        expect(g.unwired).toBeUndefined();
        expect(g.noStart).toBeUndefined();
        expect(slotsOf(g.frags.fragments)).toEqual(slotsOf(viewOf(FRAG3).frags.fragments));
        expect(g.frags.fragments.every(f => opsemFragCardMode(f, g.cards.get(f.cls)).kind === 'editable')).toBe(true);
        expect(g.cards.get('Assign')?.map(d => d.code)).toEqual(['fragment-no-step']);
        // Undo: the one replacement, reversed, gives back the text before it.
        const r = reps[0];
        expect(out.slice(0, r.start) + '' + out.slice(r.start + r.text.length)).toBe('');
        // Idempotent: on the new text the command is disabled, with its reason.
        expect(opsemFragCreatePatch(specOf(out), mm3)).toBeNull();
        expect(createOp(ctxOf(out, mm3))).toMatchObject({ disabled: true, title: 'Every control class and frame has a fragment or rules already' });
    });

    it('with control present: the bar creates every missing fragment at once and asks no class; the start too, with the binder of the frame', () => {
        const text = 'control Stmt\n\nfragment Program q {\n  initial -> q.body\n  final(q.body) -> done\n}\n';
        const c = { ...ctxOf(text, mm3), noStart: true };
        expect(opsemEditBarView(OPSEM_EDIT_IDLE, c).message).toContain(OPSEM_EDIT_NO_START_TEXT);
        const step = run(c, [act('create-fragments')]);
        expect(step.state).toBe(OPSEM_EDIT_IDLE);
        expect(step.patch).toEqual({ op: 'create-fragments', cls: 'While', plan: {
            start: { cls: 'Program', binder: 'q' }, fragments: SEVEN.slice(1).map(cls => ({ cls, binder: cls === 'Block' ? 'b' : cls.charAt(0).toLowerCase() })),
        } });
        const out = applyPatch(text, step.patch);
        expect(out.startsWith('control Stmt\nstart Program q\n')).toBe(true);
        expect(opsemEditPatchInserts(step.patch!)).toBe(false);
    });

    it('R-OPS-58: one control and no start keeps the view, the idle bar says so; a second control or start still blanks it', () => {
        const noStart = FRAG3.replace('start Program p\n', '');
        const g = viewOf(noStart);
        expect(g.noStart).toBe(true);
        const bar = opsemEditBarView(OPSEM_EDIT_IDLE, { ...ctxOf(noStart, mm3), noStart: g.noStart });
        expect(bar).toMatchObject({ tone: 'refusal', message: OPSEM_EDIT_NO_START_TEXT });
        expect('error' in opsemFragmentsForView(FRAG3.replace('start Program p\n', 'start Program p\nstart Program p\n'), mm3)).toBe(true);
        expect('error' in opsemFragmentsForView(noStart.replace('control Stmt\n', 'control Stmt\ncontrol Stmt\n'), mm3)).toBe(true);
        expect(viewOf(FRAG3).noStart).toBeUndefined();
    });

    it('acceptance 4 (R-OPS-60): a class Skip with no slot under Stmt is named in the idle bar; tiny2.opsem names nothing; a class covered by an ancestor is not named', () => {
        const ebnf = readFileSync(join(DIR3, 'tiny3.ebnf'), 'utf8');
        const withSkip = inverseEbnf(ebnf
            .replace('Continue  ::= "continue" ; (* extends Stmt *)', 'Continue  ::= "continue" ; (* extends Stmt *)\nSkip      ::= "skip" ; (* extends Stmt *)')
            .replace('| Break | Continue ;', '| Break | Continue | Skip ;')).metamodel;
        const g = viewOf(FRAG3, withSkip);
        expect(g.unwired).toEqual(['Skip']);
        const c = { ...ctxOf(FRAG3, withSkip), unwired: g.unwired };
        expect(opsemEditBarView(OPSEM_EDIT_IDLE, c).message).toBe('Skip has no fragment yet: Add fragment');
        expect(createOp(c)).toMatchObject({ disabled: false });
        expect(opsemFragCreatePatch(c.spec!, withSkip)?.plan).toEqual({ fragments: [{ cls: 'Skip', binder: 's' }] });
        // A semantics written wholly in rules names nothing.
        expect(viewOf(SEMANTICS, mm).unwired).toBeUndefined();
        // Skip under Break: the fragment of Break covers it, its rules are Skip's.
        const underBreak = inverseEbnf(ebnf
            .replace('Continue  ::= "continue" ; (* extends Stmt *)', 'Continue  ::= "continue" ; (* extends Stmt *)\nSkip      ::= "skip" ; (* extends Break *)')
            .replace('| Break | Continue ;', '| Break | Continue | Skip ;')).metamodel;
        const covered = viewOf(FRAG3, underBreak);
        expect(covered.frags.fragments.find(f => f.cls === 'Skip')?.rules.length).toBeGreaterThan(0);
        expect(covered.unwired).toBeUndefined();
    }, 60_000);
});

// ── P-2026-12-16-1318: a fragment card lists everything that is left to complete ──

describe('P-2026-12-16-1318: the to-complete list of a card under construction', () => {
    const viewOf = (text: string) => {
        const g = opsemFragmentsForView(text, mm3);
        if ('error' in g) throw new Error(g.error);
        return g;
    };
    const todoOf = (text: string): Record<string, string[]> => {
        const g = viewOf(text);
        return Object.fromEntries(g.frags.fragments.flatMap(f => {
            const mode = opsemFragCardMode(f, g.cards.get(f.cls));
            return mode.kind === 'editable' && mode.todo ? [[f.cls, mode.todo.map(t => t.text)]] : [];
        }));
    };
    const created = apply('', opsemEditPatchStep(opsemFragCreatePatch(specOf(''), mm3, 'Stmt')!)('', specOf('')));
    const step = (text: string, r: (t: string, s: OpsemSpec) => OpsemPatchResult): string => apply(text, r(text, specOf(text)));

    it('acceptance 2: after Create fragments with Stmt, each card lists initial, step, then its slots in class order', () => {
        expect(todoOf(created)).toEqual({
            Program: ['initial -> ...', 'final(p.body) -> ...'],
            While: ['w -> ...', 'final(w.body) -> ...'],
            If: ['i -> ...', 'final(i.then) -> ...', 'final(i.else) -> ...'],
            Assign: ['a -> ...'],
            Block: ['b -> ...', 'final(b.stmts) -> ...'],
            Break: ['b -> ...'],
            Continue: ['c -> ...'],
        });
        // The full message of each entry goes with it, for its title and accessible name.
        const g = viewOf(created);
        const program = g.frags.fragments.find(f => f.cls === 'Program')!;
        const mode = opsemFragCardMode(program, g.cards.get('Program'));
        expect(mode.kind === 'editable' && mode.todo?.map(t => t.message)).toEqual([
            "the frame p of Program has no initial arc: write 'initial -> ...'",
            "the slot p.body of Program has no wiring: write 'final(p.body) -> ...'",
        ]);
        // The Problems panel keeps the full messages, fragment-no-initial among them.
        expect(lintOpsem(created, mm3).diagnostics.some(d => d.code === 'fragment-no-initial')).toBe(true);
    });

    it('acceptance 3: each entry goes when its card operation is applied, the list with the last one', () => {
        let t = step(created, (x, s) => opsemPatchAddStep(x, s, 'While', 'w.body'));
        expect(todoOf(t).While).toEqual(['final(w.body) -> ...']);
        t = step(t, (x, s) => opsemPatchAddWiring(x, s, 'While', 'w.body', 'w'));
        expect(todoOf(t).While).toBeUndefined();
        const g = viewOf(t);
        expect(opsemFragCardMode(g.frags.fragments.find(f => f.cls === 'While')!, g.cards.get('While'))).toEqual({ kind: 'editable' });
        // The wiring before the initial arc: `initial -> p.body` with p.body unwired is a pass-through not read yet.
        t = step(t, (x, s) => opsemPatchAddWiring(x, s, 'Program', 'p.body', 'done'));
        expect(todoOf(t).Program).toEqual(['initial -> ...']);
        t = step(t, (x, s) => opsemPatchAddInitial(x, s, 'Program', 'p.body'));
        expect(todoOf(t).Program).toBeUndefined();
    });

    it('a card in error keeps its one error line and lists nothing; a complete semantics lists nothing', () => {
        const bad = created.replace(/fragment While w \{\n\}/, 'fragment While w {\n  w -> w.nope\n}');
        const g = viewOf(bad);
        const mode = opsemFragCardMode(g.frags.fragments.find(f => f.cls === 'While')!, g.cards.get('While'));
        expect(mode.kind).toBe('error');
        expect('todo' in mode).toBe(false);
        expect(todoOf(FRAG3)).toEqual({});
    });
});

// ── P-2026-12-16-1437: an arc into a list slot not wired yet keeps the card editable ──

describe('P-2026-12-16-1437: an arc into a list slot not wired yet', () => {
    const SEVEN = ['Program', 'While', 'If', 'Assign', 'Block', 'Break', 'Continue'];
    const viewOf = (text: string) => {
        const g = opsemFragmentsForView(text, mm3);
        if ('error' in g) throw new Error(g.error);
        return g;
    };
    const cardOf = (text: string, cls: string) => {
        const g = viewOf(text);
        const f = g.frags.fragments.find(x => x.cls === cls)!;
        return { f, mode: opsemFragCardMode(f, g.cards.get(cls)) };
    };
    const created = apply('', opsemEditPatchStep(opsemFragCreatePatch(specOf(''), mm3, 'Stmt')!)('', specOf('')));
    const step = (text: string, r: (t: string, s: OpsemSpec) => OpsemPatchResult): string => apply(text, r(text, specOf(text)));
    const arcsOf = (f: OpsemFragment) => edgesOf(fragmentLayout(f)).filter(e => !e.startsWith('I → self'));

    it('acceptance 1: `initial -> p.body` on Program and `b -> b.stmts` on Block leave the card editable, the arc to first, the wiring alone in the list', () => {
        const p = cardOf(step(created, (x, s) => opsemPatchAddInitial(x, s, 'Program', 'p.body')), 'Program');
        expect(p.mode).toMatchObject({ kind: 'editable', todo: [{ text: 'final(p.body) -> ...' }] });
        expect(p.f.edges.map(e => e.to)).toEqual([{ k: 'place', feature: 'body', place: 'first' }]);
        expect(arcsOf(p.f)).toEqual(['I → place:body:first [«non-empty»] rule']);
        const b = cardOf(step(created, (x, s) => opsemPatchAddStep(x, s, 'Block', 'b.stmts')), 'Block');
        expect(b.mode).toMatchObject({ kind: 'editable', todo: [{ text: 'final(b.stmts) -> ...' }] });
        expect(b.f.edges.map(e => e.to)).toEqual([{ k: 'place', feature: 'stmts', place: 'first' }]);
    });

    const gone0 = (t: string, spec: OpsemSpec, at: OpsemPatchAddress): string => apply(t, opsemPatchDelete(t, spec, at));

    it('acceptance 2: the arc just written is selected, retargeted and deleted from the card', () => {
        for (const [cls, write, to] of [
            ['Program', (x: string, s: OpsemSpec) => opsemPatchAddInitial(x, s, 'Program', 'p.body'), 'done'],
            ['Block', (x: string, s: OpsemSpec) => opsemPatchAddStep(x, s, 'Block', 'b.stmts'), 'b'],
        ] as const) {
            const t = step(created, write);
            const spec = specOf(t);
            const { f } = cardOf(t, cls);
            const key = opsemFragKeyOf(spec, f, { fragment: cls, item: 0 });
            expect(key, cls).not.toBeNull();
            expect(opsemFragSelectable(f).edges).toContain(key);
            const at = opsemFragAddress(spec, f, key!)!;
            expect(at).toEqual({ fragment: cls, item: 0 });
            const moved = apply(t, opsemPatchRetarget(t, spec, at, to));
            expect(itemTexts(moved, cls)).toEqual([cls === 'Program' ? 'initial -> done' : 'b -> b']);
            expect(cardOf(moved, cls).mode.kind, cls).toBe('editable');
            expect(cardOf(gone0(t, spec, at), cls).mode.kind, cls).toBe('editable');
            expect(itemTexts(gone0(t, spec, at), cls)).toEqual([]);
        }
    });

    it('acceptance 3: tiny3 completed from its cards in the order of the To complete lists, no card read-only on the way, ends at tiny3.frag.opsem', () => {
        const header = FRAG3.slice(FRAG3.indexOf('state Decl'), FRAG3.indexOf('fragment Program'));
        let t = created.replace('start Program p\n', `start Program p\n\n${header}`);
        const at = (cls: string, item: number, branch?: boolean): OpsemPatchAddress => ({ fragment: cls, item, ...(branch === undefined ? {} : { branch }) });
        const ops: ((x: string, s: OpsemSpec) => OpsemPatchResult)[] = [
            (x, s) => opsemPatchAddInitial(x, s, 'Program', 'p.body'),
            (x, s) => opsemPatchAddWiring(x, s, 'Program', 'p.body', 'done'),
            (x, s) => opsemPatchAddStep(x, s, 'While', 'w.body'),
            (x, s) => opsemPatchStepToTest(x, s, at('While', 0), 'eval(w.cond)'),
            (x, s) => opsemPatchRetarget(x, s, at('While', 0, false), 'final'),
            (x, s) => opsemPatchAddWiring(x, s, 'While', 'w.body', 'w'),
            (x, s) => opsemPatchAddStep(x, s, 'If', 'i.then'),
            (x, s) => opsemPatchStepToTest(x, s, at('If', 0), 'eval(i.cond)'),
            (x, s) => opsemPatchRetarget(x, s, at('If', 0, false), 'i.else'),
            (x, s) => opsemPatchAddWiring(x, s, 'If', 'i.then', 'final'),
            (x, s) => opsemPatchAddWiring(x, s, 'If', 'i.else', 'final'),
            (x, s) => opsemPatchAddStep(x, s, 'Assign', 'final', undefined, 'a.target.[value] := eval(a.value)'),
            (x, s) => opsemPatchAddStep(x, s, 'Block', 'b.stmts'),
            (x, s) => opsemPatchAddWiring(x, s, 'Block', 'b.stmts', 'final'),
            (x, s) => opsemPatchAddStep(x, s, 'Break', 'final'),
            (x, s) => opsemPatchRaise(x, s, at('Break', 0), 'break'),
            (x, s) => opsemPatchAddStep(x, s, 'Continue', 'final'),
            (x, s) => opsemPatchRaise(x, s, at('Continue', 0), 'continue'),
            (x, s) => opsemPatchAddCatch(x, s, 'While', 'break', 'w.body', 'final'),
            (x, s) => opsemPatchAddCatch(x, s, 'While', 'continue', 'w.body', 'w'),
        ];
        ops.forEach((op, n) => {
            t = step(t, op);
            const g = viewOf(t);
            const modes = g.frags.fragments.map(f => [f.cls, opsemFragCardMode(f, g.cards.get(f.cls)).kind]);
            expect(modes, `after op ${n}`).toEqual(SEVEN.map(c => [c, 'editable']));
        });
        expect(lintOpsem(t, mm3).diagnostics.filter(d => d.severity === 'error')).toEqual([]);
        // The fixture with its fragments in metamodel order and the binder of Block as Create fragments writes it.
        const frag = (cls: string) => FRAG3.slice(FRAG3.indexOf(`fragment ${cls} `)).replace(/\n\}\n[\s\S]*$/, '\n}\n');
        const expected = FRAG3.slice(0, FRAG3.indexOf('fragment Program')) + SEVEN.map(c => (c === 'Block' ? frag(c).replace(/\bk\b/g, 'b') : frag(c))).join('\n');
        const strip = (f: OpsemFragment) => ({
            cls: f.cls, binder: f.binder, nodes: f.nodes,
            edges: f.edges.map(({ span: _s, ...e }) => e), links: f.links.map(({ span: _s, via: _v, ...l }) => l),
            rules: f.rules.map(r => r.rule), unsupported: f.unsupported,
        });
        expect(viewOf(t).frags.fragments.map(strip)).toEqual(viewOf(expected).frags.fragments.map(strip));
        expect(viewOf(t).cards.size).toBe(0);
    });
});

// ── P-2026-12-16-1457: a step to final before any slot is wired ──

describe('P-2026-12-16-1457: every first edit after Create fragments keeps every card editable', () => {
    const created = apply('', opsemEditPatchStep(opsemFragCreatePatch(specOf(''), mm3, 'Stmt')!)('', specOf('')));
    const modesOf = (text: string): [string, string][] => {
        const g = opsemFragmentsForView(text, mm3);
        if ('error' in g) throw new Error(g.error);
        return g.frags.fragments.map(f => [f.cls, opsemFragCardMode(f, g.cards.get(f.cls)).kind]);
    };
    /** Every pick the edit bar offers on the fresh text: each selectable part of each card, each enabled op, each target. */
    const firstEdits = (): { what: string; patch: OpsemEditPatch }[] => {
        const ctx = ctxOf(created, mm3);
        const out: { what: string; patch: OpsemEditPatch }[] = [];
        for (const f of ctx.fragments) {
            for (const k of opsemFragSelectable(f, ctx.spec!).nodes) {
                const selected = run(ctx, [click(f.cls, k)]).state;
                for (const o of opsemEditBarView(selected, ctx).ops ?? []) {
                    if (o.disabled) continue;
                    const picking = run(ctx, [act(o.op)], selected).state;
                    const cands = opsemFragCandidates(ctx.frags!, f, mm3);
                    for (const t of [...cands.targets.map(c => c.target), ...cands.other]) {
                        const p = run(ctx, [{ t: 'target', target: t }], picking).patch;
                        if (p) out.push({ what: `${f.cls} ${k} ${o.op} ${t}`, patch: p });
                    }
                }
            }
        }
        return out;
    };

    it('acceptance 1: each single operation of the bar, alone on the fresh text, leaves no card in error or unsupported', () => {
        const edits = firstEdits();
        // The enumeration reaches the edits the prompt names.
        for (const w of ['Assign self add-step final', 'Break self add-step final', 'If sub:then wire final', 'Program I start p.body', 'Block self add-step b.stmts']) {
            expect(edits.map(e => e.what), w).toContain(w);
        }
        const bad = edits.flatMap(e => {
            const ms = modesOf(applyPatch(created, e.patch)).filter(([, m]) => m !== 'editable');
            return ms.length > 0 ? [`${e.what}: ${ms.map(([c, m]) => `${c} ${m}`).join(', ')}`] : [];
        });
        // The exceptions, each with its reason: a list slot wired to itself, `final(x.f) -> x.f`, leaves its empty list
        // passing through to a list, the case R-OPS-63 keeps not read; the other cards stay editable.
        // P-2026-12-18-1555: a list is one node, no `first` place: one exception per list (was two, block and first).
        expect(bad).toEqual(['Program block:body wire p.body: Program error', 'Block block:stmts wire b.stmts: Block error']);
        for (const [cls, slot] of [['Program', 'p.body'], ['Block', 'b.stmts']] as const) {
            const t = apply(created, opsemPatchAddWiring(created, specOf(created), cls, slot, slot));
            const g = opsemFragmentsForView(t, mm3);
            if ('error' in g) throw new Error(g.error);
            expect(g.frags.fragments.find(f => f.cls === cls)?.unsupported?.[0], cls).toBe(
                `the empty ${slot} passes through to a target that is itself a list or none: not read yet`);
        }
    }, 120_000);

    it('the second edits of the same trap: Raise on `b -> final` and `c -> final`, a test with a branch to final; every card stays editable', () => {
        const at = (cls: string, item: number, branch?: boolean): OpsemPatchAddress => ({ fragment: cls, item, ...(branch === undefined ? {} : { branch }) });
        const seqs: [string, ((x: string, s: OpsemSpec) => OpsemPatchResult)[]][] = [
            ['b -> break', [(x, s) => opsemPatchAddStep(x, s, 'Break', 'final'), (x, s) => opsemPatchRaise(x, s, at('Break', 0), 'break')]],
            ['c -> continue', [(x, s) => opsemPatchAddStep(x, s, 'Continue', 'final'), (x, s) => opsemPatchRaise(x, s, at('Continue', 0), 'continue')]],
            ['w -> test, false to final', [
                (x, s) => opsemPatchAddStep(x, s, 'While', 'w.body'), (x, s) => opsemPatchStepToTest(x, s, at('While', 0), 'eval(w.cond)'),
                (x, s) => opsemPatchRetarget(x, s, at('While', 0, false), 'final')]],
            ['i -> test, both to final', [(x, s) => opsemPatchAddStep(x, s, 'If', 'final'), (x, s) => opsemPatchStepToTest(x, s, at('If', 0), 'eval(i.cond)')]],
        ];
        for (const [what, ops] of seqs) {
            let t = created;
            for (const op of ops) {
                t = apply(t, op(t, specOf(t)));
                expect(modesOf(t).filter(([, m]) => m !== 'editable'), what).toEqual([]);
            }
        }
    });

    it('acceptance 4: tiny3 completed in three orders of the cards, never a read-only card, the same text at the end', () => {
        const header = FRAG3.slice(FRAG3.indexOf('state Decl'), FRAG3.indexOf('fragment Program'));
        const at = (cls: string, item: number, branch?: boolean): OpsemPatchAddress => ({ fragment: cls, item, ...(branch === undefined ? {} : { branch }) });
        type Op = (x: string, s: OpsemSpec) => OpsemPatchResult;
        const card: Record<string, Op[]> = {
            Program: [(x, s) => opsemPatchAddInitial(x, s, 'Program', 'p.body'), (x, s) => opsemPatchAddWiring(x, s, 'Program', 'p.body', 'done')],
            While: [
                (x, s) => opsemPatchAddStep(x, s, 'While', 'w.body'), (x, s) => opsemPatchStepToTest(x, s, at('While', 0), 'eval(w.cond)'),
                (x, s) => opsemPatchRetarget(x, s, at('While', 0, false), 'final'), (x, s) => opsemPatchAddWiring(x, s, 'While', 'w.body', 'w'),
            ],
            If: [
                (x, s) => opsemPatchAddStep(x, s, 'If', 'i.then'), (x, s) => opsemPatchStepToTest(x, s, at('If', 0), 'eval(i.cond)'),
                (x, s) => opsemPatchRetarget(x, s, at('If', 0, false), 'i.else'),
                (x, s) => opsemPatchAddWiring(x, s, 'If', 'i.then', 'final'), (x, s) => opsemPatchAddWiring(x, s, 'If', 'i.else', 'final'),
            ],
            Assign: [(x, s) => opsemPatchAddStep(x, s, 'Assign', 'final', undefined, 'a.target.[value] := eval(a.value)')],
            Block: [(x, s) => opsemPatchAddStep(x, s, 'Block', 'b.stmts'), (x, s) => opsemPatchAddWiring(x, s, 'Block', 'b.stmts', 'final')],
            Break: [(x, s) => opsemPatchAddStep(x, s, 'Break', 'final'), (x, s) => opsemPatchRaise(x, s, at('Break', 0), 'break')],
            Continue: [(x, s) => opsemPatchAddStep(x, s, 'Continue', 'final'), (x, s) => opsemPatchRaise(x, s, at('Continue', 0), 'continue')],
        };
        // The catches of While need the exits raised: they close every order.
        const catches: Op[] = [
            (x, s) => opsemPatchAddCatch(x, s, 'While', 'break', 'w.body', 'final'),
            (x, s) => opsemPatchAddCatch(x, s, 'While', 'continue', 'w.body', 'w'),
        ];
        const SEVEN = ['Program', 'While', 'If', 'Assign', 'Block', 'Break', 'Continue'];
        const orders = { listed: SEVEN, reversed: [...SEVEN].reverse(), leavesFirst: ['Assign', 'Break', 'Continue', 'Block', 'If', 'While', 'Program'] };
        const ends = Object.entries(orders).map(([name, order]) => {
            let t = created.replace('start Program p\n', `start Program p\n\n${header}`);
            [...order.flatMap(c => card[c]), ...catches].forEach((op, n) => {
                t = apply(t, op(t, specOf(t)));
                expect(modesOf(t).filter(([, m]) => m !== 'editable'), `${name}, after op ${n}`).toEqual([]);
            });
            expect(lintOpsem(t, mm3).diagnostics.filter(d => d.severity === 'error'), name).toEqual([]);
            return t;
        });
        expect(ends[1]).toBe(ends[0]);
        expect(ends[2]).toBe(ends[0]);
    }, 120_000);

    it('acceptance 2: `a -> final` alone does not compile, and the diagnostics name the unwired slots', () => {
        const t = apply(created, opsemPatchAddStep(created, specOf(created), 'Assign', 'final'));
        expect(itemTexts(t, 'Assign')).toEqual(['a -> final']);
        const ds = lintOpsem(t, mm3).diagnostics;
        expect(ds.some(d => d.code === 'unknown-name')).toBe(false);
        expect(ds.filter(d => d.code === 'fragment-unwired').map(d => d.todo)).toEqual([
            'final(p.body) -> ...', 'final(w.body) -> ...', 'final(i.then) -> ...', 'final(i.else) -> ...', 'final(b.stmts) -> ...',
        ]);
    });
});
