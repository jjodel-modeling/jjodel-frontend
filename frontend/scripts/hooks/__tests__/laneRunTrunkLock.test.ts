import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// RC-62 (P-2026-12-15-1430): the RC-56 tree lock holds for every trunk writer.
// The pre-commit hook `lane-run install-hooks` writes into the common git dir
// refuses a commit in a locked tree to anyone but the holder; a session started
// or resumed in the trunk tree takes the lock for its run; waits and refusals go
// to board/lock-events.jsonl; resolve of a vitest-only red direct merge and the
// GO of a session merge push, through the trial of ten. Temporary repositories
// with their own .git, a linked worktree, a bare temporary remote and a fake
// claude; never the real repository. A test name states the mutation of the
// script that turns it red (CLAUDE.md 5).
//
// LANE_RUN points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');
const TRUNK = 'alfonso-frontend-jjtl';
const A = 'P-2026-09-26-0900';
const B = 'P-2026-09-26-0910';
const CHAT = 'C-2026-12-15-0800';
const GIT_ENV = {
    GIT_AUTHOR_NAME: 'Lane Test',
    GIT_AUTHOR_EMAIL: 'lane@test.invalid',
    GIT_COMMITTER_NAME: 'Lane Test',
    GIT_COMMITTER_EMAIL: 'lane@test.invalid',
    GIT_CONFIG_NOSYSTEM: '1',
};

// The fake claude: a session per call; holds while FAKE_DIR/<holder>.hold exists and .release does not;
// with FAKE_COMMIT an empty commit in its cwd, its exit code in FAKE_STATE/commit-<holder>.txt; then its Outcome.
const FAKE = `
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
readFileSync(0, 'utf8');
const me = process.env.LANE_RUN_LOCK_HOLDER || 'none';
const out = (e) => process.stdout.write(JSON.stringify({ session_id: 'sess-' + me, ...e }) + '\\n');
out({ type: 'system', subtype: 'init', model: 'fixture-model' });
const d = process.env.FAKE_DIR;
if (d && existsSync(join(d, me + '.hold'))) {
    const end = Date.now() + 30000;
    while (!existsSync(join(d, me + '.release')) && Date.now() < end) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
}
if (process.env.FAKE_COMMIT) {
    const r = spawnSync('git', ['commit', '-q', '--allow-empty', '-m', 'session commit ' + me], { encoding: 'utf8' });
    writeFileSync(join(process.env.FAKE_STATE, 'commit-' + me + '.txt'), String(r.status) + '\\n' + r.stderr);
}
out({ type: 'assistant', message: { content: [{ type: 'text', text: 'Outcome: ' + (process.env.FAKE_OUTCOME || 'done') }] } });
out({ type: 'result', result: 'end' });
`;

const FAKE_NPM = `#!/bin/sh
exit 0
`;

const dirs: string[] = [];
afterAll(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

interface Lab {
    root: string;
    repo: string;
    wt: string;
    remote: string;
    state: string;
    fake: string;
    lanes: string;
    env: Record<string, string>;
}

function gitIn(env: Record<string, string>, cwd: string, args: string[]) {
    return spawnSync('git', args, { cwd, env: { ...env, ...GIT_ENV }, encoding: 'utf8' });
}
function gitOk(env: Record<string, string>, cwd: string, args: string[]): string {
    const r = gitIn(env, cwd, args);
    if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
    return r.stdout.trim();
}

const prompt = (id: string) => `# Prompt: a lane\n\nPrompt-ID: ${id}\nChat: ${CHAT}\nLane: fast\nStatus: da eseguire\n\n## COSA\n\nThe feature.\n`;

/** repo/ on the trunk, a linked worktree wt/ on `feat`, a bare remote as origin. */
function lab(extra: Record<string, string> = {}): Lab {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-trunklock-')));
    dirs.push(root);
    const home = join(root, 'home');
    const bin = join(root, 'bin');
    const state = join(root, 'state');
    const fake = join(root, 'fake');
    for (const d of [home, bin, state, fake]) mkdirSync(d, { recursive: true });
    writeFileSync(join(state, 'fake.mjs'), FAKE);
    writeFileSync(join(bin, 'claude'), '#!/bin/sh\nexec "' + process.execPath + '" "' + join(state, 'fake.mjs') + '" "$@"\n');
    writeFileSync(join(bin, 'npm'), FAKE_NPM);
    for (const x of ['claude', 'npm']) chmodSync(join(bin, x), 0o755);
    const env: Record<string, string> = {
        HOME: home,
        PATH: `${bin}:${dirname(process.execPath)}:/usr/bin:/bin:/usr/sbin`,
        FAKE_STATE: state,
        FAKE_DIR: fake,
        LANE_RUN_LOADAVG: '0',
        LANE_RUN_LOCK_POLL_MS: '300',
        LANE_RUN_NOW: '2026-12-15T10:00',
        ...GIT_ENV,
        ...extra,
    };
    const repo = join(root, 'repo');
    mkdirSync(repo);
    gitOk(env, repo, ['init', '-q', '-b', TRUNK]);
    for (const [p, t] of Object.entries({ 'a.txt': 'a\n', 'prompts/a.md': prompt(A), 'prompts/b.md': prompt(B) })) {
        mkdirSync(dirname(join(repo, p)), { recursive: true });
        writeFileSync(join(repo, p), t);
    }
    gitOk(env, repo, ['add', '.']);
    gitOk(env, repo, ['commit', '-q', '-m', 'base']);
    gitOk(env, repo, ['branch', 'feat']);
    const wt = join(root, 'wt');
    gitOk(env, repo, ['worktree', 'add', '-q', wt, 'feat']);
    const remote = join(root, 'remote.git');
    gitOk(env, root, ['init', '-q', '--bare', remote]);
    gitOk(env, repo, ['remote', 'add', 'origin', remote]);
    return { root, repo, wt, remote, state, fake, lanes: join(home, '.jjodel-lanes'), env };
}

function laneRun(l: Lab, args: string[], env: Record<string, string> = {}, cwd = l.repo) {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd, env: { ...l.env, ...env }, encoding: 'utf8', timeout: 45000 });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function until(check: () => boolean, ms = 30000): boolean {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        if (check()) return true;
        spawnSync('/bin/sleep', ['0.05']);
    }
    return check();
}

const lockDir = (l: Lab, tree: string) => join(l.lanes, 'locks', createHash('sha256').update(tree).digest('hex').slice(0, 16) + '.lock');
const owner = (l: Lab, tree: string) => JSON.parse(readFileSync(join(lockDir(l, tree), 'owner.json'), 'utf8'));
const events = (l: Lab) => {
    const p = join(l.lanes, 'board', 'lock-events.jsonl');
    return existsSync(p) ? readFileSync(p, 'utf8').trim().split('\n').map((x) => JSON.parse(x)) : [];
};

function heldLock(l: Lab, tree: string, pid: number, promptId = A) {
    mkdirSync(lockDir(l, tree), { recursive: true });
    writeFileSync(join(lockDir(l, tree), 'owner.json'), JSON.stringify({ tree, pid, promptId, chat: CHAT, command: 'lane-run merge feat --into ' + TRUNK, started: Date.now() - 60000, token: 'other' }));
}

function deadPid(): number {
    return spawnSync('/bin/sh', ['-c', 'exit 0']).pid;
}

/** An empty commit in `cwd` with the given environment on top of the lab's. */
function commit(l: Lab, cwd: string, env: Record<string, string> = {}, flags: string[] = []) {
    const r = spawnSync('git', ['commit', '-q', '--allow-empty', '-m', 'probe', ...flags], { cwd, env: { ...l.env, ...env }, encoding: 'utf8' });
    return { status: r.status, stderr: r.stderr };
}

function install(l: Lab) {
    const r = laneRun(l, ['install-hooks']);
    expect(r.status, r.stderr).toBe(0);
}

describe('RC-62: the pre-commit hook and install-hooks', { timeout: 60000 }, () => {
    test('kills "install overwrites a foreign hook", "--check always 0", "install not idempotent", "outdated not seen": install, verify, refuse a foreign hook', () => {
        const l = lab();
        const hooks = join(l.repo, '.git', 'hooks');
        expect(laneRun(l, ['install-hooks', '--check']).status).toBe(1);
        install(l);
        expect(readFileSync(join(hooks, 'pre-commit'), 'utf8')).toContain('jjodel-lane-lock pre-commit');
        expect(existsSync(join(hooks, 'jjodel-pre-commit.mjs'))).toBe(true);
        const ok = laneRun(l, ['install-hooks', '--check']);
        expect(ok.status, ok.stdout).toBe(0);
        expect(laneRun(l, ['install-hooks']).stdout).toContain('hooks: up to date');
        // From the linked worktree the same common hooks are checked.
        expect(laneRun(l, ['install-hooks', '--check'], {}, l.wt).status).toBe(0);
        writeFileSync(join(hooks, 'jjodel-pre-commit.mjs'), '// old\n');
        const old = laneRun(l, ['install-hooks', '--check']);
        expect(old.status).toBe(1);
        expect(old.stdout).toContain('hooks: outdated');
        expect(laneRun(l, ['install-hooks']).stdout).toContain('hooks: updated');
        expect(laneRun(l, ['install-hooks', '--check']).status).toBe(0);
        // A pre-commit lane-run did not write is never touched.
        writeFileSync(join(hooks, 'pre-commit'), '#!/bin/sh\necho mine\nexit 0\n');
        const foreign = laneRun(l, ['install-hooks']);
        expect(foreign.status).toBe(2);
        expect(foreign.stderr).toContain('did not write');
        expect(readFileSync(join(hooks, 'pre-commit'), 'utf8')).toBe('#!/bin/sh\necho mine\nexit 0\n');
        expect(laneRun(l, ['install-hooks', '--check']).stdout).toContain('hooks: foreign');
        // The pre-push hook beside it is never disturbed.
    });

    test('kills "the holder refused", "anyone passes", "the holder not named", "no event recorded": a held lock refuses every committer but its holder', () => {
        const l = lab();
        install(l);
        writeFileSync(join(l.repo, '.git', 'hooks', 'pre-push'), '#!/bin/sh\nexit 0\n');
        heldLock(l, l.repo, process.pid, A);
        expect(commit(l, l.repo, { LANE_RUN_LOCK_HOLDER: A }).status).toBe(0);
        // The holder known by its lane log, as a session launched before RC-62 would be.
        expect(commit(l, l.repo, { JJODEL_LANE_LOG: join(l.lanes, A, 'log.jsonl') }).status).toBe(0);
        const other = commit(l, l.repo, { LANE_RUN_LOCK_HOLDER: B });
        expect(other.status).toBe(1);
        expect(other.stderr).toContain(`is locked by ${A} (chat ${CHAT}`);
        expect(other.stderr).toContain(`lane-run status ${A}`);
        expect(other.stderr).toContain('--no-verify');
        expect(other.stderr.trim().split('\n')).toHaveLength(1);
        const nobody = commit(l, l.repo);
        expect(nobody.status).toBe(1);
        expect(nobody.stderr).toContain('committer unknown');
        expect(commit(l, l.repo, {}, ['--no-verify']).status).toBe(0);
        // Another tree of the same repository is not the locked one.
        expect(commit(l, l.wt).status).toBe(0);
        const ev = events(l).filter((e) => e.kind === 'hook-refused');
        expect(ev).toHaveLength(2);
        expect(ev[0]).toMatchObject({ tree: l.repo, holder: A, asker: B, seconds: 0 });
        expect(ev[1]).toMatchObject({ asker: 'unknown' });
        expect(readFileSync(join(l.repo, '.git', 'hooks', 'pre-push'), 'utf8')).toBe('#!/bin/sh\nexit 0\n');
    });

    test('kills "the hook not shared with linked worktrees": a lock on the linked worktree refuses there and the main tree passes', () => {
        const l = lab();
        install(l);
        heldLock(l, l.wt, process.pid, A);
        const r = commit(l, l.wt, { LANE_RUN_LOCK_HOLDER: B });
        expect(r.status).toBe(1);
        expect(r.stderr).toContain(`${l.wt} is locked by ${A}`);
        expect(commit(l, l.repo, { LANE_RUN_LOCK_HOLDER: B }).status).toBe(0);
    });

    test('kills "a stale lock refuses", "a released lock refuses", "no lock prints": the hook passes silently without a live holder', () => {
        const l = lab();
        install(l);
        const silent = commit(l, l.repo);
        expect(silent.status).toBe(0);
        expect(silent.stderr).toBe('');
        heldLock(l, l.repo, deadPid(), A);
        const stale = commit(l, l.repo);
        expect(stale.status).toBe(0);
        expect(stale.stderr).toBe('');
        // A lock handed to a lane that has exited (exit.txt) is released.
        writeFileSync(join(lockDir(l, l.repo), 'owner.json'), JSON.stringify({ tree: l.repo, pid: process.pid, promptId: A, lane: A, token: 't' }));
        mkdirSync(join(l.lanes, A), { recursive: true });
        writeFileSync(join(l.lanes, A, 'pid.txt'), String(process.pid) + '\n');
        expect(commit(l, l.repo).status).toBe(1);
        writeFileSync(join(l.lanes, A, 'exit.txt'), '0\n');
        expect(commit(l, l.repo).status).toBe(0);
    });

    test('kills "the shim fails closed": a crash of the script or no node lets the commit through', () => {
        const l = lab();
        install(l);
        heldLock(l, l.repo, process.pid, A);
        writeFileSync(join(l.repo, '.git', 'hooks', 'jjodel-pre-commit.mjs'), 'throw new Error("boom");\n');
        expect(commit(l, l.repo).status).toBe(0);
        install(l);
        expect(commit(l, l.repo).status).toBe(1);
        expect(commit(l, l.repo, { PATH: '/usr/bin:/bin' }).status).toBe(0);
    });
});

describe('RC-62: a session in the trunk tree takes the lock', { timeout: 60000 }, () => {
    test('kills "start takes no lock", "the lock not handed to the run", "a second start not refused", "the refusal not recorded": a held session refuses a second start with exit 3 and the hook refuses other committers', () => {
        const l = lab({ FAKE_COMMIT: '1' });
        install(l);
        writeFileSync(join(l.fake, A + '.hold'), '');
        const a = laneRun(l, ['start', l.repo, 'prompts/a.md']);
        expect(a.status, a.stderr).toBe(0);
        expect(a.stdout).toContain(`lock: ${l.repo} taken by ${A}`);
        expect(owner(l, l.repo)).toMatchObject({ lane: A, promptId: A, chat: CHAT });
        const b = laneRun(l, ['start', l.repo, 'prompts/b.md']);
        expect(b.status, b.stderr).toBe(3);
        expect(b.stderr).toContain(`the tree lock is held by ${A}`);
        expect(existsSync(join(l.lanes, B))).toBe(false);
        expect(events(l).find((e) => e.kind === 'refused')).toMatchObject({ tree: l.repo, holder: A, asker: B });
        // A chat commit in the trunk tree is refused while the session runs.
        expect(commit(l, l.repo).status).toBe(1);
        writeFileSync(join(l.fake, A + '.release'), '');
        expect(until(() => existsSync(join(l.lanes, A, 'exit.txt')))).toBe(true);
        // The session's own commit passed the hook: it is the holder (LANE_RUN_LOCK_HOLDER of launch).
        expect(readFileSync(join(l.state, 'commit-' + A + '.txt'), 'utf8').split('\n')[0]).toBe('0');
        expect(laneRun(l, ['status', '--all']).stdout).not.toContain('lock: ');
        expect(commit(l, l.repo).status).toBe(0);
    });

    test('kills "--wait ignored by start", "a wait not recorded", "resume takes no lock": start waits for the running session, a resume takes the lock again', () => {
        const l = lab();
        writeFileSync(join(l.fake, A + '.hold'), '');
        expect(laneRun(l, ['start', l.repo, 'prompts/a.md']).status).toBe(0);
        spawnSync('/bin/sh', ['-c', `(sleep 1; : > '${join(l.fake, A + '.release')}') >/dev/null 2>&1 &`]);
        const b = laneRun(l, ['start', l.repo, 'prompts/b.md', '--wait', '20']);
        expect(b.status, b.stderr).toBe(0);
        expect(b.stdout).toContain(`busy: the tree lock is held by ${A}`);
        const w = events(l).find((e) => e.kind === 'wait');
        expect(w).toMatchObject({ tree: l.repo, holder: A, asker: B });
        expect(w.seconds).toBeGreaterThanOrEqual(0);
        expect(until(() => existsSync(join(l.lanes, B, 'exit.txt')))).toBe(true);
        expect(until(() => existsSync(join(l.lanes, A, 'exit.txt')))).toBe(true);
        writeFileSync(join(l.fake, A + '.release'), '');
        rmSync(join(l.fake, A + '.release'));
        const r = laneRun(l, ['resume', A, '--text', 'go on']);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain(`lock: ${l.repo} taken by ${A}`);
        expect(owner(l, l.repo).lane).toBe(A);
        const busy = laneRun(l, ['resume', B, '--text', 'go on']);
        expect(busy.status, busy.stderr).toBe(3);
        writeFileSync(join(l.fake, A + '.release'), '');
        expect(until(() => existsSync(join(l.lanes, A, 'exit.txt')))).toBe(true);
    });

    test('kills "every tree locked": a lane in its own worktree takes no lock', () => {
        const l = lab();
        mkdirSync(join(l.wt, 'prompts'), { recursive: true });
        writeFileSync(join(l.wt, 'prompts', 'a.md'), prompt(A));
        writeFileSync(join(l.fake, A + '.hold'), '');
        const a = laneRun(l, ['start', l.wt, 'prompts/a.md']);
        expect(a.status, a.stderr).toBe(0);
        expect(a.stdout).not.toContain('lock: ');
        expect(existsSync(lockDir(l, l.wt))).toBe(false);
        writeFileSync(join(l.fake, A + '.release'), '');
        expect(until(() => existsSync(join(l.lanes, A, 'exit.txt')))).toBe(true);
    });

    test('kills "start never warns", "start warns with the hook installed", "the warning refuses": one hooks line without the hook, none with it, the start runs either way', () => {
        const l = lab();
        const a = laneRun(l, ['start', l.wt, 'prompts/a.md']);
        expect(a.status, a.stderr).toBe(0);
        expect(a.stdout.split('\n').filter((x) => x.startsWith('hooks: check failed (missing)'))).toHaveLength(1);
        expect(until(() => existsSync(join(l.lanes, A, 'exit.txt')))).toBe(true);
        install(l);
        const b = laneRun(l, ['start', l.wt, 'prompts/b.md']);
        expect(b.status, b.stderr).toBe(0);
        expect(b.stdout).not.toContain('hooks: ');
        expect(until(() => existsSync(join(l.lanes, B, 'exit.txt')))).toBe(true);
    });
});

/** A direct merge lane folder, as the worker leaves it blocked: direct.json, result.json, Outcome: blocked. */
function blockedDirect(l: Lab, id: string, red: string[], push: object) {
    const d = join(l.lanes, id);
    mkdirSync(d, { recursive: true });
    const merge = gitOk(l.env, l.repo, ['rev-parse', 'HEAD']);
    writeFileSync(join(d, 'direct.json'), JSON.stringify({ kind: 'direct', mode: 'into', promptId: id, top: l.repo, branch: 'feat', trunk: TRUNK, push }));
    const gates = ['typecheck', 'vitest', 'build'].map((name) => ({ name, ok: !red.includes(name), detail: 'x' }));
    writeFileSync(join(d, 'result.json'), JSON.stringify({ kind: 'direct', promptId: id, merge, gates, ok: false, outcome: 'blocked', push: null }));
    writeFileSync(join(d, 'log.jsonl'), JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: 'red\nOutcome: blocked' }] } }) + '\n');
    writeFileSync(join(d, 'worktree.txt'), l.repo + '\n');
    writeFileSync(join(d, 'pid.txt'), String(deadPid()) + '\n');
    writeFileSync(join(d, 'started.txt'), String(Date.now()) + '\n');
    writeFileSync(join(d, 'exit.txt'), '1\n');
    return d;
}

const remoteHead = (l: Lab, b: string) => gitIn(l.env, l.remote, ['rev-parse', '--verify', '--quiet', 'refs/heads/' + b]).stdout.trim();
const trial = (l: Lab) => JSON.parse(readFileSync(join(l.lanes, 'board', 'push-trial.json'), 'utf8'));
const PLANNED = { state: 'planned', reason: null, branches: [TRUNK, 'feat'] };

/** The record as RC-62's trial left it: `n` entries. */
function seedTrial(l: Lab, n: number) {
    mkdirSync(join(l.lanes, 'board'), { recursive: true });
    writeFileSync(join(l.lanes, 'board', 'push-trial.json'), JSON.stringify({ schema: 1, max: 10, pushes: Array.from({ length: n }, (_, k) => ({ promptId: 'seed-' + k })) }));
}

describe('RC-62: push after a resolve and after a closed session merge', { timeout: 60000 }, () => {
    test('kills "resolve never pushes", "resolve pushes any red", "the trial not recorded": a vitest-only red pushes both branches, another red pushes nothing', () => {
        const l = lab();
        const d = blockedDirect(l, A, ['vitest'], PLANNED);
        const r = laneRun(l, ['resolve', A, '--why', 'vitest red under load']);
        expect(r.status, r.stderr).toBe(0);
        const head = gitOk(l.env, l.repo, ['rev-parse', 'HEAD']);
        expect(remoteHead(l, TRUNK)).toBe(head);
        expect(remoteHead(l, 'feat')).toBe(head);
        expect(readFileSync(join(d, 'push.txt'), 'utf8')).toBe(`pushed ${TRUNK} ${head}\npushed feat ${head}\n`);
        expect(JSON.parse(readFileSync(join(d, 'result.json'), 'utf8')).push.state).toBe('pushed');
        expect(trial(l).pushes).toHaveLength(1);
        expect(trial(l).pushes[0]).toMatchObject({ promptId: A, path: 'resolve', state: 'pushed' });

        const l2 = lab();
        const d2 = blockedDirect(l2, B, ['vitest', 'build'], PLANNED);
        const r2 = laneRun(l2, ['resolve', B, '--why', 'x']);
        expect(r2.status, r2.stderr).toBe(0);
        expect(r2.stdout).toContain('push: none: resolve pushes only a direct merge whose one red gate was vitest');
        expect(remoteHead(l2, TRUNK)).toBe('');
        expect(existsSync(join(d2, 'push.txt'))).toBe(false);
    });

    test('kills "--no-push forgotten", "a session pushes", "the cap kept": past ten recorded pushes, the merge plan and the session refusal still push nothing', () => {
        const l = lab();
        seedTrial(l, 10);
        blockedDirect(l, A, ['vitest'], { state: 'skipped', reason: '--no-push', branches: [] });
        expect(laneRun(l, ['resolve', A, '--why', 'x']).stdout).toContain('push: skipped: --no-push');
        blockedDirect(l, B, ['vitest'], PLANNED);
        const s = laneRun(l, ['resolve', B, '--why', 'x'], { CLAUDECODE: '1' });
        expect(s.stdout).toContain('push: refused (exit 2): lane-run runs inside a Claude Code session');
        expect(remoteHead(l, TRUNK)).toBe('');
        expect(trial(l).pushes).toHaveLength(10);
    });

    // RC-71: the push of RC-62 is permanent; the record is a log with no cap.
    test('kills "the cap kept", "the record capped", "the old entries dropped": an eleventh and a twelfth push go through and are appended', () => {
        const l = lab();
        seedTrial(l, 10);
        const head = gitOk(l.env, l.repo, ['rev-parse', 'HEAD']);
        for (const [i, id] of [[10, A], [11, B]] as const) {
            const d = blockedDirect(l, id, ['vitest'], PLANNED);
            const r = laneRun(l, ['resolve', id, '--why', 'vitest red under load']);
            expect(r.status, r.stderr).toBe(0);
            expect(r.stdout).not.toContain('push trial');
            expect(readFileSync(join(d, 'push.txt'), 'utf8')).toBe(`pushed ${TRUNK} ${head}\npushed feat ${head}\n`);
            expect(trial(l).pushes).toHaveLength(i + 1);
            expect(trial(l).pushes[i]).toMatchObject({ promptId: id, path: 'resolve', state: 'pushed' });
        }
        expect(remoteHead(l, TRUNK)).toBe(head);
        expect(trial(l).pushes.slice(0, 10)).toEqual(Array.from({ length: 10 }, (_, k) => ({ promptId: 'seed-' + k })));
    });

    test('kills "an unreadable record blocks", "an unreadable record overwritten", "the unwritten record unsaid": the push goes on and says the record was not written', () => {
        const l = lab();
        mkdirSync(join(l.lanes, 'board'), { recursive: true });
        const file = join(l.lanes, 'board', 'push-trial.json');
        writeFileSync(file, 'not json');
        const d = blockedDirect(l, A, ['vitest'], PLANNED);
        const r = laneRun(l, ['resolve', A, '--why', 'x']);
        expect(r.status, r.stderr).toBe(0);
        const head = gitOk(l.env, l.repo, ['rev-parse', 'HEAD']);
        expect(remoteHead(l, TRUNK)).toBe(head);
        const note = `record: not written, ${file} is unreadable; the push stands (RC-71)`;
        expect(r.stdout).toContain('push: ' + note);
        expect(readFileSync(join(d, 'push.txt'), 'utf8')).toBe(`pushed ${TRUNK} ${head}\npushed feat ${head}\n${note}\n`);
        const res = JSON.parse(readFileSync(join(d, 'result.json'), 'utf8'));
        expect(res.push.state).toBe('pushed');
        expect(res.push.lines).toContain(note);
        expect(readFileSync(file, 'utf8')).toBe('not json');
    });

    test('kills "go never pushes", "go pushes before the closure", "auto/ or main pushed", "the cap kept on go": the GO of a session merge pushes after Outcome: done, past ten recorded pushes too; a refused branch is not pushed', () => {
        const l = lab();
        seedTrial(l, 10);
        const id = 'P-2026-12-15-1000';
        mkdirSync(join(l.repo, 'docs', 'prompts'), { recursive: true });
        const text = `# Prompt: merge feat into ${TRUNK}\n\nPrompt-ID: ${id}\nChat: ${CHAT}\nLane: full (merge; fixture)\nStatus: da eseguire\n\n## COSA\n\nMerge.\n`;
        writeFileSync(join(l.repo, 'docs', 'prompts', 'merge.md'), text);
        gitOk(l.env, l.repo, ['add', 'docs/prompts/merge.md']);
        gitOk(l.env, l.repo, ['commit', '-q', '-m', 'docs: add prompt ' + id]);
        const s = laneRun(l, ['start', l.repo, 'docs/prompts/merge.md'], { FAKE_OUTCOME: 'hard-stop' });
        expect(s.status, s.stderr).toBe(0);
        const d = join(l.lanes, id);
        expect(until(() => existsSync(join(d, 'exit.txt')))).toBe(true);
        expect(remoteHead(l, TRUNK)).toBe('');
        const g = laneRun(l, ['go', id, '--smoke', 'checked']);
        expect(g.status, g.stderr).toBe(0);
        expect(g.stdout).toContain(`push: after the closure commit (Outcome: done), origin ${TRUNK} feat`);
        expect(until(() => existsSync(join(d, 'push.json')))).toBe(true);
        const head = gitOk(l.env, l.repo, ['rev-parse', 'HEAD']);
        expect(remoteHead(l, TRUNK)).toBe(head);
        expect(remoteHead(l, 'feat')).toBe(gitOk(l.env, l.repo, ['rev-parse', 'feat']));
        expect(existsSync(join(d, 'go-push.json'))).toBe(false);
        expect(readFileSync(join(d, 'push.txt'), 'utf8')).toContain(`pushed ${TRUNK} ${head}`);
        expect(trial(l).pushes).toHaveLength(11);
        expect(trial(l).pushes[10]).toMatchObject({ promptId: id, path: 'go', state: 'pushed' });

        // A GO whose run ends on anything but done keeps the plan and pushes nothing.
        const l2 = lab();
        seedTrial(l2, 12);
        writeFileSync(join(l2.repo, 'm.md'), text.replace('merge feat into', 'merge auto/x into'));
        gitOk(l2.env, l2.repo, ['add', 'm.md']);
        gitOk(l2.env, l2.repo, ['commit', '-q', '-m', 'p']);
        expect(laneRun(l2, ['start', l2.repo, 'm.md'], { FAKE_OUTCOME: 'hard-stop' }).status).toBe(0);
        expect(until(() => existsSync(join(l2.lanes, id, 'exit.txt')))).toBe(true);
        const refused = laneRun(l2, ['go', id, '--smoke', 'checked']);
        expect(refused.stdout).toContain('push: refused: auto/x is never pushed by lane-run');
        expect(until(() => existsSync(join(l2.lanes, id, 'push.json')))).toBe(true);
        expect(readFileSync(join(l2.lanes, id, 'push.txt'), 'utf8')).toContain('refused (exit 2)');
        expect(trial(l2).pushes).toHaveLength(12);
        expect(remoteHead(l2, TRUNK)).toBe('');
        const notDone = laneRun(l2, ['go', id, '--smoke', 'again'], { FAKE_OUTCOME: 'question' });
        expect(notDone.status, notDone.stderr).toBe(0);
        spawnSync('/bin/sleep', ['1.5']);
        expect(until(() => existsSync(join(l2.lanes, id, 'exit.txt')) && !existsSync(join(l2.lanes, id, 'after-exit.pending')))).toBe(true);
        expect(existsSync(join(l2.lanes, id, 'go-push.json'))).toBe(true);
    });

    // RC-73 (P-2026-12-16-1250): the GO of a session merge pushes only over the tip the session left at its hard stop.
    test('kills "the exit tip not recorded", "the session GO pushes a foreign commit", "the guard refuses its own tip": a commit landed on the trunk between the hard stop and go is not pushed and is named; the session\'s own GO commit is pushed', () => {
        const id = 'P-2026-12-15-1000';
        const text = `# Prompt: merge feat into ${TRUNK}\n\nPrompt-ID: ${id}\nChat: ${CHAT}\nLane: full (merge; fixture)\nStatus: da eseguire\n\n## COSA\n\nMerge.\n`;
        const started = (l: Lab) => {
            writeFileSync(join(l.repo, 'm.md'), text);
            gitOk(l.env, l.repo, ['add', 'm.md']);
            gitOk(l.env, l.repo, ['commit', '-q', '-m', 'docs: add prompt ' + id]);
            expect(laneRun(l, ['start', l.repo, 'm.md'], { FAKE_OUTCOME: 'hard-stop', FAKE_COMMIT: '1' }).status).toBe(0);
            expect(until(() => existsSync(join(l.lanes, id, 'exit.txt')))).toBe(true);
            const tip = gitOk(l.env, l.repo, ['rev-parse', 'HEAD']);
            expect(readFileSync(join(l.lanes, id, 'exit-head.txt'), 'utf8').trim()).toBe(tip);
            return tip;
        };

        const l = lab();
        const tip = started(l);
        commit(l, l.repo);
        const foreign = gitOk(l.env, l.repo, ['rev-parse', 'HEAD']);
        const g = laneRun(l, ['go', id, '--smoke', 'checked']);
        expect(g.status, g.stderr).toBe(0);
        expect(g.stdout).toContain(`push: none: the GO of a session merge pushes only over the tip the session left at its hard stop, ${tip.slice(0, 9)}; ${l.repo} is at ${foreign.slice(0, 9)}`);
        expect(g.stdout).not.toContain('push: after the closure commit');
        expect(existsSync(join(l.lanes, id, 'go-push.json'))).toBe(false);
        expect(until(() => existsSync(join(l.lanes, id, 'exit.txt')))).toBe(true);
        spawnSync('/bin/sleep', ['0.5']);
        expect(remoteHead(l, TRUNK)).toBe('');
        expect(existsSync(join(l.lanes, id, 'push.json'))).toBe(false);
        expect(existsSync(join(l.lanes, 'board', 'push-trial.json'))).toBe(false);

        // No foreign commit: the GO's own closure commit (FAKE_COMMIT) is pushed over the tip.
        const l2 = lab();
        const tip2 = started(l2);
        const g2 = laneRun(l2, ['go', id, '--smoke', 'checked'], { FAKE_COMMIT: '1' });
        expect(g2.status, g2.stderr).toBe(0);
        expect(g2.stdout).toContain(`push: after the closure commit (Outcome: done), origin ${TRUNK} feat`);
        expect(until(() => existsSync(join(l2.lanes, id, 'push.json')))).toBe(true);
        const head = gitOk(l2.env, l2.repo, ['rev-parse', 'HEAD']);
        expect(gitOk(l2.env, l2.repo, ['rev-parse', 'HEAD^'])).toBe(tip2);
        expect(remoteHead(l2, TRUNK)).toBe(head);
        expect(trial(l2).pushes.map((x: { path: string }) => x.path)).toEqual(['go']);
    });
});
