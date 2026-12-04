/**
 * `omitSelfKeepsMeaning` (P-2026-11-30-1350): whether the text an `omitSelf` row paints means what the stored text
 * means, so that the inline edit may open on it. Executed on texts, no render: the check is pure (omitSelf.ts).
 *
 * The cases of the prompt (plain slot, navigation, a lambda binding a stripped name, a builtin, a string literal holding
 * `self.`), the other binders and reserved names R-DCN-54 orders before a slot, and every `inv:` and φ text of the two
 * DCN fixtures. The mutation bench that judges these tests is in the commit message.
 */
import { describe, expect, it } from 'vitest';
import { omitSelfKeepsMeaning, omitSelfText } from '../omitSelf';

describe('omitSelfKeepsMeaning: true when the stripped text qualifies back to the stored tree', () => {
    it('a plain slot', () => {
        expect(omitSelfKeepsMeaning('self.battery == 0')).toBe(true);
    });
    it('a navigation: only the head loses self.', () => {
        expect(omitSelfText("self.opposite.color == 'R'")).toBe("opposite.color == 'R'");
        expect(omitSelfKeepsMeaning("self.opposite.color == 'R'")).toBe(true);
    });
    it('a string literal holding self. stays as it is, the rest is stripped', () => {
        expect(omitSelfText("self.name == 'self.x'")).toBe("name == 'self.x'");
        expect(omitSelfKeepsMeaning("self.name == 'self.x'")).toBe(true);
    });
    it('a text already mixing a bare slot and self. (R-DCN-54 reads both as the slot)', () => {
        expect(omitSelfKeepsMeaning('battery > 0 and self.battery < 90')).toBe(true);
    });
    it('a lambda whose parameter is not a stripped name', () => {
        expect(omitSelfKeepsMeaning('self.sensors.all(s => s.ok and self.armed)')).toBe(true);
    });
    it('nothing to strip: true, whatever the text', () => {
        expect(omitSelfKeepsMeaning('battery == 0')).toBe(true);
        expect(omitSelfKeepsMeaning('a ==')).toBe(true);
        expect(omitSelfKeepsMeaning("name == 'self.x'")).toBe(true);
    });
});

describe('omitSelfKeepsMeaning: false when the stripped text means another tree', () => {
    it('a lambda that binds a stripped name: the bare name would be the parameter', () => {
        expect(omitSelfText('self.items.all(battery => battery > self.battery)')).toBe('items.all(battery => battery > battery)');
        expect(omitSelfKeepsMeaning('self.items.all(battery => battery > self.battery)')).toBe(false);
    });
    it('forall and exists binding a stripped name', () => {
        expect(omitSelfKeepsMeaning('forall speed in self.items such that speed > self.speed')).toBe(false);
        expect(omitSelfKeepsMeaning('exists speed in self.items such that speed > self.speed')).toBe(false);
    });
    it('the same binders over other names keep it', () => {
        expect(omitSelfKeepsMeaning('exists x in self.items such that x > self.speed')).toBe(true);
    });
    it('a builtin: bits stays the builtin when bare', () => {
        expect(omitSelfKeepsMeaning('self.bits == 0')).toBe(false);
    });
    it('a reserved root or read-only attribute', () => {
        expect(omitSelfKeepsMeaning('self.event == 0')).toBe(false);
        expect(omitSelfKeepsMeaning('self.marked == 0')).toBe(false);
    });
    it('a lambda that rebinds self: the stripped name cannot be qualified', () => {
        expect(omitSelfKeepsMeaning('self.items.all(self => self.ok)')).toBe(false);
    });
    it('a keyword after self.: the stripped text does not parse', () => {
        expect(omitSelfKeepsMeaning('self.in(Fault)')).toBe(false);
    });
    it('a text that does not parse strictly, stripped or not', () => {
        expect(omitSelfKeepsMeaning('self.a ==')).toBe(false);
        expect(omitSelfKeepsMeaning('self.a == 1 b')).toBe(false);
    });
});

/** The `inv:` and φ texts of dcn-drone-fixture.ts and dcn-crossing-fixture.ts that hold a `self.` prefix. */
const FIXTURE_TEXTS = [
    'self.distance == 0 and self.speed == 0 and self.battery < 100',
    'self.distance == 0 and self.speed == 0 and self.battery == 100',
    'self.battery > 0 and self.speed > 0',
    "self.ownedSensors.first(s => s.classifier.name == 'WindSensor').speed <= 8 and self.ownedSensors.first(s => s.classifier.name == 'TempSensor').value >= 0",
    'self.battery == 0',
    'self.speed <= self.vmax',
    "self.color == 'R'", "self.color == 'G'", "self.color == 'Y'",
    'not self.fault and not self.intersection.night',
    'self.fault or self.intersection.night',
    'self.queue > 5',
    "not (self.ns.color == 'G' and self.ew.color == 'G')",
];

describe('the fixture texts', () => {
    it('every inv and φ text of the two fixtures keeps its meaning without self.', () => {
        expect(FIXTURE_TEXTS.filter((t) => !omitSelfKeepsMeaning(t))).toEqual([]);
    });
    it('cost: under 1 ms a call over the fixture texts (62 us measured on 2026-11-30)', () => {
        const n = 200;
        const t0 = performance.now();
        for (let i = 0; i < n; i++) for (const t of FIXTURE_TEXTS) omitSelfKeepsMeaning(t);
        const perCall = (performance.now() - t0) / (n * FIXTURE_TEXTS.length);
        expect(perCall).toBeLessThan(1);
    });
});
