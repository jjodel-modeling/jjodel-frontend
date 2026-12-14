import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The merge gates of RC-59 (P-2026-12-13-2345): the vitest gate of a direct merge
// passes when the red test files after the merge are a subset of the receiving
// tip's, check:docs when its failing checks are; a merge with no file under
// frontend/ outside frontend/scripts/ runs only the frontend/scripts tests; a merge
// that falls back to a session runs light for the first 20 such merges of the
// trial, recorded in ~/.jjodel-lanes/board/tier-trial.json. Run as child processes
// against a fake `claude` and a fake `npm` on temporary repos. A test name states
// the mutation of the script that turns it red (CLAUDE.md 5).
//
// LANE_RUN points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');

const SESSION = '5d1b0c8e-7a43-4a55-9e0b-1c2d3e4f5a6b';
const NOW = '2026-09-27T10:40';
const MERGE_ID = 'P-2026-09-27-1040';
const LANE_ID = 'P-2026-09-27-0100';
const LIGHT = 'claude-sonnet-5-5';
const SCRIPTS_TEST = 'scripts/hooks/__tests__/s.test.ts';
const GIT_ENV = {
    GIT_AUTHOR_NAME: 'Lane Test',
    GIT_AUTHOR_EMAIL: 'lane@test.invalid',
    GIT_COMMITTER_NAME: 'Lane Test',
    GIT_COMMITTER_EMAIL: 'lane@test.invalid',
    GIT_CONFIG_NOSYSTEM: '1',
};

// The fake claude: its arguments logged, an init event, and `Outcome: $FAKE_OUTCOME` when set.
const FAKE_CLAUDE = `#!/bin/sh
{
  echo "--- call"
  echo "args=$*"
  cat > /dev/null
} >> "$FAKE_STATE/calls.txt"
echo '{"type":"system","subtype":"init","session_id":"'"$FAKE_SESSION"'"}'
if [ -n "$FAKE_OUTCOME" ]; then
  echo '{"type":"assistant","message":{"role":"assistant","content":[{"type":"text","text":"Outcome: '"$FAKE_OUTCOME"'"}]}}'
fi
exit 0
`;

// The fake npm. \`run test\`: a vitest JSON report, one test a file: the files named, else
// FAKE_TESTS; failing are the files of FAKE_FAIL_<PHASE>, the phase read from the report's
// name (vitest-before.json, vitest-after.json, vitest-rerun.json, vitest-incoming.json).
// \`run check:docs\`: checks A to E, failing those of FAKE_DOCS_AFTER on a merge commit
// (HEAD^2 exists) and of FAKE_DOCS_BEFORE otherwise, in check-docs.ts's output shape.
// A script named in FAKE_RED exits 1, any other 0. Every call is logged.
const fakeNpm = () => `#!${process.execPath}
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const args = process.argv.slice(2);
fs.appendFileSync(path.join(process.env.FAKE_STATE, 'npm.txt'), args.join(' ') + '\\n');
if (args[0] !== 'run') process.exit(99);
const script = args[1];
const list = (v) => (process.env[v] || '').split(',').filter(Boolean);
if (script === 'test') {
  const rest = args.slice(2).filter((a) => a !== '--');
  const out = rest.find((a) => a.startsWith('--outputFile=')).slice('--outputFile='.length);
  const phase = path.basename(out).replace(/^vitest-/, '').replace(/\\.json$/, '').toUpperCase();
  const named = rest.filter((a) => !a.startsWith('--'));
  const files = named.length ? named : list('FAKE_TESTS');
  const failing = list('FAKE_FAIL_' + phase);
  const testResults = files.map((f) => ({
    name: path.join(process.cwd(), f), status: failing.includes(f) ? 'failed' : 'passed',
    assertionResults: [{ status: failing.includes(f) ? 'failed' : 'passed' }],
  }));
  fs.writeFileSync(out, JSON.stringify({ testResults }));
  process.exit(0);
}
if (script === 'check:docs') {
  const merged = spawnSync('git', ['rev-parse', '-q', '--verify', 'HEAD^2'], { encoding: 'utf8' }).status === 0;
  const failing = list(merged ? 'FAKE_DOCS_AFTER' : 'FAKE_DOCS_BEFORE');
  console.log('check-docs — documentation gates');
  for (const c of ['A', 'B', 'C', 'D', 'E']) {
    console.log('');
    console.log((failing.includes(c) ? 'FAIL' : 'PASS') + '  Check ' + c + ' — the check ' + c);
  }
  console.log('');
  for (const c of ['A', 'B', 'C', 'D', 'E']) console.log('  ' + (failing.includes(c) ? 'FAIL' : 'PASS') + '  ' + c + ' — the check ' + c);
  console.log('  ' + (5 - failing.length) + '/5 check(s) passed, 0 warning(s)');
  process.exit(failing.length ? 1 : 0);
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

/** repo/ on `trunk` with a frontend/scripts test, the branch `feat` adding a flipped prompt and `branchFiles`, the trunk adding src code. */
function lab(branchFiles: Record<string, string> = { 'frontend/src/b.ts': 'b\n' }): Lab {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-mgates-')));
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
        LANE_RUN_LIGHT_MODEL: LIGHT,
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
        'frontend/src/c.ts': 'c\n',
        ['frontend/' + SCRIPTS_TEST]: 'test\n',
        'frontend/scripts/perf/__tests__/p.perf.test.ts': 'perf\n',
    });
    gitIn(env, repo, ['checkout', '-q', '-b', 'feat']);
    commitFiles(env, repo, `docs: add prompt ${LANE_ID}`, {
        [`docs/prompts/claude_2026-09-27_0100_prompt_feat.md`]: lanePrompt(LANE_ID, 'eseguito 2026-09-27 · lane feat · 1234567'),
    });
    commitFiles(env, repo, `feat: the code (${LANE_ID})`, branchFiles);
    gitIn(env, repo, ['checkout', '-q', 'trunk']);
    commitFiles(env, repo, 'fix: the trunk code', { 'frontend/src/c.ts': 'c2\n' });
    return { root, state, lanes: join(home, '.jjodel-lanes'), repo, env };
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

/** merge --direct of feat into trunk, run to the worker's end: result.json and its vitest and check:docs gates. */
function directMerge(l: Lab, env: Record<string, string> = {}) {
    const out = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--direct', '--no-push'], env);
    expect(out.status, out.stderr).toBe(0);
    expect(out.stdout, out.stdout).toContain('direct: worker started');
    expect(waitFor(join(l.lanes, MERGE_ID, 'exit.txt'))).toBe(true);
    const res = JSON.parse(readFileSync(join(l.lanes, MERGE_ID, 'result.json'), 'utf8'));
    const gate = (name: string) => res.gates.find((g: { name: string }) => g.name === name);
    return { res, vitest: gate('vitest'), docs: gate('check:docs') };
}

const npmCalls = (l: Lab) => (existsSync(join(l.state, 'npm.txt')) ? readFileSync(join(l.state, 'npm.txt'), 'utf8').split('\n') : []);
const testCall = (l: Lab, phase: string) => npmCalls(l).find((x) => x.startsWith('run test') && x.includes('vitest-' + phase + '.json')) ?? '';
const SRC = { FAKE_TESTS: 'src/a.test.ts,src/b.test.ts' };

describe('lane-run merge --direct: vitest against the receiving tip (RC-59)', { timeout: 90000 }, () => {
    test('kills "every failed test blocks", "the inherited reds not recorded": a file red before and after the merge passes, recorded as inherited', () => {
        const l = lab();
        const { res, vitest } = directMerge(l, { ...SRC, FAKE_FAIL_BEFORE: 'src/b.test.ts', FAKE_FAIL_AFTER: 'src/b.test.ts' });
        expect(vitest.ok, JSON.stringify(res)).toBe(true);
        expect(res.outcome).toBe('hard-stop');
        expect(res.reds.vitest).toEqual({ inherited: ['src/b.test.ts'], new: [] });
        expect(vitest.detail).toContain('inherited red: src/b.test.ts');
        expect(res.rerun).toBeNull();
        expect(testCall(l, 'rerun')).toBe('');
    });

    test('kills "the red set compared by count", "a new red read as inherited", "the inherited reds rerun": a file red only after the merge blocks, alone in the rerun', () => {
        const l = lab();
        const { res, vitest } = directMerge(l, {
            ...SRC, FAKE_FAIL_BEFORE: 'src/b.test.ts', FAKE_FAIL_AFTER: 'src/a.test.ts,src/b.test.ts', FAKE_FAIL_RERUN: 'src/a.test.ts',
        });
        expect(vitest.ok).toBe(false);
        expect(res.outcome).toBe('blocked');
        expect(res.reds.vitest).toEqual({ inherited: ['src/b.test.ts'], new: ['src/a.test.ts'] });
        expect(vitest.detail).toContain('new red: src/a.test.ts');
        expect(testCall(l, 'rerun')).toContain('src/a.test.ts');
        expect(testCall(l, 'rerun')).not.toContain('src/b.test.ts');
    });

    test('kills "the incoming side\'s run read as the tip\'s": a test file the branch changed, red on the branch and after the merge but green on the tip, blocks', () => {
        const l = lab({ 'frontend/src/__tests__/n.test.ts': 'changed\n' });
        // The incoming side's changed test files are counted in its own worktree.
        gitIn(l.env, l.repo, ['worktree', 'add', '-q', join(l.root, 'wt-feat'), 'feat']);
        const { res, vitest } = directMerge(l, {
            FAKE_TESTS: 'src/a.test.ts,src/__tests__/n.test.ts', FAKE_FAIL_INCOMING: 'src/__tests__/n.test.ts', FAKE_FAIL_AFTER: 'src/__tests__/n.test.ts',
            FAKE_FAIL_RERUN: 'src/__tests__/n.test.ts',
        });
        expect(vitest.ok).toBe(false);
        expect(res.reds.vitest.new).toEqual(['src/__tests__/n.test.ts']);
    });
});

describe('lane-run merge --direct: check:docs against the receiving tip (RC-59)', { timeout: 90000 }, () => {
    test('kills "check:docs read by its exit code", "the inherited checks not recorded": the same failing check before and after passes', () => {
        const l = lab();
        const { res, docs } = directMerge(l, { FAKE_DOCS_BEFORE: 'B', FAKE_DOCS_AFTER: 'B' });
        expect(docs.ok, JSON.stringify(res)).toBe(true);
        expect(res.outcome).toBe('hard-stop');
        expect(res.reds.checkDocs).toEqual({ inherited: ['B'], new: [] });
        expect(npmCalls(l).filter((x) => x === 'run check:docs')).toHaveLength(2);
    });

    test('kills "a superset passes", "a check red only after read as inherited": a check failing only after the merge blocks', () => {
        for (const [before, after, fresh] of [['B', 'B,E', ['E']], ['', 'B', ['B']]] as const) {
            const l = lab();
            const { res, docs } = directMerge(l, { FAKE_DOCS_BEFORE: before, FAKE_DOCS_AFTER: after });
            expect(docs.ok, before + '/' + after).toBe(false);
            expect(res.outcome).toBe('blocked');
            expect(res.reds.checkDocs.new).toEqual(fresh);
            expect(docs.detail).toContain('new: ' + fresh.join(', '));
        }
    });
});

describe('lane-run merge --direct: a merge outside frontend/src runs the scripts tests only (RC-59)', { timeout: 90000 }, () => {
    test('kills "the full suite on a scripts-only merge", "the scope not recorded": a merge of frontend/scripts and docs runs the scripts test files before and after, scope scripts', () => {
        const l = lab({ 'frontend/scripts/tool.mjs': 'x\n', 'docs/note.md': 'n\n' });
        const { res, vitest } = directMerge(l, SRC);
        expect(res.scope, JSON.stringify(res)).toBe('scripts');
        expect(vitest.ok).toBe(true);
        for (const phase of ['before', 'after']) {
            expect(testCall(l, phase)).toContain(SCRIPTS_TEST);
            expect(testCall(l, phase)).not.toContain('perf');
        }
        expect(vitest.detail).toContain('scope scripts');
        expect(['typecheck', 'typecheck:scripts', 'build', 'check:agents', 'check:scripts'].every((g) => npmCalls(l).includes('run ' + g))).toBe(true);
    });

    test('kills "src read as scripts", "a frontend config read as scripts": a merge with a file under frontend/src or frontend/ outside scripts runs the full suite, scope full', () => {
        const cases: Record<string, string>[] = [{ 'frontend/src/b.ts': 'b\n' }, { 'frontend/package.json': '{}\n', 'frontend/scripts/tool.mjs': 'x\n' }];
        for (const files of cases) {
            const l = lab(files);
            const { res } = directMerge(l, SRC);
            expect(res.scope, Object.keys(files).join(' ')).toBe('full');
            expect(testCall(l, 'before')).not.toContain(SCRIPTS_TEST);
            expect(testCall(l, 'after')).not.toContain(SCRIPTS_TEST);
        }
    });
});

describe('lane-run merge --launch: the light-tier trial of merge sessions (RC-59)', { timeout: 90000 }, () => {
    const trialFile = (l: Lab) => join(l.lanes, 'board', 'tier-trial.json');
    const seed = (l: Lab, n: number) => {
        mkdirSync(dirname(trialFile(l)), { recursive: true });
        const merges = Array.from({ length: n }, (_, i) => ({ promptId: `P-2026-09-0${1 + (i % 9)}-${String(1000 + i)}`, at: '2026-09-01T10:00', model: LIGHT, outcome: 'done', exit: '0' }));
        writeFileSync(trialFile(l), JSON.stringify({ decision: 'RC-59', max: 20, merges }, null, 1) + '\n');
    };
    const launchMerge = (l: Lab, env: Record<string, string> = {}) => {
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch'], env);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(l.lanes, MERGE_ID, 'exit.txt'))).toBe(true);
        const calls = readFileSync(join(l.state, 'calls.txt'), 'utf8');
        return { r, calls, tier: readFileSync(join(l.lanes, MERGE_ID, 'tier.txt'), 'utf8').trim() };
    };

    test('kills "a merge session forced heavy", "the trial not counted", "the outcome not recorded": a merge session runs light, counted 1/20, its outcome written once status reads it', () => {
        const l = lab();
        const { r, calls, tier } = launchMerge(l, { FAKE_OUTCOME: 'done' });
        expect(tier).toBe(`light (${LIGHT}): a merge that falls back to a session, tier trial (RC-59) 1/20`);
        expect(calls).toContain('--model ' + LIGHT);
        expect(r.stdout).toContain('tier: light');
        expect(gitIn(l.env, l.repo, ['log', '-1', '--format=%b'])).toContain('lane tier light (a merge that falls back to a session, tier trial (RC-59) 1/20)');
        const trial = JSON.parse(readFileSync(trialFile(l), 'utf8'));
        expect(trial.merges).toHaveLength(1);
        expect(trial.merges[0]).toMatchObject({ promptId: MERGE_ID, model: LIGHT, outcome: null });
        expect(laneRun(l, ['status', MERGE_ID]).status).toBe(0);
        expect(JSON.parse(readFileSync(trialFile(l), 'utf8')).merges[0]).toMatchObject({ promptId: MERGE_ID, outcome: 'done' });
    });

    test('kills "--tier heavy ignored on a merge", "an opted-out merge counted": merge --launch --tier heavy runs heavy and is not counted; --tier light is refused', () => {
        const l = lab();
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch', '--tier', 'heavy']);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(l.lanes, MERGE_ID, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(l.lanes, MERGE_ID, 'tier.txt'), 'utf8').trim()).toBe('heavy (settings pin): --tier heavy');
        expect(readFileSync(join(l.state, 'calls.txt'), 'utf8')).not.toContain('--model');
        expect(gitIn(l.env, l.repo, ['log', '-1', '--format=%b'])).toContain('lane tier heavy (--tier heavy)');
        expect(existsSync(trialFile(l))).toBe(false);
        const other = lab();
        const refused = laneRun(other, ['merge', 'feat', '--into', 'trunk', '--launch', '--tier', 'light']);
        expect(refused.status).toBe(2);
        expect(refused.stderr).toContain("a merge session runs the RC-59 trial's tier");
    });

    test('kills "the trial stops at 19", "the 20th not counted": with 19 merges recorded the next one runs light as 20/20', () => {
        const l = lab();
        seed(l, 19);
        const { tier } = launchMerge(l);
        expect(tier).toContain('tier trial (RC-59) 20/20');
        expect(JSON.parse(readFileSync(trialFile(l), 'utf8')).merges).toHaveLength(20);
    });

    test('kills "the trial never stops", "the stop silent", "a merge past the trial counted": after 20 merges a merge session runs heavy, says the trial is complete and waits for a decision row', () => {
        const l = lab();
        seed(l, 20);
        const { r, calls, tier } = launchMerge(l);
        expect(tier).toBe('heavy (settings pin): a merge that falls back to a session, tier trial (RC-59) complete at 20/20, heavy until a decision row');
        expect(calls).not.toContain('--model');
        expect(r.stdout).toContain('tier trial (RC-59): complete, 20 of 20 merge sessions ran light; heavy until a decision row in docs/decisions.md');
        expect(JSON.parse(readFileSync(trialFile(l), 'utf8')).merges).toHaveLength(20);
    });
});
