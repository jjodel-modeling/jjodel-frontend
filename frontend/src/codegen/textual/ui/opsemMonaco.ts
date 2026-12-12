/**
 * opsemMonaco — the Monaco language of the operational semantics text and its problems, for the Semantics mode of the
 * Text tab (lane L4, P-2026-12-05-0343; memo docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md §4-§5).
 *
 * The tokens come from the memo's concrete syntax, the keywords from `OPSEM_KEYWORDS`. The Monarch's postfix is
 * `.jjscript`, so the Text tab's theme (textualMonaco.ts, the JjTL palette under `jjscriptThemeRules`) colours it with no
 * rule of its own. A diagnostic of `lintOpsem` that carries a `span` (the fragment form, P-2026-12-12-1410) is located on
 * that span, over several lines when it has several; one without carries a start only, and `opsemProblems` gives it an
 * end: the identifier that starts there, else one character, or the name the message quotes when the line holds it.
 * Pure but for `registerOpsemMonaco`, which takes Monaco as an argument.
 */

import type * as Monaco from 'monaco-editor';
import { lintOpsem } from '../../../model/opsem/opsemCompile';
import { OPSEM_FRAGMENT_KEYWORDS, OPSEM_KEYWORDS, OPSEM_PRIMITIVES } from '../../../model/opsem/opsemTypes';
import type { OpsemSeverity, OpsemSpan } from '../../../model/opsem/opsemTypes';
import type { TextMetamodel } from '../metamodel';

export const OPSEM_LANGUAGE_ID = 'jjodel-opsem';

/** The marker owner of the Semantics mode's lint. */
export const OPSEM_MARKER_OWNER = 'jjodel-opsem-lint';

/** The pause in typing before the text is linted again. */
export const OPSEM_LINT_DELAY_MS = 300;

/** One finding of the lint, located on a range of the text: 1-based lines and columns, the end exclusive. */
export interface OpsemProblem {
    readonly severity: OpsemSeverity;
    readonly code: string;
    readonly message: string;
    readonly startLine: number;
    readonly startCol: number;
    readonly endLine: number;
    readonly endCol: number;
}

const IDENT = /[A-Za-z0-9_]/;

/** The range of a diagnostic at (`line`, `col`): the identifier starting there, else one character, clamped to the text. */
export function opsemProblemRange(lines: readonly string[], line: number, col: number): { readonly line: number; readonly startCol: number; readonly endCol: number } {
    const l = Math.min(Math.max(1, line), Math.max(1, lines.length));
    const text = lines[l - 1] ?? '';
    const start = Math.min(Math.max(1, col), text.length + 1);
    let end = start;
    while (end - 1 < text.length && IDENT.test(text.charAt(end - 1))) end++;
    if (end === start) end = start + 1;
    return { line: l, startCol: start, endCol: end };
}

/**
 * The range of a finding that quotes a name (`no class 'Stmtx'`, `no feature '.f'`): the first whole-word occurrence of
 * the name on its line at or after the located column, since the checker locates some findings at their declaration's
 * start; else `opsemProblemRange`.
 */
export function opsemNamedRange(lines: readonly string[], line: number, col: number, message: string): { readonly line: number; readonly startCol: number; readonly endCol: number } {
    const r = opsemProblemRange(lines, line, col);
    const name = /'\.?\[?([A-Za-z_]\w*)\]?'/.exec(message)?.[1];
    if (!name) return r;
    const text = lines[r.line - 1] ?? '';
    const found = new RegExp(`(?<![A-Za-z0-9_])${name}(?![A-Za-z0-9_])`, 'g');
    found.lastIndex = r.startCol - 1;
    const m = found.exec(text);
    return m ? { line: r.line, startCol: m.index + 1, endCol: m.index + 1 + name.length } : r;
}

/** The 1-based line and column of the 0-based `offset` of `text`, clamped to the text; a `\r` before `\n` is in no column. */
function opsemOffsetPosition(text: string, offset: number): { readonly line: number; readonly col: number } {
    const o = Math.min(Math.max(0, offset), text.length);
    let line = 1;
    let lineStart = 0;
    for (let i = text.indexOf('\n'); i !== -1 && i < o; i = text.indexOf('\n', i + 1)) {
        line++;
        lineStart = i + 1;
    }
    let lineEnd = text.indexOf('\n', lineStart);
    if (lineEnd === -1) lineEnd = text.length;
    if (lineEnd > lineStart && text.charAt(lineEnd - 1) === '\r') lineEnd--;
    return { line, col: Math.min(o, lineEnd) - lineStart + 1 };
}

/**
 * The range of `span` (0-based offsets, end exclusive) in `text`: 1-based lines and columns, the end exclusive, from the
 * span's first character to the one after its last. `undefined` for no span, an empty or an inverted one.
 */
export function opsemSpanRange(text: string, span: OpsemSpan | undefined): { readonly startLine: number; readonly startCol: number; readonly endLine: number; readonly endCol: number } | undefined {
    if (!span || !(span.end > span.start)) return undefined;
    const start = opsemOffsetPosition(text, span.start);
    const end = opsemOffsetPosition(text, span.end);
    return { startLine: start.line, startCol: start.col, endLine: end.line, endCol: end.col };
}

/** The lint of `text` against `mm` (parse, then check), each finding with its range: its span when it has one. */
export function opsemProblems(text: string, mm: TextMetamodel): readonly OpsemProblem[] {
    if (text.trim() === '') return [];
    const lines = text.split(/\r?\n/);
    return lintOpsem(text, mm).diagnostics.map(d => {
        const message = d.object ? `${d.message} (${d.object})` : d.message;
        const s = opsemSpanRange(text, d.span);
        if (s) return { severity: d.severity, code: d.code, message, ...s };
        const r = opsemNamedRange(lines, d.line, d.col, d.message);
        return {
            severity: d.severity, code: d.code, message,
            startLine: r.line, startCol: r.startCol, endLine: r.line, endCol: r.endCol,
        };
    });
}

/** What `opsemEditOperations` reads of a Monaco text model: the position of an offset, 1-based, as `getPositionAt` gives it. */
export interface OpsemPositionModel {
    getPositionAt(offset: number): { readonly lineNumber: number; readonly column: number };
}

/** A Monaco edit operation as `executeEdits` takes it: a range of 1-based lines and columns, the end exclusive, and its text. */
export interface OpsemEditOperation {
    readonly range: { readonly startLineNumber: number; readonly startColumn: number; readonly endLineNumber: number; readonly endColumn: number };
    readonly text: string;
}

/**
 * The replacements of an `opsemPatch` operation (0-based offsets of the text before the patch, the end exclusive) as Monaco
 * edit operations (P-2026-12-12-2052, slice S8b-2): each end through the model's `getPositionAt`, so a CRLF text is
 * located as Monaco counts it. The list keeps its order; Monaco applies it against the text before the edit, so no
 * offset is shifted. An insertion has an empty range.
 */
export function opsemEditOperations(model: OpsemPositionModel, replacements: readonly { readonly start: number; readonly end: number; readonly text: string }[]): OpsemEditOperation[] {
    return replacements.map(r => {
        const a = model.getPositionAt(r.start);
        const b = model.getPositionAt(r.end);
        return { range: { startLineNumber: a.lineNumber, startColumn: a.column, endLineNumber: b.lineNumber, endColumn: b.column }, text: r.text };
    });
}

/** «N errors, M warnings», the head of the problems list. */
export function opsemProblemCounts(problems: readonly OpsemProblem[]): string {
    const errors = problems.filter(p => p.severity === 'error').length;
    const warnings = problems.length - errors;
    return `${errors} ${errors === 1 ? 'error' : 'errors'}, ${warnings} ${warnings === 1 ? 'warning' : 'warnings'}`;
}

/** The markers of `problems`: an error red, a warning amber (Monaco's own severities). */
export function opsemMarkers(monaco: typeof Monaco, problems: readonly OpsemProblem[]): Monaco.editor.IMarkerData[] {
    return problems.map(p => ({
        severity: p.severity === 'error' ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
        message: p.message, code: p.code, source: 'semantics',
        startLineNumber: p.startLine, startColumn: p.startCol, endLineNumber: p.endLine, endColumn: p.endCol,
    }));
}

/**
 * The concrete syntax of memo §4: `--` comments, keywords, classes capitalised, the operators and the effects. The
 * fragment form (P-2026-12-12-1410): its keywords are keywords everywhere, `{ }` delimiters, `/` an operator (R-OPS-36).
 * Exported for the tests only.
 */
export const OPSEM_MONARCH: Monaco.languages.IMonarchLanguage = {
    tokenPostfix: '.jjscript',
    keywords: [...OPSEM_KEYWORDS, ...OPSEM_FRAGMENT_KEYWORDS],
    constants: ['true', 'false', 'done'],
    primitives: [...OPSEM_PRIMITIVES],
    tokenizer: {
        root: [
            [/--.*$/, 'comment'],
            [/\d+/, 'number'],
            [/[A-Za-z_]\w*/, {
                cases: {
                    '@constants': 'constant.language',
                    '@keywords': 'keyword',
                    '@primitives': 'support.function',
                    '~[A-Z]\\w*': 'type.identifier',
                    '@default': 'identifier',
                },
            }],
            [/->|:=/, 'operator.arrow'],
            [/\?\?|!=|<=|>=|\.\.|[=<>+\-*!&|/]/, 'operator'],
            [/\.\[|[[\](){},;:.]/, 'delimiter'],
        ],
    },
};

/** The brackets of the text, `{ }` of the fragment form among them. Exported for the tests only. */
export const OPSEM_LANGUAGE_CONFIGURATION: Monaco.languages.LanguageConfiguration = {
    comments: { lineComment: '--' },
    brackets: [['(', ')'], ['[', ']'], ['{', '}']],
    autoClosingPairs: [{ open: '(', close: ')' }, { open: '[', close: ']' }, { open: '{', close: '}' }],
};

let registered = false;

/** Registers the language once; the Text tab's `registerTextualMonaco` defines the theme it is shown in. */
export function registerOpsemMonaco(monaco: typeof Monaco): void {
    if (registered) return;
    registered = true;
    monaco.languages.register({ id: OPSEM_LANGUAGE_ID });
    monaco.languages.setMonarchTokensProvider(OPSEM_LANGUAGE_ID, OPSEM_MONARCH);
    monaco.languages.setLanguageConfiguration(OPSEM_LANGUAGE_ID, OPSEM_LANGUAGE_CONFIGURATION);
}
