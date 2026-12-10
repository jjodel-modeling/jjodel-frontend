/**
 * SimVerifyList — the Verify mode of the simulation panel for a textual language (P-2026-12-07-0030, lane L-B of
 * docs/discovery/discovery_2026-12-06_run_debug_verify.md §5; report §7 Q7 adopted as recommended).
 *
 * The model's invariants and its LTL/CTL properties (simBridge.ts `olVerifyRequest`), one row each with its verdict:
 * holds, fails, or the row's defect when its text does not read. A failing row with a trace opens it in Debug. The
 * verdicts are out of date after an edit until the next check: the panel re-checks 1.5 s after an edit while the
 * bridge answers, otherwise «Check» does, and without the bridge the line says how to start it and offers «Export to
 * nuXmv…» and «Load counterexample…». Under the list a reach query: a statement of the program and a condition, asked
 * of nuXmv, the witness replayed in Debug. Pure view: the panel holds the state and does the work.
 */

import { ReactElement, useState } from 'react';
import type { OlRowVerdict, OlVerifyRow } from './simBridge';
import type { NuxmvHealth } from './nuxmvClient';
import './SimVerifyList.scss';

export interface SimVerifyStatement {
    /** The statement's M1 id, what a reach query names. */
    readonly id: string;
    readonly label: string;
}

export interface SimVerifyListProps {
    readonly rows: readonly OlVerifyRow[];
    /** The verdicts of the last check, by row name; `null` before the first. */
    readonly verdicts: ReadonlyMap<string, OlRowVerdict> | null;
    /** The model or its properties changed after the last check. */
    readonly stale: boolean;
    readonly checking: boolean;
    /** The bridge's last answer; `null` while it was never asked. */
    readonly bridge: NuxmvHealth | null;
    /** Why the last check gave no verdict, `null` when it did. */
    readonly error: string | null;
    readonly statements: readonly SimVerifyStatement[];
    onCheck(): void;
    onOpen(name: string): void;
    onEdit(): void;
    onExport(): void;
    onLoad(): void;
    onReach(at: string, condition: string): void;
}

const KIND_CHIP: Record<OlVerifyRow['kind'], string> = { invariant: 'INV', ltl: 'LTL', ctl: 'CTL' };

/** A verdict as the row's chip: its text, its modifier, its title. */
function verdictChip(row: OlVerifyRow, v: OlRowVerdict | undefined, checking: boolean): { text: string; mod: string; title: string } {
    if (row.defect !== null) return { text: 'Defect', mod: 'defect', title: row.defect };
    if (!v) return checking ? { text: '…', mod: 'none', title: 'Checking' } : { text: '—', mod: 'none', title: 'Not checked yet' };
    switch (v.kind) {
        case 'holds': return { text: 'Holds', mod: 'holds', title: 'nuXmv proved it on every run' };
        case 'fails': return { text: 'Fails', mod: 'fails', title: v.nuxmv === '' ? 'nuXmv refuted it' : `nuXmv refuted ${v.nuxmv}` };
        case 'defect': return { text: 'Defect', mod: 'defect', title: v.message };
    }
}

export function SimVerifyList(props: SimVerifyListProps): ReactElement {
    const { rows, verdicts, stale, checking, bridge, error, statements, onCheck, onOpen, onEdit, onExport, onLoad, onReach } = props;
    const [at, setAt] = useState<string>('');
    const [condition, setCondition] = useState('');
    const chosen = statements.some(s => s.id === at) ? at : (statements[0]?.id ?? '');
    const up = bridge?.ok === true;

    return (
        <div className="sim-verify">
            <div className="sim-verify__head">
                <span className="sim-panel__section sim-verify__section">Properties<span className="sim-verify__count">{rows.length}</span></span>
                <button type="button" className="sim-verify__btn" title="Add or edit the invariants and the LTL and CTL properties" onClick={onEdit}>
                    <i className="bi bi-pencil" />
                    <span>Edit…</span>
                </button>
                <button type="button" className="sim-verify__btn" title="Ask nuXmv for every verdict now" onClick={onCheck} disabled={checking}>
                    <i className="bi bi-check2-circle" />
                    <span>Check</span>
                </button>
            </div>
            {bridge && (
                up ? (
                    <div className="sim-panel__hint sim-panel__hint--line" title={`${bridge.version} through the local bridge`}>
                        {`${bridge.version} · re-checked 1.5 s after an edit`}
                    </div>
                ) : (
                    <div className="sim-panel__hint sim-verify__fallback" title={bridge.message}>
                        <span>{bridge.message}</span>
                        <span className="sim-verify__fallback-actions">
                            {/* S4 (R-GEN-45): «Export to nuXmv…» moved to the language menu; `onExport` kept, unused. TODO: cleanup */}
                            <button type="button" className="sim-panel__hint-action" onClick={onLoad}>Load counterexample…</button>
                        </span>
                    </div>
                )
            )}
            {error && <div className="sim-panel__hint sim-panel__hint--error sim-panel__hint--line" role="status" title={error}>{error}</div>}
            {stale && verdicts && !checking && (
                <div className="sim-panel__hint sim-panel__hint--warning sim-panel__hint--line" title="The model or its properties changed after the last check">
                    Out of date: Check again.
                </div>
            )}
            {rows.length === 0 ? (
                <div className="sim-panel__hint">No invariant or property yet: Edit… adds one, F (done and a == b) as LTL.</div>
            ) : (
                <ul className={`sim-verify__rows${stale ? ' sim-verify__rows--stale' : ''}`} aria-label="Properties">
                    {rows.map(row => {
                        const v = verdicts?.get(row.name);
                        const chip = verdictChip(row, v, checking);
                        return (
                            <li className="sim-verify__row" key={row.name}>
                                <span className="sim-verify__kind">{KIND_CHIP[row.kind]}</span>
                                <span className="sim-verify__name" title={`${row.name}: ${row.text}`}>{row.name}</span>
                                <span className="sim-verify__text" title={row.text}>{row.text}</span>
                                <span className={`sim-verify__verdict sim-verify__verdict--${chip.mod}`} title={stale ? `${chip.title} (out of date)` : chip.title}>{chip.text}</span>
                                {v?.kind === 'fails' && v.trace && (
                                    <button type="button" className="sim-panel__hint-action sim-verify__open" title="Replay the counterexample in Debug" onClick={() => onOpen(row.name)}>
                                        Open in Debug
                                    </button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
            <div className="sim-panel__section">Reach</div>
            <div className="sim-verify__reach">
                <select
                    className="sim-panel__select sim-verify__at"
                    aria-label="Statement"
                    title="The statement the program should reach"
                    value={chosen}
                    onChange={e => setAt(e.target.value)}
                    disabled={statements.length === 0}
                >
                    {statements.map(s => <option value={s.id} key={s.id}>{s.label}</option>)}
                </select>
                <input
                    type="text"
                    className="sim-panel__input sim-verify__cond"
                    aria-label="Condition"
                    placeholder="and a condition, b == 0"
                    spellCheck={false}
                    value={condition}
                    onChange={e => setCondition(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && chosen !== '') onReach(chosen, condition); }}
                />
                <button
                    type="button"
                    className="sim-verify__btn"
                    title="Can some run be at this statement with this condition? A witness opens in Debug"
                    disabled={chosen === '' || checking}
                    onClick={() => onReach(chosen, condition)}
                >
                    <span>Ask</span>
                </button>
            </div>
        </div>
    );
}

export default SimVerifyList;
