import { describe, test, expect, afterAll } from 'vitest';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

// lane-board.mjs: the Lanes page's search by Prompt-ID and chat ID (P-2026-12-05-2208). The matching is imported;
// the board runs as a child process against a fake lanes folder and a fake lane-run, as in laneBoardStrip.test.ts,
// and the page's own script runs in node:vm on a stub DOM whose fetch reaches the same board.
// A test name states the mutation that turns it red (CLAUDE.md 5); the bench that established it is in the
// commit message.
//
// LANE_BOARD points the suite at another copy of the script (the mutation bench).

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = process.env.LANE_BOARD ? resolve(process.env.LANE_BOARD) : resolve(HERE, '..', '..', 'lane-board', 'lane-board.mjs');
process.env.LANE_BOARD_PORT = '0';
const lb = await import(pathToFileURL(SCRIPT).href);

const dirs: string[] = [];
const children: ChildProcess[] = [];
afterAll(() => {
    for (const c of children) c.kill('SIGKILL');
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
});
const tmp = () => { const d = realpathSync(mkdtempSync(join(tmpdir(), 'lane-board-search-'))); dirs.push(d); return d; };

type Row = Record<string, any>;
const ids = (rows: Row[] | null) => (rows || []).map((r) => r.id);
const R = (id: string, chat: string, t: number): Row => ({ id, chat, t });
// Newest first by t: the lanes of chat C-2026-12-04-2354 are two, one more only names it in prose.
const ROWS = [
    R('P-2026-11-03-1509', 'C-2026-11-03-1400', 3),
    R('P-2026-12-04-1509', 'C-2026-12-04-2354', 5),
    R('P-2026-12-05-0010', 'C-2026-12-04-2354', 6),
    R('P-2026-12-05-0900', 'C-2026-12-05-0850 (continues C-2026-12-04-2354)', 7),
    R('P-2026-12-05-1000', '—', 8),
];

describe('searchLanes: the matching', () => {
    test('kills "Prompt-ID not matched", "only a full id matches", "case-sensitive": full and partial Prompt-IDs, any case', () => {
        expect(ids(lb.searchLanes(ROWS, 'P-2026-12-04-1509'))).toEqual(['P-2026-12-04-1509']);
        expect(ids(lb.searchLanes(ROWS, '1509'))).toEqual(['P-2026-12-04-1509', 'P-2026-11-03-1509']);
        expect(ids(lb.searchLanes(ROWS, 'P-2026-11'))).toEqual(['P-2026-11-03-1509']);
        expect(ids(lb.searchLanes(ROWS, 'p-2026-11'))).toEqual(['P-2026-11-03-1509']);
    });

    test('kills "chat ID not matched", "the whole Chat: line matched", "case-sensitive on the chat": every lane of a chat, by its first C- token', () => {
        expect(ids(lb.searchLanes(ROWS, 'C-2026-12-04-2354'))).toEqual(['P-2026-12-05-0010', 'P-2026-12-04-1509']);
        expect(ids(lb.searchLanes(ROWS, 'c-2026-12-04'))).toEqual(['P-2026-12-05-0010', 'P-2026-12-04-1509']);
        expect(ids(lb.searchLanes(ROWS, 'C-2026-12-05'))).toEqual(['P-2026-12-05-0900']);
        expect(ids(lb.searchLanes(ROWS, 'continues'))).toEqual([]);
    });

    test('kills "the threshold moved", "the query not trimmed": below 3 characters nothing filters (null), from 3 the search runs', () => {
        expect(lb.searchLanes(ROWS, '')).toBe(null);
        expect(lb.searchLanes(ROWS, 'P-')).toBe(null);
        expect(lb.searchLanes(ROWS, '  15  ')).toBe(null);
        expect(ids(lb.searchLanes(ROWS, '150'))).toEqual(['P-2026-12-04-1509', 'P-2026-11-03-1509']);
        expect(ids(lb.searchLanes(ROWS, ' 1509 '))).toEqual(['P-2026-12-04-1509', 'P-2026-11-03-1509']);
        expect(lb.searchLanes(ROWS, 'zzz')).toEqual([]);
    });

    test('kills "oldest first", "the input array sorted in place": newest first, the rows given left as they were', () => {
        const rows = [...ROWS];
        expect(ids(lb.searchLanes(rows, 'P-2026'))).toEqual(['P-2026-12-05-1000', 'P-2026-12-05-0900', 'P-2026-12-05-0010', 'P-2026-12-04-1509', 'P-2026-11-03-1509']);
        expect(rows).toEqual(ROWS);
    });
});

// ── the board as a process ───────────────────────────────────────────────────

function freePort(): Promise<number> {
    return new Promise((res, rej) => {
        const s = createServer();
        s.once('error', rej);
        s.listen(0, '127.0.0.1', () => {
            const a = s.address();
            s.close(() => res(typeof a === 'object' && a ? a.port : 0));
        });
    });
}

type Spec = { id: string; chat: string };
/** Exited lanes with a prompt header that names the chat; all older than 24 hours but the first. */
const pad = (n: number) => String(n).padStart(2, '0');
const pidAt = (ms: number) => { const d = new Date(ms); return 'P-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()); };
const NOW_ID = pidAt(Date.now() - 60 * 60000);
const LANES: Spec[] = [
    { id: NOW_ID, chat: 'C-2026-12-05-2204' },
    { id: 'P-2026-11-03-1509', chat: 'C-2026-11-03-1400' },
    { id: 'P-2026-11-04-1509', chat: 'C-2026-11-03-1400' },
    { id: 'P-2026-11-05-0900', chat: 'C-2026-11-05-0850' },
];

async function board(specs: Spec[]): Promise<{ base: string }> {
    const root = tmp();
    const repo = tmp();
    spawnSync('git', ['init', '-q', repo]);
    for (const s of specs) {
        const dir = join(root, s.id);
        mkdirSync(dir);
        writeFileSync(join(dir, 'input-1.md'), '# Prompt: ' + s.id + '\n\nPrompt-ID: ' + s.id + '\nChat: ' + s.chat + '\nLane: fast\n');
        writeFileSync(join(dir, 'exit.txt'), '0\n');
    }
    const fake = join(root, 'fake-lane-run.mjs');
    const lines = ['id  state  outcome  elapsed', ...specs.map((s) => [s.id, 'exited', 'done', '5 min'].join('   '))];
    writeFileSync(fake, lines.map((l) => 'console.log(' + JSON.stringify(l) + ');').join('\n') + '\n');
    const port = await freePort();
    const child = spawn(process.execPath, [SCRIPT, '--port', String(port), '--refresh', '30'], {
        env: { ...process.env, JJODEL_LANES: root, LANE_RUN: fake, LANE_BOARD_PORT: '', JJODEL_REPO: repo, LANE_BOARD_CACHE: join(root, 'timeline-cache.json') },
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    children.push(child);
    await new Promise<void>((res, rej) => {
        const t = setTimeout(() => rej(new Error('board did not start')), 10000);
        child.stdout!.on('data', (b) => { if (String(b).includes('lane-board on')) { clearTimeout(t); res(); } });
        child.on('exit', (code) => { clearTimeout(t); rej(new Error('board exited ' + code)); });
    });
    return { base: 'http://127.0.0.1:' + port };
}
let shared: Promise<{ base: string }> | null = null;
const lanes = () => (shared ||= board(LANES));
const text = async (base: string, path: string) => (await fetch(base + path)).text();

// ── a stub DOM for the page's script ────────────────────────────────────────

type Stub = Record<string, any>;
function stubEl(extra: Stub = {}): Stub {
    const cls = new Set<string>();
    const on: Record<string, ((e: any) => void)[]> = {};
    const kids = new Map<string, Stub>();
    return {
        innerHTML: '', textContent: '', hidden: false, title: '', value: '', dataset: {}, style: {}, cls, on,
        addEventListener: (t: string, f: (e: any) => void) => { (on[t] ||= []).push(f); },
        classList: {
            toggle: (c: string, f?: boolean) => { const v = f === undefined ? !cls.has(c) : !!f; if (v) cls.add(c); else cls.delete(c); return v; },
            add: (c: string) => cls.add(c), remove: (c: string) => cls.delete(c), contains: (c: string) => cls.has(c),
        },
        querySelector: (s: string) => { if (!kids.has(s)) kids.set(s, stubEl()); return kids.get(s); },
        querySelectorAll: () => [],
        focus() { focused.el = this; },
        ...extra,
    };
}
const focused: { el: Stub | null } = { el: null };

async function page(base: string) {
    const html = await text(base, '/');
    const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).pop()!;
    const byId = new Map<string, Stub>(), bySel = new Map<string, Stub>();
    const get = (m: Map<string, Stub>, k: string) => { if (!m.has(k)) m.set(k, stubEl()); return m.get(k)!; };
    const window: Stub = { addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }), innerWidth: 1400, innerHeight: 900 };
    const document: Stub = {
        title: '', head: stubEl(), body: stubEl(), createElement: () => stubEl(), activeElement: null,
        getElementById: (id: string) => get(byId, id),
        querySelector: (s: string) => get(bySel, s),
        querySelectorAll: () => [],
    };
    const ctx = vm.createContext({
        window, document, console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
        matchMedia: window.matchMedia, innerWidth: 1400, innerHeight: 900,
        localStorage: { getItem: () => null, setItem: () => {} },
        fetch: (u: string, o?: RequestInit) => fetch(base + u, o),
    });
    const run = (code: string) => vm.runInContext(code, ctx);
    run(script);
    await run('tick()');
    const q = byId.get('q')!;
    const type = (v: string) => { q.value = v; q.on.input.forEach((f: (e: any) => void) => f({})); };
    const key = (k: string) => { const e = { key: k, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; } }; q.on.keydown.forEach((f: (e: any) => void) => f(e)); return e; };
    return { html, byId, bySel, document, run, q, type, key };
}
const rowIds = (h: string) => [...h.matchAll(/<td class="id">(P-[\d-]+)/g)].map((m) => m[1]);

describe('the board: the search field and its results', () => {
    test('kills "a field added to /api", "a row field added or dropped": /api answers with the keys it had before the search', async () => {
        const { base } = await lanes();
        const d = JSON.parse(await text(base, '/api'));
        expect(Object.keys(d).sort()).toEqual(['error', 'load', 'now', 'refreshing', 'rows', 'spendByDay', 'stale']);
        expect(Object.keys(d.rows[0]).sort()).toEqual(["archChat","archIn","archOpen","archOut","archTotal","chain","chat","chatUrl","chatUrlFrom","chatUrlVia","costUSD","ctxMax","day","direct","end","id","kind","kindInfo","lane","launcher","left","live","minutes","outcome","phase","recent","sessions","start","state","t","tier","title","tokensIn","tokensOut","tokensSub","tokensTotal","work","worktree"]);
        expect(d.rows).toHaveLength(LANES.length);
    });

    test('kills "the field missing or misplaced", "the page matching with other code": the input sits between the spinner and Live, and the page runs the imported searchLanes', async () => {
        const { base } = await lanes();
        const html = await text(base, '/');
        expect(html).toMatch(/<span class="spin" id="spin"[^>]*><\/span><input class="q" id="q" type="search" placeholder="Search P- or C-…"[^>]*><span class="live" id="meta">/);
        expect(html).toContain('const searchLanes=' + lb.searchLanes.toString() + ';');
    });

    test('kills "only the last 24 hours searched", "the results not in place of the tables", "the refresh clears the query": a chat query lists its older lanes, in the 24 h table, across a tick', async () => {
        const { base } = await lanes();
        const p = await page(base);
        const s = p.byId.get('lanes-search')!, all = p.byId.get('lanes-all')!, f = p.byId.get('lanes-filt')!;
        expect([s.hidden, all.hidden]).toEqual([true, false]);
        p.type('c-2026-11-03');
        expect([s.hidden, all.hidden, f.hidden]).toEqual([false, true, true]);
        expect(s.innerHTML).toContain('<h2>Search: 2 lanes</h2>');
        expect(s.innerHTML).toContain('<table class="cfx">');
        expect(rowIds(s.innerHTML)).toEqual(['P-2026-11-04-1509', 'P-2026-11-03-1509']);
        await p.run('tick()');
        expect(p.q.value).toBe('c-2026-11-03');
        expect([s.hidden, all.hidden]).toEqual([false, true]);
        expect(rowIds(s.innerHTML)).toEqual(['P-2026-11-04-1509', 'P-2026-11-03-1509']);
    });

    test('kills "two characters filter", "no quiet line on zero matches", "Esc leaves the results": the threshold, the empty line, Esc restores the page', async () => {
        const { base } = await lanes();
        const p = await page(base);
        const s = p.byId.get('lanes-search')!, all = p.byId.get('lanes-all')!;
        p.type('15');
        expect([s.hidden, all.hidden]).toEqual([true, false]);
        p.type('P-1999');
        expect(s.hidden).toBe(false);
        expect(s.innerHTML).toBe('<div class="sq">No lane matches P-1999.</div>');
        p.type('1509');
        expect(rowIds(s.innerHTML)).toEqual(['P-2026-11-04-1509', 'P-2026-11-03-1509']);
        expect(p.key('Escape').defaultPrevented).toBe(true);
        expect(p.q.value).toBe('');
        expect([s.hidden, all.hidden]).toEqual([true, false]);
        expect(p.byId.get('recent')!.innerHTML).toContain(NOW_ID);
    });

    test('kills "Enter marks with several matches", "Enter does not mark the single match": the mark goes through laneMark onto the result row', async () => {
        const { base } = await lanes();
        const p = await page(base);
        let scrolled = 0;
        const tr = stubEl({ closest: () => null, scrollIntoView: () => { scrolled++; } });
        p.bySel.set('button.kb[data-id="P-2026-11-05-0900"]', stubEl({ closest: (sel: string) => (sel === 'tr' ? tr : null) }));
        p.type('1509');
        p.key('Enter');
        expect(p.run('laneMark')).toBe('');
        p.type('P-2026-11-05');
        expect(p.key('Enter').defaultPrevented).toBe(true);
        expect(p.run('laneMark')).toBe('P-2026-11-05-0900');
        expect(tr.cls.has('mark')).toBe(true);
        expect(scrolled).toBe(1);
    });

    test('kills "a pill hidden behind the search": choosing a strip filter empties the field and shows the filter', async () => {
        const { base } = await lanes();
        const p = await page(base);
        p.type('1509');
        p.run("setFilter('done')");
        expect(p.q.value).toBe('');
        expect(p.byId.get('lanes-search')!.hidden).toBe(true);
        expect(p.byId.get('lanes-filt')!.hidden).toBe(false);
    });
});
