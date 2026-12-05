/**
 * SimCounterexampleDialog — «Load counterexample…» of an OL run (D4, P-2026-12-05-0615, R-SIM-154; report
 * docs/discovery/discovery_2026-12-05_opsem_d4_panel.md).
 *
 * A paste area for nuXmv's text trace and a file picker that fills it; Load hands the text to the panel, which
 * converts it against the current run (simScenarios.ts `scenarioFromCounterexample`) and saves the scenario. A trace
 * that does not convert (no trace, a name the run does not know, a Sync program) comes back as a message, shown here
 * under the paste area; the dialog stays open. Nothing is thrown at the user.
 *
 * The shell is SimInputDialog's (the Simulation roles dialog's classes), portaled onto `document.body` so nothing in
 * the panel moves; keyboard and pointer events stopped at the root, so Backspace in the paste area never reaches the
 * canvas. Escape cancels; Enter is the paste area's newline, never Load.
 */

import { ReactElement, SyntheticEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './SimRolesModal.scss';
import './SimCounterexampleDialog.scss';

export interface SimCounterexampleDialogProps {
    /** The model's name, in the subtitle. */
    modelName: string;
    onCancel: () => void;
    /** Converts and saves the text; `null` when it did (the panel closes the dialog), else the message to show. */
    onLoad: (text: string) => string | null;
}

/** Stops a React event at the dialog: the portal still bubbles through the editor's React tree. */
const stop = (e: SyntheticEvent) => e.stopPropagation();

export function SimCounterexampleDialog({ modelName, onCancel, onLoad }: SimCounterexampleDialogProps): ReactElement {
    const [text, setText] = useState('');
    const [fileName, setFileName] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const areaRef = useRef<HTMLTextAreaElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onCancel]);
    useEffect(() => { areaRef.current?.focus(); }, []);

    const load = (): void => { setError(onLoad(text)); };
    const pick = (file: File | undefined): void => {
        if (!file) return;
        setFileName(file.name);
        setError(null);
        file.text().then(setText, (e: unknown) => setError(`The file does not read: ${e instanceof Error ? e.message : String(e)}.`));
    };

    return createPortal(
        <div
            className="sim-roles-modal-backdrop"
            role="presentation"
            onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape') onCancel(); }}
            onKeyUp={stop} onMouseDown={stop} onMouseUp={stop} onClick={stop} onDoubleClick={stop}
            onPointerDown={stop} onPointerUp={stop} onContextMenu={stop} onWheel={stop}
        >
            <div className="sim-roles-modal sim-cex-dialog" role="dialog" aria-modal="true" aria-labelledby="sim-cex-dialog-title" tabIndex={-1}>
                <div className="sim-roles-modal__header">
                    <div className="sim-roles-modal__title-row">
                        <h2 className="sim-roles-modal__title" id="sim-cex-dialog-title">Load counterexample</h2>
                        <button type="button" className="sim-roles-modal__close" title="Cancel" aria-label="Cancel" onClick={onCancel}>
                            <i className="bi bi-x-lg" />
                        </button>
                    </div>
                    <span className="sim-roles-modal__subtitle">{`nuXmv's trace on the exported ${modelName}.smv, saved as a scenario.`}</span>
                </div>
                <div className="sim-roles-modal__body">
                    <textarea
                        ref={areaRef}
                        className="sim-cex-dialog__text"
                        aria-label="Counterexample text"
                        placeholder={'-- specification ... is false\n-- as demonstrated by the following execution sequence\n  -> State: 1.1 <-\n    ...'}
                        spellCheck={false}
                        value={text}
                        onChange={e => { setText(e.target.value); setError(null); }}
                    />
                    <div className="sim-cex-dialog__file">
                        <button type="button" className="sim-roles-modal__btn sim-roles-modal__btn--secondary" onClick={() => fileRef.current?.click()}>
                            Choose file…
                        </button>
                        <span className="sim-cex-dialog__file-name" title={fileName ?? undefined}>{fileName ?? 'or paste the trace above'}</span>
                        <input
                            ref={fileRef}
                            type="file"
                            accept=".txt,.out,.log,text/plain"
                            hidden
                            aria-label="Counterexample file"
                            onChange={e => { pick(e.target.files?.[0]); e.target.value = ''; }}
                        />
                    </div>
                    {error && <div className="sim-cex-dialog__error" role="alert">{error}</div>}
                </div>
                <div className="sim-roles-modal__footer">
                    <div className="sim-roles-modal__actions sim-roles-modal__actions--end">
                        <button type="button" className="sim-roles-modal__btn sim-roles-modal__btn--secondary" onClick={onCancel}>Cancel</button>
                        <button
                            type="button"
                            className="sim-roles-modal__btn sim-roles-modal__btn--primary"
                            disabled={text.trim() === ''}
                            title={text.trim() === '' ? 'Paste the trace or choose its file first' : 'Load the counterexample as a scenario'}
                            onClick={load}
                        >
                            Load
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body,
    );
}

export default SimCounterexampleDialog;
