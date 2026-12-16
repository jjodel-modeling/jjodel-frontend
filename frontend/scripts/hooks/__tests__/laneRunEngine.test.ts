import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// lane-run.mjs and the node engine of the tree (P-2026-12-13-1301): the .nvmrc
// major mapped to an installed binary (nvm, then Homebrew, then the PATH), a
// re-exec under it when the running node has another major, a refusal when none
// is installed, --engine overriding the lookup, the engine first on the PATH of
// the session, written to engine.txt and shown by status. Run as child processes
// against a fake `claude` and fake node binaries in a temporary layout: a fake
// node answers --version with its own version, logs that it ran, and execs the
// node of the suite. A test name states the mutation of the script that turns it
// red (CLAUDE.md 5).
//
// LANE_RUN points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');

const ID = 'P-2026-09-26-1641';
const SESSION = '0b7e1f52-3c9d-4e8a-9f10-2a3b4c5d6e7f';
const PROMPT = `# Prompt: a lane\n\nPrompt-ID: ${ID}\nChat: C-2026-09-25-1353\nLane: fast\nStatus: da eseguire\n\n## COSA\n\nDo the thing.\n`;
// A major no real node of the suite has.
const DECLARED = '7.1.0';
const OWN_MAJOR = process.versions.node.split('.')[0];

const FAKE_CLAUDE = `#!/bin/sh
cat > /dev/null
echo "path=$PATH" >> "$FAKE_STATE/claude.txt"
echo '{"type":"system","subtype":"init","session_id":"'"$FAKE_SESSION"'"}'
exit 0
`;

const fakeNode = (version: string) => `#!/bin/sh
if [ "$1" = "--version" ]; then echo ${version}; exit 0; fi
echo "$0" >> "$FAKE_STATE/engines.txt"
exec "${process.execPath}" "$@"
`;

const dirs: string[] = [];
afterAll(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

interface Lab {
    root: string;
    home: string;
    worktree: string;
    state: string;
    bin: string;
    nvm: string;
    brew: string;
    lane: string;
    env: Record<string, string>;
}

/** A HOME, a worktree, a fake claude on the PATH, an empty nvm dir and Homebrew prefix, a .nvmrc declaring DECLARED. */
function lab(nvmrc = DECLARED): Lab {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-engine-')));
    dirs.push(root);
    const [home, worktree, state, bin, nvm, brew] = ['home', 'worktree', 'state', 'bin', 'nvm', 'brew'].map((d) => join(root, d));
    for (const d of [home, worktree, state, bin, nvm, brew]) mkdirSync(d, { recursive: true });
    writeFileSync(join(bin, 'claude'), FAKE_CLAUDE);
    chmodSync(join(bin, 'claude'), 0o755);
    writeFileSync(join(worktree, 'prompt.md'), PROMPT);
    writeFileSync(join(root, '.nvmrc'), nvmrc + '\n');
    const env: Record<string, string> = {
        HOME: home,
        PATH: `${bin}:/usr/bin:/bin`,
        NVM_DIR: nvm,
        LANE_RUN_HOMEBREW: brew,
        LANE_RUN_NVMRC: join(root, '.nvmrc'),
        FAKE_STATE: state,
        FAKE_SESSION: SESSION,
        // RC-57: start defers above a load of 20; the real load never defers a test lab.
        LANE_RUN_LOADAVG: '0',
    };
    return { root, home, worktree, state, bin, nvm, brew, lane: join(home, '.jjodel-lanes', ID), env };
}

/** A fake node of `version` at `dir`/node; its path. */
function install(dir: string, version: string): string {
    mkdirSync(dir, { recursive: true });
    const path = join(dir, 'node');
    writeFileSync(path, fakeNode(version));
    chmodSync(path, 0o755);
    return path;
}

function laneRun(l: Lab, args: string[], env: Record<string, string> = {}) {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: l.home, env: { ...l.env, ...env }, encoding: 'utf8', timeout: 20000 });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function waitFor(path: string, ms = 10000): boolean {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        if (existsSync(path)) return true;
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
    return existsSync(path);
}

const lines = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8').trim().split('\n').filter(Boolean) : []);
const claudePath = (l: Lab) => lines(join(l.state, 'claude.txt')).map((s) => s.replace(/^path=/, '').split(':')[0]);

/** start, then the exit of the fake session; the start's result. */
function started(l: Lab, extra: string[] = [], env: Record<string, string> = {}) {
    const r = laneRun(l, ['start', l.worktree, 'prompt.md', ...extra], env);
    expect(r.status, r.stderr).toBe(0);
    expect(waitFor(join(l.lane, 'exit.txt'))).toBe(true);
    return r;
}

describe('lane-run engine: the .nvmrc major mapped to an installed node', () => {
    test('kills "no re-exec", "nvm versions sorted as strings", "Homebrew before nvm", "another major accepted", "the engine not first on the session PATH": nvm v7.10.1 is the engine', () => {
        const l = lab();
        install(join(l.nvm, 'versions', 'node', 'v7.2.0', 'bin'), 'v7.2.0');
        const best = install(join(l.nvm, 'versions', 'node', 'v7.10.1', 'bin'), 'v7.10.1');
        install(join(l.nvm, 'versions', 'node', 'v8.0.0', 'bin'), 'v8.0.0');
        install(join(l.brew, 'opt', 'node@7', 'bin'), 'v7.99.0');
        const r = started(l);
        const line = `engine: node v7.10.1 (${best})`;
        expect(r.stdout.split('\n')).toContain(line);
        expect(r.stdout.split('\n').filter((s) => s.startsWith('engine: '))).toHaveLength(1);
        expect(lines(join(l.state, 'engines.txt'))).toEqual([best]);
        expect(readFileSync(join(l.lane, 'engine.txt'), 'utf8')).toBe(line.slice('engine: '.length) + '\n');
        expect(claudePath(l)).toEqual([dirname(best)]);
    });

    test('kills "no Homebrew lookup", "no PATH lookup", "the PATH node taken without its --version": node@7 of the second prefix, else the PATH node of major 7', () => {
        const a = lab();
        const brew = install(join(a.brew, 'opt', 'node@7', 'bin'), 'v7.4.0');
        started(a, [], { LANE_RUN_HOMEBREW: join(a.root, 'missing') + ':' + a.brew });
        expect(readFileSync(join(a.lane, 'engine.txt'), 'utf8')).toBe(`node v7.4.0 (${brew})\n`);

        const b = lab();
        const wrong = install(join(b.root, 'pathA'), 'v9.0.0');
        const right = install(join(b.root, 'pathB'), 'v7.0.3');
        started(b, [], { PATH: `${b.bin}:${dirname(wrong)}:${dirname(right)}:/usr/bin:/bin` });
        expect(readFileSync(join(b.lane, 'engine.txt'), 'utf8')).toBe(`node v7.0.3 (${right})\n`);
        expect(claudePath(b)).toEqual([dirname(right)]);
    });

    test('kills "a missing engine runs on the own node", "the refusal comes after the launch": no node 7 installed, start refuses with exit 2 and launches nothing', () => {
        const l = lab();
        install(join(l.nvm, 'versions', 'node', 'v8.0.0', 'bin'), 'v8.0.0');
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('node 7 (.nvmrc 7.1.0) is not installed');
        expect(r.stderr).toContain('--engine <path>');
        expect(existsSync(l.lane)).toBe(false);
        expect(lines(join(l.state, 'claude.txt'))).toEqual([]);
    });

    test('kills "a lookup on a matching major", "a re-exec on a matching major": a .nvmrc of the own major runs on the own node, no hop', () => {
        const l = lab(OWN_MAJOR + '.0.0');
        install(join(l.nvm, 'versions', 'node', 'v' + OWN_MAJOR + '.99.0', 'bin'), 'v' + OWN_MAJOR + '.99.0');
        const r = started(l);
        expect(r.stdout.split('\n')).toContain(`engine: node ${process.version} (${process.execPath})`);
        expect(lines(join(l.state, 'engines.txt'))).toEqual([]);
        expect(claudePath(l)).toEqual([dirname(process.execPath)]);
    });
});

describe('lane-run engine: --engine and the inherited engine', () => {
    test('kills "--engine ignored", "the override not printed", "the override not recorded", "status without the engine": --engine wins over the .nvmrc and says so', () => {
        const l = lab();
        install(join(l.nvm, 'versions', 'node', 'v7.2.0', 'bin'), 'v7.2.0');
        const other = install(join(l.root, 'other'), 'v9.9.9');
        const r = started(l, ['--engine', other]);
        const recorded = `node v9.9.9 (${other}); --engine override, .nvmrc ${DECLARED}`;
        expect(r.stdout.split('\n')).toContain('engine: ' + recorded);
        expect(readFileSync(join(l.lane, 'engine.txt'), 'utf8')).toBe(recorded + '\n');
        expect(lines(join(l.state, 'engines.txt'))).toEqual([other]);
        expect(claudePath(l)).toEqual([dirname(other)]);
        const s = laneRun(l, ['status', ID]);
        expect(s.status, s.stderr).toBe(0);
        expect(s.stdout.split('\n')).toContain('engine: ' + recorded);
    });

    test('kills "--engine accepted on a read-only command", "--engine without a node accepted": both refused with exit 2', () => {
        const l = lab();
        expect(laneRun(l, ['status', '--all', '--engine', process.execPath]).status).toBe(2);
        const r = laneRun(l, ['start', l.worktree, 'prompt.md', '--engine', join(l.root, 'nothing')]);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('not an executable node');
        expect(existsSync(l.lane)).toBe(false);
    });

    test('kills "a descendant re-resolves the .nvmrc": a lane-run started with LANE_RUN_ENGINE (a worker, a session) keeps that engine', () => {
        const l = lab();
        install(join(l.nvm, 'versions', 'node', 'v7.2.0', 'bin'), 'v7.2.0');
        const inherited = install(join(l.root, 'inherited'), 'v9.1.0');
        started(l, [], { LANE_RUN_ENGINE: inherited, LANE_RUN_ENGINE_VERSION: 'v9.1.0', LANE_RUN_ENGINE_OVERRIDE: '1' });
        expect(readFileSync(join(l.lane, 'engine.txt'), 'utf8')).toBe(`node v9.1.0 (${inherited}); --engine override, .nvmrc ${DECLARED}\n`);
        expect(lines(join(l.state, 'engines.txt'))).toEqual([inherited]);
    });
});
