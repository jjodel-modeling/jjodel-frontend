/**
 * findings-index.ts — the discovery cache: findings keyed by git blob sha.
 *
 * Design: docs/discovery/discovery_2026-12-13_discovery_cache.md §6 (P-2026-12-13-1856).
 * A discovery report carries one fenced block opened by ```findings, one JSON object a
 * line, one line per finding:
 *
 *   {"id":"P-…#F1","hypothesis":"…","outcome":"holds|falsified|partly","kind":"read|measured|inferred",
 *    "rests_on":[{"path":"frontend/…","blob":"<sha>","lines":"90-91"}],
 *    "depends_on":[{"path":"frontend/…","blob":"<sha>"}],"quote":"…"}
 *
 * `blob` is `git hash-object <path>` of the file as read. The sidecar
 * docs/discovery/index/<report basename>.jsonl holds the same lines, plus `report`, `date`
 * and the computed `reusable`: false when `kind` is `inferred` or `depends_on` is empty;
 * such a finding is recorded and never injected as verified.
 *
 * A finding in scope of a set of paths (one of its paths equals a path of the set, or sits
 * under a set path ending in `/`) is `verified` when it is reusable and every blob equals
 * the worktree's, `stale` when one differs or its file is gone, `not reusable` otherwise.
 * The Phase 1 skip is off (`skip: never`): verified findings spare their windows, never
 * the discovery.
 *
 * Run: npm run findings -- --check <report> | --write <report> | --query <path>... [--json]
 *      | --inject --paths <path>... --json            (what lane-run start calls)
 *   --root <dir>  the worktree (default: the repo of this script).
 * Exit 0 on success; 1 on a refused block (--check, --write); 2 on a usage error.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const INDEX_DIR = 'docs/discovery/index';
export const BLOCK_FENCE = 'findings';
export const INJECT_HEADING = '## Findings in scope (injected by lane-run, discovery cache)';
const OUTCOMES = ['holds', 'falsified', 'partly'];
const KINDS = ['read', 'measured', 'inferred'];
const SHA = /^[0-9a-f]{40}$/;

export interface FileRef {
    path: string;
    blob: string;
    lines?: string;
}

export interface Finding {
    id: string;
    hypothesis: string;
    outcome: string;
    kind: string;
    rests_on: FileRef[];
    depends_on: FileRef[];
    quote: string;
    report?: string;
    date?: string;
    reusable?: boolean;
}

export type Verdict = 'verified' | 'stale' | 'not reusable';

export interface Classified {
    finding: Finding;
    verdict: Verdict;
    changed: string[];
}

/** A finding may be served as verified only when it is not inferred and declares what it depends on (report §6.1, §4.1). */
export function reusableOf(f: Pick<Finding, 'kind' | 'depends_on'>): boolean {
    return f.kind !== 'inferred' && Array.isArray(f.depends_on) && f.depends_on.length > 0;
}

/** The lines of the ```findings fenced blocks of a report, with their 1-based line numbers. */
function blockLines(markdown: string): { text: string; line: number }[] {
    const lines = markdown.split('\n');
    const out: { text: string; line: number }[] = [];
    let open = false;
    lines.forEach((l, i) => {
        if (!open && new RegExp('^```' + BLOCK_FENCE + '\\s*$').test(l)) {
            open = true;
            return;
        }
        if (open && /^```\s*$/.test(l)) {
            open = false;
            return;
        }
        if (open && l.trim() !== '') out.push({ text: l, line: i + 1 });
    });
    return out;
}

function refProblems(refs: unknown, field: string, needLines: boolean): string[] {
    if (!Array.isArray(refs)) return [field + ' is not a list'];
    const out: string[] = [];
    for (const r of refs as FileRef[]) {
        if (!r || typeof r.path !== 'string' || r.path === '' || r.path.startsWith('/') || r.path.includes('..')) out.push(field + ': a path relative to the repo is required');
        else if (typeof r.blob !== 'string' || !SHA.test(r.blob)) out.push(field + ' ' + r.path + ': blob is not a 40-hex sha');
        else if (needLines && (typeof r.lines !== 'string' || !/^\d+(-\d+)?(,\s*\d+(-\d+)?)*$/.test(r.lines))) out.push(field + ' ' + r.path + ': lines is not a window like "90-91"');
    }
    return out;
}

/** The findings of a report's block and the problems of each line (shape only; blobs are checkBlobs' job). */
export function parseFindingsBlock(markdown: string): { findings: Finding[]; errors: string[] } {
    const findings: Finding[] = [];
    const errors: string[] = [];
    const ids = new Set<string>();
    for (const { text, line } of blockLines(markdown)) {
        let f: Finding;
        try {
            f = JSON.parse(text) as Finding;
        } catch {
            errors.push('line ' + line + ': not JSON');
            continue;
        }
        const p: string[] = [];
        if (typeof f.id !== 'string' || !/^P-\d{4}-\d{2}-\d{2}-\d{4}#F\d+$/.test(f.id)) p.push('id is not P-YYYY-MM-DD-HHmm#F<n>');
        else if (ids.has(f.id)) p.push('id ' + f.id + ' given twice');
        if (typeof f.hypothesis !== 'string' || f.hypothesis.trim() === '') p.push('hypothesis is empty');
        if (!OUTCOMES.includes(f.outcome)) p.push('outcome is not ' + OUTCOMES.join('|'));
        if (!KINDS.includes(f.kind)) p.push('kind is not ' + KINDS.join('|'));
        if (typeof f.quote !== 'string' || f.quote.trim() === '') p.push('quote is empty');
        p.push(...refProblems(f.rests_on, 'rests_on', true));
        if (Array.isArray(f.rests_on) && f.rests_on.length === 0) p.push('rests_on is empty');
        p.push(...refProblems(f.depends_on ?? [], 'depends_on', false));
        if (p.length) {
            errors.push('line ' + line + ': ' + p.join('; '));
            continue;
        }
        ids.add(f.id);
        findings.push({ ...f, depends_on: f.depends_on ?? [], reusable: reusableOf(f) });
    }
    return { findings, errors };
}

/** The blob of each path as the worktree holds it (`git hash-object`), null for a path that is not a file there. */
export function worktreeBlobs(root: string, paths: string[]): Map<string, string | null> {
    const out = new Map<string, string | null>();
    const present = [...new Set(paths)].filter((p) => {
        const ok = existsSync(join(root, p)) && !readdirSafe(join(root, p));
        if (!ok) out.set(p, null);
        return ok;
    });
    if (present.length) {
        const r = spawnSync('git', ['hash-object', '--', ...present], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
        if (r.status !== 0) throw new Error('git hash-object failed in ' + root + ': ' + (r.stderr || '').trim());
        const shas = r.stdout.trim().split('\n');
        present.forEach((p, i) => out.set(p, shas[i] ?? null));
    }
    return out;
}

/** true when the path is a directory (hash-object refuses one). */
function readdirSafe(p: string): boolean {
    try {
        readdirSync(p);
        return true;
    } catch {
        return false;
    }
}

const refsOf = (f: Finding): FileRef[] => [...f.rests_on, ...f.depends_on];

/** The paths of a finding whose blob differs from the worktree's (a file gone counts). */
export function changedPaths(f: Finding, blobs: Map<string, string | null>): string[] {
    return refsOf(f).filter((r) => blobs.get(r.path) !== r.blob).map((r) => r.path);
}

/** The problems of a block against the files as they are now: every blob must be the one the report read. */
export function checkBlobs(root: string, findings: Finding[]): string[] {
    const blobs = worktreeBlobs(root, findings.flatMap((f) => refsOf(f).map((r) => r.path)));
    const out: string[] = [];
    for (const f of findings) {
        for (const r of refsOf(f)) {
            const now = blobs.get(r.path);
            if (now === null) out.push(f.id + ': ' + r.path + ' is not a file of ' + root);
            else if (now !== r.blob) out.push(f.id + ': ' + r.path + ' is at ' + now + ', the block says ' + r.blob);
        }
    }
    return out;
}

/** The sidecar path of a report. */
export const sidecarOf = (report: string): string => join(INDEX_DIR, basename(report).replace(/\.md$/, '') + '.jsonl');

/** Check a report's block (shape and blobs); with write, write its sidecar. */
export function checkReport(root: string, report: string, write = false): { findings: Finding[]; errors: string[]; sidecar: string | null } {
    const file = resolve(root, report);
    if (!existsSync(file)) return { findings: [], errors: ['no report ' + report], sidecar: null };
    const rel = file.startsWith(resolve(root) + '/') ? file.slice(resolve(root).length + 1) : report;
    const { findings, errors } = parseFindingsBlock(readFileSync(file, 'utf8'));
    if (!errors.length && !findings.length) errors.push('the report has no ```' + BLOCK_FENCE + ' block, or the block is empty');
    if (!errors.length) errors.push(...checkBlobs(root, findings));
    if (errors.length || !write) return { findings, errors, sidecar: null };
    const date = (/discovery_(\d{4}-\d{2}-\d{2})_/.exec(basename(rel)) || [])[1] ?? '';
    const sidecar = sidecarOf(rel);
    mkdirSync(join(root, INDEX_DIR), { recursive: true });
    writeFileSync(join(root, sidecar), findings.map((f) => JSON.stringify({ ...f, report: rel, date })).join('\n') + '\n');
    return { findings, errors, sidecar };
}

/** Every finding of the index; null when the worktree has no index folder (the cache is not set up there). */
export function loadIndex(root: string): { findings: Finding[]; errors: string[] } | null {
    const dir = join(root, INDEX_DIR);
    if (!existsSync(dir)) return null;
    const findings: Finding[] = [];
    const errors: string[] = [];
    for (const name of readdirSync(dir).filter((n) => n.endsWith('.jsonl')).sort()) {
        readFileSync(join(dir, name), 'utf8').split('\n').forEach((l, i) => {
            if (l.trim() === '') return;
            try {
                const f = JSON.parse(l) as Finding;
                if (!f || typeof f.id !== 'string' || !Array.isArray(f.rests_on)) throw new Error('shape');
                // reusable is recomputed, never trusted from the file.
                findings.push({ ...f, depends_on: Array.isArray(f.depends_on) ? f.depends_on : [], reusable: reusableOf(f) });
            } catch {
                errors.push(INDEX_DIR + '/' + name + ':' + (i + 1) + ' is not a finding');
            }
        });
    }
    return { findings, errors };
}

/** Whether a finding path is in scope of a query path: equal, or under a query path ending in `/`. */
export const inScope = (path: string, query: string[]): boolean => query.some((q) => q === path || (q.endsWith('/') && path.startsWith(q)));

/** The findings in scope of the paths, each with its verdict against the worktree. */
export function query(root: string, findings: Finding[], paths: string[]): Classified[] {
    const hit = findings.filter((f) => refsOf(f).some((r) => inScope(r.path, paths)));
    const blobs = worktreeBlobs(root, hit.flatMap((f) => refsOf(f).map((r) => r.path)));
    return hit.map((finding) => {
        const changed = changedPaths(finding, blobs);
        const verdict: Verdict = changed.length ? 'stale' : finding.reusable ? 'verified' : 'not reusable';
        return { finding, verdict, changed };
    });
}

/** The block lane-run start injects: verified findings in full, stale ones by id and changed path, the rest counted. */
export function renderBlock(found: Classified[], paths: string[], idsOnly = false): string {
    const out = [INJECT_HEADING, ''];
    out.push('Query: `npm run findings -- --query ' + paths.join(' ') + '`', '');
    const verified = found.filter((c) => c.verdict === 'verified');
    const stale = found.filter((c) => c.verdict === 'stale');
    const nr = found.filter((c) => c.verdict === 'not reusable');
    if (!found.length) return [...out, 'none: no finding of docs/discovery/index/ rests on these paths'].join('\n') + '\n';
    out.push('A verified finding rests on files at the blobs the report read: its windows need not be read again; the files around them do. Phase 1 is never skipped (skip: never).', '');
    out.push('### Verified (' + verified.length + ')', '');
    if (!verified.length) out.push('none');
    for (const { finding: f } of verified) {
        const where = f.rests_on.map((r) => '`' + r.path + ':' + (r.lines ?? '') + '`').join(', ');
        if (idsOnly) out.push('- ' + f.id + ' (' + f.outcome + ', ' + f.kind + ') ' + where);
        else out.push('- **' + f.id + '** (' + f.outcome + ', ' + f.kind + ', ' + (f.report ?? '?') + '): ' + f.hypothesis + ' ' + where + ' «' + f.quote + '»');
    }
    out.push('', '### Stale (' + stale.length + ')', '');
    out.push(stale.length ? stale.map((c) => '- ' + c.finding.id + ': changed ' + c.changed.join(', ')).join('\n') : 'none');
    if (nr.length) out.push('', 'not reusable (inferred, or no depends_on): ' + nr.map((c) => c.finding.id).join(', '));
    return out.join('\n') + '\n';
}

interface Args {
    root: string;
    mode: 'check' | 'write' | 'query' | 'inject';
    report?: string;
    paths: string[];
    json: boolean;
    idsOnly: boolean;
}

function parseArgs(argv: string[]): Args | string {
    let root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
    let mode: Args['mode'] | null = null;
    let report: string | undefined;
    const paths: string[] = [];
    let json = false;
    let idsOnly = false;
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--root') {
            if (!argv[i + 1]) return '--root needs a directory';
            root = resolve(argv[++i]);
        } else if (a === '--check' || a === '--write') {
            if (!argv[i + 1]) return a + ' needs a report';
            mode = a === '--check' ? 'check' : 'write';
            report = argv[++i];
        } else if (a === '--query') mode = 'query';
        else if (a === '--inject') mode = 'inject';
        else if (a === '--paths') continue;
        else if (a === '--json') json = true;
        else if (a === '--ids-only') idsOnly = true;
        else if (a.startsWith('--')) return 'unknown option ' + a;
        else paths.push(a);
    }
    if (!mode) return 'one of --check, --write, --query, --inject is required';
    return { root, mode, report, paths, json, idsOnly };
}

function main(): void {
    const args = parseArgs(process.argv.slice(2));
    if (typeof args === 'string') {
        process.stderr.write('findings: ' + args + '\nusage: npm run findings -- --check <report> | --write <report> | --query <path>... [--json] | --inject --paths <path>... --json [--root <dir>]\n');
        process.exit(2);
    }
    if (args.mode === 'check' || args.mode === 'write') {
        const r = checkReport(args.root, args.report as string, args.mode === 'write');
        for (const e of r.errors) process.stderr.write('findings: ' + args.report + ': ' + e + '\n');
        if (r.errors.length) {
            process.exitCode = 1;
            return;
        }
        process.stdout.write(r.findings.length + ' findings, ' + r.findings.filter((f) => f.reusable).length + ' reusable' + (r.sidecar ? '; written ' + r.sidecar : '; blobs match') + '\n');
        return;
    }
    const index = loadIndex(args.root);
    if (index === null) {
        process.stdout.write(args.json ? JSON.stringify({ absent: true }) + '\n' : 'none: no ' + INDEX_DIR + ' in ' + args.root + '\n');
        return;
    }
    for (const e of index.errors) process.stderr.write('findings: ' + e + '\n');
    const found = query(args.root, index.findings, args.paths);
    const block = renderBlock(found, args.paths, args.idsOnly);
    if (!args.json) {
        process.stdout.write(block);
        return;
    }
    const ids = (v: Verdict) => found.filter((c) => c.verdict === v).map((c) => c.finding.id);
    process.stdout.write(JSON.stringify({ absent: false, block, idsBlock: renderBlock(found, args.paths, true), verified: ids('verified'), stale: ids('stale'), notReusable: ids('not reusable'), errors: index.errors }) + '\n');
}

const invoked = process.argv[1] !== undefined && existsSync(process.argv[1]);
if (invoked && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
    try {
        main();
    } catch (e: unknown) {
        process.stderr.write('findings: ' + (e instanceof Error ? e.message : String(e)) + '\n');
        process.exitCode = 2;
    }
}
