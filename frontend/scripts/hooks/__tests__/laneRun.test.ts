import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, chmodSync, realpathSync, rmSync, symlinkSync, unlinkSync, utimesSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { createServer, type Server } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// lane-run.mjs run as a child process, the way the chat runs it (P11), against a
// fake `claude`: a shell script that records how it was called and prints a
// stream-json session. A test name states the mutation of the script that turns
// it red (CLAUDE.md 5); the bench that established it is in the commit message.
//
// LANE_RUN points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');

const ID = 'P-2026-09-26-1640';
const SESSION = '467dcf71-a51c-4c15-a72b-c459bd6fa05c';
const PROMPT = `# Prompt: a lane\n\nPrompt-ID: ${ID}\nChat: C-2026-09-25-1353\nLane: fast\nStatus: da eseguire\n\n## COSA\n\nDo the thing.\n`;

// RC-20 (CLAUDE.md 21.2, docs/PROTOCOL.md P16): the closing reminder lane-run
// appends to every text it sends a lane on stdin (prompt.md, this test's mirror
// of the constant lane-run.mjs keeps module-private).
const REMINDER_LINE = 'Close your final message (hard stop, question, closing report) with one line `Outcome: done | hard-stop | question | blocked`';
const CLOSE_REMINDER =
    '---\n' +
    `${REMINDER_LINE}: exactly one of those four words, nothing else on that line (RC-20). A question with a recommendation also carries one line \`Recommended: <one line>\` (RC-21). The \`**Outcome**\` field of a log entry is not this line.\n`;

// AM-5 (P-2026-10-18-1205): the two blocks start injects after the prompt, here for a
// worktree with no docs/decisions.md and a prompt with no Depends: and no Front:.
const noInjection = (worktree: string) =>
    '## Decisions in scope (injected by lane-run, AM-5)\n\nnone: no docs/decisions.md in ' + worktree + '\n\n' +
    '## Log entries in scope (injected by lane-run, AM-5)\n\nnone: the prompt names no `Depends:` Prompt-ID and no `Front:`\n';

const FAKE_CLAUDE = `#!/bin/sh
{
  echo "--- call"
  echo "cwd=$(pwd -P)"
  echo "path=$PATH"
  echo "goahead=\${JJODEL_CRITICAL_ZONE_GOAHEAD-unset}"
  echo "ghtoken=\${GH_TOKEN-unset}"
  echo "githubtoken=\${GITHUB_TOKEN-unset}"
  echo "ghconfig=\${GH_CONFIG_DIR-unset}"
  echo "lanelog=\${JJODEL_LANE_LOG-unset}"
  echo "logfrom=\${JJODEL_LANE_LOG_FROM-unset}"
  for a in "$@"; do echo "arg=$a"; done
  echo "stdin=$(cat | tr '\\n' ' ')"
} >> "$FAKE_STATE/calls.txt"
if [ "$FAKE_MODE" = "noid" ]; then
  echo "Error: When using --print, --output-format=stream-json requires --verbose" >&2
  exit 1
fi
echo '{"type":"system","subtype":"commands_changed","session_id":"'"$FAKE_SESSION"'"}'
echo '{"type":"system","subtype":"init","session_id":"'"$FAKE_SESSION"'"}'
if [ -n "$FAKE_EVENTS" ]; then cat "$FAKE_EVENTS"; fi
if [ -n "$FAKE_AFTER" ]; then "$FAKE_AFTER"; fi
if [ -n "$FAKE_HOLD" ]; then
  n=0
  while [ ! -f "$FAKE_HOLD" ] && [ $n -lt 300 ]; do sleep 0.1; n=$((n+1)); done
fi
exit \${FAKE_EXIT:-0}
`;

const dirs: string[] = [];
afterAll(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

interface Lab {
    home: string;
    worktree: string;
    state: string;
    bin: string;
    lanes: string;
    env: Record<string, string>;
}

/** A HOME, a worktree, a fake claude on the PATH (or in ~/.local/bin), and the fake's state folder. */
function lab(opts: { claudeIn?: 'path' | 'home' } = {}): Lab {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-run-')));
    dirs.push(root);
    const home = join(root, 'home');
    const worktree = join(root, 'worktree');
    const state = join(root, 'state');
    const bin = join(root, 'bin');
    for (const d of [home, worktree, state, bin]) mkdirSync(d, { recursive: true });
    const where = opts.claudeIn === 'home' ? join(home, '.local', 'bin') : bin;
    mkdirSync(where, { recursive: true });
    writeFileSync(join(where, 'claude'), FAKE_CLAUDE);
    chmodSync(join(where, 'claude'), 0o755);
    writeFileSync(join(worktree, 'prompt.md'), PROMPT);
    const env: Record<string, string> = {
        HOME: home,
        PATH: `${bin}:/usr/bin:/bin`,
        FAKE_STATE: state,
        FAKE_SESSION: SESSION,
        // RC-57: start defers above a load of 20; the real load never defers a test lab.
        LANE_RUN_LOADAVG: '0',
    };
    return { home, worktree, state, bin, lanes: join(home, '.jjodel-lanes'), env };
}

function laneRun(l: Lab, args: string[], opts: { env?: Record<string, string>; cwd?: string; input?: string } = {}) {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], {
        cwd: opts.cwd ?? l.home,
        env: { ...l.env, ...opts.env },
        encoding: 'utf8',
        timeout: 20000,
        input: opts.input,
    });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

/** The calls the fake claude recorded, one object per invocation. */
function calls(l: Lab) {
    const file = join(l.state, 'calls.txt');
    if (!existsSync(file)) return [];
    return readFileSync(file, 'utf8')
        .split('--- call\n')
        .filter((c) => c.trim() !== '')
        .map((c) => {
            const lines = c.trimEnd().split('\n');
            const one = (k: string) => (lines.find((x) => x.startsWith(k + '=')) ?? '').slice(k.length + 1);
            return {
                cwd: one('cwd'),
                path: one('path'),
                args: lines.filter((x) => x.startsWith('arg=')).map((x) => x.slice(4)),
                stdin: one('stdin'),
                goahead: one('goahead'),
                ghtoken: one('ghtoken'),
                githubtoken: one('githubtoken'),
                ghconfig: one('ghconfig'),
                lanelog: one('lanelog'),
                logfrom: one('logfrom'),
            };
        });
}

function waitFor(file: string, ms = 10000): boolean {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        if (existsSync(file)) return true;
        spawnSync('/bin/sleep', ['0.05']);
    }
    return existsSync(file);
}

const laneDir = (l: Lab, id = ID) => join(l.lanes, id);

function assistant(text: string) {
    return JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] }, session_id: SESSION });
}

describe('fresh continuation', () => {
    const NEW_SESSION = 'fresh-session-2';
    function stopped() {
        const l = lab();
        const git = (...args: string[]) => {
            const r = spawnSync('git', args, { cwd: l.worktree, encoding: 'utf8' });
            expect(r.status, r.stderr).toBe(0);
        };
        git('init'); git('config', 'user.name', 'Harness Test'); git('config', 'user.email', 'harness@example.test');
        git('add', 'prompt.md'); git('commit', '-m', 'fixture');
        const eventFile = join(l.state, 'events.jsonl');
        writeFileSync(eventFile, [
            { type: 'system', subtype: 'init', session_id: SESSION, model: 'fixture-model' },
            { type: 'assistant', session_id: SESSION, message: { id: 'old-call', model: 'fixture-model', usage: { input_tokens: 250001 }, content: [{ type: 'text', text: 'Outcome: hard-stop' }] } },
            { type: 'result', session_id: SESSION, result: 'Outcome: hard-stop', duration_ms: 100 },
        ].map(e => JSON.stringify(e)).join('\n') + '\n');
        const r = laneRun(l, ['start', l.worktree, 'prompt.md', '--objective', 'test-objective', '--auto'], { env: { FAKE_EVENTS: eventFile } });
        expect(r.status, r.stderr).toBe(0);
        const dir = laneDir(l);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        const hook = resolve(HERE, '..', 'context-ceiling.mjs');
        const h = spawnSync(process.execPath, [hook], { encoding: 'utf8', input: JSON.stringify({ session_id: SESSION, cwd: l.worktree, tool_name: 'Bash', tool_input: { command: 'ls' } }),
            env: { ...process.env, JJODEL_LANE_LOG: join(dir, 'log.jsonl'), JJODEL_LANE_LOG_FROM: '0', JJODEL_LANES_DIR: l.lanes, JJODEL_CONTEXT_SOFT: '', JJODEL_CONTEXT_HARD: '' } });
        expect(h.status, h.stderr).toBe(0);
        expect(JSON.parse(h.stdout).hookSpecificOutput.permissionDecision).toBe('deny');
        const blob = spawnSync('git', ['hash-object', 'prompt.md'], { cwd: l.worktree, encoding: 'utf8' }).stdout.trim();
        writeFileSync(join(dir, 'handoff.md'), 'Continuation: context-ceiling\n\n## Read windows\n\n- prompt.md lines 1-9 blob ' + blob + '\n\n' +
            ['Task', 'Scope', 'Decisions taken', 'Evidence', 'Current diff', 'Remaining checks'].map(s => '## ' + s + '\n\nVerified ' + s + '.\n').join('\n'));
        writeFileSync(join(dir, 'handoff.diff'), '');
        const sealed = laneRun(l, ['handoff', ID]);
        expect(sealed.status, sealed.stderr).toBe(0);
        return l;
    }
    function newEvents(l: Lab, outcome = 'done') {
        const file = join(l.state, 'new.jsonl');
        writeFileSync(file, [
            { type: 'system', subtype: 'init', session_id: NEW_SESSION, model: 'fixture-model' },
            { type: 'assistant', session_id: NEW_SESSION, message: { content: [{ type: 'text', text: 'Outcome: ' + outcome }] } },
            { type: 'result', session_id: NEW_SESSION, result: 'Outcome: ' + outcome },
        ].map(e => JSON.stringify(e)).join('\n') + '\n');
        return { FAKE_SESSION: NEW_SESSION, FAKE_EVENTS: file };
    }

    test('fresh launch drops --resume, retains model/effort/auto restrictions, links its objective and preserves history', () => {
        const l = stopped();
        const dir = laneDir(l);
        const before = readFileSync(join(dir, 'log.jsonl'), 'utf8');
        const r = laneRun(l, ['resume', '--fresh', ID], { env: newEvents(l) });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(dir, 'session.txt'), 'utf8').trim()).toBe(NEW_SESSION);
        const c = calls(l)[1];
        expect(c.args).not.toContain('--resume');
        expect(c.args).toContain('fixture-model');
        expect(c.args).toContain('--strict-mcp-config');
        expect(c.args).toContain('high');
        expect(c.goahead).toBe('unset');
        expect(c.ghtoken).toBe('unset');
        expect(c.logfrom).toBe(String(Buffer.byteLength(before)));
        expect(c.lanelog).toBe(join(dir, 'log.jsonl'));
        expect(c.stdin).toContain('Verified Remaining checks');
        expect(readFileSync(join(dir, 'log.jsonl'), 'utf8').startsWith(before)).toBe(true);
        const runs = readFileSync(join(dir, 'runs.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
        expect(runs[0].session).toBe(SESSION);
        expect(runs[1]).toMatchObject({ kind: 'fresh', previousSession: SESSION, requestedModel: 'fixture-model', objective: 'test-objective' });
    });

    test('plain resume refuses the exhausted session; changed handoff and changed worktree refuse fresh launch', () => {
        const l = stopped();
        expect(laneRun(l, ['resume', ID, '--text', 'continue']).stderr).toContain('context ceiling');
        const file = join(laneDir(l), 'handoff.md');
        const before = readFileSync(file, 'utf8');
        writeFileSync(file, before + '\nChanged');
        expect(laneRun(l, ['resume', '--fresh', ID]).stderr).toContain('seal is stale');
        writeFileSync(file, before);
        writeFileSync(join(l.worktree, 'untracked.txt'), 'external work');
        expect(laneRun(l, ['resume', '--fresh', ID]).stderr).toContain('seal is stale');
        expect(calls(l)).toHaveLength(1);
    });

    test('generic hard stops and questions do not continue; a missing section cannot be sealed', () => {
        const l = stopped();
        const dir = laneDir(l);
        const md = join(dir, 'handoff.md');
        const complete = readFileSync(md, 'utf8');
        writeFileSync(md, complete.replace('Continuation: context-ceiling', 'Continuation: approval-required'));
        expect(laneRun(l, ['handoff', ID]).status).toBe(0);
        expect(laneRun(l, ['wait', ID, '--continue-on-ceiling', '--max', '0']).stderr).toContain('approval stop');
        writeFileSync(join(dir, 'handoff.md'), '## Task\nOnly one section.');
        expect(laneRun(l, ['handoff', ID]).stderr).toContain('section');
        rmSync(join(dir, 'ceiling-stop.json'));
        expect(laneRun(l, ['wait', ID, '--continue-on-ceiling', '--max', '0']).status).toBe(0);
        expect(laneRun(l, ['resume', '--fresh', ID]).stderr).toContain('requires a context-ceiling');
        expect(calls(l)).toHaveLength(1);
    });

    test('failed startup retains the old pointer, refuses plain resume, and permits an explicit fresh retry', () => {
        const l = stopped();
        const dir = laneDir(l);
        const r = laneRun(l, ['resume', '--fresh', ID], { env: { FAKE_MODE: 'noid' } });
        expect(r.status).toBe(1);
        expect(readFileSync(join(dir, 'session.txt'), 'utf8').trim()).toBe(SESSION);
        expect(existsSync(join(dir, 'fresh-pending.json'))).toBe(true);
        expect(laneRun(l, ['resume', ID, '--text', 'retry']).stderr).toContain('pending');
        const retry = laneRun(l, ['resume', '--fresh', ID], { env: newEvents(l) });
        expect(retry.status, retry.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(dir, 'session.txt'), 'utf8').trim()).toBe(NEW_SESSION);
        expect(existsSync(join(dir, 'fresh-pending.json'))).toBe(false);
    });

    test('opt-in wait continues once; a held transition lock prevents a second launcher', () => {
        const l = stopped();
        const dir = laneDir(l);
        const lock = join(dir, 'continuation.lock');
        mkdirSync(lock);
        expect(laneRun(l, ['wait', ID, '--continue-on-ceiling', '--max', '0']).stderr).toContain('busy');
        expect(calls(l)).toHaveLength(1);
        rmSync(lock, { recursive: true });
        // The fresh process also reaches a ceiling and supplies a valid new seal. Removing the one-continuation
        // guard would launch a third provider process, even though that fake would then reuse its session ID.
        const after = join(l.state, 'after.mjs');
        writeFileSync(after, '#!' + process.execPath + '\n' + `
import {readFileSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
const dir=dirname(process.env.JJODEL_LANE_LOG);
const end=Date.now()+5000;
while(readFileSync(join(dir,'session.txt'),'utf8').trim()!==process.env.FAKE_SESSION && Date.now()<end) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,10);
}
const seal=JSON.parse(readFileSync(join(dir,'handoff-state.json'),'utf8'));
seal.session=process.env.FAKE_SESSION; seal.logFrom=Number(process.env.JJODEL_LANE_LOG_FROM);
writeFileSync(join(dir,'handoff-state.json'),JSON.stringify(seal));
writeFileSync(join(dir,'ceiling-stop.json'),JSON.stringify({schema:1,session:seal.session,logFrom:seal.logFrom,context:250001,at:new Date().toISOString()}));
`);
        chmodSync(after, 0o755);
        // The wait's own guard is the subject: the wrapper's after-exit continuation (RC-60) is off for this launch.
        const r = laneRun(l, ['wait', ID, '--continue-on-ceiling', '--max', '4'], { env: { ...newEvents(l, 'hard-stop'), FAKE_AFTER: after, LANE_RUN_AFTER_EXIT: '0' } });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        expect(calls(l)).toHaveLength(2);
    });

    test('an attributed current handoff can be sealed automatically, but untracked state outside the tree requires review', () => {
        const l = stopped();
        const dir = laneDir(l);
        rmSync(join(dir, 'handoff-state.json'));
        const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: l.worktree, encoding: 'utf8' }).stdout.trim();
        const md = join(dir, 'handoff.md');
        writeFileSync(md, 'Session: ' + SESSION + '\nHead: ' + head + '\nBase: ' + head + '\n\n' + readFileSync(md, 'utf8'));
        symlinkSync(l.state, join(l.worktree, 'external'));
        const refused = laneRun(l, ['wait', ID, '--continue-on-ceiling', '--max', '0']).stderr;
        expect(refused).toContain('untracked (external (symlink to');
        expect(refused).toContain('outside the tree');
        expect(calls(l)).toHaveLength(1);
        rmSync(join(l.worktree, 'external'));
        const r = laneRun(l, ['wait', ID, '--continue-on-ceiling', '--max', '0'], { env: newEvents(l) });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        expect(calls(l)).toHaveLength(2);
    });

    test('two real concurrent waiters launch at most one fresh process', async () => {
        const l = stopped();
        const release = join(l.state, 'release');
        const env = { ...l.env, ...newEvents(l), FAKE_HOLD: release };
        const wait = () => new Promise<number | null>((resolve, reject) => {
            const child = spawn(process.execPath, [SCRIPT, 'wait', ID, '--continue-on-ceiling', '--max', '1'], { cwd: l.home, env, stdio: 'ignore' });
            child.on('error', reject); child.on('exit', resolve);
        });
        try {
            const codes = await Promise.all([wait(), wait()]);
            expect(codes.some(c => c === 0)).toBe(true);
            expect(calls(l)).toHaveLength(2);
        } finally {
            writeFileSync(release, '');
            expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        }
    });

    test('a missing handoff becomes an incomplete recovery note, never an unattended restart', () => {
        const l = stopped();
        const dir = laneDir(l);
        const md = join(dir, 'handoff.md');
        rmSync(md); rmSync(join(dir, 'handoff-state.json'));
        const r = laneRun(l, ['handoff', ID]);
        expect(r.status).toBe(2);
        expect(readFileSync(md, 'utf8')).toContain('MECHANICAL-INCOMPLETE');
        expect(laneRun(l, ['resume', '--fresh', ID]).stderr).toContain('incomplete');
        writeFileSync(md, readFileSync(md, 'utf8').replace('# MECHANICAL-INCOMPLETE', 'Continuation: context-ceiling'));
        expect(laneRun(l, ['handoff', ID]).status).toBe(0);
        expect(laneRun(l, ['wait', ID, '--continue-on-ceiling', '--max', '0']).stderr).toContain('unknown sections');
        expect(calls(l)).toHaveLength(1);
    });
});

// ── start ────────────────────────────────────────────────────────────────────

describe('lane-run start', () => {
    test('kills "no lane directory, no session.txt, no printed log path": start creates ~/.jjodel-lanes/<ID>/ and records the session of the first event', () => {
        const l = lab();
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        const dir = laneDir(l);
        expect(existsSync(dir)).toBe(true);
        expect(r.stdout).toContain(`log: ${join(dir, 'log.jsonl')}`);
        expect(r.stdout).toContain(`session: ${SESSION}`);
        expect(readFileSync(join(dir, 'session.txt'), 'utf8').trim()).toBe(SESSION);
        expect(readFileSync(join(dir, 'worktree.txt'), 'utf8').trim()).toBe(l.worktree);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
    });

    test('kills "a flag dropped, the wrong cwd, the prompt not on stdin, the own node not first on PATH": the call claude receives', () => {
        const l = lab();
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        const [c] = calls(l);
        expect(c.args).toEqual(['-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'bypassPermissions', '--effort', 'high']);
        expect(c.cwd).toBe(l.worktree);
        expect(c.stdin).toContain(`Prompt-ID: ${ID}`);
        // The engine of the tree (P-2026-12-13-1301), recorded in engine.txt, not the node that ran the suite.
        const engine = /\((\/[^)]+)\)/.exec(readFileSync(join(laneDir(l), 'engine.txt'), 'utf8'));
        expect(engine).not.toBeNull();
        expect(c.path.split(':')[0]).toBe(dirname(engine![1]));
    });

    test('kills "go-ahead not passed", "go-ahead passed by default": without the flag the child has no JJODEL_CRITICAL_ZONE_GOAHEAD, with it the variable is the Prompt-ID and goahead.txt records it', () => {
        const l = lab();
        const r0 = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r0.status, r0.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        expect(calls(l)[0].goahead).toBe('unset');
        const l2 = lab();
        const r = laneRun(l2, ['start', l2.worktree, 'prompt.md', '--critical-zone-goahead', ID]);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l2), 'exit.txt'))).toBe(true);
        expect(calls(l2)[0].goahead).toBe(ID);
        expect(readFileSync(join(laneDir(l2), 'goahead.txt'), 'utf8').trim()).toBe(ID);
    });

    test('kills "any Prompt-ID accepted as go-ahead": the flag with another lane\'s Prompt-ID is refused before anything runs', () => {
        const l = lab();
        const r = laneRun(l, ['start', l.worktree, 'prompt.md', '--critical-zone-goahead', 'P-2026-09-27-0035']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('not the Prompt-ID of this lane');
        expect(calls(l)).toEqual([]);
    });

    test('kills "the Prompt-ID guard", "a Prompt-ID in the body counts": a header with no Prompt-ID is refused before anything runs, the exact line in the body notwithstanding', () => {
        const l = lab();
        // The body holds the exact header line: only the header counts.
        writeFileSync(join(l.worktree, 'bare.md'), `# Prompt: no id\n\n## COSA\n\nPrompt-ID: ${ID}\n`);
        const r = laneRun(l, ['start', l.worktree, 'bare.md']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('Prompt-ID');
        expect(existsSync(l.lanes)).toBe(false);
        expect(calls(l)).toEqual([]);
    });

    test('kills "the Prompt-ID guard": a Prompt-ID line with trailing text in the body is not a header either', () => {
        const l = lab();
        // The round-1 fixture of the bench: M12 alone survives it, since the trailing text already fails the line.
        writeFileSync(join(l.worktree, 'bare.md'), `# Prompt: no id\n\n## COSA\n\nPrompt-ID: ${ID} quoted in the body does not count.\n`);
        const r = laneRun(l, ['start', l.worktree, 'bare.md']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('Prompt-ID');
        expect(existsSync(l.lanes)).toBe(false);
        expect(calls(l)).toEqual([]);
    });

    test('kills "start over a started lane": a second start of the same Prompt-ID is refused and claude is not called again', () => {
        const l = lab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md']).status).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('resume');
        expect(calls(l)).toHaveLength(1);
    });

    test('kills "no fallback to ~/.local/bin/claude": with no claude on the PATH, the one in ~/.local/bin runs', () => {
        const l = lab({ claudeIn: 'home' });
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain(`session: ${SESSION}`);
        expect(calls(l)).toHaveLength(1);
    });

    test('kills "wait forever on a dead session": a claude that exits with no session event fails the start and shows its stderr', () => {
        const l = lab();
        const r = laneRun(l, ['start', l.worktree, 'prompt.md'], { env: { FAKE_MODE: 'noid' } });
        expect(r.status).toBe(1);
        expect(r.stderr).toContain('requires --verbose');
        expect(existsSync(join(laneDir(l), 'session.txt'))).toBe(false);
    });
});

// ── resume ───────────────────────────────────────────────────────────────────

describe('lane-run resume', () => {
    test('kills "resume without session.txt": a lane that was never started is refused and claude is not called', () => {
        const l = lab();
        writeFileSync(join(l.home, 'go.md'), `[${ID}] GO`);
        const r = laneRun(l, ['resume', ID, join(l.home, 'go.md')]);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('session.txt');
        expect(calls(l)).toEqual([]);
    });

    test('kills "resume without worktree.txt": a lane directory with a session but no recorded worktree is refused', () => {
        const l = lab();
        mkdirSync(laneDir(l), { recursive: true });
        writeFileSync(join(laneDir(l), 'session.txt'), SESSION + '\n');
        writeFileSync(join(l.home, 'go.md'), `[${ID}] GO`);
        const r = laneRun(l, ['resume', ID, join(l.home, 'go.md')]);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('worktree.txt');
        expect(calls(l)).toEqual([]);
    });

    test('kills "a Prompt-ID used as a path": an argument that is not P-YYYY-MM-DD-HHmm is refused, even where it names a lane-shaped folder', () => {
        const l = lab();
        // ../x from ~/.jjodel-lanes is ~/x: a folder that would pass every other check.
        mkdirSync(join(l.home, 'x'), { recursive: true });
        writeFileSync(join(l.home, 'x', 'session.txt'), SESSION + '\n');
        writeFileSync(join(l.home, 'x', 'worktree.txt'), l.worktree + '\n');
        writeFileSync(join(l.home, 'go.md'), `[${ID}] GO`);
        const r = laneRun(l, ['resume', '../x', join(l.home, 'go.md')]);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('Prompt-ID');
        expect(calls(l)).toEqual([]);
    });

    test('kills "resume in the caller\'s cwd", "no --resume", "log truncated": resume runs in the recorded worktree, called from elsewhere, and appends', () => {
        const l = lab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md']).status).toBe(0);
        const dir = laneDir(l);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        const before = readFileSync(join(dir, 'log.jsonl'), 'utf8');
        writeFileSync(join(l.home, 'go.md'), `[${ID}] GO Phase 2`);
        const r = laneRun(l, ['resume', ID, 'go.md'], { cwd: l.home });
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain(`session: ${SESSION}`);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        const c = calls(l)[1];
        expect(c.args).toEqual(['-p', '--resume', SESSION, '--output-format', 'stream-json', '--verbose', '--permission-mode', 'bypassPermissions', '--effort', 'high']);
        expect(c.cwd).toBe(l.worktree);
        expect(c.stdin).toContain('GO Phase 2');
        const after = readFileSync(join(dir, 'log.jsonl'), 'utf8');
        expect(after.startsWith(before)).toBe(true);
        expect(after.length).toBeGreaterThan(before.length);
    });

    test('kills "resume over a running session": a resume while the session still runs is refused', () => {
        const l = lab();
        const hold = join(l.state, 'release');
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env: { FAKE_HOLD: hold } }).status).toBe(0);
        writeFileSync(join(l.home, 'go.md'), `[${ID}] GO`);
        const r = laneRun(l, ['resume', ID, join(l.home, 'go.md')]);
        writeFileSync(hold, '');
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('running');
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        expect(calls(l)).toHaveLength(1);
    });
});

// ── the inputs of a lane ─────────────────────────────────────────────────────

describe('lane-run keeps a copy of every input', () => {
    const inputs = (dir: string) => readdirSync(dir).filter((n) => n.startsWith('input-')).sort();

    test('kills "the prompt not kept", "a message file not kept", "an inline message not kept", "a link instead of a copy", "runs numbered apart": run <n> reads input-<n>.md, a verbatim copy made at launch', () => {
        const l = lab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md']).status).toBe(0);
        const dir = laneDir(l);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(dir, 'input-1.md'), 'utf8')).toBe(PROMPT + '\n' + noInjection(l.worktree) + '\n' + CLOSE_REMINDER);
        writeFileSync(join(l.home, 'go.md'), `[${ID}] GO from a file\n`);
        const r = laneRun(l, ['resume', ID, join(l.home, 'go.md')]);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        // The chat rewrites its message file for the next lane: the copy keeps what was sent.
        writeFileSync(join(l.home, 'go.md'), 'rewritten afterwards\n');
        expect(readFileSync(join(dir, 'input-2.md'), 'utf8')).toBe(`[${ID}] GO from a file\n` + '\n' + CLOSE_REMINDER);
        const t = laneRun(l, ['resume', ID, '--text', `[${ID}] GO inline`]);
        expect(t.status, t.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(dir, 'input-3.md'), 'utf8')).toBe(`[${ID}] GO inline\n` + '\n' + CLOSE_REMINDER);
        expect(readFileSync(join(dir, 'msg-1.md'), 'utf8')).toBe(`[${ID}] GO inline\n`);
        expect(inputs(dir)).toEqual(['input-1.md', 'input-2.md', 'input-3.md']);
    });

    test('kills "a refused run keeps an input": a resume refused over a running session copies nothing', () => {
        const l = lab();
        const hold = join(l.state, 'release');
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env: { FAKE_HOLD: hold } }).status).toBe(0);
        writeFileSync(join(l.home, 'go.md'), `[${ID}] GO`);
        const r = laneRun(l, ['resume', ID, join(l.home, 'go.md')]);
        writeFileSync(hold, '');
        expect(r.status).toBe(2);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        expect(inputs(laneDir(l))).toEqual(['input-1.md']);
    });
});

// ── status ───────────────────────────────────────────────────────────────────

describe('lane-run status', () => {
    test('kills "running reported as exited": a session still in flight is running, with no exit code', () => {
        const l = lab();
        const hold = join(l.state, 'release');
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env: { FAKE_HOLD: hold } }).status).toBe(0);
        const r = laneRun(l, ['status', ID]);
        writeFileSync(hold, '');
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('state: running');
        expect(r.stdout).toContain('exit: -');
        expect(r.stdout).toContain('limit 90 min');
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    });

    test('kills "exit code lost", "first Outcome instead of last", "Outcome read outside assistant text": exited with its code and the last Outcome line', () => {
        const l = lab();
        const events = join(l.state, 'events.jsonl');
        writeFileSync(
            events,
            [
                assistant('Phase 1 report.\nOutcome: question'),
                JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', content: 'Outcome: done' }] }, session_id: SESSION }),
                assistant('Closing report.\nOutcome: hard-stop\n'),
                JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'Outcome: done' }] }, session_id: SESSION }),
                JSON.stringify({ type: 'result', subtype: 'success', result: 'Outcome: blocked', session_id: SESSION }),
            ].join('\n') + '\n',
        );
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env: { FAKE_EVENTS: events, FAKE_EXIT: '3' } }).status).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        const r = laneRun(l, ['status', ID]);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('state: exited');
        expect(r.stdout).toContain('exit: 3');
        expect(r.stdout).toContain('outcome: Outcome: hard-stop');
    });

    test('kills "no Outcome reported as one": a log with no Outcome line says none', () => {
        const l = lab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md']).status).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        const r = laneRun(l, ['status', ID]);
        expect(r.stdout).toContain('outcome: none');
        expect(r.stdout).toContain('exit: 0');
    });

    test('kills "the time limit ignored", "--limit ignored": a running session past the limit is blocked', () => {
        const l = lab();
        const hold = join(l.state, 'release');
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env: { FAKE_HOLD: hold } }).status).toBe(0);
        spawnSync('/bin/sleep', ['0.05']);
        const r = laneRun(l, ['status', ID, '--limit', '0']);
        writeFileSync(hold, '');
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('state: blocked');
        expect(r.stdout).toContain('limit 0 min');
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    });

    test('kills "status of an unknown lane": a Prompt-ID never started exits 2', () => {
        const l = lab();
        const r = laneRun(l, ['status', ID]);
        expect(r.status).toBe(2);
    });
});

// ── resume with an inline message ────────────────────────────────────────────

describe('lane-run resume --text and -', () => {
    test('kills "--text not kept", "--text not on stdin", "message files overwritten": each inline message is written to msg-<n>.md before the run and reaches claude on stdin', () => {
        const l = lab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md']).status).toBe(0);
        const dir = laneDir(l);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        const r1 = laneRun(l, ['resume', ID, '--text', `[${ID}] GO inline one`]);
        expect(r1.status, r1.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        const r2 = laneRun(l, ['resume', ID, '--text', `[${ID}] GO inline two`]);
        expect(r2.status, r2.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(dir, 'msg-1.md'), 'utf8')).toBe(`[${ID}] GO inline one\n`);
        expect(readFileSync(join(dir, 'msg-2.md'), 'utf8')).toBe(`[${ID}] GO inline two\n`);
        const c = calls(l);
        expect(c[1].args).toEqual(['-p', '--resume', SESSION, '--output-format', 'stream-json', '--verbose', '--permission-mode', 'bypassPermissions', '--effort', 'high']);
        expect(c[1].stdin).toContain('GO inline one');
        expect(c[2].stdin).toContain('GO inline two');
        expect(c[1].cwd).toBe(l.worktree);
    });

    test('kills "the stdin form ignored": resume <Prompt-ID> - takes the message from stdin', () => {
        const l = lab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md']).status).toBe(0);
        const dir = laneDir(l);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        const r = laneRun(l, ['resume', ID, '-'], { input: `[${ID}] GO from stdin\n` });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(dir, 'msg-1.md'), 'utf8')).toBe(`[${ID}] GO from stdin\n`);
        expect(calls(l)[1].stdin).toContain('GO from stdin');
    });

    test('kills "a refused resume leaves a message behind", "an empty message accepted": an inline resume over a running session, or with no text, writes nothing and calls nothing', () => {
        const l = lab();
        const hold = join(l.state, 'release');
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env: { FAKE_HOLD: hold } }).status).toBe(0);
        const r = laneRun(l, ['resume', ID, '--text', `[${ID}] GO`]);
        writeFileSync(hold, '');
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('running');
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        expect(existsSync(join(laneDir(l), 'msg-1.md'))).toBe(false);
        const e = laneRun(l, ['resume', ID, '--text', '  ']);
        expect(e.status).toBe(2);
        expect(existsSync(join(laneDir(l), 'msg-1.md'))).toBe(false);
        expect(calls(l)).toHaveLength(1);
    });
});

// ── go ───────────────────────────────────────────────────────────────────────

const GO_REL = 'docs/prompts/claude_2026-09-26_1640_prompt_go.md';
const GO_PROMPT = `# Prompt: a lane

Prompt-ID: ${ID}
Chat: C-2026-09-25-1353
Lane: fast
Status: da eseguire

## COSA

Do the thing.

## COME

### The pieces

1. **Piece one.** Not a step.
2. **Piece two.** Not a step either.

### Steps

1. Read the file.
2. Commit the code, subject \`feat: x (${ID})\`.
   - with a nested line
3. The closure commit, then \`Outcome: done\`.

Never: push.

## RIFERIMENTI

1. Not a step at all.
`;

/** A lane started on GO_PROMPT under docs/prompts, run to its exit. */
function goLab(): Lab {
    const l = lab();
    mkdirSync(join(l.worktree, 'docs', 'prompts'), { recursive: true });
    writeFileSync(join(l.worktree, GO_REL), GO_PROMPT);
    expect(laneRun(l, ['start', l.worktree, GO_REL]).status).toBe(0);
    expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    return l;
}

describe('lane-run go', () => {
    test('kills "GO without the id", "the smoke dropped", "the step not taken from COME", "the step taken from the wrong list": go renders the GO and resumes with it', () => {
        const l = goLab();
        const r = laneRun(l, ['go', ID, '--smoke', 'Smoke on 3001 from the chat: x.ts served 200.', '--step', '2']);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        const text = readFileSync(join(laneDir(l), 'msg-1.md'), 'utf8');
        expect(text).toBe(`[${ID}] GO.\n\nSmoke on 3001 from the chat: x.ts served 200.\n\nNow step 2: Commit the code, subject \`feat: x (${ID})\`.\n   - with a nested line\n`);
        const c = calls(l)[1];
        expect(c.args).toContain('--resume');
        expect(c.stdin).toContain(`[${ID}] GO.`);
    });

    test('kills "no generic closure line": go without --step asks for the closure commit', () => {
        const l = goLab();
        const r = laneRun(l, ['go', ID, '--smoke', 'Smoke passed.']);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        expect(readFileSync(join(laneDir(l), 'msg-1.md'), 'utf8')).toBe(`[${ID}] GO.\n\nSmoke passed.\n\nNow the closure commit as the prompt says.\n`);
    });

    test('kills "a missing step resumes anyway", "go without --smoke": both are refused and claude is not called again', () => {
        const l = goLab();
        const r = laneRun(l, ['go', ID, '--smoke', 'Smoke passed.', '--step', '9']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('step 9');
        const s = laneRun(l, ['go', ID, '--step', '1']);
        expect(s.status).toBe(2);
        expect(s.stderr).toContain('--smoke');
        expect(existsSync(join(laneDir(l), 'msg-1.md'))).toBe(false);
        expect(calls(l)).toHaveLength(1);
    });

    test('kills "no fallback without prompt.txt": a lane started before prompt.txt existed finds its prompt by Prompt-ID under docs/prompts', () => {
        const l = goLab();
        rmSync(join(laneDir(l), 'prompt.txt'), { force: true });
        writeFileSync(join(l.worktree, 'docs', 'prompts', 'claude_2026-09-26_1600_prompt_other.md'), PROMPT.replace(ID, 'P-2026-09-26-1600'));
        const r = laneRun(l, ['go', ID, '--smoke', 'Smoke passed.', '--step', '1']);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        expect(readFileSync(join(laneDir(l), 'msg-1.md'), 'utf8')).toContain('Now step 1: Read the file.\n');
    });
});

// ── merge ────────────────────────────────────────────────────────────────────

const NOW = '2026-09-27T10:40';
const NEW_ID = 'P-2026-09-27-1040';
const GIT_ENV = {
    GIT_AUTHOR_NAME: 'Lane Test',
    GIT_AUTHOR_EMAIL: 'lane@test.invalid',
    GIT_COMMITTER_NAME: 'Lane Test',
    GIT_COMMITTER_EMAIL: 'lane@test.invalid',
    GIT_CONFIG_NOSYSTEM: '1',
};
const MERGE_ENV = { LANE_RUN_NOW: NOW, ...GIT_ENV };
const MERGE_FILE = 'docs/prompts/claude_2026-09-27_1040_prompt_merge_feat.md';
const TAKE_FILE = 'docs/prompts/claude_2026-09-27_1040_prompt_feat_take_trunk.md';

/** Where merge parks a prompt it does not launch: the state root's pending/, outside every tree. */
const parked = (l: Lab, file: string) => join(l.lanes, 'pending', basename(file));

const DECISIONS = '# Decisions\n\n### Series X\n\n- **R-X-1** (2026-09-26): the base row.\n';
const INBOX = '# log-inbox\n\n---\n';
const TEN = 'l1\nl2\nl3\nl4\nl5\nl6\nl7\nl8\nl9\nl10\n';
const lanePrompt = (id: string, status: string) =>
    `# Prompt: a lane\n\nPrompt-ID: ${id}\nChat: C-2026-09-26-1702\nLane: fast\nStatus: ${status}\n\n## COSA\n\nThe feature.\n`;

function gitIn(l: Lab, cwd: string, args: string[]): string {
    const r = spawnSync('git', args, { cwd, env: { ...l.env, ...GIT_ENV }, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
    return r.stdout.trim();
}

function commitFiles(l: Lab, repo: string, message: string, files: Record<string, string>): string {
    for (const [p, text] of Object.entries(files)) {
        mkdirSync(dirname(join(repo, p)), { recursive: true });
        writeFileSync(join(repo, p), text);
    }
    gitIn(l, repo, ['add', '--', ...Object.keys(files)]);
    gitIn(l, repo, ['commit', '-q', '-m', message, '--', ...Object.keys(files)]);
    return gitIn(l, repo, ['rev-parse', 'HEAD']);
}

interface RepoLab {
    l: Lab;
    repo: string;
    base: string;
    branchTip: string;
    trunkTip: string;
}

/**
 * A repository with the trunk `trunk` checked out and a branch `feat` from the base.
 * The branch adds a prompt, a code file and a decision row with an inbox entry; the
 * trunk changes another code file and adds a prompt of its own. The options add, on
 * top: a line conflict in src/a.ts (conflict), an auto-merged change to src/a.ts on
 * both sides (bothCode), a row appended to decisions.md on the trunk (docsConflict),
 * CLAUDE.md edited on the branch (governance), the branch prompt not flipped (pending).
 */
function repoLab(o: { conflict?: boolean; bothCode?: boolean; docsConflict?: boolean; governance?: boolean; pending?: boolean } = {}): RepoLab {
    const l = lab();
    const repo = join(dirname(l.home), 'repo');
    mkdirSync(repo);
    gitIn(l, repo, ['init', '-q', '-b', 'trunk']);
    const base = commitFiles(l, repo, 'base', {
        'CLAUDE.md': '# rules\n',
        'docs/decisions.md': DECISIONS,
        'docs/log-inbox/lane.md': INBOX,
        'src/a.ts': TEN,
        'src/c.ts': 'c\n',
    });
    gitIn(l, repo, ['checkout', '-q', '-b', 'feat']);
    commitFiles(l, repo, 'docs: add prompt P-2026-09-27-0100', {
        'docs/prompts/claude_2026-09-27_0100_prompt_feat.md': lanePrompt('P-2026-09-27-0100', o.pending ? 'da eseguire' : 'eseguito 2026-09-27 · lane feat · 1234567'),
    });
    const code: Record<string, string> = { 'src/b.ts': 'b\n' };
    if (o.conflict) code['src/a.ts'] = TEN.replace('l5', 'FEAT');
    if (o.bothCode) code['src/a.ts'] = TEN.replace('l1\n', 'FEAT1\n');
    commitFiles(l, repo, 'feat: the code', code);
    if (o.governance) commitFiles(l, repo, 'docs: a rule on the branch', { 'CLAUDE.md': '# rules\n\nA branch rule.\n' });
    const branchTip = commitFiles(l, repo, 'docs: the feat rows', {
        'docs/decisions.md': DECISIONS + '- **R-X-2** (2026-09-27): the feat row.\n',
        'docs/log-inbox/lane.md': INBOX + '\n## 2026-09-27 — feat: the thing (P-2026-09-27-0100)\n**Prompt**: the feat.\n',
    });
    gitIn(l, repo, ['checkout', '-q', 'trunk']);
    const trunkCode: Record<string, string> = { 'src/c.ts': 'c2\n' };
    if (o.conflict) trunkCode['src/a.ts'] = TEN.replace('l5', 'TRUNK');
    if (o.bothCode) trunkCode['src/a.ts'] = TEN.replace('l10', 'TRUNK10');
    commitFiles(l, repo, 'fix: the trunk code', trunkCode);
    if (o.docsConflict) commitFiles(l, repo, 'docs: a trunk row', { 'docs/decisions.md': DECISIONS + '- **R-X-3** (2026-09-27): the trunk row.\n' });
    const trunkTip = commitFiles(l, repo, 'docs: add prompt P-2026-09-27-0200', {
        'docs/prompts/claude_2026-09-27_0200_prompt_other.md': lanePrompt('P-2026-09-27-0200', 'da eseguire'),
    });
    return { l, repo, base, branchTip, trunkTip };
}

const short = (sha: string) => sha.slice(0, 9);

/** Runs the `by hand:` line of a merge as printed, through /bin/sh from HOME, `lane-run` a shim on the PATH for this script. */
function byHand(l: Lab, stdout: string) {
    const line = stdout.split('\n').find((x) => x.startsWith('by hand: '));
    if (!line) throw new Error('no by hand line in: ' + stdout);
    writeFileSync(join(l.bin, 'lane-run'), `#!/bin/sh\nexec "${process.execPath}" "${SCRIPT}" "$@"\n`);
    chmodSync(join(l.bin, 'lane-run'), 0o755);
    const r = spawnSync('/bin/sh', ['-c', line.slice('by hand: '.length)], { cwd: l.home, env: { ...l.env, ...MERGE_ENV }, encoding: 'utf8', timeout: 20000 });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

/**
 * Plays the check:addonly rollback of a rendered merge prompt in `cwd`, as a session
 * would: in COME order, each "record `cmd` as `<name>`" run and its output kept, and
 * the one `git merge --no-ff --no-commit` run and committed; then the `git reset
 * --hard` of the check:addonly step, a recorded name resolved to what it recorded.
 */
function playRollback(l: Lab, cwd: string, text: string) {
    const come = text.slice(text.indexOf('\n## COME\n'), text.indexOf('\n## RIFERIMENTI'));
    const recorded: Record<string, string> = {};
    let merges = 0;
    let firstParent = '';
    for (const m of come.matchAll(/record `([^`]+)` as `(<[^>]+>)`|`git merge --no-ff --no-commit ([^`]+)`/g)) {
        if (m[1]) {
            const r = spawnSync('/bin/sh', ['-c', m[1]], { cwd, env: { ...l.env, ...GIT_ENV }, encoding: 'utf8' });
            if (r.status !== 0) throw new Error(`${m[1]}: ${r.stderr}`);
            recorded[m[2]] = r.stdout.trim();
        } else {
            merges++;
            gitIn(l, cwd, ['merge', '-q', '--no-ff', '--no-commit', m[3]]);
            gitIn(l, cwd, ['commit', '-q', '-m', 'the merge']);
            firstParent = gitIn(l, cwd, ['rev-parse', 'HEAD^1']);
        }
    }
    const reset = /On a `check:addonly` violation[^\n]*?`git reset --hard ([^`]+)`/.exec(come);
    if (!reset) throw new Error('no check:addonly reset in the prompt');
    const target = recorded[reset[1]] ?? reset[1];
    gitIn(l, cwd, ['reset', '-q', '--hard', target]);
    return { merges, firstParent, target };
}

describe('lane-run merge', () => {
    test('kills "a measurement dropped or wrong", "the prompt not rendered", "a placeholder left": merge measures both sides and writes the rendered prompt, uncommitted', () => {
        const { l, repo, base, branchTip, trunkTip } = repoLab();
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk'], { cwd: repo, env: MERGE_ENV });
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain(`trunk: trunk at ${short(trunkTip)}`);
        expect(r.stdout).toContain(`branch: feat at ${short(branchTip)}`);
        expect(r.stdout).toContain(`base: ${short(base)}`);
        expect(r.stdout).toContain('conflicts: none');
        expect(r.stdout).toContain('files: 4 on the branch side, 2 on the trunk side; both sides: none');
        expect(r.stdout).toContain('governance: unchanged on the branch');
        expect(r.stdout).toContain('branch commits: 3');
        expect(r.stdout).toContain('trunk commits: 2');
        expect(r.stdout).toContain('branch prompts: claude_2026-09-27_0100_prompt_feat.md eseguito');
        expect(r.stdout).toContain(`trunk in ${repo}`);
        expect(r.stdout).toContain(`Prompt-ID: ${NEW_ID}`);
        expect(r.stdout).toContain(`prompt: ${parked(l, MERGE_FILE)}`);
        expect(r.stdout).toContain('launch: not requested');
        const text = readFileSync(parked(l, MERGE_FILE), 'utf8');
        expect(text).toContain(`\nPrompt-ID: ${NEW_ID}\n`);
        expect(text).toContain('\nStatus: da eseguire\n');
        expect(text).toContain(`Worktree: \`${repo}\`, branch \`trunk\``);
        expect(text).toContain(`the explicit sha \`${short(branchTip)}\``);
        expect(text).toContain(`Merge base \`${short(base)}\``);
        expect(text).toContain(`its parent \`${short(trunkTip)}\``);
        expect(text).toContain('R-X-2');
        expect(text).toContain('## 2026-09-27 — feat: the thing (P-2026-09-27-0100)');
        expect(text).not.toContain('{{');
        expect(text).not.toContain('Findings');
        expect(gitIn(l, repo, ['status', '--porcelain'])).toBe('');
        expect(existsSync(join(repo, MERGE_FILE))).toBe(false);
        expect(calls(l)).toEqual([]);
    });

    test('kills "launch commits more than the prompt", "no Model trailer", "launch does not start the lane": --launch commits the prompt alone and starts it', () => {
        const { l, repo } = repoLab();
        writeFileSync(join(repo, 'src', 'staged.ts'), 'x\n');
        gitIn(l, repo, ['add', '--', 'src/staged.ts']);
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--chat', 'C-2026-09-26-1702', '--launch'], { cwd: repo, env: MERGE_ENV });
        expect(r.status, r.stderr).toBe(0);
        expect(gitIn(l, repo, ['log', '-1', '--format=%s'])).toBe(`docs: add prompt ${NEW_ID}, merge feat into trunk`);
        expect(gitIn(l, repo, ['log', '-1', '--format=%b'])).toContain('Model: chat via lane-run');
        expect(gitIn(l, repo, ['show', '--name-only', '--format=', 'HEAD'])).toBe(MERGE_FILE);
        expect(gitIn(l, repo, ['diff', '--cached', '--name-only'])).toBe('src/staged.ts');
        expect(r.stdout).toContain(`session: ${SESSION}`);
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
        const [c] = calls(l);
        expect(c.cwd).toBe(repo);
        expect(c.stdin).toContain(`Prompt-ID: ${NEW_ID}`);
        expect(c.stdin).toContain('Chat: C-2026-09-26-1702');
    });

    describe('the Request: line (RC-43)', () => {
        const CHAT = 'C-2026-10-19-1747';
        const URL_OLD = 'https://claude.ai/code/session_old';
        const URL_NEW = 'https://claude.ai/code/session_new';
        const URL_FLAG = 'https://claude.ai/code/session_flag';
        const URL_TRAILER = 'https://claude.ai/code/session_trailer';
        const withRequest = (chat: string, request: string) =>
            `# Prompt: a lane\n\nPrompt-ID: P-2026-09-27-0300\nChat: ${chat}\nRequest: ${request}\nLane: fast\nStatus: eseguito 2026-09-27\n\n## COSA\n\nx\n`;
        const parkedText = (l: Lab) => readFileSync(parked(l, MERGE_FILE), 'utf8');
        const requestLine = (text: string) => (/^Request:.*$/m.exec(text) || [''])[0];

        test('kills "--chat-url ignored", "the explicit URL loses to a prompt": --chat-url wins over the prompts and the trailers', () => {
            const { l, repo } = repoLab();
            commitFiles(l, repo, 'docs: add prompt', { 'docs/prompts/claude_2026-09-27_0300_prompt_old.md': withRequest(CHAT, URL_OLD) });
            const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--chat', CHAT, '--chat-url', URL_FLAG], { cwd: repo, env: MERGE_ENV });
            expect(r.status, r.stderr).toBe(0);
            const text = parkedText(l);
            expect(text).toContain(`\nChat: ${CHAT}\n`);
            expect(requestLine(text)).toBe(`Request: ${URL_FLAG} (merge of feat launched by chat ${CHAT})`);
            expect(r.stdout).not.toContain('warning:');
        });

        test('kills "--chat-url not checked": a --chat-url that is not https:// is refused', () => {
            const { l, repo } = repoLab();
            const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--chat', CHAT, '--chat-url', 'claude.ai/x'], { cwd: repo, env: MERGE_ENV });
            expect(r.status).not.toBe(0);
            expect(r.stderr).toContain('--chat-url must start with https://');
        });

        test('kills "the prompts source (b) dropped", "the oldest prompt read": the newest prompt with that Chat: and an https:// Request: gives the URL', () => {
            const { l, repo } = repoLab();
            commitFiles(l, repo, 'docs: add prompts', {
                'docs/prompts/claude_2026-09-27_0300_prompt_old.md': withRequest(CHAT, URL_OLD),
                'docs/prompts/claude_2026-09-27_0400_prompt_new.md': withRequest(CHAT, URL_NEW),
                'docs/prompts/claude_2026-09-27_0500_prompt_other.md': withRequest('C-2026-10-19-9999', 'https://claude.ai/code/session_other'),
                'docs/prompts/claude_2026-09-27_0600_prompt_text.md': withRequest(CHAT, 'Alfonso, in chat'),
            });
            const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--chat', CHAT], { cwd: repo, env: MERGE_ENV });
            expect(r.status, r.stderr).toBe(0);
            expect(requestLine(parkedText(l))).toBe(`Request: ${URL_NEW} (merge of feat launched by chat ${CHAT})`);
            expect(r.stdout).not.toContain('warning:');
        });

        test('kills "the trailer source (c) dropped": with no prompt URL, the Claude-Session: trailer of the newest commit that added a prompt with that Chat: gives it', () => {
            const { l, repo } = repoLab();
            commitFiles(l, repo, 'docs: add prompt\n\nClaude-Session: https://claude.ai/code/session_older', {
                'docs/prompts/claude_2026-09-27_0300_prompt_old.md': withRequest(CHAT, 'Alfonso, in chat'),
            });
            commitFiles(l, repo, `docs: add prompt\n\nClaude-Session: ${URL_TRAILER}`, {
                'docs/prompts/claude_2026-09-27_0400_prompt_new.md': withRequest(CHAT, 'Alfonso, in chat'),
            });
            commitFiles(l, repo, 'docs: add prompt\n\nClaude-Session: https://claude.ai/code/session_elsewhere', {
                'docs/prompts/claude_2026-09-27_0500_prompt_other.md': withRequest('C-2026-10-19-9999', 'Alfonso, in chat'),
            });
            const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--chat', CHAT], { cwd: repo, env: MERGE_ENV });
            expect(r.status, r.stderr).toBe(0);
            expect(requestLine(parkedText(l))).toBe(`Request: ${URL_TRAILER} (merge of feat launched by chat ${CHAT})`);
            expect(r.stdout).not.toContain('warning:');
        });

        test('kills "the none fallback missing", "no warning", "the merge failed for want of a URL": no URL known for the chat renders Request: none, prints a warning, and the merge goes on', () => {
            const { l, repo } = repoLab();
            const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--chat', CHAT], { cwd: repo, env: MERGE_ENV });
            expect(r.status, r.stderr).toBe(0);
            expect(requestLine(parkedText(l))).toBe(`Request: none (rendered by lane-run, no chat URL known for ${CHAT})`);
            expect(r.stdout).toContain(`warning: no chat URL for chat ${CHAT}`);
            expect(r.stdout).toContain('launch: not requested');
        });

        test('kills "no --chat reads a URL", "no --chat fails": without --chat the line is none, with the warning', () => {
            const { l, repo } = repoLab();
            commitFiles(l, repo, 'docs: add prompt', { 'docs/prompts/claude_2026-09-27_0300_prompt_old.md': withRequest(CHAT, URL_OLD) });
            const r = laneRun(l, ['merge', 'feat', '--into', 'trunk'], { cwd: repo, env: MERGE_ENV });
            expect(r.status, r.stderr).toBe(0);
            const text = parkedText(l);
            expect(text).toContain('\nChat: —\n');
            expect(requestLine(text)).toBe('Request: none (rendered by lane-run, no chat URL known for no --chat)');
            expect(r.stdout).toContain('warning: no chat URL for (no --chat)');
        });

        test('kills "the mirror direction unrendered": --trunk-into carries the same Request: line', () => {
            const { l, repo } = repoLab();
            const wt = join(dirname(repo), 'wt-feat');
            gitIn(l, repo, ['worktree', 'add', '-q', wt, 'feat']);
            const r = laneRun(l, ['merge', '--trunk-into', 'feat', '--from', 'trunk', '--chat', CHAT, '--chat-url', URL_FLAG], { cwd: wt, env: MERGE_ENV });
            expect(r.status, r.stderr).toBe(0);
            const text = readFileSync(parked(l, TAKE_FILE), 'utf8');
            expect(requestLine(text)).toBe(`Request: ${URL_FLAG} (merge of feat launched by chat ${CHAT})`);
        });
    });

    test('kills "JJODEL_MODEL_TRAILER ignored": the launch commit carries the trailer the variable names', () => {
        const { l, repo } = repoLab();
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch'], {
            cwd: repo,
            env: { ...MERGE_ENV, JJODEL_MODEL_TRAILER: 'Model: claude-opus-5-5 (chat C-2026-09-26-1702)' },
        });
        expect(r.status, r.stderr).toBe(0);
        const body = gitIn(l, repo, ['log', '-1', '--format=%b']);
        expect(body).toContain('Model: claude-opus-5-5 (chat C-2026-09-26-1702)');
        expect(body).not.toContain('chat via lane-run');
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
    });

    test('kills "launch over a code file changed on both sides": RC-14, the branch takes the trunk first; the prompt carries the finding, nothing is committed or started', () => {
        const { l, repo, trunkTip } = repoLab({ bothCode: true });
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch'], { cwd: repo, env: MERGE_ENV });
        expect(r.status).toBe(2);
        expect(r.stdout).toContain('conflicts: none');
        expect(r.stdout).toContain('both sides: src/a.ts');
        expect(r.stderr).toContain('--trunk-into feat');
        const text = readFileSync(parked(l, MERGE_FILE), 'utf8');
        expect(text).toMatch(/\*\*Findings\.\*\*[\s\S]*src\/a\.ts[\s\S]*## COME/);
        expect(gitIn(l, repo, ['rev-parse', 'HEAD'])).toBe(trunkTip);
        expect(existsSync(join(l.lanes, NEW_ID))).toBe(false);
        expect(calls(l)).toEqual([]);
    });

    test('kills "launch over a changed governance file": CLAUDE.md edited on the branch refuses the launch', () => {
        const { l, repo, trunkTip } = repoLab({ governance: true });
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch'], { cwd: repo, env: MERGE_ENV });
        expect(r.status).toBe(2);
        expect(r.stdout).toContain('governance: changed on the branch: CLAUDE.md');
        expect(r.stderr).toContain('CLAUDE.md');
        expect(gitIn(l, repo, ['rev-parse', 'HEAD'])).toBe(trunkTip);
        expect(calls(l)).toEqual([]);
    });

    test('kills "launch over a prompt not flipped": a branch prompt without Status: eseguito refuses the launch', () => {
        const { l, repo } = repoLab({ pending: true });
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch'], { cwd: repo, env: MERGE_ENV });
        expect(r.status).toBe(2);
        expect(r.stdout).toContain('claude_2026-09-27_0100_prompt_feat.md da eseguire');
        expect(r.stderr).toContain('Status');
        expect(calls(l)).toEqual([]);
    });

    test('kills "a union conflict refuses the launch", "trunk-side rows not probed", "no control": a decisions.md conflict is left to the union rule, both rows probed, the next id a control', () => {
        const { l, repo } = repoLab({ docsConflict: true });
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch'], { cwd: repo, env: MERGE_ENV });
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('conflicts: 1: docs/decisions.md');
        const text = readFileSync(join(repo, MERGE_FILE), 'utf8');
        expect(text).toContain('R-X-2');
        expect(text).toContain('R-X-3');
        expect(text).toContain('R-X-4');
        expect(text).toContain('by union');
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
    });

    test('kills "Prompt-ID collision accepted": a prompt already holding this minute is refused and nothing is written', () => {
        const { l, repo } = repoLab();
        writeFileSync(join(repo, 'docs', 'prompts', 'claude_2026-09-27_1040_prompt_other_lane.md'), lanePrompt(NEW_ID, 'da eseguire'));
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk'], { cwd: repo, env: MERGE_ENV });
        expect(r.status).toBe(2);
        expect(r.stderr).toContain(NEW_ID);
        expect(existsSync(join(repo, MERGE_FILE))).toBe(false);
    });

    test('kills "merge from any worktree": merge --into runs only from the worktree of the trunk', () => {
        const { l, repo } = repoLab();
        const wt = join(dirname(repo), 'wt-feat');
        gitIn(l, repo, ['worktree', 'add', '-q', wt, 'feat']);
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk'], { cwd: wt, env: MERGE_ENV });
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('trunk');
        expect(existsSync(join(wt, MERGE_FILE))).toBe(false);
    });

    test('kills "--at ignored", "launch from a past trunk": --at measures the trunk at that commit and refuses --launch', () => {
        const { l, repo } = repoLab();
        const past = gitIn(l, repo, ['rev-parse', 'trunk~1']);
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--at', 'trunk~1'], { cwd: repo, env: MERGE_ENV });
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain(`trunk: trunk at ${short(past)}`);
        expect(r.stdout).toContain('trunk commits: 1');
        rmSync(parked(l, MERGE_FILE));
        const x = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--at', 'trunk~1', '--launch'], { cwd: repo, env: MERGE_ENV });
        expect(x.status).toBe(2);
        expect(x.stderr).toContain('--at');
        expect(calls(l)).toEqual([]);
    });

    test('kills "trunk-into renders the wrong side", "both-sides code refused in the mirror": run from the branch worktree, the mirror prompt merges the trunk tip into the branch', () => {
        const { l, repo, trunkTip, branchTip } = repoLab({ bothCode: true });
        const wt = join(dirname(repo), 'wt-feat');
        gitIn(l, repo, ['worktree', 'add', '-q', wt, 'feat']);
        const r = laneRun(l, ['merge', '--trunk-into', 'feat', '--from', 'trunk', '--launch'], { cwd: wt, env: MERGE_ENV });
        expect(r.status, r.stderr).toBe(0);
        const text = readFileSync(join(wt, TAKE_FILE), 'utf8');
        expect(text).toContain(`Worktree: \`${wt}\`, branch \`feat\``);
        expect(text).toContain(`the explicit sha \`${short(trunkTip)}\` into \`feat\``);
        expect(text).toContain(`its parent \`${short(branchTip)}\``);
        expect(text).toMatch(/read every file changed on both sides[^\n]*src\/a\.ts/);
        expect(text).not.toContain('{{');
        expect(gitIn(l, wt, ['log', '-1', '--format=%s'])).toBe(`docs: add prompt ${NEW_ID}, merge trunk into feat`);
        expect(existsSync(join(repo, TAKE_FILE))).toBe(false);
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
        expect(calls(l)[0].cwd).toBe(wt);
    });

    test('kills "launch over a code conflict": in the mirror a conflict in a code file refuses the launch, with the finding in the prompt', () => {
        const { l, repo } = repoLab({ conflict: true });
        const wt = join(dirname(repo), 'wt-feat');
        gitIn(l, repo, ['worktree', 'add', '-q', wt, 'feat']);
        const before = gitIn(l, wt, ['rev-parse', 'HEAD']);
        const r = laneRun(l, ['merge', '--trunk-into', 'feat', '--from', 'trunk', '--launch'], { cwd: wt, env: MERGE_ENV });
        expect(r.status).toBe(2);
        expect(r.stdout).toContain('conflicts: 1: src/a.ts');
        expect(r.stderr).toContain('src/a.ts');
        expect(readFileSync(parked(l, TAKE_FILE), 'utf8')).toMatch(/\*\*Findings\.\*\*[\s\S]*src\/a\.ts[\s\S]*## COME/);
        expect(gitIn(l, wt, ['rev-parse', 'HEAD'])).toBe(before);
        expect(calls(l)).toEqual([]);
    });

    test('kills "rendered into the tree, moved out on refusal": a render that cannot be written leaves the trunk tree clean', () => {
        const { l, repo } = repoLab();
        mkdirSync(join(l.lanes, 'pending'), { recursive: true });
        chmodSync(join(l.lanes, 'pending'), 0o555);
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk'], { cwd: repo, env: MERGE_ENV });
        chmodSync(join(l.lanes, 'pending'), 0o755);
        expect(r.status).toBe(1);
        expect(gitIn(l, repo, ['status', '--porcelain'])).toBe('');
    });

    test('kills "the by-hand line starts the pending path", "a by-hand commit unlike the launch one": the by-hand line, run as printed, commits the prompt alone into the tree and starts it from there', () => {
        const { l, repo } = repoLab();
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk'], { cwd: repo, env: MERGE_ENV });
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain(`by hand: cp ${parked(l, MERGE_FILE)} ${join(repo, MERGE_FILE)} && git -C ${repo} add -- ${MERGE_FILE} && ` +
            `git -C ${repo} commit -m 'docs: add prompt ${NEW_ID}, merge feat into trunk' -m 'Model: chat via lane-run; lane tier heavy (a merge session runs heavy (RC-68: the RC-59 light-tier trial closed, not measured))' -- ${MERGE_FILE} && ` +
            `lane-run start ${repo} ${MERGE_FILE}\n`);
        const h = byHand(l, r.stdout);
        expect(h.status, h.stderr).toBe(0);
        expect(gitIn(l, repo, ['log', '-1', '--format=%s'])).toBe(`docs: add prompt ${NEW_ID}, merge feat into trunk`);
        expect(gitIn(l, repo, ['log', '-1', '--format=%b'])).toBe('Model: chat via lane-run; lane tier heavy (a merge session runs heavy (RC-68: the RC-59 light-tier trial closed, not measured))');
        expect(gitIn(l, repo, ['show', '--name-only', '--format=', 'HEAD'])).toBe(MERGE_FILE);
        expect(gitIn(l, repo, ['status', '--porcelain'])).toBe('');
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(l.lanes, NEW_ID, 'prompt.txt'), 'utf8').trim()).toBe(join(repo, MERGE_FILE));
        expect(calls(l)[0].cwd).toBe(repo);
    });

    test('kills "a refused launch leaves the prompt in the tree": --launch refused on a governance change leaves the trunk tree clean, the prompt parked with its finding', () => {
        const { l, repo, trunkTip } = repoLab({ governance: true });
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch'], { cwd: repo, env: MERGE_ENV });
        expect(r.status).toBe(2);
        expect(r.stdout).toContain(`prompt: ${parked(l, MERGE_FILE)}`);
        expect(r.stdout).toContain(`by hand: cp ${parked(l, MERGE_FILE)} `);
        expect(readFileSync(parked(l, MERGE_FILE), 'utf8')).toMatch(/\*\*Findings\.\*\* `lane-run merge` refuses `--launch`[\s\S]*`CLAUDE\.md`/);
        expect(gitIn(l, repo, ['status', '--porcelain'])).toBe('');
        expect(gitIn(l, repo, ['rev-parse', 'HEAD'])).toBe(trunkTip);
        expect(calls(l)).toEqual([]);
    });

    test('kills "the go-ahead not lifting governance", "the go-ahead sentence missing from the commit", "the go-ahead Findings not written": --launch --governance-goahead commits the prompt with the go-ahead under the Model trailer and starts it', () => {
        const { l, repo } = repoLab({ governance: true });
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch', '--governance-goahead'], { cwd: repo, env: MERGE_ENV });
        expect(r.status, r.stderr).toBe(0);
        expect(gitIn(l, repo, ['log', '-1', '--format=%s'])).toBe(`docs: add prompt ${NEW_ID}, merge feat into trunk`);
        expect(gitIn(l, repo, ['log', '-1', '--format=%b'])).toBe(
            'Model: chat via lane-run; lane tier heavy (a merge session runs heavy (RC-68: the RC-59 light-tier trial closed, not measured))\n\nGovernance go-ahead: Alfonso\'s yes, 2026-09-27 10:40 (--governance-goahead).');
        expect(gitIn(l, repo, ['show', '--name-only', '--format=', 'HEAD'])).toBe(MERGE_FILE);
        const text = readFileSync(join(repo, MERGE_FILE), 'utf8');
        expect(text).toContain('\n**Findings.** governance files changed on the branch: `CLAUDE.md`; launch allowed by Alfonso\'s yes (`--governance-goahead`, 2026-09-27 10:40)\n');
        expect(text).not.toContain('refuses `--launch`');
        expect(existsSync(parked(l, MERGE_FILE))).toBe(false);
        expect(gitIn(l, repo, ['status', '--porcelain'])).toBe('');
        expect(r.stdout).not.toContain('by hand:');
        expect(r.stdout).toContain(`session: ${SESSION}`);
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
        expect(calls(l)[0].stdin).toContain(`Prompt-ID: ${NEW_ID}`);
    });

    test('kills "the go-ahead lifting every finding": --governance-goahead lifts neither a conflict nor a branch prompt not flipped', () => {
        for (const [o, reason] of [[{ conflict: true }, 'src/a.ts'], [{ pending: true }, 'Status']] as const) {
            const { l, repo, trunkTip } = repoLab({ governance: true, ...o });
            const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch', '--governance-goahead'], { cwd: repo, env: MERGE_ENV });
            expect(r.status).toBe(2);
            expect(r.stderr).toContain(reason);
            expect(r.stderr).not.toContain('CLAUDE.md');
            expect(gitIn(l, repo, ['rev-parse', 'HEAD'])).toBe(trunkTip);
            expect(gitIn(l, repo, ['status', '--porcelain'])).toBe('');
            expect(calls(l)).toEqual([]);
        }
    });

    test('kills "a value taken by the go-ahead flag": --governance-goahead=x and --governance-goahead x are usage refusals, nothing rendered', () => {
        const { l, repo } = repoLab({ governance: true });
        for (const flag of [['--governance-goahead=x'], ['--governance-goahead', 'x']]) {
            const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch', ...flag], { cwd: repo, env: MERGE_ENV });
            expect(r.status).toBe(2);
            expect(r.stderr).toContain('usage: lane-run merge');
        }
        expect(existsSync(join(l.lanes, 'pending'))).toBe(false);
        expect(gitIn(l, repo, ['status', '--porcelain'])).toBe('');
        expect(calls(l)).toEqual([]);
    });

    test('kills "the flag acting without --launch", "the go-ahead dropped from the by-hand line": without --launch the flag lifts nothing, and the by-hand commit carries the go-ahead', () => {
        const { l, repo } = repoLab({ governance: true });
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--governance-goahead'], { cwd: repo, env: MERGE_ENV });
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('launch: not requested; it would be refused: governance files changed on the branch: CLAUDE.md');
        expect(readFileSync(parked(l, MERGE_FILE), 'utf8')).toContain('refuses `--launch`');
        expect(calls(l)).toEqual([]);
        const h = byHand(l, r.stdout);
        expect(h.status, h.stderr).toBe(0);
        expect(gitIn(l, repo, ['log', '-1', '--format=%b'])).toBe(
            'Model: chat via lane-run; lane tier heavy (a merge session runs heavy (RC-68: the RC-59 light-tier trial closed, not measured))\n\nGovernance go-ahead: Alfonso\'s yes, 2026-09-27 10:40 (--governance-goahead).');
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
    });

    test('kills "a parked prompt of this minute ignored": a prompt of this minute in pending/ refuses the Prompt-ID, as one in docs/prompts/ does', () => {
        const { l, repo } = repoLab();
        mkdirSync(join(l.lanes, 'pending'), { recursive: true });
        writeFileSync(join(l.lanes, 'pending', 'claude_2026-09-27_1040_prompt_merge_other.md'), lanePrompt(NEW_ID, 'da eseguire'));
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk'], { cwd: repo, env: MERGE_ENV });
        expect(r.status).toBe(2);
        expect(r.stderr).toContain(NEW_ID);
        expect(existsSync(parked(l, MERGE_FILE))).toBe(false);
    });

    describe('the check:addonly rollback keeps the prompt commit', () => {
        const resets = (text: string) => text.split('\n').filter((x) => x.includes('git reset --hard'));

        test('kills "the rollback names the tip before the prompt commit": into the trunk, the reset lands on the HEAD recorded before the merge, which keeps the prompt and drops the merge', () => {
            const { l, repo, trunkTip } = repoLab();
            const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch'], { cwd: repo, env: MERGE_ENV });
            expect(r.status, r.stderr).toBe(0);
            expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
            const promptCommit = gitIn(l, repo, ['rev-parse', 'HEAD']);
            expect(gitIn(l, repo, ['rev-parse', 'HEAD^'])).toBe(trunkTip);
            const p = playRollback(l, repo, readFileSync(join(repo, MERGE_FILE), 'utf8'));
            expect(p.merges).toBe(1);
            expect(gitIn(l, repo, ['ls-tree', '--name-only', 'HEAD', MERGE_FILE])).toBe(MERGE_FILE);
            expect(gitIn(l, repo, ['rev-parse', 'HEAD'])).toBe(promptCommit);
            expect(p.target).toBe(p.firstParent);
            expect(existsSync(join(repo, 'src', 'b.ts'))).toBe(false);
            expect(gitIn(l, repo, ['status', '--porcelain'])).toBe('');
        });

        test('kills "the rollback names the prompt commit, not the HEAD before the merge": into the trunk, a docs-only commit another chat added after the prompt survives the reset too', () => {
            const { l, repo } = repoLab();
            const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch'], { cwd: repo, env: MERGE_ENV });
            expect(r.status, r.stderr).toBe(0);
            expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
            const docsOnly = commitFiles(l, repo, 'docs: another chat', { 'docs/log-inbox/other.md': INBOX });
            const p = playRollback(l, repo, readFileSync(join(repo, MERGE_FILE), 'utf8'));
            expect(p.merges).toBe(1);
            expect(gitIn(l, repo, ['ls-tree', '--name-only', 'HEAD', MERGE_FILE])).toBe(MERGE_FILE);
            expect(gitIn(l, repo, ['ls-tree', '--name-only', 'HEAD', 'docs/log-inbox/other.md'])).toBe('docs/log-inbox/other.md');
            expect(gitIn(l, repo, ['rev-parse', 'HEAD'])).toBe(docsOnly);
            expect(p.firstParent).toBe(docsOnly);
            expect(existsSync(join(repo, 'src', 'b.ts'))).toBe(false);
        });

        test('kills "the mirror rollback names the tip before the prompt commit": trunk into the branch, the reset lands on the recorded branch HEAD, which keeps the prompt and drops the merge', () => {
            const { l, repo, branchTip } = repoLab();
            const wt = join(dirname(repo), 'wt-feat');
            gitIn(l, repo, ['worktree', 'add', '-q', wt, 'feat']);
            const r = laneRun(l, ['merge', '--trunk-into', 'feat', '--from', 'trunk', '--launch'], { cwd: wt, env: MERGE_ENV });
            expect(r.status, r.stderr).toBe(0);
            expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
            const promptCommit = gitIn(l, wt, ['rev-parse', 'HEAD']);
            expect(gitIn(l, wt, ['rev-parse', 'HEAD^'])).toBe(branchTip);
            const p = playRollback(l, wt, readFileSync(join(wt, TAKE_FILE), 'utf8'));
            expect(p.merges).toBe(1);
            expect(gitIn(l, wt, ['ls-tree', '--name-only', 'HEAD', TAKE_FILE])).toBe(TAKE_FILE);
            expect(gitIn(l, wt, ['rev-parse', 'HEAD'])).toBe(promptCommit);
            expect(p.target).toBe(p.firstParent);
            expect(readFileSync(join(wt, 'src', 'c.ts'), 'utf8')).toBe('c\n');
            expect(gitIn(l, wt, ['status', '--porcelain'])).toBe('');
        });

        test('kills "the reset allowed beyond check:addonly": in both directions the one reset step is the check:addonly violation, and the ban keeps it the single exception', () => {
            const into = repoLab();
            expect(laneRun(into.l, ['merge', 'feat', '--into', 'trunk'], { cwd: into.repo, env: MERGE_ENV }).status).toBe(0);
            const mirror = repoLab();
            const wt = join(dirname(mirror.repo), 'wt-feat');
            gitIn(mirror.l, mirror.repo, ['worktree', 'add', '-q', wt, 'feat']);
            expect(laneRun(mirror.l, ['merge', '--trunk-into', 'feat', '--from', 'trunk'], { cwd: wt, env: MERGE_ENV }).status).toBe(0);
            for (const [l, file] of [[into.l, MERGE_FILE], [mirror.l, TAKE_FILE]] as const) {
                const text = readFileSync(parked(l, file), 'utf8');
                const lines = resets(text);
                expect(lines).toHaveLength(2);
                expect(lines[0]).toMatch(/On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>`/);
                expect([...text.matchAll(/`git reset --hard [^`]+`/g)].map((m) => m[0])).toEqual(['`git reset --hard <pre-merge HEAD>`']);
                expect(lines[1]).toMatch(/^Never: .*`git reset --hard` \(except the single `check:addonly` case of step \d\)/);
            }
        });
    });
});

// ── the RC-20 closing reminder ───────────────────────────────────────────────

describe('lane-run: every lane input closes with the RC-20 reminder', () => {
    const count = (text: string) => text.split(REMINDER_LINE).length - 1;

    test('kills "start sends the prompt as is", "the reminder appended twice": start\'s stdin ends with the reminder once, the committed prompt file untouched', () => {
        const l = lab();
        const before = readFileSync(join(l.worktree, 'prompt.md'), 'utf8');
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        const dir = laneDir(l);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(l.worktree, 'prompt.md'), 'utf8')).toBe(before);
        expect(readFileSync(join(dir, 'input-1.md'), 'utf8')).toBe(PROMPT + '\n' + noInjection(l.worktree) + '\n' + CLOSE_REMINDER);
        const [c] = calls(l);
        expect(count(c.stdin)).toBe(1);
    });

    test('kills "resume from a file sends the file as is": a resume from a message file ends with the reminder, the file on disk untouched', () => {
        const l = lab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md']).status).toBe(0);
        const dir = laneDir(l);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        const goFile = join(l.home, 'go.md');
        writeFileSync(goFile, `[${ID}] GO from a file\n`);
        const r = laneRun(l, ['resume', ID, goFile]);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        expect(readFileSync(goFile, 'utf8')).toBe(`[${ID}] GO from a file\n`);
        expect(readFileSync(join(dir, 'input-2.md'), 'utf8')).toBe(`[${ID}] GO from a file\n` + '\n' + CLOSE_REMINDER);
        const [, c2] = calls(l);
        expect(count(c2.stdin)).toBe(1);
    });

    test('kills "resume --text sends the raw message": an inline resume message ends with the reminder, msg-1.md keeps the raw text', () => {
        const l = lab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md']).status).toBe(0);
        const dir = laneDir(l);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        const r = laneRun(l, ['resume', ID, '--text', `[${ID}] GO inline`]);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(dir, 'msg-1.md'), 'utf8')).toBe(`[${ID}] GO inline\n`);
        expect(readFileSync(join(dir, 'input-2.md'), 'utf8')).toBe(`[${ID}] GO inline\n` + '\n' + CLOSE_REMINDER);
        const [, c2] = calls(l);
        expect(count(c2.stdin)).toBe(1);
    });

    test('kills "go\'s message sent without the reminder": go\'s GO message ends with the reminder', () => {
        const l = lab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md']).status).toBe(0);
        const dir = laneDir(l);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        const r = laneRun(l, ['go', ID, '--smoke', 'Smoke passed.']);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        const [, c2] = calls(l);
        expect(c2.stdin).toContain(REMINDER_LINE);
        expect(count(c2.stdin)).toBe(1);
    });

    test('kills "a message already closed gets the reminder twice": a resume message that already ends with the reminder is not doubled', () => {
        const l = lab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md']).status).toBe(0);
        const dir = laneDir(l);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        const already = `[${ID}] GO.\n\n${CLOSE_REMINDER}`;
        const r = laneRun(l, ['resume', ID, '--text', already]);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(dir, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(dir, 'input-2.md'), 'utf8')).toBe(already);
        const [, c2] = calls(l);
        expect(count(c2.stdin)).toBe(1);
    });

    test('kills "a chained lane\'s prompt sent without the reminder": a lane started by chain also closes on the reminder', () => {
        const l = lab();
        const repo = join(dirname(l.home), 'chain-repo');
        mkdirSync(repo, { recursive: true });
        gitIn(l, repo, ['init', '-q', '-b', 'trunk']);
        commitFiles(l, repo, 'base', { 'README.md': 'x\n' });
        const chainId = 'P-2026-09-28-0001';
        const p1 = join(l.home, 'p1.md');
        writeFileSync(p1, `# Prompt: one\n\nPrompt-ID: ${chainId}\nChat: C-2026-09-28-1120\nLane: fast\nStatus: da eseguire\n\n## COSA\n\nOne.\n`);
        const r = laneRun(l, ['chain', repo, p1], { env: GIT_ENV });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l, chainId), 'exit.txt'), 15000)).toBe(true);
        const [c] = calls(l);
        expect(count(c.stdin)).toBe(1);
    });
});

// ── the prompt path ──────────────────────────────────────────────────────────

describe('lane-run start, the prompt path', () => {
    test('kills "the caller\'s cwd not tried first": a relative path that exists from the caller\'s directory is read there, the worktree copy notwithstanding', () => {
        const l = lab();
        writeFileSync(join(l.home, 'prompt.md'), PROMPT.replace('Do the thing.', 'The copy in the caller\'s directory.'));
        const r = laneRun(l, ['start', l.worktree, 'prompt.md'], { cwd: l.home });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        expect(calls(l)[0].stdin).toContain('The copy in the caller\'s directory.');
        expect(readFileSync(join(laneDir(l), 'prompt.txt'), 'utf8').trim()).toBe(join(l.home, 'prompt.md'));
    });

    test('kills "the worktree fallback dropped": a relative path absent from the caller\'s directory is read from the worktree', () => {
        const l = lab();
        const r = laneRun(l, ['start', l.worktree, 'prompt.md'], { cwd: l.state });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        expect(calls(l)[0].stdin).toContain('Do the thing.');
        expect(readFileSync(join(laneDir(l), 'prompt.txt'), 'utf8').trim()).toBe(join(l.worktree, 'prompt.md'));
    });

    test('kills "a refusal naming one path": a path found in neither place is refused, naming both', () => {
        const l = lab();
        const r = laneRun(l, ['start', l.worktree, 'docs/prompts/none.md'], { cwd: l.state });
        expect(r.status).toBe(2);
        expect(r.stderr).toContain(join(l.state, 'docs/prompts/none.md'));
        expect(r.stderr).toContain(join(l.worktree, 'docs/prompts/none.md'));
        expect(calls(l)).toEqual([]);
    });
});

// ── the chat link (P13, RC-43, P-2026-10-19-2105) ────────────────────────────

const SHELL_REQUEST = 'Request: Alfonso, 2026-10-19 12:00 (in chat)';
const LINK_REFUSAL = 'the lane cannot be linked to its chat';

/** The worktree as a repo whose one commit adds prompt.md with the given header line after Chat:, and the given commit body. */
function linkLab(requestLine: string, body = 'Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>', lane = 'Lane: fast'): Lab {
    const l = lab();
    gitIn(l, l.worktree, ['init', '-q', '-b', 'main']);
    const prompt = PROMPT.replace('Lane: fast', lane).replace('\nLane:', `\n${requestLine}\nLane:`);
    commitFiles(l, l.worktree, 'docs: add prompt ' + ID + '\n\n' + body, { 'prompt.md': prompt });
    return l;
}

describe('lane-run start, the chat link (P13, RC-43)', () => {
    test('kills "the gate a warning", "the gate dropped": a non-URL Request: whose commit has no Claude-Session: trailer is refused before anything is written', () => {
        const l = linkLab(SHELL_REQUEST);
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain(join(l.worktree, 'prompt.md') + ': ' + LINK_REFUSAL + ': start the Request: line with the chat URL, or commit the prompt with the Claude-Session: trailer (P13, RC-43)');
        expect(existsSync(l.lanes)).toBe(false);
        expect(calls(l)).toEqual([]);
    });

    test('kills "a URL Request: refused": a Request: line that starts with a URL starts the lane', () => {
        const l = linkLab('Request: https://claude.ai/chat/1b373b77-3e1f-4c66-b75e-9eec8a5ba215 (Alfonso, in chat)');
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    });

    test('kills "the trailer branch dropped", "the last commit to touch the prompt read instead of the one that added it": a non-URL Request: starts when the commit that added the prompt carries a claude.ai Claude-Session: trailer', () => {
        const l = linkLab(SHELL_REQUEST, 'Claude-Session: https://claude.ai/code/session_018RaPfFUZaHRjEo11BkNXZB');
        // A later edit without the trailer does not unlink it: the adding commit counts.
        commitFiles(l, l.worktree, 'docs: flip the status', { 'prompt.md': readFileSync(join(l.worktree, 'prompt.md'), 'utf8') + '\nEdited.\n' });
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stderr).not.toContain(LINK_REFUSAL);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    });

    test('kills "a non-claude.ai trailer accepted": a Claude-Session: trailer that is not a claude.ai URL does not link the lane', () => {
        const l = linkLab(SHELL_REQUEST, 'Claude-Session: local');
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain(LINK_REFUSAL);
    });

    test('kills "`none (…)` refused": Request: none (<reason>) is declared and starts the lane', () => {
        const l = linkLab('Request: none (a follow-up the chat derives from a report)');
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    });

    test('kills "--request ignored by the gate": a non-URL Request: started with --request runs', () => {
        const l = linkLab(SHELL_REQUEST);
        const req = join(l.state, 'request.md');
        writeFileSync(req, 'the words of the request\n');
        const r = laneRun(l, ['start', l.worktree, 'prompt.md', '--request', req]);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    });

    test('kills "a merge prompt gated": a merge prompt (Lane: full (merge …)) with a non-URL Request: and no trailer starts', () => {
        const l = linkLab(SHELL_REQUEST, 'Model: chat via lane-run', 'Lane: full (merge of feat into trunk)');
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.stderr).not.toContain(LINK_REFUSAL);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    });

    test('kills "the missing line refused": a prompt with no Request: line keeps the RC-43 warning and runs', () => {
        const l = lab();
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('no `Request:` line in the header');
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    });
});

// ── the Outcome line and status --all ────────────────────────────────────────

/** A lane folder written by hand: exited with an exit code, or running on a live pid; its log holds the given assistant texts. */
function fakeLane(l: Lab, id: string, o: { texts?: string[]; running?: boolean; startedMsAgo?: number }) {
    const dir = laneDir(l, id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'log.jsonl'), (o.texts ?? []).map(assistant).join('\n') + '\n');
    writeFileSync(join(dir, 'started.txt'), String(Date.now() - (o.startedMsAgo ?? 60000)) + '\n');
    writeFileSync(join(dir, 'pid.txt'), String(o.running ? process.pid : 999999) + '\n');
    if (!o.running) writeFileSync(join(dir, 'exit.txt'), '0\n');
}

describe('lane-run status, the Outcome line', () => {
    test('kills "a suffix after the word not parsed": `Outcome: done · <shas>` is the outcome', () => {
        const l = lab();
        fakeLane(l, ID, { texts: ['Closing report.\nOutcome: done · fbd9064c9, d78f1981b'] });
        const r = laneRun(l, ['status', ID]);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('outcome: Outcome: done · fbd9064c9, d78f1981b');
    });

    test('kills "an unmatched line reported as none", "an earlier line wins", "a word prefix accepted": the last Outcome line, unmatched, is printed as unparsed', () => {
        const l = lab();
        fakeLane(l, ID, { texts: ['Phase 1.\nOutcome: done', 'Phase 2.\nOutcome: doneish'] });
        const r = laneRun(l, ['status', ID]);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('outcome: unparsed: Outcome: doneish');
    });

    test('kills "the Outcome of an earlier turn shown while the lane runs": a resumed lane, running or blocked, whose log holds `Outcome: blocked` says none', () => {
        const l = lab();
        fakeLane(l, ID, { texts: ['Outcome: blocked'], running: true });
        const r = laneRun(l, ['status', ID]);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('state: running');
        expect(r.stdout).toContain('outcome: none');
        const b = laneRun(l, ['status', ID, '--limit', '0']);
        expect(b.status, b.stderr).toBe(0);
        expect(b.stdout).toContain('state: blocked');
        expect(b.stdout).toContain('outcome: none');
    });

    test('kills "the outcome gated on exit.txt instead of the process": a lane whose process died without exit.txt keeps its outcome', () => {
        const l = lab();
        fakeLane(l, ID, { texts: ['Outcome: done · abc123'] });
        rmSync(join(laneDir(l), 'exit.txt'));
        const r = laneRun(l, ['status', ID]);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('state: exited');
        expect(r.stdout).toContain('exit: -');
        expect(r.stdout).toContain('outcome: Outcome: done · abc123');
    });
});

// ── the Outcome of the latest run only (issue #181, P-2026-10-20-0030) ────────

const LIMIT_TEXT = "You've hit your session limit · resets 3am (Europe/Rome)";

/**
 * A lane run twice, as start then resume write it: run 1 ends on `Outcome: hard-stop`;
 * run 2, appended to log.jsonl and stderr.log, holds the given events and exits with `exit`.
 */
function resumedLane(l: Lab, id: string, o: { run2: string[]; exit: string; err1?: string; err2?: string }) {
    fakeLane(l, id, { texts: ['Phase 1 report.\nOutcome: hard-stop'] });
    const dir = laneDir(l, id);
    const log = join(dir, 'log.jsonl');
    const err = join(dir, 'stderr.log');
    writeFileSync(err, o.err1 ?? '');
    const logFrom = readFileSync(log).length;
    const errFrom = readFileSync(err).length;
    writeFileSync(log, readFileSync(log, 'utf8') + o.run2.map((x) => x + '\n').join(''));
    writeFileSync(err, readFileSync(err, 'utf8') + (o.err2 ?? ''));
    writeFileSync(join(dir, 'runs.jsonl'), [
        { at: '2026-10-20 00:10', kind: 'start', session: 'sess-1', logFrom: 0, errFrom: 0, outcome: 'hard-stop', exit: '0' },
        { at: '2026-10-20 00:40', kind: 'resume', session: 'sess-1', logFrom, errFrom },
    ].map((r) => JSON.stringify(r)).join('\n') + '\n');
    writeFileSync(join(dir, 'exit.txt'), o.exit + '\n');
}

const limitResult = (text: string) => JSON.stringify({ type: 'result', subtype: 'success', is_error: true, result: text });

describe('lane-run status, the Outcome of the latest run (issue #181)', () => {
    test('kills "the Outcome of the run before the resume inherited": run 2 dying on the usage limit reads limit, in status and status --all', () => {
        const l = lab();
        resumedLane(l, ID, { run2: [assistant(LIMIT_TEXT), limitResult(LIMIT_TEXT)], exit: '1' });
        const r = laneRun(l, ['status', ID]);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('outcome: limit');
        expect(r.stdout).not.toContain('hard-stop');
        const a = laneRun(l, ['status', '--all']);
        expect(a.status, a.stderr).toBe(0);
        expect(a.stdout.trimEnd().split('\n')[1].split(/\s+/)).toEqual([ID, 'exited', 'limit', '1', 'min']);
    });

    test('kills "limit read only on a non-zero exit", "the stderr tail ignored": the weekly limit with exit 0, and a limit only on stderr, read limit', () => {
        const l = lab();
        const weekly = "You've hit your weekly limit · resets Oct 2 at 3pm (Europe/Rome)";
        resumedLane(l, ID, { run2: [assistant(weekly), limitResult(weekly)], exit: '0' });
        expect(laneRun(l, ['status', ID]).stdout).toContain('outcome: limit');
        const m = lab();
        resumedLane(m, ID, { run2: [], exit: '1', err2: 'Error: ' + LIMIT_TEXT + '\n' });
        expect(laneRun(m, ['status', ID]).stdout).toContain('outcome: limit');
    });

    test('kills "a plain death reported as none or limit", "the stderr of run 1 read for run 2": a non-zero exit with no Outcome reads died', () => {
        const l = lab();
        resumedLane(l, ID, { run2: [assistant('Working on step 2.')], exit: '143', err1: 'Error: ' + LIMIT_TEXT + '\n' });
        const r = laneRun(l, ['status', ID]);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('outcome: died');
        const a = laneRun(l, ['status', '--all']);
        expect(a.stdout.trimEnd().split('\n')[1].split(/\s+/)).toEqual([ID, 'exited', 'died', '1', 'min']);
    });

    test('kills "the latest run\'s own Outcome dropped": run 2 closing on `Outcome: done` reads done', () => {
        const l = lab();
        resumedLane(l, ID, { run2: [assistant('Closing report.\nOutcome: done')], exit: '0' });
        const r = laneRun(l, ['status', ID]);
        expect(r.stdout).toContain('outcome: Outcome: done');
        expect(laneRun(l, ['status', '--all']).stdout.trimEnd().split('\n')[1].split(/\s+/)).toEqual([ID, 'exited', 'done', '1', 'min']);
    });

    test('kills "a lane never resumed changed": one run, with or without runs.jsonl, keeps its Outcome; an exit 0 without one stays none', () => {
        const l = lab();
        fakeLane(l, ID, { texts: ['Outcome: hard-stop'] });
        expect(laneRun(l, ['status', ID]).stdout).toContain('outcome: Outcome: hard-stop');
        writeFileSync(join(laneDir(l), 'runs.jsonl'), JSON.stringify({ at: '2026-10-20 00:10', kind: 'start', session: null, logFrom: 0 }) + '\n');
        expect(laneRun(l, ['status', ID]).stdout).toContain('outcome: Outcome: hard-stop');
        const m = lab();
        fakeLane(m, ID, { texts: ['No closing line.'] });
        expect(laneRun(m, ['status', ID]).stdout).toContain('outcome: none');
    });
});

describe('lane-run status --all', () => {
    test('kills "a lane missing", "not newest first", "non-lane folders listed", "the outcome word not parsed", "the Outcome of an earlier turn shown while the lane runs": one table of every lane', () => {
        const l = lab();
        fakeLane(l, 'P-2026-09-26-1640', { texts: ['Outcome: done · abc123'], startedMsAgo: 5 * 60000 });
        fakeLane(l, 'P-2026-09-27-0405', { texts: ['Outcome: finished'] });
        fakeLane(l, 'P-2026-09-27-1015', { running: true, startedMsAgo: 12 * 60000 });
        fakeLane(l, 'P-2026-09-27-1110', { texts: ['Outcome: blocked'], running: true, startedMsAgo: 20 * 60000 });
        mkdirSync(join(l.lanes, '_msgs'));
        mkdirSync(join(l.lanes, 'probe-2026-09-27'));
        writeFileSync(join(l.lanes, 'start_0345.sh'), '');
        const r = laneRun(l, ['status', '--all']);
        expect(r.status, r.stderr).toBe(0);
        const rows = r.stdout.trimEnd().split('\n');
        expect(rows).toHaveLength(5);
        expect(rows[0].split(/\s+/)).toEqual(['id', 'state', 'outcome', 'elapsed']);
        expect(rows[1].split(/\s+/)).toEqual(['P-2026-09-27-1110', 'running', 'none', '20', 'min']);
        expect(rows[2].split(/\s+/)).toEqual(['P-2026-09-27-1015', 'running', 'none', '12', 'min']);
        expect(rows[3].split(/\s+/)).toEqual(['P-2026-09-27-0405', 'exited', 'unparsed', '1', 'min']);
        expect(rows[4].split(/\s+/)).toEqual(['P-2026-09-26-1640', 'exited', 'done', '5', 'min']);
    });
});

// ── the outcome cache of exited lanes (P-2026-10-22-1140) ────────────────────

describe('lane-run status --all, state-cache.json', () => {
    const cacheOf = (l: Lab, id = ID) => join(laneDir(l, id), 'state-cache.json');
    const outcomeOf = (l: Lab) => laneRun(l, ['status', '--all']).stdout.trimEnd().split('\n')[1].split(/\s+/)[2];

    test('kills "the cache never read": a hit returns the stored outcome without reading the log', () => {
        const l = lab();
        // Two logs of the same size: only the cache can say done once the second replaces the first.
        fakeLane(l, ID, { texts: ['Outcome: done\nxxx'] });
        expect(outcomeOf(l)).toBe('done');
        expect(existsSync(cacheOf(l))).toBe(true);
        const log = join(laneDir(l), 'log.jsonl');
        const before = readFileSync(log).length;
        writeFileSync(log, assistant('Outcome: hard-stop') + '\n');
        expect(readFileSync(log).length).toBe(before);
        expect(outcomeOf(l)).toBe('done');
        expect(laneRun(l, ['status', ID]).stdout).toContain('outcome: Outcome: done');
    });

    test('kills "the cache never invalidated": a resumed lane (log grown, new exit mtime) misses and recomputes', () => {
        const l = lab();
        fakeLane(l, ID, { texts: ['Phase 1 report.\nOutcome: hard-stop'] });
        expect(outcomeOf(l)).toBe('hard-stop');
        const dir = laneDir(l);
        const log = join(dir, 'log.jsonl');
        const logFrom = readFileSync(log).length;
        writeFileSync(log, readFileSync(log, 'utf8') + assistant('Closing report.\nOutcome: done') + '\n');
        writeFileSync(join(dir, 'runs.jsonl'), [
            { at: '2026-10-22 11:00', kind: 'start', session: 'sess-1', logFrom: 0, errFrom: 0, outcome: 'hard-stop', exit: '0' },
            { at: '2026-10-22 11:30', kind: 'resume', session: 'sess-1', logFrom, errFrom: 0 },
        ].map((r) => JSON.stringify(r)).join('\n') + '\n');
        writeFileSync(join(dir, 'exit.txt'), '0\n');
        const later = new Date(Date.now() + 120000);
        utimesSync(join(dir, 'exit.txt'), later, later);
        expect(outcomeOf(l)).toBe('done');
    });

    test('kills "a corrupt cache trusted or fatal": a cache file that does not parse is ignored', () => {
        const l = lab();
        fakeLane(l, ID, { texts: ['Outcome: blocked'] });
        writeFileSync(cacheOf(l), '{"key": not json');
        const r = laneRun(l, ['status', '--all']);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout.trimEnd().split('\n')[1].split(/\s+/)[2]).toBe('blocked');
        expect(JSON.parse(readFileSync(cacheOf(l), 'utf8')).outcome).toBe('Outcome: blocked');
    });

    test('kills "the cache changes the table", "the fate dropped from the cache": the output is identical with and without the cache', () => {
        const l = lab();
        fakeLane(l, 'P-2026-10-01-0900', { texts: ['Outcome: done · abc123'], startedMsAgo: 5.5 * 60000 });
        fakeLane(l, 'P-2026-10-01-1000', { texts: ['Outcome: finished'] });
        fakeLane(l, 'P-2026-10-01-1100', { texts: ['Outcome: blocked'], running: true, startedMsAgo: 12.5 * 60000 });
        fakeLane(l, 'P-2026-10-01-1200', { texts: ['No closing line.'] });
        resumedLane(l, 'P-2026-10-01-1300', { run2: [assistant(LIMIT_TEXT), limitResult(LIMIT_TEXT)], exit: '1' });
        resumedLane(l, 'P-2026-10-01-1400', { run2: [assistant('Working on step 2.')], exit: '143' });
        fakeLane(l, 'P-2026-10-01-1500', { texts: ['Outcome: blocked'] });
        writeFileSync(join(laneDir(l, 'P-2026-10-01-1500'), 'resolved.txt'), '2026-10-01 15:30 · alfonso · fixed by hand\n');
        const ids = ['P-2026-10-01-0900', 'P-2026-10-01-1000', 'P-2026-10-01-1200', 'P-2026-10-01-1300', 'P-2026-10-01-1400', 'P-2026-10-01-1500'];
        const filling = laneRun(l, ['status', '--all']);
        expect(filling.status, filling.stderr).toBe(0);
        for (const id of ids) expect(existsSync(cacheOf(l, id)), id).toBe(true);
        expect(existsSync(cacheOf(l, 'P-2026-10-01-1100'))).toBe(false);
        const hitting = laneRun(l, ['status', '--all']);
        for (const id of ids) rmSync(cacheOf(l, id));
        const without = laneRun(l, ['status', '--all']);
        expect(hitting.stdout).toBe(filling.stdout);
        expect(without.stdout).toBe(filling.stdout);
        expect(filling.stdout.trimEnd().split('\n').map((r) => r.split(/\s+/).slice(0, 3))).toEqual([
            ['id', 'state', 'outcome'],
            ['P-2026-10-01-1500', 'exited', 'resolved'],
            ['P-2026-10-01-1400', 'exited', 'died'],
            ['P-2026-10-01-1300', 'exited', 'limit'],
            ['P-2026-10-01-1200', 'exited', 'none'],
            ['P-2026-10-01-1100', 'running', 'none'],
            ['P-2026-10-01-1000', 'exited', 'unparsed'],
            ['P-2026-10-01-0900', 'exited', 'done'],
        ]);
    });
});

// ── resolved (P-2026-10-05-1720, ported by P-2026-10-10-2020) ────────────────

describe('lane-run resolved and resolve', () => {
    const RESOLVED_LINE = '2026-10-05 17:30 · alfonso · fixed by hand in 1234abcd';

    test('kills "resolved.txt ignored", "the raw outcome dropped": blocked plus resolved.txt reads resolved, in status --all and in status <id> with the recorded outcome beside it', () => {
        const l = lab();
        fakeLane(l, ID, { texts: ['Gate red.\nOutcome: blocked'] });
        writeFileSync(join(laneDir(l), 'resolved.txt'), RESOLVED_LINE + '\n');
        const all = laneRun(l, ['status', '--all']);
        expect(all.status, all.stderr).toBe(0);
        expect(all.stdout.trimEnd().split('\n')[1].split(/\s+/)).toEqual([ID, 'exited', 'resolved', '1', 'min']);
        const one = laneRun(l, ['status', ID]);
        expect(one.status, one.stderr).toBe(0);
        expect(one.stdout).toContain('outcome: resolved\n');
        expect(one.stdout).toContain('recorded: Outcome: blocked\n');
        expect(one.stdout).toContain('resolved: ' + RESOLVED_LINE + '\n');
    });

    test('kills "resolved.txt read on any outcome": done plus resolved.txt stays done, and a blocked lane without the file stays blocked', () => {
        const l = lab();
        fakeLane(l, ID, { texts: ['Outcome: done'] });
        writeFileSync(join(laneDir(l), 'resolved.txt'), RESOLVED_LINE + '\n');
        fakeLane(l, ID2, { texts: ['Outcome: blocked'] });
        const all = laneRun(l, ['status', '--all']);
        expect(all.status, all.stderr).toBe(0);
        const rows = all.stdout.trimEnd().split('\n').slice(1).map((r) => r.split(/\s+/).slice(0, 3));
        expect(rows).toEqual([[ID2, 'exited', 'blocked'], [ID, 'exited', 'done']]);
        const one = laneRun(l, ['status', ID]);
        expect(one.stdout).toContain('outcome: Outcome: done\n');
        expect(one.stdout).not.toContain('recorded:');
    });

    test('kills "resolve writes on any lane", "resolve writes twice": resolve is refused on done, running and unknown lanes and on a lane already resolved, and writes nothing', () => {
        const l = lab();
        fakeLane(l, ID, { texts: ['Outcome: done'] });
        const done = laneRun(l, ['resolve', ID, '--why', 'nothing to resolve']);
        expect(done.status).toBe(2);
        expect(done.stderr).toContain('not blocked');
        expect(existsSync(join(laneDir(l), 'resolved.txt'))).toBe(false);

        fakeLane(l, ID2, { texts: ['Outcome: blocked'], running: true });
        const running = laneRun(l, ['resolve', ID2, '--why', 'still running']);
        expect(running.status).toBe(2);
        expect(existsSync(join(laneDir(l, ID2), 'resolved.txt'))).toBe(false);

        expect(laneRun(l, ['resolve', 'P-2026-09-26-1700', '--why', 'x']).status).toBe(2);

        const third = 'P-2026-09-26-1642';
        fakeLane(l, third, { texts: ['Outcome: blocked'] });
        writeFileSync(join(laneDir(l, third), 'resolved.txt'), RESOLVED_LINE + '\n');
        const twice = laneRun(l, ['resolve', third, '--why', 'again']);
        expect(twice.status).toBe(2);
        expect(readFileSync(join(laneDir(l, third), 'resolved.txt'), 'utf8')).toBe(RESOLVED_LINE + '\n');
    });

    test('kills "resolve without --why", "the line not date · who · why": resolve on an exited blocked lane writes one line, then status reads resolved', () => {
        const l = lab();
        fakeLane(l, ID, { texts: ['Outcome: blocked'] });
        expect(laneRun(l, ['resolve', ID]).status).toBe(2);
        expect(laneRun(l, ['resolve', ID, '--why', '  ']).status).toBe(2);
        expect(existsSync(join(laneDir(l), 'resolved.txt'))).toBe(false);
        const r = laneRun(l, ['resolve', ID, '--why', 'fixed by the merge\nof 1234abcd', '--by', 'alfonso'], { env: { LANE_RUN_NOW: '2026-10-05T17:30' } });
        expect(r.status, r.stderr).toBe(0);
        expect(readFileSync(join(laneDir(l), 'resolved.txt'), 'utf8')).toBe('2026-10-05 17:30 · alfonso · fixed by the merge of 1234abcd\n');
        const all = laneRun(l, ['status', '--all']);
        expect(all.stdout.trimEnd().split('\n')[1].split(/\s+/).slice(0, 3)).toEqual([ID, 'exited', 'resolved']);
    });
});

// ── wait ─────────────────────────────────────────────────────────────────────

const ID2 = 'P-2026-09-26-1641';

/** Writes the file after ms, from a detached shell: the release of a FAKE_HOLD while spawnSync blocks. */
function releaseLater(file: string, ms: number) {
    spawn('/bin/sh', ['-c', `sleep ${ms / 1000}; : > "${file}"`], { detached: true, stdio: 'ignore' }).unref();
}

describe('lane-run wait', () => {
    test('kills "wait returns while the lane runs", "the status not printed": wait exits 0 once the session ends, with its status', () => {
        const l = lab();
        const hold = join(l.state, 'release');
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env: { FAKE_HOLD: hold } }).status).toBe(0);
        releaseLater(hold, 1000);
        const r = laneRun(l, ['wait', ID, '--max', '15']);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain(`lane: ${ID}`);
        expect(r.stdout).toContain('state: exited');
        expect(r.stdout).toContain('exit: 0');
    });

    test('kills "no timeout", "timeout reported as done", "the deadline a failure", "the timeout line dropped": a lane still running at the deadline exits 0 with the timeout line', () => {
        const l = lab();
        const hold = join(l.state, 'release');
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env: { FAKE_HOLD: hold } }).status).toBe(0);
        const t0 = Date.now();
        const r = laneRun(l, ['wait', ID, '--max', '1']);
        writeFileSync(hold, '');
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toBe(`timeout: ${ID} still running after 1 s\n`);
        expect(Date.now() - t0).toBeGreaterThanOrEqual(900);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    });

    test('kills "the 170 s cap ignored": --max 500 is refused with the reason', () => {
        const l = lab();
        fakeLane(l, ID, {});
        const r = laneRun(l, ['wait', ID, '--max', '500']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('170');
    });

    test('kills "--any watches the first id only": wait --any exits 0 when the second lane ends, the first still running', () => {
        const l = lab();
        const holdA = join(l.state, 'releaseA');
        const holdB = join(l.state, 'releaseB');
        writeFileSync(join(l.worktree, 'prompt2.md'), PROMPT.replace(ID, ID2));
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env: { FAKE_HOLD: holdA } }).status).toBe(0);
        expect(laneRun(l, ['start', l.worktree, 'prompt2.md'], { env: { FAKE_HOLD: holdB } }).status).toBe(0);
        releaseLater(holdB, 1000);
        const r = laneRun(l, ['wait', '--any', `${ID},${ID2}`, '--max', '15']);
        writeFileSync(holdA, '');
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain(`lane: ${ID2}`);
        expect(r.stdout).not.toContain(`lane: ${ID}\n`);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    });

    test('kills "an unknown lane waited on": a Prompt-ID with no lane folder exits 2', () => {
        const l = lab();
        const r = laneRun(l, ['wait', ID, '--max', '1']);
        expect(r.status).toBe(2);
    });
});

// ── probe ────────────────────────────────────────────────────────────────────

// A fake npx: `npx vite ... --port <n>` serves 200 on that port with the node
// that runs the suite (the child PATH starts with its directory), or exits at
// once with FAKE_VITE=dead; `npx tsx <file>` prints to both streams and exits
// with FAKE_PROBE_EXIT. Every call is recorded in npx.txt.
const FAKE_NPX = `#!/bin/sh
echo "npx $*" >> "$FAKE_STATE/npx.txt"
if [ "$1" = "vite" ]; then
  [ "$FAKE_VITE" = "dead" ] && exit 1
  port=""; prev=""
  for a in "$@"; do [ "$prev" = "--port" ] && port="$a"; prev="$a"; done
  exec node -e "require('http').createServer((q, s) => { s.writeHead(200); s.end('ok'); }).listen(Number(process.argv[1]), 'localhost')" "$port"
fi
if [ "$1" = "tsx" ]; then
  echo "probe ran: $2 url=$PROBE_URL"
  echo "a line on stderr" >&2
  exit \${FAKE_PROBE_EXIT:-0}
fi
exit 99
`;

function probeLab(): Lab & { probe: string } {
    const l = lab();
    writeFileSync(join(l.bin, 'npx'), FAKE_NPX);
    chmodSync(join(l.bin, 'npx'), 0o755);
    const probe = 'scripts/smoke/_tmp_probe_x.ts';
    mkdirSync(join(l.worktree, 'frontend', 'scripts', 'smoke'), { recursive: true });
    writeFileSync(join(l.worktree, 'frontend', probe), '// a probe\n');
    return { ...l, probe };
}

function freePort(): Promise<number> {
    return new Promise((res, rej) => {
        const s = createServer();
        s.once('error', rej);
        s.listen(0, 'localhost', () => {
            const a = s.address();
            s.close(() => res(typeof a === 'object' && a ? a.port : 0));
        });
    });
}

function listening(port: number): boolean {
    return spawnSync('/usr/sbin/lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN']).status === 0;
}

const npxCalls = (l: Lab) => (existsSync(join(l.state, 'npx.txt')) ? readFileSync(join(l.state, 'npx.txt'), 'utf8').trim().split('\n') : []);

describe('lane-run probe', () => {
    test('kills "the probe log not written", "the exit code lost", "no EXIT line", "no PROBE_URL", "vite left running": the probe runs against the served port and its code is lane-run\'s', async () => {
        const l = probeLab();
        const port = await freePort();
        const cfg = join(l.worktree, 'frontend', 'vite.probe.config.ts');
        writeFileSync(cfg, '// config\n');
        const r = laneRun(l, ['probe', l.worktree, l.probe, '--port', String(port), '--config', cfg, '--id', ID], { env: { FAKE_PROBE_EXIT: '5' } });
        expect(r.status, r.stderr).toBe(5);
        const log = readFileSync(join(laneDir(l), 'probe-_tmp_probe_x.log'), 'utf8');
        expect(log).toContain('server=200');
        expect(log).toContain(`probe ran: ${join(l.worktree, 'frontend', l.probe)} url=http://localhost:${port}/`);
        expect(log).toContain('a line on stderr');
        expect(log).toMatch(/\nEXIT=5\nend=\d{4}-\d{2}-\d{2}T/);
        expect(npxCalls(l)[0]).toBe(`npx vite --config ${cfg} --port ${port} --strictPort`);
        expect(listening(port)).toBe(false);
    });

    test('kills "the default config not generated", "no dated folder without --id": the config is written from the chat\'s shape and the log goes to probe-<date>', async () => {
        const l = probeLab();
        const port = await freePort();
        const r = laneRun(l, ['probe', l.worktree, l.probe, '--port', String(port)], { env: { LANE_RUN_NOW: NOW } });
        expect(r.status, r.stderr).toBe(0);
        const cfg = join(l.worktree, 'frontend', 'scripts', 'smoke', `_tmp_lane_vite_${port}.config.ts`);
        const text = readFileSync(cfg, 'utf8');
        expect(text).toContain("import base from '../../vite.config';");
        expect(text).toContain(`cacheDir: '/tmp/lane-vite-cache-${port}'`);
        expect(text).toContain(`server: { ...b.server, port: ${port}, strictPort: true }`);
        expect(npxCalls(l)[0]).toBe(`npx vite --config ${cfg} --port ${port} --strictPort`);
        expect(readFileSync(join(l.lanes, 'probe-2026-09-27', 'probe-_tmp_probe_x.log'), 'utf8')).toContain('EXIT=0');
        expect(listening(port)).toBe(false);
    });

    test('kills "3001 accepted": the port of the trunk\'s server is refused before anything runs', () => {
        const l = probeLab();
        const r = laneRun(l, ['probe', l.worktree, l.probe, '--port', '3001']);
        expect(r.status).toBe(2);
        // Not the busy-port refusal: 3001 may well be listening on this machine.
        expect(r.stderr).toContain('3001 is the trunk\'s dev server');
        expect(npxCalls(l)).toEqual([]);
    });

    test('kills "a busy port accepted": a port someone listens on is refused before anything runs', async () => {
        const l = probeLab();
        const port = await freePort();
        const busy: Server = createServer();
        await new Promise<void>((res) => busy.listen(port, 'localhost', () => res()));
        try {
            const r = laneRun(l, ['probe', l.worktree, l.probe, '--port', String(port)]);
            expect(r.status).toBe(2);
            expect(r.stderr).toContain('in use');
            expect(npxCalls(l)).toEqual([]);
        } finally {
            await new Promise<void>((res) => busy.close(() => res()));
        }
    });

    test('kills "a dead server waited on", "the probe run without a server": vite exiting before any 200 fails the probe at once', () => {
        const l = probeLab();
        const t0 = Date.now();
        const r = laneRun(l, ['probe', l.worktree, l.probe, '--port', '45999', '--id', ID], { env: { FAKE_VITE: 'dead' } });
        expect(r.status).toBe(1);
        expect(r.stderr).toContain('vite');
        expect(Date.now() - t0).toBeLessThan(10000);
        expect(npxCalls(l).some((c) => c.startsWith('npx tsx'))).toBe(false);
    });
});

// ── model by activity (RC-32) ────────────────────────────────────────────────

const LIGHT = 'claude-light-test';
const tierPrompt = (lane: string, dove: string | null, extraHeader = '') =>
    `# Prompt: tier\n\nPrompt-ID: ${ID}\nChat: C-2026-09-25-1353\nLane: ${lane}\nStatus: da eseguire\n${extraHeader}\n## COSA\n\nThe thing.\n` +
    (dove === null ? '' : `\n## DOVE\n\n${dove}\n`) + '\n## COME\n\nDo it.\n';

// RC-45 draws the tier of an eligible lane until 2026-11-08; the RC-32 table reads the rule as it applies outside the draw.
const AFTER_WINDOW = '2026-11-09T09:00';

/** Starts a lane on the prompt and runs it to its exit; the call claude received and the lane's tier.txt. */
function startTier(prompt: string, args: string[] = [], env: Record<string, string> = { LANE_RUN_LIGHT_MODEL: LIGHT }) {
    const l = lab();
    writeFileSync(join(l.worktree, 'tier.md'), prompt);
    const r = laneRun(l, ['start', l.worktree, 'tier.md', ...args], { env: { LANE_RUN_NOW: AFTER_WINDOW, ...env } });
    const ran = r.status === 0 && waitFor(join(laneDir(l), 'exit.txt'));
    const tierFile = join(laneDir(l), 'tier.txt');
    return { l, r, ran, call: calls(l)[0], tier: existsSync(tierFile) ? readFileSync(tierFile, 'utf8').trim() : null };
}

const TIER_CASES: Array<[string, string, string[], 'heavy' | 'light', string]> = [
    ['full', tierPrompt('full (more than 3 files)', '`docs/HARNESS-DOCS.md`'), [], 'heavy', 'Lane: full'],
    ['discovery, the report only', tierPrompt('discovery (read-only)', '`docs/discovery/discovery_2026-09-28_x.md`'), [], 'light', 'Lane: discovery, DOVE writes docs only'],
    ['discovery that writes code', tierPrompt('discovery (read-only)', '`docs/discovery/discovery_x.md` and `frontend/src/x.ts`'), [], 'heavy', 'Lane: discovery writes outside docs/'],
    ['fast, docs only, probes aside', tierPrompt('fast (docs only)', '`docs/log-inbox/harness.md`, `docs/HARNESS-DOCS.md`; probes `frontend/scripts/smoke/_tmp_x.ts`, shots in `~/.jjodel-lanes/shots/`'), [], 'light', 'Lane: fast, DOVE writes docs only'],
    ['fast, code', tierPrompt('fast (one file)', '`frontend/src/a.ts`'), [], 'heavy', 'in doubt'],
    ['no DOVE', tierPrompt('fast (docs only)', null), [], 'heavy', 'in doubt'],
    ['critical zone in the header', tierPrompt('fast (docs only)', '`docs/x.md`', 'Touches: `useJjomSync.ts`\n'), [], 'heavy', 'names useJjomSync.ts'],
    ['critical zone in DOVE', tierPrompt('fast (docs only)', '`docs/x.md`; it reads `canvasToJjom.ts`'), [], 'heavy', 'names canvasToJjom.ts'],
    ['governance', tierPrompt('fast (docs only)', '`docs/PROTOCOL.md` P16'), [], 'heavy', 'DOVE writes docs/PROTOCOL.md'],
    ['critical-zone go-ahead', tierPrompt('fast (docs only)', '`docs/x.md`'), ['--critical-zone-goahead', ID], 'heavy', '--critical-zone-goahead'],
];

describe('lane-run start, the model tier (RC-32)', () => {
    test('kills "light never picked", "--model not passed", "full not forced", "discovery that writes code not forced", "the critical zone ignored", "the header not read", "governance docs taken for docs", "the go-ahead not forced", "a probe path counted as a write", "tier not recorded", "tier not printed": each rule of the table picks its tier, recorded and printed', () => {
        for (const [name, prompt, args, tier, reason] of TIER_CASES) {
            const s = startTier(prompt, args);
            expect(s.r.status, name + ': ' + s.r.stderr).toBe(0);
            expect(s.ran, name).toBe(true);
            const model = tier === 'light' ? LIGHT : 'settings pin';
            expect(s.tier, name).toBe(`${tier} (${model}): ${s.tier?.split(': ').slice(1).join(': ')}`);
            expect(s.tier, name).toContain(reason);
            expect(s.r.stdout, name).toContain(`tier: ${s.tier}`);
            if (tier === 'light') expect(s.call.args.slice(-2), name).toEqual(['--model', LIGHT]);
            else expect(s.call.args, name).not.toContain('--model');
        }
    }, 60000);

    test('kills "--tier light accepted where the rule forces heavy": refused on full, discovery that writes code, the critical zone, governance and the go-ahead, before anything runs', () => {
        for (const i of [0, 2, 6, 8, 9]) {
            const [name, prompt, args] = TIER_CASES[i];
            const s = startTier(prompt, [...args, '--tier', 'light']);
            expect(s.r.status, name).toBe(2);
            expect(s.r.stderr, name).toContain('forces heavy');
            expect(s.call, name).toBeUndefined();
        }
    }, 60000);

    test('kills "--tier light refused in doubt", "--tier heavy ignored": --tier overrides a rule that does not force', () => {
        const up = startTier(TIER_CASES[4][1], ['--tier', 'light']);
        expect(up.r.status, up.r.stderr).toBe(0);
        expect(up.call.args.slice(-2)).toEqual(['--model', LIGHT]);
        expect(up.tier).toContain('--tier light');
        const down = startTier(TIER_CASES[3][1], ['--tier', 'heavy']);
        expect(down.r.status, down.r.stderr).toBe(0);
        expect(down.call.args).not.toContain('--model');
        expect(down.tier).toBe('heavy (settings pin): --tier heavy');
    });

    test('kills "light picked with no model", "--tier light with no model": while the light model is unset every lane runs heavy', () => {
        const s = startTier(TIER_CASES[3][1], [], { LANE_RUN_LIGHT_MODEL: '' });
        expect(s.r.status, s.r.stderr).toBe(0);
        expect(s.call.args).not.toContain('--model');
        expect(s.tier).toContain('heavy (settings pin): no light model set');
        const t = startTier(TIER_CASES[3][1], ['--tier', 'light'], { LANE_RUN_LIGHT_MODEL: '' });
        expect(t.r.status).toBe(2);
        expect(t.r.stderr).toContain('no light model');
    });

    test('kills "the constant not claude-sonnet-5-5", "a malformed id passed to claude": the light tier runs the id the owner chat set; a malformed id is refused', () => {
        const s = startTier(TIER_CASES[3][1], [], {});
        expect(s.r.status, s.r.stderr).toBe(0);
        expect(s.call.args.slice(-2)).toEqual(['--model', 'claude-sonnet-5-5']);
        const bad = startTier(TIER_CASES[3][1], [], { LANE_RUN_LIGHT_MODEL: 'claude sonnet' });
        expect(bad.r.status).toBe(2);
        expect(bad.r.stderr).toContain('malformed');
        expect(bad.call).toBeUndefined();
    });

    test('kills "resume changes the model": a resumed light lane passes no --model, the session keeps its own', () => {
        const s = startTier(TIER_CASES[3][1]);
        expect(s.call.args.slice(-2)).toEqual(['--model', LIGHT]);
        const r = laneRun(s.l, ['resume', ID, '--text', `[${ID}] GO`], { env: { LANE_RUN_LIGHT_MODEL: LIGHT } });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(s.l), 'exit.txt'))).toBe(true);
        expect(calls(s.l)[1].args).toEqual(['-p', '--resume', SESSION, '--output-format', 'stream-json', '--verbose', '--permission-mode', 'bypassPermissions', '--effort', 'high']);
    });

    test('kills "a merge session light", "the trial file written", "the tier not in the trailer": merge --launch runs a merge session heavy with a light model set (RC-68), writes no tier-trial.json, and says so in the prompt commit', () => {
        const { l, repo } = repoLab();
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch'], { cwd: repo, env: { ...MERGE_ENV, LANE_RUN_LIGHT_MODEL: LIGHT } });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(l.lanes, NEW_ID, 'tier.txt'), 'utf8').trim()).toBe(`heavy (settings pin): a merge session runs heavy (RC-68: the RC-59 light-tier trial closed, not measured)`);
        expect(gitIn(l, repo, ['log', '-1', '--format=%b'])).toContain('lane tier heavy (a merge session runs heavy (RC-68: the RC-59 light-tier trial closed, not measured))');
        expect(calls(l)[0].args).not.toContain('--model');
        expect(existsSync(join(l.lanes, 'board', 'tier-trial.json'))).toBe(false);
        expect(r.stdout).toContain(`tier: heavy (settings pin): a merge session runs heavy (RC-68: the RC-59 light-tier trial closed, not measured)`);
    });
});

// ── the tier draw (RC-45) ────────────────────────────────────────────────────

const IN_WINDOW = '2026-10-12T10:00';
const DRAW_LINE = /^(heavy|light) \((settings pin|claude-light-test)\): drawn \(RC-45\), (\d+)\/40$/;
const ledgerFile = (l: Lab) => join(l.lanes, 'rc45-draws.jsonl');
type Draw = { promptId: string; tier: string; at: string; by: string; n: number };
const ledger = (l: Lab): Draw[] =>
    existsSync(ledgerFile(l)) ? readFileSync(ledgerFile(l), 'utf8').split('\n').filter((x) => x.trim() !== '').map((x) => JSON.parse(x)) : [];

/** The ledger before a start: `n` draws of other lanes, then `extra`. */
function seedLedger(l: Lab, n: number, extra: Array<Partial<Draw>> = []) {
    mkdirSync(l.lanes, { recursive: true });
    const rows = Array.from({ length: n }, (_, i) => ({ promptId: `P-2026-10-01-${1000 + i}`, tier: i % 2 ? 'light' : 'heavy', at: '2026-10-01T10:00:00+0200', by: 'seed', n: i + 1 }));
    writeFileSync(ledgerFile(l), [...rows, ...extra].map((x) => JSON.stringify(x) + '\n').join(''));
}

/** A prompt the draw takes by default: `Lane: fast`, a DOVE writing code. */
const drawPrompt = (id: string, o: { lane?: string; dove?: string | null; body?: string } = {}) =>
    `# Prompt: a drawn lane\n\nPrompt-ID: ${id}\nChat: C-2026-10-10-1512\nLane: ${o.lane ?? 'fast (one file)'}\nStatus: da eseguire\n\n## COSA\n\nThe thing.\n${o.body ?? ''}` +
    (o.dove === null ? '' : `\n## DOVE\n\n${o.dove ?? '`frontend/src/a.ts` and its test'}\n`) + '\n## COME\n\nDo it.\n';

const pid = (hhmm: number) => `P-2026-10-10-${String(hhmm).padStart(4, '0')}`;

/** Starts `id` on `prompt` in the lab, in the draw window with a light model set, and runs it to its exit. */
function drawStart(l: Lab, id: string, prompt: string, args: string[] = [], env: Record<string, string> = {}) {
    const file = id + '.md';
    writeFileSync(join(l.worktree, file), prompt);
    const before = calls(l).length;
    const r = laneRun(l, ['start', l.worktree, file, ...args], { env: { LANE_RUN_LIGHT_MODEL: LIGHT, LANE_RUN_NOW: IN_WINDOW, ...env } });
    const ran = r.status === 0 && waitFor(join(laneDir(l, id), 'exit.txt'));
    const tierFile = join(laneDir(l, id), 'tier.txt');
    return {
        r, ran, call: calls(l)[before],
        tier: existsSync(tierFile) ? readFileSync(tierFile, 'utf8').trim() : null,
        draw: r.stdout.split('\n').find((x) => x.startsWith('draw: ')) ?? '',
    };
}

/** The drawn tier of a start, its tier.txt read whole: the model passed matches it and `n` is the expected count. */
function drawnTier(s: ReturnType<typeof drawStart>, n: number): 'heavy' | 'light' {
    const m = DRAW_LINE.exec(s.tier ?? '');
    expect(m, String(s.tier) + ' ' + s.r.stderr).not.toBeNull();
    const tier = m![1] as 'heavy' | 'light';
    expect(m![2]).toBe(tier === 'light' ? LIGHT : 'settings pin');
    expect(Number(m![3])).toBe(n);
    if (tier === 'light') expect(s.call.args.slice(-2)).toEqual(['--model', LIGHT]);
    else expect(s.call.args).not.toContain('--model');
    return tier;
}

describe('lane-run start, the tier draw (RC-45)', () => {
    test('kills "no draw", "the ledger not written", "n not the count after the append", "tier.txt without the draw", "the model not the drawn tier": an eligible lane appends one ledger line and runs the tier it drew', () => {
        const l = lab();
        seedLedger(l, 2);
        const id = pid(2001);
        const s = drawStart(l, id, drawPrompt(id));
        expect(s.r.status, s.r.stderr).toBe(0);
        expect(s.ran).toBe(true);
        const tier = drawnTier(s, 3);
        const rows = ledger(l);
        expect(rows).toHaveLength(3);
        expect(rows[2]).toEqual({ promptId: id, tier, at: expect.stringMatching(/^2026-10-12T10:00:00[+-]\d{4}$/), by: 'lane-run', n: 3 });
        expect(s.r.stdout).toContain('tier: ' + s.tier);
        expect(s.draw).toContain('drawn (RC-45)');
    });

    test('kills "always heavy", "always light": over fresh Prompt-IDs both tiers come out, each lane on the tier it drew', () => {
        const l = lab();
        const seen = new Set<string>();
        for (let i = 0; i < 30 && seen.size < 2; i++) {
            const s = drawStart(l, pid(2100 + i), drawPrompt(pid(2100 + i)));
            expect(s.r.status, s.r.stderr).toBe(0);
            seen.add(drawnTier(s, i + 1));
            expect(ledger(l)[i].tier).toBe(s.tier!.split(' ')[0]);
        }
        expect([...seen].sort()).toEqual(['heavy', 'light']);
    }, 60000);

    test('kills "full drawn", "another Lane word drawn", "discovery drawn", "docs-only drawn", "no DOVE drawn", "critical zone drawn", "governance drawn", "go-ahead drawn": a lane outside the draw runs by the rule and writes no ledger line', () => {
        const l = lab();
        const cases: Array<[string, { lane?: string; dove?: string | null }, string[], string]> = [
            ['Lane: full', { lane: 'full (more than 3 files)' }, [], 'heavy (settings pin): Lane: full'],
            ['Lane: two-phase', { lane: 'two-phase (discovery, then the fix)' }, [], 'heavy (settings pin): in doubt: Lane: two-phase, DOVE writes outside docs/'],
            ['discovery that writes code', { lane: 'discovery (read-only)' }, [], 'heavy (settings pin): Lane: discovery writes outside docs/'],
            ['discovery, the report only', { lane: 'discovery (read-only)', dove: '`docs/discovery/discovery_x.md`' }, [], `light (${LIGHT}): Lane: discovery, DOVE writes docs only`],
            ['fast, docs only', { dove: '`docs/HARNESS-DOCS.md`' }, [], `light (${LIGHT}): Lane: fast, DOVE writes docs only`],
            ['fast, no DOVE', { dove: null }, [], 'heavy (settings pin): in doubt: Lane: fast, no DOVE'],
            ['critical zone', { dove: '`frontend/src/a.ts`; it reads `useJjomSync.ts`' }, [], 'heavy (settings pin): names useJjomSync.ts'],
            ['governance', { dove: '`frontend/src/a.ts` and `CLAUDE.md`' }, [], 'heavy (settings pin): DOVE writes CLAUDE.md'],
            ['go-ahead', {}, ['--critical-zone-goahead', pid(2209)], 'heavy (settings pin): --critical-zone-goahead'],
        ];
        // The draw line names why, where the tier line cannot tell it.
        const why: Record<string, string> = { 'Lane: two-phase': 'Lane: two-phase', 'fast, docs only': 'DOVE writes docs only', 'fast, no DOVE': 'no DOVE', 'critical zone': 'forces heavy' };
        cases.forEach(([name, o, args, line], i) => {
            const id = pid(2201 + i);
            const s = drawStart(l, id, drawPrompt(id, o), args);
            expect(s.r.status, name + ': ' + s.r.stderr).toBe(0);
            expect(s.tier, name).toBe(line);
            expect(s.draw, name).toMatch(/^draw: not eligible/);
            if (why[name]) expect(s.draw, name).toContain(why[name]);
        });
        expect(ledger(l)).toEqual([]);
    }, 60000);

    test('kills "the count window ignored", "the date window ignored", "a window off by one": the 40th draw and 2026-11-08 still draw; after 40 draws or on 2026-11-09 the rule applies', () => {
        const a = lab();
        seedLedger(a, 39);
        const s40 = drawStart(a, pid(2301), drawPrompt(pid(2301)));
        drawnTier(s40, 40);
        const s41 = drawStart(a, pid(2302), drawPrompt(pid(2302)));
        expect(s41.r.status, s41.r.stderr).toBe(0);
        expect(s41.tier).toBe('heavy (settings pin): in doubt: Lane: fast, DOVE writes outside docs/');
        expect(s41.draw).toContain('window');
        expect(ledger(a)).toHaveLength(40);

        const b = lab();
        const last = drawStart(b, pid(2303), drawPrompt(pid(2303)), [], { LANE_RUN_NOW: '2026-11-08T23:59' });
        drawnTier(last, 1);
        const after = drawStart(b, pid(2304), drawPrompt(pid(2304)), [], { LANE_RUN_NOW: AFTER_WINDOW });
        expect(after.r.status, after.r.stderr).toBe(0);
        expect(after.tier).toBe('heavy (settings pin): in doubt: Lane: fast, DOVE writes outside docs/');
        expect(after.draw).toContain('window');
        expect(ledger(b)).toHaveLength(1);
    }, 60000);

    test('kills "--tier accepted on an eligible lane", "the refusal without the way out", "a refused start draws": --tier heavy and --tier light are refused before anything runs, naming RC-45 and --no-draw', () => {
        const l = lab();
        for (const [i, t] of ['heavy', 'light'].entries()) {
            const id = pid(2401 + i);
            const s = drawStart(l, id, drawPrompt(id), ['--tier', t]);
            expect(s.r.status, t).toBe(2);
            expect(s.r.stderr, t).toContain('RC-45');
            expect(s.r.stderr, t).toContain('--no-draw');
            expect(s.call, t).toBeUndefined();
            expect(existsSync(laneDir(l, id)), t).toBe(false);
        }
        expect(ledger(l)).toEqual([]);
    });

    test('kills "--no-draw not recorded", "--no-draw drawing anyway", "--tier ignored after --no-draw", "an empty reason accepted": the draw is skipped, tier.txt says why, the rule or --tier applies', () => {
        const l = lab();
        const a = drawStart(l, pid(2501), drawPrompt(pid(2501)), ['--no-draw', 'changes the MODELS demo']);
        expect(a.r.status, a.r.stderr).toBe(0);
        expect(a.tier).toBe('heavy (settings pin): in doubt: Lane: fast, DOVE writes outside docs/; not drawn (RC-45): changes the MODELS demo');
        expect(a.draw).toContain('--no-draw');
        const b = drawStart(l, pid(2502), drawPrompt(pid(2502)), ['--no-draw', 'a re-run of a light lane', '--tier', 'light']);
        expect(b.r.status, b.r.stderr).toBe(0);
        expect(b.tier).toBe(`light (${LIGHT}): --tier light (the rule: in doubt: Lane: fast, DOVE writes outside docs/); not drawn (RC-45): a re-run of a light lane`);
        expect(b.call.args.slice(-2)).toEqual(['--model', LIGHT]);
        for (const bad of [['--no-draw'], ['--no-draw', ''], ['--no-draw', '   ']]) {
            const s = drawStart(l, pid(2503), drawPrompt(pid(2503)), bad);
            expect(s.r.status, bad.join(' ')).toBe(2);
            expect(s.call, bad.join(' ')).toBeUndefined();
        }
        const full = drawStart(l, pid(2504), drawPrompt(pid(2504), { lane: 'full (more than 3 files)' }), ['--no-draw', 'nothing to skip']);
        expect(full.r.status, full.r.stderr).toBe(0);
        expect(full.tier).toBe('heavy (settings pin): Lane: full');
        expect(ledger(l)).toEqual([]);
    });

    test('kills "a second start draws again": a start that failed after its draw is started again on the same tier, the ledger unchanged', () => {
        const l = lab();
        const id = pid(2601);
        const first = drawStart(l, id, drawPrompt(id), [], { FAKE_MODE: 'noid' });
        expect(first.r.status).toBe(1);
        const drawn = (/^(heavy|light) /.exec(first.tier ?? '') || [])[1];
        expect(drawn).toBeDefined();
        expect(ledger(l)).toHaveLength(1);
        const second = drawStart(l, id, drawPrompt(id));
        expect(second.r.status, second.r.stderr).toBe(0);
        expect(drawnTier(second, 1)).toBe(drawn);
        expect(ledger(l)).toHaveLength(1);
        expect(second.draw).toContain('ledger');
    });

    test('kills "header and ledger disagreeing accepted", "a Lane line naming no tier accepted": both are refused before anything runs, naming both sides', () => {
        const l = lab();
        const id = pid(2701);
        seedLedger(l, 0, [{ promptId: id, tier: 'heavy', at: '2026-10-10T17:00:00+0200', by: 'chat', n: 1 }]);
        const s = drawStart(l, id, drawPrompt(id, { lane: 'fast (one file; tier drawn (RC-45): light)' }));
        expect(s.r.status).toBe(2);
        expect(s.r.stderr).toContain('ledger');
        expect(s.r.stderr).toContain('Lane line');
        expect(s.r.stderr).toMatch(/heavy[\s\S]*light|light[\s\S]*heavy/);
        expect(s.call).toBeUndefined();
        expect(ledger(l)).toHaveLength(1);
        const bare = drawStart(l, pid(2702), drawPrompt(pid(2702), { lane: 'fast (one file; tier drawn (RC-45))' }));
        expect(bare.r.status).toBe(2);
        expect(bare.r.stderr).toContain('tier drawn (RC-45)');
        expect(bare.call).toBeUndefined();
    });

    test('kills "the header draw ignored", "the header draw drawn again", "a header draw left out of the count", "--tier against a draw accepted": a Lane-line draw runs its tier, the ledger entry reused or recorded once', () => {
        const l = lab();
        // P-2026-10-10-1756's shape: a Lane-line draw, no DOVE the rule can read, its draw in the ledger.
        const id = pid(2801);
        seedLedger(l, 1, [{ promptId: id, tier: 'light', at: '2026-10-10T17:52:42+0200', by: 'chat', n: 2 }]);
        const held = drawStart(l, id, drawPrompt(id, { lane: 'fast (two lookups; tier drawn (RC-45): light)', dove: null }));
        expect(held.r.status, held.r.stderr).toBe(0);
        expect(drawnTier(held, 2)).toBe('light');
        expect(ledger(l)).toHaveLength(2);

        const id2 = pid(2802);
        const recorded = drawStart(l, id2, drawPrompt(id2, { lane: 'fast (one file; tier drawn (RC-45): heavy)' }), ['--tier', 'heavy'], { LANE_RUN_NOW: AFTER_WINDOW });
        expect(recorded.r.status, recorded.r.stderr).toBe(0);
        expect(drawnTier(recorded, 3)).toBe('heavy');
        const rows = ledger(l);
        expect(rows).toHaveLength(3);
        expect(rows[2]).toMatchObject({ promptId: id2, tier: 'heavy', n: 3 });
        expect(rows[2].by).toContain('Lane line');

        const id3 = pid(2803);
        const against = drawStart(l, id3, drawPrompt(id3, { lane: 'fast (one file; tier drawn (RC-45): light)' }), ['--tier', 'heavy']);
        expect(against.r.status).toBe(2);
        expect(against.r.stderr).toContain('RC-45');
        expect(against.call).toBeUndefined();
        const undo = drawStart(l, id3, drawPrompt(id3, { lane: 'fast (one file; tier drawn (RC-45): light)' }), ['--no-draw', 'rescue it']);
        expect(undo.r.status).toBe(2);
        expect(undo.r.stderr).toContain('--no-draw cannot undo a draw');
        expect(undo.call).toBeUndefined();
        expect(ledger(l)).toHaveLength(3);
    });

    test('kills "a light draw falls back to heavy with no light model", "a refused light draw redrawn": the start is refused after the draw is recorded, and stays refused', () => {
        const l = lab();
        let light = '';
        let heavy = 0;
        for (let i = 0; i < 30 && (!light || !heavy); i++) {
            const id = pid(2900 + i);
            const s = drawStart(l, id, drawPrompt(id), [], { LANE_RUN_LIGHT_MODEL: '' });
            const row = ledger(l).find((x) => x.promptId === id);
            expect(row, id).toBeDefined();
            if (row!.tier === 'light') {
                light = id;
                expect(s.r.status).toBe(2);
                expect(s.r.stderr).toContain('no light model');
                expect(s.call).toBeUndefined();
            } else {
                heavy++;
                expect(s.r.status, s.r.stderr).toBe(0);
                expect(s.call.args).not.toContain('--model');
            }
        }
        expect(light).not.toBe('');
        expect(heavy).toBeGreaterThan(0);
        const n = ledger(l).length;
        const again = drawStart(l, light, drawPrompt(light), [], { LANE_RUN_LIGHT_MODEL: '' });
        expect(again.r.status).toBe(2);
        expect(again.r.stderr).toContain('no light model');
        expect(ledger(l)).toHaveLength(n);
    }, 60000);

    test('kills "a light draw run where the rule forces heavy": a ledger light on a lane the rule forces heavy is refused', () => {
        const l = lab();
        const id = pid(3001);
        seedLedger(l, 0, [{ promptId: id, tier: 'light', at: '2026-10-10T17:00:00+0200', by: 'chat', n: 1 }]);
        const s = drawStart(l, id, drawPrompt(id, { lane: 'full (more than 3 files)' }));
        expect(s.r.status).toBe(2);
        expect(s.r.stderr).toContain('forces heavy');
        expect(s.call).toBeUndefined();
    });

    test('kills "the inline DOVE line not read", "the inline paragraph read past its blank line", "an inline line read over ## DOVE": a `DOVE:` paragraph is the DOVE of a prompt without `## DOVE`', () => {
        const l = lab();
        const next = '\nAnother paragraph names `frontend/src/z.ts`.\n';
        const inline = drawStart(l, pid(3101), drawPrompt(pid(3101), { dove: null, body: '\nDOVE: `frontend/src/a.ts`, and one test\nfile beside it.\n' }));
        expect(inline.r.status, inline.r.stderr).toBe(0);
        drawnTier(inline, 1);
        const docs = drawStart(l, pid(3102), drawPrompt(pid(3102), { dove: null, body: '\n**DOVE**: `docs/x.md`, one entry.\n' + next }));
        expect(docs.tier).toBe(`light (${LIGHT}): Lane: fast, DOVE writes docs only`);
        const section = drawStart(l, pid(3103), drawPrompt(pid(3103), { dove: '`docs/x.md`', body: '\nDOVE: `frontend/src/a.ts`\n' }));
        expect(section.tier).toBe(`light (${LIGHT}): Lane: fast, DOVE writes docs only`);
        expect(ledger(l)).toHaveLength(1);
    });

    test('kills "chain --tier accepted on an eligible lane", "a chained lane not drawn", "chain --no-draw not passed on": the chain refuses --tier before writing anything; without it the lane draws at its start; --no-draw reaches the start', () => {
        const l = lab();
        const repo = join(dirname(l.home), 'chain-repo');
        mkdirSync(repo, { recursive: true });
        gitIn(l, repo, ['init', '-q', '-b', 'trunk']);
        commitFiles(l, repo, 'base', { 'README.md': 'x\n' });
        const id = pid(3201);
        const p1 = join(l.home, 'p1.md');
        writeFileSync(p1, drawPrompt(id));
        const env = { ...GIT_ENV, LANE_RUN_LIGHT_MODEL: LIGHT, LANE_RUN_NOW: IN_WINDOW };
        const refused = laneRun(l, ['chain', repo, p1, '--tier', 'light'], { env });
        expect(refused.status).toBe(2);
        expect(refused.stderr).toContain('RC-45');
        expect(existsSync(join(l.lanes, 'chain-' + id))).toBe(false);
        expect(ledger(l)).toEqual([]);
        const r = laneRun(l, ['chain', repo, p1], { env });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l, id), 'exit.txt'), 15000)).toBe(true);
        expect(readFileSync(join(laneDir(l, id), 'tier.txt'), 'utf8').trim()).toMatch(DRAW_LINE);
        expect(ledger(l)).toHaveLength(1);
        expect(gitIn(l, repo, ['log', '-1', '--format=%b'])).toContain('lane tier drawn at its start (RC-45)');

        const id2 = pid(3202);
        const p2 = join(l.home, 'p2.md');
        writeFileSync(p2, drawPrompt(id2));
        const skipped = laneRun(l, ['chain', repo, p2, '--no-draw', 'a chained re-run'], { env });
        expect(skipped.status, skipped.stderr).toBe(0);
        expect(waitFor(join(laneDir(l, id2), 'exit.txt'), 15000)).toBe(true);
        expect(readFileSync(join(laneDir(l, id2), 'tier.txt'), 'utf8').trim()).toBe('heavy (settings pin): in doubt: Lane: fast, DOVE writes outside docs/; not drawn (RC-45): a chained re-run');
        expect(ledger(l)).toHaveLength(1);
    });

    test('kills "a merge session drawn", "a ledger line that does not parse read as no draw", "a merge blocked by the ledger": a broken ledger refuses a start, naming its line, and a merge, which never reads it, runs heavy (RC-68)', () => {
        const { l, repo } = repoLab();
        seedLedger(l, 1);
        writeFileSync(ledgerFile(l), readFileSync(ledgerFile(l), 'utf8') + '{"promptId": "P-2026-10-01-1001", tier: light}\n');
        const id = pid(3301);
        const s = drawStart(l, id, drawPrompt(id));
        expect(s.r.status).toBe(2);
        expect(s.r.stderr).toContain(ledgerFile(l) + ':2 ');
        expect(s.call).toBeUndefined();
        const r = laneRun(l, ['merge', 'feat', '--into', 'trunk', '--launch'], { cwd: repo, env: { ...MERGE_ENV, LANE_RUN_LIGHT_MODEL: LIGHT } });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(l.lanes, NEW_ID, 'exit.txt'))).toBe(true);
        expect(readFileSync(join(l.lanes, NEW_ID, 'tier.txt'), 'utf8').trim()).toBe(`heavy (settings pin): a merge session runs heavy (RC-68: the RC-59 light-tier trial closed, not measured)`);
        expect(readFileSync(ledgerFile(l), 'utf8').split('\n').filter(Boolean)).toHaveLength(2);
    });
});

// ── the brief of a discovery report (P16) ────────────────────────────────────

const REPORT_REL = 'docs/discovery/discovery_2026-09-28_brief.md';
const report = (brief: number | null, first = true) => {
    const lead = '# Discovery: a report\n\nPrompt-ID: ' + ID + '\n\n';
    const b = brief === null ? '' : '## 0. Answer in brief\n\n' + Array.from({ length: brief - 1 }, (_, i) => '- line ' + (i + 1)).join('\n') + '\n\n';
    const rest = '## 1. Objective\n\nText.\n';
    return lead + (first ? b + rest : rest + b);
};

/** An exited lane in l.worktree whose log wrote the report through the Write tool (or through a shell, with no tool call named). */
function reportLane(l: Lab, text: string, viaWrite = true) {
    mkdirSync(join(l.worktree, 'docs', 'discovery'), { recursive: true });
    writeFileSync(join(l.worktree, REPORT_REL), text);
    const dir = laneDir(l);
    mkdirSync(dir, { recursive: true });
    const tool = { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', name: viaWrite ? 'Write' : 'Bash', input: viaWrite ? { file_path: join(l.worktree, REPORT_REL), content: text } : { command: 'cat > report' } }] } };
    const other = { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', name: 'Read', input: { file_path: join(l.worktree, 'docs/discovery/discovery_2026-09-27_other.md') } }] } };
    writeFileSync(join(dir, 'log.jsonl'), [other, tool].map((e) => JSON.stringify(e)).join('\n') + '\n' + assistant('Outcome: hard-stop') + '\n');
    writeFileSync(join(dir, 'worktree.txt'), l.worktree + '\n');
    writeFileSync(join(dir, 'started.txt'), String(Date.now() - 60000) + '\n');
    writeFileSync(join(dir, 'pid.txt'), '999999\n');
    writeFileSync(join(dir, 'exit.txt'), '0\n');
}

describe('lane-run status, the brief of the report', () => {
    test('kills "a long brief not flagged", "the cap off by one", "a missing brief not flagged", "a brief that is not first accepted": status warns above 40 lines, without the heading, or when it is not the first section', () => {
        for (const [text, warn] of [
            [report(41), `warning: ${REPORT_REL}: the brief runs 41 lines, above 40 (P16)`],
            [report(40), null],
            [report(null), `warning: ${REPORT_REL}: no "## 0. Answer in brief" (P16)`],
            [report(10, false), `warning: ${REPORT_REL}: "## 0. Answer in brief" is not the first section (P16)`],
        ] as const) {
            const l = lab();
            reportLane(l, text);
            const r = laneRun(l, ['status', ID]);
            expect(r.status, r.stderr).toBe(0);
            const lines = r.stdout.split('\n').filter((x) => x.startsWith('warning:'));
            expect(lines).toEqual(warn === null ? [] : [warn]);
        }
    });

    test('kills "the report read from the prompt", "a report read by the lane taken for its own": only the report the lane wrote is judged', () => {
        const l = lab();
        reportLane(l, report(41));
        mkdirSync(join(l.worktree, 'docs', 'discovery'), { recursive: true });
        writeFileSync(join(l.worktree, 'docs/discovery/discovery_2026-09-27_other.md'), report(null));
        const r = laneRun(l, ['status', ID]);
        expect(r.stdout.split('\n').filter((x) => x.startsWith('warning:'))).toEqual([`warning: ${REPORT_REL}: the brief runs 41 lines, above 40 (P16)`]);
    });

    test('kills "no git fallback": a report written through a shell is found in the commits that carry the Prompt-ID', () => {
        const l = lab();
        const env = { ...l.env, GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@t.invalid', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@t.invalid' };
        spawnSync('git', ['init', '-q', '-b', 'b'], { cwd: l.worktree, env });
        reportLane(l, report(null), false);
        spawnSync('git', ['add', '--', REPORT_REL], { cwd: l.worktree, env });
        spawnSync('git', ['commit', '-q', '-m', `docs: the report (${ID})`, '--', REPORT_REL], { cwd: l.worktree, env });
        const r = laneRun(l, ['status', ID]);
        expect(r.stdout).toContain(`warning: ${REPORT_REL}: no "## 0. Answer in brief" (P16)`);
    });
});

// ── status: the prompt's Status after the lane closed ────────────────────────

/** An exited lane in l.worktree closing on `Outcome: <word>`, its prompt reading `Status: <status>` (named by prompt.txt, or found under docs/prompts). */
function closedLane(l: Lab, status: string, word: string, viaPromptTxt = true) {
    const rel = viaPromptTxt ? 'prompt.md' : 'docs/prompts/claude_2026-09-26_1640_prompt_a_lane.md';
    mkdirSync(dirname(join(l.worktree, rel)), { recursive: true });
    writeFileSync(join(l.worktree, rel), PROMPT.replace('Status: da eseguire', 'Status: ' + status));
    const dir = laneDir(l);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'log.jsonl'), assistant('Closing report.\nOutcome: ' + word) + '\n');
    writeFileSync(join(dir, 'worktree.txt'), l.worktree + '\n');
    if (viaPromptTxt) writeFileSync(join(dir, 'prompt.txt'), join(l.worktree, rel) + '\n');
    writeFileSync(join(dir, 'started.txt'), String(Date.now() - 60000) + '\n');
    writeFileSync(join(dir, 'pid.txt'), '999999\n');
    writeFileSync(join(dir, 'exit.txt'), '0\n');
    return rel;
}

describe('lane-run status, the prompt Status after the close', () => {
    test('kills "no warning on an unflipped prompt", "the warning on a flipped prompt", "the warning on question or blocked", "the hard-stop not warned": an exited lane on done or hard-stop whose prompt still reads da eseguire is warned, and only that one', () => {
        const FLIPPED = 'eseguito 2026-09-26 · lane feat · 1234567 · verifica visiva passata 2026-09-26 (chat)';
        for (const [status, word, warned] of [
            ['da eseguire', 'done', true],
            ['da eseguire', 'hard-stop', true],
            [FLIPPED, 'done', false],
            [FLIPPED, 'hard-stop', false],
            ['da eseguire', 'question', false],
            ['da eseguire', 'blocked', false],
        ] as const) {
            const l = lab();
            const rel = closedLane(l, status, word);
            const r = laneRun(l, ['status', ID]);
            expect(r.status, r.stderr).toBe(0);
            const lines = r.stdout.split('\n').filter((x) => x.startsWith('warning:'));
            expect(lines, status + ' / ' + word).toEqual(warned ? [`warning: ${rel}: \`Status: da eseguire\` after \`Outcome: ${word}\`; the closure commit owes the flip (P16, RC-17)`] : []);
        }
    });

    test('kills "the docs/prompts fallback dropped": a lane with no prompt.txt is judged on the docs/prompts file whose header holds its id', () => {
        const l = lab();
        const rel = closedLane(l, 'da eseguire', 'hard-stop', false);
        const r = laneRun(l, ['status', ID]);
        expect(r.stdout.split('\n').filter((x) => x.startsWith('warning:'))).toEqual([
            `warning: ${rel}: \`Status: da eseguire\` after \`Outcome: hard-stop\`; the closure commit owes the flip (P16, RC-17)`,
        ]);
    });

    test('kills "the warning while the lane runs": a running lane whose prompt reads da eseguire is not warned', () => {
        const l = lab();
        const hold = join(l.state, 'release');
        const events = join(l.state, 'events.jsonl');
        writeFileSync(events, assistant('Phase 1.\nOutcome: done') + '\n');
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env: { FAKE_HOLD: hold, FAKE_EVENTS: events } }).status).toBe(0);
        const r = laneRun(l, ['status', ID]);
        writeFileSync(hold, '');
        expect(r.stdout).toContain('state: running');
        expect(r.stdout).not.toContain('warning:');
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        expect(laneRun(l, ['status', ID]).stdout).toContain('warning: ');
    });
});

// ── monitor ──────────────────────────────────────────────────────────────────

describe('lane-run monitor', { timeout: 60000 }, () => {
    const started: number[] = [];
    afterAll(() => {
        for (const pid of started) {
            try {
                process.kill(pid, 'SIGTERM');
            } catch {
                // already gone
            }
        }
    });

    const freePort = () =>
        new Promise<number>((res) => {
            const s = createServer();
            s.listen(0, '127.0.0.1', () => {
                const port = (s.address() as { port: number }).port;
                s.close(() => res(port));
            });
        });

    const fetchText = async (port: number, path: string) => {
        const r = await fetch(`http://127.0.0.1:${port}${path}`);
        return { status: r.status, text: await r.text() };
    };

    test('kills "3001 accepted", "a port in use taken": both are refused before anything starts', async () => {
        const l = lab();
        const r = laneRun(l, ['monitor', '--port', '3001', '--no-open']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('3001');
        const busy: Server = createServer();
        await new Promise<void>((ok) => busy.listen(0, '127.0.0.1', () => ok()));
        const port = (busy.address() as { port: number }).port;
        const b = laneRun(l, ['monitor', '--port', String(port), '--no-open']);
        await new Promise<void>((ok) => busy.close(() => ok()));
        expect(b.status).toBe(2);
        expect(b.stderr).toContain('in use');
        expect(existsSync(join(l.lanes, '_monitor', 'pid.txt'))).toBe(false);
    });

    test('kills "the monitor not started", "the lanes of another HOME": monitor starts trace-monitor, which outlives lane-run and serves the lanes of ~/.jjodel-lanes', async () => {
        const l = lab();
        mkdirSync(laneDir(l), { recursive: true });
        writeFileSync(join(laneDir(l), 'log.jsonl'), assistant('Outcome: done') + '\n');
        writeFileSync(join(laneDir(l), 'exit.txt'), '0\n');
        const port = await freePort();
        const r = laneRun(l, ['monitor', '--port', String(port), '--no-open']);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain(`monitor: http://127.0.0.1:${port}/`);
        const pid = Number(readFileSync(join(l.lanes, '_monitor', 'pid.txt'), 'utf8'));
        started.push(pid);
        expect(r.stdout).toContain(`pid: ${pid}`);
        expect((await fetchText(port, '/health')).status).toBe(200);
        const idx = JSON.parse((await fetchText(port, '/index.json')).text);
        const lane = idx.nodes.find((n: { type: string; id: string }) => n.type === 'lane' && n.id === ID);
        expect(lane.outcome).toBe('done');
        process.kill(pid, 'SIGTERM');
    });
});

// ── start --auto (RC-36) ─────────────────────────────────────────────────────

const AUTO_FLAGS = ['--disallowedTools', 'WebFetch,WebSearch', '--strict-mcp-config'];
const GH_ENV = { GH_TOKEN: 'tok-1', GITHUB_TOKEN: 'tok-2', GH_CONFIG_DIR: '/somewhere/with/credentials' };

describe('lane-run start --auto (RC-36)', () => {
    test('kills "the go-ahead allowed with --auto": --auto with --critical-zone-goahead is refused before anything runs', () => {
        const l = lab();
        const r = laneRun(l, ['start', l.worktree, 'prompt.md', '--auto', '--critical-zone-goahead', ID]);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('--auto refuses --critical-zone-goahead');
        expect(existsSync(laneDir(l))).toBe(false);
        expect(calls(l)).toEqual([]);
    });

    test('kills "a dry render launched": --auto refuses a prompt whose Status is not da eseguire', () => {
        const l = lab();
        writeFileSync(join(l.worktree, 'dry.md'), PROMPT.replace('Status: da eseguire', 'Status: dry render, not launchable'));
        const r = laneRun(l, ['start', l.worktree, 'dry.md', '--auto']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('Status: da eseguire');
        expect(calls(l)).toEqual([]);
    });

    test('kills "the web tools kept", "the MCP servers kept", "GH_TOKEN kept", "GITHUB_TOKEN kept", "GH_CONFIG_DIR not emptied", "no auto.json", "a go-ahead inherited": the call claude receives under --auto', () => {
        const l = lab();
        const r = laneRun(l, ['start', l.worktree, 'prompt.md', '--auto'], { env: { ...GH_ENV, JJODEL_CRITICAL_ZONE_GOAHEAD: ID } });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        const [c] = calls(l);
        expect(c.args).toEqual(['-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'bypassPermissions', ...AUTO_FLAGS, '--effort', 'high']);
        expect(c.ghtoken).toBe('unset');
        expect(c.githubtoken).toBe('unset');
        expect(c.goahead).toBe('unset');
        const empty = join(laneDir(l), 'gh-empty');
        expect(c.ghconfig).toBe(empty);
        expect(readdirSync(empty)).toEqual([]);
        const auto = JSON.parse(readFileSync(join(laneDir(l), 'auto.json'), 'utf8'));
        expect(auto.flags).toEqual(AUTO_FLAGS);
        expect(auto.ghConfigDir).toBe(empty);
        expect(typeof auto.at).toBe('number');
        expect(r.stdout).toContain('auto: ');
    });

    test('kills "resume drops the auto flags", "resume restores the credentials", "resume passes a go-ahead": a resume of an --auto lane keeps its flags and environment', () => {
        const l = lab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md', '--auto'], { env: GH_ENV }).status).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        // A goahead.txt that appears in an automatic lane is flagged by the ledger and never passed on.
        writeFileSync(join(laneDir(l), 'goahead.txt'), ID + '\n');
        const r = laneRun(l, ['resume', ID, '--text', 'GO'], { env: GH_ENV });
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        const c = calls(l)[1];
        expect(c.args).toEqual(['-p', '--resume', SESSION, '--output-format', 'stream-json', '--verbose', '--permission-mode', 'bypassPermissions', ...AUTO_FLAGS, '--effort', 'high']);
        expect(c.ghtoken).toBe('unset');
        expect(c.githubtoken).toBe('unset');
        expect(c.ghconfig).toBe(join(laneDir(l), 'gh-empty'));
        expect(c.goahead).toBe('unset');
    });

    test('kills "auto by default": without --auto the GitHub variables pass through, no auto flag, no auto.json', () => {
        const l = lab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env: GH_ENV }).status).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        const [c] = calls(l);
        expect(c.args).not.toContain('--strict-mcp-config');
        expect(c.ghtoken).toBe('tok-1');
        expect(c.ghconfig).toBe('/somewhere/with/credentials');
        expect(existsSync(join(laneDir(l), 'auto.json'))).toBe(false);
    });
});

// ── track: the lane's card on GitHub (RC-44) ─────────────────────────────────

const FAKE_GH = resolve(HERE, 'fixtures', 'fake-gh.cjs');
const TRACK_ID = 'P-2026-10-11-1600';
const TRACK_WRITES = /^(issue (create|edit|close|reopen)|project item-(add|edit)|api -X PATCH)/;
const ISSUE_1 = 'https://github.com/jjodel-modeling/jjodel-lanes/issues/1';

/** A prompt in the front rule's scope: `front`, the header lines naming its front; `title`, its first line. */
const trackPrompt = (front: string[] = ['Front: harness'], title = '# Prompt: a tracked lane') =>
    `${title}\n\nPrompt-ID: ${TRACK_ID}\nChat: C-2026-10-10-1256\nRequest: none (a test lane)\nLane: fast\nDepends: none\n${front.join('\n')}\nStatus: da eseguire\n\n` +
    'Worktree: `~/jjodel-w-tracked`, branch `tracked`.\n\n## COSA\n\nDo the thing.\n';

/** Tracking on: the enable switch of the lab's HOME. */
function trackOn(l: Lab) {
    mkdirSync(join(l.lanes, '_tracking'), { recursive: true });
    writeFileSync(join(l.lanes, '_tracking', 'config.json'), '{}\n');
}

/** A lab whose prompt.md is in the front rule's scope, with the fake gh as LANE_TRACK_GH; tracking on unless `on` is false. */
function trackLab(o: { on?: boolean; mode?: string; prompt?: string } = {}): Lab {
    const l = lab();
    writeFileSync(join(l.worktree, 'prompt.md'), o.prompt ?? trackPrompt());
    const gh = join(l.state, 'gh');
    writeFileSync(gh, `#!/bin/sh\nexec '${process.execPath}' '${FAKE_GH}' "$@"\n`);
    chmodSync(gh, 0o755);
    l.env.LANE_TRACK_GH = gh;
    l.env.FAKE_GH_STATE = l.state;
    if (o.mode) l.env.FAKE_GH_MODE = o.mode;
    if (o.on !== false) trackOn(l);
    return l;
}

const ghCalls = (l: Lab): string[][] => {
    const file = join(l.state, 'gh-calls.jsonl');
    return existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((x) => JSON.parse(x)) : [];
};
const ghWrites = (l: Lab, verb?: string) => ghCalls(l).filter((a) => TRACK_WRITES.test(a.join(' ')) && (!verb || a.slice(0, 2).join(' ') === verb));
const ghState = (l: Lab) => JSON.parse(readFileSync(join(l.state, 'gh.json'), 'utf8'));
const ghColumn = (l: Lab) => {
    const s = ghState(l);
    return String(s.status[s.items[s.issues[0].url]] || '').replace(/^opt-/, '');
};
const ghLabels = (l: Lab) => ghState(l).issues[0].labels.map((x: { name: string }) => x.name);
const cardOf = (out: string) => out.split('\n').find((x) => x.startsWith('card: ')) ?? '';
const trackExit = (l: Lab) => join(laneDir(l, TRACK_ID), 'exit.txt');

describe('lane-run track (RC-44)', () => {
    test('start refuses a prompt in the front rule\'s scope with no Front: line or an unknown front, before anything runs (start refusal dropped)', () => {
        const l = trackLab({ prompt: trackPrompt([]) });
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('no `Front:` line in the header');
        expect(r.stderr).toContain('(P13, RC-44)');
        writeFileSync(join(l.worktree, 'prompt.md'), trackPrompt(['Front: nope']));
        const u = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(u.status).toBe(2);
        expect(u.stderr).toContain('unknown front "nope"');
        expect(calls(l)).toEqual([]);
        expect(ghCalls(l)).toEqual([]);
        expect(existsSync(laneDir(l, TRACK_ID))).toBe(false);
    });

    test('a prompt before FRONT_FROM needs no Front: line; with tracking off, start and status each print one card line saying so (enable switch dropped)', () => {
        const l = trackLab({ on: false, prompt: PROMPT });
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        expect(cardOf(r.stdout)).toBe('card: tracking off (no ' + join(l.lanes, '_tracking', 'config.json') + ')');
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        expect(cardOf(laneRun(l, ['status', ID]).stdout)).toContain('card: tracking off');
        expect(ghCalls(l)).toEqual([]);
    });

    test('start puts the card In progress on its front\'s milestone, the body without the prompt\'s text, and the lane runs (start not tracked)', () => {
        const l = trackLab();
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('session: ' + SESSION);
        expect(cardOf(r.stdout)).toBe('card: ' + ISSUE_1 + ' · In progress');
        const [issue] = ghState(l).issues;
        expect(issue.title).toBe(TRACK_ID + ' · Prompt: a tracked lane');
        expect(issue.milestone).toEqual({ number: 2, title: 'harness' });
        expect(issue.body).toContain('- Branch: tracked');
        expect(issue.body).toContain('- Worktree: worktree');
        expect(issue.body).not.toContain('Do the thing');
        expect(ghColumn(l)).toBe('In progress');
        expect(waitFor(trackExit(l))).toBe(true);
    });

    test('start, the exit seen by status, a resume and status again: one issue create and one item, the card following the lane (card file not read)', () => {
        const l = trackLab();
        const events = join(l.state, 'events.jsonl');
        writeFileSync(events, assistant('A question.\nOutcome: question') + '\n');
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env: { FAKE_EVENTS: events } }).status).toBe(0);
        expect(waitFor(trackExit(l))).toBe(true);
        expect(cardOf(laneRun(l, ['status', TRACK_ID]).stdout)).toBe('card: ' + ISSUE_1 + ' · In progress (waiting:question)');
        expect(ghLabels(l)).toEqual(['waiting:question']);
        const hold = join(l.state, 'release');
        const r = laneRun(l, ['resume', TRACK_ID, '--text', '[' + TRACK_ID + '] Answer: yes.'], { env: { FAKE_HOLD: hold } });
        expect(r.status, r.stderr).toBe(0);
        expect(cardOf(r.stdout)).toBe('card: ' + ISSUE_1 + ' · In progress');
        expect(ghLabels(l)).toEqual([]);
        expect(cardOf(laneRun(l, ['status', TRACK_ID]).stdout)).toBe('card: ' + ISSUE_1 + ' · In progress');
        writeFileSync(hold, '');
        expect(waitFor(trackExit(l))).toBe(true);
        expect(ghWrites(l, 'issue create')).toHaveLength(1);
        expect(ghWrites(l, 'project item-add')).toHaveLength(1);
        expect(ghState(l).issues).toHaveLength(1);
    });

    test('a lost card file is healed by the search on the title, not by a second create (title search dropped)', () => {
        const l = trackLab();
        expect(laneRun(l, ['start', l.worktree, 'prompt.md']).status).toBe(0);
        expect(waitFor(trackExit(l))).toBe(true);
        unlinkSync(join(l.lanes, '_tracking', TRACK_ID + '.json'));
        const r = laneRun(l, ['status', TRACK_ID]);
        expect(cardOf(r.stdout)).toBe('card: ' + ISSUE_1 + ' · In progress (outcome:unparsed)');
        expect(ghWrites(l, 'issue create')).toHaveLength(1);
        expect(ghState(l).issues).toHaveLength(1);
    });

    test('gh exits 1: the lane runs, and the card line and the card file say why (fail open dropped)', () => {
        const l = trackLab({ mode: 'fail' });
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        expect(r.stdout).toContain('session: ' + SESSION);
        expect(cardOf(r.stdout)).toBe('card: tracking skipped: gh project view: error connecting to api.github.com');
        expect(JSON.parse(readFileSync(join(l.lanes, '_tracking', TRACK_ID + '.json'), 'utf8')).error).toBe('gh project view: error connecting to api.github.com');
        expect(waitFor(trackExit(l))).toBe(true);
        const s = laneRun(l, ['status', TRACK_ID]);
        expect(s.status).toBe(0);
        expect(s.stdout).toContain('state: exited');
        expect(cardOf(s.stdout)).toBe('card: tracking skipped: gh project view: error connecting to api.github.com');
    });

    test('a token without the project scope: `tracking skipped: missing project scope`, nothing written, the lane runs', () => {
        const l = trackLab({ mode: 'noscope' });
        const r = laneRun(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        expect(cardOf(r.stdout)).toBe('card: tracking skipped: missing project scope');
        expect(calls(l)).toHaveLength(1);
        expect(ghWrites(l)).toEqual([]);
        expect(waitFor(trackExit(l))).toBe(true);
    });

    test('a discovery\'s hard stop waits for Phase 2; after the GO the next hard stop waits for the visual check (GO not read)', () => {
        const l = trackLab({ prompt: trackPrompt(['Front: harness'], '# Prompt: a lane, Phase 1 discovery') });
        const events = join(l.state, 'events.jsonl');
        writeFileSync(events, assistant('Report written.\nOutcome: hard-stop') + '\n');
        const env = { FAKE_EVENTS: events };
        expect(laneRun(l, ['start', l.worktree, 'prompt.md'], { env }).status).toBe(0);
        expect(waitFor(trackExit(l))).toBe(true);
        expect(cardOf(laneRun(l, ['status', TRACK_ID]).stdout)).toBe('card: ' + ISSUE_1 + ' · In review (waiting:phase-2)');
        const g = laneRun(l, ['go', TRACK_ID, '--smoke', 'the chat read the report'], { env });
        expect(g.status, g.stderr).toBe(0);
        expect(waitFor(trackExit(l))).toBe(true);
        expect(cardOf(laneRun(l, ['status', TRACK_ID]).stdout)).toBe('card: ' + ISSUE_1 + ' · In review (waiting:visual)');
        expect(ghLabels(l)).toEqual(['waiting:visual']);
    });

    test('two track calls at once create one issue: the second waits on the lock and reads the card file (lock dropped)', async () => {
        const l = trackLab({ on: false });
        expect(laneRun(l, ['start', l.worktree, 'prompt.md']).status).toBe(0);
        expect(waitFor(trackExit(l))).toBe(true);
        trackOn(l);
        const env = { ...l.env, FAKE_GH_CREATE_MS: '1500' };
        const run = () =>
            new Promise<string>((done) => {
                const c = spawn(process.execPath, [SCRIPT, 'track', TRACK_ID], { cwd: l.home, env });
                let out = '';
                c.stdout.on('data', (d) => (out += d));
                c.on('close', () => done(out));
            });
        const outs = await Promise.all([run(), run()]);
        expect(ghWrites(l, 'issue create')).toHaveLength(1);
        for (const out of outs) expect(cardOf(out)).toBe('card: ' + ISSUE_1 + ' · In progress (outcome:unparsed)');
    }, 30000);

    test('--sync on a repo with one prompt not started: the dry run writes nothing, the sync creates its Ready card, a second sync writes nothing (Ready row dropped)', () => {
        const l = trackLab();
        const repo = join(l.home, 'repo');
        mkdirSync(repo);
        gitIn(l, repo, ['init', '-q', '-b', 'trunk']);
        commitFiles(l, repo, 'docs: two prompts', {
            'docs/prompts/claude_2026-10-11_1600_prompt_tracked.md': trackPrompt(),
            'docs/prompts/claude_2026-10-10_2359_prompt_older.md': PROMPT.replace(ID, 'P-2026-10-10-2359'),
        });
        const dry = laneRun(l, ['track', '--sync', '--dry-run'], { cwd: repo });
        expect(dry.status, dry.stderr).toBe(0);
        expect(dry.stdout).toContain('card ' + TRACK_ID + ': dry run: gh issue create');
        expect(dry.stdout).not.toContain('P-2026-10-10-2359');
        expect(ghWrites(l)).toEqual([]);
        const r = laneRun(l, ['track', '--sync'], { cwd: repo });
        expect(r.status, r.stderr).toBe(0);
        // Only the card lines: the sync also reports the milestones of the fronts the live
        // docs/harness/fronts.json marks closed, which this lab's fake gh does not know.
        const cards = (out: string) => out.split('\n').filter((x) => x.startsWith('card ')).join('\n');
        expect(cards(r.stdout)).toBe('card ' + TRACK_ID + ': ' + ISSUE_1 + ' · Ready');
        expect(ghColumn(l)).toBe('Ready');
        const n = ghWrites(l).length;
        const again = laneRun(l, ['track', '--sync'], { cwd: repo });
        expect(cards(again.stdout)).toBe(cards(r.stdout));
        expect(ghWrites(l)).toHaveLength(n);
    });

    test('--sync outside a worktree is refused; with tracking off it says so and calls no gh', () => {
        const l = trackLab({ on: false });
        expect(laneRun(l, ['track', '--sync']).status).toBe(2);
        const repo = join(l.home, 'repo');
        mkdirSync(repo);
        gitIn(l, repo, ['init', '-q', '-b', 'trunk']);
        const r = laneRun(l, ['track', '--sync'], { cwd: repo });
        expect(r.stdout.trim()).toBe('sync: tracking off (no ' + join(l.lanes, '_tracking', 'config.json') + ')');
        expect(ghCalls(l)).toEqual([]);
    });
});
