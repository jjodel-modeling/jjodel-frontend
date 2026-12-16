import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync, rmSync, readdirSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// lane-run.mjs merge and the tree lock of its receiving tree (P-2026-12-13-1020):
// one merge at a time, refused with exit 3 before anything is written while the
// lock is held or a lane runs in the tree. Run as child processes against a fake
// `claude` and a fake `npm` in temporary repositories and a temporary lanes root,
// the way laneRunDirect.test.ts runs them. A test name states the mutation of the
// script that turns it red (CLAUDE.md 5).
//
// LANE_RUN points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');
// The pre-commit hook is always this tree's (install-hooks writes it into the common git dir), whichever copy LANE_RUN runs.
const INSTALLER = resolve(HERE, '..', '..', 'lane-run.mjs');

const SESSION = '5d1b0c8e-7a43-4a55-9e0b-1c2d3e4f5a6b';
const NOW = '2026-09-27T10:40';
const NEW_ID = 'P-2026-09-27-1040';
const OTHER_ID = 'P-2026-09-27-0900';
const OTHER_CHAT = 'C-2026-09-27-0800';
const GIT_ENV = {
    GIT_AUTHOR_NAME: 'Lane Test',
    GIT_AUTHOR_EMAIL: 'lane@test.invalid',
    GIT_COMMITTER_NAME: 'Lane Test',
    GIT_COMMITTER_EMAIL: 'lane@test.invalid',
    GIT_CONFIG_NOSYSTEM: '1',
};

// The fake claude: prints a session, then holds while FAKE_DIR/<Prompt-ID>.hold exists and .release does not.
const FAKE_CLAUDE = `#!/bin/sh
input=$(cat)
echo "call" >> "$FAKE_STATE/calls.txt"
id=$(printf '%s\\n' "$input" | sed -n 's/^Prompt-ID: \\(P-[0-9-]*\\).*$/\\1/p' | head -n 1)
echo '{"type":"system","subtype":"init","session_id":"'"$FAKE_SESSION"'"}'
if [ -n "$FAKE_DIR" ] && [ -f "$FAKE_DIR/$id.hold" ]; then
  n=0
  while [ ! -f "$FAKE_DIR/$id.release" ] && [ $n -lt 300 ]; do sleep 0.1; n=$((n+1)); done
fi
exit 0
`;

// The fake npm: typecheck clean, `run test` an empty vitest report, `run build`
// held while FAKE_DIR/build.hold exists and build.release does not, a script
// named in FAKE_RED exits 1, any other exits 0.
const fakeNpm = () => `#!${process.execPath}
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
if (args[0] !== 'run') process.exit(99);
const script = args[1];
const red = (process.env.FAKE_RED || '').split(',').filter(Boolean);
if (script === 'test') {
  const rest = args.slice(2);
  const o = rest.find((a) => a.startsWith('--outputFile='));
  fs.writeFileSync(o.slice('--outputFile='.length), JSON.stringify({ numTotalTests: 0, numFailedTests: 0, numPassedTests: 0, testResults: [] }));
  process.exit(0);
}
if (script === 'build' && process.env.FAKE_DIR && fs.existsSync(path.join(process.env.FAKE_DIR, 'build.hold'))) {
  const end = Date.now() + 30000;
  while (!fs.existsSync(path.join(process.env.FAKE_DIR, 'build.release')) && Date.now() < end) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
}
process.exit(red.includes(script) ? 1 : 0);
`;

const FAKE_LAUNCHCTL = '#!/bin/sh\nexit 0\n';

const dirs: string[] = [];
afterAll(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

interface Lab {
    root: string;
    state: string;
    fake: string;
    lanes: string;
    repo: string;
    trunkTip: string;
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

const lanePrompt = (id: string, status: string, chat = 'C-2026-09-26-1702') =>
    `# Prompt: a lane\n\nPrompt-ID: ${id}\nChat: ${chat}\nLane: fast\nStatus: ${status}\n\n## COSA\n\nThe feature.\n`;

/** The trunk `trunk` in repo/, the branch `feat` adding a flipped prompt and code; the trunk adds other code. A direct merge holds. */
function lab(): Lab {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-lock-')));
    dirs.push(root);
    const home = join(root, 'home');
    const bin = join(root, 'bin');
    const state = join(root, 'state');
    const fake = join(root, 'fake');
    for (const d of [home, bin, state, fake]) mkdirSync(d, { recursive: true });
    writeFileSync(join(bin, 'claude'), FAKE_CLAUDE);
    writeFileSync(join(bin, 'npm'), fakeNpm());
    writeFileSync(join(bin, 'launchctl'), FAKE_LAUNCHCTL);
    for (const x of ['claude', 'npm', 'launchctl']) chmodSync(join(bin, x), 0o755);
    const env: Record<string, string> = {
        HOME: home,
        PATH: `${bin}:/usr/bin:/bin:/usr/sbin`,
        FAKE_STATE: state,
        FAKE_SESSION: SESSION,
        FAKE_DIR: fake,
        LANE_RUN_NPM: join(bin, 'npm'),
        LANE_RUN_LAUNCHCTL: join(bin, 'launchctl'),
        LANE_RUN_NOW: NOW,
        // RC-61: a red vitest gate under real load would make the worker wait for the load to fall.
        LANE_RUN_LOADAVG: '0',
        LANE_RUN_LOCK_POLL_MS: '300',
        ...GIT_ENV,
    };
    const repo = join(root, 'repo');
    mkdirSync(repo);
    gitIn(env, repo, ['init', '-q', '-b', 'trunk']);
    commitFiles(env, repo, 'base', {
        'CLAUDE.md': '# rules\n',
        'docs/decisions.md': '# Decisions\n',
        'frontend/src/a.ts': 'a\n',
        'frontend/src/c.ts': 'c\n',
    });
    gitIn(env, repo, ['checkout', '-q', '-b', 'feat']);
    commitFiles(env, repo, 'docs: add prompt P-2026-09-27-0100', {
        'docs/prompts/claude_2026-09-27_0100_prompt_feat.md': lanePrompt('P-2026-09-27-0100', 'eseguito 2026-09-27 · lane feat · 1234567'),
    });
    commitFiles(env, repo, 'feat: the code', { 'frontend/src/b.ts': 'b\n' });
    gitIn(env, repo, ['checkout', '-q', 'trunk']);
    const trunkTip = commitFiles(env, repo, 'fix: the trunk code', { 'frontend/src/c.ts': 'c2\n' });
    return { root, state, fake, lanes: join(home, '.jjodel-lanes'), repo, trunkTip, env };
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

const lockDir = (l: Lab) => join(l.lanes, 'locks', createHash('sha256').update(l.repo).digest('hex').slice(0, 16) + '.lock');
const owner = (l: Lab) => JSON.parse(readFileSync(join(lockDir(l), 'owner.json'), 'utf8'));
const claudeCalls = (l: Lab) => (existsSync(join(l.state, 'calls.txt')) ? readFileSync(join(l.state, 'calls.txt'), 'utf8').trim().split('\n').length : 0);

/** A lane folder whose run is live in the tree, its prompt naming OTHER_CHAT. */
function runningLane(l: Lab, id = OTHER_ID) {
    const d = join(l.lanes, id);
    mkdirSync(d, { recursive: true });
    const prompt = join(l.root, 'other-prompt.md');
    writeFileSync(prompt, lanePrompt(id, 'da eseguire', OTHER_CHAT));
    writeFileSync(join(d, 'worktree.txt'), l.repo + '\n');
    writeFileSync(join(d, 'pid.txt'), String(process.pid) + '\n');
    writeFileSync(join(d, 'prompt.txt'), prompt + '\n');
    return d;
}

/** A lock on repo/ written by hand: owner pid, Prompt-ID and chat as given. */
function heldLock(l: Lab, pid: number, promptId = 'P-2026-09-27-0800', chat = OTHER_CHAT) {
    mkdirSync(lockDir(l), { recursive: true });
    writeFileSync(join(lockDir(l), 'owner.json'), JSON.stringify({ tree: l.repo, pid, promptId, chat, command: 'lane-run merge other --into trunk', started: Date.now() - 120000, token: 'other' }));
}

/** Nothing the merge writes exists: no commit, no tag, no parked prompt, no lane folder, no session. */
function nothingWritten(l: Lab) {
    expect(gitIn(l.env, l.repo, ['rev-parse', 'HEAD'])).toBe(l.trunkTip);
    expect(gitIn(l.env, l.repo, ['tag', '--list'])).toBe('');
    const pending = join(l.lanes, 'pending');
    expect(existsSync(pending) ? readdirSync(pending) : []).toEqual([]);
    expect(existsSync(join(l.lanes, NEW_ID))).toBe(false);
    expect(claudeCalls(l)).toBe(0);
}

function deadPid(): number {
    const r = spawnSync('/bin/sh', ['-c', 'exit 0']);
    return r.pid;
}

describe('lane-run merge, the tree lock', { timeout: 60000 }, () => {
    test('kills "runningIn only a reason not to merge directly", "the busy check after the first write", "busy exits 2": a lane running in the tree refuses the merge with exit 3, naming it and its chat, and writes nothing', () => {
        const l = lab();
        runningLane(l);
        for (const extra of [['--direct'], ['--direct', '--launch'], [], ['--launch']]) {
            const out = laneRun(l, ['merge', 'feat', '--into', 'trunk', ...extra]);
            expect(out.status, extra.join(' ') + ': ' + out.stderr).toBe(3);
            expect(out.stderr).toContain(`${OTHER_ID} is running in ${l.repo} (chat ${OTHER_CHAT})`);
            expect(out.stderr).toContain('Nothing was written');
            nothingWritten(l);
            expect(existsSync(lockDir(l)), 'the lock taken for the check is given back').toBe(false);
        }
    });

    test('kills "the lock not read", "the holder not named", "a held lock broken": a lock held by a live pid refuses the merge with exit 3 and stays its owner\'s; status --all lists it', () => {
        const l = lab();
        heldLock(l, process.pid);
        const out = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--direct']);
        expect(out.status, out.stderr).toBe(3);
        expect(out.stderr).toContain('the tree lock is held by P-2026-09-27-0800 (chat ' + OTHER_CHAT);
        nothingWritten(l);
        expect(owner(l).token).toBe('other');
        const s = laneRun(l, ['status', '--all']);
        expect(s.status).toBe(0);
        expect(s.stdout).toMatch(new RegExp(`^lock: ${l.repo}  P-2026-09-27-0800  chat ${OTHER_CHAT}  2 min$`, 'm'));
    });

    test('kills "a stale lock blocks forever", "a stale lock broken silently": a lock whose owner pid is dead is broken with a line naming whose it was, and the merge proceeds', () => {
        const l = lab();
        heldLock(l, deadPid(), 'P-2026-09-27-0700');
        const s = laneRun(l, ['status', '--all']);
        expect(s.stdout).not.toContain('lock: ');
        const out = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--direct']);
        expect(out.status, out.stderr).toBe(0);
        expect(out.stdout).toContain(`lock: broke the stale lock of ${l.repo}, held by P-2026-09-27-0700 (chat ${OTHER_CHAT}`);
        expect(out.stdout).toContain('direct: worker started');
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
    });

    test('kills "--wait ignored", "--wait never gives up": with --wait the merge polls until the running lane exits, then proceeds; a lane that outlives the limit still refuses with exit 3', async () => {
        const l = lab();
        const d = runningLane(l);
        const short = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--wait', '1']);
        expect(short.status, short.stderr).toBe(3);
        expect(short.stdout).toContain(`busy: ${OTHER_ID} is running in`);
        expect(short.stderr).toContain('(waited 1 s)');
        nothingWritten(l);
        // The lane exits only once the merge has seen it running and printed its first wait line: its exit code
        // written then, as the wrapper writes it. No wall clock (P-2026-12-13-1651): under load a fixed delay let
        // the lane exit before the merge's first check, and the merge never waited.
        const busyLine = `busy: ${OTHER_ID} is running in`;
        const child = spawn(process.execPath, [SCRIPT, 'merge', 'feat', '--into', 'trunk', '--direct', '--wait', '60'], {
            cwd: l.repo, env: l.env, stdio: ['ignore', 'pipe', 'pipe'], timeout: 50000,
        });
        let stdout = '';
        let stderr = '';
        let freed = false;
        child.stdout.on('data', (b: Buffer) => {
            stdout += b.toString();
            if (!freed && stdout.includes(busyLine)) {
                freed = true;
                writeFileSync(join(d, 'exit.txt'), '0\n');
            }
        });
        child.stderr.on('data', (b: Buffer) => {
            stderr += b.toString();
        });
        const status = await new Promise<number | null>((res) => child.on('close', (c) => res(c)));
        expect(status, stderr).toBe(0);
        expect(freed).toBe(true);
        expect(stdout.indexOf(busyLine)).toBeLessThan(stdout.indexOf('direct: worker started'));
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
    });

    test('kills "the lock released when the foreground returns", "the lock kept after a red gate": a direct worker holds the lock until it exits and releases it on a red gate', () => {
        const l = lab();
        writeFileSync(join(l.fake, 'build.hold'), '');
        const out = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--direct'], { FAKE_RED: 'build' });
        expect(out.status, out.stderr).toBe(0);
        expect(out.stdout).toContain(`lock: ${l.repo} held by ${NEW_ID} until it exits`);
        expect(owner(l).lane).toBe(NEW_ID);
        expect(owner(l).promptId).toBe(NEW_ID);
        expect(laneRun(l, ['status', '--all']).stdout).toMatch(new RegExp(`^lock: ${l.repo}  ${NEW_ID}  chat unknown  0 min$`, 'm'));
        const second = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--direct'], { LANE_RUN_NOW: '2026-09-27T10:41' });
        expect(second.status, second.stderr).toBe(3);
        expect(second.stderr).toContain(`the tree lock is held by ${NEW_ID}`);
        writeFileSync(join(l.fake, 'build.release'), '');
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(l.lanes, NEW_ID, 'exit.txt'), 'utf8').trim()).toBe('1');
        expect(JSON.parse(readFileSync(join(l.lanes, NEW_ID, 'result.json'), 'utf8')).outcome).toBe('blocked');
        expect(existsSync(lockDir(l))).toBe(false);
    });

    test('kills "the session fallback commits on a busy tree", "a merge session leaves the lock unowned": --launch is refused on a busy tree before its prompt commit; launched, the session holds the lock until its exit.txt', () => {
        const l = lab();
        heldLock(l, process.pid);
        const refused = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch']);
        expect(refused.status, refused.stderr).toBe(3);
        nothingWritten(l);
        rmSync(lockDir(l), { recursive: true, force: true });

        writeFileSync(join(l.fake, NEW_ID + '.hold'), '');
        const out = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch']);
        expect(out.status, out.stderr).toBe(0);
        expect(out.stdout).toContain(`session: ${SESSION}`);
        expect(gitIn(l.env, l.repo, ['log', '-1', '--format=%s'])).toBe(`docs: add prompt ${NEW_ID}, merge feat into trunk`);
        expect(owner(l).lane).toBe(NEW_ID);
        const second = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--direct'], { LANE_RUN_NOW: '2026-09-27T10:41' });
        expect(second.status, second.stderr).toBe(3);
        expect(second.stderr).toContain(`the tree lock is held by ${NEW_ID}`);
        writeFileSync(join(l.fake, NEW_ID + '.release'), '');
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
        expect(laneRun(l, ['status', '--all']).stdout).not.toContain('lock: ');
        const after = laneRun(l, ['merge', 'feat', '--into', 'trunk'], { LANE_RUN_NOW: '2026-09-27T10:42' });
        expect(after.status, after.stderr).toBe(0);
        expect(after.stdout).not.toContain('broke the stale lock');
        expect(existsSync(lockDir(l))).toBe(false);
    });

    test('kills "the merge\'s own commits not the holder\'s" (P-2026-12-16-1911): with the RC-62 hook installed, merge --trunk-into --launch commits its prompt under its own lock; other committers are still refused and --no-verify still passes', () => {
        const l = lab();
        // node on PATH, or the shim fails open and nothing here would be measured.
        const env = { PATH: `${l.env.PATH.split(':')[0]}:${dirname(process.execPath)}:/usr/bin:/bin:/usr/sbin` };
        const install = spawnSync(process.execPath, [INSTALLER, 'install-hooks'], { cwd: l.repo, env: { ...l.env, ...env }, encoding: 'utf8' });
        expect(install.status, install.stderr).toBe(0);
        const commit = (extra: Record<string, string>, flags: string[] = []) =>
            spawnSync('git', ['commit', '-q', '--allow-empty', '-m', 'probe', ...flags], { cwd: l.repo, env: { ...l.env, ...env, ...extra }, encoding: 'utf8' });
        // Positive control: the hook is live in this lab.
        heldLock(l, process.pid);
        expect(commit({}).status).toBe(1);
        rmSync(lockDir(l), { recursive: true, force: true });

        gitIn(l.env, l.repo, ['checkout', '-q', 'feat']);
        writeFileSync(join(l.fake, NEW_ID + '.hold'), '');
        const out = laneRun(l, ['merge', '--trunk-into', 'feat', '--from', 'trunk', '--launch'], env);
        expect(out.stderr).not.toContain('commit refused');
        expect(out.status, out.stdout + out.stderr).toBe(0);
        expect(gitIn(l.env, l.repo, ['log', '-1', '--format=%s'])).toBe(`docs: add prompt ${NEW_ID}, merge trunk into feat`);
        expect(owner(l).lane).toBe(NEW_ID);
        // Anyone else is refused while the session holds the lock; the human override is unchanged.
        const other = commit({ LANE_RUN_LOCK_HOLDER: OTHER_ID });
        expect(other.status).toBe(1);
        expect(other.stderr).toContain(`is locked by ${NEW_ID}`);
        expect(commit({}).stderr).toContain('committer unknown');
        expect(commit({}, ['--no-verify']).status).toBe(0);
        writeFileSync(join(l.fake, NEW_ID + '.release'), '');
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
    });

    test('kills "the direct worker\'s merge commit not the holder\'s" (P-2026-12-16-1911): with the RC-62 hook installed, merge --direct commits its prompt and its merge under its own lock', () => {
        const l = lab();
        const env = { PATH: `${l.env.PATH.split(':')[0]}:${dirname(process.execPath)}:/usr/bin:/bin:/usr/sbin` };
        expect(spawnSync(process.execPath, [INSTALLER, 'install-hooks'], { cwd: l.repo, env: { ...l.env, ...env }, encoding: 'utf8' }).status).toBe(0);
        const out = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--direct'], env);
        expect(out.stderr).not.toContain('commit refused');
        expect(out.status, out.stdout + out.stderr).toBe(0);
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
        const res = JSON.parse(readFileSync(join(l.lanes, NEW_ID, 'result.json'), 'utf8'));
        // The worker's merge commit landed (the outcome waits for the visual GO, a hard stop by design).
        expect(res.merge, JSON.stringify(res)).toBe(gitIn(l.env, l.repo, ['rev-parse', 'HEAD']));
        expect(gitIn(l.env, l.repo, ['log', '-1', '--format=%P']).split(' ')).toHaveLength(2);
    });

    test('kills "resolve and status blocked by the lock": the read-only commands and resolve run while the lock is held', () => {
        const l = lab();
        heldLock(l, process.pid);
        expect(laneRun(l, ['status', '--all']).status).toBe(0);
        const r = laneRun(l, ['resolve', OTHER_ID, '--why', 'x']);
        expect(r.status).toBe(2);
        expect(r.stderr).not.toContain('busy');
    });
});
