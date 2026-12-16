/**
 * EbnfTab: the EBNF of a language as an editable artifact (P-2026-12-08-2230; R-TXT-92..96). Monaco on the dialect
 * Jjodel emits; the text reaches the metamodel only on Apply, or Ctrl/Cmd+S, which applies (R-TXT-93). While the text
 * is typed it is read after a pause: its errors are markers and a list, and when it parses the delta against the last
 * applied text is previewed (added, renamed, changed, deleted). A delta that deletes a referenced element asks first and
 * lists what is lost (R-TXT-94). The toolbar says when text and metamodel are out of step (R-TXT-95); an Apply is one
 * undo step, and an undo that restores the stored text brings an unedited editor back with it.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import Editor from '@monaco-editor/react';
import type { OnMount } from '@monaco-editor/react';
import type { DeltaEntry, LostReference } from '../ebnfDelta';
import { TEXTUAL_EBNF_KEY } from '../ebnfDelta';
import { saveAction, trackEbnfDraft, TEXTUAL_EBNF_DRAFT_KEY } from '../ebnfDrafts';
import type { EbnfPlan } from './openTextualTab';
import { EBNF_TEMPLATES } from './ebnfTemplates';
import EditorBar from '../../../components/editor-v2/EditorBar';
import LanguageChip from '../../../components/editor-v2/LanguageChip';
import './EbnfTab.scss';

export interface EbnfTabProps {
    readonly metamodelId: string;
    /** The last applied text: the stored one, else the canonical print. */
    readonly base: () => string;
    readonly plan: (text: string) => EbnfPlan;
    readonly apply: (text: string) => Promise<{ ok: boolean; message: string }>;
    /** The unapplied draft stored with the project (A5), null when none: the editor starts from it. */
    readonly draft?: () => string | null;
    /** Stores `text` as the unapplied draft, or clears it with null (the project save, R-TXT-93). */
    readonly keepDraft?: (text: string | null) => Promise<boolean>;
    /** Called once the metamodel is no longer in the store (an undo of «New EBNF», a deletion): closes the tab. */
    readonly onGone?: () => void;
    /** The dock tab's id (openTextualTab.tsx `ebnfTabId`): the language chip reads the language from it; no chip without it. */
    readonly tabId?: string;
}

type TextualMonacoModule = typeof import('./textualMonaco');

/** The pause in typing after which the text is read (the inverse is not cheap on a long grammar). */
const READ_DELAY_MS = 400;

const KIND_ICON: Record<DeltaEntry['kind'], string> = {
    added: 'bi-plus-circle',
    renamed: 'bi-pencil',
    changed: 'bi-arrow-repeat',
    deleted: 'bi-dash-circle',
};

const lossText = (l: LostReference): string => `${l.element}: ${l.count} ${l.what}`;

/** The tab title: the language's name from the store, so a rename shows at once (as ScriptTab.tsx `ScriptTabTitle`). */
export function EbnfTabTitle({ metamodelId, name }: { readonly metamodelId: string; readonly name: string }) {
    const stored = useSelector((s: any) => s?.idlookup?.[metamodelId]?.name as string | undefined);
    return <div className="tab-title active-on-mouseenter" data-type="textual">{stored ? `${stored} · EBNF` : name}</div>;
}

/** The part of the Monaco editor the sources of the tab use. */
type DraftEditor = Pick<Parameters<OnMount>[0], 'getModel' | 'executeEdits' | 'pushUndoStop' | 'focus'>;

/** True when the tab shows its empty state (R-TXT-108): the text is empty, not merely blank. */
export const ebnfEmptyState = (text: string): boolean => text === '';

/**
 * Puts `value` in the editor as an edit of the whole text, so Ctrl/Cmd+Z in the editor takes it back, and in the tab's
 * text (R-TXT-108): a draft, out of step until Apply (R-TXT-93). Nothing reaches the metamodel here.
 */
export function insertDraft(editor: DraftEditor | null, value: string, setText: (text: string) => void): void {
    const model = editor?.getModel();
    if (editor && model) {
        editor.pushUndoStop();
        editor.executeEdits('ebnf-source', [{ range: model.getFullModelRange(), text: value }]);
        editor.pushUndoStop();
        editor.focus();
    }
    setText(value);
}

/** Reads `file` and puts its text in the editor as `insertDraft` does; nothing without a file. */
export async function loadEbnfFile(file: Pick<File, 'text'> | undefined, editor: DraftEditor | null, setText: (text: string) => void): Promise<void> {
    if (!file) return;
    insertDraft(editor, await file.text(), setText);
}

/** The R-TXT-94 question of the project save, which runs outside the tab: the same rows as the tab's confirmation. */
const confirmLossOnSave = (lost: readonly LostReference[]): boolean =>
    window.confirm(`Saving applies the EBNF, which deletes referenced elements:\n\n${lost.map(lossText).join('\n')}\n\nOK deletes and applies; Cancel saves the text as an unapplied draft.`);

export function EbnfTab({ metamodelId, base, plan, apply, draft, keepDraft, onGone, tabId }: EbnfTabProps) {
    const exists = useSelector((s: any) => !!s?.idlookup?.[metamodelId]);
    // As MetamodelTab.tsx closes the canvas of a metamodel that is gone (R-TXT-108: one undo of «New EBNF» closes this tab too).
    useEffect(() => { if (!exists) onGone?.(); }, [exists]); // eslint-disable-line react-hooks/exhaustive-deps
    const stored = useSelector((s: any) => s?.idlookup?.[metamodelId]?._state?.[TEXTUAL_EBNF_KEY] as string | undefined);
    const storedDraft = useSelector((s: any) => s?.idlookup?.[metamodelId]?._state?.[TEXTUAL_EBNF_DRAFT_KEY] as string | undefined);
    const [ui, setUi] = useState<TextualMonacoModule | null>(null);
    const [applied, setApplied] = useState<string>(() => base());
    // A draft saved with the project (A5) is where the editor starts: out of step until applied.
    const [initial] = useState<string>(() => draft?.() ?? applied);
    const [text, setText] = useState<string>(initial);
    const [read, setRead] = useState<{ text: string; plan: EbnfPlan } | null>(null);
    const [confirming, setConfirming] = useState<readonly LostReference[] | null>(null);
    const [running, setRunning] = useState(false);
    const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
    const monacoRef = useRef<Parameters<OnMount>[1] | null>(null);
    const fileRef = useRef<HTMLInputElement | null>(null);
    const [templates, setTemplates] = useState(false);
    // Where the editor's text column starts (after the gutter): the empty state is placed there.
    const [contentLeft, setContentLeft] = useState<number | null>(null);
    const textRef = useRef(text);
    textRef.current = text;

    useEffect(() => { void import('./textualMonaco').then(m => setUi(m)); }, []);

    // The stored text changed under the tab (an Apply, its undo): an editor not edited since follows it.
    useEffect(() => {
        const next = base();
        setApplied(prev => {
            if (textRef.current === prev && next !== prev) {
                setText(next);
                editorRef.current?.setValue(next);
            }
            return next;
        });
    }, [stored]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (text === applied) { setRead(null); return; }
        const timer = setTimeout(() => setRead({ text, plan: plan(text) }), READ_DELAY_MS);
        return () => clearTimeout(timer);
    }, [text, applied, plan]);

    // The errors as markers in the editor.
    useEffect(() => {
        const monaco = monacoRef.current;
        const model = editorRef.current?.getModel();
        if (!monaco || !model) return;
        const errors = read && read.text === text ? read.plan.errors : [];
        monaco.editor.setModelMarkers(model, 'ebnf-apply', errors.map(e => ({
            severity: monaco.MarkerSeverity.Error, message: e.message,
            startLineNumber: e.line, startColumn: e.column, endLineNumber: e.line, endColumn: e.column + 1,
        })));
    }, [read, text]);

    const current = read !== null && read.text === text;
    const outOfStep = text !== applied;
    const errors = current ? read.plan.errors : [];
    const delta = current ? read.plan.delta : null;
    const semantics = current ? read.plan.semantics ?? null : null;
    const blocked = !!delta && delta.issues.length > 0;
    const canApply = outOfStep && current && errors.length === 0 && !!delta && !blocked && !running;

    const run = useCallback(async (confirmed: boolean) => {
        if (!canApply || !read) return;
        if (!confirmed && read.plan.lost.length) { setConfirming(read.plan.lost); return; }
        setConfirming(null);
        setRunning(true);
        try {
            const r = await apply(read.text);
            if (r.ok) setApplied(base());
        } finally {
            setRunning(false);
        }
    }, [canApply, read, apply, base]);

    const runRef = useRef(run);
    runRef.current = run;

    // The project save applies first (R-TXT-93, chat review 22:57): registered while the text is not the applied one,
    // or a stored draft is there to clear. Reads the live text, not the debounced plan.
    const pending = text !== applied || typeof storedDraft === 'string';
    useEffect(() => trackEbnfDraft(pending, async () => {
        const t = textRef.current;
        const a = base();
        if (t === a) { await keepDraft?.(null); return { outcome: 'none' }; }
        const p = plan(t);
        if (saveAction(p, () => confirmLossOnSave(p.lost)) === 'keep') { await keepDraft?.(t); return { outcome: 'kept' }; }
        const r = await apply(t);
        if (r.ok) { setApplied(base()); return { outcome: 'applied' }; }
        await keepDraft?.(t);
        return { outcome: 'failed' };
    }), [pending, base, plan, apply, keepDraft]);

    const onMount: OnMount = (editor, monaco) => {
        editorRef.current = editor;
        monacoRef.current = monaco;
        // Save applies first (R-TXT-93): Ctrl/Cmd+S in the tab is Apply.
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => { void runRef.current(false); });
        // The tab opens ready to type in (R-TXT-108: «New EBNF» lands here).
        editor.focus();
        // The painted left of the text column, read off the DOM: Monaco's layout info says 65 px where the text is painted
        // at 30 (measured by the probe of P-2026-12-09-0655; a stylesheet of the app narrows the gutter).
        const place = () => requestAnimationFrame(() => {
            const dom = editor.getDomNode();
            const text = dom?.querySelector('.editor-scrollable');
            const host = dom?.closest('.ebnf-tab__editor');
            if (text && host) setContentLeft(Math.round(text.getBoundingClientRect().left - host.getBoundingClientRect().left));
        });
        place();
        editor.onDidLayoutChange(place);
    };

    // The template menu closes on Escape and on a click outside it.
    useEffect(() => {
        if (!templates) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setTemplates(false); };
        const onDown = (e: MouseEvent) => { if (!(e.target as Element | null)?.closest?.('.ebnf-tab__empty-anchor')) setTemplates(false); };
        document.addEventListener('keydown', onKey, true);
        document.addEventListener('mousedown', onDown, true);
        return () => { document.removeEventListener('keydown', onKey, true); document.removeEventListener('mousedown', onDown, true); };
    }, [templates]);

    const insertTemplate = (id: string) => {
        setTemplates(false);
        const t = EBNF_TEMPLATES.find(x => x.id === id);
        if (t) insertDraft(editorRef.current, t.text, setText);
    };

    const status = !outOfStep ? 'In step with the metamodel'
        : !current ? 'Reading…'
        : errors.length ? `${errors.length} error${errors.length === 1 ? '' : 's'}: the metamodel stays as last applied`
        : blocked ? delta!.issues[0]
        : 'Not applied: the metamodel stays as last applied';

    return (
        <div className="ebnf-tab">
            {/* The shared editor bar (R-MT-38; discovery R4, P-2026-12-10-1730): the language chip, the sync state and the
                status left, Apply right, so it never scrolls out of view. */}
            <EditorBar className="ebnf-tab__editor-bar" ariaLabel="EBNF"
                left={<>
                {tabId && <LanguageChip tabId={tabId} current="ebnf" />}
                <span className={'ebnf-tab__sync' + (outOfStep ? ' ebnf-tab__sync--out' : '')} role="status" title={status}>
                    <i className={`bi ${outOfStep ? 'bi-exclamation-circle' : 'bi-check-circle'}`} aria-hidden="true" />
                    {outOfStep ? 'Out of step' : 'In step'}
                </span>
                <span className="ebnf-tab__status">{status}</span>
                </>}
                right={
                <button type="button" className="ebnf-tab__apply" disabled={!canApply} onClick={() => void run(false)}
                        title="Apply the text to the metamodel (Ctrl/Cmd+S)">
                    <i className="bi bi-check2-square" aria-hidden="true" /> {running ? 'Applying…' : 'Apply'}
                </button>
                }
            />
            <div className="ebnf-tab__body">
                <div className="ebnf-tab__editor">
                    {ui && (
                        <Editor width="100%" height="100%" language={ui.EBNF_LANGUAGE_ID} defaultValue={initial}
                                theme={ui.TEXTUAL_THEME_ID} beforeMount={ui.registerTextualMonaco} onMount={onMount}
                                onChange={v => setText(v ?? '')}
                                options={{ minimap: { enabled: false }, fontSize: 13, scrollBeyondLastLine: false, readOnly: running,
                                           fontFamily: "'IBM Plex Mono', Monaco, Consolas, monospace", renderLineHighlight: 'none' }} />
                    )}
                    {/* R-TXT-108: the sources of «New EBNF», over the editor's first line while the text is empty; no layout shift. */}
                    {ui && ebnfEmptyState(text) && !running && (
                        <div className="ebnf-tab__empty" style={contentLeft !== null ? { left: contentLeft + 4 } : undefined}>
                            <span>Start typing, or </span>
                            <span className="ebnf-tab__empty-anchor">
                                <button type="button" className="ebnf-tab__empty-link" aria-haspopup="menu" aria-expanded={templates}
                                        onClick={() => setTemplates(o => !o)}>
                                    insert a template
                                </button>
                                {templates && (
                                    <ul className="ebnf-tab__menu" role="menu" aria-label="Templates">
                                        {EBNF_TEMPLATES.map(t => (
                                            <li key={t.id} role="none">
                                                <button type="button" role="menuitem" onClick={() => insertTemplate(t.id)}>
                                                    <i className="bi bi-file-earmark-text" aria-hidden="true" /> {t.label}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </span>
                            <span className="ebnf-tab__empty-sep" aria-hidden="true">·</span>
                            <button type="button" className="ebnf-tab__empty-link" onClick={() => { setTemplates(false); fileRef.current?.click(); }}>
                                load from file
                            </button>
                            <input ref={fileRef} type="file" accept=".ebnf,.txt,text/plain" hidden
                                   onChange={e => { void loadEbnfFile(e.target.files?.[0], editorRef.current, setText); e.target.value = ''; }} />
                        </div>
                    )}
                </div>
                {outOfStep && current && (errors.length > 0 || (delta && delta.entries.length > 0)) && (
                    <div className="ebnf-tab__side">
                        {errors.length > 0 ? (
                            <ul className="ebnf-tab__list" aria-label="Errors">
                                {errors.map((e, i) => (
                                    <li key={i} className="ebnf-tab__row ebnf-tab__row--error">
                                        <button type="button" onClick={() => {
                                            const p = { lineNumber: e.line, column: e.column };
                                            editorRef.current?.setPosition(p);
                                            editorRef.current?.revealPositionInCenter(p);
                                            editorRef.current?.focus();
                                        }}>
                                            <i className="bi bi-x-circle" aria-hidden="true" />
                                            <span className="ebnf-tab__at">{`${e.line}:${e.column}`}</span>
                                            <span>{e.message}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <ul className="ebnf-tab__list" aria-label="Changes to apply">
                                {delta!.entries.map((d, i) => (
                                    <li key={i} className={`ebnf-tab__row ebnf-tab__row--${d.kind}`}>
                                        <i className={`bi ${KIND_ICON[d.kind]}`} aria-hidden="true" />
                                        <span className="ebnf-tab__kind">{d.kind}</span>
                                        <span className="ebnf-tab__name">{d.from ? `${d.from} → ${d.name}` : d.name}</span>
                                        {d.derived && <span className="ebnf-tab__detail">(derived)</span>}
                                        {d.detail && <span className="ebnf-tab__detail">{d.detail}</span>}
                                    </li>
                                ))}
                                {semantics?.rewrites.map((w, i) => (
                                    <li key={`sem${i}`} className="ebnf-tab__row ebnf-tab__row--changed">
                                        <i className={`bi ${KIND_ICON.changed}`} aria-hidden="true" />
                                        <span className="ebnf-tab__kind">JjSem</span>
                                        <span className="ebnf-tab__name">{`line ${w.line}`}</span>
                                        <span className="ebnf-tab__detail">{w.after.trim()}</span>
                                    </li>
                                ))}
                                {semantics?.skipped.map((k, i) => (
                                    <li key={`semskip${i}`} className="ebnf-tab__row ebnf-tab__row--error">
                                        <i className="bi bi-exclamation-triangle" aria-hidden="true" />
                                        <span className="ebnf-tab__kind">JjSem</span>
                                        <span className="ebnf-tab__name">{`line ${k.line}`}</span>
                                        <span className="ebnf-tab__detail">{`${k.name} not rewritten: it may be a feature of ${k.owners.join(' or ')}`}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
            {confirming && (
                <div className="ebnf-tab__confirm" role="alertdialog" aria-labelledby="ebnf-tab-confirm-title">
                    <div id="ebnf-tab-confirm-title" className="ebnf-tab__confirm-title">
                        <i className="bi bi-exclamation-triangle" aria-hidden="true" /> Applying deletes referenced elements
                    </div>
                    <ul className="ebnf-tab__confirm-list">
                        {confirming.map((l, i) => <li key={i}>{lossText(l)}</li>)}
                    </ul>
                    <div className="ebnf-tab__confirm-actions">
                        <button type="button" className="ebnf-tab__btn" onClick={() => setConfirming(null)}>Cancel</button>
                        <button type="button" className="ebnf-tab__btn ebnf-tab__btn--danger" onClick={() => void run(true)}>Delete and apply</button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default EbnfTab;
