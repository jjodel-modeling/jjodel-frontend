/**
 * Front end C on the two lecture examples (codegen/examples/), compiled through
 * `compileModelRun` as the bridge compiles them, and on variants of their
 * compiled runs for the rules the examples do not exercise (weights, inhibitors,
 * `else`, defects, static halts). The tests may import `codegen/`; the module
 * may not (discovery decision 2).
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compileModelRun } from '../../../codegen/target/js/access';
import type { ModelRun } from '../../../codegen/target/js/access';
import { loadExample, recordOf } from '../../../codegen/oracle/__tests__/exampleFixture';
import { actionSiteKey, compileAction } from '../../simulation/actionEvaluator';
import { compileGuard } from '../../simulation/guardEvaluator';
import type { CompiledNet, NetTransition } from '../../simulation/netTypes';
import { compiledNetToSmv, fromCompiledNet } from '../fromCompiledNet';
import type { CompiledRun } from '../fromCompiledNet';
import { olToSmv } from '../olToSmv';
import type { OlProgram } from '../olTypes';
import { SmvNamer, elementBaseName, smvIdentifier } from '../smvNames';
import { act, expr, range, state } from './fixtures/olFixture';
import { petri } from './fixtures/pilots';

type ExampleName = 'turnstile' | 'petri-producer-consumer';

function runOf(name: ExampleName): ModelRun {
    const ex = loadExample(name);
    const r = compileModelRun(ex.lookup, 'M', recordOf(ex.lookup, 'M'));
    if (r.kind !== 'ok') throw new Error(r.reason);
    return r.run;
}

function smvOf(run: CompiledRun): string {
    const r = compiledNetToSmv(run);
    if (!r.ok) throw new Error(r.defects.map(d => `${d.code}: ${d.message}`).join('\n'));
    return r.smv;
}

/** A variant of a compiled run whose transition `id` is rewritten by `f`. */
function withTransition(run: CompiledRun, id: string, f: (t: NetTransition) => NetTransition): CompiledRun {
    const net: CompiledNet = { ...run.net, transitions: run.net.transitions.map(t => (t.id === id ? f(t) : t)) };
    return { ...run, net };
}

/** The id of the transition whose name is `name`. */
function idOf(run: CompiledRun, name: string): string {
    const t = run.net.transitions.find(x => elementBaseName(run.snapshot, x.id) === name);
    if (!t) throw new Error(`no transition ${name}`);
    return t.id;
}

function placeId(run: CompiledRun, name: string): string {
    const p = [...run.net.places].find(x => elementBaseName(run.snapshot, x) === name);
    if (!p) throw new Error(`no place ${name}`);
    return p;
}

const goldenUrl = (name: string): URL => new URL(`./fixtures/${name}.smv`, import.meta.url);

describe('fromCompiledNet: the goldens of the two examples', () => {
    for (const name of ['petri-producer-consumer', 'turnstile'] as const) {
        it(`${name}.smv`, () => {
            const text = smvOf(runOf(name));
            if (process.env.OL_WRITE_GOLDENS) writeFileSync(goldenUrl(name), text);
            expect(text).toBe(readFileSync(goldenUrl(name), 'utf8'));
        });
    }
});

/** The line of `text` that defines `name`, and the comment line above it. */
function define(text: string, name: string): { line: string; above: string } {
    const lines = text.split('\n');
    const i = lines.findIndex(l => l.startsWith(`  ${name} :=`));
    if (i < 0) throw new Error(`no ${name} in\n${text}`);
    return { line: lines[i], above: lines[i - 1] };
}

/** A variant of turnstile whose transition `name` has the actions `sources` at its own site. */
function withActions(name: string, sources: string[]): CompiledRun {
    const run = runOf('turnstile');
    const t = run.net.transitions.find(x => x.id === idOf(run, name))!;
    const site = t.actionSites.find(x => x.role === 'transition') ?? { element: t.id, role: 'transition' as const };
    const sites = t.actionSites.includes(site) ? t.actionSites : [...t.actionSites, site];
    const actions = new Map(run.actions);
    actions.set(actionSiteKey(site), sources.map(x => compileAction(x)!));
    return { ...withTransition(run, t.id, x => ({ ...x, actionSites: sites })), actions };
}

describe('fromCompiledNet: the marking (R-OL-4, R-OL-5)', () => {
    it('reads a preset weight as tokens >= w and moves the marking by -w', () => {
        const run = runOf('petri-producer-consumer');
        const ready = placeId(run, 'ready');
        const text = smvOf(withTransition(run, idOf(run, 'produce'), t => ({ ...t, preset: [{ place: ready, weight: 2 }] })));
        expect(define(text, 'en_produce_fire').line).toBe('  en_produce_fire := (ready_tokens >= 2);');
        expect(text).toContain('next(ready_tokens) = (halt_produce_fire ? ready_tokens : (ready_tokens - 2))');
    });

    it('adds a postset weight', () => {
        const run = runOf('petri-producer-consumer');
        const produced = placeId(run, 'produced');
        const text = smvOf(withTransition(run, idOf(run, 'produce'), t => ({ ...t, postset: [{ place: produced, weight: 3 }] })));
        expect(text).toContain('next(produced_tokens) = (halt_produce_fire ? produced_tokens : (produced_tokens + 3))');
    });

    it('reads an inhibitor arc as tokens < w', () => {
        const run = runOf('petri-producer-consumer');
        const busy = placeId(run, 'busy');
        const text = smvOf(withTransition(run, idOf(run, 'produce'), t => ({ ...t, inhibitors: [{ place: busy, weight: 1 }] })));
        expect(define(text, 'en_produce_fire').line).toBe('  en_produce_fire := ((ready_tokens >= 1) & (busy_tokens < 1));');
    });

    it('takes the initial marking and the bound', () => {
        const text = smvOf(runOf('petri-producer-consumer'));
        expect(text).toContain('  ready_tokens : 0..4;');
        expect(text).toContain('ready_tokens = 1 & produced_tokens = 0');
    });
});

describe('fromCompiledNet: enabledness', () => {
    it('conjoins not terminated with every transition (R-SIM-27)', () => {
        expect(define(smvOf(runOf('turnstile')), 'en_tu_fire').line)
            .toBe('  en_tu_fire := ev = push & ((unlocked_tokens >= 1) & !((off_tokens != 0) & ((locked_tokens = 0) & (unlocked_tokens = 0))));');
    });

    it('marks an activity final place as terminating whatever else is marked (R-SIM-53)', () => {
        const run = runOf('petri-producer-consumer');
        const busy = placeId(run, 'busy');
        const text = smvOf({ ...run, net: { ...run.net, activityFinal: new Set([busy]) } });
        expect(define(text, 'en_produce_fire').line).toBe('  en_produce_fire := ((ready_tokens >= 1) & !(busy_tokens != 0));');
    });

    it('reads an else as the complement of its siblings, then its own guard (R-SIM-25, G7)', () => {
        const run = runOf('petri-producer-consumer');
        const deliver = idOf(run, 'deliver');
        const text = smvOf(withTransition(run, idOf(run, 'take'), t => ({ ...t, elseOf: [deliver] })));
        expect(define(text, 'en_take_fire').line).toBe('  en_take_fire := (((buffer_tokens >= 1) & (idle__tokens >= 1)) & !(buffer_tokens < 2));');
    });

    it('skips an else sibling that is not in the net', () => {
        const run = runOf('petri-producer-consumer');
        const text = smvOf(withTransition(run, idOf(run, 'take'), t => ({ ...t, elseOf: ['gone'] })));
        expect(define(text, 'en_take_fire').line).toBe('  en_take_fire := ((buffer_tokens >= 1) & (idle__tokens >= 1));');
    });

    it('triggers by event names and keeps the alphabet (R-OL-3)', () => {
        const text = smvOf(runOf('turnstile'));
        expect(text).toContain('  ev : {eps, coin, push, stop};');
        expect(define(text, 'en_tc_fire').line).toMatch(/^ {2}en_tc_fire := ev = coin & /);
    });

    it('inlines a derived read with self the owner (R-SIM-73)', () => {
        expect(define(smvOf(runOf('turnstile')), 'en_tp_fire').line).toContain('(demoESM_coins >= 2)');
    });
});

describe('fromCompiledNet: defects (R-OL-6)', () => {
    it('exports a compile defect as fire with a false enabledness and a comment', () => {
        const run = runOf('petri-producer-consumer');
        const consume = idOf(run, 'consume');
        const net: CompiledNet = {
            ...run.net,
            transitions: run.net.transitions.filter(t => t.id !== consume),
            defects: [{ element: consume, code: 'bad-arc', message: 'an arc to nowhere' }],
        };
        const d = define(smvOf({ ...run, net }), 'en_consume_fire');
        expect(d.line).toBe('  en_consume_fire := FALSE;');
        expect(d.above).toBe('  -- never enabled, compile defect (R-OL-6): bad-arc: an arc to nowhere');
    });

    it('notes a place defect at the head of the file', () => {
        const run = runOf('petri-producer-consumer');
        const net: CompiledNet = { ...run.net, defects: [{ element: placeId(run, 'ready'), code: 'initial-over-bound', message: 'too many' }] };
        expect(smvOf({ ...run, net }).split('\n')[1]).toBe('-- place ready: defect initial-over-bound: too many');
    });

    it('exports a guard defect as a false enabledness', () => {
        const run = runOf('petri-producer-consumer');
        const t = run.net.transitions.find(x => x.id === idOf(run, 'deliver'))!;
        const guards = new Map(run.guards);
        guards.set(t.guardSites[0], [compileGuard('buffer.[tokens] <')]);
        const d = define(smvOf({ ...run, guards }), 'en_deliver_fire');
        expect(d.line).toBe('  en_deliver_fire := FALSE;');
        expect(d.above).toMatch(/^ {2}-- never enabled, guard defect \(R-OL-6\): guard 'buffer.\[tokens\] <': parse-error/);
    });

    it('takes a guard that throws on every state as a defect: tokens of a transition', () => {
        const run = runOf('petri-producer-consumer');
        const t = run.net.transitions.find(x => x.id === idOf(run, 'deliver'))!;
        const guards = new Map(run.guards);
        guards.set(t.guardSites[0], [compileGuard('self.[tokens] > 0')]);
        const d = define(smvOf({ ...run, guards }), 'en_deliver_fire');
        expect(d.line).toBe('  en_deliver_fire := FALSE;');
        expect(d.above).toContain("'tokens' is not a state attribute of deliver");
    });

    it('makes an else over a defective sibling defective', () => {
        const run = runOf('petri-producer-consumer');
        const deliver = run.net.transitions.find(x => x.id === idOf(run, 'deliver'))!;
        const guards = new Map(run.guards);
        guards.set(deliver.guardSites[0], [compileGuard('buffer.[tokens] <')]);
        const v = withTransition({ ...run, guards }, idOf(run, 'take'), t => ({ ...t, elseOf: [deliver.id] }));
        expect(define(smvOf(v), 'en_take_fire').line).toBe('  en_take_fire := FALSE;');
    });
});

describe('fromCompiledNet: actions and static halts (R-OL-5)', () => {
    it('writes an action as := after the marking', () => {
        expect(smvOf(runOf('turnstile'))).toContain('& next(demoESM_coins) = (halt_tp_fire ? demoESM_coins : 0);');
    });

    it('moves the marking only without an action role (R-SIM-69)', () => {
        const text = smvOf({ ...runOf('turnstile'), actionRoles: false });
        expect(text).toContain('& next(demoESM_coins) = demoESM_coins;\n    sel = tp_fire');
        expect(text).not.toContain('demoESM_coins + 1');
    });

    const halts: Array<[string, string[], RegExp]> = [
        ['a double target', ['model.[coins] := 1', 'model.[coins] := 2'], /assigned twice/],
        ['an undeclared target', ['model.[nothing] := 1'], /is not declared/],
        ['a derived target', ['model.[paid] := true'], /derived, read-only/],
        ['a value that throws on every state', ['model.[coins] := model.missing'], /'missing' does not exist|missing/],
        ['an action that does not parse', ['model.[coins] :='], /action 'model.\[coins\] :=':/],
        ['a target that names no element', ['model.coins.[x] := 1'], /action/],
    ];
    for (const [what, sources, why] of halts) {
        it(`halts every firing on ${what}`, () => {
            const text = smvOf(withActions('ts', sources));
            const d = define(text, 'en_ts_fire');
            expect(d.above).toMatch(/^ {2}-- halts on every firing \(R-OL-5\): /);
            expect(d.above).toMatch(why);
            expect(define(text, 'halt_ts_fire').line).toBe('  halt_ts_fire := TRUE;');
        });
    }

    it('does not halt on one write per target', () => {
        const text = smvOf(withActions('ts', ['model.[coins] := 3']));
        expect(define(text, 'halt_ts_fire').line).not.toContain('TRUE');
        expect(text).toContain('next(demoESM_coins) = (halt_ts_fire ? demoESM_coins : 3)');
    });

    it('refuses a target that depends on the step', () => {
        const r = compiledNetToSmv(withActions('ts', ['(if model.[coins] > 0 then model else model).[coins] := 1']));
        expect(r.ok).toBe(false);
    });
});

describe('fromCompiledNet: names', () => {
    it('sanitizes, escapes keywords and fixed names', () => {
        expect(smvIdentifier('idle')).toBe('idle_');
        expect(smvIdentifier('next')).toBe('next_');
        expect(smvIdentifier('red light')).toBe('red_light');
        expect(smvIdentifier('1st')).toBe('e_1st');
        expect(smvIdentifier('a-b.c')).toBe('a_b_c');
    });

    it('makes the element and literal tables injective, first use wins, and inverts them', () => {
        const run = runOf('petri-producer-consumer');
        const snapshot = { ...run.snapshot, handleById: new Map([['x1', { name: 'a b' }], ['x2', { name: 'a_b' }], ['n', { name: 'fork' }], ['e', { name: 'left' }]]) } as typeof run.snapshot;
        const n = new SmvNamer(snapshot);
        expect(n.element('x1')).toBe('a_b');
        expect(n.element('x2')).toBe('a_b_2');
        expect(n.element('x1')).toBe('a_b');
        expect(n.element('n#e')).toBe('fork_left');
        expect(n.element('zz')).toBe('zz');
        expect(n.literal('red light')).toBe('red_light');
        expect(n.literal('red_light')).toBe('red_light_2');
        const t = n.table();
        expect(t.elementOf.get('a_b_2')).toBe('x2');
        expect(t.literalOf.get('red_light')).toBe('red light');
    });

    it('names the model element by the model name', () => {
        const run = runOf('turnstile');
        expect(elementBaseName(run.snapshot, run.net.modelId)).toBe('demoESM');
        const r = fromCompiledNet(run);
        expect(r.ok && r.table.element.get('M')).toBe('demoESM');
    });
});

describe('olToSmv: the explicit halt and the comments (additive)', () => {
    const halting: OlProgram = {
        ...petri,
        name: 'halting',
        classes: petri.classes.map(c => (c.name === 'Transition' ? { ...c, operations: c.operations!.map(o => ({ ...o, halt: true })) } : c)),
    };

    it('sets halted on every firing and keeps every variable', () => {
        const r = olToSmv(halting);
        if (!r.ok) throw new Error(r.defects.map(d => d.message).join('\n'));
        expect(r.smv).toContain('  halt_t1_fire := TRUE;');
        expect(r.smv).toContain('next(halted) = halt_t1_fire');
        expect(r.smv).toContain('next(p2_tokens) = (halt_t1_fire ? p2_tokens : (p2_tokens + 1))');
    });

    it('prints an instance comment before its enabledness', () => {
        const p: OlProgram = { ...petri, objects: petri.objects.map(o => (o.name === 't1' ? { ...o, comments: { fire: 'a\nnote' } } : o)) };
        const r = olToSmv(p);
        if (!r.ok) throw new Error('refused');
        expect(define(r.smv, 'en_t1_fire').above).toBe('  -- a note');
    });

    it('refuses a halt on an extending contribution', () => {
        const p: OlProgram = {
            name: 'ext',
            classes: [
                { name: 'A', features: [state('n', range(0, 3))], operations: [{ name: 'op', body: [act('self.[n] := 1')] }] },
                { name: 'B', supers: ['A'], operations: [{ name: 'op', pre: expr('true'), body: [], halt: true }] },
            ],
            objects: [{ name: 'b', class: 'B', values: [{ feature: 'n', expr: expr('0') }] }],
        };
        const r = olToSmv(p);
        expect(r.ok ? [] : r.defects.map(d => d.code)).toContain('halt-extension');
    });
});
