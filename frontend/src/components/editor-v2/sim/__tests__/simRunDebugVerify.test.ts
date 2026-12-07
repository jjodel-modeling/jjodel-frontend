/**
 * Run, Debug, Verify in the panel (P-2026-12-07-0030, lane L-B of docs/discovery/discovery_2026-12-06_run_debug_verify.md
 * §5): Run to the end ignoring breakpoints, watches read on an OL run (Debug), the Verify request and its verdicts per
 * property, a reach query, a witness replayed as a scenario, and the nuXmv bridge client. Tiny form 2 (`gcd2`,
 * `gcd2_free`); the bridge is mocked: nuXmv's output comes from the outputs L-A recorded through the bridge.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { inverseEbnf, namedIds } from '../../../../codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../../codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../../codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../../codegen/textual/concreteGrammar';
import { styleOf } from '../../../../codegen/textual/style';
import { parseText } from '../../../../codegen/textual/parser';
import { compileOpsem } from '../../../../model/opsem/opsemCompile';
import { evalOpsemWatch, opsemPropContext, opsemProperty, reachQuery } from '../../../../model/opsem/opsemProps';
import { olNucleus } from '../../../../model/objectLayer/olNucleus';
import { olVerdicts, olVerifyModel } from '../../../../model/objectLayer/olVerify';
import { encodeWatches } from '../../../../model/simulation/watchCodec';
import type { PropertyRecord, WatchRecord } from '../../../../model/simulation/watchCodec';
import {
    olReachRequest, olRunProgram, olVerifyRead, olVerifyRequest, olWitnessScenario, playPress, runEndLine, runStatus, runToEnd,
    simChipLabel, startRun, watchHitSteps, watchResults,
} from '../simBridge';
import type { InputLabel, OlCheckDeps, OlRunDeps, RunStart } from '../simBridge';
import { getSimRun, setSimPolicy, simClear, simReset } from '../simRunState';
import type { SimRun } from '../simRunState';
import { olReachText, olRunOf, olStatementOptions, TEXTUAL_SEMANTICS_KEY } from '../simOlRuns';
import { replayScenario } from '../simScenarios';
import { NUXMV_BRIDGE_URL, NUXMV_FALLBACK, nuxmvCheck, nuxmvHealth } from '../nuxmvClient';

const TINY2 = join(__dirname, '../../../../model/opsem/__tests__/fixtures/tiny2');
const OUT = join(__dirname, '../../../../model/objectLayer/__tests__/fixtures/olverify');
const tiny2 = (name: string): string => readFileSync(join(TINY2, name), 'utf8');
const recorded = (name: string): string => readFileSync(join(OUT, name), 'utf8');

const inv = inverseEbnf(tiny2('tiny2.ebnf'));
const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
const SEMANTICS = tiny2('tiny2.opsem');

const CHECK: OlCheckDeps = {
    context: opsemPropContext, property: opsemProperty, reach: reachQuery, watch: evalOpsemWatch,
    verifyModel: olVerifyModel, verdicts: olVerdicts,
};

function program(name: string) {
    const parsed = parseText(tiny2(name), grammar);
    if (parsed.objects.length === 0) throw new Error(`${name} does not parse`);
    return { objects: parsed.objects, ifId: parsed.objects.find(o => o.cls === 'If')!.id };
}

function depsOf(name: string, check: OlCheckDeps | null = CHECK): OlRunDeps {
    const { objects } = program(name);
    return { compile: compileOpsem, textInput: () => ({ metamodel: inv.metamodel, objects }), nucleus: olNucleus, ...(check ? { check } : {}) };
}

function lookupOf(watches?: readonly WatchRecord[], properties: readonly PropertyRecord[] = []): Record<string, any> {
    return {
        MM: { id: 'MM', className: 'DModel', name: 'Tiny2', _state: { simProfile: 'operationalSemantics', [TEXTUAL_SEMANTICS_KEY]: SEMANTICS } },
        M: { id: 'M', className: 'DModel', name: 'gcd2', instanceof: 'MM', _state: watches ? { runWatches: encodeWatches(watches, properties) } : {} },
    };
}

const build = (): Record<string, any> => ({});
const label: InputLabel = e => (e === null ? 'ε' : e);

function started(r: RunStart): SimRun {
    if (r.kind !== 'started') throw new Error(`refused: ${r.reason}`);
    return r.run;
}

function reset(lookup: Record<string, any>, name: string, initials?: readonly { element: string; attr: string; value: any }[], check: OlCheckDeps | null = CHECK): SimRun {
    const run = started(startRun(lookup, 'M', 'MM', 'P', build, 7, { deps: depsOf(name, check), ...(initials ? { initials } : {}) }));
    simReset('M', run);
    return run;
}

const valueOf = (run: SimRun, attr: string): unknown => run.config.state.attrs.get(olRunOf(run.net)!.trace.object.name)?.get(attr);

afterEach(() => { simClear('M'); setSimPolicy('M', { choices: 'ask', k: 100 }); });

describe('Run: to the end, breakpoints ignored', () => {
    it('gcd2 runs to Terminated with a = b = 4 in one call (mutant: the loop stops after one press)', () => {
        const lookup = lookupOf();
        reset(lookup, 'gcd2.tiny');
        const r = runToEnd('M', lookup);
        const end = getSimRun('M')!;
        expect(r.stop).toBe('Terminated');
        expect(runStatus(end)).toBe('Terminated');
        expect(r.steps).toBe(end.trace!.length);
        expect(r.steps).toBe(9);
        expect(valueOf(end, 'a')).toBe(4);
        expect(valueOf(end, 'b')).toBe(4);
        expect(runEndLine(r.stop, r.steps)).toBe('Terminated at step 9');
    });

    it('a breakpoint that hits at step 1 does not stop Run (mutant: Run reads the watches)', () => {
        const lookup = lookupOf([{ name: 'atIf', kind: 'breakpoint', text: `at("${program('gcd2.tiny').ifId}")` }]);
        reset(lookup, 'gcd2.tiny');
        expect(runToEnd('M', lookup).stop).toBe('Terminated');
    });

    it('the cap stops Run and says so (mutant: the cap not read)', () => {
        const lookup = lookupOf();
        reset(lookup, 'gcd2.tiny');
        const r = runToEnd('M', lookup, 3);
        expect(r).toMatchObject({ stop: 'limit', steps: 3 });
        expect(runEndLine('limit', 3)).toBe('Run stopped at the cap of 3 steps');
        expect(runEndLine('Deadlock', 2)).toBe('Deadlock at step 2');
        expect(runEndLine('Halted', 1)).toBe('Halted at step 1');
    });

    it('the closed chip reads Run under opsem, Simulation otherwise (mutant: one label)', () => {
        expect(simChipLabel(true)).toBe('Run');
        expect(simChipLabel(false)).toBe('Simulation');
    });
});

describe('Debug: watches on an OL run', () => {
    it('a breakpoint on the if hits after step 1 and stops Play there (mutants: the OL branch absent; level read on the wrong state)', () => {
        const { ifId } = program('gcd2.tiny');
        const lookup = lookupOf([{ name: 'atIf', kind: 'breakpoint', text: `at("${ifId}")` }]);
        const run = reset(lookup, 'gcd2.tiny');
        expect(watchResults(run, lookup).map(r => [r.watch.name, r.hit])).toEqual([['atIf', false]]);
        const tick = playPress('M', lookup, 0);
        expect(tick.stop).toBe('watch');
        expect(tick.steps).toBe(1);
        expect(tick.hits?.map(h => h.watch.name)).toEqual(['atIf']);
        expect(watchHitSteps(getSimRun('M')!, lookup).has(1)).toBe(true);
    });

    it('an invariant false is a hit, a conditional breakpoint reads the variables, a defect never hits (mutant: hit rule inverted)', () => {
        const { ifId } = program('gcd2.tiny');
        const lookup = lookupOf([
            { name: 'aAtLeastB', kind: 'invariant', text: 'a >= b' },
            { name: 'ifWithB8', kind: 'breakpoint', text: `at("${ifId}") and b == 8` },
            { name: 'typo', kind: 'invariant', text: 'zz == 1' },
        ]);
        reset(lookup, 'gcd2.tiny');
        let hit: string[] = [];
        for (let step = 1; step <= 3; step++) {
            const t = playPress('M', lookup, step - 1);
            if (t.stop === 'watch') { hit = t.hits!.map(h => h.watch.name); break; }
        }
        expect(hit).toEqual(['ifWithB8']);
        // 12,8 from the if at step 1: then-block, set a := 4, back to the while; a = 4 < b = 8, so a >= b reads false.
        runToEnd('M', lookup, 3);
        const read = watchResults(getSimRun('M')!, lookup);
        expect(valueOf(getSimRun('M')!, 'a')).toBe(4);
        expect(read.find(r => r.watch.name === 'aAtLeastB')).toMatchObject({ reading: { kind: 'value', value: false }, hit: true });
        expect(read.find(r => r.watch.name === 'typo')).toMatchObject({ reading: { kind: 'defect' }, hit: false });
    });

    it('without the property modules an OL run has no watch, as before (mutant: the check deps not required)', () => {
        const lookup = lookupOf([{ name: 'a', kind: 'invariant', text: 'a >= 0' }]);
        const run = reset(lookup, 'gcd2.tiny', undefined, null);
        expect(watchResults(run, lookup)).toEqual([]);
    });
});

describe('Verify: the properties of the model, one verdict each', () => {
    const compiled = (name: string) => {
        const p = olRunProgram(lookupOf(), 'M', 'MM', 'P', build, depsOf(name));
        if (!p.ok) throw new Error(p.reason);
        return p;
    };
    /** The two specs L-A's recorded outputs checked: the reach of b == 0 at the If, then F (done and a == b). */
    const both = (name: string) => {
        const p = compiled(name);
        const { ifId } = program(name);
        const req = olVerifyRequest(p.program, p.trace, encodeWatches(
            [{ name: 'reach', kind: 'invariant', text: `not (at("${ifId}") and b == 0)` }],
            [{ name: 'ends', kind: 'ltl', text: 'F (done and a == b)' }],
        ), CHECK);
        if (!req.ok) throw new Error(req.message);
        return req;
    };

    it('the request holds the invariants and the ltl/ctl properties, never a breakpoint; a defect is the row\'s (mutant: breakpoints sent)', () => {
        const p = compiled('gcd2.tiny');
        const raw = encodeWatches(
            [{ name: 'stop', kind: 'breakpoint', text: 'a == 4' }, { name: 'pos', kind: 'invariant', text: 'a >= 0' }],
            [{ name: 'ends', kind: 'ltl', text: 'F (done and a == b)' }, { name: 'bad', kind: 'ltl', text: 'F (zz == 1)' }],
        );
        const req = olVerifyRequest(p.program, p.trace, raw, CHECK);
        if (!req.ok) throw new Error(req.message);
        expect(req.rows.map(r => r.name)).toEqual(['pos', 'ends', 'bad']);
        expect(req.rows.find(r => r.name === 'bad')!.defect).toMatch(/zz is no variable/);
        expect(req.specs).toEqual([0, 1]);
        expect(req.checks).toEqual(['invar', 'ltl']);
        expect(req.smv).toContain('LTLSPEC');
    });

    it('gcd2: F (done and a == b) holds; gcd2_free: it fails with its own trace (mutant: the first false verdict read)', () => {
        for (const [name, out, holds] of [['gcd2.tiny', 'gcd2.out', true], ['gcd2_free.tiny', 'gcd2_free.out', false]] as const) {
            const v = olVerifyRead(both(name), recorded(out), CHECK);
            if (!v.ok) throw new Error(v.message);
            const ends = v.verdicts.get('ends')!;
            expect(ends.kind).toBe(holds ? 'holds' : 'fails');
            if (ends.kind === 'fails') {
                const reach = v.verdicts.get('reach')!;
                expect(ends.trace?.states.length).toBeGreaterThan(0);
                expect(reach.kind === 'fails' ? reach.trace : null).not.toEqual(ends.trace);
            }
        }
    });

    it('fewer verdicts than planned is a refusal, never a pass (mutant: missing verdicts read as true)', () => {
        const v = olVerifyRead(both('gcd2.tiny'), '*** This is nuXmv 2.2.0\n', CHECK);
        expect(v.ok).toBe(false);
    });

    it('a reach query: b == 0 at the If is unreachable on gcd2, reachable on gcd2_free (mutant: verdict inverted)', () => {
        for (const [name, out, reachable] of [['gcd2.tiny', 'gcd2.out', false], ['gcd2_free.tiny', 'gcd2_free.out', true]] as const) {
            const v = olVerifyRead(both(name), recorded(out), CHECK);
            if (!v.ok) throw new Error(v.message);
            expect(v.verdicts.get('reach')!.kind).toBe(reachable ? 'fails' : 'holds');
        }
        const p = compiled('gcd2.tiny');
        const q = olReachRequest(p.program, p.trace, program('gcd2.tiny').ifId, 'b == 0', CHECK);
        if (!q.ok) throw new Error(q.message);
        expect(q.rows).toHaveLength(1);
        expect(q.specs).toEqual([0]);
        expect(q.checks).toEqual(['invar']);
        expect(olReachRequest(p.program, p.trace, 'nope', null, CHECK)).toMatchObject({ ok: true, specs: [], rows: [{ defect: expect.stringMatching(/no statement/) }] });
    });

    it('the witness of gcd2_free loads as a scenario and replays to the state it reaches (mutant: the trace of another property)', () => {
        const req = both('gcd2_free.tiny');
        const { ifId } = program('gcd2_free.tiny');
        const v = olVerifyRead(req, recorded('gcd2_free.out'), CHECK);
        if (!v.ok) throw new Error(v.message);
        const reach = v.verdicts.get('reach')!;
        if (reach.kind !== 'fails' || !reach.trace) throw new Error('no witness');
        const lookup = lookupOf();
        const live = reset(lookup, 'gcd2_free.tiny');
        const s = olWitnessScenario('reach', reach.trace, olRunOf(live.net)!, 'M', req.names, []);
        if (!s.ok) throw new Error(s.message);
        expect(s.scenario.initial?.length).toBeGreaterThan(0);
        const replayed = replayScenario('M', s.scenario, lookup, label, initial => {
            simReset('M', started(startRun(lookup, 'M', 'MM', 'P', build, 7, { deps: depsOf('gcd2_free.tiny'), ...(initial ? { initials: initial } : {}) })));
            return null;
        });
        expect(replayed.outcome.kind).toBe('passed');
        const end = getSimRun('M')!;
        expect(valueOf(end, 'b')).toBe(0);
        expect(olRunOf(end.net)!.trace.positions.get(valueOf(end, 'pc') as string)).toBe(ifId);
    });
});

describe('Reach: statements named as the At chip names them (P-2026-12-07-0045, ticket of P-2026-12-07-0030)', () => {
    it('the options read `while #1`, `if #1`, never a raw id, one per statement in pc order', () => {
        const p = olRunProgram(lookupOf(), 'M', 'MM', 'P', build, depsOf('gcd2.tiny'));
        if (!p.ok) throw new Error(p.reason);
        const options = olStatementOptions(p);
        const { ifId } = program('gcd2.tiny');
        expect(options.find(o => o.id === ifId)?.label).toBe('if #1');
        expect(options.map(o => o.label)).toContain('while #1');
        expect(options.some(o => o.label.includes(o.id))).toBe(false);
        expect(new Set(options.map(o => o.id)).size).toBe(options.length);
    });

    it('one option per statement when two positions name the same object (mutant: no dedup)', () => {
        const text = { trace: { positions: new Map<string, string | null>([['p0', 'W'], ['p1', 'I'], ['p2', 'W'], ['p3', null]]) }, classOf: new Map([['W', 'While'], ['I', 'If']]) };
        expect(olStatementOptions(text as unknown as Parameters<typeof olStatementOptions>[0])).toEqual([{ id: 'W', label: 'while #1' }, { id: 'I', label: 'if #1' }]);
    });

    it('the query line: the label, then the condition after «when»; the label alone without one', () => {
        expect(olReachText('if #1', 'b == 0')).toBe('if #1 when b == 0');
        expect(olReachText('if #1', null)).toBe('if #1');
        expect(olReachText('if #1', '  ')).toBe('if #1');
    });
});

describe('nuxmvClient: the local bridge, mocked', () => {
    const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body }) as unknown as Response;

    it('health: the version when up; the fallback when the bridge does not answer (mutant: a network error read as up)', async () => {
        const up = vi.fn(async (_u: string, _i?: RequestInit) => reply({ ok: true, version: 'nuXmv 2.2.0', bin: '/x' }));
        expect(await nuxmvHealth({ fetch: up })).toEqual({ ok: true, version: 'nuXmv 2.2.0' });
        expect(up).toHaveBeenCalledWith(`${NUXMV_BRIDGE_URL}/health`, expect.objectContaining({ method: 'GET' }));
        const down = vi.fn(async (_u: string, _i?: RequestInit): Promise<Response> => { throw new TypeError('Failed to fetch'); });
        expect(await nuxmvHealth({ fetch: down })).toEqual({ ok: false, message: NUXMV_FALLBACK });
        const missing = vi.fn(async (_u: string, _i?: RequestInit) => reply({ ok: false, version: null, message: 'nuXmv not found.' }));
        expect(await nuxmvHealth({ fetch: missing })).toEqual({ ok: false, message: 'nuXmv not found.' });
    });

    it('check: posts the .smv as text/plain with the checks asked; a timeout and an error are messages (mutant: JSON body)', async () => {
        const ok = vi.fn(async (_u: string, _i?: RequestInit) => reply({ exit: 0, signal: null, timedOut: false, ms: 12, version: 'nuXmv 2.2.0', stdout: 'out', stderr: '' }));
        expect(await nuxmvCheck('MODULE main', ['invar', 'ltl'], { fetch: ok })).toEqual({ ok: true, stdout: 'out', stderr: '', ms: 12 });
        expect(ok).toHaveBeenCalledWith(`${NUXMV_BRIDGE_URL}/check?checks=invar,ltl`,
            expect.objectContaining({ method: 'POST', body: 'MODULE main', headers: { 'content-type': 'text/plain' } }));
        const slow = vi.fn(async (_u: string, _i?: RequestInit) => reply({ exit: null, signal: 'SIGKILL', timedOut: true, ms: 60000, stdout: '', stderr: '' }));
        expect(await nuxmvCheck('MODULE main', ['invar'], { fetch: slow })).toEqual({ ok: false, message: 'nuXmv gave no verdict in 60 s.' });
        const refused = vi.fn(async (_u: string, _i?: RequestInit) => reply({ message: 'The .smv is larger than 2097152 bytes.' }, 413));
        expect(await nuxmvCheck('MODULE main', ['invar'], { fetch: refused })).toEqual({ ok: false, message: 'The .smv is larger than 2097152 bytes.' });
        const down = vi.fn(async (_u: string, _i?: RequestInit): Promise<Response> => { throw new TypeError('Failed to fetch'); });
        expect(await nuxmvCheck('MODULE main', ['invar'], { fetch: down })).toEqual({ ok: false, message: NUXMV_FALLBACK });
    });
});
