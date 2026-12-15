import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, chmodSync, realpathSync, rmSync, utimesSync, symlinkSync, appendFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// RC-67 (P-2026-12-15-1630), on RC-60: an automatic handoff that is refused names which of its six
// conditions failed (session, head, base, fresh, untracked, diff), with the values compared, in
// continuation-refused.json; the lane's new files (untracked, not ignored, regular, inside the
// worktree) no longer refuse: path and blob go to handoff-new.json, the content to handoff-new.diff,
// and the fresh session is told. A symlink leaving the tree, or an ignored file the Read windows
// name, still refuses by name. The lane runs as in laneRunCeilings.test.ts (a fake `claude` that
// stops at its ceiling once, the wrapper's after-exit off), then the test changes one thing and runs
// `after-exit` itself. A test name states the mutation that turns it red (CLAUDE.md 5).
//
// LANE_RUN points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');
const ID = 'P-2026-09-26-1700';
const PROMPT = `# Prompt: a lane\n\nPrompt-ID: ${ID}\nChat: C-2026-12-13-1850\nLane: fast\nStatus: da eseguire\n\n## COSA\n\nDo the thing.\n`;

// The fake of laneRunCeilings.test.ts, its ceiling branch only: the first FAKE_CEILINGS calls stop at
// the ceiling with ceiling-stop.json and an attributed handoff; any later call ends `done`.
const FAKE = `
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
const state = process.env.FAKE_STATE;
const counter = join(state, 'n');
const n = (existsSync(counter) ? Number(readFileSync(counter, 'utf8')) : 0) + 1;
writeFileSync(counter, String(n));
const stdin = readFileSync(0, 'utf8');
writeFileSync(join(state, 'call-' + n + '.json'), JSON.stringify({ args: process.argv.slice(2), stdin }));
const session = 'sess-' + n;
const out = (e) => process.stdout.write(JSON.stringify({ session_id: session, ...e }) + '\\n');
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
out({ type: 'system', subtype: 'init', model: 'fixture-model' });
const lane = dirname(process.env.JJODEL_LANE_LOG);
if (n <= Number(process.env.FAKE_CEILINGS || 0)) {
    out({ type: 'assistant', message: { id: 'm' + n, usage: { input_tokens: 250001 }, content: [{ type: 'text', text: 'Outcome: hard-stop' }] } });
    const at = new Date().toISOString();
    writeFileSync(join(lane, 'ceiling-stop.json'), JSON.stringify({ schema: 1, session, logFrom: Number(process.env.JJODEL_LANE_LOG_FROM), context: 250001, at }));
    const head = git('rev-parse', 'HEAD');
    const windows = '## Read windows\\n\\n- prompt.md lines 1-9 blob ' + git('hash-object', 'prompt.md') + '\\n\\n';
    writeFileSync(join(lane, 'handoff.md'), 'Session: ' + session + '\\nHead: ' + head + '\\nBase: ' + head + '\\nContinuation: context-ceiling\\n\\n' + windows +
        ['Task', 'Scope', 'Decisions taken', 'Evidence', 'Current diff', 'Remaining checks'].map((s) => '## ' + s + '\\n\\nVerified ' + s + ' of ' + session + '.\\n').join('\\n'));
    writeFileSync(join(lane, 'handoff.diff'), git('diff', '--binary', head));
} else {
    out({ type: 'assistant', message: { content: [{ type: 'text', text: 'Outcome: done' }] } });
}
out({ type: 'result', result: 'end' });
`;

const dirs: string[] = [];
afterAll(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

interface Lab { worktree: string; state: string; dir: string; env: Record<string, string>; home: string }

/** A lane stopped at its ceiling with a valid handoff, the automatic continuation not yet run. */
function stopped(): Lab {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-handoff-')));
    dirs.push(root);
    const home = join(root, 'home');
    const worktree = join(root, 'worktree');
    const state = join(root, 'state');
    const bin = join(root, 'bin');
    for (const d of [home, worktree, state, bin]) mkdirSync(d, { recursive: true });
    writeFileSync(join(state, 'fake.mjs'), FAKE);
    writeFileSync(join(bin, 'claude'), '#!/bin/sh\nexec "' + process.execPath + '" "' + join(state, 'fake.mjs') + '" "$@"\n');
    chmodSync(join(bin, 'claude'), 0o755);
    writeFileSync(join(worktree, 'prompt.md'), PROMPT);
    const g = (...a: string[]) => expect(spawnSync('git', a, { cwd: worktree, encoding: 'utf8' }).status).toBe(0);
    g('init', '-q'); g('config', 'user.name', 'Harness Test'); g('config', 'user.email', 'harness@example.test');
    g('add', 'prompt.md'); g('commit', '-q', '-m', 'fixture');
    const env = { HOME: home, PATH: `${bin}:/usr/bin:/bin`, FAKE_STATE: state, LANE_RUN_LOADAVG: '0', FAKE_CEILINGS: '1', LANE_RUN_AFTER_EXIT: '0' };
    const l = { worktree, state, dir: join(home, '.jjodel-lanes', ID), env, home };
    const r = laneRun(l, ['start', worktree, 'prompt.md']);
    expect(r.status, r.stderr).toBe(0);
    expect(until(() => existsSync(join(l.dir, 'exit.txt')) && existsSync(join(l.dir, 'handoff.diff')) && !existsSync(join(l.dir, 'after-exit.pending')))).toBe(true);
    return l;
}

function laneRun(l: Pick<Lab, 'env' | 'home'>, args: string[]) {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: l.home, env: l.env, encoding: 'utf8', timeout: 30000 });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function until(check: () => boolean, ms = 20000): boolean {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        if (check()) return true;
        spawnSync('/bin/sleep', ['0.1']);
    }
    return check();
}

const handoff = (l: Lab) => join(l.dir, 'handoff.md');
const edit = (l: Lab, from: RegExp, to: string) => writeFileSync(handoff(l), readFileSync(handoff(l), 'utf8').replace(from, to));
const blob = (l: Lab, path: string) => spawnSync('git', ['hash-object', '--', path], { cwd: l.worktree, encoding: 'utf8' }).stdout.trim();
const callCount = (l: Lab) => readdirSync(l.state).filter((n) => /^call-\d+\.json$/.test(n)).length;

/** after-exit refuses: the names of the failed conditions, as continuation-refused.json records them, and its reason. */
function refused(l: Lab) {
    const r = laneRun(l, ['after-exit', ID]);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(callCount(l)).toBe(1);
    const rec = JSON.parse(readFileSync(join(l.dir, 'continuation-refused.json'), 'utf8'));
    return { names: (rec.checks || []).map((c: { name: string }) => c.name), checks: rec.checks, reason: rec.reason as string, stdout: r.stdout };
}

describe('RC-67 on RC-60: an automatic handoff refusal names its condition', { timeout: 60000 }, () => {
    test('kills "the session not compared": a handoff of another session fails `session` with both values', () => {
        const l = stopped();
        edit(l, /^Session: sess-1$/m, 'Session: sess-9');
        const r = refused(l);
        expect(r.names).toEqual(['session']);
        expect(r.checks[0].detail).toBe('handoff Session sess-9, current session sess-1');
        expect(r.reason).toContain('failed: session (handoff Session sess-9, current session sess-1)');
        expect(r.stdout).toContain('automatic continuation refused: automatic handoff refused, failed: session');
    });

    test('kills "the head not compared": a handoff of another HEAD fails `head`', () => {
        const l = stopped();
        edit(l, /^Head: [0-9a-f]{40}$/m, 'Head: ' + 'a'.repeat(40));
        const r = refused(l);
        expect(r.names).toEqual(['head']);
        expect(r.checks[0].detail).toContain('handoff Head ' + 'a'.repeat(40) + ', worktree HEAD ');
    });

    test('kills "the base form not checked": a Base that is no sha fails `base` and nothing else', () => {
        const l = stopped();
        edit(l, /^Base: [0-9a-f]{40}$/m, 'Base: main');
        expect(refused(l).names).toEqual(['base']);
    });

    test('kills "the freshness not checked": a handoff.md older than the ceiling stop fails `fresh`', () => {
        const l = stopped();
        const old = new Date('2001-01-01T00:00:00Z');
        utimesSync(handoff(l), old, old);
        const r = refused(l);
        expect(r.names).toEqual(['fresh']);
        expect(r.checks[0].detail).toContain('handoff.md written 2001-01-01T00:00:00.000Z, before the ceiling stop at ');
    });

    test('kills "the diff not compared": a handoff.diff that is not git diff of Base fails `diff` with both hashes', () => {
        const l = stopped();
        writeFileSync(join(l.dir, 'handoff.diff'), 'not the diff\n');
        const r = refused(l);
        expect(r.names).toEqual(['diff']);
        expect(r.checks[0].detail).toMatch(/^handoff\.diff [0-9a-f]{12} \(13 bytes\), git diff --binary [0-9a-f]{12} [0-9a-f]{12} \(0 bytes\)$/);
    });

    test('kills "a symlink passes as a new file": a symlink leaving the tree fails `untracked` by its path', () => {
        const l = stopped();
        symlinkSync('/etc/hosts', join(l.worktree, 'outside.txt'));
        const r = refused(l);
        expect(r.names).toEqual(['untracked']);
        expect(r.checks[0].detail).toMatch(/^outside\.txt \(symlink to .*hosts, outside the tree\)$/);
    });

    test('kills "ignored files never refuse": an ignored file the Read windows name fails `untracked`', () => {
        const l = stopped();
        appendFileSync(join(l.worktree, '.git', 'info', 'exclude'), 'secret.txt\n');
        writeFileSync(join(l.worktree, 'secret.txt'), 'local only\n');
        edit(l, /(- prompt\.md lines 1-9 blob [0-9a-f]{40})/, '$1\n- secret.txt lines 1-1 blob ' + blob(l, 'secret.txt'));
        const r = refused(l);
        expect(r.names).toEqual(['untracked']);
        expect(r.checks[0].detail).toBe('secret.txt (ignored, named by the Read windows)');
    });

    test('kills "one failure hides the others": two broken conditions are both named', () => {
        const l = stopped();
        edit(l, /^Session: sess-1$/m, 'Session: sess-9');
        writeFileSync(join(l.dir, 'handoff.diff'), 'not the diff\n');
        expect(refused(l).names).toEqual(['session', 'diff']);
    });
});

describe('RC-67 on RC-60: the lane\'s new files travel with the handoff', { timeout: 60000 }, () => {
    test('kills "a new file refuses" and "the new file not recorded": an untracked file of the lane continues, recorded by path and blob, its content beside the diff, never staged', () => {
        const l = stopped();
        mkdirSync(join(l.worktree, 'docs'), { recursive: true });
        writeFileSync(join(l.worktree, 'docs', 'new-report.md'), '# Report\n\nfindings\n');
        const want = blob(l, 'docs/new-report.md');
        const r = laneRun(l, ['after-exit', ID]);
        expect(r.status, r.stdout + r.stderr).toBe(0);
        expect(until(() => callCount(l) === 2)).toBe(true);
        expect(existsSync(join(l.dir, 'continuation-refused.json'))).toBe(false);
        expect(JSON.parse(readFileSync(join(l.dir, 'handoff-new.json'), 'utf8'))).toEqual({ schema: 1, files: [{ path: 'docs/new-report.md', blob: want }] });
        const diff = readFileSync(join(l.dir, 'handoff-new.diff'), 'utf8');
        expect(diff).toContain('new file mode 100644');
        expect(diff).toContain('+findings');
        expect(JSON.parse(readFileSync(join(l.dir, 'handoff-state.json'), 'utf8')).newFiles.files).toEqual([{ path: 'docs/new-report.md', blob: want }]);
        const stdin = JSON.parse(readFileSync(join(l.state, 'call-2.json'), 'utf8')).stdin as string;
        expect(stdin).toContain('New files of the lane, untracked and not committed');
        expect(stdin).toContain('docs/new-report.md blob ' + want);
        const staged = spawnSync('git', ['status', '--porcelain'], { cwd: l.worktree, encoding: 'utf8' }).stdout;
        expect(staged).toContain('?? docs/');
    });

    test('kills "an earlier record survives": a seal with no new file leaves no handoff-new.json behind', () => {
        const l = stopped();
        writeFileSync(join(l.dir, 'handoff-new.json'), '{"schema":1,"files":[{"path":"old.md","blob":"x"}]}\n');
        const r = laneRun(l, ['after-exit', ID]);
        expect(r.status, r.stdout + r.stderr).toBe(0);
        expect(existsSync(join(l.dir, 'handoff-new.json'))).toBe(false);
        expect(until(() => callCount(l) === 2)).toBe(true);
        expect(JSON.parse(readFileSync(join(l.state, 'call-2.json'), 'utf8')).stdin).not.toContain('New files of the lane');
    });
});
