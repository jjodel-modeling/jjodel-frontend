/**
 * P-2026-12-16-2202: the explicit choice on an optional slot, `x.f ?? T`, in the views and the edit bar. On Pascal-0
 * (`If.else` is 0..1): the fragment draws the choice as a node of its own beside the test, two exits, the one to the
 * fallback labelled `null` and the one to `x.f` unlabelled (Alfonso 2026-12-17 13:49); the Model view keeps one of them per object; the bar writes, replaces and removes the fallback in one patch;
 * Create fragments then the bar give a card whose To complete names `i.else ?? ...` and that compiles once it is written.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf, namedIds } from '../../ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../annotations';
import { deriveBaseGrammar } from '../../baseGrammar';
import { deriveConcreteGrammar } from '../../concreteGrammar';
import { styleOf } from '../../style';
import { parseText } from '../../parser';
import { compileOpsem, lintOpsem } from '../../../../model/opsem/opsemCompile';
import { opsemCompose, opsemFragments } from '../../../../model/opsem/opsemFragments';
import { opsemGraph } from '../../../../model/opsem/opsemGraph';
import { parseOpsem } from '../../../../model/opsem/opsemParse';
import {
    opsemPatchAddStep, opsemPatchAddWiring, opsemPatchApply, opsemPatchRetarget, opsemPatchSetFallback, opsemPatchStepToTest,
} from '../../../../model/opsem/opsemPatch';
import type { OpsemPatchResult } from '../../../../model/opsem/opsemPatch';
import {
    fragmentLayout, fragNodeClass, OPSEM_EDIT_IDLE, opsemEditBarView, opsemEditPatchStep, opsemEditReduce, opsemFragCardMode,
    opsemFragArcOfLine, opsemFragCreatePatch, opsemFragKeyOf, opsemFragmentsForView, opsemFragSelectable,
} from '../opsemFragLayout';
import type { OpsemEditCtx, OpsemEditEvent, OpsemEditState } from '../opsemFragLayout';

const DIR = join(__dirname, '..', '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures', 'pascal0');
const file = (name: string): string => readFileSync(join(DIR, name), 'utf8');
const SEMANTICS = file('pascal0.frag.opsem');
const inv = inverseEbnf(file('pascal0.ebnf'));
const mm = inv.metamodel;
const resolved = resolveAnnotations(inv.record, namedIds(mm), mm);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(mm), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
const objectsOf = (name: string) => {
    const r = parseText(file(name), grammar);
    if (r.errors.length) throw new Error(JSON.stringify(r.errors));
    return r.objects;
};

const ALONE = SEMANTICS.replace('false -> i.else ?? final', 'false -> i.else');
const IF_FRAGMENT = `fragment If i {
  i -> test eval(i.cond) {
    true  -> i.then
    false -> i.else ?? final
  }
  final(i.then) -> final
  final(i.else) -> final
}
`;

const specOf = (text: string) => parseOpsem(text).spec;
const apply = (text: string, r: OpsemPatchResult): string => {
    if (!r.ok) throw new Error(r.reason);
    const out = opsemPatchApply(text, r.replacements);
    if (!out.ok) throw new Error(out.reason);
    return out.text;
};
const ctxOf = (text: string): OpsemEditCtx => {
    const g = opsemFragmentsForView(text, mm);
    if ('error' in g) throw new Error(g.error);
    return { text, spec: g.spec ?? null, fragments: g.frags.fragments, cards: g.cards, locked: null, frags: g.frags, mm };
};
const run = (ctx: OpsemEditCtx, evs: readonly OpsemEditEvent[], from: OpsemEditState = OPSEM_EDIT_IDLE) =>
    evs.reduce((acc, ev) => opsemEditReduce(acc.state, ev, ctx), { state: from } as ReturnType<typeof opsemEditReduce>);
const click = (card: string, key: string): OpsemEditEvent => ({ t: 'click', card, key });
const ifOf = (ctx: OpsemEditCtx) => ctx.fragments.find(f => f.cls === 'If')!;
/** The arc of the false branch of the If test. */
const falseKey = (ctx: OpsemEditCtx): string => {
    const at = { fragment: 'If', item: 0, branch: false };
    return opsemFragKeyOf(ctx.spec!, ifOf(ctx), at)!;
};

describe('the fragment view of x.f ?? T (P-2026-12-16-2202)', () => {
    const frags = opsemFragments(specOf(SEMANTICS), mm, SEMANTICS)!;
    const f = frags.fragments.find(x => x.cls === 'If')!;

    it('the If card draws the test and, beside it, the choice on else, with no problem', () => {
        expect(f.unsupported ?? []).toEqual([]);
        const choices = f.nodes.filter(n => n.kind === 'choice');
        expect(choices).toHaveLength(1);
        expect(choices[0].label).toBe('i.else ?');
        // The false branch: one edge to else present, one to the final when else is null, both through the choice.
        const viaChoice = f.edges.filter(e => e.alt?.choice === choices[0].key);
        expect(viaChoice.map(e => [e.to.k, e.alt!.empty])).toEqual([['sub', false], ['exit', true]]);
        expect(viaChoice.every(e => e.test?.branch === false)).toBe(true);
    });

    it('the layout: the false branch goes into the choice, which leaves unlabelled to else and `null` to the final', () => {
        const l = fragmentLayout(f, t => t.length * 7);
        const key = f.nodes.find(n => n.kind === 'choice')!.key;
        expect(l.kinds.get(key)).toBe('choice');
        const into = l.input.edges.filter(e => e.to === key);
        expect(into).toHaveLength(1);
        expect(into[0].from).toMatch(/^test:/);
        const out = l.input.edges.filter(e => e.from === key).map(e => [e.key, e.to, e.lines.map(x => x.text).join(' ')]);
        expect(out).toEqual([
            [expect.stringMatching(new RegExp(`^link:${key}:\\d+$`)), 'sub:else', ''],
            [expect.stringMatching(new RegExp(`^link:${key}:\\d+$`)), expect.stringMatching(/^exit/), 'null'],
        ]);
        // No label on the exit to else: dagre reserves no space for it.
        expect(l.input.edges.find(e => e.from === key && e.to === 'sub:else')!.lines).toEqual([]);
        // The choice is no test: a class of its own (the test's border is dashed, the choice's solid).
        expect(fragNodeClass('choice')).toBe('opsem-graph__choice');
        expect(fragNodeClass('choice')).not.toContain('opsem-graph__test');
    });

    it('every exit of the choice, the unlabelled one too, selects the false-branch arc (mutant: no arc of the line)', () => {
        const ctx = ctxOf(SEMANTICS);
        const g = ifOf(ctx);
        const arc = falseKey(ctx);
        const exits = fragmentLayout(g, t => t.length * 7).input.edges.filter(e => e.key.startsWith('link:choice:'));
        expect(exits).toHaveLength(2);
        expect(exits.filter(e => e.lines.length === 0)).toHaveLength(1);
        for (const e of exits) {
            expect([e.key, opsemFragArcOfLine(e.key)]).toEqual([e.key, arc]);
            expect(opsemFragSelectable(g, ctx.spec!).edges).toContain(opsemFragArcOfLine(e.key));
        }
        expect(run(ctx, [click('If', arc)]).state.selected).toMatchObject({ card: 'If', key: arc });
    });

    it('the Model view keeps, per If, the exit its else takes, as the compiled program does (mutant: both kept)', () => {
        for (const name of ['nearest.pas', 'guarded.pas']) {
            const objects = objectsOf(name);
            const compiled = compileOpsem(SEMANTICS, mm, objects);
            if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics));
            const graph = opsemGraph(compiled, specOf(SEMANTICS), SEMANTICS)!;
            const composed = opsemCompose(frags, mm, objects);
            if ('error' in composed) throw new Error(composed.error);
            const set = (xs: readonly string[]) => [...new Set(xs)].sort();
            expect([name, set(composed.composition.edges.map(e => `${e.id} ${e.from} → ${e.to}`))])
                .toEqual([name, set(graph.edges.map(e => `${e.id} ${e.from} → ${e.to}`))]);
        }
    });
});

describe('the error, its fix, and the edit bar on the fallback (P-2026-12-16-2202)', () => {
    it('without the fallback the If card stays editable and its To complete names i.else ?? ...', () => {
        const ctx = ctxOf(ALONE);
        const mode = opsemFragCardMode(ifOf(ctx), ctx.cards.get('If'));
        expect(mode).toMatchObject({ kind: 'editable', todo: [{ text: 'i.else ?? ...' }] });
        // The other cards are untouched.
        for (const g of ctx.fragments.filter(x => x.cls !== 'If')) expect([g.cls, ctx.cards.get(g.cls) ?? []]).toEqual([g.cls, []]);
    });

    it('Fallback on the false branch: F opens an empty box; Enter writes the fix, one patch, the text of the prompt', () => {
        const ctx = ctxOf(ALONE);
        const k = falseKey(ctx);
        const sel = run(ctx, [click('If', k)]).state;
        expect(opsemEditBarView(sel, ctx).ops?.map(o => o.op)).toContain('fallback');
        const open = run(ctx, [{ t: 'key', key: 'f', inBox: false }], sel).state;
        expect(open.box).toEqual({ op: 'fallback', card: 'If', key: null, text: '' });
        expect(opsemEditBarView(open, ctx).box).toMatchObject({ op: 'fallback', where: 'bar', label: 'Fallback' });
        const step = run(ctx, [{ t: 'box-apply', text: ' final ' }], open);
        expect(step.patch).toEqual({ op: 'fallback', at: { fragment: 'If', item: 0, branch: false }, fallback: 'final' });
        const r = opsemEditPatchStep(step.patch!)(ALONE, specOf(ALONE));
        // One replacement: one undo step of the editor.
        expect(r.ok && r.replacements.length).toBe(1);
        const fixed = apply(ALONE, r);
        expect(fixed).toBe(SEMANTICS);
        expect(lintOpsem(fixed, mm).diagnostics).toEqual([]);
    });

    it('the box opens on the fallback written; a new one replaces it; empty removes it and the error comes back', () => {
        const ctx = ctxOf(SEMANTICS);
        const k = falseKey(ctx);
        const open = run(ctx, [click('If', k), { t: 'action', op: 'fallback' }]).state;
        expect(open.box?.text).toBe('final');
        const replaced = apply(SEMANTICS, opsemEditPatchStep(run(ctx, [{ t: 'box-apply', text: 'i.then' }], open).patch!)(SEMANTICS, specOf(SEMANTICS)));
        expect(replaced).toBe(SEMANTICS.replace('i.else ?? final', 'i.else ?? i.then'));
        const removed = apply(SEMANTICS, opsemEditPatchStep(run(ctx, [{ t: 'box-apply', text: '' }], open).patch!)(SEMANTICS, specOf(SEMANTICS)));
        expect(removed).toBe(ALONE);
        expect(lintOpsem(removed, mm).diagnostics.map(d => d.code)).toEqual(['fragment-optional']);
        expect(opsemFragCardMode(ifOf(ctxOf(removed)), ctxOf(removed).cards.get('If')).kind).toBe('editable');
    });

    it('not offered on the true branch: then is required; nor on a step to a slot of no bounds', () => {
        const ctx = ctxOf(ALONE);
        const k = opsemFragKeyOf(ctx.spec!, ifOf(ctx), { fragment: 'If', item: 0, branch: true })!;
        expect(opsemEditBarView(run(ctx, [click('If', k)]).state, ctx).ops?.map(o => o.op)).not.toContain('fallback');
    });

    it('the patch refuses a target that is no slot, and the removal of a fallback that is not there', () => {
        const at = { fragment: 'If', item: 0, branch: true };
        const notSlot = SEMANTICS.replace('true  -> i.then', 'true  -> final');
        expect(opsemPatchSetFallback(notSlot, specOf(notSlot), at, 'final')).toMatchObject({ ok: false, reason: expect.stringMatching(/no slot/) });
        expect(opsemPatchSetFallback(SEMANTICS, specOf(SEMANTICS), at, undefined)).toMatchObject({ ok: false, reason: expect.stringMatching(/no fallback/) });
        expect(opsemPatchSetFallback(SEMANTICS, specOf(SEMANTICS), at, 'i.')).toMatchObject({ ok: false });
    });
});

describe('Create fragments on Pascal-0, then the bar (acceptance 3, P-2026-12-16-2202)', () => {
    it('the empty If card, a test and its wirings from the bar, To complete i.else ?? ..., the fallback completes it, it compiles', () => {
        expect(SEMANTICS).toContain(IF_FRAGMENT);
        const without = SEMANTICS.replace(IF_FRAGMENT, '');
        const create = opsemFragCreatePatch(specOf(without), mm)!;
        expect(create.plan.fragments).toEqual([{ cls: 'If', binder: 'i' }]);
        let t = apply(without, opsemEditPatchStep(create)(without, specOf(without)));
        t = apply(t, opsemPatchAddStep(t, specOf(t), 'If', 'i.then'));
        t = apply(t, opsemPatchStepToTest(t, specOf(t), { fragment: 'If', item: 0 }, 'eval(i.cond)'));
        t = apply(t, opsemPatchRetarget(t, specOf(t), { fragment: 'If', item: 0, branch: false }, 'i.else'));
        t = apply(t, opsemPatchAddWiring(t, specOf(t), 'If', 'i.then', 'final'));
        t = apply(t, opsemPatchAddWiring(t, specOf(t), 'If', 'i.else', 'final'));
        const ctx = ctxOf(t);
        const mode = opsemFragCardMode(ifOf(ctx), ctx.cards.get('If'));
        expect(mode.kind === 'editable' && mode.todo?.map(x => x.text)).toEqual(['i.else ?? ...']);
        const step = run(ctx, [click('If', falseKey(ctx)), { t: 'key', key: 'f', inBox: false }, { t: 'box-apply', text: 'final' }]);
        const done = apply(t, opsemEditPatchStep(step.patch!)(t, specOf(t)));
        expect(lintOpsem(done, mm).diagnostics).toEqual([]);
        expect(done).toContain('false -> i.else ?? final');
        const c = compileOpsem(done, mm, objectsOf('nearest.pas'));
        expect(c.ok).toBe(true);
    });
});

describe('the new findings fire on no existing fixture (acceptance 2, P-2026-12-16-2202)', () => {
    it('the nine .opsem fixtures (the discovery said eight), each over its own grammar: no fragment-optional, no fallback finding', () => {
        const root = join(DIR, '..');
        const seen: string[] = [];
        for (const dir of readdirSync(root)) {
            const texts = readdirSync(join(root, dir)).filter(n => n.endsWith('.opsem'));
            if (texts.length === 0) continue;
            const m = inverseEbnf(readFileSync(join(root, dir, `${dir}.ebnf`), 'utf8')).metamodel;
            for (const name of texts) {
                seen.push(name);
                const codes = lintOpsem(readFileSync(join(root, dir, name), 'utf8'), m).diagnostics.map(d => d.code);
                expect([name, codes.filter(c => c.startsWith('fragment-optional') || c.startsWith('fragment-fallback'))]).toEqual([name, []]);
            }
        }
        expect(seen).toHaveLength(9);
    }, 60_000);
});

// ── P-2026-12-18-0815: the rules form says where to go when else is empty, and the card draws it ─────────────

describe('the rules form of If draws the else of its case (P-2026-12-18-0815)', () => {
    const IF_RULES = `rule If i: pc = i &  eval(i.cond) -> pc := initial(i.then)
rule If i: pc = i & !eval(i.cond) -> pc := case i.else of Stmt s: initial(s) ; else: final(i)
attr final(If i . then s) = final(i)
attr final(If i . else s) = final(i)
`;
    const rulesWith = (falseTarget: string): string => SEMANTICS.replace(IF_FRAGMENT, IF_RULES.replace('case i.else of Stmt s: initial(s) ; else: final(i)', falseTarget));
    const RULES = rulesWith('case i.else of Stmt s: initial(s) ; else: final(i)');
    const ifCard = (text: string, metamodel = mm) => opsemFragments(specOf(text), metamodel, text)!.fragments.find(x => x.cls === 'If')!;
    const show = (e: { k: string; feature?: string; attr?: string; text?: string }): string =>
        e.k === 'sub' ? `${e.feature}` : e.k === 'exit' ? `${e.attr}` : e.k === 'ghost' ? `ghost ${e.text}` : e.k;
    /** The card up to the ids: the nodes by kind and label, each arc with its alternative and whether it goes through a choice. */
    const card = (f: ReturnType<typeof ifCard>) => ({
        nodes: f.nodes.map(n => `${n.kind} ${n.label}`),
        edges: f.edges.map(e => `r${e.rule} ${show(e.from)} -> ${show(e.to)} [${e.guard}]${e.alt ? ` ${e.alt.feature} ${e.alt.empty ? 'null' : 'present'}${e.alt.choice ? ' via choice' : ''}` : ''}`),
        links: f.links.map(l => `${l.attr} ${show(l.from)} -> ${show(l.to)}${l.alt ? ` ${l.alt.feature}` : ''}`),
    });
    const PROGRAMS = ['nearest.pas', 'guarded.pas', 'goldbach.pas', 'edge.pas', 'divzero.pas', 'overflow.pas'];
    const set = (xs: readonly string[]) => [...new Set(xs)].sort();
    /** The fragments of `text` composed on the program, and the Model view of the compiled program; `null` with no program. */
    const views = (text: string, name: string) => {
        const objects = objectsOf(name);
        const compiled = compileOpsem(text, mm, objects);
        if (!compiled.ok) return null;
        const graph = opsemGraph(compiled, specOf(text), text)!;
        const composed = opsemCompose(opsemFragments(specOf(text), mm, text)!, mm, objects);
        if ('error' in composed) throw new Error(`${name}: ${composed.error}`);
        const c = composed.composition;
        return {
            composed: { start: c.start, edges: set(c.edges.map(e => `r${e.rule} ${e.id} ${e.from} → ${e.to}`)), links: set(c.links.map(l => `${l.attr} ${l.from} → ${l.to}`)) },
            graph: { start: graph.start, edges: set(graph.edges.map(e => `r${e.rule} ${e.id} ${e.from} → ${e.to}`)), links: set(graph.links.map(l => `${l.attr} ${l.from} → ${l.to}`)) },
        };
    };

    it('the same card as the fragment form up to the ids: else present, and the final when it is null, through a choice', () => {
        expect(lintOpsem(RULES, mm).diagnostics).toEqual([]);
        const rules = ifCard(RULES);
        expect(rules.written ?? false).toBe(false);
        expect(card(rules)).toEqual(card(ifCard(SEMANTICS)));
        expect(card(rules).edges).toEqual([
            'r2 self -> then [eval(i.cond)]',
            'r3 self -> else [!eval(i.cond)] else present via choice',
            'r3 self -> final [!eval(i.cond)] else null via choice',
        ]);
        // One choice node, labelled as the fragment's, and the two arcs of rule 3 go through it.
        const choice = rules.nodes.filter(n => n.kind === 'choice');
        expect(choice.map(n => n.label)).toEqual(['i.else ?']);
        expect(rules.edges.filter(e => e.alt?.choice === choice[0].key)).toHaveLength(2);
        // The layout draws it as it draws the fragment's: the exit to the final labelled `null`, the one to else bare.
        const out = fragmentLayout(rules, t => t.length * 7).input.edges.filter(e => e.from === choice[0].key);
        expect(out.map(e => [e.to, e.lines.map(x => x.text).join(' ')])).toEqual([['sub:else', ''], ['exit:final', 'null']]);
    });

    it('a nested case: in the else of the outer one, and the optional slot under an outer case on i', () => {
        const inElse = ifCard(rulesWith('case i.else of Stmt s: initial(s) ; else: case i.then of Stmt t: initial(t) ; else: final(i)'));
        expect(card(inElse).edges.slice(1)).toEqual([
            'r3 self -> else [!eval(i.cond)] else present via choice',
            'r3 self -> then [!eval(i.cond)] else null via choice',
        ]);
        const under = ifCard(rulesWith('case i of If j: case j.else of Stmt s: initial(s) ; else: final(j)'));
        expect(card(under).edges.slice(1)).toEqual(card(ifCard(RULES)).edges.slice(1));
        // Two optional sides in one value are no single choice: a ghost, never a guess (R-OPS-23).
        const two = ifCard(rulesWith('case i.else of Stmt s: case i.else of Stmt t: initial(t) ; else: final(i) ; else: final(i)'));
        expect(card(two).edges.slice(1).every(e => e.includes('ghost'))).toBe(true);
    });

    it('a case with no else: the null side names no way (the compiler stops there), the arm is drawn as today', () => {
        const text = rulesWith('case i.else of Stmt s: initial(s)');
        const f = ifCard(text);
        expect(f.nodes.some(n => n.kind === 'choice')).toBe(false);
        expect(card(f).edges.slice(1)).toEqual(['r3 self -> else [!eval(i.cond)]']);
        // On guarded.pas, which has no else, no program: the compiler stops at the case.
        expect(views(text, 'guarded.pas')).toBeNull();
    });

    it('a required slot and a metamodel with no bounds stay as today: no choice, the arm alone', () => {
        const req = ifCard(rulesWith('case i.then of Stmt s: initial(s) ; else: final(i)'));
        expect(req.nodes.some(n => n.kind === 'choice')).toBe(false);
        expect(card(req).edges.slice(1)).toEqual(['r3 self -> then [!eval(i.cond)]']);
        const strip = <T extends { lower?: number; upper?: number }>(x: T): T => { const { lower: _l, upper: _u, ...rest } = x; return rest as T; };
        const bare = { ...mm, classes: mm.classes.map(c => ({ ...c, attributes: c.attributes?.map(strip), references: c.references?.map(strip) })) };
        const f = ifCard(RULES, bare);
        expect(f.nodes.some(n => n.kind === 'choice')).toBe(false);
        expect(card(f).edges.slice(1)).toEqual(['r3 self -> else [!eval(i.cond)]']);
    });

    it('R-OPS-22: on the six programs, with and without else, each form composes as its Model view, and as the fragment where it says the same', () => {
        // The first two say what the fragment does; the third sends a null else to then, a semantics of its own.
        const forms: [string, boolean][] = [
            [RULES, true],
            [rulesWith('case i of If j: case j.else of Stmt s: initial(s) ; else: final(j)'), true],
            [rulesWith('case i.else of Stmt s: initial(s) ; else: case i.then of Stmt t: initial(t) ; else: final(i)'), false],
        ];
        const withElse = PROGRAMS.filter(p => objectsOf(p).some(o => o.cls === 'If' && o.slots.else !== undefined));
        const without = PROGRAMS.filter(p => objectsOf(p).some(o => o.cls === 'If' && o.slots.else === undefined));
        expect(withElse.length).toBeGreaterThan(0);
        expect(without.length).toBeGreaterThan(0);
        const agree: string[] = [];
        for (const p of PROGRAMS) {
            const frag = views(SEMANTICS, p)!;
            // Where the fragment form composes as its Model view each rules form must too. Not on a program with a For,
            // which differs before this change (goldbach.pas: rule 10 of the For leaves s_t23 composed, null in the graph).
            const same = JSON.stringify(frag.composed) === JSON.stringify(frag.graph);
            if (same) agree.push(p);
            for (const [text, asFragment] of forms) {
                const v = views(text, p)!;
                if (asFragment) expect([p, v.composed]).toEqual([p, frag.composed]);
                else if (withElse.includes(p)) expect([p, v.composed]).not.toEqual([p, frag.composed]);
                if (same) expect([p, v.composed]).toEqual([p, v.graph]);
            }
        }
        // edge.pas and goldbach.pas hold a For, whose composition differs from the graph before this change.
        expect(agree).toEqual(['nearest.pas', 'guarded.pas', 'divzero.pas', 'overflow.pas']);
    }, 120_000);
});
