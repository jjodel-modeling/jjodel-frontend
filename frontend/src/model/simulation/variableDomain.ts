/**
 * variableDomain — the domain text of a variable instance (R-SIM-148, slice S3 of
 * docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md).
 *
 * A `Variable` instance writes its domain as text, encoding (i) of the report
 * §1.2: `boolean`, `m..n` with integers `m <= n`, or `{A, B}` with distinct
 * identifiers. A domain is finite: no `word`, no unbounded range, no real.
 * `parseDomainText` gives the domain in the shape the codec's `domainOf` gives
 * (`stateAttributesCodec.ts`), or a typed failure; `printDomainText` writes the
 * text the board prints, so parse then print is the identity on the accepted
 * forms.
 *
 * Pure: no store, no JjEL.
 */

import type { Domain } from './netTypes';

/**
 * Why a text is not a domain: `empty` (no text), `bounds` (a range whose
 * minimum is above its maximum), `enum` (an enumeration with no literal or a
 * repeated one), `syntax` (anything else: a word, a real, an unbounded range).
 */
export type DomainTextFailure = 'empty' | 'syntax' | 'bounds' | 'enum';

export type DomainTextResult =
    | { readonly ok: true; readonly domain: Domain }
    | { readonly ok: false; readonly reason: DomainTextFailure; readonly message: string };

const RANGE = /^(-?\d+)\s*\.\.\s*(-?\d+)$/;
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
/** Literals JjEL reads as something else than an enumeration literal (`parseInitialLiteral`). */
const NOT_LITERALS = new Set(['true', 'false', 'null']);

const fail = (reason: DomainTextFailure, message: string): DomainTextResult => ({ ok: false, reason, message });

/** The domain the text writes, or why it writes none. */
export function parseDomainText(text: string): DomainTextResult {
    const t = text.trim();
    if (t === '') return fail('empty', 'no domain text');
    if (t === 'boolean') return { ok: true, domain: { kind: 'boolean' } };
    const range = RANGE.exec(t);
    if (range) {
        const min = Number(range[1]);
        const max = Number(range[2]);
        if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max)) return fail('syntax', `bounds of ${t} are not integers`);
        if (min > max) return fail('bounds', `min ${min} > max ${max}`);
        return { ok: true, domain: { kind: 'range', min, max } };
    }
    if (t.startsWith('{') && t.endsWith('}')) {
        const inner = t.slice(1, -1).trim();
        if (inner === '') return fail('enum', 'an enumeration with no literal');
        const literals = inner.split(',').map(l => l.trim());
        for (const l of literals) {
            if (!IDENTIFIER.test(l) || NOT_LITERALS.has(l)) return fail('syntax', l === '' ? 'an empty literal' : `${l} is not an identifier`);
        }
        const repeated = literals.find((l, i) => literals.indexOf(l) !== i);
        if (repeated !== undefined) return fail('enum', `${repeated} repeated`);
        return { ok: true, domain: { kind: 'enum', literals } };
    }
    return fail('syntax', `${t} is not boolean, m..n or {A, B}`);
}

/** The domain as the board prints it: `boolean`, `0..3`, `{A, B}`, `unsigned word`. */
export function printDomainText(domain: Domain): string {
    switch (domain.kind) {
        case 'boolean': return 'boolean';
        case 'range': return `${domain.min}..${domain.max}`;
        case 'enum': return `{${domain.literals.join(', ')}}`;
        case 'word': return `${domain.signed ? 'signed' : 'unsigned'} word`;
    }
}
