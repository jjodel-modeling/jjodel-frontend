/**
 * guardEvaluator — step 2 of the plan (spec §5.2, R-SIM-15, R-SIM-17),
 * P-2026-09-24-1520.
 *
 * Executes `compileGuard` and `evaluateGuard` (P11) on guard contexts built by
 * `freezeSnapshot` and `buildGuardContext` over a record shaped like
 * `buildEvalContext`'s output (declared in guardContext.test.ts).
 *
 * The parity block runs the same text on the same bindings through
 * `evaluateValidation` and through the guard evaluator, and asks for the same
 * answer: satisfied is true, violated is false, not evaluable for a reason is a
 * defect for the same reason (R-SIM-15). Every row is first checked to pass the
 * subset checker, so that the comparison is on evaluation and not on authoring.
 */

import { describe, it, expect } from 'vitest';
import { EvaluationContext, JjelEvaluator } from '../../../jjel/evaluator';
import { parseExpression } from '../../../jjel/parser';
import { evaluateValidation } from '../../validation/validationEvaluator';
import { buildGuardContext, freezeSnapshot, toJjelStateAccess } from '../guardContext';
import type { SimSnapshot } from '../guardContext';
import { compileGuard, evaluateGuard } from '../guardEvaluator';
import type { CompiledGuard, GuardOutcome } from '../guardEvaluator';
import { candidates, step } from '../netStep';
import type { ActionOracle, CompiledNet, GuardOracle, NetConfiguration, NetTransition } from '../netTypes';

const MODEL = { id: 'm1', name: 'Machine' };

function shell(name: string): any {
    return { __type: 'Class', className: 'DClass', name, superTypes: [], subTypes: [], instances: [], allInstances: [], instanceCount: 0 };
}

/** Two transitions (T1 without `requires`, T2 requiring a locked door), a door, an event; `x` is a null global. */
function makeGlobals(): Record<string, any> {
    const Transition = shell('Transition');
    const Door = shell('Door');
    const Event = shell('Event');
    const door: any = { id: 'o_door', __type: 'Object', name: 'd1', instanceOf: Door, instanceof: Door, locked: true, parent: null };
    const go: any = { id: 'o_go', __type: 'Object', name: 'go', instanceOf: Event, instanceof: Event, parent: null };
    const t1: any = { id: 'o_t1', __type: 'Object', name: 'T1', instanceOf: Transition, instanceof: Transition, count: 2, requires: null, parent: null };
    const t2: any = { id: 'o_t2', __type: 'Object', name: 'T2', instanceOf: Transition, instanceof: Transition, count: 5, requires: door, parent: null };
    Transition.instances = [t1, t2]; Transition.allInstances = [t1, t2]; Transition.instanceCount = 2;
    Door.instances = [door]; Door.allInstances = [door]; Door.instanceCount = 1;
    Event.instances = [go]; Event.allInstances = [go]; Event.instanceCount = 1;
    return {
        classes: [Transition, Door, Event],
        instances: [t1, t2, door, go],
        Transition, Door, Event,
        T1: t1, T2: t2, d1: door, go,
        x: null,
        __ambiguousInstances: new Map([['dup', { count: 2, sampleClass: 'Transition' }]]),
    };
}

function snapshot(extra: Record<string, any> = {}): { snap: SimSnapshot; g: Record<string, any> } {
    const g = { ...makeGlobals(), ...extra };
    return { snap: freezeSnapshot(g, MODEL), g };
}

function run(source: string | null | undefined, transitionId = 'o_t1', event: string | null = null, extra: Record<string, any> = {}): GuardOutcome {
    const { snap } = snapshot(extra);
    return evaluateGuard(compileGuard(source), buildGuardContext(snap, { transitionId }, { event }));
}

describe('absent and malformed guards (R-SIM-17)', () => {
    it('an absent guard is true, with or without a context: undefined, null, empty, blank', () => {
        for (const src of [undefined, null, '', '   \n\t']) {
            expect(run(src)).toEqual({ kind: 'true' });
            expect(evaluateGuard(compileGuard(src), null)).toEqual({ kind: 'true' });
        }
    });

    it('control: a present guard answers false where the absent one answered true', () => {
        expect(run('false')).toEqual({ kind: 'false' });
    });

    it('a malformed guard is a parse-error defect, never true', () => {
        for (const src of ['a = 1', 'self.count ==', 'self.count == )']) {
            const out = run(src);
            expect(out.kind).toBe('defect');
            expect(out.kind === 'defect' && out.reason).toBe('parse-error');
        }
    });
});

describe('subset checker at compile time', () => {
    it('an error makes the guard a defect for the run, and it is never evaluated', () => {
        // Evaluated, `if self.count == 2 then true` would be true on T1.
        const g = compileGuard('if self.count == 2 then true');
        expect(g.defect?.reason).toBe('subset');
        expect(g.defect?.detail).toMatch(/^E-NOELSE: /);
        const { snap } = snapshot();
        expect(evaluateGuard(g, buildGuardContext(snap, { transitionId: 'o_t1' }, { event: null }))).toEqual({
            kind: 'defect', reason: 'subset', detail: g.defect!.detail,
        });
    });

    it('node in a guard is a defect (R-SIM-18)', () => {
        const out = run('self.count == 2 and node == null');
        expect(out).toMatchObject({ kind: 'defect', reason: 'subset' });
        expect(out.kind === 'defect' && out.detail).toMatch(/^E-NODE: /);
    });

    it('`is` on the transition is kind-of and raises no diagnostic (P-2026-11-13-1305)', () => {
        expect(compileGuard('self is Transition').diagnostics).toEqual([]);
        expect(run('self is Transition')).toEqual({ kind: 'true' });
        expect(run('self is Door')).toEqual({ kind: 'false' });
    });

    it('warnings and not-verifiable diagnostics do not block: the guard runs', () => {
        const nullCmp = compileGuard('self.requires?.count < 5');
        expect(nullCmp.diagnostics.map(d => d.code)).toEqual(['W-NULLCMP']);
        expect(run('self.requires?.count < 5')).toEqual({ kind: 'true' });
        const div = compileGuard('self.count / 2 == 1');
        expect(div.diagnostics.map(d => d.code)).toEqual(['T-DIV']);
        expect(run('self.count / 2 == 1')).toEqual({ kind: 'true' });
    });
});

describe('the context the guard runs on', () => {
    it('path B: a builtin name is not a function in a guard (`now` is absent)', () => {
        const out = run('now == null');
        expect(out).toMatchObject({ kind: 'defect', reason: 'absent-identifier' });
        expect(out.kind === 'defect' && out.detail).toContain("'now'");
    });

    it('path B: a global named like a builtin is reachable', () => {
        expect(run('date == 5', 'o_t1', null, { date: 5 })).toEqual({ kind: 'true' });
    });

    it('control: on path A the same two guards answer otherwise (the builtins shadow)', () => {
        const ctx = new EvaluationContext({ date: 5 });
        const a = new JjelEvaluator(ctx);
        expect(a.evaluate(parseExpression('date == 5').expression!, ctx)).toBe(false);
        expect(a.evaluate(parseExpression('now == null').expression!, ctx)).toBe(false);
    });

    it('features are reached through self only (ruling 4): a bare feature name is absent', () => {
        expect(run('self.count == 2')).toEqual({ kind: 'true' });
        const bare = run('count == 2');
        expect(bare).toMatchObject({ kind: 'defect', reason: 'absent-identifier' });
        expect(bare.kind === 'defect' && bare.detail).toContain("'count'");
    });

    it('event is null on ε and the event instance on an event step', () => {
        expect(run('event == null')).toEqual({ kind: 'true' });
        expect(run('event == null', 'o_t1', 'o_go')).toEqual({ kind: 'false' });
        expect(run('event == go and event.name == "go"', 'o_t1', 'o_go')).toEqual({ kind: 'true' });
    });

    it('model is the placeholder', () => {
        expect(run('model.id == "m1" and model.name == "Machine"')).toEqual({ kind: 'true' });
    });

    it('no handle is a defect, never true', () => {
        expect(run('true', 'o_missing')).toMatchObject({ kind: 'defect', reason: 'no-handle' });
        expect(run('true', 'o_t1', 'o_missing')).toMatchObject({ kind: 'defect', reason: 'no-handle' });
    });

    it('evaluation on the frozen snapshot works, and a local variable does not leak into the base', () => {
        const { snap } = snapshot();
        const ctx = buildGuardContext(snap, { transitionId: 'o_t1' }, { event: null });
        const g = compileGuard('Transition.instances.sortBy(t => t.count).first() == self and (exists t in Transition.instances | t.count > 4)');
        expect(g.diagnostics.map(d => d.code)).toEqual(['T-METHOD']);
        expect(evaluateGuard(g, ctx)).toEqual({ kind: 'true' });
        expect(snap.base.has('t')).toBe(false);
    });
});

describe('the tri-state matches validation on the same text and bindings (R-SIM-15)', () => {
    /** Validation's answer for one rule on T1, mapped to the guard's vocabulary. */
    function validationAnswer(body: string, g: Record<string, any>): string {
        const r = evaluateValidation({
            rules: [{ id: 'r', name: 'r', context: 'C', body, message: 'm', enabled: true }],
            instances: [{ id: 'o_t1', classChain: ['C'], self: g.instances[0], bindings: {} }],
            globals: g,
        });
        if (r.defects.length) return `defect:${r.defects[0].kind}`;
        if (r.violations.length) return 'false';
        if (r.notEvaluable.length) return `defect:${r.notEvaluable[0].reason}`;
        return 'true';
    }
    function guardAnswer(body: string): string {
        const out = run(body);
        return out.kind === 'defect' ? `defect:${out.reason}` : out.kind;
    }

    const rows: Array<[string, string]> = [
        ['self.count == 2', 'true'],
        ['self.count == 3', 'false'],
        ['self.requires.locked', 'defect:exception'],
        ['[1, 2].all(3)', 'defect:exception'],
        ['self.nope == 1', 'defect:absent-identifier'],
        ['unknownX == 1', 'defect:absent-identifier'],
        ['unknownX', 'defect:absent-identifier'],
        ['false and unknownX', 'false'],
        ['self.count + 1', 'defect:non-boolean'],
        ['dup == 1', 'false'],
        ['x?.p == true', 'false'],
        // Ticket, not fixed: a property of a string is a silent null, so both answer true.
        ['self.name.foo == null', 'true'],
    ];

    for (const [body, expected] of rows) {
        it(`${body} -> ${expected}, on both`, () => {
            expect(compileGuard(body).defect).toBeNull();
            const { g } = snapshot();
            expect(guardAnswer(body)).toBe(expected);
            expect(validationAnswer(body, g)).toBe(expected);
        });
    }

    it('a thrown TypeError is an exception defect with its class in the detail', () => {
        const out = run('[1, 2].all(3)');
        expect(out.kind === 'defect' && out.detail).toMatch(/^TypeError: /);
    });
});

describe('the null-guard idioms evaluate directly: and/or short-circuit (P-2026-11-13-1246)', () => {
    it('and-form: false without a door, true with a locked one, and passes the checker', () => {
        const idiom = 'self.requires != null and self.requires.locked';
        expect(compileGuard(idiom).diagnostics).toEqual([]);
        expect(run(idiom, 'o_t1')).toEqual({ kind: 'false' });
        expect(run(idiom, 'o_t2')).toEqual({ kind: 'true' });
    });

    it('control: the implies form is not the and-form (true without a door)', () => {
        expect(run('self.requires != null implies self.requires.locked', 'o_t1')).toEqual({ kind: 'true' });
    });

    it('or-form: true without a door, true with a locked one', () => {
        const idiom = 'self.requires == null or self.requires.locked';
        expect(compileGuard(idiom).diagnostics).toEqual([]);
        expect(run(idiom, 'o_t1')).toEqual({ kind: 'true' });
        expect(run(idiom, 'o_t2')).toEqual({ kind: 'true' });
    });

    it('the event guard, with no event: the and-form is false, the or-form is true', () => {
        expect(run('event != null and event.name == "e"')).toEqual({ kind: 'false' });
        expect(run('event == null or event.name == "e"')).toEqual({ kind: 'true' });
    });
});

// ── wave B2 (P-2026-09-26-1105): guards read σ, parsed strictly (R-SIM-30, R-SIM-41, R-SIM-43) ──

describe('the strict parse (R-SIM-41): trailing tokens are a parse error', () => {
    it('`a b` is a parse-error defect, not the absent identifier `a`', () => {
        expect(compileGuard('a b').defect?.reason).toBe('parse-error');
        expect(run('a b')).toMatchObject({ kind: 'defect', reason: 'parse-error' });
    });

    it('a true guard followed by a stray token is a parse-error defect, never true', () => {
        expect(run('self.count == 2 junk')).toMatchObject({ kind: 'defect', reason: 'parse-error' });
        // control: without the stray token it is true
        expect(run('self.count == 2')).toEqual({ kind: 'true' });
    });

    it('without the hook, a state read in a guard is an exception defect (the guard context of step 2)', () => {
        const out = run('self.[n] > 0');
        expect(out).toMatchObject({ kind: 'defect', reason: 'exception' });
        expect(out.kind === 'defect' && out.detail).toMatch(/only in the simulator/);
    });

    it('`node.[x] > 0` is an E-NODE defect at compile time (R-SIM-18)', () => {
        expect(compileGuard('node.[x] > 0').defect).toMatchObject({ reason: 'subset' });
        expect(compileGuard('node.[x] > 0').defect?.detail).toMatch(/^E-NODE: /);
    });
});

describe('guards read σ through the adapter, on the Petri core', () => {
    // p -t-> q ; r -u-> r (a self-loop, always structurally enabled). k = 3, M0 = {p: 3, r: 1}.
    const tr = (id: string, pre: Record<string, number>, post: Record<string, number>): NetTransition => ({
        id, origin: [id], inhibitors: [], triggers: [], guardSites: [id], elseOf: null, actionSites: [],
        preset: Object.entries(pre).map(([place, weight]) => ({ place, weight })),
        postset: Object.entries(post).map(([place, weight]) => ({ place, weight })),
    });
    const net: CompiledNet = {
        modelId: 'm1', places: new Set(['p', 'q', 'r']), transitions: [tr('t', { p: 1 }, { q: 1 }), tr('u', { r: 1 }, { r: 1 })],
        bound: 3, final: null, hasEventRole: false, attributes: [], declared: new Map(),
        initial: { marking: new Map([['p', 3], ['r', 1]]), attrs: new Map(), presentation: new Map() }, defects: [],
    };
    const NO_ACTIONS: ActionOracle = () => ({ kind: 'ok', assignments: [] });

    /** A snapshot where p, q, r, t and u are pool handles bound by name, as `buildEvalContext` binds instance names. */
    function petriSnapshot(): SimSnapshot {
        const h: Record<string, any> = {};
        for (const id of ['p', 'q', 'r', 't', 'u']) h[id] = { id, __type: 'Object', name: id };
        return freezeSnapshot({ instances: Object.values(h), classes: [], ...h }, MODEL);
    }

    /** The oracle the bridge builds: the compiled guard on the site, with σ through the adapter. */
    function oracle(texts: Record<string, string>): GuardOracle {
        const snap = petriSnapshot();
        const compiled = new Map<string, CompiledGuard>(Object.entries(texts).map(([k, v]) => [k, compileGuard(v)]));
        return (site, event, state) => evaluateGuard(compiled.get(site) ?? compileGuard(undefined),
            buildGuardContext(snap, { transitionId: site }, { event }, toJjelStateAccess(state, net.places)));
    }

    const ids = (c: NetConfiguration, g: GuardOracle) => candidates(net, c, g).candidates.map(x => x.transition);
    const fire = (c: NetConfiguration, sel: string, g: GuardOracle): NetConfiguration => {
        const out = step(net, c, sel, g, NO_ACTIONS);
        if (out.kind !== 'fired') throw new Error(`${sel}: ${out.kind}`);
        return out.next;
    };
    const start: NetConfiguration = { state: net.initial, event: null };

    it('`q.[tokens] > 0` follows the marking: u is a candidate only once t has put a token on q', () => {
        const g = oracle({ u: 'q.[tokens] > 0' });
        expect(ids(start, g)).toEqual(['t']);
        expect(ids(fire(start, 't', g), g)).toEqual(['t', 'u']);
    });

    it('`q.[marked]` follows the marking the same way', () => {
        const g = oracle({ u: 'q.[marked]' });
        expect(ids(start, g)).toEqual(['t']);
        expect(candidates(net, start, g).evaluated).toContainEqual({ transition: 'u', outcome: { kind: 'false' } });
        expect(ids(fire(start, 't', g), g)).toEqual(['t', 'u']);
    });

    it('`q.[tokens] < 2` on t: after two firings t leaves the candidates though p still holds a token', () => {
        const g = oracle({ t: 'q.[tokens] < 2' });
        const c2 = fire(fire(start, 't', g), 't', g);
        expect([c2.state.marking.get('p'), c2.state.marking.get('q')]).toEqual([1, 2]);
        const cs = candidates(net, c2, g);
        expect(cs.candidates.map(x => x.transition)).toEqual(['u']);
        expect(cs.evaluated).toContainEqual({ transition: 't', outcome: { kind: 'false' } });
    });

    it('`u.[tokens]` on a transition is a defect, never 0; on a place the same guard is true', () => {
        const out = candidates(net, start, oracle({ u: 'u.[tokens] == 0' })).evaluated.find(e => e.transition === 'u')!.outcome;
        expect(out).toMatchObject({ kind: 'defect', reason: 'exception' });
        expect(ids(start, oracle({ u: 'q.[tokens] == 0' }))).toEqual(['t', 'u']);
    });

    it('an undeclared `p.[visits]` is an exception defect, never false and never null', () => {
        for (const text of ['p.[visits] > 0', 'p.[visits] == null']) {
            const out = candidates(net, start, oracle({ u: text })).evaluated.find(e => e.transition === 'u')!.outcome;
            expect([text, out.kind, out.kind === 'defect' && out.reason]).toEqual([text, 'defect', 'exception']);
        }
    });
});

describe('an absent enumeration literal names the qualified form and the enumeration (P-2026-12-02-0926)', () => {
    const Enumeration = shell('Enumeration');
    // As the DCN binding binds it (R-DCN-66), and as the snapshot bound it before: the model object, no literal.
    const literals = { Status: { OK: 'OK', Fault: 'Fault' } };
    const modelObject = { Status: { id: 'o_status', __type: 'Object', name: 'Status', instanceOf: Enumeration, instanceof: Enumeration, parent: null } };

    it('a literal the enumeration lacks (mutant: the enumeration record not recognised)', () => {
        expect(run("Status.Faulty == 'OK'", 'o_t1', null, literals)).toEqual({
            kind: 'defect', reason: 'absent-identifier',
            detail: "'Status.Faulty' does not exist: no literal 'Faulty' in the enumeration 'Status'; maybe 'Status.Fault'",
        });
        expect(run("Status.OK == 'OK'", 'o_t1', null, literals)).toEqual({ kind: 'true' });
    });

    it('an enumeration bound to its model object, the shape before R-DCN-66 (mutant: the Enumeration handle not recognised)', () => {
        expect(run("self.count == 2 and Status.Fault == 'Fault'", 'o_t1', null, modelObject)).toEqual({
            kind: 'defect', reason: 'absent-identifier',
            detail: "'Status.Fault' does not exist: 'Status' is bound to the model object of the enumeration, which carries no literal; 'Fault' was looked up there",
        });
    });

    it('any other absent read keeps its message (mutant: every qualified read rewritten)', () => {
        expect(run('d1.missing == 1')).toEqual({ kind: 'defect', reason: 'absent-identifier', detail: "'missing' does not exist" });
        expect(run('nowhere == 1')).toMatchObject({ kind: 'defect', reason: 'absent-identifier' });
        const bare = run('nowhere == 1');
        expect(bare.kind === 'defect' && bare.detail).toMatch(/^'nowhere' does not exist/);
    });
});

describe('forall / exists over several variables (R-FA, P-2026-11-02-1330)', () => {
    it('exists over two variables is a verdict', () => {
        expect(run('exists a, b in Transition.instances | a != b and a.count + b.count == 7')).toEqual({ kind: 'true' });
        expect(run('exists a in Transition.instances, b in Door.instances | a.requires == b and a.count == 2')).toEqual({ kind: 'false' });
    });

    it('a forall over two variables as the whole guard is the subset defect E-FORALL, never a value', () => {
        const out = run('forall a, b in Transition.instances such that a != b');
        expect(out).toMatchObject({ kind: 'defect', reason: 'subset' });
        expect(out.kind === 'defect' && out.detail).toMatch(/^E-FORALL/);
        expect(run('(forall a, b in Transition.instances such that a != b).isEmpty')).toEqual({ kind: 'false' });
    });
});
