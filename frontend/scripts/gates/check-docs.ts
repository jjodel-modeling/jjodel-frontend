/**
 * check-docs.ts — documentation gates.
 *
 * Five independent checks. All always run and all always report: no fail-fast,
 * because one run must give the whole picture. Exit code is non-zero if at
 * least one fails. Warnings never fail the run.
 *
 * Check A — the entry-format block lives once, inside docs/PROTOCOL.md P9. A copy
 *           in CLAUDE.md is no longer required, and when one is there it must be
 *           byte-identical to P9. Until RC-69 (2026-12-15) the block had a twin in
 *           CLAUDE.md §21.2 and this check required both; the twin left the root
 *           file, and a copy brought back must not drift.
 *
 * Check B — entries in docs/claude-code-log.md AND in the lane inboxes under
 *           docs/log-inbox/ dated on or after the threshold carry the fields of
 *           their type: Corregge and Causa, with values inside the vocabulary,
 *           for a task; Ticket, Priority and Found in for a ticket (a heading
 *           `ticket:`, from TICKET_LINT_FROM_DATE). The rules live in
 *           log-tools.ts (lintEntry), shared with the fold in rotate-log.ts.
 *
 * Check C — the Notes field of an entry stays within its character cap. The log
 *           is an index, not a fourth copy of the reasoning: past the cap the
 *           text belongs in the document Notes cites. Active log and inboxes,
 *           never the archive.
 *
 * Check D — the active log has at most LOG_MAX_ENTRIES entries. A non-empty
 *           lane inbox under docs/log-inbox/ is a warning, not a failure (its
 *           entries are linted by B and C all the same).
 *
 * Check E — every prompt in docs/prompts/ names an open front of
 *           docs/harness/fronts.json in its `Front:` header line (P13, RC-44).
 *           The rule is frontProblem of ../lane-tracking.mjs, shared with
 *           lane-run; it skips the prompts before FRONT_FROM and the merge
 *           prompts. Fails closed: an unreadable registry or prompt folder fails.
 *
 * This script only reads. It never rewrites, reorders or normalizes the log.
 *
 * Run: npm run check:docs
 */

import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
    ENTRY_HEADING,
    LINT_FROM_DATE,
    LOG_MAX_ENTRIES,
    NOTES_LINT_FROM_DATE,
    NOTES_MAX_CHARS,
    collectNotesSpans,
    entryStartLines,
    lintEntry,
    promptNameKeys,
    splitLog,
} from './log-tools.ts';
import type { EntryFinding, RawEntry } from './log-tools.ts';
import { FRONTS_FILE, FRONT_FROM, frontProblem, loadFronts } from '../lane-tracking.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
// frontend/scripts/gates -> frontend/scripts -> frontend -> repo root
const REPO = resolve(HERE, '..', '..', '..');

const CLAUDE_MD = resolve(REPO, 'CLAUDE.md');
const PROTOCOL_MD = resolve(REPO, 'docs/PROTOCOL.md');
const LOG_MD = resolve(REPO, 'docs/claude-code-log.md');
const LOG_ARCHIVE_MD = resolve(REPO, 'docs/claude-code-log-archive.md');
const LOG_INBOX_DIR = resolve(REPO, 'docs/log-inbox');
const PROMPTS_DIR = resolve(REPO, 'docs/prompts');

/**
 * Block anchors. Both contain an em dash (U+2014), not an ASCII hyphen:
 * compared as UTF-8, never normalized.
 */
const BLOCK_START = '## YYYY-MM-DD — type: short description';
const BLOCK_END = '**Prompt document name**: YYYY-MM-DD HH:mm';
/** The clause that owns the block, and any clause heading that closes it. */
const P9_HEADING = /^## P9 /;
const CLAUSE_HEADING = /^## P\d+ /;

interface Problem {
    file: string;
    entry: string;
    field: string;
    found: string;
    allowed: string;
    message: string;
}

interface CheckOutcome {
    name: string;
    ok: boolean;
    lines: string[];
    problems: Problem[];
    warnings: string[];
}

function read(path: string): string {
    try {
        return readFileSync(path, 'utf8');
    } catch (err) {
        throw new Error(`cannot read ${path}: ${err instanceof Error ? err.message : String(err)}`);
    }
}

function rel(path: string): string {
    return path.startsWith(REPO) ? path.slice(REPO.length + 1) : path;
}

// ── Check A — block identity ────────────────────────────────────────────────

interface Extraction {
    startCount: number;
    startLine: number;
    endLine: number;
    block: string | null;
    error: string | null;
}

function extractBlock(text: string): Extraction {
    const lines = text.split('\n');
    const startIdxs: number[] = [];
    for (let i = 0; i < lines.length; i++) {
        if (lines[i] === BLOCK_START) startIdxs.push(i);
    }

    if (startIdxs.length === 0) {
        return { startCount: 0, startLine: -1, endLine: -1, block: null, error: 'start anchor not found' };
    }
    if (startIdxs.length > 1) {
        return {
            startCount: startIdxs.length,
            startLine: startIdxs[0] + 1,
            endLine: -1,
            block: null,
            error: `start anchor appears ${startIdxs.length} times (lines ${startIdxs.map((i) => i + 1).join(', ')}) — extraction would be ambiguous`,
        };
    }

    const start = startIdxs[0];
    let end = -1;
    for (let i = start; i < lines.length; i++) {
        if (lines[i] === BLOCK_END) {
            end = i;
            break;
        }
    }
    if (end === -1) {
        return {
            startCount: 1,
            startLine: start + 1,
            endLine: -1,
            block: null,
            error: 'end anchor not found after the start anchor',
        };
    }

    const block = lines.slice(start, end + 1).join('\n');
    if (block.trim() === '') {
        return { startCount: 1, startLine: start + 1, endLine: end + 1, block: null, error: 'extracted block is empty' };
    }
    return { startCount: 1, startLine: start + 1, endLine: end + 1, block, error: null };
}

function checkBlockIdentity(): CheckOutcome {
    const out: CheckOutcome = {
        name: 'A — entry-format block once, inside docs/PROTOCOL.md P9; a copy in CLAUDE.md only if identical',
        ok: true,
        lines: [],
        problems: [],
        warnings: [],
    };
    const fail = (file: string, found: string, allowed: string, message: string): void => {
        out.ok = false;
        out.problems.push({ file, entry: '(template block)', field: BLOCK_START, found, allowed, message });
    };

    const protocol = read(PROTOCOL_MD);
    const b = extractBlock(protocol);
    if (b.error) {
        fail(rel(PROTOCOL_MD), b.error, 'exactly one start anchor, a matching end anchor, and a non-empty block',
            `cannot extract the template block from ${rel(PROTOCOL_MD)}: ${b.error}`);
    } else {
        const lines = protocol.split('\n');
        const p9 = lines.findIndex((l) => P9_HEADING.test(l));
        let next = lines.length;
        for (let i = p9 + 1; p9 !== -1 && i < lines.length; i++) {
            if (CLAUSE_HEADING.test(lines[i])) {
                next = i;
                break;
            }
        }
        const inside = p9 !== -1 && b.startLine - 1 > p9 && b.endLine - 1 < next;
        if (!inside) {
            fail(rel(PROTOCOL_MD), `block at lines ${b.startLine}-${b.endLine}, P9 ${p9 === -1 ? 'not found' : `at lines ${p9 + 1}-${next}`}`,
                'the block inside the clause headed `## P9 `', 'the template block is not inside P9 of docs/PROTOCOL.md');
        } else {
            out.lines.push(
                `    ${rel(PROTOCOL_MD)}: lines ${b.startLine}-${b.endLine}, inside P9 (lines ${p9 + 1}-${next}), ` +
                `${Buffer.byteLength(b.block!, 'utf8')} bytes`,
            );
        }
    }

    const claude = read(CLAUDE_MD);
    const copies = claude.split('\n').filter((l) => l === BLOCK_START).length;
    if (copies > 0) {
        const a = extractBlock(claude);
        if (a.error || !b.block || a.block !== b.block) {
            fail(rel(CLAUDE_MD), a.error ?? 'a copy that differs from P9', 'no copy, or one byte-identical to docs/PROTOCOL.md P9 (RC-69)',
                'CLAUDE.md holds a copy of the template block that is not P9 byte for byte');
        } else {
            out.lines.push(`    ${rel(CLAUDE_MD)}: a byte-identical copy`);
        }
    } else {
        out.lines.push(`    ${rel(CLAUDE_MD)}: no copy`);
    }
    return out;
}

// ── Check B — log linter ────────────────────────────────────────────────────

// ENTRY_HEADING, the field grammar and every rule of an entry live in
// log-tools.ts, shared with the fold CLI. The optional time in the heading is a
// historical variant: two archive entries are headed `## 2026-05-01 22:05 — fix: ...`.
// Without it their field lines would be attributed to the preceding entry and
// dropped, leaving their prompt-document name out of the Corregge resolution set.

interface InboxFile {
    lane: string;
    path: string;
    text: string;
}

/** One entry of a file the gate lints, with the verdict of the shared rules. */
interface LintedEntry {
    path: string;
    entry: RawEntry;
    startLine: number;
    findings: EntryFinding[];
    unresolved: string[];
}

function readInboxes(): InboxFile[] {
    return listInboxes().map((i) => ({ ...i, text: read(i.path) }));
}

function lintFile(path: string, text: string, known: ReadonlySet<string>): LintedEntry[] {
    const log = splitLog(text);
    const starts = entryStartLines(log);
    return log.entries.map((entry, i) => ({ path, entry, startLine: starts[i], ...lintEntry(entry, known) }));
}

const entryLabel = (e: LintedEntry): string => `${e.entry.heading}  (${rel(e.path)}:${e.startLine})`;

function checkLog(): CheckOutcome {
    const out: CheckOutcome = {
        name: `B — prompt log fields (entries dated >= ${LINT_FROM_DATE})`,
        ok: true,
        lines: [],
        problems: [],
        warnings: [],
    };

    const activeText = read(LOG_MD);
    const active = splitLog(activeText).entries;

    // Every prompt-document name known, active log plus archive: the resolution
    // target for Corregge.
    const known = new Set<string>();
    let archived: RawEntry[] = [];
    try {
        archived = splitLog(read(LOG_ARCHIVE_MD)).entries;
    } catch {
        out.warnings.push(`    archive not readable at ${rel(LOG_ARCHIVE_MD)} — resolution checked against the active log only`);
    }
    for (const k of promptNameKeys([...active, ...archived])) known.add(k);

    // An entry waiting in an inbox may correct another one waiting in a sibling
    // inbox: both resolve at the fold, so both resolve here.
    const inboxes = readInboxes();
    const resolvable = new Set(known);
    for (const i of inboxes) for (const k of promptNameKeys(splitLog(i.text).entries)) resolvable.add(k);

    // The log is NOT in chronological order: filter every entry on its own
    // date, never stop early.
    const inScope = active.filter((e) => e.date >= LINT_FROM_DATE);

    out.lines.push(
        `    ${active.length} entr${active.length === 1 ? 'y' : 'ies'} in ${rel(LOG_MD)}, ` +
        `${archived.length} in the archive, ${known.size} distinct prompt-document key(s) known`,
    );
    out.lines.push(
        `    ${inScope.length} entr${inScope.length === 1 ? 'y' : 'ies'} in scope; ` +
        `${active.length - inScope.length} older than ${LINT_FROM_DATE}, ignored without warning`,
    );

    const linted = [
        ...lintFile(LOG_MD, activeText, resolvable),
        ...inboxes.flatMap((i) => lintFile(i.path, i.text, resolvable)),
    ];
    const inboxEntries = linted.filter((e) => e.path !== LOG_MD);
    out.lines.push(
        `    ${inboxEntries.length} entr${inboxEntries.length === 1 ? 'y' : 'ies'} in ${inboxes.length} lane inbox file(s) ` +
        `under ${rel(LOG_INBOX_DIR)}, ${inboxEntries.filter((e) => e.entry.date >= LINT_FROM_DATE).length} in scope`,
    );

    for (const e of linted) {
        for (const f of e.findings) {
            if (f.check !== 'B') continue;
            out.ok = false;
            out.problems.push({ file: rel(e.path), entry: entryLabel(e), field: f.field, found: f.found, allowed: f.allowed, message: f.message });
        }
        for (const v of e.unresolved) {
            out.warnings.push(
                `    ${entryLabel(e)}\n` +
                `      **Corregge**: ${v} is well-formed but matches no "**Prompt document name**"\n` +
                `      in the active log, the archive or a lane inbox. Fine if that task was never logged; check the value otherwise.`,
            );
        }
    }

    return out;
}

// ── Check C — Notes length ──────────────────────────────────────────────────

interface EntrySpan {
    bytes: number;
}

/** Byte size of every entry, heading included, for the telemetry lines. */
function entrySpans(text: string): EntrySpan[] {
    const lines = text.split('\n');
    const starts: number[] = [];
    for (let i = 0; i < lines.length; i++) {
        if (ENTRY_HEADING.test(lines[i])) starts.push(i);
    }
    return starts.map((s, k) => {
        const end = k + 1 < starts.length ? starts[k + 1] : lines.length;
        return { bytes: Buffer.byteLength(lines.slice(s, end).join('\n'), 'utf8') };
    });
}

function median(values: number[]): number {
    if (values.length === 0) return 0;
    const s = [...values].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 === 1 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

function checkNotesLength(): CheckOutcome {
    const out: CheckOutcome = {
        name: `C — Notes length <= ${NOTES_MAX_CHARS} chars (entries dated >= ${NOTES_LINT_FROM_DATE})`,
        ok: true,
        lines: [],
        problems: [],
        warnings: [],
    };

    // The active log and the lane inboxes. The archive is never linted and never emended.
    const text = read(LOG_MD);
    const entries = entrySpans(text);
    const spans = collectNotesSpans(text);
    const inScope = spans.filter((s) => s.date >= NOTES_LINT_FROM_DATE);
    const inboxes = readInboxes();
    const inboxSpans = inboxes.flatMap((i) => collectNotesSpans(i.text));
    const inboxInScope = inboxSpans.filter((s) => s.date >= NOTES_LINT_FROM_DATE);

    // Telemetry, printed whether the check passes or fails: the cap is a budget,
    // and a budget nobody measures goes back to being a memory.
    out.lines.push(
        `    ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'} in ${rel(LOG_MD)}, ` +
        `${Buffer.byteLength(text, 'utf8')} bytes total`,
    );
    out.lines.push(`    median entry: ${median(entries.map((e) => e.bytes))} bytes`);
    out.lines.push(
        `    ${inScope.length} Notes field(s) in scope; ` +
        `${spans.length - inScope.length} older than ${NOTES_LINT_FROM_DATE}, ignored without warning`,
    );
    out.lines.push(
        `    ${inboxInScope.length} Notes field(s) in scope in ${inboxes.length} lane inbox file(s) under ${rel(LOG_INBOX_DIR)}`,
    );

    // The rules are the shared ones (log-tools.ts lintEntry); Corregge is not
    // this check's business, so nothing is resolved here.
    const linted = [
        ...lintFile(LOG_MD, text, new Set()),
        ...inboxes.flatMap((i) => lintFile(i.path, i.text, new Set())),
    ];
    for (const e of linted) {
        for (const f of e.findings) {
            if (f.check !== 'C') continue;
            out.ok = false;
            out.problems.push({
                file: `${rel(e.path)}:${e.startLine + f.lineOffset}`,
                entry: entryLabel(e),
                field: f.field,
                found: f.found,
                allowed: f.allowed,
                message: f.message,
            });
        }
    }

    return out;
}

// ── Check D — entry count threshold ─────────────────────────────────────────

function listInboxes(): { lane: string; path: string }[] {
    let names: string[] = [];
    try {
        names = readdirSync(LOG_INBOX_DIR).filter((f) => f.endsWith('.md'));
    } catch {
        return [];
    }
    return names.map((f) => ({ lane: f.replace(/\.md$/, ''), path: resolve(LOG_INBOX_DIR, f) }));
}

function checkEntryCount(): CheckOutcome {
    const out: CheckOutcome = {
        name: `D — active log entry count (threshold ${LOG_MAX_ENTRIES})`,
        ok: true,
        lines: [],
        problems: [],
        warnings: [],
    };

    const { entries } = splitLog(read(LOG_MD));
    const count = entries.length;
    out.lines.push(`    ${rel(LOG_MD)}: ${count} entries (threshold ${LOG_MAX_ENTRIES})`);

    if (count > LOG_MAX_ENTRIES) {
        out.ok = false;
        out.problems.push({
            file: rel(LOG_MD),
            entry: '(whole file)',
            field: 'entry count',
            found: `${count} entries`,
            allowed: `at most ${LOG_MAX_ENTRIES}`,
            message: `active log has ${count} entries, over the threshold of ${LOG_MAX_ENTRIES} — run \`npm run log:rotate -- --rotate --write\` in an exclusive lane (RC-12)`,
        });
    }

    for (const inbox of listInboxes()) {
        const { entries: inboxEntries } = splitLog(read(inbox.path));
        if (inboxEntries.length > 0) {
            out.warnings.push(
                `    lane "${inbox.lane}" (${rel(inbox.path)}) has ${inboxEntries.length} entry(ies) waiting to be folded — mid-batch is a normal state`,
            );
        }
    }

    return out;
}

// ── Check E — every prompt names its front ──────────────────────────────────

const HEADER_PROMPT_ID = /^Prompt-ID: (P-\d{4}-\d{2}-\d{2}-\d{4})\s*$/;
const PROMPT_FILE_TIME = /^claude_(\d{4}-\d{2}-\d{2})_(\d{2})(\d{2})_/;

/** The Prompt-ID of the header, the lines before the first `## ` (lane-run.mjs headerPromptId); else the date and time of the file name. */
function promptIdOf(name: string, text: string): string | null {
    for (const line of text.split('\n')) {
        if (line.startsWith('## ')) break;
        const m = HEADER_PROMPT_ID.exec(line);
        if (m) return m[1];
    }
    const f = PROMPT_FILE_TIME.exec(name);
    return f ? `P-${f[1]}-${f[2]}${f[3]}` : null;
}

function checkFronts(): CheckOutcome {
    const out: CheckOutcome = {
        name: `E — every prompt names an open front (Prompt-ID >= ${FRONT_FROM})`,
        ok: true,
        lines: [],
        problems: [],
        warnings: [],
    };

    let fronts: Array<{ slug: string; state: string }>;
    let names: string[];
    try {
        fronts = loadFronts(REPO);
        names = readdirSync(PROMPTS_DIR).filter((f) => f.endsWith('.md')).sort();
    } catch (err) {
        out.ok = false;
        out.lines.push(`    ERROR  ${err instanceof Error ? err.message : String(err)}`);
        return out;
    }

    // Every prompt with an ID goes through the one rule; the cut-off and the
    // merge exemption are frontProblem's, the count below is telemetry only.
    const offending: string[] = [];
    let inScope = 0;
    for (const name of names) {
        const text = read(resolve(PROMPTS_DIR, name));
        const id = promptIdOf(name, text);
        if (!id) continue;
        if (id >= FRONT_FROM) inScope++;
        const why = frontProblem(text, id, fronts);
        if (why) offending.push(`    ERROR  ${rel(resolve(PROMPTS_DIR, name))} (${id}): ${why}`);
    }

    out.lines.push(
        `    ${fronts.length} front(s) in ${FRONTS_FILE}, ${fronts.filter((f) => f.state === 'open').length} open`,
    );
    out.lines.push(
        `    ${inScope} of ${names.length} prompt file(s) under ${rel(PROMPTS_DIR)} at or after ${FRONT_FROM}; older ones ignored without warning`,
    );
    if (offending.length > 0) {
        out.ok = false;
        out.lines.push(...offending);
    }
    return out;
}

// ── Report ──────────────────────────────────────────────────────────────────

function printOutcome(o: CheckOutcome): void {
    console.log('');
    console.log(`${o.ok ? 'PASS' : 'FAIL'}  Check ${o.name}`);
    for (const l of o.lines) console.log(l);

    for (const p of o.problems) {
        console.log('');
        console.log(`    ERROR  ${p.message}`);
        console.log(`      file    : ${p.file}`);
        console.log(`      entry   : ${p.entry}`);
        console.log(`      field   : ${p.field}`);
        console.log(`      found   : ${p.found}`);
        console.log(`      allowed : ${p.allowed}`);
    }

    for (const w of o.warnings) {
        console.log('');
        console.log(`    WARNING (non-blocking)`);
        console.log(w);
    }
}

function main(): void {
    console.log('check-docs — documentation gates');
    console.log(`repo: ${REPO}`);

    const outcomes: CheckOutcome[] = [];
    // Every check always runs: a single run must give the whole picture.
    outcomes.push(checkBlockIdentity());
    outcomes.push(checkLog());
    outcomes.push(checkNotesLength());
    outcomes.push(checkEntryCount());
    outcomes.push(checkFronts());

    for (const o of outcomes) printOutcome(o);

    const failed = outcomes.filter((o) => !o.ok);
    const warnings = outcomes.reduce((n, o) => n + o.warnings.length, 0);

    console.log('');
    console.log('='.repeat(74));
    for (const o of outcomes) console.log(`  ${o.ok ? 'PASS' : 'FAIL'}  ${o.name}`);
    console.log('');
    console.log(`  ${outcomes.length - failed.length}/${outcomes.length} check(s) passed, ${warnings} warning(s)`);

    if (failed.length > 0) {
        console.log('');
        console.log('  Do not edit the log or the documents just to turn this green:');
        console.log('  read what failed first.');
    }

    process.exit(failed.length > 0 ? 1 : 0);
}

main();
