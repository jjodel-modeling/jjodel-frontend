import { describe, test, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync, realpathSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// B3a (P-2026-10-18-1205): lane-run's effort and model per launch (AM-1, AM-7),
// runs.jsonl, and the decisions and log entries start injects into the lane input
// (AM-5). lane-run.mjs runs as a child process against the fake `claude` of
// laneRun.test.ts (the same script, kept here because a test file is not imported);
// the two CLIs of the injection read a fixture register and log under the worktree,
// through their --root. A test name states the mutation that turns it red.

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(HERE, '..', '..', 'lane-run.mjs');

// Before FRONT_FROM: the front rule of start does not apply, a Front: line is only read by the injection.
const ID = 'P-2026-09-30-1000';
const SESSION = '0b7c2a10-5f43-4a7e-9b1e-3c2d1e0f9a88';
const LIGHT_CONSTANT = 'claude-sonnet-5-5';

const FAKE_CLAUDE = `#!/bin/sh
{
  echo "--- call"
  for a in "$@"; do echo "arg=$a"; done
  echo "stdin=$(cat | tr '\\n' ' ')"
} >> "$FAKE_STATE/calls.txt"
echo '{"type":"system","subtype":"init","session_id":"'"$FAKE_SESSION"'"}'
if [ -n "$FAKE_EVENTS" ]; then cat "$FAKE_EVENTS"; fi
exit \${FAKE_EXIT:-0}
`;

const REGISTER = [
    '# Decisions',
    '',
    '## Processo',
    '',
    '- **RC-16** (2026-08-05) — The pin. Original text of RC-16.',
    '- **RC-32** (2026-09-20) — Model by activity. Amends RC-16: light lanes run the light model.',
    '- **RC-45** (2026-10-10) — The draw, not cited by the prompt.',
    '',
    '## Serie R-SIM',
    '',
    '- **R-SIM-3** (2026-08-06) — A simulation rule.',
    '',
].join('\n');

const entry = (heading: string, body: string) => `## ${heading}\n**Prompt**: x\n**Notes**: ${body}\n\n`;
const LOG = '# Log\n\n' + entry('2026-10-01 — feat: the lane it depends on (P-2026-09-01-1000)', 'DEPENDS-BODY-MARKER') + entry('2026-09-29 — fix: unrelated (P-2026-09-29-0900)', 'UNRELATED-BODY');
const INBOX = '# log-inbox — lane «harness»\n\n---\n\n' + entry('2026-10-02 — docs: a harness entry (P-2026-10-02-0800)', 'INBOX-BODY');

const dirs: string[] = [];
afterAll(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

interface Lab {
    root: string;
    home: string;
    worktree: string;
    state: string;
    env: Record<string, string>;
}

function prompt(o: { lane?: string; dove?: string; extra?: string; body?: string } = {}): string {
    return `# Prompt: a lane\n\nPrompt-ID: ${ID}\nChat: C-2026-09-30-0900\nLane: ${o.lane ?? 'full'}\nStatus: da eseguire\n${o.extra ?? ''}\n## COSA\n\n${o.body ?? 'Do the thing.'}\n` +
        (o.dove ? `\n## DOVE\n\n${o.dove}\n` : '');
}

/** A HOME, a worktree holding prompt.md, the fake claude on the PATH; with `docs`, the fixture register and log. */
function lab(text: string, opts: { docs?: boolean; settings?: object; log?: string } = {}): Lab {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-run-routing-')));
    dirs.push(root);
    const home = join(root, 'home');
    const worktree = join(root, 'worktree');
    const state = join(root, 'state');
    const bin = join(root, 'bin');
    for (const d of [home, worktree, state, bin]) mkdirSync(d, { recursive: true });
    writeFileSync(join(bin, 'claude'), FAKE_CLAUDE);
    chmodSync(join(bin, 'claude'), 0o755);
    writeFileSync(join(worktree, 'prompt.md'), text);
    if (opts.docs) {
        mkdirSync(join(worktree, 'docs', 'log-inbox'), { recursive: true });
        writeFileSync(join(worktree, 'docs', 'decisions.md'), REGISTER);
        writeFileSync(join(worktree, 'docs', 'claude-code-log.md'), opts.log ?? LOG);
        writeFileSync(join(worktree, 'docs', 'log-inbox', 'harness.md'), INBOX);
    }
    if (opts.settings) {
        mkdirSync(join(worktree, '.claude'), { recursive: true });
        writeFileSync(join(worktree, '.claude', 'settings.json'), JSON.stringify(opts.settings));
    }
    // RC-57: LANE_RUN_LOADAVG, so the real load never defers a start of this lab.
    const env: Record<string, string> = { HOME: home, PATH: `${bin}:/usr/bin:/bin`, FAKE_STATE: state, FAKE_SESSION: SESSION, LANE_RUN_LOADAVG: '0' };
    return { root, home, worktree, state, env };
}

function laneRun(l: Lab, args: string[], env: Record<string, string> = {}) {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: l.home, env: { ...l.env, ...env }, encoding: 'utf8', timeout: 30000 });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function calls(l: Lab): string[][] {
    const file = join(l.state, 'calls.txt');
    if (!existsSync(file)) return [];
    return readFileSync(file, 'utf8').split('--- call\n').filter((c) => c.trim() !== '')
        .map((c) => c.split('\n').filter((x) => x.startsWith('arg=')).map((x) => x.slice(4)));
}

function waitFor(file: string, ms = 10000): boolean {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        if (existsSync(file)) return true;
        spawnSync('/bin/sleep', ['0.05']);
    }
    return existsSync(file);
}

const laneDir = (l: Lab) => join(l.home, '.jjodel-lanes', ID);
const runs = (l: Lab) => readFileSync(join(laneDir(l), 'runs.jsonl'), 'utf8').trim().split('\n').map((x) => JSON.parse(x));
const valueAfter = (args: string[], flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);

/** start, then the exit of its run. */
function started(l: Lab, extra: string[] = [], env: Record<string, string> = {}) {
    const r = laneRun(l, ['start', l.worktree, 'prompt.md', ...extra], env);
    expect(r.status, r.stderr).toBe(0);
    expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    return r;
}

describe('lane-run: optional compact context', () => {
    function configure(l: Lab, profile: unknown) {
        const root = join(l.home, '.jjodel-lanes');
        mkdirSync(root, { recursive: true });
        writeFileSync(join(root, 'compact.json'), JSON.stringify(profile));
    }

    test('start and resume filter only named synced plugins and record the batching request', () => {
        const l = lab(prompt());
        const profile = { disableSynced: ['slides', 'mail'], batchReads: true };
        configure(l, profile);
        started(l);
        expect(laneRun(l, ['resume', ID, '--text', 'next']).status).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        const launches = calls(l);
        expect(launches).toHaveLength(2);
        for (const args of launches) {
            expect(JSON.parse(valueAfter(args, '--settings')!)).toEqual({ enabledPlugins: { 'slides@synced': false, 'mail@synced': false } });
            expect(valueAfter(args, '--append-system-prompt')).toContain('independent searches');
            expect(valueAfter(args, '--effort')).toBe('high');
            expect(valueAfter(args, '--permission-mode')).toBe('bypassPermissions');
        }
        expect(valueAfter(launches[1], '--resume')).toBe(SESSION);
        expect(runs(l).map((r) => r.compact)).toEqual([profile, profile]);
    });

    test('plugin filtering and batching can be measured independently', () => {
        const a = lab(prompt());
        configure(a, { disableSynced: ['slides'] });
        started(a);
        expect(calls(a)[0]).toContain('--settings');
        expect(calls(a)[0]).not.toContain('--append-system-prompt');
        const b = lab(prompt());
        configure(b, { batchReads: true });
        started(b);
        expect(calls(b)[0]).not.toContain('--settings');
        expect(calls(b)[0]).toContain('--append-system-prompt');
    });

    test('a local opt-out, an invalid name or arbitrary settings preserve the original launch', () => {
        for (const profile of [{ disableSynced: ['lane'] }, { disableSynced: ['x@builtin'] }, { batchReads: true, hooks: {} }, { batchReads: true }]) {
            const l = lab(prompt());
            configure(l, profile);
            const optOut = Object.keys(profile).length === 1 && profile.batchReads;
            const r = started(l, [], optOut ? { LANE_RUN_COMPACT: '0' } : {});
            expect(r.stderr.includes('ignoring ')).toBe(!optOut);
            expect(calls(l)[0]).not.toContain('--settings');
            expect(calls(l)[0]).not.toContain('--append-system-prompt');
            expect(runs(l)[0]).not.toHaveProperty('compact');
        }
    });
});

// RC-65 (P-2026-12-15-1645): start reads compact.json; every later launch of the lane inherits the
// `compact` of its last runs.jsonl line, and the file (or LANE_RUN_COMPACT=0) can only turn it off.
describe('lane-run: the compact profile is sticky per lane (RC-65)', () => {
    const A = { disableSynced: ['slides'], batchReads: true };
    const B = { disableSynced: ['mail'], batchReads: false };
    const FLAGS_TODAY = ['-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'bypassPermissions'];
    const compactFile = (home: string) => join(home, '.jjodel-lanes', 'compact.json');
    function put(home: string, profile: unknown) {
        mkdirSync(dirname(compactFile(home)), { recursive: true });
        writeFileSync(compactFile(home), JSON.stringify(profile));
    }
    const settingsOf = (args: string[]) => valueAfter(args, '--settings');
    const flagsOf = (p: { disableSynced: string[] }) => JSON.stringify({ enabledPlugins: Object.fromEntries(p.disableSynced.map((n) => [n + '@synced', false])) });
    function resumed(l: Lab, env: Record<string, string> = {}) {
        const r = laneRun(l, ['resume', ID, '--text', 'next'], env);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        return r;
    }

    test('kills "the file is read at the wrong place": no file, start and resume pass exactly the arguments of before', () => {
        const l = lab(prompt());
        started(l);
        resumed(l);
        const [s, r] = calls(l);
        expect(s).toEqual([...FLAGS_TODAY, '--effort', 'high']);
        expect(r).toEqual(['-p', '--resume', SESSION, ...FLAGS_TODAY.slice(1), '--effort', 'high']);
        expect(runs(l).map((x) => 'compact' in x)).toEqual([false, false]);
    });

    test('kills "resume reads the file": started without a profile, a resume with the file present stays off', () => {
        const l = lab(prompt());
        started(l);
        put(l.home, A);
        resumed(l);
        expect(calls(l)[1]).not.toContain('--settings');
        expect(calls(l)[1]).not.toContain('--append-system-prompt');
        expect(runs(l)[1]).not.toHaveProperty('compact');
    });

    test('kills "resume takes the file\'s profile": started with A, resumed and GO\'d with B in the file, both run A', () => {
        const l = lab(prompt());
        put(l.home, A);
        started(l);
        put(l.home, B);
        resumed(l);
        const g = laneRun(l, ['go', ID, '--smoke', 'checked']);
        expect(g.status, g.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        const launches = calls(l);
        expect(launches).toHaveLength(3);
        for (const args of launches) {
            expect(settingsOf(args)).toBe(flagsOf(A));
            expect(valueAfter(args, '--append-system-prompt')).toContain('independent searches');
        }
        expect(runs(l).map((x) => x.compact)).toEqual([A, A, A]);
    });

    test('kills "off does not win on resume" and "off is not sticky": a removed file or LANE_RUN_COMPACT=0 turns the lane off for good', () => {
        for (const off of ['removed', 'switch'] as const) {
            const l = lab(prompt());
            put(l.home, A);
            started(l);
            if (off === 'removed') rmSync(compactFile(l.home));
            resumed(l, off === 'switch' ? { LANE_RUN_COMPACT: '0' } : {});
            put(l.home, A);
            resumed(l);
            const launches = calls(l);
            expect(launches).toHaveLength(3);
            expect(settingsOf(launches[0])).toBe(flagsOf(A));
            for (const args of launches.slice(1)) {
                expect(args).not.toContain('--settings');
                expect(args).not.toContain('--append-system-prompt');
            }
            expect(runs(l).map((x) => x.compact ?? null)).toEqual([A, null, null]);
        }
    });

    test('kills "an invalid file is only ignored at start": an invalid file at a resume gives the original arguments', () => {
        const l = lab(prompt());
        put(l.home, A);
        started(l);
        put(l.home, { disableSynced: ['lane'] });
        const r = resumed(l);
        expect(r.stderr).toContain('ignoring ');
        expect(calls(l)[1]).not.toContain('--settings');
        expect(runs(l)[1]).not.toHaveProperty('compact');
    });
});

// P-2026-12-16-0100 (amends RC-65 (1)): a third key, `disableConnectors`, puts
// "disableClaudeAiConnectors": true into the --settings of the profile; validation, stickiness
// and «off always wins» extended, not changed.
describe('lane-run: the disableConnectors key of the compact profile (P-2026-12-16-0100)', () => {
    const A = { disableSynced: ['slides'], batchReads: true };
    const C = { disableConnectors: true };
    const C_RECORDED = { disableSynced: [], batchReads: false, disableConnectors: true };
    const compactFile = (home: string) => join(home, '.jjodel-lanes', 'compact.json');
    function put(home: string, profile: unknown) {
        mkdirSync(dirname(compactFile(home)), { recursive: true });
        writeFileSync(compactFile(home), JSON.stringify(profile));
    }
    function resumed(l: Lab, env: Record<string, string> = {}) {
        const r = laneRun(l, ['resume', ID, '--text', 'next'], env);
        expect(r.status, r.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        return r;
    }
    const settingsOf = (args: string[]) => {
        const v = valueAfter(args, '--settings');
        return v === null ? null : JSON.parse(v);
    };

    test('kills "the key not read", "the key not passed", "the key not recorded": alone, it passes only disableClaudeAiConnectors, at start and on resume', () => {
        const l = lab(prompt());
        put(l.home, C);
        started(l);
        resumed(l);
        for (const args of calls(l)) {
            expect(settingsOf(args)).toEqual({ disableClaudeAiConnectors: true });
            expect(args).not.toContain('--append-system-prompt');
        }
        expect(runs(l).map((x) => x.compact)).toEqual([C_RECORDED, C_RECORDED]);
    });

    test('kills "the key replaces the plugins", "two --settings": with disableSynced both go into one --settings', () => {
        const l = lab(prompt());
        put(l.home, { ...A, disableConnectors: true });
        started(l);
        const args = calls(l)[0];
        expect(args.filter((x) => x === '--settings')).toHaveLength(1);
        expect(settingsOf(args)).toEqual({ enabledPlugins: { 'slides@synced': false }, disableClaudeAiConnectors: true });
    });

    test('kills "a non-boolean accepted", "false recorded as a profile": a string key makes the file invalid, false alone is no profile', () => {
        for (const [profile, invalid] of [[{ disableConnectors: 'yes' }, true], [{ disableConnectors: false }, false]] as const) {
            const l = lab(prompt());
            put(l.home, profile);
            const r = started(l);
            expect(r.stderr.includes('ignoring '), JSON.stringify(profile)).toBe(invalid);
            expect(calls(l)[0]).not.toContain('--settings');
            expect(runs(l)[0]).not.toHaveProperty('compact');
        }
    });

    test('kills "a profile without the key changed", "resume takes the new key", "off loses to the key": stickiness and off-wins hold with the key', () => {
        // Started on A, the file then asks for connectors: the lane stays A, recorded without the key.
        const a = lab(prompt());
        put(a.home, A);
        started(a);
        put(a.home, { ...A, disableConnectors: true });
        resumed(a);
        expect(settingsOf(calls(a)[1])).toEqual({ enabledPlugins: { 'slides@synced': false } });
        expect(runs(a).map((x) => x.compact)).toEqual([A, A]);
        // Started on C, the file then holds A: the lane stays C.
        const c = lab(prompt());
        put(c.home, C);
        started(c);
        put(c.home, A);
        resumed(c);
        expect(settingsOf(calls(c)[1])).toEqual({ disableClaudeAiConnectors: true });
        // Started on C, then LANE_RUN_COMPACT=0: off for good.
        const o = lab(prompt());
        put(o.home, C);
        started(o);
        resumed(o, { LANE_RUN_COMPACT: '0' });
        resumed(o);
        expect(calls(o).slice(1).every((args) => !args.includes('--settings'))).toBe(true);
        expect(runs(o).map((x) => x.compact ?? null)).toEqual([C_RECORDED, null, null]);
    });
});

// P-2026-12-16-0100 (amends RC-32): tierRule reads the paths DOVE writes, not the ones it forbids or
// reads. The two DOVE texts of P-2026-12-15-2345, verbatim: Phase 1 (read-only) and its Phase 2 GO.
describe('lane-run: the tier rule reads writes, not mentions (P-2026-12-16-0100)', () => {
    const PHASE1 = [
        'Write only: `docs/discovery/discovery_2026-12-15_fixed_prefix.md` (mandatory, P4: objective, files analysed with full',
        'paths, method per figure, findings, risks, open questions), its RC-58 index file under `docs/discovery/index/`, the log',
        'entry in `docs/log-inbox/harness.md`, the Status flip in this prompt. Read: `CLAUDE.md`, `AGENTS.md`, `.claude/`,',
        '`frontend/scripts/hooks/`, `docs/PROTOCOL.md`, `~/.jjodel-lanes/` (read-only), `~/.claude/` (read-only, names and sizes',
        'only for anything personal). No edit to `CLAUDE.md`, `.claude/`, `lane-run.mjs` or `~/.jjodel-lanes/compact.json`.',
    ].join('\n');
    const PHASE2 = '6. DOVE for Phase 2: `CLAUDE.md`, `AGENTS.md` and the nested pairs your §4 creates, `frontend/scripts/hooks/rule-triggers.json` (or wherever it lives), `docs/PROTOCOL.md`, `docs/harness/evidence-rules.md`, `docs/lir/README.md`, `docs/CODEBASE-MAP.md`, the two skills under `.claude/skills/`, `frontend/scripts/gates/check-docs.ts` and its tests, `docs/decisions.md`, the log entry in `docs/log-inbox/harness.md`. Nothing under `frontend/src/` except the new nested `CLAUDE.md`/`AGENTS.md` files. If a hook under `.claude/` or `.claude/settings.json` denies an edit you need (the skills, `CLAUDE.md`), stop and report which rule: do not work around it.';
    const reasonOf = (lane: string, dove: string) => {
        const l = lab(prompt({ lane, dove }));
        started(l, ['--no-draw', 'test']);
        return runs(l)[0];
    };

    test('kills "a prohibition read as a write", "a Read: list read as a write": Phase 1 is not «DOVE writes CLAUDE.md», and as a fast lane it writes docs only', () => {
        expect(reasonOf('full (discovery, Phase 1 read-only)', PHASE1).reason).toMatch(/^Lane: full;/);
        const fast = reasonOf('fast', PHASE1);
        expect(fast.reason).toMatch(/^Lane: fast, DOVE writes docs only;/);
        expect(fast.tier).toBe('light');
    });

    test('kills "every mention dropped": the Phase 2 GO writes CLAUDE.md', () => {
        expect(reasonOf('fast', PHASE2).reason).toMatch(/^DOVE writes CLAUDE\.md;/);
    });

    test('kills "a mixed sentence read as a prohibition", "except ignored": in doubt the path is a write', () => {
        expect(reasonOf('fast', 'Write `docs/a.md`, no edit to `CLAUDE.md`.').reason).toMatch(/^DOVE writes CLAUDE\.md;/);
        expect(reasonOf('fast', '`docs/a.md`. Nothing in `CLAUDE.md` except its header.').reason).toMatch(/^DOVE writes CLAUDE\.md;/);
        expect(reasonOf('fast', '`docs/a.md`. Read `CLAUDE.md` and edit its header.').reason).toMatch(/^DOVE writes CLAUDE\.md;/);
    });
});

// The fresh paths (RC-60) need a fake that stops at a ceiling or writes a committed Phase 1 report:
// a minimal copy of the one in laneRunCeilings.test.ts.
describe('lane-run: the fresh launches inherit the compact profile (RC-65)', () => {
    const FID = 'P-2026-09-26-1700';
    const REPORT = 'docs/discovery/discovery_2026-12-14_fixture.md';
    const FPROMPT = `# Prompt: a lane\n\nPrompt-ID: ${FID}\nChat: C-2026-12-13-1850\nLane: fast\nStatus: da eseguire\n\n## COSA\n\nDo the thing.\n`;
    const FAKE = `
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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
// The first run swaps the machine's profile before it exits: what follows must not read it.
if (n === 1 && process.env.FAKE_SWAP) writeFileSync(join(process.env.JJODEL_LANES_DIR, 'compact.json'), process.env.FAKE_SWAP);
if (n === 1 && process.env.FAKE_REPORT) {
    mkdirSync('docs/discovery', { recursive: true });
    writeFileSync('${REPORT}', '# Report\\n\\nPHASE-ONE-FINDINGS\\n');
    git('add', '${REPORT}'); git('commit', '-q', '-m', 'report');
    out({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write', input: { file_path: join(process.cwd(), '${REPORT}') } }] } });
    out({ type: 'assistant', message: { content: [{ type: 'text', text: 'Outcome: hard-stop' }] } });
} else if (n === 1 && process.env.FAKE_CEILING) {
    out({ type: 'assistant', message: { id: 'm' + n, usage: { input_tokens: 250001 }, content: [{ type: 'text', text: 'Outcome: hard-stop' }] } });
    writeFileSync(join(lane, 'ceiling-stop.json'), JSON.stringify({ schema: 1, session, logFrom: Number(process.env.JJODEL_LANE_LOG_FROM), context: 250001, at: new Date().toISOString() }));
    const head = git('rev-parse', 'HEAD');
    writeFileSync(join(lane, 'handoff.md'), 'Session: ' + session + '\\nHead: ' + head + '\\nBase: ' + head + '\\nContinuation: context-ceiling\\n\\n' +
        '## Read windows\\n\\n- prompt.md lines 1-9 blob ' + git('hash-object', 'prompt.md') + '\\n\\n' +
        ['Task', 'Scope', 'Decisions taken', 'Evidence', 'Current diff', 'Remaining checks'].map((s) => '## ' + s + '\\n\\nVerified ' + s + '.\\n').join('\\n'));
    writeFileSync(join(lane, 'handoff.diff'), git('diff', '--binary', head));
} else {
    out({ type: 'assistant', message: { content: [{ type: 'text', text: 'Outcome: done' }] } });
}
out({ type: 'result', result: 'end' });
`;
    const A = { disableSynced: ['slides'], batchReads: true };
    const B = { disableSynced: ['mail'], batchReads: false };
    const flagsOf = (p: { disableSynced: string[] }) => JSON.stringify({ enabledPlugins: Object.fromEntries(p.disableSynced.map((n) => [n + '@synced', false])) });

    interface FLab { home: string; worktree: string; state: string; env: Record<string, string> }
    function flab(extra: Record<string, string>): FLab {
        const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-run-compact-')));
        dirs.push(root);
        const [home, worktree, state, bin] = ['home', 'worktree', 'state', 'bin'].map((d) => join(root, d));
        for (const d of [home, worktree, state, bin]) mkdirSync(d, { recursive: true });
        writeFileSync(join(state, 'fake.mjs'), FAKE);
        writeFileSync(join(bin, 'claude'), '#!/bin/sh\nexec "' + process.execPath + '" "' + join(state, 'fake.mjs') + '" "$@"\n');
        chmodSync(join(bin, 'claude'), 0o755);
        writeFileSync(join(worktree, 'prompt.md'), FPROMPT);
        const g = (...a: string[]) => expect(spawnSync('git', a, { cwd: worktree, encoding: 'utf8' }).status).toBe(0);
        g('init', '-q'); g('config', 'user.name', 'Harness Test'); g('config', 'user.email', 'harness@example.test');
        g('add', 'prompt.md'); g('commit', '-q', '-m', 'fixture');
        mkdirSync(join(home, '.jjodel-lanes'), { recursive: true });
        writeFileSync(join(home, '.jjodel-lanes', 'compact.json'), JSON.stringify(A));
        const env = { HOME: home, PATH: `${bin}:/usr/bin:/bin`, FAKE_STATE: state, LANE_RUN_LOADAVG: '0', FAKE_SWAP: JSON.stringify(B), ...extra };
        return { home, worktree, state, env };
    }
    const run = (l: FLab, args: string[], env: Record<string, string> = {}) =>
        spawnSync(process.execPath, [SCRIPT, ...args], { cwd: l.home, env: { ...l.env, ...env }, encoding: 'utf8', timeout: 30000 });
    const fdir = (l: FLab) => join(l.home, '.jjodel-lanes', FID);
    const call = (l: FLab, n: number) => JSON.parse(readFileSync(join(l.state, 'call-' + n + '.json'), 'utf8')) as { args: string[] };
    const callCount = (l: FLab) => (existsSync(join(l.state, 'n')) ? Number(readFileSync(join(l.state, 'n'), 'utf8')) : 0);
    const fruns = (l: FLab) => readFileSync(join(fdir(l), 'runs.jsonl'), 'utf8').trim().split('\n').map((x) => JSON.parse(x));
    const settled = (l: FLab) => existsSync(join(fdir(l), 'exit.txt')) && !existsSync(join(fdir(l), 'after-exit.pending'));
    function until(check: () => boolean, ms = 20000): boolean {
        const end = Date.now() + ms;
        while (Date.now() < end) {
            if (check()) return true;
            spawnSync('/bin/sleep', ['0.1']);
        }
        return check();
    }
    function begin(l: FLab, env: Record<string, string> = {}) {
        const r = run(l, ['start', l.worktree, 'prompt.md'], env);
        expect(r.status, r.stderr).toBe(0);
        expect(until(() => settled(l))).toBe(true);
        expect(JSON.parse(readFileSync(join(l.home, '.jjodel-lanes', 'compact.json'), 'utf8'))).toEqual(B);
    }
    function inheritedA(l: FLab, kind: RegExp) {
        expect(until(() => callCount(l) === 2 && settled(l))).toBe(true);
        for (const n of [1, 2]) {
            expect(call(l, n).args[call(l, n).args.indexOf('--settings') + 1]).toBe(flagsOf(A));
            expect(call(l, n).args).toContain('--append-system-prompt');
        }
        expect(call(l, 2).args).not.toContain('--resume');
        const r = fruns(l);
        expect(r).toHaveLength(2);
        expect(r[1].reason).toMatch(kind);
        expect(r.map((x) => x.compact)).toEqual([A, A]);
    }

    test('kills "resume --fresh reads the file" and "fresh resolves after its own appendRun": a manual fresh continuation passes and records A', () => {
        const l = flab({ FAKE_CEILING: '1' });
        begin(l, { LANE_RUN_AFTER_EXIT: '0' });
        expect(run(l, ['handoff', FID]).status).toBe(0);
        const r = run(l, ['resume', '--fresh', FID]);
        expect(r.status, r.stderr).toBe(0);
        inheritedA(l, /context-ceiling continuation/);
        expect(fruns(l)[1].trigger).toBe('manual');
    });

    test('kills "after-exit reads the file": the automatic continuation passes and records A', () => {
        const l = flab({ FAKE_CEILING: '1' });
        const r = run(l, ['start', l.worktree, 'prompt.md']);
        expect(r.status, r.stderr).toBe(0);
        inheritedA(l, /context-ceiling continuation/);
        expect(fruns(l)[1].trigger).toBe('after-exit');
    });

    test('kills "Phase 2 fresh reads the file": the fresh Phase 2 passes and records A', () => {
        const l = flab({ FAKE_REPORT: '1' });
        begin(l);
        const r = run(l, ['resume', FID, '--text', 'PHASE-TWO-MESSAGE']);
        expect(r.status, r.stderr).toBe(0);
        inheritedA(l, /phase 2 fresh/);
    });
});

// ── effort (AM-7) ────────────────────────────────────────────────────────────

describe('lane-run: the effort of a launch (AM-7)', () => {
    const cases: Array<{ name: string; text: string; extra?: string[]; effort: string; why: string }> = [
        { name: 'plain heavy', text: prompt({ dove: '`frontend/scripts/lane-run.mjs`' }), effort: 'high', why: 'heavy' },
        { name: 'critical go-ahead', text: prompt({ dove: '`frontend/scripts/lane-run.mjs`' }), extra: ['--critical-zone-goahead', ID], effort: 'xhigh', why: '--critical-zone-goahead' },
        { name: 'a 3.2 file in DOVE', text: prompt({ dove: '`frontend/src/components/editor-v2/sync/syncState.ts`' }), effort: 'xhigh', why: 'DOVE names syncState.ts' },
        { name: 'visual bug', text: prompt({ lane: 'full (visual bug)', dove: '`frontend/src/x.tsx`' }), effort: 'xhigh', why: 'Lane: visual bug' },
        { name: 'light', text: prompt({ lane: 'fast', dove: '`docs/notes.md`' }), effort: 'high', why: 'light' },
        { name: '--effort override', text: prompt({ dove: '`frontend/src/components/editor-v2/sync/syncState.ts`' }), extra: ['--effort', 'medium'], effort: 'medium', why: '--effort' },
    ];

    test('kills "--effort not passed", "the go-ahead not xhigh", "a 3.2 file in DOVE not xhigh", "visual bug not read", "light at xhigh", "--effort ignored", "effort not printed", "effort not recorded": each case passes, prints and records its effort', () => {
        for (const c of cases) {
            const l = lab(c.text);
            const r = started(l, c.extra);
            const [args] = calls(l);
            expect(valueAfter(args, '--effort'), c.name).toBe(c.effort);
            expect(r.stdout, c.name).toContain(`effort: ${c.effort} (${c.why})`);
            expect(runs(l)[0].effort, c.name).toBe(c.effort);
        }
    });

    test('kills "any effort accepted": --effort outside low|medium|high|xhigh|max is refused before anything runs', () => {
        const l = lab(prompt());
        const r = laneRun(l, ['start', l.worktree, 'prompt.md', '--effort', 'huge']);
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('--effort takes low, medium, high, xhigh, max');
        expect(calls(l)).toEqual([]);
        expect(existsSync(laneDir(l))).toBe(false);
    });

    test('kills "resume drops the effort", "resume ignores --effort", "the earlier line left open": a resume passes the last run\'s effort or its own --effort, and completes the line before it', () => {
        const l = lab(prompt());
        started(l, ['--effort', 'max']);
        expect(laneRun(l, ['resume', ID, '--text', 'next']).status).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        expect(laneRun(l, ['resume', ID, '--text', 'again', '--effort', 'low']).status).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        const c = calls(l);
        expect(c.map((a) => valueAfter(a, '--effort'))).toEqual(['max', 'max', 'low']);
        expect(c[1]).not.toContain('--model');
        const rows = runs(l);
        expect(rows.map((x) => x.kind)).toEqual(['start', 'resume', 'resume']);
        expect(rows.map((x) => x.effort)).toEqual(['max', 'max', 'low']);
        expect(rows[0].exit).toBe('0');
        expect(rows[1].exit).toBe('0');
        expect(rows[1].session).toBe(SESSION);
        expect(rows[2].requestedModel).toBe(null);
    });
});

// ── the model (AM-1) ─────────────────────────────────────────────────────────

describe('lane-run: the model of a launch (AM-1)', () => {
    test('kills "settings env not read", "constant not named": a light lane runs env.JJODEL_LIGHT_MODEL of the worktree settings when present, else the constant with one line', () => {
        const light = prompt({ lane: 'fast', dove: '`docs/notes.md`' });
        const a = lab(light, { settings: { model: 'claude-pin-test', env: { JJODEL_LIGHT_MODEL: 'claude-light-settings' } } });
        const ra = started(a);
        expect(calls(a)[0].slice(-2)).toEqual(['--model', 'claude-light-settings']);
        expect(ra.stdout).not.toContain('light model: constant');
        expect(runs(a)[0].requestedModel).toBe('claude-light-settings');

        const b = lab(light);
        const rb = started(b);
        expect(calls(b)[0].slice(-2)).toEqual(['--model', LIGHT_CONSTANT]);
        expect(rb.stdout.split('\n').filter((x) => x === 'light model: constant (settings env not set, B7)')).toHaveLength(1);
        expect(runs(b)[0].requestedModel).toBe(LIGHT_CONSTANT);
    });

    test('kills "the pin not recorded", "--model passed for heavy": a heavy lane passes no --model and records the settings pin as requested', () => {
        const l = lab(prompt(), { settings: { model: 'claude-pin-test', env: { JJODEL_LIGHT_MODEL: 'claude-light-settings' } } });
        const r = started(l);
        expect(calls(l)[0]).not.toContain('--model');
        expect(r.stdout).not.toContain('light model:');
        expect(runs(l)[0]).toMatchObject({ kind: 'start', tier: 'heavy', requestedModel: 'claude-pin-test', effort: 'high', session: null });
    });
});

// ── runs.jsonl and status ────────────────────────────────────────────────────

describe('lane-run: runs.jsonl and status (AM-7)', () => {
    test('kills "no line at launch", "status does not complete", "the effective model not read", "status rewrites a completed line": one line at launch, completed once by status', () => {
        const l = lab(prompt(), { settings: { model: 'claude-pin-test' } });
        const events = join(l.root, 'events.jsonl');
        writeFileSync(events, [
            JSON.stringify({ type: 'system', subtype: 'init', session_id: SESSION, model: 'claude-effective-test' }),
            JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: 'Closed.\n\nOutcome: done' }] }, session_id: SESSION }),
        ].join('\n') + '\n');
        started(l, [], { FAKE_EVENTS: events });
        const atLaunch = runs(l);
        expect(atLaunch).toHaveLength(1);
        expect(atLaunch[0]).not.toHaveProperty('exit');
        expect(atLaunch[0].injectedBytes).toBeGreaterThan(0);
        expect(Object.keys(atLaunch[0])).toEqual(expect.arrayContaining(['at', 'kind', 'session', 'tier', 'requestedModel', 'effort', 'reason', 'injectedBytes']));

        const s = laneRun(l, ['status', ID]);
        expect(s.status, s.stderr).toBe(0);
        expect(s.stdout).toContain('runs: 1, last start at ');
        expect(s.stdout).toContain('effort: high');
        expect(s.stdout).toContain('model: requested claude-pin-test, effective claude-effective-test');
        expect(runs(l)[0]).toMatchObject({ session: SESSION, effectiveModel: 'claude-effective-test', outcome: 'done', exit: '0' });

        // Written back once: a completed line is never written again.
        const file = join(laneDir(l), 'runs.jsonl');
        writeFileSync(file, readFileSync(file, 'utf8').replace('claude-effective-test', 'claude-hand-edited'));
        const again = readFileSync(file, 'utf8');
        expect(laneRun(l, ['status', ID]).status).toBe(0);
        expect(laneRun(l, ['status', '--all']).status).toBe(0);
        expect(readFileSync(file, 'utf8')).toBe(again);
    });

    test('kills "status --all does not complete": the table run completes the last line of each lane', () => {
        const l = lab(prompt());
        started(l);
        expect(runs(l)[0]).not.toHaveProperty('exit');
        expect(laneRun(l, ['status', '--all']).status).toBe(0);
        expect(runs(l)[0]).toMatchObject({ exit: '0', outcome: 'none', effectiveModel: null });
    });

    test('kills "status needs runs.jsonl": a lane folder without the file prints runs: none', () => {
        const l = lab(prompt());
        mkdirSync(laneDir(l), { recursive: true });
        writeFileSync(join(laneDir(l), 'exit.txt'), '0\n');
        const s = laneRun(l, ['status', ID]);
        expect(s.status, s.stderr).toBe(0);
        expect(s.stdout).toContain('runs: none');
        expect(existsSync(join(laneDir(l), 'runs.jsonl'))).toBe(false);
    });
});

// ── injection (AM-5) ─────────────────────────────────────────────────────────

describe('lane-run start: the decisions and log entries injected (AM-5)', () => {
    const cited = prompt({
        extra: 'Front: harness\nDepends: P-2026-09-01-1000\n',
        body: 'Cites RC-32 and R-SIM-3, a missing RC-99, and AM-5, which is no row of the register, nor is P-2026-10-18-1205.',
    });

    test('kills "no decisions block", "no log block", "related rows dropped", "a token of no series taken for an ID", "the reminder not last", "not in stdin.md": both blocks in stdin.md, between the prompt and the reminder', () => {
        const l = lab(cited, { docs: true });
        const r = started(l);
        const stdin = readFileSync(join(laneDir(l), 'stdin.md'), 'utf8');
        const dec = stdin.indexOf('## Decisions in scope (injected by lane-run, AM-5)');
        const log = stdin.indexOf('## Log entries in scope (injected by lane-run, AM-5)');
        expect(stdin.startsWith(cited.trimEnd())).toBe(true);
        expect(dec).toBeGreaterThan(cited.trimEnd().length - 1);
        expect(log).toBeGreaterThan(dec);
        const decisions = stdin.slice(dec, log);
        expect(decisions).toContain('Query: `npm run decisions -- RC-32 R-SIM-3 RC-99 --no-related`');
        expect(decisions).toContain('== RC-32  [active]  series RC');
        expect(decisions).toContain('== R-SIM-3  [active]  series R-SIM');
        expect(decisions).toContain('-- amends of RC-32: RC-16\n- **RC-16** (2026-08-05) — The pin.');
        expect(decisions).not.toContain('RC-45');
        expect(decisions).not.toMatch(/not found: .*(AM-5|P-2026)/);
        expect(decisions).toContain('not found: RC-99');
        const logs = stdin.slice(log);
        expect(logs).toContain('Query: `npm run log:find -- --prompt P-2026-09-01-1000 --front harness --limit 10`');
        expect(logs).toContain('docs/claude-code-log.md:3 ## 2026-10-01 — feat: the lane it depends on (P-2026-09-01-1000)');
        expect(logs).toContain('docs/log-inbox/harness.md:5 ## 2026-10-02 — docs: a harness entry (P-2026-10-02-0800)');
        expect(logs).toContain('DEPENDS-BODY-MARKER');
        expect(logs).not.toContain('INBOX-BODY');
        expect(logs).not.toContain('UNRELATED');
        // The reminder stays the last thing the session reads, once.
        expect(stdin.trimEnd().endsWith('The `**Outcome**` field of a log entry is not this line.')).toBe(true);
        expect(stdin.split('Close your final message').length - 1).toBe(1);
        expect(r.stdout).toMatch(/^injected: \d+ bytes \(2 decision rows, not found: RC-99; 2 log entries\)$/m);
        expect(runs(l)[0].injectedBytes).toBe(Number(/^injected: (\d+) bytes/m.exec(r.stdout)![1]));
        expect(readFileSync(join(laneDir(l), 'input-1.md'), 'utf8')).toBe(stdin);
    });

    test('kills "the reminder not moved": a prompt that ends with the reminder (every committed one) gets the blocks above it, the reminder once and last', () => {
        const reminder = '---\nClose your final message (hard stop, question, closing report) with one line `Outcome: done | hard-stop | question | blocked`: exactly one of those four words, nothing else on that line (RC-20). A question with a recommendation also carries one line `Recommended: <one line>` (RC-21). The `**Outcome**` field of a log entry is not this line.\n';
        const l = lab(cited + '\n' + reminder, { docs: true });
        started(l);
        const stdin = readFileSync(join(laneDir(l), 'stdin.md'), 'utf8');
        expect(stdin.split('Close your final message').length - 1).toBe(1);
        expect(stdin.endsWith('\n' + reminder)).toBe(true);
        expect(stdin.indexOf('## Log entries in scope')).toBeLessThan(stdin.indexOf('Close your final message'));
    });

    test('kills "the launch stops on a missing ID": an ID the register does not have is listed and the lane starts', () => {
        const l = lab(prompt({ body: 'Only RC-404 is cited.' }), { docs: true });
        const r = started(l);
        const stdin = readFileSync(join(laneDir(l), 'stdin.md'), 'utf8');
        expect(stdin).toContain('not found: RC-404');
        expect(stdin).not.toContain('### Related rows');
        expect(calls(l)).toHaveLength(1);
        expect(r.stdout).toContain('session: ' + SESSION);
    });

    test('kills "fail open on a broken CLI": a CLI that fails for any other reason refuses the start, nothing written, no session', () => {
        const l = lab(cited, { docs: true });
        const broken = join(l.root, 'gates-broken');
        mkdirSync(broken);
        for (const n of ['decisions-query.ts', 'log-find.ts']) writeFileSync(join(broken, n), "process.stderr.write('boom\\n');\nprocess.exit(3);\n");
        const r = laneRun(l, ['start', l.worktree, 'prompt.md'], { LANE_RUN_GATES: broken });
        expect(r.status).toBe(2);
        expect(r.stderr).toContain('the injection (AM-5) failed, the lane is not started: npm run decisions exited 3: boom');
        expect(calls(l)).toEqual([]);
        expect(existsSync(laneDir(l))).toBe(false);
        // The log CLI alone broken: refused the same way.
        const real = resolve(HERE, '..', '..', 'gates', 'decisions-query.ts');
        writeFileSync(join(broken, 'decisions-query.ts'), `import { spawnSync } from 'node:child_process';\nconst r = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', '--experimental-strip-types', ${JSON.stringify(real)}, ...process.argv.slice(2)], { stdio: 'inherit' });\nprocess.exit(r.status ?? 1);\n`);
        const r2 = laneRun(l, ['start', l.worktree, 'prompt.md'], { LANE_RUN_GATES: broken });
        expect(r2.status).toBe(2);
        expect(r2.stderr).toContain('npm run log:find exited 3: boom');
        expect(calls(l)).toEqual([]);
    });

    test('kills "no cap", "the cap drops the decisions": above 40,000 characters the --full bodies go, the headers and the decisions stay', () => {
        const big = '# Log\n\n' + entry('2026-10-01 — feat: the lane it depends on (P-2026-09-01-1000)', 'DEPENDS-BODY-MARKER ' + 'x'.repeat(45000));
        const l = lab(cited, { docs: true, log: big });
        const r = started(l);
        expect(r.stdout).toContain('injected: trimmed to headers');
        const stdin = readFileSync(join(laneDir(l), 'stdin.md'), 'utf8');
        expect(stdin).not.toContain('DEPENDS-BODY-MARKER');
        expect(stdin).toContain('docs/claude-code-log.md:3 ## 2026-10-01 — feat: the lane it depends on (P-2026-09-01-1000)');
        expect(stdin).toContain('== RC-32  [active]');
        expect(stdin).toContain('(the full text of the `Depends:` entries is dropped: the injection was above 40000 characters)');
        expect(Buffer.byteLength(stdin)).toBeLessThan(40000);
    });
});
