import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { useSelector } from 'react-redux';
import { computeListStyle } from './components/InlineObjectSelect';
import { JjodelEvents } from '../../events/registry';
import { languageOfTab } from '../abstract/tabs/languageOfTab';
import type { LanguageEntryKind, LanguageInput } from '../abstract/tabs/languageOfTab';
import { languageChipRows } from '../abstract/tabs/languageNavigate';
import type { LanguageChipRow, LanguageNavigateDetail } from '../abstract/tabs/languageNavigate';
import { languageOutputRows } from '../abstract/tabs/languageNavigate';
import type { LanguageOutputRow } from '../abstract/tabs/languageNavigate';
import { codegenAvailable, generatorEntries, useCodegenEnabled } from '../../codegen/setting';
import { storedProfile } from './sim/simRoleStatus';
import { TEXTUAL_SEMANTICS_KEY } from './sim/simOlRuns';
import './LanguageChip.scss';

/** Props of the language chip (R-LN-3, slice S3, P-2026-12-10-1730). */
export interface LanguageChipProps {
    /** The dock tab hosting the bar: the chip reads its language with `languageOfTab`. */
    readonly tabId: string;
    /** The entry the host shows, checked in the popover. */
    readonly current?: LanguageEntryKind | null;
}

const ICONS: Readonly<Record<LanguageEntryKind, string>> = {
    metamodel: 'bi-diagram-3', ebnf: 'bi-braces', syntax: 'bi-sliders', semantics: 'bi-code-slash',
};

const MENU_ID = 'language-chip-menu';

// S4: the generators open in the code generation build only, as the left bar's (LeftBar.tsx `openGenerator`).
// @ts-ignore
const CODEGEN_BUILD: boolean = import.meta.env.VITE_CODEGEN === 'true';
/**
 * `environment/consumerMode.ts` `isConsumerMode`, inlined (S4): that module imports joiner, which the chip keeps out of
 * its closure (TextualTab imports the chip and the bench imports TextualTab without a DOM). Same parse as `U.getHashParam`.
 */
const isConsumerMode = (): boolean => {
    try {
        const hash = window.location.hash;
        const i = hash.indexOf('?');
        return !!new URLSearchParams(i >= 0 ? hash.substring(i + 1) : hash).get('profile');
    } catch {
        return false;
    }
};

const OUTPUT_ICONS: Readonly<Record<LanguageOutputRow['detail']['output'], string>> = {
    generator: 'bi-code-slash', 'export-smv': 'bi-download',
};

/** The JjTL transformations of the project holding `metamodelId` (`DProject.transformations`, R-LN-4). */
function transformationsOf(state: any, metamodelId: string | null): LanguageInput['transformations'] {
    if (!metamodelId) return undefined;
    for (const pid of state?.projects ?? []) {
        const p = state?.idlookup?.[pid];
        if (Array.isArray(p?.metamodels) && p.metamodels.includes(metamodelId)) return Array.isArray(p.transformations) ? p.transformations : undefined;
    }
    return undefined;
}

/** The language's name: the syntax record's `language` when set, else the metamodel's name. */
export function languageName(lookup: LanguageInput['lookup'], metamodelId: string): string {
    const stored = lookup[metamodelId]?._state?.textSyntax;
    if (typeof stored === 'string') {
        try {
            const r = JSON.parse(stored);
            if (r && r.v === 1 && typeof r.language === 'string' && r.language.trim()) return r.language.trim();
        } catch { /* not a record: the metamodel's name */ }
    }
    const name = lookup[metamodelId]?.name;
    return typeof name === 'string' && name ? name : metamodelId;
}

/**
 * The language chip (R-LN-1, R-LN-3): the language of the editor in the left zone of its bar, and a popover with the
 * entries of the navigator. Choosing one dispatches `JjodelEvents.LANGUAGE_NAVIGATE`; the listener in `Navbar.tsx`
 * opens it, in the active group, or in Split Right with Alt/Option (Q2). Renders nothing outside a language.
 */
export default function LanguageChip({ tabId, current = null }: LanguageChipProps): JSX.Element | null {
    const lookup = useSelector((s: any) => s.idlookup) as LanguageInput['lookup'] | undefined;
    const metamodelId = lookup ? (languageOfTab(tabId, { lookup })?.metamodelId ?? null) : null;
    const transformations = useSelector((s: any) => transformationsOf(s, metamodelId));
    const language = lookup ? languageOfTab(tabId, { lookup, transformations }) : null;
    // S4 (R-GEN-45): the generators show where the Code pill did, setting on and Advanced, never in consumer mode (R-GEN-23).
    const codegenEnabled = useCodegenEnabled();
    const advanced = useSelector((s: any) => !!s.advanced) as boolean;

    const [open, setOpen] = useState(false);
    const [rect, setRect] = useState<DOMRect | null>(null);
    const [highlighted, setHighlighted] = useState(0);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    // Outside click, scroll and resize close the menu, as the syntax chip's.
    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            const t = e.target as Node;
            if (menuRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
            setOpen(false);
        };
        const onScroll = (e: Event) => { if (!menuRef.current?.contains(e.target as Node)) setOpen(false); };
        document.addEventListener('mousedown', onDown, true);
        window.addEventListener('scroll', onScroll, true);
        window.addEventListener('resize', onScroll);
        return () => {
            document.removeEventListener('mousedown', onDown, true);
            window.removeEventListener('scroll', onScroll, true);
            window.removeEventListener('resize', onScroll);
        };
    }, [open]);

    useLayoutEffect(() => { if (open) menuRef.current?.focus(); }, [open]);

    if (!language || !lookup) return null;
    const name = languageName(lookup, language.metamodelId);
    const rows: readonly LanguageChipRow[] = languageChipRows(language, current, id => languageName(lookup, id));
    // S4 (P-2026-12-10-1731): the Output group, after the entries; the highlight runs over both.
    const bag = lookup[language.metamodelId]?._state ?? {};
    const outputs: readonly LanguageOutputRow[] = languageOutputRows(language.metamodelId, {
        generators: CODEGEN_BUILD && codegenAvailable(codegenEnabled, advanced) && !isConsumerMode()
            ? generatorEntries(lookup, language.metamodelId) : null,
        opsem: storedProfile(bag).profile.shape === 'opsem',
        jjsem: typeof bag[TEXTUAL_SEMANTICS_KEY] === 'string' && bag[TEXTUAL_SEMANTICS_KEY].trim() !== '',
        modelId: language.modelId,
    }, tabId);
    const count = rows.length + outputs.length;

    const openMenu = () => {
        const r = triggerRef.current?.getBoundingClientRect();
        if (!r) return;
        setRect(r);
        const at = rows.findIndex(row => row.current);
        setHighlighted(at >= 0 ? at : 0);
        setOpen(true);
    };

    const choose = (row: LanguageChipRow, beside: boolean) => {
        setOpen(false);
        const detail: LanguageNavigateDetail = {
            metamodelId: language.metamodelId,
            entry: row.entry.kind,
            ...(row.entry.create ? { create: row.entry.create } : {}),
            fromTabId: tabId,
            beside,
        };
        window.dispatchEvent(new CustomEvent(JjodelEvents.LANGUAGE_NAVIGATE, { detail }));
    };

    const onTriggerKeyDown = (e: ReactKeyboardEvent) => {
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openMenu();
        }
    };

    const runOutput = (row: LanguageOutputRow) => {
        if (row.disabled) return;
        setOpen(false);
        window.dispatchEvent(new CustomEvent(JjodelEvents.LANGUAGE_OUTPUT, { detail: row.detail }));
    };

    const onMenuKeyDown = (e: ReactKeyboardEvent) => {
        const n = count;
        switch (e.key) {
            case 'ArrowDown': e.preventDefault(); setHighlighted(h => (h + 1) % n); break;
            case 'ArrowUp': e.preventDefault(); setHighlighted(h => (h - 1 + n) % n); break;
            case 'Home': e.preventDefault(); setHighlighted(0); break;
            case 'End': e.preventDefault(); setHighlighted(n - 1); break;
            case 'Enter':
                e.preventDefault();
                if (rows[highlighted]) choose(rows[highlighted], e.altKey);
                else if (outputs[highlighted - rows.length]) runOutput(outputs[highlighted - rows.length]);
                break;
            case 'Escape': case 'Tab':
                e.preventDefault();
                setOpen(false);
                triggerRef.current?.focus();
                break;
        }
    };

    const optionId = (i: number) => `${MENU_ID}-${i}`;

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                className="language-chip"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? MENU_ID : undefined}
                aria-label={`Language: ${name}`}
                title={`Language: ${name}`}
                onClick={() => (open ? setOpen(false) : openMenu())}
                onKeyDown={onTriggerKeyDown}
            >
                <i className="bi bi-translate language-chip__icon" aria-hidden="true" />
                <span className="language-chip__label">{name}</span>
                <i className="bi bi-chevron-down language-chip__chevron" aria-hidden="true" />
            </button>
            {/* Portalled onto <body> and `fixed` from the trigger's rect, as the syntax chip's listbox (Toolbar.tsx). */}
            {open && rect && createPortal(
                <div
                    id={MENU_ID}
                    ref={menuRef}
                    className="language-chip-menu"
                    role="menu"
                    aria-label={`Language ${name}`}
                    aria-activedescendant={optionId(highlighted)}
                    tabIndex={0}
                    style={computeListStyle(rect)}
                    onKeyDown={onMenuKeyDown}
                >
                    <div className="language-chip-menu__head" role="presentation">
                        <span className="language-chip-menu__title">Language</span>
                        <span className="language-chip-menu__language">{name}</span>
                    </div>
                    {rows.map((row, i) => (
                        <div
                            key={row.entry.kind}
                            id={optionId(i)}
                            className={'language-chip-menu__row'
                                + (i === highlighted ? ' language-chip-menu__row--highlighted' : '')
                                + (row.current ? ' language-chip-menu__row--current' : '')
                                + (!row.entry.present ? ' language-chip-menu__row--missing' : '')}
                            role="menuitem"
                            aria-current={row.current ? 'true' : undefined}
                            onMouseEnter={() => setHighlighted(i)}
                            onMouseDown={(e: ReactMouseEvent) => e.preventDefault()}
                            onClick={(e: ReactMouseEvent) => choose(row, e.altKey)}
                        >
                            <i className={`bi ${ICONS[row.entry.kind]} language-chip-menu__icon`} aria-hidden="true" />
                            <span className="language-chip-menu__name">{row.label}</span>
                            <span className="language-chip-menu__state">{row.state}</span>
                            {row.on && <span className="language-chip-menu__on">{row.on}</span>}
                            <i className={'bi bi-check2 language-chip-menu__check' + (row.current ? '' : ' language-chip-menu__check--off')} aria-hidden="true" />
                        </div>
                    ))}
                    {outputs.length > 0 && <div className="language-chip-menu__section" role="presentation">Output</div>}
                    {outputs.map((row, j) => {
                        const i = rows.length + j;
                        return (
                            <div
                                key={row.key}
                                id={optionId(i)}
                                className={'language-chip-menu__row language-chip-menu__row--output'
                                    + (i === highlighted ? ' language-chip-menu__row--highlighted' : '')
                                    + (row.disabled ? ' language-chip-menu__row--disabled' : '')}
                                role="menuitem"
                                aria-disabled={row.disabled ? 'true' : undefined}
                                title={row.disabled ?? row.label}
                                onMouseEnter={() => setHighlighted(i)}
                                onMouseDown={(e: ReactMouseEvent) => e.preventDefault()}
                                onClick={() => runOutput(row)}
                            >
                                <i className={`bi ${OUTPUT_ICONS[row.detail.output]} language-chip-menu__icon`} aria-hidden="true" />
                                <span className="language-chip-menu__name">{row.label}</span>
                                <span className="language-chip-menu__state">{row.state}</span>
                            </div>
                        );
                    })}
                    <div className="language-chip-menu__hint" role="presentation">Alt-click opens beside</div>
                </div>,
                document.body,
            )}
        </>
    );
}
