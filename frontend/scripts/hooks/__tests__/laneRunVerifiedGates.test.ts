import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync, rmSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The verified gates of RC-57 (P-2026-12-13-1855): lane-run pushes after a green
// direct merge, rotates the prompt log at merge, reruns failing test files alone,
// accepts a governance change a decision row of Alfonso's words cites, gives a
// critical-zone lane its go-ahead by default, and defers a start on load. Run as
// child processes against a fake `claude`, a fake `npm` and a local bare remote,
// never `origin` of the real repo. A test name states the mutation of the script
// that turns it red (CLAUDE.md 5).
//
// LANE_RUN points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');

const SESSION = '5d1b0c8e-7a43-4a55-9e0b-1c2d3e4f5a6b';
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

const FAKE_CLAUDE = `#!/bin/sh
{
  echo "--- call"
  echo "goahead=\${JJODEL_CRITICAL_ZONE_GOAHEAD-unset}"
  cat > /dev/null
} >> "$FAKE_STATE/calls.txt"
echo '{"type":"system","subtype":"init","session_id":"'"$FAKE_SESSION"'"}'
exit 0
`;

// The fake npm. `run test`: a vitest JSON report of FAKE_TESTS (one test each), the
// files of FAKE_VITEST_FAIL failing in a full run (FAKE_VITEST_FAIL_BEFORE instead in
// the receiving tip's run before the merge, when set) and those of FAKE_RERUN_FAIL in a
// run naming its files. `run log:rotate`: FAKE_ROTATE=refuse exits 1 as a lint
// refusal does; otherwise the last entry of the active log moves to the archive.
// A script named in FAKE_RED exits 1, any other 0. Every call is logged.
const fakeNpm = () => `#!${process.execPath}
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
fs.appendFileSync(path.join(process.env.FAKE_STATE, 'npm.txt'), args.join(' ') + '\\n');
if (args[0] !== 'run') process.exit(99);
const script = args[1];
const list = (v) => (process.env[v] || '').split(',').filter(Boolean);
if (script === 'test') {
  const rest = args.slice(2).filter((a) => a !== '--');
  const o = rest.find((a) => a.startsWith('--outputFile='));
  const named = rest.filter((a) => !a.startsWith('--'));
  const files = named.length ? named : list('FAKE_TESTS');
  const before = o.endsWith('vitest-before.json') && 'FAKE_VITEST_FAIL_BEFORE' in process.env;
  const failing = named.length ? list('FAKE_RERUN_FAIL') : list(before ? 'FAKE_VITEST_FAIL_BEFORE' : 'FAKE_VITEST_FAIL');
  const testResults = files.map((f) => ({
    name: path.join(process.cwd(), f), status: failing.includes(f) ? 'failed' : 'passed',
    assertionResults: [{ status: failing.includes(f) ? 'failed' : 'passed' }],
  }));
  fs.writeFileSync(o.slice('--outputFile='.length), JSON.stringify({ testResults }));
  process.exit(0);
}
if (script === 'log:rotate') {
  if (process.env.FAKE_ROTATE === 'refuse') {
    console.error('refusing to fold: 1 problem(s) in the lane inboxes would fail Check B or C of check:docs (LINT lines above).');
    process.exit(1);
  }
  const top = path.resolve(process.cwd(), '..');
  const active = path.join(top, 'docs/claude-code-log.md');
  const archive = path.join(top, 'docs/claude-code-log-archive.md');
  const text = fs.readFileSync(active, 'utf8');
  const at = text.lastIndexOf('\\n## ');
  fs.writeFileSync(active, text.slice(0, at + 1));
  fs.appendFileSync(archive, text.slice(at + 1));
  process.exit(0);
}
process.exit(list('FAKE_RED').includes(script) ? 1 : 0);
`;

const dirs: string[] = [];
afterAll(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

interface Lab {
    root: string;
    state: string;
    lanes: string;
    repo: string;
    remote: string;
    trunk: string;
    branch: string;
    trunkTip: string;
    branchTip: string;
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

const logEntries = (n: number) =>
    '# Prompt log\n\n' + Array.from({ length: n }, (_, i) => `## 2026-09-01 — task: entry ${i + 1}\n**Prompt**: x\n\n`).join('');

interface LabOptions {
    trunk?: string;
    branch?: string;
    base?: Record<string, string>;
    branchFiles?: Record<string, string>;
    branchMessage?: string;
    remote?: boolean;
}

/** repo/ on `trunk`, the branch adding a flipped prompt and code, the trunk adding other code; a bare remote as origin. */
function lab(o: LabOptions = {}): Lab {
    const trunk = o.trunk ?? 'trunk';
    const branch = o.branch ?? 'feat';
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-gates-')));
    dirs.push(root);
    const home = join(root, 'home');
    const bin = join(root, 'bin');
    const state = join(root, 'state');
    for (const d of [home, bin, state]) mkdirSync(d, { recursive: true });
    writeFileSync(join(bin, 'claude'), FAKE_CLAUDE);
    writeFileSync(join(bin, 'npm'), fakeNpm());
    writeFileSync(join(bin, 'launchctl'), '#!/bin/sh\nexit 0\n');
    for (const x of ['claude', 'npm', 'launchctl']) chmodSync(join(bin, x), 0o755);
    const env: Record<string, string> = {
        HOME: home,
        PATH: `${bin}:/usr/bin:/bin:/usr/sbin`,
        FAKE_STATE: state,
        FAKE_SESSION: SESSION,
        LANE_RUN_NPM: join(bin, 'npm'),
        LANE_RUN_LAUNCHCTL: join(bin, 'launchctl'),
        LANE_RUN_NOW: NOW,
        LANE_RUN_LOADAVG: '0',
        ...GIT_ENV,
    };
    const repo = join(root, 'repo');
    mkdirSync(repo);
    gitIn(env, repo, ['init', '-q', '-b', trunk]);
    commitFiles(env, repo, 'base', {
        'CLAUDE.md': '# rules\n',
        'docs/decisions.md': '# Decisions\n',
        'docs/log-inbox/feat.md': '# Inbox feat\n',
        'frontend/src/a.ts': 'a\n',
        'frontend/src/c.ts': 'c\n',
        ...(o.base ?? {}),
    });
    gitIn(env, repo, ['checkout', '-q', '-b', branch]);
    commitFiles(env, repo, `docs: add prompt ${LANE_ID}`, {
        [`docs/prompts/claude_2026-09-27_0100_prompt_feat.md`]: lanePrompt(LANE_ID, 'eseguito 2026-09-27 · lane feat · 1234567'),
    });
    commitFiles(env, repo, o.branchMessage ?? `feat: the code (${LANE_ID})`, o.branchFiles ?? { 'frontend/src/b.ts': 'b\n' });
    const branchTip = gitIn(env, repo, ['rev-parse', 'HEAD']);
    gitIn(env, repo, ['checkout', '-q', trunk]);
    const trunkTip = commitFiles(env, repo, 'fix: the trunk code', { 'frontend/src/c.ts': 'c2\n' });
    const remote = join(root, 'remote.git');
    if (o.remote !== false) {
        gitIn(env, root, ['init', '-q', '--bare', remote]);
        gitIn(env, repo, ['remote', 'add', 'origin', remote]);
    }
    return { root, state, lanes: join(home, '.jjodel-lanes'), repo, remote, trunk, branch, trunkTip, branchTip, env };
}

function laneRun(l: Lab, args: string[], env: Record<string, string> = {}, cwd?: string) {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: cwd ?? l.repo, env: { ...l.env, ...env }, encoding: 'utf8', timeout: 45000 });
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

/** merge --direct of the branch into the trunk, run to the worker's end: its foreground, result.json, push.txt. */
function directMerge(l: Lab, env: Record<string, string> = {}, extra: string[] = []) {
    const out = laneRun(l, ['merge', l.branch, '--into', l.trunk, '--direct', ...extra], env);
    expect(out.status, out.stderr).toBe(0);
    expect(out.stdout, out.stdout).toContain('direct: worker started');
    const dir = join(l.lanes, MERGE_ID);
    expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
    const res = JSON.parse(readFileSync(join(dir, 'result.json'), 'utf8'));
    const push = existsSync(join(dir, 'push.txt')) ? readFileSync(join(dir, 'push.txt'), 'utf8') : null;
    return { out, res, push, dir };
}

const remoteHead = (l: Lab, b: string) => {
    const r = spawnSync('git', ['--git-dir', l.remote, 'rev-parse', '--verify', '--quiet', 'refs/heads/' + b], { encoding: 'utf8' });
    return r.status === 0 ? r.stdout.trim() : null;
};
const npmCalls = (l: Lab) => (existsSync(join(l.state, 'npm.txt')) ? readFileSync(join(l.state, 'npm.txt'), 'utf8') : '');

describe('lane-run merge --direct pushes after green gates (RC-57)', { timeout: 90000 }, () => {
    test('kills "no push", "the merged branch not pushed", "the remote head not recorded": a green direct merge pushes the trunk and the lane branch to origin and writes their remote heads to push.txt', () => {
        const l = lab();
        const { out, res, push } = directMerge(l);
        expect(out.stdout).toContain('push: after green gates, origin ' + l.trunk + ' ' + l.branch);
        expect(res.ok, JSON.stringify(res)).toBe(true);
        const head = gitIn(l.env, l.repo, ['rev-parse', 'HEAD']);
        expect(remoteHead(l, l.trunk)).toBe(head);
        expect(remoteHead(l, l.branch)).toBe(l.branchTip);
        expect(push).toBe(`pushed ${l.trunk} ${head}\npushed ${l.branch} ${l.branchTip}\n`);
        expect(res.push).toMatchObject({ state: 'pushed' });
    });

    test('kills "--no-push ignored": with --no-push nothing reaches the remote and push.txt says so', () => {
        const l = lab();
        const { res, push } = directMerge(l, {}, ['--no-push']);
        expect(res.ok).toBe(true);
        expect(remoteHead(l, l.trunk)).toBeNull();
        expect(push).toBe('skipped: --no-push\n');
    });

    test('kills "main pushed", "release pushed", "a branch outside the allowlist pushed", "auto/ pushed": the merge happens and the push is refused with exit 2 and the reason', () => {
        for (const [trunk, branch, why] of [
            ['main', 'feat', 'main is never pushed by lane-run'],
            ['release/3.2.1', 'feat', 'release/3.2.1 is never pushed by lane-run'],
            ['codex/x', 'feat', 'codex/x is neither alfonso-frontend-jjtl nor a lane branch'],
            ['trunk', 'auto/7-x', 'auto/7-x is never pushed by lane-run'],
        ]) {
            const l = lab({ trunk, branch });
            const { res, push } = directMerge(l);
            expect(res.ok, trunk + ' ' + JSON.stringify(res)).toBe(true);
            expect(res.outcome).toBe('hard-stop');
            expect(remoteHead(l, trunk)).toBeNull();
            expect(remoteHead(l, branch)).toBeNull();
            expect(push).toBe('refused (exit 2): ' + why + ' (PUSH_POLICY, RC-57)\n');
        }
    });

    test('kills "a session pushes through lane-run": run from inside a Claude Code session the push is refused', () => {
        const l = lab();
        const { push } = directMerge(l, { CLAUDECODE: '1' });
        expect(remoteHead(l, l.trunk)).toBeNull();
        expect(push).toContain('refused (exit 2): lane-run runs inside a Claude Code session');
    });

    test('kills "a push on a red gate", "a failed push read as done": a red gate pushes nothing; a rejected push leaves the merge blocked, never forced', () => {
        const red = lab();
        const r1 = directMerge(red, { FAKE_RED: 'build' });
        expect(r1.res.outcome).toBe('blocked');
        expect(remoteHead(red, red.trunk)).toBeNull();
        expect(r1.push).toBeNull();

        const l = lab();
        // The remote holds a trunk the local one does not contain: a plain push is rejected.
        const other = join(l.root, 'other');
        gitIn(l.env, l.root, ['clone', '-q', l.remote, other]);
        commitFiles(l.env, other, 'elsewhere', { 'x.txt': 'x\n' });
        gitIn(l.env, other, ['push', '-q', 'origin', 'HEAD:refs/heads/' + l.trunk]);
        const before = remoteHead(l, l.trunk);
        const { res, push } = directMerge(l);
        expect(res.outcome).toBe('blocked');
        expect(res.merge).not.toBeNull();
        expect(push).toMatch(/^failed \(exit \d+\): git push origin trunk/);
        expect(remoteHead(l, l.trunk)).toBe(before);
    });

    test('kills "no origin read as a failure": a tree without an origin remote merges green and skips the push', () => {
        const l = lab({ remote: false });
        const { res, push } = directMerge(l);
        expect(res.outcome).toBe('hard-stop');
        expect(push).toBe('skipped: no remote origin\n');
    });
});

describe('lane-run merge rotates the prompt log above 40 entries (RC-57)', { timeout: 90000 }, () => {
    const base = (n: number) => ({ 'docs/claude-code-log.md': logEntries(n), 'docs/claude-code-log-archive.md': '# Archive\n\n' });

    test('kills "no rotation above 40", "the rotation bundled with the merge", "the rotation not pushed": 41 entries rotate in one docs-only commit after the merge, which the push carries', () => {
        const l = lab({ base: base(41) });
        const { res, push } = directMerge(l);
        expect(res.ok).toBe(true);
        expect(npmCalls(l)).toContain('run log:rotate -- --fold --rotate --write');
        expect(res.rotation).toMatchObject({ state: 'rotated' });
        const head = gitIn(l.env, l.repo, ['rev-parse', 'HEAD']);
        expect(head).toBe(res.rotation.commit);
        expect(gitIn(l.env, l.repo, ['rev-parse', 'HEAD^'])).toBe(res.merge);
        expect(gitIn(l.env, l.repo, ['log', '-1', '--format=%s'])).toBe(`docs: rotate the prompt log at merge (${MERGE_ID})`);
        expect(gitIn(l.env, l.repo, ['diff', '--name-only', 'HEAD^', 'HEAD']).split('\n').sort()).toEqual(['docs/claude-code-log-archive.md', 'docs/claude-code-log.md']);
        expect(push).toContain(`pushed ${l.trunk} ${head}`);
        expect(gitIn(l.env, l.repo, ['status', '--porcelain'])).toBe('');
    });

    // RC-72: the closure of a green direct merge sits on the rotation commit, the tip the worker left and pushed.
    test('kills "the closure guard ignores the rotation": go after a rotated merge pushes the closure over the rotation commit', () => {
        const l = lab({ base: base(41) });
        const { res } = directMerge(l);
        expect(res.rotation).toMatchObject({ state: 'rotated' });
        expect(remoteHead(l, l.trunk)).toBe(res.rotation.commit);
        const g = laneRun(l, ['go', MERGE_ID, '--smoke', 'the chat checked it', '--front', 'feat']);
        expect(g.status, g.stderr).toBe(0);
        const closure = gitIn(l.env, l.repo, ['rev-parse', 'HEAD']);
        expect(gitIn(l.env, l.repo, ['rev-parse', 'HEAD^'])).toBe(res.rotation.commit);
        expect(g.stdout).toContain(`push: pushed ${l.trunk} ${closure}`);
        expect(remoteHead(l, l.trunk)).toBe(closure);
    });

    test('kills "rotation at or below 40": 40 entries do not rotate', () => {
        const l = lab({ base: base(40) });
        const { res } = directMerge(l);
        expect(res.ok).toBe(true);
        expect(npmCalls(l)).not.toContain('log:rotate');
        expect(res.rotation).toBeNull();
        expect(gitIn(l.env, l.repo, ['rev-parse', 'HEAD'])).toBe(res.merge);
    });

    test('kills "a refused rotation blocks the merge": a rotation that refuses leaves the merge as it is and is reported', () => {
        const l = lab({ base: base(41) });
        const { res } = directMerge(l, { FAKE_ROTATE: 'refuse' });
        expect(res.outcome).toBe('hard-stop');
        expect(res.rotation.state).toBe('refused');
        expect(res.rotation.reason).toContain('refusing to fold');
        expect(gitIn(l.env, l.repo, ['rev-parse', 'HEAD'])).toBe(res.merge);
        expect(gitIn(l.env, l.repo, ['status', '--porcelain'])).toBe('');
    });
});

describe('lane-run merge reruns failing test files alone once (RC-57)', { timeout: 90000 }, () => {
    // RC-59: the red file is red only after the merge; one red on the receiving tip too passes without a rerun.
    const tests = { FAKE_TESTS: 'src/a.test.ts,src/b.test.ts', FAKE_VITEST_FAIL_BEFORE: '' };

    test('kills "no rerun", "the rerun not recorded", "the whole suite rerun": a red that clears when its files run alone lets the merge proceed, recorded in result.json and the go closure', () => {
        const l = lab();
        const { res, push } = directMerge(l, { ...tests, FAKE_VITEST_FAIL: 'src/b.test.ts' });
        expect(res.outcome, JSON.stringify(res)).toBe('hard-stop');
        // RC-61: `rerun` is an object, the files and the outcome among its fields.
        expect(res.rerun).toMatchObject({ files: ['src/b.test.ts'], outcome: 'green', deferred: false });
        expect(npmCalls(l)).toMatch(/run test -- src\/b\.test\.ts --reporter=json/);
        expect(res.gates.find((g: { name: string }) => g.name === 'vitest').detail).toContain('rerun: src/b.test.ts green alone');
        expect(push).toContain('pushed ');
        const go = laneRun(l, ['go', MERGE_ID, '--smoke', 'checked', '--front', 'feat']);
        expect(go.status, go.stderr).toBe(0);
        expect(readFileSync(join(l.repo, 'docs/log-inbox/feat.md'), 'utf8')).toContain('rerun: `src/b.test.ts`');
    });

    test('kills "a rerun red read as green": a file still red alone keeps the refusal', () => {
        const l = lab();
        const { res, push } = directMerge(l, { ...tests, FAKE_VITEST_FAIL: 'src/b.test.ts', FAKE_RERUN_FAIL: 'src/b.test.ts' });
        expect(res.outcome).toBe('blocked');
        expect(res.rerun).toMatchObject({ files: ['src/b.test.ts'], outcome: 'red' });
        expect(res.gates.find((g: { name: string }) => g.name === 'vitest').ok).toBe(false);
        expect(push).toBeNull();
    });

    test('kills "a rerun past another red gate": with another gate red no rerun runs', () => {
        const l = lab();
        const { res } = directMerge(l, { ...tests, FAKE_VITEST_FAIL: 'src/b.test.ts', FAKE_RED: 'build' });
        expect(res.outcome).toBe('blocked');
        expect(npmCalls(l)).not.toMatch(/run test -- src\/b\.test\.ts/);
    });
});

describe('lane-run merge accepts a governance change a decision of Alfonso cites (RC-57)', { timeout: 90000 }, () => {
    const row = (header: string) => `# Decisions\n\n- **RC-99** (${header}): **A rule.** Lane ${LANE_ID}.\n`;

    test('kills "the citation not read", "--governance-goahead still required": a CLAUDE.md change of a lane a decided-by-Alfonso row cites merges direct', () => {
        const l = lab({
            base: { 'docs/decisions.md': row('2026-09-27, decided by Alfonso in chat `C-2026-09-27-0800`, «sì»') },
            branchFiles: { 'CLAUDE.md': '# rules\n\nmore\n' },
        });
        const { out, res } = directMerge(l);
        expect(out.stdout).toContain('governance: changed on the branch: CLAUDE.md; cited by RC-99 (RC-57)');
        expect(res.ok).toBe(true);
        expect(gitIn(l.env, l.repo, ['log', '-1', '--format=%B', res.merge])).toContain('Governance files changed on the branch: CLAUDE.md, cited by RC-99 (decided or ratified by Alfonso, RC-57).');
    });

    test('kills "any row cites", "any commit covered": a row without Alfonso\'s words, or a governance commit no row cites, keeps the refusal', () => {
        for (const o of [
            { base: { 'docs/decisions.md': row('2026-09-27, proposed by the chat') }, branchFiles: { 'CLAUDE.md': '# rules\n\nmore\n' } },
            { base: { 'docs/decisions.md': row('2026-09-27, ratified by Alfonso 2026-09-27') }, branchFiles: { 'CLAUDE.md': '# rules\n\nmore\n' }, branchMessage: 'docs: a rule (P-2026-09-27-0200)' },
        ]) {
            const l = lab(o);
            const out = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--direct']);
            expect(out.status, out.stderr).toBe(0);
            expect(out.stdout).toContain('direct: falls back: governance files changed on the branch: CLAUDE.md');
            expect(existsSync(join(l.lanes, MERGE_ID, 'direct.json'))).toBe(false);
        }
    });
});

describe('lane-run start: the critical-zone go-ahead by default and the load admission (RC-57)', { timeout: 60000 }, () => {
    const CZ = 'P-2026-09-26-1640';
    const czPrompt = (body: string) =>
        `# Prompt: cz\n\nPrompt-ID: ${CZ}\nChat: C-2026-09-25-1353\nLane: full (critical zone)\nStatus: da eseguire\n\n## COSA\n\n${body}\n\n## DOVE\n\n\`frontend/src/components/editor-v2/hooks/useJjomSync.ts\`\n`;

    function startLab(prompt: string) {
        const l = lab({ remote: false });
        const wt = join(l.root, 'worktree');
        mkdirSync(wt);
        writeFileSync(join(wt, 'prompt.md'), prompt);
        return { l, wt };
    }
    const calls = (l: Lab) => (existsSync(join(l.state, 'calls.txt')) ? readFileSync(join(l.state, 'calls.txt'), 'utf8').split('--- call\n').filter((x) => x.trim() !== '') : []);

    test('kills "no default go-ahead", "the default not carried to resume": DOVE naming a 3.2 file and a prompt demanding the Layer Impact Report get the lane\'s own id, start and resume', () => {
        const { l, wt } = startLab(czPrompt('Write the Layer Impact Report first, then the fix.'));
        const r = laneRun(l, ['start', wt, 'prompt.md'], {}, wt);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain(`goahead: ${CZ} (DOVE names useJjomSync.ts, the prompt demands the Layer Impact Report; RC-57)`);
        const d = join(l.lanes, CZ);
        expect(waitFor(join(d, 'exit.txt'))).toBe(true);
        expect(calls(l)[0]).toContain('goahead=' + CZ);
        expect(readFileSync(join(d, 'goahead.txt'), 'utf8').trim()).toBe(CZ);
        // A lane started before RC-57 holds no goahead.txt: resume reads the prompt.
        unlinkSync(join(d, 'goahead.txt'));
        const rr = laneRun(l, ['resume', CZ, '--text', 'go on'], {}, wt);
        expect(rr.status, rr.stderr).toBe(0);
        expect(waitFor(join(d, 'exit.txt'))).toBe(true);
        expect(calls(l)[1]).toContain('goahead=' + CZ);
    });

    test('kills "the go-ahead without the Layer Impact Report", "an automatic lane gets it": no go-ahead when the prompt does not demand the report, nor with --auto', () => {
        const a = startLab(czPrompt('The fix.'));
        const r = laneRun(a.l, ['start', a.wt, 'prompt.md'], {}, a.wt);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('goahead: none: DOVE names useJjomSync.ts but the prompt does not demand the Layer Impact Report');
        expect(waitFor(join(a.l.lanes, CZ, 'exit.txt'))).toBe(true);
        expect(calls(a.l)[0]).toContain('goahead=unset');
        const b = startLab(czPrompt('Write the Layer Impact Report first.'));
        const rb = laneRun(b.l, ['start', b.wt, 'prompt.md', '--auto'], {}, b.wt);
        expect(rb.status, rb.stderr).toBe(0);
        expect(waitFor(join(b.l.lanes, CZ, 'exit.txt'))).toBe(true);
        expect(calls(b.l)[0]).toContain('goahead=unset');
        expect(existsSync(join(b.l.lanes, CZ, 'goahead.txt'))).toBe(false);
    });

    test('kills "no load admission", "the deferral writes the lane folder", "--max-load ignored": a load above 20 defers with exit 4 and one line, nothing written; --max-load raises the limit', () => {
        const { l, wt } = startLab(czPrompt('The fix.'));
        const r = laneRun(l, ['start', wt, 'prompt.md'], { LANE_RUN_LOADAVG: '25' }, wt);
        expect(r.status).toBe(4);
        expect(r.stderr).toBe('deferred: load 25.00 above 20\n');
        expect(existsSync(join(l.lanes, CZ))).toBe(false);
        expect(calls(l)).toEqual([]);
        const ok = laneRun(l, ['start', wt, 'prompt.md', '--max-load', '30'], { LANE_RUN_LOADAVG: '25' }, wt);
        expect(ok.status, ok.stderr).toBe(0);
        expect(waitFor(join(l.lanes, CZ, 'exit.txt'))).toBe(true);
    });

    test('kills "merges gated by load": a direct merge runs at any load', () => {
        const l = lab();
        const { res } = directMerge(l, { LANE_RUN_LOADAVG: '99' });
        expect(res.outcome).toBe('hard-stop');
    });
});
