/**
 * D4, pure part (P-2026-12-05-0450): a nuXmv counterexample of an OL program as a scenario.
 *
 * The acceptance: Tiny's `gcd` without initial values (`gcd_free.tiny`, as the opsem oracle has it) exported with its
 * name header, checked by nuXmv against `F (pc = done & a = b)` in nuXmv's default trace plugin (only the variables that
 * change are printed, as a user would paste it), parsed, converted, and replayed step by step on the OL nucleus from
 * the scenario's `initial`, up to the lasso. `fixtures/counterexample/gcd_free.cex.txt` is nuXmv's output, written under
 * `OL_WRITE_CEX=1`; with the binary present (`$NUXMV`, else `~/.local/bin/nuXmv`) the normal run checks it is current.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compileOpsem } from '../../opsem/opsemCompile';
import { tiny, tinyFile } from '../../opsem/__tests__/tinyFixture';
import { SCENARIO_MAX_STEPS } from '../../simulation/scenarioCodec';
import type { NetConfiguration, SimValue } from '../../simulation/netTypes';
import {
    COUNTEREXAMPLE_MAX_STEPS, OL_SMV_NAMES_HEADER, olCounterexampleScenario, parseCounterexample, parseSmvTrace, readOlSmvNames, traceSteps,
} from '../counterexample';
import type { OlCounterexampleTarget, SmvTrace } from '../counterexample';
import { olNucleus, olTransitionId } from '../olNucleus';
import type { OlNucleus } from '../olNucleus';
import { exportOlSmv } from '../olSmvExport';
import { olToSmv } from '../olToSmv';
import type { OlSmvName } from '../olToSmv';
import type { OlProgram } from '../olTypes';

const FIXTURE_DIR = join(__dirname, 'fixtures', 'counterexample');
const FIXTURE = join(FIXTURE_DIR, 'gcd_free.cex.txt');
const PROPERTY = 'F (gcd_pc = done & gcd_a = gcd_b)';
const NUXMV = process.env.NUXMV ?? join(homedir(), '.local/bin/nuXmv');

// ── gcd without initial values ───────────────────────────────────────────────

function gcdFree(): OlProgram {
    const t = tiny();
    const compiled = compileOpsem(tinyFile('tiny.opsem'), t.mm, t.parse(tinyFile('gcd_free.tiny')));
    if (!compiled.ok || !compiled.program) throw new Error(JSON.stringify(compiled.diagnostics));
    return compiled.program;
}

const PROGRAM = gcdFree();
const EXPORTED = (() => {
    const r = exportOlSmv(PROGRAM);
    if (!r.ok) throw new Error(JSON.stringify(r.defects));
    return r;
})();

function runNuxmv(smv: string): string {
    const model = join(tmpdir(), 'ol-cex-gcd_free.smv');
    const cmd = join(tmpdir(), 'ol-cex-gcd_free.cmd');
    writeFileSync(model, smv);
    // The default trace plugin: what a user running nuXmv by hand pastes.
    writeFileSync(cmd, ['set on_failure_script_quits 1', `read_model -i ${model}`, 'go', `check_ltlspec -p "${PROPERTY}"`, 'quit', ''].join('\n'));
    const r = spawnSync(NUXMV, ['-source', cmd], { encoding: 'utf8', maxBuffer: 1 << 26 });
    if (r.status !== 0) throw new Error(`nuXmv: exit ${r.status}\n${r.stderr}`);
    // The banner carries the build date and the paths of the scratch files: keep from the verdict on.
    const out = r.stdout.split('\n');
    return `${out.slice(out.findIndex(l => l.startsWith('-- specification'))).join('\n')}`;
}

if (process.env.OL_WRITE_CEX) {
    describe('counterexample: write the fixture (OL_WRITE_CEX=1)', () => {
        it('runs nuXmv on the exported gcd_free and writes its output', () => {
            mkdirSync(FIXTURE_DIR, { recursive: true });
            writeFileSync(FIXTURE, runNuxmv(EXPORTED.smv));
        });
    });
}

const fixture = (): string => readFileSync(FIXTURE, 'utf8');

/** The plugin-1 trace the opsem oracle recorded for the same property on the same program, without the header. */
function oracleTrace(): SmvTrace {
    const oracle = JSON.parse(tinyFile('opsem-oracle.json')) as { models: Record<string, { verdicts: { property: string; counterexample?: SmvTrace }[] }> };
    return oracle.models['gcd_free.tiny'].verdicts.find(v => v.property === PROPERTY)!.counterexample!;
}

function nucleusFrom(initial: readonly { element: string; attr: string; value: SimValue }[] | undefined): OlNucleus {
    const r = olNucleus(PROGRAM, {
        choose: v => {
            const hit = initial?.find(i => i.element === v.object && i.attr === v.attribute);
            if (!hit) throw new Error(`no initial value for ${v.object}.${v.attribute}`);
            return hit.value;
        },
    });
    if (!r.ok) throw new Error(JSON.stringify(r.defects));
    return r.nucleus;
}

/** σ of the nucleus as the trace's text, through the name table. */
function textOf(n: OlNucleus, cfg: NetConfiguration, names: ReadonlyMap<string, OlSmvName>): Record<string, string> {
    const literal = new Map<string, string>();
    for (const [smv, x] of names) if (x.kind === 'literal') literal.set(x.name, smv);
    const out: Record<string, string> = {};
    for (const v of n.program.stateVars) {
        const value = cfg.state.attrs.get(v.object)?.get(v.attribute);
        const smv = [...names].find(([, x]) => x.kind === 'state' && x.object === v.object && x.attribute === v.attribute)![0];
        out[smv] = typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : typeof value === 'string' ? (literal.get(value) ?? value) : String(value);
    }
    return out;
}

/** The trace's state restricted to the VARs of `like`: nuXmv prints the DEFINEs too. */
const project = (s: Record<string, string>, like: Record<string, string>): Record<string, string> => Object.fromEntries(Object.keys(like).map(k => [k, s[k]]));

describe('counterexample: gcd without initial values, from nuXmv to the nucleus', () => {
    it.skipIf(!existsSync(NUXMV) || Boolean(process.env.OL_WRITE_CEX))('nuXmv accepts the exported .smv and its output is the fixture', () => {
        expect(runNuxmv(EXPORTED.smv)).toBe(fixture());
    });

    it('the export is the back end\'s text after a header that reads back as its name table', () => {
        const plain = olToSmv(PROGRAM);
        if (!plain.ok) throw new Error('no smv');
        const lines = EXPORTED.smv.split('\n');
        expect(lines[0]).toBe(OL_SMV_NAMES_HEADER);
        expect(lines.slice(2).join('\n')).toBe(plain.smv);
        expect(readOlSmvNames(EXPORTED.smv)).toEqual(new Map(plain.names));
        expect(readOlSmvNames(plain.smv)).toBeNull();
    });

    it('the pasted default-plugin trace parses to the trace the oracle recorded in plugin 1', () => {
        const r = parseCounterexample(fixture());
        if (!r.ok) throw new Error(r.message);
        expect(r.property).toBe(PROPERTY);
        const o = oracleTrace();
        expect({ loop: r.trace.loop, states: r.trace.states.map((s, k) => project(s, o.states[k] ?? o.states[0])), inputs: r.trace.inputs }).toEqual(o);
        // The default plugin prints only what changes: the second state is read with every variable.
        expect(fixture()).not.toMatch(/-> State: 1\.2 <-\n\s+gcd_a = /);
        expect(r.trace.states[1]).toMatchObject({ gcd_a: '1', gcd_b: '0', gcd_even: 'FALSE', halted: 'FALSE' });
    });

    it('converts to a scenario: one fired step per instance, the three free values, the lasso at 0', () => {
        const r = parseCounterexample(fixture());
        if (!r.ok) throw new Error(r.message);
        const n = nucleusFrom([{ element: 'gcd', attr: 'a', value: 0 }, { element: 'gcd', attr: 'b', value: 0 }, { element: 'gcd', attr: 'even', value: false }]);
        const c = olCounterexampleScenario('refutes F', r.trace, n, EXPORTED.names);
        if (!c.ok) throw new Error(c.message);
        const ids = r.trace.inputs.map(i => {
            const x = EXPORTED.names.get(i.sel)!;
            return x.kind === 'instance' ? olTransitionId(x.object, x.operation) : 'none';
        });
        expect(c.scenario).toEqual({
            name: 'refutes F',
            steps: ids.map(selector => ({ event: null, selector, kind: 'fired' })),
            initial: [{ element: 'gcd', attr: 'a', value: 1 }, { element: 'gcd', attr: 'b', value: 0 }, { element: 'gcd', attr: 'even', value: false }],
            loop: 0,
        });
        for (const s of c.scenario.steps) expect(n.instances.has(s.selector!)).toBe(true);
    });

    it('replays on the nucleus from its initial values, state by state, back to the lasso', () => {
        const r = parseCounterexample(fixture());
        if (!r.ok) throw new Error(r.message);
        const probe = nucleusFrom([{ element: 'gcd', attr: 'a', value: 0 }, { element: 'gcd', attr: 'b', value: 0 }, { element: 'gcd', attr: 'even', value: false }]);
        const c = olCounterexampleScenario('refutes F', r.trace, probe, EXPORTED.names);
        if (!c.ok) throw new Error(c.message);
        const n = nucleusFrom(c.scenario.initial);
        let cfg: NetConfiguration = { state: n.initial, event: null };
        const seen = [textOf(n, cfg, EXPORTED.names)];
        expect(seen[0]).toEqual(project(r.trace.states[0], seen[0]));
        c.scenario.steps.forEach((s, k) => {
            const out = n.step(cfg, s.selector, n.guards, n.actions);
            expect(out.kind, `step ${k + 1}`).toBe(s.kind);
            if (out.kind === 'inadmissible') throw new Error(`step ${k + 1} inadmissible`);
            cfg = out.next;
            seen.push(textOf(n, cfg, EXPORTED.names));
            expect(seen[k + 1], `state ${k + 1}`).toEqual(project(r.trace.states[k + 1], seen[k + 1]));
            expect(r.trace.states[k + 1].halted).toBe('FALSE');
        });
        expect(c.scenario.loop).toBe(0);
        expect(seen[seen.length - 1]).toEqual(seen[c.scenario.loop!]);
        expect(c.scenario.steps.length).toBeGreaterThan(0);
    });
});

// ── the parser and the converter on small traces ─────────────────────────────

const lines = (s: string): string[] => s.split('\n');

describe('counterexample: parseSmvTrace', () => {
    const TEXT = lines([
        'Trace Description: LTL Counterexample',
        'Trace Type: Counterexample',
        '  -> State: 1.1 <-',
        '    x = 0',
        '    y = FALSE',
        '  -> Input: 1.2 <-',
        '    sel = o_inc',
        '  -- Loop starts here',
        '  -> State: 1.2 <-',
        '    x = 1',
        '  -> Input: 1.3 <-',
        '    sel = o_dec',
        '  -> State: 1.3 <-',
        '    x = 0',
        '  -> Input: 1.4 <-',
        '    sel = o_inc',
        'nuXmv > quit',
        '  -> State: 9.9 <-',
    ].join('\n'));

    it('carries values forward, marks the loop, drops the input after the last state, stops at the prompt', () => {
        const r = parseSmvTrace(TEXT, 0);
        expect(r.trace).toEqual({
            loop: 1,
            states: [{ x: '0', y: 'FALSE' }, { x: '1', y: 'FALSE' }, { x: '0', y: 'FALSE' }],
            inputs: [{ sel: 'o_inc' }, { sel: 'o_dec' }],
        });
        expect(r.next).toBe(16);
    });

    it('keeps only the names asked for, and stops at a verdict and at a rule of hashes', () => {
        expect(parseSmvTrace(TEXT, 0, { vars: ['x'], ivars: [] }).trace.states).toEqual([{ x: '0' }, { x: '1' }, { x: '0' }]);
        for (const stop of ['-- specification G x is false', '########################']) {
            const t = lines(['  -> State: 1.1 <-', '    x = 0', stop, '  -> State: 1.2 <-', '    x = 1'].join('\n'));
            expect(parseSmvTrace(t, 0).trace.states).toEqual([{ x: '0' }]);
        }
    });

    it('parseCounterexample starts after the first false verdict and refuses a text without a state', () => {
        const paste = ['-- specification G x is true', '-- specification F y is false', '-- as demonstrated by the following execution sequence', ...TEXT].join('\n');
        const r = parseCounterexample(paste);
        expect(r.ok && r.property).toBe('F y');
        expect(r.ok && r.trace.states.length).toBe(3);
        expect(parseCounterexample('-- specification F y is true\n').ok).toBe(false);
    });
});

/** A two-instance Interleave program, by hand: `o.inc`, `o.stop`, a free `o.x`, an input `go`, a parameter `o.inc.k`. */
const NAMES = new Map<string, OlSmvName>([
    ['o_x', { kind: 'state', object: 'o', attribute: 'x' }],
    ['o_m', { kind: 'state', object: 'o', attribute: 'm' }],
    ['o_inc', { kind: 'instance', object: 'o', operation: 'inc' }],
    ['o_stop', { kind: 'instance', object: 'o', operation: 'stop' }],
    ['go', { kind: 'input', name: 'go' }],
    ['o_inc_k', { kind: 'param', object: 'o', operation: 'inc', param: 'k' }],
    ['o_stop_j', { kind: 'param', object: 'o', operation: 'stop', param: 'j' }],
    ['tick', { kind: 'event', name: 'Tick' }],
    ['m_on', { kind: 'literal', name: 'on' }],
]);
const TARGET: OlCounterexampleTarget = {
    program: {
        name: 'p',
        stepMode: 'interleave',
        stateVars: [
            { object: 'o', attribute: 'x', type: { kind: 'range', lo: 0, hi: 3 } },
            { object: 'o', attribute: 'm', type: { kind: 'enum', literals: ['on', 'off'] }, initial: { type: 'Literal', value: 'on' } as never },
        ],
    },
    instances: new Map([['ol:o.inc', { object: 'o', operation: 'inc' }], ['ol:o.stop', { object: 'o', operation: 'stop' }]]),
    net: { modelId: 'P' },
};
const st = (x: string, halted = 'FALSE', m = 'm_on'): Record<string, string> => ({ o_x: x, o_m: m, halted });

describe('counterexample: olCounterexampleScenario', () => {
    it('idle is quiescence, an event without a selector a discard, a step into halted is halted and cuts the rest', () => {
        const t: SmvTrace = {
            loop: 4,
            states: [st('2'), st('2'), st('2'), st('3'), st('3', 'TRUE'), st('3', 'TRUE')],
            inputs: [
                { sel: 'idle', ev: 'eps', go: 'FALSE', o_inc_k: '1', o_stop_j: '0' },
                { sel: 'idle', ev: 'tick', go: 'FALSE', o_inc_k: '1', o_stop_j: '0' },
                { sel: 'o_inc', ev: 'eps', go: 'TRUE', o_inc_k: '1', o_stop_j: '0' },
                { sel: 'o_stop', ev: 'tick', go: 'TRUE', o_inc_k: '1', o_stop_j: '0' },
                { sel: 'idle', ev: 'eps', go: 'TRUE', o_inc_k: '1', o_stop_j: '0' },
            ],
        };
        const r = olCounterexampleScenario('s', t, TARGET, NAMES);
        if (!r.ok) throw new Error(r.message);
        const go = (v: boolean) => ({ element: 'P', attr: 'go', value: v });
        expect(r.scenario).toEqual({
            name: 's',
            steps: [
                { event: null, selector: null, kind: 'quiescence', inputs: [go(false)] },
                { event: 'Tick', selector: null, kind: 'discard', inputs: [go(false)] },
                { event: null, selector: 'ol:o.inc', kind: 'fired', inputs: [go(true), { element: 'ol:o.inc', attr: 'k', value: 1 }] },
                { event: 'Tick', selector: 'ol:o.stop', kind: 'halted', inputs: [go(true), { element: 'ol:o.stop', attr: 'j', value: 0 }] },
            ],
            initial: [{ element: 'o', attr: 'x', value: 2 }],
            loop: 4,
        });
    });

    it('a lasso past the cut is dropped; an enum free value is read through the literal table', () => {
        const t: SmvTrace = { loop: 2, states: [st('1', 'FALSE'), st('1', 'TRUE'), st('1', 'TRUE')], inputs: [{ sel: 'o_stop' }, { sel: 'idle' }] };
        const free: OlCounterexampleTarget = { ...TARGET, program: { ...TARGET.program, stateVars: [TARGET.program.stateVars[1]].map(v => ({ ...v, initial: undefined })) } };
        const r = olCounterexampleScenario('s', t, free, NAMES);
        if (!r.ok) throw new Error(r.message);
        expect(r.scenario).toEqual({ name: 's', steps: [{ event: null, selector: 'ol:o.stop', kind: 'halted' }], initial: [{ element: 'o', attr: 'm', value: 'on' }] });
    });

    it('refuses Sync, a stranger in sel, an instance the run lacks, a word value, a missing free value, too many steps', () => {
        const one: SmvTrace = { loop: null, states: [st('0'), st('1')], inputs: [{ sel: 'o_inc' }] };
        expect(olCounterexampleScenario('s', one, { ...TARGET, program: { ...TARGET.program, stepMode: 'sync' } }, NAMES).ok).toBe(false);
        expect(olCounterexampleScenario('s', { ...one, inputs: [{ sel: 'o_x' }] }, TARGET, NAMES)).toMatchObject({ ok: false, message: expect.stringContaining('o_x is no operation instance') });
        expect(olCounterexampleScenario('s', one, { ...TARGET, instances: new Map() }, NAMES)).toMatchObject({ ok: false, message: expect.stringContaining('o.inc is no instance') });
        expect(olCounterexampleScenario('s', { ...one, states: [st('0ud4_3'), st('1')] }, TARGET, NAMES)).toMatchObject({ ok: false, message: expect.stringContaining('word value') });
        expect(olCounterexampleScenario('s', { ...one, states: [{ halted: 'FALSE' }, st('1')] }, TARGET, NAMES)).toMatchObject({ ok: false, message: expect.stringContaining('no value for o.x') });
        const long: SmvTrace = { loop: null, states: Array.from({ length: COUNTEREXAMPLE_MAX_STEPS + 2 }, () => st('0')), inputs: Array.from({ length: COUNTEREXAMPLE_MAX_STEPS + 1 }, () => ({ sel: 'idle' })) };
        expect(olCounterexampleScenario('s', long, TARGET, NAMES)).toMatchObject({ ok: false, message: expect.stringContaining('more than 1000') });
        expect(olCounterexampleScenario('s', { ...long, states: long.states.slice(1), inputs: long.inputs.slice(1) }, TARGET, NAMES).ok).toBe(true);
    });

    it('the step cap is the codec\'s', () => {
        expect(COUNTEREXAMPLE_MAX_STEPS).toBe(SCENARIO_MAX_STEPS);
    });

    it('traceSteps without input resolver writes no inputs', () => {
        const steps = traceSteps({ loop: null, states: [st('0'), st('1')], inputs: [{ sel: 'o_inc', go: 'TRUE' }] }, { selectorOf: s => s ?? null, eventOf: () => null });
        expect(steps).toEqual([{ event: null, selector: 'o_inc', kind: 'fired' }]);
    });
});
