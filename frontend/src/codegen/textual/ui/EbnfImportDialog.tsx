/**
 * EbnfImportDialog — the dialog of «Import from EBNF» (P-2026-12-04-1145; R-TXT-60, R-TXT-67), on the ConfirmDialog
 * frame of GeneratorImportDialog.tsx, portalled to the body so the dock panel that opens it does not clip it.
 *
 * The EBNF is read as it is typed (ebnfInverse.ts `inverseEbnf`) and its issues are listed with their line and column;
 * a click moves the editor's cursor there. The parser's refusals are errors; a shape outside the forward direction's
 * image (`shape`, A3) and an A1 miss (`roundtrip`) are warnings and do not block. A name the JjScript script cannot spell
 * (ebnfImport.ts `metamodelScript`) is an error. Import is disabled while there is an error. After the import the
 * dialog shows the run and the EBNF the metamodel now prints, with where it differs from the input when it does.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Editor from '@monaco-editor/react';
import type { OnMount } from '@monaco-editor/react';
import { inverseEbnf } from '../ebnfInverse';
import { metamodelScript } from '../ebnfImport';
import type { EbnfImportResult } from '../ebnfImport';
import '../../../components/ConfirmDialog/confirm-dialog.scss';
import './EbnfImportDialog.scss';

export interface EbnfImportDialogProps {
    /** Builds the metamodel from the EBNF `text` (openTextualTab.tsx `importEbnf`). */
    readonly onImport: (text: string) => Promise<EbnfImportResult>;
    readonly onClose: () => void;
}

/** One row of the issues list. */
interface Row {
    readonly level: 'error' | 'warning';
    readonly line?: number;
    readonly column?: number;
    readonly message: string;
}

/** The pause in typing after which the text is read. */
const READ_DELAY_MS = 300;

/** The issues of `text`: the inverse's, then, when it has no error, the names the script cannot spell. */
function rowsOf(text: string): Row[] {
    if (!text.trim()) return [];
    const inv = inverseEbnf(text);
    const rows: Row[] = inv.issues.map(i => ({
        level: i.code === 'shape' || i.code === 'roundtrip' ? 'warning' : 'error',
        line: i.line,
        column: i.column,
        message: i.message,
    }));
    if (rows.some(r => r.level === 'error')) return rows;
    return [...rows, ...metamodelScript(inv.metamodel).issues.map(i => ({ level: 'error' as const, message: `${i.element}: ${i.message}` }))];
}

export function EbnfImportDialog({ onImport, onClose }: EbnfImportDialogProps) {
    const [text, setText] = useState('');
    const [read, setRead] = useState<{ text: string; rows: Row[] }>({ text: '', rows: [] });
    const [running, setRunning] = useState(false);
    const [result, setResult] = useState<EbnfImportResult | null>(null);
    const editorRef = useRef<Parameters<OnMount>[0] | null>(null);

    useEffect(() => {
        const timer = setTimeout(() => setRead({ text, rows: rowsOf(text) }), READ_DELAY_MS);
        return () => clearTimeout(timer);
    }, [text]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !running) onClose(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [running, onClose]);

    const current = read.text === text;
    const errors = read.rows.filter(r => r.level === 'error').length;
    const canImport = !running && result === null && current && text.trim() !== '' && errors === 0;
    const status = !text.trim() ? 'Paste or type the EBNF' : !current ? 'Reading…' : read.rows.length === 0 ? 'No issue' : `${read.rows.length} issue${read.rows.length === 1 ? '' : 's'}`;
    const derived = useMemo(() => (result?.ebnf ?? null), [result]);

    const goTo = (r: Row) => {
        const editor = editorRef.current;
        if (!editor || r.line === undefined) return;
        const position = { lineNumber: r.line, column: r.column ?? 1 };
        editor.setPosition(position);
        editor.revealPositionInCenter(position);
        editor.focus();
    };

    const run = async () => {
        if (!canImport) return;
        setRunning(true);
        try {
            setResult(await onImport(text));
        } finally {
            setRunning(false);
        }
    };

    return createPortal(
        <>
            <div className="confirm-dialog-backdrop" onClick={() => { if (!running) onClose(); }} aria-hidden="true" />
            <div className="confirm-dialog ebnf-import" role="dialog" aria-modal="true" aria-labelledby="ebnf-import-title">
                <div className="confirm-dialog-content ebnf-import__content">
                    <h2 id="ebnf-import-title" className="confirm-dialog-title">
                        <i className="bi bi-box-arrow-in-down" aria-hidden="true" /> Import from EBNF
                    </h2>
                    <div className="ebnf-import__editor">
                        <Editor
                            width="100%"
                            height="100%"
                            language="plaintext"
                            defaultValue=""
                            onChange={v => setText(v ?? '')}
                            onMount={editor => { editorRef.current = editor; editor.focus(); }}
                            options={{
                                readOnly: running || result !== null,
                                minimap: { enabled: false },
                                lineNumbers: 'on',
                                folding: false,
                                fontSize: 13,
                                fontFamily: "'IBM Plex Mono', Monaco, Consolas, monospace",
                                scrollBeyondLastLine: false,
                                renderLineHighlight: 'none',
                                wordWrap: 'off',
                            }}
                        />
                    </div>
                    <div className={'ebnf-import__status' + (current && errors > 0 ? ' ebnf-import__status--error' : '')} role="status">{status}</div>
                    {current && read.rows.length > 0 && (
                        <ul className="ebnf-import__issues" aria-label="Issues">
                            {read.rows.map((r, i) => (
                                <li key={i} className={`ebnf-import__issue ebnf-import__issue--${r.level}`}>
                                    <button type="button" className="ebnf-import__issue-button" disabled={r.line === undefined} onClick={() => goTo(r)}>
                                        <i className={`bi ${r.level === 'error' ? 'bi-x-circle' : 'bi-exclamation-triangle'}`} aria-hidden="true" />
                                        {r.line !== undefined && <span className="ebnf-import__at">{`${r.line}:${r.column ?? 1}`}</span>}
                                        <span>{r.message}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    {result && (
                        <div className="ebnf-import__result">
                            <div className={'ebnf-import__run' + (!result.ran || result.failed > 0 ? ' ebnf-import__run--error' : '')} role="status">
                                {result.ran ? `${result.applied} of ${result.lines} line(s) applied, ${result.failed} failed, ${result.ms} ms.` : result.message}
                            </div>
                            {result.ran && (
                                <>
                                    <div className={'ebnf-import__verdict' + (derived !== null && result.difference === null ? '' : ' ebnf-import__verdict--differs')}>
                                        {derived === null
                                            ? 'The metamodel\'s EBNF cannot be derived.'
                                            : result.difference === null
                                                ? 'The metamodel prints the same EBNF, up to spaces.'
                                                : `The metamodel's EBNF differs from the input at ${result.difference.line}:${result.difference.column}.`}
                                    </div>
                                    {derived !== null && <pre className="ebnf-import__derived" aria-label="The metamodel's EBNF">{derived}</pre>}
                                </>
                            )}
                        </div>
                    )}
                    <div className="confirm-dialog-actions">
                        <button type="button" className="confirm-dialog-btn confirm-dialog-btn--secondary" disabled={running} onClick={onClose}>
                            {result ? 'Close' : 'Cancel'}
                        </button>
                        {!result && (
                            <button type="button" className="confirm-dialog-btn confirm-dialog-btn--info" disabled={!canImport}
                                    title={errors > 0 ? 'Fix the errors first' : undefined} onClick={() => void run()}>
                                {running ? 'Importing…' : 'Import'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </>,
        document.body,
    );
}

export default EbnfImportDialog;
