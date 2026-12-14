import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, chmodSync, realpathSync, rmSync, utimesSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// RC-60 (P-2026-12-14-0010): ceilings continue without the chat (the launch wrapper's after-exit),
// at most three fresh continuations a lane; handoffs carry `## Read windows`; Phase 2 after a
// Phase 1 hard stop starts a fresh session. lane-run.mjs runs as a child process against a fake
// `claude` whose every call is a new session (sess-<n>) and which, for its first FAKE_CEILINGS
// calls, stops at the context ceiling the way the hook and a session do: ceiling-stop.json, then
// an attributed handoff. A test name states the mutation that turns it red (CLAUDE.md 5).
//
// LANE_RUN points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');
// An id before FRONT_FROM: the prompt needs no `Front:` (P13), as in laneRun.test.ts.
const ID = 'P-2026-09-26-1700';
const PROMPT = `# Prompt: a lane\n\nPrompt-ID: ${ID}\nChat: C-2026-12-13-1850\nLane: fast\nStatus: da eseguire\n\n## COSA\n\nDo the thing.\n`;
const REPORT = 'docs/discovery/discovery_2026-12-14_fixture.md';

const FAKE = `
import { appendFileSync, existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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
if (n === 1 && process.env.FAKE_REPORT) {
    mkdirSync('docs/discovery', { recursive: true });
    writeFileSync('${REPORT}', '# Report\\n\\nPHASE-ONE-FINDINGS\\n');
    if (process.env.FAKE_REPORT !== 'uncommitted') { git('add', '${REPORT}'); git('commit', '-q', '-m', 'report'); }
    if (process.env.FAKE_REPORT === 'dirty') writeFileSync('${REPORT}', '# Report\\n\\nedited after the commit\\n');
    out({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write', input: { file_path: join(process.cwd(), '${REPORT}') } }] } });
    out({ type: 'assistant', message: { content: [{ type: 'text', text: 'Outcome: ' + (process.env.FAKE_OUTCOME || 'hard-stop') }] } });
} else if (n <= Number(process.env.FAKE_CEILINGS || 0)) {
    out({ type: 'assistant', message: { id: 'm' + n, usage: { input_tokens: 250001 }, content: [{ type: 'text', text: 'Outcome: hard-stop' }] } });
    const at = new Date().toISOString();
    writeFileSync(join(lane, 'ceiling-stop.json'), JSON.stringify({ schema: 1, session, logFrom: Number(process.env.JJODEL_LANE_LOG_FROM), context: 250001, at }));
    const head = git('rev-parse', 'HEAD');
    const windows = process.env.FAKE_NO_WINDOWS ? '' : '## Read windows\\n\\n- prompt.md lines 1-9 blob ' + git('hash-object', 'prompt.md') + '\\n\\n';
    writeFileSync(join(lane, 'handoff.md'), 'Session: ' + session + '\\nHead: ' + head + '\\nBase: ' + head + '\\nContinuation: context-ceiling\\n\\n' + windows +
        ['Task', 'Scope', 'Decisions taken', 'Evidence', 'Current diff', 'Remaining checks'].map((s) => '## ' + s + '\\n\\nVerified ' + s + ' of ' + session + '.\\n').join('\\n'));
    writeFileSync(join(lane, 'handoff.diff'), git('diff', '--binary', head));
} else {
    out({ type: 'assistant', message: { content: [{ type: 'text', text: 'Outcome: ' + (process.env.FAKE_OUTCOME || 'done') }] } });
}
out({ type: 'result', result: 'end' });
`;

const dirs: string[] = [];
afterAll(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

interface Lab { home: string; worktree: string; state: string; lanes: string; env: Record<string, string> }

function lab(extra: Record<string, string> = {}): Lab {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-ceilings-')));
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
    const env = { HOME: home, PATH: `${bin}:/usr/bin:/bin`, FAKE_STATE: state, LANE_RUN_LOADAVG: '0', ...extra };
    return { home, worktree, state, lanes: join(home, '.jjodel-lanes'), env };
}

function laneRun(l: Lab, args: string[], env: Record<string, string> = {}) {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: l.home, env: { ...l.env, ...env }, encoding: 'utf8', timeout: 30000 });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

const dir = (l: Lab) => join(l.lanes, ID);
const callCount = (l: Lab) => readdirSync(l.state).filter((n) => /^call-\d+\.json$/.test(n)).length;
const call = (l: Lab, n: number) => JSON.parse(readFileSync(join(l.state, 'call-' + n + '.json'), 'utf8')) as { args: string[]; stdin: string };
const runs = (l: Lab) => readFileSync(join(dir(l), 'runs.jsonl'), 'utf8').trim().split('\n').map((x) => JSON.parse(x));

function until(check: () => boolean, ms = 20000): boolean {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        if (check()) return true;
        spawnSync('/bin/sleep', ['0.1']);
    }
    return check();
}

/** The lane has exited and no after-exit is pending: the chain of runs has settled. */
const settled = (l: Lab) => existsSync(join(dir(l), 'exit.txt')) && !existsSync(join(dir(l), 'after-exit.pending'));
function start(l: Lab) {
    const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
    expect(r.status, r.stderr).toBe(0);
}

describe('RC-60 lever 2: a ceiling continues without the chat', () => {
    test('kills "the wrapper hands nothing to after-exit": a ceiling stop starts the fresh session with no wait and no resume', () => {
        const l = lab({ FAKE_CEILINGS: '1' });
        start(l);
        expect(until(() => callCount(l) === 2 && settled(l))).toBe(true);
        expect(readFileSync(join(dir(l), 'session.txt'), 'utf8').trim()).toBe('sess-2');
        const r = runs(l);
        expect(r).toHaveLength(2);
        expect(r[1]).toMatchObject({ kind: 'fresh', previousSession: 'sess-1', reason: 'context-ceiling continuation', trigger: 'after-exit' });
        expect(call(l, 2).args).not.toContain('--resume');
        expect(laneRun(l, ['status', ID]).stdout).toContain('outcome: Outcome: done');
    });

    test('kills "the cap is dropped" and "the cap is off by one": three continuations run, the fourth ceiling exits blocked', () => {
        const l = lab({ FAKE_CEILINGS: '5' });
        start(l);
        expect(until(() => existsSync(join(dir(l), 'ceiling-blocked.json')) && settled(l), 40000)).toBe(true);
        spawnSync('/bin/sleep', ['0.5']);
        expect(callCount(l)).toBe(4);
        expect(runs(l).filter((x) => x.reason === 'context-ceiling continuation')).toHaveLength(3);
        const s = laneRun(l, ['status', ID]).stdout;
        expect(s).toMatch(/^outcome: Outcome: blocked/m);
        expect(s).toContain('RC-60');
        // A manual fresh continuation is refused past the cap too.
        expect(laneRun(l, ['resume', '--fresh', ID]).stderr).toContain('3 fresh continuations');
        expect(callCount(l)).toBe(4);
    });

    test('kills "LANE_RUN_AFTER_EXIT=0 is ignored": with the switch off the lane stays at its hard stop', () => {
        const l = lab({ FAKE_CEILINGS: '1', LANE_RUN_AFTER_EXIT: '0' });
        start(l);
        expect(until(() => settled(l))).toBe(true);
        spawnSync('/bin/sleep', ['1']);
        expect(callCount(l)).toBe(1);
        expect(laneRun(l, ['status', ID]).stdout).toContain('outcome: Outcome: hard-stop');
    });

    test('kills "wait ignores the pending marker": a wait returns once the continuation ran, not at the hard stop', () => {
        const l = lab({ FAKE_CEILINGS: '1' });
        start(l);
        const r = laneRun(l, ['wait', ID, '--max', '25']);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('outcome: Outcome: done');
        expect(r.stdout).toContain('session: sess-2');
    });

    test('kills "a stale pending marker keeps the lane live": a marker older than a fresh launch wait is ignored', () => {
        const l = lab();
        start(l);
        expect(until(() => settled(l))).toBe(true);
        const marker = join(dir(l), 'after-exit.pending');
        writeFileSync(marker, '');
        const old = new Date(Date.now() - 10 * 60000);
        utimesSync(marker, old, old);
        const r = laneRun(l, ['wait', ID, '--max', '2']);
        expect(r.stdout).not.toContain('timeout');
        rmSync(marker);
    });
});

describe('RC-60 lever 3: handoffs name the read windows', () => {
    test('kills "the Read windows section is optional": a ceiling handoff without it is refused with the reason, and nothing launches', () => {
        const l = lab({ FAKE_CEILINGS: '1', FAKE_NO_WINDOWS: '1' });
        start(l);
        expect(until(() => existsSync(join(dir(l), 'continuation-refused.json')) && settled(l))).toBe(true);
        expect(callCount(l)).toBe(1);
        const refused = JSON.parse(readFileSync(join(dir(l), 'continuation-refused.json'), 'utf8'));
        expect(refused.reason).toContain('Read windows');
        const h = laneRun(l, ['handoff', ID]);
        expect(h.status).not.toBe(0);
        expect(h.stderr).toContain('nonempty section: Read windows');
        expect(laneRun(l, ['status', ID]).stdout).toContain('outcome: Outcome: hard-stop');
    });

    test('kills "the blob is not checked" and "the line form is not checked": a stale blob and a malformed line refuse the seal', () => {
        const l = lab({ FAKE_CEILINGS: '1', LANE_RUN_AFTER_EXIT: '0' });
        start(l);
        expect(until(() => settled(l))).toBe(true);
        const md = join(dir(l), 'handoff.md');
        const good = readFileSync(md, 'utf8');
        writeFileSync(md, good.replace(/blob [0-9a-f]{40}/, 'blob ' + '0'.repeat(40)));
        expect(laneRun(l, ['handoff', ID]).stderr).toContain('blob is stale for prompt.md');
        writeFileSync(md, good.replace(/- prompt\.md lines 1-9/, '- prompt.md 1-9'));
        expect(laneRun(l, ['handoff', ID]).stderr).toContain('Read windows line is not');
        writeFileSync(md, good.replace(/- prompt\.md lines 1-9 blob [0-9a-f]{40}/, 'none: only docs remain'));
        expect(laneRun(l, ['handoff', ID]).status).toBe(0);
        writeFileSync(md, good);
        expect(laneRun(l, ['handoff', ID]).status).toBe(0);
    });

    test('kills "the fresh input does not point at the windows": the continuation reads the windows, not whole files', () => {
        const l = lab({ FAKE_CEILINGS: '1' });
        start(l);
        expect(until(() => callCount(l) === 2 && settled(l))).toBe(true);
        const stdin = call(l, 2).stdin;
        expect(stdin).toMatch(/- prompt\.md lines 1-9 blob [0-9a-f]{40}/);
        expect(stdin).toContain('Read windows (RC-60): read the windows the handoff lists with Read offset and limit, not the whole files');
    });
});

describe('RC-60 lever 6: Phase 2 starts fresh', () => {
    test('kills "Phase 2 resumes the discovery session": the input is the prompt, the committed report and the Phase 2 message', () => {
        const l = lab({ FAKE_REPORT: 'committed' });
        start(l);
        expect(until(() => settled(l))).toBe(true);
        const r = laneRun(l, ['resume', ID, '--text', 'PHASE-TWO-MESSAGE: implement']);
        expect(r.status, r.stderr).toBe(0);
        expect(until(() => callCount(l) === 2 && settled(l))).toBe(true);
        const c = call(l, 2);
        expect(c.args).not.toContain('--resume');
        expect(c.args).toContain('fixture-model');
        expect(c.stdin).toContain('Prompt-ID: ' + ID);
        expect(c.stdin).toContain('PHASE-ONE-FINDINGS');
        expect(c.stdin).toContain('PHASE-TWO-MESSAGE');
        expect(readFileSync(join(dir(l), 'session.txt'), 'utf8').trim()).toBe('sess-2');
        expect(runs(l)[1]).toMatchObject({ kind: 'fresh', previousSession: 'sess-1' });
        expect(runs(l)[1].reason).toContain('phase 2 fresh');
    });

    test('kills "a GO starts fresh too": go after the Phase 1 stop keeps the session', () => {
        const l = lab({ FAKE_REPORT: 'committed' });
        start(l);
        expect(until(() => settled(l))).toBe(true);
        expect(laneRun(l, ['go', ID, '--smoke', 'checked']).status).toBe(0);
        expect(until(() => callCount(l) === 2 && settled(l))).toBe(true);
        expect(call(l, 2).args).toEqual(expect.arrayContaining(['--resume', 'sess-1']));
    });

    test('kills "any stop starts fresh", "an uncommitted report counts", "a dirty report counts": those resume the same session', () => {
        for (const extra of [
            { FAKE_OUTCOME: 'hard-stop' },
            { FAKE_REPORT: 'uncommitted' },
            { FAKE_REPORT: 'dirty' },
            { FAKE_REPORT: 'committed', FAKE_OUTCOME: 'question' },
        ] as Record<string, string>[]) {
            const l = lab(extra);
            start(l);
            expect(until(() => settled(l))).toBe(true);
            expect(laneRun(l, ['resume', ID, '--text', 'next']).status).toBe(0);
            expect(until(() => callCount(l) === 2 && settled(l))).toBe(true);
            expect(call(l, 2).args, JSON.stringify(extra)).toEqual(expect.arrayContaining(['--resume', 'sess-1']));
        }
    });
});
