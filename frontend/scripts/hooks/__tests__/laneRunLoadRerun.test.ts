import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The load-aware rerun of RC-61 (P-2026-12-15-0935): when vitest is the only red gate of a
// direct merge and the 1-minute load average at the start or the end of the after-suite was
// above MAX_LOAD (20), the worker waits, under the RC-56 tree lock, for the load to fall to
// --rerun-max-load (8) for at most --rerun-wait minutes (20), then reruns the RC-57
// candidates once; at load <= 20 the rerun is immediate as before. Since RC-67 the wait holds
// the suite slot and the load is read net of the share the last suite still holds, at most
// 63 (the after-suite's own, here, decayed over milliseconds): an after-suite at 90 leaves 27
// of other load, at 30 none. Each failing test is
// classed timeout or assertion in result.json, information only. Run as child processes
// against a fake `npm` on temporary repos, the load stubbed by LANE_RUN_LOADAVG as a
// sequence (one value a reading, the last repeated: before-suite, after-suite start,
// after-suite end, then the wait). A test name states the mutation of the script that
// turns it red (CLAUDE.md 5).
//
// LANE_RUN points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');

const NOW = '2026-09-27T10:40';
const MERGE_ID = 'P-2026-09-27-1040';
const LANE_ID = 'P-2026-09-27-0100';
const GIT_ENV = {
    GIT_AUTHOR_NAME: 'Lane Test',
    GIT_AUTHOR_EMAIL: 'lane@test.invalid',
    GIT_COMMITTER_NAME: 'Lane Test',
    GIT_COMMITTER_EMAIL: 'lane@test.invalid',
    GIT_CONFIG_NOSYSTEM: '1',
};

// The fake npm. `run test`: a vitest JSON report, one test a file: the files named, else
// FAKE_TESTS. The phase is read from the report's name (vitest-before.json, -after, -rerun).
// A file of FAKE_FAIL_<PHASE> fails with an AssertionError; of FAKE_STACK_<PHASE> with
// vitest 4's `Error: STACK_TRACE_ERROR` after 16 s; of FAKE_SHORT_<PHASE> with the same
// message after 10 s (under the repo's testTimeout of 15 s); of FAKE_TIMEDOUT_<PHASE> with
// `Test timed out in 15000ms`.
// Every other script exits 0. Every call is logged. The rerun records the entries of locks/
// while it runs (the tree lock, the RC-67 suite slot and the last suite's record).
const fakeNpm = () => `#!${process.execPath}
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
fs.appendFileSync(path.join(process.env.FAKE_STATE, 'npm.txt'), args.join(' ') + '\\n');
if (args[0] !== 'run') process.exit(99);
const list = (v) => (process.env[v] || '').split(',').filter(Boolean);
if (args[1] === 'test') {
  const rest = args.slice(2).filter((a) => a !== '--');
  const out = rest.find((a) => a.startsWith('--outputFile=')).slice('--outputFile='.length);
  const phase = path.basename(out).replace(/^vitest-/, '').replace(/\\.json$/, '').toUpperCase();
  if (phase === 'RERUN') {
    const locks = path.join(process.env.HOME, '.jjodel-lanes', 'locks');
    fs.writeFileSync(path.join(process.env.FAKE_STATE, 'locks-at-rerun.txt'), fs.existsSync(locks) ? fs.readdirSync(locks).sort().join(',') : '');
  }
  const named = rest.filter((a) => !a.startsWith('--'));
  const files = named.length ? named : list('FAKE_TESTS');
  const kinds = {
    FAIL: ['AssertionError: expected 1 to be 2\\n    at x.test.ts:1:1', 12],
    STACK: ['Error: STACK_TRACE_ERROR\\n    at task (chunk-artifact.js:1784:27)', 16000],
    SHORT: ['Error: STACK_TRACE_ERROR\\n    at task (chunk-artifact.js:1784:27)', 10000],
    TIMEDOUT: ['Error: Test timed out in 15000ms.', 15001],
  };
  const testResults = files.map((f) => {
    const k = Object.keys(kinds).find((x) => list('FAKE_' + x + '_' + phase).includes(f));
    return {
      name: path.join(process.cwd(), f), status: k ? 'failed' : 'passed',
      assertionResults: [{ title: 'the test', fullName: f + ' the test', status: k ? 'failed' : 'passed', duration: k ? kinds[k][1] : 5, failureMessages: k ? [kinds[k][0]] : [] }],
    };
  });
  fs.writeFileSync(out, JSON.stringify({ testResults }));
  process.exit(0);
}
process.exit(0);
`;

const dirs: string[] = [];
afterAll(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

interface Lab {
    state: string;
    lanes: string;
    repo: string;
    env: Record<string, string>;
}

function gitIn(env: Record<string, string>, cwd: string, args: string[]): string {
    const r = spawnSync('git', args, { cwd, env: { ...env, ...GIT_ENV }, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
    return r.stdout.trim();
}

function commitFiles(env: Record<string, string>, repo: string, message: string, files: Record<string, string>): string {
    for (const [p, text] of Object.entries(files)) {
        mkdirSync(dirname(join(repo, p)), { recursive: true });
        writeFileSync(join(repo, p), text);
    }
    gitIn(env, repo, ['add', '--', ...Object.keys(files)]);
    gitIn(env, repo, ['commit', '-q', '-m', message, '--', ...Object.keys(files)]);
    return gitIn(env, repo, ['rev-parse', 'HEAD']);
}

const lanePrompt = (id: string, status: string) =>
    `# Prompt: a lane\n\nPrompt-ID: ${id}\nChat: C-2026-09-26-1702\nLane: fast\nStatus: ${status}\n\n## COSA\n\nThe feature.\n`;

/** repo/ on `trunk` with a vitest config of testTimeout 15000, the branch `feat` adding a flipped prompt and src code. */
function lab(): Lab {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-loadrerun-')));
    dirs.push(root);
    const home = join(root, 'home');
    const bin = join(root, 'bin');
    const state = join(root, 'state');
    for (const d of [home, bin, state]) mkdirSync(d, { recursive: true });
    writeFileSync(join(bin, 'npm'), fakeNpm());
    writeFileSync(join(bin, 'launchctl'), '#!/bin/sh\nexit 0\n');
    for (const x of ['npm', 'launchctl']) chmodSync(join(bin, x), 0o755);
    const env: Record<string, string> = {
        HOME: home,
        PATH: `${bin}:/usr/bin:/bin:/usr/sbin`,
        FAKE_STATE: state,
        LANE_RUN_NPM: join(bin, 'npm'),
        LANE_RUN_LAUNCHCTL: join(bin, 'launchctl'),
        LANE_RUN_NOW: NOW,
        LANE_RUN_LOADAVG: '0',
        LANE_RUN_RERUN_POLL_MS: '10',
        FAKE_TESTS: 'src/a.test.ts,src/b.test.ts',
        ...GIT_ENV,
    };
    const repo = join(root, 'repo');
    mkdirSync(repo);
    gitIn(env, repo, ['init', '-q', '-b', 'trunk']);
    commitFiles(env, repo, 'base', {
        'CLAUDE.md': '# rules\n',
        'docs/decisions.md': '# Decisions\n',
        'docs/log-inbox/feat.md': '# Inbox feat\n',
        'frontend/src/a.ts': 'a\n',
        'frontend/vitest.config.ts': 'export default {\n    test: {\n        testTimeout: 15000,\n    },\n};\n',
    });
    gitIn(env, repo, ['checkout', '-q', '-b', 'feat']);
    commitFiles(env, repo, `docs: add prompt ${LANE_ID}`, {
        [`docs/prompts/claude_2026-09-27_0100_prompt_feat.md`]: lanePrompt(LANE_ID, 'eseguito 2026-09-27 · lane feat · 1234567'),
    });
    commitFiles(env, repo, `feat: the code (${LANE_ID})`, { 'frontend/src/b.ts': 'b\n' });
    gitIn(env, repo, ['checkout', '-q', 'trunk']);
    return { state, lanes: join(home, '.jjodel-lanes'), repo, env };
}

function laneRun(l: Lab, args: string[], env: Record<string, string> = {}) {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: l.repo, env: { ...l.env, ...env }, encoding: 'utf8', timeout: 45000 });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function waitFor(file: string, ms = 30000): boolean {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        if (existsSync(file)) return true;
        spawnSync('/bin/sleep', ['0.05']);
    }
    return existsSync(file);
}

/** merge --direct of feat into trunk, run to the worker's end: result.json, its vitest gate, the worker's log. */
function directMerge(l: Lab, env: Record<string, string>, flags: string[] = []) {
    const out = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--direct', '--no-push', ...flags], env);
    expect(out.status, out.stderr).toBe(0);
    expect(out.stdout, out.stdout).toContain('direct: worker started');
    expect(waitFor(join(l.lanes, MERGE_ID, 'exit.txt'))).toBe(true);
    const res = JSON.parse(readFileSync(join(l.lanes, MERGE_ID, 'result.json'), 'utf8'));
    const log = readFileSync(join(l.lanes, MERGE_ID, 'log.jsonl'), 'utf8');
    return { res, vitest: res.gates.find((g: { name: string }) => g.name === 'vitest'), log };
}

const npmCalls = (l: Lab) => (existsSync(join(l.state, 'npm.txt')) ? readFileSync(join(l.state, 'npm.txt'), 'utf8').split('\n') : []);
const rerunCalls = (l: Lab) => npmCalls(l).filter((x) => x.startsWith('run test') && x.includes('vitest-rerun.json'));

describe('lane-run merge --direct: the rerun waits for the load to fall (RC-61)', { timeout: 120000 }, () => {
    test('kills "no wait", "the rerun not recorded", "the lock released for the wait", "the slot released for the wait": a red under other load waits until it falls, reruns once and turns the gate green', () => {
        const l = lab();
        const { res, vitest, log } = directMerge(l, { LANE_RUN_LOADAVG: '2,90,90,90,5', FAKE_STACK_AFTER: 'src/b.test.ts' });
        expect(vitest.ok, JSON.stringify(res)).toBe(true);
        expect(res.outcome).toBe('hard-stop');
        expect(res.rerun).toMatchObject({
            files: ['src/b.test.ts'], deferred: true, outcome: 'green', lock: 'held', slot: 'held', maxLoad: 8, waitMinutes: 20,
            load: { afterStart: 90, afterEnd: 90, atRerun: 5 }, gates: 0,
        });
        expect(typeof res.rerun.waitedSeconds).toBe('number');
        expect(res.load).toEqual({ before: 2, afterStart: 90, afterEnd: 90 });
        expect(rerunCalls(l)).toHaveLength(1);
        expect(readFileSync(join(l.state, 'locks-at-rerun.txt'), 'utf8')).toMatch(/^[0-9a-f]{16}\.lock,suite\.last\.json,suite\.slot$/);
        expect(vitest.detail).toContain('src/b.test.ts green alone');
        expect(log).toContain('Rerun deferred under the RC-56 tree lock');
    });

    test('kills "the start of the after-suite only", "the end of the after-suite only": a load above 20 at either sample defers the rerun', () => {
        for (const seq of ['2,30,5,4', '2,5,30,4']) {
            const l = lab();
            const { res, vitest } = directMerge(l, { LANE_RUN_LOADAVG: seq, FAKE_STACK_AFTER: 'src/b.test.ts' });
            expect(vitest.ok, seq + ' ' + JSON.stringify(res)).toBe(true);
            expect(res.rerun.deferred, seq).toBe(true);
            expect(res.rerun.load.atRerun, seq).toBe(4);
        }
    });

    test('kills "the wait without a cap", "a run-out wait read as green": the wait runs out, nothing reruns and the merge stays blocked', () => {
        const l = lab();
        const { res, vitest, log } = directMerge(l, { LANE_RUN_LOADAVG: '2,90', FAKE_STACK_AFTER: 'src/b.test.ts' }, ['--rerun-wait', '0']);
        expect(vitest.ok, JSON.stringify(res)).toBe(false);
        expect(res.outcome).toBe('blocked');
        expect(res.rerun).toMatchObject({ files: ['src/b.test.ts'], deferred: true, outcome: 'wait ran out', waitMinutes: 0, load: { atRerun: null, last: 90 } });
        expect(rerunCalls(l)).toHaveLength(0);
        expect(vitest.detail).toContain('not run');
        expect(log).toContain('wait ran out');
    });

    test('kills "a rerun red after the wait read as green": still red after the wait keeps the merge blocked', () => {
        const l = lab();
        const { res, vitest } = directMerge(l, { LANE_RUN_LOADAVG: '2,90,90,90,5', FAKE_STACK_AFTER: 'src/b.test.ts', FAKE_STACK_RERUN: 'src/b.test.ts' });
        expect(vitest.ok).toBe(false);
        expect(res.outcome).toBe('blocked');
        expect(res.rerun).toMatchObject({ deferred: true, outcome: 'red' });
        expect(vitest.detail).toContain('still red alone');
    });

    test('kills "the trigger at the rerun threshold", "a wait at moderate load": at load <= 20 during the suite the rerun is immediate, no wait', () => {
        const l = lab();
        const { res, vitest } = directMerge(l, { LANE_RUN_LOADAVG: '2,15,15,15', FAKE_STACK_AFTER: 'src/b.test.ts' });
        expect(vitest.ok, JSON.stringify(res)).toBe(true);
        expect(res.rerun).toMatchObject({ files: ['src/b.test.ts'], deferred: false, outcome: 'green', waitedSeconds: 0, lock: 'held', load: { afterStart: 15, afterEnd: 15, atRerun: 15 } });
    });

    test('kills "the failure class gates the wait": an assertion failure under load waits too', () => {
        const l = lab();
        const { res, vitest } = directMerge(l, { LANE_RUN_LOADAVG: '2,90,90,90,5', FAKE_FAIL_AFTER: 'src/b.test.ts' });
        expect(vitest.ok, JSON.stringify(res)).toBe(true);
        expect(res.rerun).toMatchObject({ deferred: true, outcome: 'green', load: { atRerun: 5 } });
    });

    test('kills "--rerun-max-load ignored": the flag sets the other load the wait falls to, recorded in direct.json and result.json', () => {
        const l = lab();
        // 70 is about 7 above the after-suite's own 63: under the default 8, not under 3.
        const { res } = directMerge(l, { LANE_RUN_LOADAVG: '2,90,90,70,2', FAKE_STACK_AFTER: 'src/b.test.ts' }, ['--rerun-max-load', '3']);
        expect(res.rerun).toMatchObject({ maxLoad: 3, outcome: 'green', load: { atRerun: 2 } });
        const plan = JSON.parse(readFileSync(join(l.lanes, MERGE_ID, 'direct.json'), 'utf8'));
        expect(plan.rerunPolicy).toEqual({ maxLoad: 3, waitMinutes: 20 });
    });

    test('kills "the flags on any merge", "a malformed flag accepted": --rerun-max-load and --rerun-wait take --direct and a valid number', () => {
        const l = lab();
        const cases: [string[], string][] = [
            [['--rerun-wait', '5'], '--direct'],
            [['--direct', '--rerun-max-load', '0'], '--rerun-max-load'],
            [['--direct', '--rerun-max-load', 'x'], '--rerun-max-load'],
            [['--direct', '--rerun-wait', '1.5'], '--rerun-wait'],
        ];
        for (const [flags, word] of cases) {
            const out = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--no-push', ...flags]);
            expect(out.status, flags.join(' ')).toBe(2);
            expect(out.stderr, flags.join(' ')).toContain(word);
        }
    });
});

describe('lane-run merge --direct: each failing test classed timeout or assertion, information only (RC-61)', { timeout: 120000 }, () => {
    test('kills "the class by message only", "the testTimeout of the config not read", "Test timed out not read", "the classes not recorded": before, after and rerun carry their classes', () => {
        const l = lab();
        const files = 'src/a.test.ts,src/b.test.ts,src/c.test.ts,src/d.test.ts';
        const { res } = directMerge(l, {
            FAKE_TESTS: files, FAKE_FAIL_BEFORE: 'src/a.test.ts',
            FAKE_STACK_AFTER: 'src/a.test.ts', FAKE_SHORT_AFTER: 'src/b.test.ts', FAKE_TIMEDOUT_AFTER: 'src/c.test.ts', FAKE_FAIL_AFTER: 'src/d.test.ts',
            FAKE_STACK_RERUN: 'src/b.test.ts',
        });
        const cls = (x: Record<string, { class: string }[]>) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v.map((t) => t.class)]));
        expect(cls(res.failures.before)).toEqual({ 'src/a.test.ts': ['assertion'] });
        expect(cls(res.failures.after)).toEqual({
            'src/a.test.ts': ['timeout'], 'src/b.test.ts': ['assertion'], 'src/c.test.ts': ['timeout'], 'src/d.test.ts': ['assertion'],
        });
        expect(cls(res.failures.rerun)).toEqual({ 'src/b.test.ts': ['timeout'] });
        expect(res.failures.after['src/a.test.ts'][0].test).toBe('src/a.test.ts the test');
    });
});
