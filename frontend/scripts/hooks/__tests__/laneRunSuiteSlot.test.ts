import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// RC-67 (P-2026-12-15-1630): one full suite of lane-run at a time on this Mac (the suite slot,
// ~/.jjodel-lanes/locks/suite.slot), and a load read net of our own suite: start is admitted up
// to LOAD_CEILING (90) while a live holder has the slot and up to --max-load plus the share the
// last suite still holds (suite.last.json, decayed with a 60 s time constant) otherwise; a
// deferral is one line of board/deferred-starts.jsonl. The RC-61 wait ends when no lane gate runs
// (LANE_RUN_GATE_COUNT stubs the count) and the load net of that share is under --rerun-max-load.
// Child processes against a fake `npm` and a fake `claude` on temporary repos, the load stubbed
// by LANE_RUN_LOADAVG. A test name states the mutation of the script that turns it red (CLAUDE.md 5).
//
// LANE_RUN points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');

const LANE_ID = 'P-2026-09-27-0100';
const GIT_ENV = {
    GIT_AUTHOR_NAME: 'Lane Test',
    GIT_AUTHOR_EMAIL: 'lane@test.invalid',
    GIT_COMMITTER_NAME: 'Lane Test',
    GIT_COMMITTER_EMAIL: 'lane@test.invalid',
    GIT_CONFIG_NOSYSTEM: '1',
};

// The fake npm. `run test`: a vitest JSON report, one test a file (the files named, else
// FAKE_TESTS); a file of FAKE_STACK_<PHASE> fails with vitest 4's STACK_TRACE_ERROR after 16 s.
// With FAKE_SUITE_LOG it sleeps FAKE_SUITE_MS around the report and appends `start` and `end`
// lines (its prompt, phase, time) to that shared file. Every other script exits 0.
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
  const mark = (what) => process.env.FAKE_SUITE_LOG && fs.appendFileSync(process.env.FAKE_SUITE_LOG, JSON.stringify({ what, who: process.env.FAKE_WHO, phase, at: Date.now() }) + '\\n');
  mark('start');
  if (process.env.FAKE_SUITE_MS) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Number(process.env.FAKE_SUITE_MS));
  const named = rest.filter((a) => !a.startsWith('--'));
  const files = named.length ? named : list('FAKE_TESTS');
  const testResults = files.map((f) => {
    const bad = list('FAKE_STACK_' + phase).includes(f);
    return {
      name: path.join(process.cwd(), f), status: bad ? 'failed' : 'passed',
      assertionResults: [{ title: 'the test', fullName: f + ' the test', status: bad ? 'failed' : 'passed', duration: bad ? 16000 : 5, failureMessages: bad ? ['Error: STACK_TRACE_ERROR\\n    at task (chunk-artifact.js:1784:27)'] : [] }],
    };
  });
  fs.writeFileSync(out, JSON.stringify({ testResults }));
  mark('end');
  process.exit(0);
}
process.exit(0);
`;

const dirs: string[] = [];
afterAll(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

const tempRoot = (prefix: string) => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
    dirs.push(root);
    return root;
};

function gitIn(env: Record<string, string>, cwd: string, args: string[]): string {
    const r = spawnSync('git', args, { cwd, env: { ...env, ...GIT_ENV }, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
    return r.stdout.trim();
}

function commitFiles(env: Record<string, string>, repo: string, message: string, files: Record<string, string>): void {
    for (const [p, text] of Object.entries(files)) {
        mkdirSync(dirname(join(repo, p)), { recursive: true });
        writeFileSync(join(repo, p), text);
    }
    gitIn(env, repo, ['add', '--', ...Object.keys(files)]);
    gitIn(env, repo, ['commit', '-q', '-m', message, '--', ...Object.keys(files)]);
}

const lanePrompt = (id: string, status: string) =>
    `# Prompt: a lane\n\nPrompt-ID: ${id}\nChat: C-2026-09-26-1702\nLane: fast\nStatus: ${status}\n\n## COSA\n\nThe feature.\n`;

interface MergeLab { state: string; lanes: string; repo: string; env: Record<string, string>; mergeId: string }

/** repo/ on `trunk`, the branch `feat` adding a flipped prompt and src code; HOME given, so two labs can share the Mac's lanes folder. */
function mergeLab(home: string, minute: string): MergeLab {
    const root = tempRoot('lane-slot-');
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
        LANE_RUN_NOW: '2026-09-27T10:' + minute,
        LANE_RUN_LOADAVG: '0',
        LANE_RUN_RERUN_POLL_MS: '10',
        LANE_RUN_SLOT_POLL_MS: '20',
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
    return { state, lanes: join(home, '.jjodel-lanes'), repo, env, mergeId: 'P-2026-09-27-10' + minute };
}

function laneRun(cwd: string, env: Record<string, string>, args: string[]) {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd, env, encoding: 'utf8', timeout: 45000 });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function waitFor(file: string, ms = 40000): boolean {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        if (existsSync(file)) return true;
        spawnSync('/bin/sleep', ['0.05']);
    }
    return existsSync(file);
}

/** merge --direct of feat into trunk: the worker started, not waited for. */
function startMerge(l: MergeLab, env: Record<string, string> = {}, flags: string[] = []) {
    const out = laneRun(l.repo, { ...l.env, ...env }, ['merge', 'feat', '--into', 'trunk', '--direct', '--no-push', ...flags]);
    expect(out.status, out.stderr).toBe(0);
    expect(out.stdout, out.stdout).toContain('direct: worker started');
}

function finished(l: MergeLab) {
    expect(waitFor(join(l.lanes, l.mergeId, 'exit.txt'))).toBe(true);
    const res = JSON.parse(readFileSync(join(l.lanes, l.mergeId, 'result.json'), 'utf8'));
    return { res, vitest: res.gates.find((g: { name: string }) => g.name === 'vitest') };
}

const jsonLines = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((x) => JSON.parse(x)) : []);

describe('lane-run: one full suite at a time (RC-67 suite slot)', { timeout: 120000 }, () => {
    test('kills "no suite slot" and "the wait not recorded": two direct merges on one Mac run their suites one after the other, the wait in result.json and lock-events.jsonl', () => {
        const home = join(tempRoot('lane-slot-home-'), 'home');
        const log = join(dirname(home), 'suites.jsonl');
        const a = mergeLab(home, '40');
        const b = mergeLab(home, '41');
        const slow = { FAKE_SUITE_LOG: log, FAKE_SUITE_MS: '1500' };
        startMerge(a, { ...slow, FAKE_WHO: 'a' });
        startMerge(b, { ...slow, FAKE_WHO: 'b' });
        const ra = finished(a).res;
        const rb = finished(b).res;
        const marks = jsonLines(log);
        expect(marks.filter((m) => m.what === 'start')).toHaveLength(4);
        // Never two suites at once: every start comes after the previous suite's end.
        let open = 0;
        for (const m of [...marks].sort((x, y) => x.at - y.at || (x.what === 'end' ? -1 : 1))) {
            open += m.what === 'start' ? 1 : -1;
            expect(open, JSON.stringify(marks)).toBeLessThanOrEqual(1);
        }
        const waits = [...ra.slot.waits, ...rb.slot.waits];
        expect(waits.length, JSON.stringify([ra.slot, rb.slot])).toBeGreaterThanOrEqual(1);
        for (const w of waits) {
            expect(['before', 'after']).toContain(w.suite);
            expect([a.mergeId, b.mergeId]).toContain(w.holder);
            expect(typeof w.seconds).toBe('number');
        }
        const events = jsonLines(join(a.lanes, 'board', 'lock-events.jsonl')).filter((e) => e.kind === 'suite-wait');
        expect(events).toHaveLength(waits.length);
        expect(existsSync(join(a.lanes, 'locks', 'suite.slot'))).toBe(false);
        expect(JSON.parse(readFileSync(join(a.lanes, 'locks', 'suite.last.json'), 'utf8'))).toMatchObject({ suite: 'after', load: 0 });
    });

    test('kills "a stale slot is waited for": a slot whose holder pid is dead is broken and taken, with no wait', () => {
        const home = join(tempRoot('lane-slot-home-'), 'home');
        const a = mergeLab(home, '40');
        const dead = spawnSync('/usr/bin/true').pid;
        mkdirSync(join(a.lanes, 'locks', 'suite.slot'), { recursive: true });
        writeFileSync(join(a.lanes, 'locks', 'suite.slot', 'owner.json'), JSON.stringify({ slot: 'suite', pid: dead, promptId: 'P-2026-09-27-0900', token: 'x' }));
        startMerge(a);
        const { res, vitest } = finished(a);
        expect(vitest.ok, JSON.stringify(res)).toBe(true);
        expect(res.slot.waits).toEqual([]);
        expect(existsSync(join(a.lanes, 'locks', 'suite.slot'))).toBe(false);
    });
});

describe('lane-run: the RC-61 wait ends when the other load is gone (RC-67)', { timeout: 120000 }, () => {
    test('kills "no residual" and "running gates ignored": the rerun goes at the first reading with no lane gate and the load net of the last suite under 8', () => {
        const home = join(tempRoot('lane-slot-home-'), 'home');
        const a = mergeLab(home, '40');
        startMerge(a, { LANE_RUN_LOADAVG: '2,30,30,31,32,33,5', LANE_RUN_GATE_COUNT: '1,1,0', FAKE_STACK_AFTER: 'src/b.test.ts' });
        const { res, vitest } = finished(a);
        expect(vitest.ok, JSON.stringify(res)).toBe(true);
        expect(res.rerun).toMatchObject({ deferred: true, outcome: 'green', slot: 'held', gates: 0, load: { afterEnd: 30, atRerun: 33 } });
        expect(res.rerun.load.residual).toBeGreaterThan(29);
    });

    test('kills "the gate count ends the cap": a lane gate that never ends still runs the wait out at --rerun-wait', () => {
        const home = join(tempRoot('lane-slot-home-'), 'home');
        const a = mergeLab(home, '40');
        startMerge(a, { LANE_RUN_LOADAVG: '2,30,30,2', LANE_RUN_GATE_COUNT: '1', FAKE_STACK_AFTER: 'src/b.test.ts' }, ['--rerun-wait', '0']);
        const { res, vitest } = finished(a);
        expect(vitest.ok).toBe(false);
        expect(res.outcome).toBe('blocked');
        expect(res.rerun).toMatchObject({ deferred: true, outcome: 'wait ran out', gates: 1, load: { atRerun: null, last: 2 } });
        expect(vitest.detail).toContain('1 lane gates running');
        expect(existsSync(join(a.lanes, 'locks', 'suite.slot'))).toBe(false);
    });
});

// ── start admission ─────────────────────────────────────────────────────────

const START_ID = 'P-2026-09-26-1700';
const START_PROMPT = `# Prompt: a lane\n\nPrompt-ID: ${START_ID}\nChat: C-2026-12-13-1850\nLane: fast\nStatus: da eseguire\n\n## COSA\n\nDo the thing.\n`;
const FAKE_CLAUDE = `
const out = (e) => process.stdout.write(JSON.stringify({ session_id: 'sess-1', ...e }) + '\\n');
out({ type: 'system', subtype: 'init', model: 'fixture-model' });
out({ type: 'assistant', message: { content: [{ type: 'text', text: 'Outcome: done' }] } });
out({ type: 'result', result: 'end' });
`;

interface StartLab { home: string; worktree: string; lanes: string; env: Record<string, string> }

function startLab(): StartLab {
    const root = tempRoot('lane-admit-');
    const home = join(root, 'home');
    const worktree = join(root, 'worktree');
    const bin = join(root, 'bin');
    for (const d of [home, worktree, bin]) mkdirSync(d, { recursive: true });
    writeFileSync(join(root, 'fake.mjs'), FAKE_CLAUDE);
    writeFileSync(join(bin, 'claude'), '#!/bin/sh\nexec "' + process.execPath + '" "' + join(root, 'fake.mjs') + '" "$@"\n');
    chmodSync(join(bin, 'claude'), 0o755);
    writeFileSync(join(worktree, 'prompt.md'), START_PROMPT);
    const g = (...a: string[]) => expect(spawnSync('git', a, { cwd: worktree, encoding: 'utf8' }).status).toBe(0);
    g('init', '-q'); g('config', 'user.name', 'Harness Test'); g('config', 'user.email', 'harness@example.test');
    g('add', 'prompt.md'); g('commit', '-q', '-m', 'fixture');
    return { home, worktree, lanes: join(home, '.jjodel-lanes'), env: { HOME: home, PATH: `${bin}:/usr/bin:/bin`, LANE_RUN_AFTER_EXIT: '0' } };
}

const startAt = (l: StartLab, load: number) => laneRun(l.home, { ...l.env, LANE_RUN_LOADAVG: String(load) }, ['start', l.worktree, 'prompt.md']);
const deferredStarts = (l: StartLab) => jsonLines(join(l.lanes, 'board', 'deferred-starts.jsonl'));
function slotOwner(l: StartLab, pid: number) {
    mkdirSync(join(l.lanes, 'locks', 'suite.slot'), { recursive: true });
    writeFileSync(join(l.lanes, 'locks', 'suite.slot', 'owner.json'), JSON.stringify({ slot: 'suite', pid, promptId: 'P-2026-09-27-1040', token: 't' }));
}
const lastSuite = (l: StartLab, at: number, load: number) => {
    mkdirSync(join(l.lanes, 'locks'), { recursive: true });
    writeFileSync(join(l.lanes, 'locks', 'suite.last.json'), JSON.stringify({ at, load, promptId: 'P-2026-09-27-1040', suite: 'after' }));
};

describe('lane-run start: the load net of our own suite (RC-67 on RC-57)', { timeout: 60000 }, () => {
    test('kills "the deferral not written": with no suite of ours, load 30 is deferred at 20 and the deferral is one line of deferred-starts.jsonl', () => {
        const l = startLab();
        const r = startAt(l, 30);
        expect(r.status, r.stderr).toBe(4);
        expect(r.stderr).toBe('deferred: load 30.00 above 20\n');
        const lines = deferredStarts(l);
        expect(lines).toHaveLength(1);
        expect(lines[0]).toMatchObject({ prompt: START_ID, load: 30, limit: 20, reason: 'above max-load', slot: null, residual: 0 });
        expect(Number.isFinite(Date.parse(lines[0].at))).toBe(true);
    });

    test('kills "the slot ignored at admission" and "no ceiling while the slot is held": with our suite holding the slot, 50 is admitted and 95 deferred at 90', () => {
        const l = startLab();
        slotOwner(l, process.pid);
        const ok = startAt(l, 50);
        expect(ok.status, ok.stderr).toBe(0);
        const l2 = startLab();
        slotOwner(l2, process.pid);
        const r = startAt(l2, 95);
        expect(r.status, r.stderr).toBe(4);
        expect(r.stderr).toContain('deferred: load 95.00 above 90 (the ceiling while the suite of P-2026-09-27-1040 holds the slot)');
        expect(deferredStarts(l2)[0]).toMatchObject({ limit: 90, reason: 'ceiling, slot held', slot: 'P-2026-09-27-1040' });
    });

    test('kills "a dead holder counts as our suite": a slot whose pid is dead does not raise the limit', () => {
        const l = startLab();
        slotOwner(l, spawnSync('/usr/bin/true').pid);
        const r = startAt(l, 50);
        expect(r.status, r.stderr).toBe(4);
        expect(deferredStarts(l)[0]).toMatchObject({ limit: 20, slot: null });
    });

    test('kills "no residual at admission" and "the residual never decays": a suite just ended leaves its share, ten minutes later none', () => {
        const l = startLab();
        lastSuite(l, Date.now(), 63);
        const ok = startAt(l, 70);
        expect(ok.status, ok.stderr).toBe(0);
        const l2 = startLab();
        lastSuite(l2, Date.now() - 600000, 63);
        const r = startAt(l2, 70);
        expect(r.status, r.stderr).toBe(4);
        expect(deferredStarts(l2)[0]).toMatchObject({ limit: 20 });
    });
});
