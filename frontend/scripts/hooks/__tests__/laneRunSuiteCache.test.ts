import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync, rmSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The before-suite cache of RC-63 (P-2026-12-15-1530): a direct merge's before-suite is kept
// under ~/.jjodel-lanes/board/suite-cache/<key>.json, the key computed from git objects of
// the receiving tip (every root entry and docs/ minus prompts, the log, its archive and
// sessioni; the scope; the day; node, vitest and nuXmv; the vitest config), and a later
// before-suite on the same key reuses it. A run under load is not written; one hit in 4 runs
// live anyway and compares. Run as child processes against a fake `npm` on temporary repos,
// the load stubbed by LANE_RUN_LOADAVG, the draw by LANE_RUN_SUITE_CHECK_DRAW. A test name
// states the mutation of the script that turns it red (CLAUDE.md 5).
//
// LANE_RUN points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');

const GIT_ENV = {
    GIT_AUTHOR_NAME: 'Lane Test',
    GIT_AUTHOR_EMAIL: 'lane@test.invalid',
    GIT_COMMITTER_NAME: 'Lane Test',
    GIT_COMMITTER_EMAIL: 'lane@test.invalid',
    GIT_CONFIG_NOSYSTEM: '1',
};
const SCRIPTS_TEST = 'scripts/hooks/__tests__/x.test.ts';

// The fake npm. `run test`: a vitest JSON report, one test a file: the files named, else
// FAKE_TESTS; a file of FAKE_FAIL_<PHASE> fails. Every other script exits 0. Every call is logged.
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
  const named = rest.filter((a) => !a.startsWith('--'));
  const files = named.length ? named : list('FAKE_TESTS');
  const testResults = files.map((f) => {
    const red = list('FAKE_FAIL_' + phase).includes(f);
    return {
      name: path.join(process.cwd(), f), status: red ? 'failed' : 'passed',
      assertionResults: [{ title: 'the test', fullName: f + ' the test', status: red ? 'failed' : 'passed', duration: 5, failureMessages: red ? ['AssertionError: expected 1 to be 2'] : [] }],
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
    cache: string;
    repo: string;
    env: Record<string, string>;
    base: string;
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

const lanePrompt = (id: string) =>
    `# Prompt: a lane\n\nPrompt-ID: ${id}\nChat: C-2026-09-26-1702\nLane: fast\nStatus: eseguito 2026-09-27 · lane x · 1234567\n\n## COSA\n\nThe feature.\n`;

const vitestPkg = (version: string) => JSON.stringify({ name: 'vitest', version });

/** repo/ on `trunk`; `feat` changes frontend/src (scope full), `tools` changes frontend/scripts only (scope scripts). */
function lab(): Lab {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-suitecache-')));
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
        LANE_RUN_LOADAVG: '0',
        LANE_RUN_RERUN_POLL_MS: '10',
        LANE_RUN_SUITE_CHECK_DRAW: 'never',
        NUXMV: join(root, 'no-nuxmv'),
        FAKE_TESTS: `src/a.test.ts,src/b.test.ts,${SCRIPTS_TEST}`,
        ...GIT_ENV,
    };
    const repo = join(root, 'repo');
    mkdirSync(repo);
    gitIn(env, repo, ['init', '-q', '-b', 'trunk']);
    commitFiles(env, repo, 'base', {
        '.gitignore': 'node_modules/\n_tmp_*\n',
        'CLAUDE.md': '# rules\n',
        'docs/decisions.md': '# Decisions\n',
        'docs/claude-code-log.md': '# Log\n',
        'docs/log-inbox/feat.md': '# Inbox feat\n',
        'frontend/src/a.ts': 'a\n',
        [`frontend/${SCRIPTS_TEST}`]: 'test\n',
        'frontend/vitest.config.ts': 'export default {\n    test: {\n        testTimeout: 15000,\n    },\n};\n',
    });
    mkdirSync(join(repo, 'frontend', 'node_modules', 'vitest'), { recursive: true });
    writeFileSync(join(repo, 'frontend', 'node_modules', 'vitest', 'package.json'), vitestPkg('4.1.4'));
    for (const [branch, id, file] of [['feat', 'P-2026-09-27-0100', 'frontend/src/b.ts'], ['tools', 'P-2026-09-27-0200', 'frontend/scripts/t.mjs']]) {
        gitIn(env, repo, ['checkout', '-q', '-b', branch, 'trunk']);
        commitFiles(env, repo, `docs: add prompt ${id}`, { [`docs/prompts/claude_2026-09-27_${id.slice(-4)}_prompt_${branch}.md`]: lanePrompt(id) });
        commitFiles(env, repo, `feat: the code (${id})`, { [file]: 'x\n' });
    }
    gitIn(env, repo, ['checkout', '-q', 'trunk']);
    const base = gitIn(env, repo, ['rev-parse', 'HEAD']);
    const lanes = join(home, '.jjodel-lanes');
    return { state, lanes, cache: join(lanes, 'board', 'suite-cache'), repo, env, base };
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

const idOf = (now: string) => `P-${now.slice(0, 10)}-${now.slice(11, 13)}${now.slice(14, 16)}`;
const beforeRuns = (l: Lab) => (existsSync(join(l.state, 'npm.txt')) ? readFileSync(join(l.state, 'npm.txt'), 'utf8').split('\n') : [])
    .filter((x) => x.startsWith('run test') && x.includes('vitest-before.json')).length;

/** merge --direct of `branch` into trunk at `now`, run to the worker's end; trunk is put back on the lab's base first. */
function merge(l: Lab, now: string, env: Record<string, string> = {}, flags: string[] = [], branch = 'feat') {
    gitIn(l.env, l.repo, ['reset', '-q', '--hard', l.base]);
    const id = idOf(now);
    const runsBefore = beforeRuns(l);
    const out = laneRun(l, ['merge', branch, '--into', 'trunk', '--direct', '--no-push', ...flags], { LANE_RUN_NOW: now, ...env });
    expect(out.status, out.stderr + out.stdout).toBe(0);
    expect(waitFor(join(l.lanes, id, 'exit.txt'))).toBe(true);
    const res = JSON.parse(readFileSync(join(l.lanes, id, 'result.json'), 'utf8'));
    const log = readFileSync(join(l.lanes, id, 'log.jsonl'), 'utf8');
    return { id, res, log, ran: beforeRuns(l) - runsBefore, dir: join(l.lanes, id) };
}

/** A commit on trunk that becomes the lab's new base. */
function moveBase(l: Lab, files: Record<string, string>) {
    gitIn(l.env, l.repo, ['reset', '-q', '--hard', l.base]);
    l.base = commitFiles(l.env, l.repo, 'trunk change', files);
}

const records = (l: Lab) => (existsSync(l.cache) ? readdirSync(l.cache).filter((n) => n.endsWith('.json')) : []);
const checks = (l: Lab) => (existsSync(join(l.cache, 'checks.jsonl')) ? readFileSync(join(l.cache, 'checks.jsonl'), 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x)) : []);

describe('lane-run merge --direct: the before-suite cache (RC-63)', { timeout: 180000 }, () => {
    test('kills "the record never read", "the suite run on a hit", "result.json without the before block": a second merge on the same key skips the suite', () => {
        const l = lab();
        const a = merge(l, '2026-09-27T10:40');
        expect(a.res.before).toMatchObject({ cache: 'miss', written: true, load: { start: 0, end: 0 } });
        expect(a.ran).toBe(1);
        expect(records(l)).toEqual([a.res.before.key + '.json']);
        const b = merge(l, '2026-09-27T10:41');
        expect(b.res.before, JSON.stringify(b.res.before)).toMatchObject({ cache: 'hit', key: a.res.before.key, from: a.id, check: null });
        expect(typeof b.res.before.at).toBe('string');
        expect(b.ran).toBe(0);
        expect(existsSync(join(b.dir, 'vitest-before.json'))).toBe(true);
        expect(b.res.gates.find((g: { name: string }) => g.name === 'vitest').ok).toBe(true);
        expect(b.res.outcome).toBe('hard-stop');
        expect(b.log).toContain('Before-suite: cache hit, the record of ' + a.id);
    });

    test('kills "the prompts or the log keyed": a docs-only prompt commit and a log entry keep the key', () => {
        const l = lab();
        const a = merge(l, '2026-09-27T10:40');
        moveBase(l, { 'docs/prompts/claude_2026-09-27_1041_prompt_other.md': 'x\n', 'docs/claude-code-log.md': '# Log\n\nentry\n', 'docs/sessioni/s.md': 's\n' });
        const b = merge(l, '2026-09-27T10:42');
        expect(b.res.before).toMatchObject({ cache: 'hit', key: a.res.before.key });
        expect(b.ran).toBe(0);
    });

    test('kills "frontend/ not keyed", "docs/decisions.md not keyed", "the log inbox not keyed", "the vitest config not keyed": each change misses', () => {
        const l = lab();
        let prev = merge(l, '2026-09-27T10:40');
        const changes: Record<string, string>[] = [
            { 'frontend/src/c.ts': 'c\n' },
            { 'docs/decisions.md': '# Decisions\n\n- RC-1\n' },
            { 'docs/log-inbox/feat.md': '# Inbox feat\n\n## 2026-09-27 — ticket: t\n' },
            { 'frontend/vitest.config.ts': 'export default {\n    test: {\n        testTimeout: 15000, // changed\n    },\n};\n' },
        ];
        changes.forEach((files, i) => {
            moveBase(l, files);
            const r = merge(l, `2026-09-27T11:0${i}`);
            expect(r.res.before.cache, Object.keys(files)[0]).toBe('miss');
            expect(r.res.before.key, Object.keys(files)[0]).not.toBe(prev.res.before.key);
            expect(r.ran, Object.keys(files)[0]).toBe(1);
            prev = r;
        });
    });

    test('kills "the scope not keyed", "the engine not keyed", "the day not keyed": scripts scope, another vitest and another day miss', () => {
        const l = lab();
        const a = merge(l, '2026-09-27T10:40');
        const s = merge(l, '2026-09-27T10:41', {}, [], 'tools');
        expect(s.res.scope).toBe('scripts');
        expect(s.res.before.cache).toBe('miss');
        expect(s.ran).toBe(1);
        writeFileSync(join(l.repo, 'frontend', 'node_modules', 'vitest', 'package.json'), vitestPkg('4.2.0'));
        const e = merge(l, '2026-09-27T10:42');
        expect(e.res.before.cache).toBe('miss');
        expect(e.res.before.key).not.toBe(a.res.before.key);
        const d = merge(l, '2026-09-28T10:43');
        expect(d.res.before.cache).toBe('miss');
        expect(d.res.before.key).not.toBe(e.res.before.key);
    });

    test('kills "an incomplete record served": a record not marked complete, or missing a tracked test file, is a miss and is rewritten', () => {
        const l = lab();
        const a = merge(l, '2026-09-27T10:40');
        const path = join(l.cache, a.res.before.key + '.json');
        const rec = JSON.parse(readFileSync(path, 'utf8'));
        writeFileSync(path, JSON.stringify({ ...rec, complete: false }));
        const b = merge(l, '2026-09-27T10:41');
        expect(b.res.before).toMatchObject({ cache: 'miss', written: true });
        expect(b.ran).toBe(1);
        const files = { ...rec.files };
        delete files[SCRIPTS_TEST];
        writeFileSync(path, JSON.stringify({ ...rec, files }));
        const c = merge(l, '2026-09-27T10:42');
        expect(c.res.before.cache).toBe('miss');
        expect(c.ran).toBe(1);
    });

    test('kills "a run under load written", "only the start sampled": a load above 20 at the start or the end of the before-suite writes nothing', () => {
        for (const seq of ['30,0', '0,30,0']) {
            const l = lab();
            const a = merge(l, '2026-09-27T10:40', { LANE_RUN_LOADAVG: seq });
            expect(a.res.before.cache, seq).toBe('not-written: load');
            expect(a.res.before.written, seq).toBe(false);
            expect(records(l), seq).toEqual([]);
            // RC-61 order kept: the after-suite's start reads the value the before-suite's end peeked.
            expect(a.res.load.before, seq).toBe(Number(seq.split(',')[0]));
        }
    });

    test('kills "no live check", "agreement not recorded": a drawn hit runs live, agrees and appends to checks.jsonl', () => {
        const l = lab();
        const a = merge(l, '2026-09-27T10:40');
        const b = merge(l, '2026-09-27T10:41', { LANE_RUN_SUITE_CHECK_DRAW: 'always' });
        expect(b.ran).toBe(1);
        expect(b.res.before).toMatchObject({ cache: 'hit', check: { outcome: 'agree', files: [] } });
        expect(checks(l)).toEqual([expect.objectContaining({ promptId: b.id, from: a.id, key: a.res.before.key, outcome: 'agree' })]);
        expect(records(l)).toHaveLength(1);
    });

    test('kills "a difference at low load kept", "the cached result used after a difference": the record is deleted and the live reds count', () => {
        const l = lab();
        const a = merge(l, '2026-09-27T10:40');
        const b = merge(l, '2026-09-27T10:41', { LANE_RUN_SUITE_CHECK_DRAW: 'always', FAKE_FAIL_BEFORE: 'src/a.test.ts', FAKE_FAIL_AFTER: 'src/a.test.ts' });
        expect(b.res.before).toMatchObject({ cache: 'hit', deleted: true, check: { outcome: 'differ', files: ['src/a.test.ts'] } });
        expect(records(l)).toEqual([]);
        expect(checks(l).map((c) => c.outcome)).toEqual(['differ']);
        expect(b.res.reds.vitest).toEqual({ inherited: ['src/a.test.ts'], new: [] });
        expect(b.log).toContain('suite-cache: the live check differs from the record of ' + a.id);
    });

    test('kills "a difference under load deletes": a difference with the load above 20 is inconclusive, the record stays, the live result is used', () => {
        const l = lab();
        merge(l, '2026-09-27T10:40');
        const b = merge(l, '2026-09-27T10:41', { LANE_RUN_SUITE_CHECK_DRAW: 'always', LANE_RUN_LOADAVG: '30,0', FAKE_FAIL_BEFORE: 'src/a.test.ts', FAKE_FAIL_AFTER: 'src/a.test.ts' });
        expect(b.res.before).toMatchObject({ cache: 'hit', check: { outcome: 'inconclusive' } });
        expect(b.res.before.deleted).toBeUndefined();
        expect(records(l)).toHaveLength(1);
        expect(b.res.reds.vitest).toEqual({ inherited: ['src/a.test.ts'], new: [] });
    });

    test('kills "--no-suite-cache ignored", "--no-suite-cache without --direct accepted": the flag forces a live before-suite', () => {
        const l = lab();
        merge(l, '2026-09-27T10:40');
        const b = merge(l, '2026-09-27T10:41', {}, ['--no-suite-cache']);
        expect(b.res.before).toMatchObject({ cache: 'off: --no-suite-cache', key: null });
        expect(b.ran).toBe(1);
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--no-suite-cache'], { LANE_RUN_NOW: '2026-09-27T10:42' });
        expect(r.status).not.toBe(0);
        expect(r.stderr + r.stdout).toContain('--no-suite-cache takes --direct');
    });

    test('kills "no pruning", "pruning the fresh": records older than 14 days go at write time, younger ones stay', () => {
        const l = lab();
        mkdirSync(l.cache, { recursive: true });
        writeFileSync(join(l.cache, 'old.json'), JSON.stringify({ version: 1, at: '2026-09-10T08:00:00.000Z' }));
        writeFileSync(join(l.cache, 'young.json'), JSON.stringify({ version: 1, at: '2026-09-20T08:00:00.000Z' }));
        const a = merge(l, '2026-09-27T10:40');
        expect(records(l).sort()).toEqual([a.res.before.key + '.json', 'young.json'].sort());
    });

    test('kills "ignored test files keyed": a gitignored test file vitest would pick up turns the cache off for that merge', () => {
        const l = lab();
        merge(l, '2026-09-27T10:40');
        const probe = join(l.repo, 'frontend', 'src', '__tests__', '_tmp_probe.test.ts');
        mkdirSync(dirname(probe), { recursive: true });
        writeFileSync(probe, 'x\n');
        const b = merge(l, '2026-09-27T10:41');
        rmSync(probe);
        expect(b.res.before.cache).toContain('off: ignored test files on disk');
        expect(b.ran).toBe(1);
    });
});
