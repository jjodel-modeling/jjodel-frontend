/**
 * variableDomain — the domain text of a variable instance (R-SIM-148, slice S3 of
 * docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md, P-2026-11-29-0858).
 *
 * Executes the parser and the printer (P11): each accepted form gives the domain
 * the codec's `domainOf` gives for the same record, and prints back to its text;
 * each rejected form gives its typed failure. Each test name says which break
 * kills it; the mutation bench is in the commit message.
 */

import { describe, it, expect } from 'vitest';
import { parseDomainText, printDomainText } from '../variableDomain';
import { decodeStateAttributes, encodeStateAttributes } from '../stateAttributesCodec';
import type { Domain } from '../netTypes';

/** The domain the codec gives back for a record carrying `domain`: the shape `domainOf` produces. */
function decoded(domain: Domain): Domain | null {
    const raw = encodeStateAttributes([{ name: 'x', metaclass: null, space: 'semantic', domain, initial: '0' }]);
    return decodeStateAttributes(raw).decls[0]?.domain ?? null;
}

describe('parseDomainText: the accepted forms', () => {
    it.each([
        ['boolean', { kind: 'boolean' }],
        ['0..3', { kind: 'range', min: 0, max: 3 }],
        ['-2..5', { kind: 'range', min: -2, max: 5 }],
        ['4..4', { kind: 'range', min: 4, max: 4 }],
        ['{A, B}', { kind: 'enum', literals: ['A', 'B'] }],
        ['{red}', { kind: 'enum', literals: ['red'] }],
    ] as Array<[string, Domain]>)('%s gives the domain domainOf gives (dies if a field or the kind changes)', (text, domain) => {
        const out = parseDomainText(text);
        expect(out).toEqual({ ok: true, domain });
        if (out.ok) expect(JSON.stringify(out.domain)).toBe(JSON.stringify(decoded(domain)));
    });

    it('spaces around the text, the dots and the literals are not part of it (dies if the text is not trimmed)', () => {
        expect(parseDomainText('  0 .. 3 ')).toEqual({ ok: true, domain: { kind: 'range', min: 0, max: 3 } });
        expect(parseDomainText('{ A ,B }')).toEqual({ ok: true, domain: { kind: 'enum', literals: ['A', 'B'] } });
    });

    it.each(['boolean', '0..3', '-2..5', '{A, B}', '{red}'])('parse then print is the identity on %s', text => {
        const out = parseDomainText(text);
        expect(out.ok).toBe(true);
        if (out.ok) expect(printDomainText(out.domain)).toBe(text);
    });

    it('prints a word as the board does (the one kind the parser never gives)', () => {
        expect(printDomainText({ kind: 'word', widthFeature: 'w', signed: false })).toBe('unsigned word');
        expect(printDomainText({ kind: 'word', widthFeature: 'w', signed: true })).toBe('signed word');
    });
});

describe('parseDomainText: the rejected forms', () => {
    it.each([
        ['word', 'syntax'],
        ['unsigned word', 'syntax'],
        ['1.5..3', 'syntax'],
        ['0..2.5', 'syntax'],
        ['0..', 'syntax'],
        ['..3', 'syntax'],
        ['{}', 'enum'],
        ['{ }', 'enum'],
        ['{A, A}', 'enum'],
        ['{A,, B}', 'syntax'],
        ['{A, 1}', 'syntax'],
        ['{true, false}', 'syntax'],
        ['{A, B', 'syntax'],
        ['3..1', 'bounds'],
        ['', 'empty'],
        ['   ', 'empty'],
        ['Boolean', 'syntax'],
        ['99999999999999999999..1e30', 'syntax'],
    ])('%s is rejected as %s (dies if the form is accepted or the reason changes)', (text, reason) => {
        const out = parseDomainText(text);
        expect(out.ok).toBe(false);
        if (!out.ok) {
            expect(out.reason).toBe(reason);
            expect(out.message).not.toBe('');
        }
    });
});
