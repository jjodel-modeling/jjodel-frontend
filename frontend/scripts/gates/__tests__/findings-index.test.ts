import { describe, test, expect, afterAll } from 'vitest';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkReport, INJECT_HEADING, inScope, loadIndex, parseFindingsBlock, query, renderBlock, reusableOf, worktreeBlobs } from '../findings-index.ts';
import type { Finding } from '../findings-index.ts';

// The discovery cache (P-2026-12-13-1856, report docs/discovery/discovery_2026-12-13_discovery_cache.md §6):
// the findings gate on temporary repos, then lane-run start, the 1-in-4 draw and cache-check
// against a fake `claude`. A test name states the mutation that turns it red (CLAUDE.md 5).

const GATES = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LANE_RUN = process.env.LANE_RUN ? resolve(process.env.LANE_RUN) : resolve(GATES, '..', 'lane-run.mjs');
// Before FRONT_FROM (lane-tracking.mjs), so the lab needs no docs/harness/fronts.json (P13).
const ID = 'P-2026-10-01-2200';
const SESSION = '6a1f2b3c-4d5e-4f60-8a7b-9c0d1e2f3a4b';

const dirs: string[] = [];
afterAll(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

function git(cwd: string, args: string[]): string {
    const r = spawnSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } });
    if (r.status !== 0) throw new Error('git ' + args.join(' ') + ': ' + r.stderr);
    return r.stdout.trim();
}

/** A repo with two source files committed. */
function repo(): string {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'findings-')));
    dirs.push(root);
    git(root, ['init', '-q']);
    git(root, ['config', 'user.name', 'Findings Test']);
    git(root, ['config', 'user.email', 'findings@test.invalid']);
    put(root, 'frontend/src/a.ts', 'export const a = 1;\n');
    put(root, 'frontend/src/b.ts', 'export const b = 2;\n');
    git(root, ['add', '-A']);
    git(root, ['commit', '-q', '-m', 'fixture']);
    return root;
}

function put(root: string, rel: string, text: string): void {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
}

const blob = (root: string, rel: string): string => git(root, ['hash-object', rel]);

function finding(root: string, n: number, over: Partial<Finding> = {}): Finding {
    return {
        id: 'P-2026-12-13-1856#F' + n,
        hypothesis: 'a is one',
        outcome: 'holds',
        kind: 'read',
        rests_on: [{ path: 'frontend/src/a.ts', blob: blob(root, 'frontend/src/a.ts'), lines: '1' }],
        depends_on: [{ path: 'frontend/src/b.ts', blob: blob(root, 'frontend/src/b.ts') }],
        quote: 'export const a = 1;',
        ...over,
    };
}

const report = (fs: object[]): string => '# Report\n\n## 0. Answer in brief\n\nok\n\n```findings\n' + fs.map((f) => JSON.stringify(f)).join('\n') + '\n```\n';

describe('parseFindingsBlock', () => {
    test('reads one finding a line of the fenced block (dropping the fence test reads none)', () => {
        const root = repo();
        const { findings, errors } = parseFindingsBlock(report([finding(root, 1), finding(root, 2)]));
        expect(errors).toEqual([]);
        expect(findings.map((f) => f.id)).toEqual(['P-2026-12-13-1856#F1', 'P-2026-12-13-1856#F2']);
        expect(parseFindingsBlock('```json\n' + JSON.stringify(finding(root, 1)) + '\n```\n').findings).toEqual([]);
    });

    test('an inferred finding or one without depends_on is not reusable (dropping either clause of reusableOf)', () => {
        const root = repo();
        const { findings } = parseFindingsBlock(report([finding(root, 1, { kind: 'inferred' }), finding(root, 2, { depends_on: [] }), finding(root, 3)]));
        expect(findings.map((f) => f.reusable)).toEqual([false, false, true]);
        expect(reusableOf({ kind: 'measured', depends_on: [] })).toBe(false);
    });

    test('refuses a bad line: not JSON, bad id, duplicate id, no window, short sha, empty rests_on', () => {
        const root = repo();
        const f = finding(root, 1);
        const text = report([
            f, f,
            { ...finding(root, 2), id: 'F2' },
            { ...finding(root, 3), rests_on: [{ path: 'frontend/src/a.ts', blob: blob(root, 'frontend/src/a.ts') }] },
            { ...finding(root, 4), depends_on: [{ path: 'frontend/src/b.ts', blob: 'abc' }] },
            { ...finding(root, 5), rests_on: [] },
        ]).replace('```findings\n', '```findings\nnot json\n');
        const { findings, errors } = parseFindingsBlock(text);
        expect(findings.map((x) => x.id)).toEqual(['P-2026-12-13-1856#F1']);
        expect(errors).toHaveLength(6);
        expect(errors.join('\n')).toMatch(/not JSON[\s\S]*given twice[\s\S]*id is not[\s\S]*lines is not a window[\s\S]*not a 40-hex sha[\s\S]*rests_on is empty/);
    });
});

describe('checkReport and the sidecar', () => {
    test('a block at the worktree blobs passes and --write writes docs/discovery/index/<report>.jsonl', () => {
        const root = repo();
        put(root, 'docs/discovery/discovery_2026-12-13_x.md', report([finding(root, 1), finding(root, 2, { kind: 'inferred' })]));
        const r = checkReport(root, 'docs/discovery/discovery_2026-12-13_x.md', true);
        expect(r.errors).toEqual([]);
        expect(r.sidecar).toBe('docs/discovery/index/discovery_2026-12-13_x.jsonl');
        const lines = readFileSync(join(root, r.sidecar as string), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
        expect(lines.map((l) => [l.id, l.report, l.date, l.reusable])).toEqual([
            ['P-2026-12-13-1856#F1', 'docs/discovery/discovery_2026-12-13_x.md', '2026-12-13', true],
            ['P-2026-12-13-1856#F2', 'docs/discovery/discovery_2026-12-13_x.md', '2026-12-13', false],
        ]);
    });

    test('a blob that is not the file as it is now refuses the block and writes nothing (dropping checkBlobs)', () => {
        const root = repo();
        const f = finding(root, 1);
        put(root, 'frontend/src/b.ts', 'export const b = 3;\n');
        put(root, 'docs/discovery/discovery_2026-12-13_y.md', report([f]));
        const r = checkReport(root, 'docs/discovery/discovery_2026-12-13_y.md', true);
        expect(r.errors.join('\n')).toContain('frontend/src/b.ts is at');
        expect(existsSync(join(root, 'docs/discovery/index'))).toBe(false);
    });

    test('a report with no block is refused', () => {
        const root = repo();
        put(root, 'docs/discovery/discovery_2026-12-13_z.md', '# Report\n');
        expect(checkReport(root, 'docs/discovery/discovery_2026-12-13_z.md').errors[0]).toContain('no ```findings block');
    });

    test('the CLI exits 1 on a refused block and 0 on a good one', () => {
        const root = repo();
        put(root, 'docs/discovery/discovery_2026-12-13_c.md', report([finding(root, 1)]));
        const run = (args: string[]) => spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', '--experimental-strip-types', join(GATES, 'findings-index.ts'), '--root', root, ...args], { encoding: 'utf8' });
        const ok = run(['--write', 'docs/discovery/discovery_2026-12-13_c.md']);
        expect(ok.status, ok.stderr).toBe(0);
        expect(ok.stdout).toContain('1 findings, 1 reusable; written docs/discovery/index/discovery_2026-12-13_c.jsonl');
        put(root, 'frontend/src/a.ts', 'export const a = 9;\n');
        expect(run(['--check', 'docs/discovery/discovery_2026-12-13_c.md']).status).toBe(1);
    });
});

describe('query', () => {
    function indexed(): { root: string; findings: Finding[] } {
        const root = repo();
        put(root, 'docs/discovery/discovery_2026-12-13_q.md', report([
            finding(root, 1),
            finding(root, 2, { kind: 'inferred' }),
            finding(root, 3, { rests_on: [{ path: 'frontend/src/b.ts', blob: blob(root, 'frontend/src/b.ts'), lines: '1' }], depends_on: [{ path: 'frontend/src/a.ts', blob: blob(root, 'frontend/src/a.ts') }] }),
        ]));
        expect(checkReport(root, 'docs/discovery/discovery_2026-12-13_q.md', true).errors).toEqual([]);
        const idx = loadIndex(root);
        return { root, findings: (idx as { findings: Finding[] }).findings };
    }

    test('equal blobs give verified, an inferred finding stays not reusable', () => {
        const { root, findings } = indexed();
        const r = query(root, findings, ['frontend/src/a.ts']);
        expect(r.map((c) => [c.finding.id, c.verdict])).toEqual([
            ['P-2026-12-13-1856#F1', 'verified'], ['P-2026-12-13-1856#F2', 'not reusable'], ['P-2026-12-13-1856#F3', 'verified'],
        ]);
    });

    test('a change to a depends_on file makes the finding stale (comparing rests_on only)', () => {
        const { root, findings } = indexed();
        put(root, 'frontend/src/b.ts', 'export const b = 4;\n');
        const r = query(root, findings, ['frontend/src/a.ts']);
        expect(r.map((c) => [c.verdict, c.changed])).toEqual([['stale', ['frontend/src/b.ts']], ['stale', ['frontend/src/b.ts']], ['stale', ['frontend/src/b.ts']]]);
    });

    test('a file gone is stale; a directory path with a slash puts its files in scope; others are out', () => {
        const { root, findings } = indexed();
        rmSync(join(root, 'frontend/src/a.ts'));
        expect(query(root, findings, ['frontend/src/']).map((c) => c.verdict)).toEqual(['stale', 'stale', 'stale']);
        expect(query(root, findings, ['frontend/other.ts'])).toEqual([]);
        expect(inScope('frontend/src/a.ts', ['frontend/src'])).toBe(false);
        expect(worktreeBlobs(root, ['frontend/src']).get('frontend/src')).toBeNull();
    });

    test('a forged reusable:true in a sidecar is recomputed (trusting the file)', () => {
        const { root } = indexed();
        const side = join(root, 'docs/discovery/index/discovery_2026-12-13_q.jsonl');
        writeFileSync(side, readFileSync(side, 'utf8').replace(/"reusable":false/g, '"reusable":true'));
        const idx = loadIndex(root) as { findings: Finding[] };
        expect(idx.findings.map((f) => f.reusable)).toEqual([true, false, true]);
    });

    test('the block lists verified in full, stale by id, and says Phase 1 is never skipped', () => {
        const { root, findings } = indexed();
        put(root, 'frontend/src/b.ts', 'export const b = 5;\n');
        const all = query(root, findings, ['frontend/src/a.ts']);
        const text = renderBlock(all, ['frontend/src/a.ts']);
        expect(text.startsWith(INJECT_HEADING)).toBe(true);
        expect(text).toContain('skip: never');
        expect(text).toContain('### Verified (0)');
        expect(text).toContain('- P-2026-12-13-1856#F1: changed frontend/src/b.ts');
        expect(renderBlock([], ['x'])).toContain('none: no finding');
        expect(loadIndex(repo())).toBeNull();
    });
});

// ── lane-run: the third block, the draw, cache-check ─────────────────────────

const FAKE_CLAUDE = `#!/bin/sh
{
  echo "--- call"
  for a in "$@"; do echo "arg=$a"; done
  echo "stdin=$(cat | tr '\\n' ' ')"
} >> "$FAKE_STATE/calls.txt"
echo '{"type":"system","subtype":"init","session_id":"'"$FAKE_SESSION"'"}'
if [ -n "$FAKE_EVENTS" ]; then cat "$FAKE_EVENTS"; fi
exit 0
`;

interface Lab {
    home: string;
    worktree: string;
    state: string;
    env: Record<string, string>;
}

const PROMPT_HEAD = `# Prompt: a lane\n\nPrompt-ID: ${ID}\nChat: C-2026-12-13-1850\nLane: fast\nStatus: da eseguire\n\n`;
// P-2026-12-16-0100: the findings follow DOVE and RIFERIMENTI, so the fixture names a.ts in DOVE.
const PROMPT = PROMPT_HEAD + '## COSA\n\nFix the constant.\n\n## DOVE\n\n`frontend/src/a.ts`.\n';

/** A HOME, a worktree repo whose index holds F1 (verified on a.ts), and a fake claude on the PATH. */
function lab(withIndex = true, prompt = PROMPT): Lab {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'lane-cache-')));
    dirs.push(root);
    const home = join(root, 'home');
    const state = join(root, 'state');
    const bin = join(root, 'bin');
    for (const d of [home, state, bin]) mkdirSync(d, { recursive: true });
    writeFileSync(join(bin, 'claude'), FAKE_CLAUDE);
    chmodSync(join(bin, 'claude'), 0o755);
    const worktree = repo();
    if (withIndex) {
        put(worktree, 'docs/discovery/discovery_2026-12-13_l.md', report([finding(worktree, 1), finding(worktree, 2, { kind: 'inferred' })]));
        expect(checkReport(worktree, 'docs/discovery/discovery_2026-12-13_l.md', true).errors).toEqual([]);
    }
    put(worktree, 'prompt.md', prompt);
    return { home, worktree, state, env: { HOME: home, PATH: `${bin}:/usr/bin:/bin`, FAKE_STATE: state, FAKE_SESSION: SESSION, LANE_RUN_LOADAVG: '0' } };
}

function laneRun(l: Lab, args: string[], env: Record<string, string> = {}) {
    const r = spawnSync(process.execPath, [LANE_RUN, ...args], { cwd: l.home, env: { ...l.env, ...env }, encoding: 'utf8', timeout: 20000 });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function waitFor(file: string, ms = 10000): boolean {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        if (existsSync(file)) return true;
        spawnSync('/bin/sleep', ['0.05']);
    }
    return existsSync(file);
}

const stdins = (l: Lab): string[] => {
    const file = join(l.state, 'calls.txt');
    if (!existsSync(file)) return [];
    return readFileSync(file, 'utf8').split('--- call\n').filter((c) => c.trim()).map((c) => (c.split('\n').find((x) => x.startsWith('stdin=')) ?? '').slice(6));
};
const laneDir = (l: Lab) => join(l.home, '.jjodel-lanes', ID);
const checkJson = (l: Lab) => JSON.parse(readFileSync(join(laneDir(l), 'cache-check.json'), 'utf8'));

function started(l: Lab, draw: 'always' | 'never') {
    const r = laneRun(l, ['start', l.worktree, 'prompt.md'], { LANE_RUN_CACHE_DRAW: draw });
    expect(r.status, r.stderr).toBe(0);
    expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
    return r;
}

describe('lane-run start: the findings block', () => {
    test('not drawn: the block follows the AM-5 blocks with F1 verified and F2 not reusable, recorded as injected', () => {
        const l = lab();
        const r = started(l, 'never');
        const stdin = stdins(l)[0];
        expect(stdin).toContain(INJECT_HEADING);
        expect(stdin.indexOf(INJECT_HEADING)).toBeGreaterThan(stdin.indexOf('## Log entries in scope'));
        expect(stdin).toContain('**P-2026-12-13-1856#F1**');
        expect(stdin).toContain('not reusable (inferred, or no depends_on): P-2026-12-13-1856#F2');
        expect(r.stdout).toContain('cache: 1 verified, 0 stale; injected, not drawn (1 in 4)');
        const c = checkJson(l);
        expect([c.drawn, c.status, c.verified, c.rate]).toEqual([false, 'injected', ['P-2026-12-13-1856#F1'], '1/4']);
        expect(c.block).toBeUndefined();
    });

    test('drawn: the block is withheld from the lane and kept pending in cache-check.json (injecting it anyway)', () => {
        const l = lab();
        const r = started(l, 'always');
        expect(stdins(l)[0]).not.toContain(INJECT_HEADING);
        expect(r.stdout).toContain('drawn for the check (1 in 4): the block is withheld');
        const c = checkJson(l);
        expect([c.drawn, c.status]).toEqual([true, 'pending']);
        expect(c.block).toContain('**P-2026-12-13-1856#F1**');
    });

    test('a worktree without docs/discovery/index gets no block and no record (an unconditional block)', () => {
        const l = lab(false);
        const r = started(l, 'always');
        expect(stdins(l)[0]).not.toContain(INJECT_HEADING);
        expect(r.stdout).not.toContain('cache:');
        expect(existsSync(join(laneDir(l), 'cache-check.json'))).toBe(false);
    });

    test('a stale finding is never drawn for and never listed as verified', () => {
        const l = lab();
        put(l.worktree, 'frontend/src/b.ts', 'export const b = 7;\n');
        const r = started(l, 'always');
        expect(stdins(l)[0]).toContain('- P-2026-12-13-1856#F1: changed frontend/src/b.ts');
        // F2 (inferred) rests on the same files: stale too, checked before reusability.
        expect(r.stdout).toContain('cache: 0 verified, 2 stale');
        expect(existsSync(join(laneDir(l), 'cache-check.json'))).toBe(false);
    });
});

describe('lane-run cache-check', () => {
    test('sends the withheld block, collects the answers, and a contradiction writes a ticket in docs/log-inbox/harness.md', () => {
        const l = lab();
        started(l, 'always');
        const events = join(l.state, 'answers.jsonl');
        const text = 'confirms: P-2026-12-13-1856#F9\ncontradicts: P-2026-12-13-1856#F1 a is 2 at report.md:12\n\nOutcome: done';
        writeFileSync(events, JSON.stringify({ type: 'assistant', session_id: SESSION, message: { role: 'assistant', content: [{ type: 'text', text }] } }) + '\n');
        const sent = laneRun(l, ['cache-check', ID], { FAKE_EVENTS: events });
        expect(sent.status, sent.stderr).toBe(0);
        expect(waitFor(join(laneDir(l), 'exit.txt'))).toBe(true);
        const asked = stdins(l)[1];
        expect(asked).toContain('confirms: <id>');
        expect(asked).toContain('**P-2026-12-13-1856#F1**');
        expect(checkJson(l).status).toBe('sent');
        expect(laneRun(l, ['cache-check', ID]).stderr).toContain('not pending');
        const got = laneRun(l, ['cache-check', ID, '--collect']);
        expect(got.status, got.stderr).toBe(0);
        expect(got.stdout).toContain('0 confirms, 1 contradicts, 0 unread, 0 unanswered');
        const c = checkJson(l);
        expect(c.status).toBe('checked');
        expect(c.results).toEqual([{ id: 'P-2026-12-13-1856#F1', verdict: 'contradicts', why: 'a is 2 at report.md:12' }]);
        const inbox = readFileSync(join(l.worktree, 'docs/log-inbox/harness.md'), 'utf8');
        expect(inbox).toMatch(/## \d{4}-\d{2}-\d{2} — ticket: Discovery cache: P-2026-12-13-1856#F1 contradicted by P-2026-10-01-2200\n\*\*Ticket\*\*: [^\n]*a is 2 at report\.md:12[^\n]*\n\*\*Priority\*\*: medium\n\*\*Found in\*\*: P-2026-10-01-2200\n/);
        expect(git(l.worktree, ['status', '--porcelain', '-uall', '--', 'docs/log-inbox'])).toContain('harness.md');
        expect(git(l.worktree, ['log', '-n', '1', '--format=%s'])).toBe('fixture');
    });

    test('a lane injected at start is refused', () => {
        const l = lab();
        started(l, 'never');
        expect(laneRun(l, ['cache-check', ID]).stderr).toContain('was not drawn');
    });
});

// P-2026-12-16-0100 (amends RC-58): a finding is injected only when DOVE or RIFERIMENTI name one of
// its paths, as the file or a directory that contains it, outside a prohibition and narrower than a
// whole tree; the block is capped at 4000 bytes, most recent reports first, the rest named in one line.
describe('lane-run start: the scope and the cap of the findings block (P-2026-12-16-0100)', () => {
    const runs = (l: Lab) => readFileSync(join(laneDir(l), 'runs.jsonl'), 'utf8').trim().split('\n').map((x) => JSON.parse(x));
    const ids = (text: string) => [...text.matchAll(/^- (?:\*\*)?(P-\d{4}-\d{2}-\d{2}-\d{4}#F\d+)/gm)].map((m) => m[1]);
    // The lane's input as lane-run kept it (input-1.md): the findings block, up to the closing line.
    function blockOf(l: Lab): string {
        const text = readFileSync(join(laneDir(l), 'input-1.md'), 'utf8');
        const at = text.indexOf(INJECT_HEADING);
        if (at === -1) return '';
        const end = text.indexOf('\n---\n', at);
        return text.slice(at, end === -1 ? text.length : end + 1);
    }

    test('kills "the whole text still selects": a path named only in COSA injects nothing', () => {
        const l = lab(true, PROMPT_HEAD + '## COSA\n\nFix `frontend/src/a.ts`.\n\n## DOVE\n\n`docs/notes.md`.\n');
        const r = started(l, 'never');
        expect(ids(blockOf(l))).toEqual([]);
        expect(r.stdout).toContain('cache: 0 verified, 0 stale');
        expect(runs(l)[0].findings).toEqual({ injected: 0, bytes: expect.any(Number), withheld: 0 });
    });

    test('kills "a prohibition selects", "a whole tree selects": `frontend/src/` and a path after «Nothing under» or «No edit to» inject nothing', () => {
        for (const dove of ['`docs/notes.md`; nothing under `frontend/src/`.', '`docs/notes.md`. No edit to `frontend/src/a.ts` or `frontend/src/b.ts`.', 'Anything in `frontend/src/`.']) {
            const l = lab(true, PROMPT_HEAD + '## COSA\n\nx\n\n## DOVE\n\n' + dove + '\n');
            started(l, 'never');
            expect(ids(blockOf(l)), dove).toEqual([]);
        }
    });

    test('kills "RIFERIMENTI ignored", "a directory narrower than a tree ignored": RIFERIMENTI naming b.ts, or DOVE naming frontend/src/lib/, selects', () => {
        const a = lab(true, PROMPT_HEAD + '## COSA\n\nx\n\n## DOVE\n\n`docs/notes.md`.\n\n## RIFERIMENTI\n\n`frontend/src/b.ts`.\n');
        started(a, 'never');
        expect(ids(blockOf(a))).toEqual(['P-2026-12-13-1856#F1']);
        const b = lab(false, PROMPT_HEAD + '## COSA\n\nx\n\n## DOVE\n\nTests under `frontend/src/lib/`.\n');
        put(b.worktree, 'frontend/src/lib/c.ts', 'export const c = 3;\n');
        const c = { path: 'frontend/src/lib/c.ts', blob: blob(b.worktree, 'frontend/src/lib/c.ts') };
        put(b.worktree, 'docs/discovery/discovery_2026-12-14_c.md', report([finding(b.worktree, 1, { id: 'P-2026-12-14-0900#F1', rests_on: [{ ...c, lines: '1' }], depends_on: [c] })]));
        expect(checkReport(b.worktree, 'docs/discovery/discovery_2026-12-14_c.md', true).errors).toEqual([]);
        started(b, 'never');
        expect(ids(blockOf(b))).toEqual(['P-2026-12-14-0900#F1']);
    });

    test('kills "no cap", "the cap keeps the oldest", "what was left out not named", "the counts not recorded": 4000 bytes at most, newest reports first, one line for the rest', () => {
        const l = lab(false);
        const long = 'a is one, read on the file at the blob the report read, '.repeat(3);
        for (let day = 10; day <= 19; day++) {
            const fs = [1, 2, 3].map((n) => finding(l.worktree, n, { id: `P-2026-11-${day}-1200#F${n}`, hypothesis: long }));
            put(l.worktree, `docs/discovery/discovery_2026-11-${day}_r.md`, report(fs));
            expect(checkReport(l.worktree, `docs/discovery/discovery_2026-11-${day}_r.md`, true).errors).toEqual([]);
        }
        const r = started(l, 'never');
        const block = blockOf(l);
        expect(Buffer.byteLength(block)).toBeLessThanOrEqual(4000);
        const kept = ids(block);
        expect(kept.length).toBeGreaterThan(0);
        expect(kept.length).toBeLessThan(30);
        expect(kept).toContain('P-2026-11-19-1200#F3');
        const oldestKept = kept.map((x) => x.slice(0, 17)).sort()[0];
        const line = block.split('\n').find((x) => x.startsWith('left out by the 4000-byte cap, older reports: '))!;
        const out = line.split(': ')[1].split(', ');
        expect(out).toHaveLength(30 - kept.length);
        expect(out.every((x) => x.slice(0, 17) <= oldestKept)).toBe(true);
        expect(out).toContain('P-2026-11-10-1200#F1');
        expect(block).toContain('### Verified (' + kept.length + ')');
        expect(r.stdout).toContain('findings: ' + kept.length + ' injected, ');
        expect(r.stdout).toContain(', ' + out.length + ' left out by the 4000-byte cap');
        const rec = runs(l)[0].findings;
        expect([rec.injected, rec.withheld]).toEqual([kept.length, out.length]);
        expect(Math.abs(rec.bytes - Buffer.byteLength(block))).toBeLessThanOrEqual(1);
        expect(checkJson(l).verified).toEqual(kept);
    });
});
