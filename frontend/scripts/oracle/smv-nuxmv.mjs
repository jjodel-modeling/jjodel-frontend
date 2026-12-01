#!/usr/bin/env node
/**
 * Object-layer oracle (slice 4, P-2026-11-27-1750): runs nuXmv on every `.smv`
 * golden of `src/model/objectLayer/__tests__/fixtures/` and records, in
 * `smv-oracle.json` next to them, what nuXmv says: the `check_fsm` verdict, the
 * verdict of every INVARSPEC / LTLSPEC / CTLSPEC in file order, and for each
 * false property its counterexample as states and inputs (trace plugin 1, VAR
 * and IVAR only, values as nuXmv text). For a golden with a scenario in the
 * fixture (the two lecture examples) it also records the reachable states and
 * the verdicts of the scenario replay and its control, each appended as an
 * LTLSPEC to a scratch copy of the golden.
 *
 * The scenarios are inputs written by the suite (`OL_WRITE_ORACLE=1`,
 * smvOracle.test.ts): this script reads only text and imports no TypeScript.
 * `smvOracle.test.ts` replays the fixture without nuXmv.
 *
 * The binary is `$NUXMV`, else `nuXmv` on the PATH. Scratch files live in
 * `frontend/.vite-cache/smv-oracle/` (gitignored). The output holds no time and
 * no path, and the reachable states are sorted, so two runs are byte-identical.
 *
 * Run: npm run oracle:smv   (the suite writes the scenarios, then this script)
 */

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURES = resolve(HERE, '../../src/model/objectLayer/__tests__/fixtures');
const ORACLE_PATH = resolve(FIXTURES, 'smv-oracle.json');
const SCRATCH = resolve(HERE, '../../.vite-cache/smv-oracle');

const CHECK_COMMANDS = ['set default_trace_plugin 1', 'go', 'check_fsm', 'check_invar', 'check_ltlspec', 'check_ctlspec', 'quit'];
const REACH_COMMANDS = ['go', 'print_reachable_states -v', 'quit'];

function fail(message) {
    console.error(`oracle:smv: ${message}`);
    process.exit(1);
}

/** The nuXmv binary: `$NUXMV`, else the first `nuXmv` on the PATH. */
function findNuxmv() {
    const env = process.env.NUXMV;
    if (env) {
        if (!existsSync(env)) fail(`NUXMV is set to ${env}, which does not exist.`);
        return env;
    }
    for (const dir of (process.env.PATH ?? '').split(':')) {
        const candidate = resolve(dir || '.', 'nuXmv');
        if (dir && existsSync(candidate)) return candidate;
    }
    fail('nuXmv not found: set NUXMV to the binary, or put nuXmv on the PATH (tested with nuXmv 2.2.0).');
    return '';
}

/** Runs nuXmv on `smvPath` with `commands`; stdout and stderr together. */
function runNuxmv(bin, smvPath, commands, tag) {
    const cmdPath = resolve(SCRATCH, `${tag}.cmd`);
    writeFileSync(cmdPath, `${commands.join('\n')}\n`);
    try {
        return execFileSync(bin, ['-source', cmdPath, smvPath], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 });
    } catch (err) {
        fail(`nuXmv failed on ${tag} (exit ${err.status}):\n${String(err.stdout ?? '')}${String(err.stderr ?? '')}`);
        return '';
    }
}

// ---------------------------------------------------------------- THE GOLDEN

/** VAR and IVAR names in declaration order, and the property lines in file order. */
function declarations(text) {
    const vars = [];
    const ivars = [];
    const properties = [];
    let section = null;
    for (const line of text.split('\n')) {
        const head = /^(IVAR|VAR|DEFINE|INIT|TRANS|ASSIGN|MODULE)\b/.exec(line);
        if (head) { section = head[1]; continue; }
        const prop = /^(INVARSPEC|LTLSPEC|CTLSPEC)\s+(.*);\s*$/.exec(line);
        if (prop) { properties.push({ kind: prop[1], source: prop[2] }); section = null; continue; }
        const decl = /^\s+([A-Za-z][A-Za-z0-9_]*)\s*:/.exec(line);
        if (decl && section === 'VAR') vars.push(decl[1]);
        if (decl && section === 'IVAR') ivars.push(decl[1]);
    }
    return { vars, ivars, properties };
}

// ---------------------------------------------------------------- THE OUTPUT

/** The blocks of one counterexample, from the line after `as demonstrated`. */
function parseTrace(lines, start, vars, ivars) {
    const states = [];
    const inputs = [];
    let loop = null;
    let pendingLoop = false;
    let current = null;
    let i = start;
    for (; i < lines.length; i++) {
        const line = lines[i];
        if (/^-- (invariant|specification)\b/.test(line) || /^#{5,}/.test(line)) break;
        if (/^\s*-- Loop starts here/.test(line)) { pendingLoop = true; continue; }
        const st = /^\s*-> State: \d+\.\d+ <-/.exec(line);
        if (st) {
            current = {};
            if (pendingLoop) { loop = states.length; pendingLoop = false; }
            states.push(current);
            continue;
        }
        if (/^\s*-> Input: \d+\.\d+ <-/.test(line)) { current = {}; inputs.push(current); continue; }
        const kv = /^\s+([A-Za-z][A-Za-z0-9_]*) = (.*?)\s*$/.exec(line);
        if (kv && current) current[kv[1]] = kv[2];
    }
    const pick = (o, names) => Object.fromEntries(names.filter(n => n in o).map(n => [n, o[n]]));
    // An input after the last state leads nowhere: keep inputs[i] as the step states[i] -> states[i + 1].
    const steps = inputs.slice(0, Math.max(0, states.length - 1));
    return {
        next: i,
        trace: { loop, states: states.map(s => pick(s, vars)), inputs: steps.map(s => pick(s, ivars)) },
    };
}

/** `check_fsm`, then one verdict per property, in the file order of each kind. */
function parseChecks(out, decl, name) {
    const lines = out.split('\n');
    const total = lines.some(l => l.includes('The transition relation is total'));
    const notTotal = lines.some(l => l.includes('The transition relation is not total'));
    if (total === notTotal) fail(`${name}: no check_fsm verdict in the nuXmv output.`);
    const deadlock = !lines.some(l => l.includes('No deadlock state exists'));
    const verdicts = { INVARSPEC: [], LTLSPEC: [], CTLSPEC: [] };
    for (let i = 0; i < lines.length; i++) {
        const m = /^-- (invariant|specification) (.*?) is (true|false)\s*$/.exec(lines[i]);
        if (!m) continue;
        const v = { nuxmv: m[2].trim(), holds: m[3] === 'true' };
        if (!v.holds) {
            if (!/as demonstrated by/.test(lines[i + 1] ?? '')) fail(`${name}: '${v.nuxmv}' is false with no counterexample.`);
            const r = parseTrace(lines, i + 2, decl.vars, decl.ivars);
            v.counterexample = r.trace;
            i = r.next - 1;
        }
        // nuXmv runs check_invar, then check_ltlspec, then check_ctlspec, each in file order.
        const kind = m[1] === 'invariant' ? 'INVARSPEC' : verdicts.LTLSPEC.length < decl.properties.filter(p => p.kind === 'LTLSPEC').length ? 'LTLSPEC' : 'CTLSPEC';
        verdicts[kind].push(v);
    }
    const counters = { INVARSPEC: 0, LTLSPEC: 0, CTLSPEC: 0 };
    const properties = decl.properties.map(p => {
        const v = verdicts[p.kind][counters[p.kind]++];
        if (!v) fail(`${name}: no verdict for ${p.kind} ${p.source}.`);
        return { kind: p.kind, source: p.source, ...v };
    });
    for (const k of Object.keys(verdicts)) {
        if (verdicts[k].length !== counters[k]) fail(`${name}: ${verdicts[k].length} ${k} verdicts for ${counters[k]} properties.`);
    }
    return { fsm: { total, deadlock }, properties };
}

/** The reachable states: the count nuXmv prints and every state, sorted. */
function parseReachable(out, vars, name) {
    const count = /reachable states: (\d+)/.exec(out);
    if (!count) fail(`${name}: no reachable-state count in the nuXmv output.`);
    const states = [];
    let current = null;
    for (const line of out.split('\n')) {
        if (/^\s*-+ State\s+\d+ -+/.test(line)) { current = {}; states.push(current); continue; }
        const kv = /^\s+([A-Za-z][A-Za-z0-9_]*) = (.*?)\s*$/.exec(line);
        if (kv && current) current[kv[1]] = kv[2];
    }
    const lines = states.map(s => vars.map(v => `${v}=${s[v]}`).join(' ')).sort();
    if (lines.length !== Number(count[1])) fail(`${name}: ${lines.length} states listed, ${count[1]} counted.`);
    return { count: lines.length, states: lines };
}

/** The verdict of one extra LTLSPEC appended to a scratch copy of the golden. */
function replayVerdict(bin, text, spec, tag) {
    const path = resolve(SCRATCH, `${tag}.smv`);
    const body = text.split('\n').filter(l => !/^(INVARSPEC|LTLSPEC|CTLSPEC)\b/.test(l)).join('\n');
    writeFileSync(path, `${body.replace(/\n*$/, '\n')}${spec}\n`);
    const out = runNuxmv(bin, path, ['go', 'check_ltlspec', 'quit'], tag);
    const m = /^-- specification .* is (true|false)\s*$/m.exec(out);
    if (!m) fail(`${tag}: no verdict for the replay spec.`);
    return m[1] === 'true';
}

// ---------------------------------------------------------------- MAIN

const bin = findNuxmv();
if (!existsSync(ORACLE_PATH)) fail(`${ORACLE_PATH} is missing: run the suite with OL_WRITE_ORACLE=1 first (npm run oracle:smv does).`);
const previous = JSON.parse(readFileSync(ORACLE_PATH, 'utf8'));
const scenarios = previous.scenarios ?? {};

rmSync(SCRATCH, { recursive: true, force: true });
mkdirSync(SCRATCH, { recursive: true });

const banner = runNuxmv(bin, resolve(FIXTURES, 'petri.smv'), ['quit'], 'version');
const version = /This is nuXmv (\S+)/.exec(banner)?.[1] ?? 'unknown';

const goldens = {};
for (const file of readdirSync(FIXTURES).filter(f => f.endsWith('.smv')).sort()) {
    const name = file.slice(0, -4);
    const path = resolve(FIXTURES, file);
    const text = readFileSync(path, 'utf8');
    const decl = declarations(text);
    const entry = { sha256: createHash('sha256').update(text).digest('hex'), ...parseChecks(runNuxmv(bin, path, CHECK_COMMANDS, name), decl, name) };
    const scenario = scenarios[name];
    if (scenario) {
        entry.reachable = parseReachable(runNuxmv(bin, path, REACH_COMMANDS, `${name}.reach`), decl.vars, name);
        entry.replay = {
            scenario: replayVerdict(bin, text, scenario.spec, `${name}.replay`),
            control: replayVerdict(bin, text, scenario.control, `${name}.control`),
        };
    }
    goldens[name] = entry;
    const falses = entry.properties.filter(p => !p.holds).length;
    console.log(`${name}: fsm ${entry.fsm.total ? 'total' : 'not total'}, ${entry.properties.length} properties, ${falses} false${entry.reachable ? `, ${entry.reachable.count} reachable` : ''}`);
}
for (const name of Object.keys(scenarios)) if (!goldens[name]) fail(`scenario ${name} has no golden ${name}.smv.`);

const oracle = {
    about: 'nuXmv verdicts and traces on the object-layer goldens. Generated by scripts/oracle/smv-nuxmv.mjs (npm run oracle:smv); scenarios written by smvOracle.test.ts. Do not edit.',
    nuxmv: version,
    scenarios,
    goldens,
};
writeFileSync(ORACLE_PATH, `${JSON.stringify(oracle, null, 2)}\n`);
console.log(`oracle:smv: ${Object.keys(goldens).length} goldens written to ${ORACLE_PATH}`);
