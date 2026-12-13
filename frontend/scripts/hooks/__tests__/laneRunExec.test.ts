import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync, rmSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// lane-run exec (P-2026-12-13-1651): any command on the tree's engine, for what
// lane-run does not launch itself (the lane board's launchd agent, the dev server
// on 3001, a gate a chat runs by hand). The engine is the one of the .nvmrc lookup
// (laneRunEngine.test.ts covers the lookup itself), printed on stderr, its
// directory first on the PATH; `node` is the engine binary; the command's
// arguments, stdout and exit code pass through; on a node with process.execve the
// command keeps lane-run's pid, else it is spawned and TERM is forwarded to it.
// Fake node binaries in a temporary layout answer --version with their own
// version, log that they ran, and exec the node of the suite. A test name states
// the mutation of the script that turns it red (CLAUDE.md 5).
//
// LANE_RUN points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');

// A major no real node of the suite has.
const DECLARED = '7.1.0';
const HAS_EXECVE = typeof (process as unknown as { execve?: unknown }).execve === 'function';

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
    state: string;
    bin: string;
    nvm: string;
    engine: string;
    env: Record<string, string>;
}

/** A HOME, a bin dir on the PATH, a .nvmrc declaring DECLARED, and node v7.10.1 in the nvm versions: the engine. */
function lab(): Lab {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-exec-')));
    dirs.push(root);
    const [home, state, bin, nvm, brew] = ['home', 'state', 'bin', 'nvm', 'brew'].map((d) => join(root, d));
    for (const d of [home, state, bin, nvm, brew]) mkdirSync(d, { recursive: true });
    writeFileSync(join(root, '.nvmrc'), DECLARED + '\n');
    const engine = install(join(nvm, 'versions', 'node', 'v7.10.1', 'bin'), 'v7.10.1');
    const env: Record<string, string> = {
        HOME: home,
        PATH: `${bin}:/usr/bin:/bin`,
        NVM_DIR: nvm,
        LANE_RUN_HOMEBREW: brew,
        LANE_RUN_NVMRC: join(root, '.nvmrc'),
        FAKE_STATE: state,
    };
    return { root, state, bin, nvm, engine, env };
}

/** A fake node of `version` at `dir`/`name`; its path. */
function install(dir: string, version: string, name = 'node'): string {
    mkdirSync(dir, { recursive: true });
    const path = join(dir, name);
    writeFileSync(path, fakeNode(version));
    chmodSync(path, 0o755);
    return path;
}

/** An executable shell script `name` in `dir`. */
function script(dir: string, name: string, body: string): string {
    const path = join(dir, name);
    writeFileSync(path, '#!/bin/sh\n' + body);
    chmodSync(path, 0o755);
    return path;
}

function laneRun(l: Lab, args: string[], env: Record<string, string> = {}) {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: l.root, env: { ...l.env, ...env }, encoding: 'utf8', timeout: 20000 });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

const lines = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8').trim().split('\n').filter(Boolean) : []);

async function waitFor(path: string, ms = 10000): Promise<boolean> {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        if (existsSync(path)) return true;
        await new Promise((r) => setTimeout(r, 25));
    }
    return existsSync(path);
}

describe('lane-run exec: the command on the engine', () => {
    test('kills "node not mapped to the engine", "arguments dropped", "exit code dropped", "engine line on stdout", "no engine line": node runs as the engine, args and code pass through', () => {
        const l = lab();
        const r = laneRun(l, ['exec', '--', 'node', '-e', 'console.log(process.argv.slice(1).join(",")); process.exit(5)', 'a', '--engine', 'b']);
        expect(r.status, r.stderr).toBe(5);
        expect(r.stdout).toBe('a,--engine,b\n');
        expect(r.stderr.split('\n')).toContain(`engine: node v7.10.1 (${l.engine})`);
        expect(lines(join(l.state, 'engines.txt'))).toEqual([l.engine]);
    });

    test('kills "the engine not first on the PATH", "LANE_RUN_ENGINE not handed down": a bare name resolves on the PATH with the engine first', () => {
        const l = lab();
        script(l.bin, 'which-one', 'echo bin\n');
        script(dirname(l.engine), 'which-one', 'echo "engine $LANE_RUN_ENGINE $LANE_RUN_ENGINE_VERSION ${PATH%%:*}"\n');
        const r = laneRun(l, ['exec', '--', 'which-one']);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toBe(`engine ${l.engine} v7.10.1 ${dirname(l.engine)}\n`);
    });

    test('kills "--engine ignored", "the override not printed", "node looked up by name": exec --engine <path> runs that node, named otherwise, and says so', () => {
        const l = lab();
        const other = install(join(l.root, 'other'), 'v9.9.9', 'node-nine');
        const r = laneRun(l, ['exec', '--engine', other, '--', 'node', '-e', 'process.exit(0)']);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stderr.split('\n')).toContain(`engine: node v9.9.9 (${other}); --engine override, .nvmrc ${DECLARED}`);
        expect(lines(join(l.state, 'engines.txt'))).toEqual([other]);
    });

    test('kills "no refusal without --", "a missing command reaches spawn", "a bad --engine accepted", "a missing engine runs on the own node": each refused with exit 2, nothing run', () => {
        const l = lab();
        expect(laneRun(l, ['exec', 'node', '-e', '0']).status).toBe(2);
        expect(laneRun(l, ['exec', '--']).status).toBe(2);
        const missing = laneRun(l, ['exec', '--', 'no-such-command']);
        expect(missing.status).toBe(2);
        expect(missing.stderr).toContain('no-such-command: not an executable');
        const bad = laneRun(l, ['exec', '--engine', join(l.root, 'nothing'), '--', 'node', '-e', '0']);
        expect(bad.status).toBe(2);
        expect(bad.stderr).toContain('not an executable node');
        rmSync(join(l.nvm, 'versions'), { recursive: true, force: true });
        const none = laneRun(l, ['exec', '--', 'node', '-e', '0']);
        expect(none.status).toBe(2);
        expect(none.stderr).toContain('node 7 (.nvmrc 7.1.0) is not installed');
        expect(lines(join(l.state, 'engines.txt'))).toEqual([]);
    });
});

describe('lane-run exec: the process', () => {
    test.skipIf(!HAS_EXECVE)('kills "spawn on a node with execve": the command keeps the pid of lane-run (launchd, a kill by pid)', () => {
        const l = lab();
        // Under execve the command is the process this suite spawned, so its parent is the suite; spawned, it would be lane-run.
        const r = laneRun(l, ['exec', '--', 'sh', '-c', 'echo $PPID']);
        expect(r.status, r.stderr).toBe(0);
        expect(Number(r.stdout.trim())).toBe(process.pid);
    });

    test('kills "TERM not forwarded", "a signal death read as 0": the spawn path forwards TERM and returns the command\'s code, 128 + signal when killed', async () => {
        const l = lab();
        const ready = join(l.state, 'ready');
        const child = spawn(process.execPath, [SCRIPT, 'exec', '--', 'sh', '-c', `trap 'echo term >> "$FAKE_STATE/term.txt"; exit 9' TERM; touch "${ready}"; while :; do sleep 0.05; done`], {
            cwd: l.root, env: { ...l.env, LANE_RUN_EXEC_SPAWN: '1' }, stdio: 'ignore',
        });
        const code = new Promise<number | null>((res) => child.on('exit', (c) => res(c)));
        expect(await waitFor(ready)).toBe(true);
        child.kill('SIGTERM');
        expect(await code).toBe(9);
        expect(lines(join(l.state, 'term.txt'))).toEqual(['term']);

        const killed = laneRun(l, ['exec', '--', 'sh', '-c', 'kill -TERM $$'], { LANE_RUN_EXEC_SPAWN: '1' });
        expect(killed.status).toBe(143);
    });
});
