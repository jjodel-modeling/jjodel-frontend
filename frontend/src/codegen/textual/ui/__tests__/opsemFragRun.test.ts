/**
 * P-2026-12-19-1342 (R-OPS-79): the run inside the fragments, on the Pascal-0 fixtures. The program of `run.html` at
 * step 3 gives its four constructs, the current node, `2 of 2` and the arcs taken; goldbach, stepped from 0 to the end,
 * gives at every step one current node, on each card a simple path from the initial to the node of the card, and the
 * innermost construct the statement the Text tab marks. A step back gives what the step forward gave at that index.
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
import { printTextModel } from '../../printer';
import type { TextObject } from '../../metamodel';
import { compileOpsem } from '../../../../model/opsem/opsemCompile';
import type { OpsemTrace } from '../../../../model/opsem/opsemCompile';
import type { OpsemFragment } from '../../../../model/opsem/opsemFragments';
import { olNucleus } from '../../../../model/objectLayer/olNucleus';
import type { OlFreeVariable } from '../../../../model/objectLayer/olNucleus';
import type { SimValue } from '../../../../model/simulation/netTypes';
import { opsemFragmentsOf } from '../opsemFragLayout';
import { opsemFragDrawing } from '../opsemFragDraw';
import { opsemFragRun, opsemFragRunClip, opsemFragRunPathText, opsemFragRunWindow } from '../opsemFragRun';
import type { FragRun, FragRunDrawing, FragRunInput } from '../opsemFragRun';

const DIR = join(__dirname, '../../../../model/opsem/__tests__/fixtures/pascal0');
const read = (name: string): string => readFileSync(join(DIR, name), 'utf8');
const inv = inverseEbnf(read('pascal0.ebnf'));
const mm = inv.metamodel;
const resolved = resolveAnnotations(inv.record, namedIds(mm), mm);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(mm), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
const SEMANTICS = read('pascal0.frag.opsem');
const built = opsemFragmentsOf(SEMANTICS, mm);
if ('error' in built) throw new Error(built.error);
const FRAGMENTS = built.frags.fragments;
const drawings = new Map<OpsemFragment, FragRunDrawing>();
const drawingOf = (f: OpsemFragment): FragRunDrawing => {
    let d = drawings.get(f);
    if (!d) { d = opsemFragDrawing(f, { mm, text: SEMANTICS }); drawings.set(f, d); }
    return d;
};

/** The demo program of run.html. */
const DEMO = 'program demo;\nvar x: 0..9; y: 0..9;\nbegin\n  x := 0;\n  if x = 0 then\n    begin\n      x := 1;\n      y := x + 1\n    end\nend.';

const lowest = (v: OlFreeVariable): SimValue => (v.type.kind === 'boolean' ? false : v.type.kind === 'range' ? v.type.lo : 0);

interface Program {
    readonly objects: readonly TextObject[];
    readonly trace: OpsemTrace;
    readonly pcs: readonly string[];
    readonly text: string;
    readonly input: (n: number) => FragRunInput;
}

/** The program `src`, printed, compiled and run to its end: the pc of every step. */
function program(src: string): Program {
    const p = parseText(src, grammar);
    if (p.errors.length) throw new Error(JSON.stringify(p.errors.slice(0, 2)));
    const printed = printTextModel(grammar, p.objects);
    const c = compileOpsem(SEMANTICS, mm, p.objects);
    if (!c.ok || !c.program || !c.trace) throw new Error(JSON.stringify(c.diagnostics));
    const nr = olNucleus(c.program, { choose: lowest, compiledExpressions: true });
    if (!nr.ok) throw new Error('nucleus');
    const nu = nr.nucleus;
    const o = c.trace.object.name;
    let cfg = { state: nu.initial, event: null as string | null };
    const pcs = [String(cfg.state.attrs.get(o)!.get('pc'))];
    for (let s = 0; s < 5000; s++) {
        const cs = nu.candidates(cfg, nu.guards);
        if (cs.candidates.length === 0) break;
        const out = nu.step(cfg, cs.candidates[0].transition, nu.guards, nu.actions);
        if (out.kind !== 'fired') throw new Error(out.kind);
        cfg = { state: out.next.state, event: null };
        pcs.push(String(cfg.state.attrs.get(o)!.get('pc')));
    }
    const trace = c.trace;
    return {
        objects: p.objects, trace, pcs, text: printed.text,
        input: n => ({ mm, objects: p.objects, trace, pcs: pcs.slice(0, n + 1), fragments: FRAGMENTS, drawingOf, modelText: printed.text, spans: printed.spans }),
    };
}

/** The M1 object the Text tab marks at a pc (`olTextMarks`): a position's own, or the construct of a position after a part. */
const markedOf = (trace: OpsemTrace, pc: string): string | null => trace.connectors?.get(pc)?.id ?? trace.positions.get(pc) ?? null;

/** The invariants of every step: one current node, a simple path per card, arcs along it, the innermost the marked one. */
function checkStep(pr: Program, n: number, r: FragRun | null): void {
    expect(r, `step ${n}`).not.toBeNull();
    const run = r!;
    const current = run.cards.filter(c => c.currentNodeId !== null);
    expect(current.length, `step ${n}: one current card`).toBe(1);
    expect(run.cards[run.cards.length - 1].currentNodeId, `step ${n}: on the innermost`).not.toBeNull();
    for (const c of run.cards.slice(0, -1)) expect(c.openNodeId, `step ${n}: ${c.cls} open`).not.toBeNull();
    const marked = markedOf(pr.trace, pr.pcs[n]);
    expect(run.cards[run.cards.length - 1].objectId, `step ${n}: innermost`).toBe(marked ?? pr.trace.object.id);
    expect(run.path.map(s => s.objectId)).toEqual(run.cards.map(c => c.objectId));
    for (const c of run.cards) {
        const d = drawingOf(c.fragment);
        const ids = c.pathNodeIds;
        expect(new Set(ids).size, `step ${n}: ${c.cls} ${c.objectId} path ${ids.join(' ')} has no repeat`).toBe(ids.length);
        expect(d.nodes.find(x => x.id === ids[0])?.shape, `step ${n}: ${c.cls} from the initial`).toBe('initial');
        expect(ids[ids.length - 1]).toBe(c.currentNodeId ?? c.openNodeId);
        expect(c.takenArcIds.length, `step ${n}: ${c.cls} one arc per pair`).toBe(ids.length - 1);
        c.takenArcIds.forEach((id, i) => {
            const a = d.arcs.find(x => x.id === id)!;
            expect([a.from, a.to]).toEqual([ids[i], ids[i + 1]]);
        });
    }
}

describe('the program of run.html at step 3', () => {
    const pr = program(DEMO);
    const r = opsemFragRun(pr.input(3))!;

    it('opens four constructs, from the frame to the Assign', () => {
        expect(r.cards.map(c => `${c.cls} ${c.binder}`)).toEqual(['Block b', 'If i', 'Compound c', 'Assign a']);
        expect(opsemFragRunPathText(r.path)).toBe('Block b, 2 of 2 › If i, in i.then › Compound c, 2 of 2 › Assign a');
        checkStep(pr, 3, r);
    });

    it('fills the node of the Assign, borders the parts that run, says 2 of 2 on the lists', () => {
        const [b, i, c, a] = r.cards;
        expect(a.currentNodeId).toBe('self');
        expect([b.openNodeId, i.openNodeId, c.openNodeId]).toEqual(['block:stmts', 'sub:then', 'block:stmts']);
        expect(b.ofList).toEqual({ index: 2, length: 2 });
        expect(c.ofList).toEqual({ index: 2, length: 2 });
        expect(i.ofList).toBeNull();
    });

    it('walks initial, test and then on the If, the initial into the part elsewhere', () => {
        const [b, i, c, a] = r.cards;
        expect(i.pathNodeIds).toEqual([i.pathNodeIds[0], 'self', 'sub:then']);
        expect(b.pathNodeIds.slice(1)).toEqual(['block:stmts']);
        expect(c.pathNodeIds.slice(1)).toEqual(['block:stmts']);
        expect(a.pathNodeIds.slice(1)).toEqual(['self']);
        expect(r.cards.map(x => x.takenArcIds.length)).toEqual([1, 2, 1, 1]);
    });

    it('bands the piece of program and the place in the parent', () => {
        expect(r.cards.map(c => c.bandText)).toEqual(['begin … end', 'if x = 0 then begin … end', 'begin … end', 'y := x + 1']);
        expect(r.cards.map(c => c.place)).toEqual(['frame', 'in b.stmts, 2 of 2', 'in i.then', 'in c.stmts, 2 of 2']);
    });

    it('ends on the done of the frame, alone', () => {
        const end = opsemFragRun(pr.input(pr.pcs.length - 1))!;
        expect(end.cards.map(c => c.cls)).toEqual(['Block']);
        expect(end.cards[0].currentNodeId).toBe(drawingOf(end.cards[0].fragment).nodes.find(x => x.shape === 'done')!.id);
        expect(end.cards[0].takenArcIds.length).toBe(2);
    });
});

describe('goldbach, stepped from 0 to the end', () => {
    const pr = program(read('goldbach.pas'));
    const forward: string[] = [];

    it('holds the invariants at every step', () => {
        expect(pr.pcs.length).toBe(711);
        expect(pr.pcs[pr.pcs.length - 1]).toBe('done');
        for (let n = 0; n < pr.pcs.length; n++) {
            const r = opsemFragRun(pr.input(n));
            checkStep(pr, n, r);
            forward.push(JSON.stringify({ path: r!.path, cards: r!.cards.map(c => ({ ...c, fragment: c.fragment.cls })) }));
        }
    }, 60_000);

    it('a step back gives what the step forward gave at that index', () => {
        for (let n = pr.pcs.length - 2; n >= 0; n -= 7) {
            const r = opsemFragRun(pr.input(n))!;
            expect(JSON.stringify({ path: r.path, cards: r.cards.map(c => ({ ...c, fragment: c.fragment.cls })) })).toBe(forward[n]);
        }
    }, 60_000);

    it('a turn of the For after the first walks one path: the connector, then the body without the turn before', () => {
        const after = pr.pcs.findIndex(p => pr.trace.connectors?.has(p));
        expect(after).toBeGreaterThan(0);
        const atConn = opsemFragRun(pr.input(after))!;
        const forCard = atConn.cards[atConn.cards.length - 1];
        expect(forCard.cls).toBe('For');
        expect(forCard.currentNodeId).toBe('conn:body');
        expect(forCard.pathNodeIds.slice(1)).toEqual(['self', 'sub:body', 'conn:body']);
        const next = opsemFragRun(pr.input(after + 1))!;
        const f2 = next.cards.find(c => c.cls === 'For')!;
        expect(f2.openNodeId).toBe('sub:body');
        expect(f2.pathNodeIds.slice(1)).toEqual(['self', 'sub:body']);
        expect(f2.takenArcIds.length).toBe(2);
    });

    it('a construct executed again starts empty: the body of a While on its second turn', () => {
        const w = pr.objects.find(o => o.cls === 'While')!;
        const body = w.slots.body as string;
        const enters = pr.pcs.map((p, i) => ({ p, i })).filter(({ p }, i) => i > 0 && markedOf(pr.trace, p) !== null
            && opsemFragRun(pr.input(i))!.cards.some(c => c.objectId === body)
            && !opsemFragRun(pr.input(i - 1))!.cards.some(c => c.objectId === body));
        expect(enters.length).toBeGreaterThan(1);
        const second = opsemFragRun(pr.input(enters[1].i))!.cards.find(c => c.objectId === body)!;
        expect(second.pathNodeIds.slice(1)).toEqual(['block:stmts']);
        expect(second.ofList).toEqual({ index: 1, length: 2 });
    });

    it('more than three constructs: the path names them all, the window the last three or the three ending with a click', () => {
        const deep = pr.pcs.map((_, n) => n).find(n => opsemFragRun(pr.input(n))!.cards.length > 5)!;
        const r = opsemFragRun(pr.input(deep))!;
        expect(opsemFragRunWindow(r.cards.length, null)).toEqual({ from: r.cards.length - 3, to: r.cards.length });
        expect(opsemFragRunWindow(r.cards.length, 1)).toEqual({ from: 0, to: 2 });
        expect(opsemFragRunWindow(r.cards.length, 3)).toEqual({ from: 1, to: 4 });
        expect(opsemFragRunWindow(r.cards.length, r.cards.length - 2)).toEqual({ from: r.cards.length - 3, to: r.cards.length });
    });
});

describe('what cannot be mapped keeps the cards of today', () => {
    const pr = program(DEMO);
    it('a pc no position names, and a card the semantics does not write, give null', () => {
        expect(opsemFragRun({ ...pr.input(1), pcs: ['nowhere'] })).toBeNull();
        expect(opsemFragRun({ ...pr.input(3), fragments: FRAGMENTS.map(f => ({ ...f, written: false })) })).toBeNull();
    });
});

describe('the band text is cut in the middle', () => {
    it('keeps a short text, cuts a long one with … at the middle', () => {
        expect(opsemFragRunClip('y := x + 1', 20)).toBe('y := x + 1');
        expect(opsemFragRunClip('while prime and (d * d <= p) do begin … end', 21)).toBe('while pri … gin … end');
    });
});
