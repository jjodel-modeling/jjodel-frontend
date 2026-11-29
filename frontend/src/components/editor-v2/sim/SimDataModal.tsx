/**
 * SimDataModal — the «State» dialog of the M1 face (the «Data» dialog until
 * R-SIM-103): the globals of one model (R-SIM-94, P-2026-09-29-0110,
 * docs/discovery/discovery_2026-09-29_sim_data_level.md §5).
 *
 * The model carries its own `simStateAttributes` key, with the record form of
 * R-SIM-67; the run merges it over the metamodel's (`mergeDeclarations`): a
 * global declared here overrides the metamodel's global of the same name, and
 * a global declared in the metamodel is the default of every model that
 * declares none. A model declares globals only: the table is the metamodel's
 * (`Declarations`, SimRolesModal.tsx) with its metaclass select fixed to Global,
 * in the same two columns and as wide (R-SIM-103, P-2026-10-03-0041). Its
 * context is the metamodel's declarations the model does not shadow
 * (`modelDeclarationScope`): their presentation names count for E-NODE, their
 * equations for «Read by»; «Written by» and «Read by» read this model's texts,
 * on row selection only.
 *
 * Below the table, read-only, the model's variables (R-SIM-148): the instances
 * of the metaclass bound to the `variable` role (`modelGlobals`, `variableScope`),
 * each with its name, domain text and initial. They are edited on the objects,
 * not here; they shadow a metamodel global as a row does, so they are in the
 * context too. The list is absent when the model has none.
 *
 * A draft over the model's key: Add attribute, the undeclared names of the
 * Reset line (added as rows when the dialog opens from them), the rows as
 * edited. Apply writes the key in one `state` assignment (`modelDataPatch`),
 * one undo step; it moves `runSignature`, so a run of the model is
 * interrupted. Cancel, the close button and Escape discard the draft.
 *
 * Portaled onto `document.body` as the roles dialog is, with its classes
 * (SimRolesModal.scss), and it stops keyboard and pointer events at its root
 * for the same reason: the editor's own handlers would otherwise receive them.
 */

import { ReactElement, SyntheticEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LPointerTargetable, store } from '../../../joiner';
import { STATE_ATTRIBUTES_KEY, stateAttributeRows } from '../../../model/simulation/stateAttributesCodec';
import { modelGlobals, printDomainText } from '../../../model/simulation/variableDomain';
import { modelDataPatch, modelDataRows, newGlobalRow, runBag } from './simBridge';
import { Declarations } from './SimRolesModal';
import { modelDeclarationScope, usageTexts, variableScope } from './simStateUsage';
import type { UsageText } from './simStateUsage';
import type { StateAttributeRecord } from '../../../model/simulation/stateAttributesCodec';
import './SimRolesModal.scss';

export interface SimDataModalProps {
    /** The M1 model whose bag holds its globals. */
    modelId: string;
    /** Its name, for the title; '' when unknown. */
    modelName: string;
    /** The raw `simStateAttributes` of the model's bag, `null` when unset. */
    stateAttributesRaw: string | null;
    /** The undeclared names of the Reset line the dialog was opened from, added as rows; empty from the entry. */
    undeclared: readonly string[];
    onClose: () => void;
    onApplied: () => void;
}

/** Stops a React event at the dialog: the portal still bubbles through the editor's React tree. */
const stop = (e: SyntheticEvent) => e.stopPropagation();

export function SimDataModal(props: SimDataModalProps): ReactElement {
    const { modelId, modelName, stateAttributesRaw, undeclared, onClose, onApplied } = props;

    const stored = useMemo(() => stateAttributeRows(stateAttributesRaw ?? undefined), [stateAttributesRaw]);
    // The names of the Reset line are a draft from the start: Apply writes them, Cancel drops them.
    const [draft, setDraft] = useState<StateAttributeRecord[] | null>(() => {
        const opened = modelDataRows(stored.rows, undeclared);
        return opened.length > stored.rows.length ? opened : null;
    });
    const [focusRow, setFocusRow] = useState<number | null>(() => (draft ? stored.rows.length : null));
    const rows = draft ?? stored.rows;
    const dialogRef = useRef<HTMLDivElement>(null);
    // The metamodel's declarations, read once on open (the dialog is modal), and those this model leaves in scope.
    const metamodelRows = useMemo(() => {
        const lookup: any = (store.getState() as any).idlookup ?? {};
        const raw = lookup[lookup[modelId]?.instanceof]?._state?.[STATE_ATTRIBUTES_KEY];
        return stateAttributeRows(typeof raw === 'string' ? raw : undefined).rows;
    }, [modelId]);
    // R-SIM-148: the model's variable instances, read once on open as the metamodel's are; display only.
    const variables = useMemo(() => {
        const lookup: any = (store.getState() as any).idlookup ?? {};
        return variableScope(modelGlobals(lookup, modelId, lookup[lookup[modelId]?.instanceof]?._state).decls);
    }, [modelId]);
    const context = useMemo(() => modelDeclarationScope(rows, metamodelRows, variables), [rows, metamodelRows, variables]);
    // This model's texts for the features the metamodel's run bag binds, on row selection only.
    const readTexts = useCallback((): readonly UsageText[] => {
        const lookup: any = (store.getState() as any).idlookup ?? {};
        return usageTexts(lookup, runBag(lookup[lookup[modelId]?.instanceof]?._state ?? {}, lookup), [modelId]);
    }, [modelId]);
    const addRef = useRef<HTMLButtonElement>(null);

    // Escape closes without writing: from inside, the root's onKeyDown; with the focus outside, this listener.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    // Opened from the entry, Add attribute takes the focus; from the Reset line, the first added row (Declarations).
    useEffect(() => {
        if (draft) return;
        if (addRef.current) addRef.current.focus(); else dialogRef.current?.focus();
        // Once, on open.
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const add = (): void => {
        const next = [...rows, newGlobalRow(rows)];
        setDraft(next);
        setFocusRow(next.length - 1);
    };

    const apply = (): void => {
        const lmodel: any = LPointerTargetable.fromPointer(modelId as any);
        if (!lmodel || draft === null) return;
        lmodel.state = modelDataPatch(draft);
        onApplied();
    };

    const title = modelName ? `State of ${modelName}` : 'State';

    return createPortal(
        <div
            className="sim-roles-modal-backdrop"
            role="presentation"
            onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape') onClose(); }} onKeyUp={stop} onMouseDown={stop} onMouseUp={stop} onClick={stop} onDoubleClick={stop}
            onPointerDown={stop} onPointerUp={stop} onContextMenu={stop} onWheel={stop}
        >
            <div className="sim-roles-modal sim-roles-modal--wide" role="dialog" aria-modal="true" aria-labelledby="sim-data-modal-title" tabIndex={-1} ref={dialogRef}>
                <div className="sim-roles-modal__header">
                    <div className="sim-roles-modal__title-row">
                        <h2 className="sim-roles-modal__title" id="sim-data-modal-title">{title}</h2>
                        <button type="button" className="sim-roles-modal__close" title="Close" aria-label="Close" onClick={onClose}>
                            <i className="bi bi-x-lg" />
                        </button>
                    </div>
                    <span className="sim-roles-modal__subtitle">
                        The globals of this model. One declared here overrides the metamodel&apos;s of the same name.
                    </span>
                </div>
                <div className="sim-roles-modal__body">
                    <div className="sim-roles-modal__data">
                        <div className="sim-roles-modal__data-head">
                            <div className="sim-roles-modal__section">
                                <i className="bi bi-database" />
                                Globals<span className="sim-roles-modal__count">{rows.length}</span>
                            </div>
                            <span className="sim-roles-modal__data-note">read as model.[name]</span>
                            <button type="button" className="sim-roles-modal__btn sim-roles-modal__btn--outline sim-roles-modal__add" ref={addRef} onClick={add}>
                                <i className="bi bi-plus-lg" />
                                Add attribute
                            </button>
                        </div>
                        {!stored.readable && draft === null && (
                            <div className="sim-roles-modal__warning">The stored declarations are not readable. Adding an attribute replaces them.</div>
                        )}
                        <Declarations
                            rows={rows} classes={[]} onChange={setDraft} focusRow={focusRow} onFocused={() => setFocusRow(null)} globalsOnly
                            context={context} readTexts={readTexts}
                        />
                        {variables.length > 0 && (
                            <div className="sim-roles-modal__variables" aria-label="Variables">
                                <div className="sim-roles-modal__data-head">
                                    <div className="sim-roles-modal__section">
                                        <i className="bi bi-box" />
                                        Variables<span className="sim-roles-modal__count">{variables.length}</span>
                                    </div>
                                    <span className="sim-roles-modal__data-note">read as model.[name], edited on the object</span>
                                </div>
                                {variables.map(v => (
                                    <div key={v.name} className="sim-roles-modal__variable" title={`${v.name}: ${v.domain ? printDomainText(v.domain) : ''}, initial ${v.initial}`}>
                                        <code>{v.name}</code>
                                        <span className="sim-roles-modal__data-note"> : {v.domain ? printDomainText(v.domain) : ''} · initial {v.initial}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                <div className="sim-roles-modal__footer">
                    <span className="sim-roles-modal__note">A metaclass attribute is declared in the metamodel.</span>
                    <div className="sim-roles-modal__actions sim-roles-modal__actions--end">
                        <button type="button" className="sim-roles-modal__btn sim-roles-modal__btn--secondary" onClick={onClose}>Cancel</button>
                        <button
                            type="button"
                            className="sim-roles-modal__btn sim-roles-modal__btn--primary"
                            disabled={draft === null}
                            title={draft === null ? 'Nothing to write' : 'Write the globals in one step; one undo reverts it. A run of this model is interrupted.'}
                            onClick={apply}
                        >
                            Apply
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body,
    );
}

export default SimDataModal;
